import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {DataView, connect, json, tick} from './fixtures/view-harness.mjs';

// simai.dataview-port 1.19.0 and simai.property-view-port 1.25.0, accepted ahead
// of the pair (sf-view 1.56.0, sf-view-properties 1.47.0): the default mark of a
// saved filter can be taken off, filter.default {id, default: false}. It is
// offered to a host that declares 1.19.0 alone; every host on an earlier edition
// sees the menu it saw and is sent what it was sent. message_status, the other
// half of both editions: view-answer-warning. By real presses:
// tests/browser/view-default-filter-off.browser.mjs.
const read = (path) => readFileSync(new URL(`../src/smart/${path}`, import.meta.url), 'utf8');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(read('view/js/head.js').replace(/^import .*$/mu, 'const menuOpen = null;')).toString('base64')}`);
const versionsOf = (folder) => JSON.parse(read(`${folder}/index.js`).match(/const SUPPORTED_PORT_VERSIONS = (\[[^\]]+\]);/u)[1]);
const VERSIONS = versionsOf('view');
const EARLIER = VERSIONS.filter((one) => one !== '1.19.0');
const SAVED = [{id: 7, name: 'Mine', kind: 'own', revision: 'r1', fields: ['status'], filters: {}, default: true},
  {id: 'team', name: 'Team', kind: 'shared', fields: ['status'], filters: {}},
  {id: 'base', name: 'Base', kind: 'system', fields: ['status'], filters: {}}];
const said = [];
globalThis.SF = {notify: (options) => { said.push(options); return {id: '1', close() {}}; }};

async function headOf(version, saved = SAVED) {
  const view = new DataView();
  connect(view);
  const sent = [];
  view.setHostPort({version, capabilities: ['saved-filters', 'row-actions'], raise: async (intent, payload) => {
    if (intent !== 'query.change') sent.push([intent, structuredClone(payload)]);
    return intent === 'query.change' ? {answer: 'applied', sequence: payload.sequence, data: {records: [{id: '1'}], columns: [{key: 'title'}], total: 1, saved_filters: saved}}
      : {answer: 'applied', message: 'Done', data: {saved_filters: saved}};
  }});
  await tick(); await tick();
  const head = new ListHead(view, {text: (key) => key, raise: (intent, payload) => view._raise(intent, payload)});
  head.render = () => {};
  const menu = (id) => head._savedMenu(head.savedFilter(id));
  const entry = (id) => menu(id).find((one) => one.icon === 'push_pin');
  return {head, sent, menu, entry, press: (id) => { const {id: act, disabled} = entry(id); return disabled ? null : head._savedAction(act, head.savedFilter(id)); }};
}

test('1.19.0 host: the default filter offers to stop it, and default: false is sent', async () => {
  const {sent, entry, press} = await headOf('1.19.0');
  assert.deepEqual(entry(7), {id: 'default-off', text: 'headClearDefault', icon: 'push_pin'});
  await press(7);
  assert.deepEqual(sent, [['filter.default', {id: 7, default: false}]]);
});

test('1.19.0 host: any other filter offers to become it, sent as before', async () => {
  const {sent, entry, press} = await headOf('1.19.0');
  for (const id of ['team', 'base']) assert.deepEqual(entry(id), {id: 'default', text: 'headMakeDefault', icon: 'push_pin', disabled: false});
  await press('team');
  assert.deepEqual(sent, [['filter.default', {id: 'team'}]], 'no key default');
  // No default at all: nobody is offered to stop it.
  const none = await headOf('1.19.0', SAVED.map((one) => ({...one, default: false})));
  assert.ok(SAVED.every(({id}) => none.entry(id).id === 'default'));
});

test('a mark named default_for is the default too', async () => {
  const {entry} = await headOf('1.19.0', [{...SAVED[0], default: undefined, default_for: ['me']}]);
  assert.equal(entry(7).id, 'default-off');
});

test('every earlier edition: the same menu, the same payload, nothing said', async () => {
  assert.equal(EARLIER.length, 19);
  for (const version of EARLIER) {
    said.length = 0;
    const {sent, menu, entry, press} = await headOf(version);
    // The menu of sf-view 1.55.0, entry by entry.
    assert.deepEqual(entry(7), {id: 'default', text: 'headDefaultMark', icon: 'push_pin', disabled: true}, version);
    assert.deepEqual(menu(7).map((one) => one.id ?? one.type), ['rename', 'update', 'default', 'separator', 'delete'], version);
    assert.deepEqual(menu('team').map((one) => one.id), ['default', 'copy'], version);
    assert.equal(press(7), null, `${version}: not pressed`);
    await press('team');
    assert.deepEqual(sent, [['filter.default', {id: 'team'}]], version);
    assert.deepEqual(said, [], `${version}: an applied message without message_status is not shown`);
  }
});

test('the version is compared by its numbers; without a host nothing is offered', () => {
  const view = new DataView();
  assert.equal(view.clearsDefaultFilter(), false);
  for (const [version, can] of [['1.2.0', false], ['1.9.0', false], ['1.18.0', false], ['1.19.0', true]]) {
    view.hostPort = {version};
    assert.equal(view.clearsDefaultFilter(), can, version);
  }
});

test('both editions are accepted in the code, component.json and the manifest; none is dropped', () => {
  assert.deepEqual(VERSIONS, Array.from({length: 20}, (_, minor) => `1.${minor}.0`));
  const card = versionsOf('view-properties');
  assert.deepEqual(card.slice(-2), ['1.24.0', '1.25.0']);
  for (const [folder, versions, declared] of [['view', VERSIONS, '1.15.0'], ['view-properties', card, '1.18.0']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const port = json(`src/smart/${folder}/smart.manifest.json`).composition.declarative.host_port;
    // The card's code accepts 1.9.0 too, which its declarations have never named.
    const published = versions.filter((one) => folder === 'view' || one !== '1.9.0');
    assert.deepEqual(component['x-port'].supports, published, folder);
    assert.deepEqual(port.supported_versions, published, folder);
    // The declared contract stays the pair's edition until a pair carries these.
    assert.equal(port.version, declared, folder);
  }
});

test('both languages have the words', () => {
  assert.equal(json('src/smart/view/lang/ru.json').runtime['head-clear-default'], 'Не открывать по умолчанию');
  assert.equal(json('src/smart/view/lang/en.json').runtime['head-clear-default'], "Don't open by default");
});

test('the versions: sf-view 1.56.0 and sf-view-properties 1.47.0 (minor), journalled', () => {
  for (const [folder, from, to] of [['view', '1.55.0', '1.56.0'], ['view-properties', '1.46.0', '1.47.0']]) {
    const component = json(`src/smart/${folder}/component.json`);
    assert.equal(component['x-history'].find((one) => one.version === to)?.kind, 'minor');
    for (const list of [component['x-registry'].compatibility.migrations, json(`src/smart/${folder}/smart.manifest.json`).compatibility.migrations]) {
      assert.ok(list.some((one) => one.from === from && one.to === to), folder);
    }
  }
});
