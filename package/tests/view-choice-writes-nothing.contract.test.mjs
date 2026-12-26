import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {handlers, tableClass} from './fixtures/class-harness.mjs';
import {connect, DataView, tick} from './fixtures/view-harness.mjs';

// What stands in one saved view is never written over by the screen of
// another: only «Save» writes. The real table's windows are pressed, its events
// go to the real sf-view, and the host keeps what view.save brings.
// By real presses: tests/browser/view-choice-writes-nothing.browser.mjs.
const Table = tableClass();
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const settle = async () => { for (let turn = 0; turn < 8; turn += 1) await tick(); };
const order = (key, direction) => [{key, direction}];

async function page({open = () => ({answer: 'applied'}), bare = false, named = null} = {}) {
  const stored = {
    a: {key: 'a', label: 'A', level: 'personal', revision: '1', query: {sort: order('title', 'asc'), per_page: 25}, layout: {columns: [{key: 'title'}, {key: 'status'}]}, settings: {filter_fields: ['status']}},
    b: {key: 'b', label: 'B', level: 'shared', revision: '4', roles: {editors: ['write']}, query: {sort: order('city', 'desc'), per_page: 50}, layout: {columns: [{key: 'city'}]}, settings: {filter_fields: ['city']}},
  };
  // A host that lists its views without their columns and settings.
  if (bare) for (const one of Object.values(stored)) { delete one.layout; delete one.settings; }
  const before = copy(stored);
  const sent = [];
  let settled = false;
  const view = new DataView();
  connect(view);
  view.setHostPort({version: '1.18.0', capabilities: ['saved-views', 'shared-saved-views'], raise: async (intent, payload) => {
    if (intent !== 'query.change') sent.push([intent, copy(payload)]);
    if (intent === 'query.change') return {answer: 'applied', sequence: payload.sequence,
      data: {records: [], columns: [{key: 'title'}, {key: 'status'}, {key: 'city'}], total: 0, saved_views: copy(Object.values(stored)), echo: {sort: payload.query.sort, per_page: payload.query.per_page, ...(named && settled ? {view: {id: named}} : {})}}};
    if (intent === 'view.open') {
      const answer = await open(payload.key);
      return answer.answer === 'applied' ? {...answer, data: {echo: copy(stored[payload.key].query)}} : answer;
    }
    if (intent.startsWith('view.save')) stored[payload.key] = {...stored[payload.key], ...copy(payload), revision: `${payload.revision}+`};
    return {answer: 'applied'};
  }});
  await settle();
  assert.equal(view.savedViews.length, 2, 'the list has come');
  settled = true;
  const table = new Table();
  table.closeContextMenu = () => {};
  table.setAttribute('filter-templates', 'true');
  table.setFilterFields([{key: 'status', label: 'Status'}, {key: 'city', label: 'City'}]);
  table.setTemplates({a: {...copy(stored.a), selected: true}, b: copy(stored.b)});
  Object.defineProperty(view, 'table', {configurable: true, value: Object.assign(table, {
    setDataState() {}, setColumns() {}, setRows() {}, setSort() {}, matches: () => false, closest: () => view,
  })});
  const told = [];
  table.onEmit = (verb, detail) => { told.push(verb); view._onEvent({type: `sf-view-table-${verb}`, detail, target: table, currentTarget: null}); };
  // The screen the person made: the order, the page size, the columns.
  const mine = {sort: order('status', 'desc'), per_page: 100};
  view.query = {...view.query, ...copy(mine)};
  view.columns = [{key: 'status'}];
  view.columnSettings = {status: {width: 300}};
  const apply = () => handlers(table.renderFilterSettingsContextMenu({}), 'click', table.text('filterApplyText', 'filter-apply-text'))[0]({});
  const choose = (key) => { table.selectTempFilterTemplate(key); apply(); };
  return {view, table, told, stored, before, sent, mine, apply, choose, selected: () => table.getSelectedFilterTemplate().key,
    intents: () => sent.map(([intent, {key}]) => [intent, key])};
}

