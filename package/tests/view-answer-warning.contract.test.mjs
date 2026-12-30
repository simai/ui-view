import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {warnOfAnswer} from '../src/smart/view-common/answer-warning.js';
import {DataView, connect, json, tick} from './fixtures/view-harness.mjs';

// A write that was done and left something to do: applied, with message and
// message_status "warning", is said as a warning of the page's notification area
// and stays until closed (Larena, 2026-12-25). By real presses:
// tests/browser/view-answer-warning.browser.mjs.
const read = (path) => readFileSync(new URL(`../src/smart/${path}`, import.meta.url), 'utf8');
const TODO = 'Page file access was not updated. Update it with: php artisan larena:pages:access --site=main';
const APPLIED = {answer: 'applied', message: ` ${TODO} `, message_status: 'warning'};
const WRITES = ['record.open', 'record.mutate', 'bulk.apply_selected', 'bulk.apply_under_filter', 'settings.save_personal', 'settings.save_shared',
  'view.open', 'view.save', 'view.delete', 'view.create_record', 'view.save_shared', 'list.open', 'node.move', 'record.set', 'record.reorder',
  'filter.save', 'filter.update', 'filter.rename', 'filter.default', 'filter.share', 'filter.delete'];
const CARD_WRITES = ['group.save', 'record.save', 'record.create', 'record.delete', 'field.upload', 'record.open', 'view.save', 'view.reset', 'view.profile',
  'view.create', 'view.rename', 'view.delete', 'view.publish', 'view.lock'];
const said = [];
const closed = [];
globalThis.SF = {notify: (options) => { said.push(options); return {id: `n${said.length}`, close: () => closed.push(options.title)}; }};
test.beforeEach(() => { said.length = 0; closed.length = 0; });
const warning = (source, title = TODO) => ({status: 'warning', title, duration: 0, source});

async function viewOf(answer) {
  const view = new DataView();
  connect(view);
  const heard = [];
  view.addEventListener('sf-view-answer', (event) => heard.push(event.detail));
  view.setHostPort({version: '1.18.0',
    capabilities: ['row-actions', 'saved-views', 'shared-saved-views', 'saved-filters', 'shared-column-settings', 'personal-column-settings', 'bulk-under-filter', 'tree', 'tree-move', 'create-record', 'row-reorder', 'inline-edit'],
    raise: async (intent, payload) => (intent === 'query.change'
      ? {...APPLIED, sequence: payload.sequence, data: {records: [{id: '7', actions: ['view']}], columns: [{key: 'title'}], total: 1}} : answer(payload, intent))});
  await tick(); await tick();
  said.length = 0; heard.length = 0;
  return {view, heard};
}

// The card's own _raise, over a card without a page.
const card = (answer, more = {}) => {
  const source = read('view-properties/index.js');
  const at = source.indexOf('    async _raise(intent, payload,');
  const Card = new Function('warnOfAnswer', 'copy', 'pageText', 'PROPERTY_VIEW_TEXT', `return class {\n${source.slice(at, source.indexOf('\n    }\n', at) + 6)}\n}`)(
    warnOfAnswer, structuredClone, (_pack, key) => key, {});
  const one = Object.assign(new Card(), {isConnected: true, _setState() {}, ...more});
  one.hostPort = {raise: async () => answer(one)};
  return one;
};

test('the list: every write says it, once, and the page still gets the whole answer', async () => {
  const {view, heard} = await viewOf(() => APPLIED);
  for (const intent of WRITES) {
    said.length = 0; heard.length = 0;
    await view._raise(intent, {});
    assert.deepEqual(said, [warning('sf-view')], intent);
    const told = heard.find((one) => one.intent === intent);
    assert.deepEqual([told.answer, told.message, told.message_status], ['applied', APPLIED.message, 'warning'], intent);
  }
});

test('the record card: every write says it, once', async () => {
  for (const intent of CARD_WRITES) {
    said.length = 0;
    await card(() => APPLIED)._raise(intent, {});
    assert.deepEqual(said, [warning('sf-view-properties')], intent);
  }
});

test('without the field, with another word, without a sentence or with another outcome: as before', async () => {
  for (const answer of [{answer: 'applied', message: TODO}, {...APPLIED, message_status: 'success'}, {...APPLIED, message_status: 'Warning'}, {...APPLIED, message_status: true},
    {...APPLIED, message: '  '}, {...APPLIED, message: undefined}, {...APPLIED, message: {text: TODO}}]) {
    const {view} = await viewOf(() => answer);
    await view._raise('record.mutate', {});
    await card(() => answer)._raise('record.save', {});
    assert.deepEqual(said, [], JSON.stringify(answer));
  }
  for (const outcome of ['refused', 'conflict', 'unavailable']) assert.equal(warnOfAnswer('record.mutate', {...APPLIED, answer: outcome}, 'sf-view'), null, outcome);
  assert.deepEqual(said, []);
});