for (const bare of [false, true]) {
  const host = bare ? 'views listed by name' : 'views listed whole';
  test(`${host}: choosing another view opens it and writes neither`, async () => {
    const one = await page({bare});
    one.choose('b');
    await settle();
    assert.deepEqual(one.intents(), [['view.open', 'b']]);
    assert.deepEqual(one.stored, one.before);
    assert.deepEqual(copy([one.view.query.sort, one.view.query.per_page]), [order('city', 'desc'), 50], 'the view chosen is on screen');
  });

  for (const [what, patch] of [['a pin', {pinned: true}], ['the order', {order: 9}], ['the default mark', {default: true}]]) {
    test(`${host}: ${what} writes no order, page size or columns`, async () => {
      const one = await page({bare});
      one.table.patchTempFilterTemplateSettings('b', patch);
      one.apply();
      await settle();
      assert.ok(one.told.includes('template-save'), 'the table still tells the page');
      assert.deepEqual(one.stored, one.before);
    });
  }

  test(`${host}: a new name goes with the view's own order, page size, columns and settings`, async () => {
    const one = await page({bare});
    one.table.saveFilterTemplatePatch('b', {label: 'Kazan'});
    await settle();
    assert.equal(one.stored.b.label, 'Kazan');
    assert.deepEqual(one.stored.b.query, one.before.b.query);
    assert.deepEqual(one.stored.b.layout ?? {}, one.before.b.layout ?? {});
    assert.deepEqual(one.stored.b.settings ?? {}, one.before.b.settings ?? {});
    assert.deepEqual(one.stored.b.roles, one.before.b.roles);
    assert.deepEqual(one.stored.a, one.before.a);
  });
}

test('a view the host did not open is not written: the table is back on the one on screen', async () => {
  for (const answer of [{answer: 'refused', reason: 'x'}, {answer: 'unavailable'}, {answer: 'conflict'}]) {
    const one = await page({open: () => answer});
    one.choose('b');
    await settle();
    assert.deepEqual(one.stored, one.before, answer.answer);
    assert.equal(one.selected(), 'a', answer.answer);
    one.table.saveCurrentFilterTemplateData();
    await settle();
    assert.deepEqual(one.stored.b, one.before.b);
    assert.deepEqual(copy([one.stored.a.query.sort, one.stored.a.query.per_page]), [one.mine.sort, 100]);
  }
});

test('Save pressed while the view is still opening writes nothing over it', async () => {
  let answer;
  const one = await page({open: () => new Promise((done) => { answer = done; })});
  one.choose('b');
  one.table.saveCurrentFilterTemplateData();
  await settle();
  assert.deepEqual(one.stored, one.before);
  answer({answer: 'refused', reason: 'x'});
  await settle();
  assert.equal(one.selected(), 'a');
  assert.equal(one.table.hasUnsavedFilterDataChanges(), true, 'the press is still to be made');
  assert.deepEqual(one.stored, one.before);
});

test('Save still writes the screen into the view on screen, and into no other', async () => {
  const one = await page();
  one.table.saveCurrentFilterTemplateData();
  await settle();
  assert.deepEqual(copy([one.stored.a.query.sort, one.stored.a.query.per_page]), [one.mine.sort, 100]);
  assert.deepEqual(one.stored.b, one.before.b);
});

test('of two views chosen one after the other the last is opened, and the one not opened is left', async () => {
  const waiting = [];
  const one = await page({open: () => new Promise((done) => { waiting.push(done); })});
  one.choose('b');
  one.choose('a');
  await settle();
  waiting[0]({answer: 'applied'});
  await settle();
  waiting[1]({answer: 'refused', reason: 'x'});
  await settle();
  assert.equal(one.selected(), 'b', 'the last view the host opened');
  assert.deepEqual(one.stored, one.before);
});

test('a view opened by the page, or kept from the last visit, is the one Save writes into', async () => {
  const one = await page();
  one.view.openView('b');
  await settle();
  assert.equal(one.selected(), 'b');
  one.view.query = {...one.view.query, per_page: 10};
  one.table.saveCurrentFilterTemplateData();
  await settle();
  assert.equal(one.stored.b.query.per_page, 10);
  assert.deepEqual(one.stored.a, one.before.a);
});

test('the view the host names in its answer is the one the table names', async () => {
  const one = await page({named: 'b'});
  one.view.refresh('named');
  await settle();
  assert.equal(one.selected(), 'b');
  // A host that goes on naming it does not take a later choice back.
  one.choose('a');
  await settle();
  assert.equal(one.selected(), 'a');
  assert.deepEqual(one.stored, one.before);
});

test('the versions: sf-view 1.56.1 and sf-view-table 1.46.5 (patch), journalled', () => {
  for (const [folder, from, to] of [['view', '1.56.0', '1.56.1'], ['view-table', '1.46.4', '1.46.5']]) {
    const component = JSON.parse(readFileSync(new URL(`../src/smart/${folder}/component.json`, import.meta.url), 'utf8'));
    assert.equal(component['x-history'].find((one) => one.version === to)?.kind, 'patch');
    assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === from && one.to === to), folder);
  }
});