test('the reads that go by themselves say nothing', async () => {
  for (const intent of ['query.change', 'query.count', 'tree.expand', 'node.targets', 'record.load', 'group.load', 'field.options', 'record.history', 'record.neighbours']) {
    assert.equal(warnOfAnswer(intent, APPLIED, 'sf-view'), null, intent);
  }
  assert.deepEqual(said, []);
});

test('two in a row: both are said, and the view\'s own messages take neither away', async () => {
  const words = ['First', 'Second'];
  const {view} = await viewOf(() => ({...APPLIED, message: words.shift()}));
  await view._raise('record.mutate', {});
  await view._raise('record.mutate', {});
  view.notify('');
  view.applyProjection({records: [], columns: [{key: 'title'}], total: 0});
  assert.deepEqual(said.map(({title}) => title), ['First', 'Second']);
  assert.deepEqual(closed, []);
  // No key is given: SF.notify counts the same sentence up by itself.
  assert.ok(said.every((one) => !('key' in one)));
});

test('the person left before the answer: a write already done is still told of', async () => {
  const {view, heard} = await viewOf(() => { view.isConnected = false; return APPLIED; });
  assert.equal(await view._raise('record.mutate', {}), null);
  assert.deepEqual([said, heard], [[warning('sf-view')], []]);
  said.length = 0;
  assert.equal(await card((one) => { one.isConnected = false; return APPLIED; })._raise('record.save', {}), null);
  assert.deepEqual(said, [warning('sf-view-properties')]);
});

test('after a confirmation it is said once, by the write that was done', async () => {
  const {view} = await viewOf((payload) => (payload.confirm ? APPLIED
    : {answer: 'refused', reason: 'confirm_required', message: TODO, message_status: 'warning', data: {confirm: {digest: 'd', summary: 'Sure?'}}}));
  view._ensureElements = async () => {};
  view._dialog = async () => true;
  await view._raise('record.mutate', {});
  assert.deepEqual(said, [warning('sf-view')]);
});

test('a write the view makes unasked stays silent; a page without SF.notify does not break', async () => {
  const {view} = await viewOf(() => APPLIED);
  await view._raise('view.open', {}, {quiet: true});
  assert.deepEqual(said, []);
  const {notify} = globalThis.SF;
  delete globalThis.SF.notify;
  assert.equal(warnOfAnswer('record.mutate', APPLIED, 'sf-view'), null);
  globalThis.SF.notify = notify;
});

test('one way to the host: no write goes past it but the preferences kept unasked', () => {
  assert.equal(read('view/index.js').match(/hostPort\.raise\(/gu).length, 5);
  assert.match(read('view/index.js'), /hostPort\.raise\("preferences\.save"/u);
  // A read, not a write: the columns the host holds after a bare «applied».
  assert.match(read('view/index.js'), /hostPort\.raise\("query\.change", [^\n]*reason: "settings-late"/u);
  // Another: the saved views and filters after a conflict that named no revision.
  assert.match(read('view/index.js'), /hostPort\.raise\("query\.change", [^\n]*reason: "refresh"/u);
  // And the word that the view on screen is another one from now on (_tellOpen): it writes nothing.
  assert.match(read('view/index.js'), /hostPort\.raise\("view\.open", \{key\}/u);
  assert.match(read('view/js/calendar.js'), /hostPort\.raise\("query\.change"/u);
  assert.equal(read('view-properties/index.js').match(/hostPort\.raise\(/gu).length, 1);
});

test('the versions: sf-view 1.55.0 and sf-view-properties 1.46.0 (minor), journalled', () => {
  for (const [folder, from, to] of [['view', '1.54.4', '1.55.0'], ['view-properties', '1.45.3', '1.46.0']]) {
    const component = json(`src/smart/${folder}/component.json`);
    assert.equal(component['x-history'].find((one) => one.version === to)?.kind, 'minor');
    for (const list of [component['x-registry'].compatibility.migrations, json(`src/smart/${folder}/smart.manifest.json`).compatibility.migrations]) {
      assert.ok(list.some((one) => one.from === from && one.to === to), folder);
    }
  }
});
