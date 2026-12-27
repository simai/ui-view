import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {connect, DataView, tick} from './fixtures/view-harness.mjs';

// Larena, 2026-12-27: an open view could not be saved after a sort or another
// page size. A view keeps its order (owner decision C414), not its conditions.
// The real head over the real sf-view; the host keeps the views as they are
// saved. By real presses: tests/browser/view-order-is-the-views.browser.mjs.
const headSource = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, 'const menuOpen = null;');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(headSource).toString('base64')}`);
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const settle = async () => { for (let turn = 0; turn < 12; turn += 1) await tick(); };
const NAME = [{key: 'name', direction: 'asc'}];
const DATE = [{key: 'date', direction: 'desc'}];
const HOST = [{key: 'id', direction: 'asc'}];
const store = new Map();
// The global object the view's code runs over (tests/fixtures/view-harness.mjs).
DataView.prototype.setHostPort.constructor('return globalThis')().SF = {Preferences: {
  read: (key) => copy(store.get(key)) ?? null, write: (key, value) => { store.set(key, copy(value)); }, subscribe: () => () => {},
}};

/** `own`: the open view's saved query; `level` its level; `bare`: saves are answered without the list. */
async function open({own, settings, level = 'personal', bare = false, views = true, stored, permissions = {}, capabilities = ['saved-views'], kept} = {}) {
  store.clear();
  if (kept) store.set('sf-table/list', {v: 1, ...kept});
  const list = views ? [{key: 'A', label: 'A', level, revision: 1, ...(own ? {query: copy(own)} : {}), ...(settings ? {settings} : {}), ...copy(stored ?? {})}, {key: 'B', label: 'B', level, revision: 1, query: {sort: NAME}}] : [];
  const sent = [];
  const held = [];
  const page = {holding: null};
  const view = new DataView();
  view.notify = () => {};
  view.setAttribute('preferences-key', 'list');
  view._syncHead = () => {};
  connect(view);
  view.setAttribute('head', 'list');
  const head = new ListHead(view, {text: (key) => key, raise: (intent, payload) => view._raise(intent, payload)});
  head.render = () => {};
  head.description = {fields: [{key: 'status', label: 'Status', propertyType: 'choice'}], layouts: ['table'], permissions};
  view._head = head;
  view.setHostPort({version: '1.18.0', capabilities, raise: async (intent, payload) => {
    sent.push({intent, ...copy(payload)});
    if (page.holding === intent) await new Promise((done) => held.push(done));
    const saved = () => ({saved_views: copy(list)});
    if (intent === 'query.change') {
      const {query} = payload;
      return {answer: 'applied', sequence: payload.sequence, data: {records: [], total: 0, ...saved(),
        echo: {...query, sort: query.sort?.length ? query.sort : HOST}}};
    }
    if (intent === 'view.open') return {answer: 'applied', data: {echo: {sort: [], ...copy(list.find((one) => one.key === payload.key).query)}}};
    if (intent === 'view.save') {
      const at = list.findIndex((one) => one.key === payload.key);
      const next = {key: payload.key, label: payload.label, level, revision: (list[at]?.revision ?? 0) + 1, query: payload.query, settings: payload.settings};
      if (at < 0) list.push(next); else list[at] = next;
      return bare ? {answer: 'applied'} : {answer: 'applied', data: saved()};
    }
    return {answer: 'applied'};
  }});
  await settle();
  view.table.closest = () => view;
  const event = (type, detail) => view._onEvent({type, detail, target: view.table, currentTarget: null});
  return Object.assign(page, {view, head, sent, list, settle,
    sort: async (key, direction) => { event('sf-view-table-sort-change', {key, direction}); await settle(); },
    size: async (value) => { event('sf-pagination-size-change', {'page-size': value}); await settle(); },
    press: async (method) => { head[method](); await settle(); },
    release: async () => { page.holding = null; for (const done of held.splice(0)) done(); await settle(); },
    order: () => copy(view.query.sort), state: () => [head.viewChanged, head.viewSavable],
    last: (intent) => sent.filter((one) => one.intent === intent).at(-1)});
}

for (const level of ['personal', 'shared']) {
  test(`a sorted ${level} view is saved with its order`, async () => {
    const page = await open({own: {sort: NAME, per_page: 20}, level});
    await page.press('_resetView');
    await page.view.openView('A');
    await settle();
    assert.deepEqual(page.state(), [false, false]);
    await page.sort('date', 'desc');
    assert.deepEqual(page.state(), [true, true]);
    await page.press('_saveOpenView');
    assert.deepEqual(page.last('view.save').query.sort, DATE);
    assert.deepEqual(page.state(), [false, false]);
    assert.deepEqual(copy(page.list[0].query.sort), DATE);
  });
}

test('sorted back by hand it is no change', async () => {
  const page = await open({own: {sort: NAME}});
  await page.view.openView('A');
  await settle();
  await page.sort('date', 'desc');
  await page.sort('name', 'asc');
  assert.deepEqual(page.state(), [false, false]);
});

test('«Сбросить изменения» brings the view\'s own order and size back, writes nothing, leaves the conditions', async () => {
  const page = await open({own: {sort: [{field: 'name', dir: 'asc'}], per_page: 20}});
  await page.view.changeQuery({filters: {status: {operator: 'in', values: ['new']}}, search: 'x'}, 'filter');
  await settle();
  assert.deepEqual(page.state(), [false, false], 'conditions and a search are no change of the view');
  await page.view.openView('A');
  await settle();
  await page.view.changeQuery({filters: {status: {operator: 'in', values: ['new']}}, search: 'x'}, 'filter');
  await settle();
  await page.sort('date', 'desc');
  await page.size(50);
  assert.equal(page.head.viewChanged, true);
  await page.press('_resetView');
  assert.deepEqual([page.order(), page.view.query.per_page], [NAME, 20]);
  assert.deepEqual(copy([page.view.query.filters, page.view.query.search]), [{status: {operator: 'in', values: ['new']}}, 'x']);
  assert.deepEqual(page.state(), [false, false]);
  assert.equal(page.sent.some(({intent}) => intent === 'view.save'), false);
  const kept = store.get(page.view.preferencesKey);
  assert.deepEqual([kept.sort, kept.pageSize], [NAME, 20], 'the next visit does not bring the dropped order back');
});

test('another page size alone is saved, and brought back', async () => {
  const page = await open();
  await page.size(50);
  assert.deepEqual(page.state(), [true, true]);
  await page.press('_resetView');
  assert.equal(page.view.query.per_page, 20);
  await page.size(50);
  await page.press('_saveOpenView');
  assert.equal(page.last('view.save').query.per_page, 50);
  assert.deepEqual(page.state(), [false, false]);
});

test('a view that keeps no order: unchanged as the host opens it, then compared with that', async () => {
  const page = await open();
  assert.deepEqual([page.order(), page.state()], [HOST, [false, false]]);
  await page.sort('date', 'desc');
  assert.deepEqual(page.state(), [true, true]);
  await page.press('_resetView');
  assert.deepEqual([page.order(), page.state()], [HOST, [false, false]]);
});

test('an order nobody pressed here is no change: the browser\'s, kept from the last visit', async () => {
  const page = await open({own: {sort: NAME, per_page: 20}, kept: {sort: DATE, pageSize: 50}});
  assert.deepEqual([page.order(), page.view.query.per_page], [DATE, 50]);
  assert.deepEqual(page.state(), [false, false]);
});

test('a filter field added is a change of a personal view too, saved and brought back', async () => {
  for (const level of ['personal', 'shared']) {
    const page = await open({level, settings: {filter_fields: [], layout: 'table'}});
    assert.deepEqual(page.state(), [false, false]);
    page.head._query({filters_chosen: ['status']});
    await settle();
    assert.deepEqual(page.state(), [true, true], level);
    await page.press('_resetView');
    assert.deepEqual([[...page.head.chosen], page.state()], [[], [false, false]]);
    page.head._query({filters_chosen: ['status']});
    await page.press('_saveOpenView');
    assert.deepEqual([...page.last('view.save').settings.filter_fields], ['status']);
    assert.deepEqual(page.state(), [false, false]);
  }
});

test('another view opened: the order of the one left is no change of it', async () => {
  const page = await open({own: {sort: DATE}});
  await page.sort('date', 'asc');
  page.head._openSavedView('B');
  await settle();
  assert.deepEqual([page.order(), page.state()], [NAME, [false, false]]);
});

test('saved, answered without the list: saved all the same; sorted again meanwhile: still to save', async () => {
  const page = await open({own: {sort: NAME}, bare: true});
  await page.sort('date', 'desc');
  await page.press('_saveOpenView');
  assert.deepEqual(page.state(), [false, false]);
  for (const bare of [true, false]) {
    const again = await open({own: {sort: NAME}, bare});
    await again.sort('date', 'desc');
    again.holding = 'view.save';
    await again.press('_saveOpenView');
    await again.sort('id', 'desc');
    await again.release();
    assert.deepEqual(again.state(), [true, true], `bare: ${bare}`);
    await again.press('_resetView');
    assert.deepEqual(again.order(), DATE);
  }
});

test('where no save is offered the order waits for nothing', async () => {
  const page = await open({own: {sort: NAME}, capabilities: []});
  await page.sort('date', 'desc');
  assert.deepEqual(page.state(), [false, false]);
});

test('a list with no view: a new one is saved with the order on screen', async () => {
  const page = await open({views: false});
  await page.sort('date', 'desc');
  assert.equal(page.head.zoneUseful, true, 'the views button, and «Сохранить как новое» in its menu, are there');
  await page.view.saveView({key: 'n', label: 'New', settings: {}});
  await settle();
  assert.deepEqual(page.last('view.save').query.sort, DATE);
  assert.deepEqual(page.state(), [false, false]);
});

for (const level of ['personal', 'shared']) {
  test(`a sorted ${level} view goes back with everything the host holds of it`, async () => {
    const intent = level === 'shared' ? 'view.save_shared' : 'view.save';
    const page = await open({level, permissions: {shared_settings: true}, capabilities: ['saved-views', 'shared-saved-views'],
      stored: {roles: {title: 'name', status: 'state'}, layout: {columns: [{key: 'old'}], frozen: 2}, settings: {layout: 'table', layouts: {board: {lane_field: 'status'}}},
        query: {sort: NAME, group: 'status', filters: {status: {operator: 'in', values: ['new']}}, search: 'x'}}});
    await page.view.openView('A');
    await settle();
    await page.sort('date', 'desc');
    await page.press('_saveOpenView');
    const {roles, layout, settings, query} = copy(page.last(intent));
    assert.deepEqual(roles, {title: 'name', status: 'state'});
    assert.equal(layout.frozen, 2);
    assert.deepEqual(layout.columns, copy(page.view.columns), 'the columns are those on screen');
    assert.deepEqual(settings.layouts, {board: {lane_field: 'status'}});
    assert.deepEqual([query.sort, query.group], [DATE, 'status']);
    assert.deepEqual([query.filters, query.search], [undefined, undefined], 'the conditions are not the view\'s (C414)');
  });
}

// The guide «Представления» and port 1.16.0: a system view is never written, what
// was changed in it is saved as the person's own.
for (const level of ['system', 'package']) {
  test(`a sorted ${level} view is not written: «Сохранить как моё» asks for a name and makes a view of the person's own`, async () => {
    const page = await open({level, stored: {roles: {title: 'name'}, settings: {layout: 'table', layouts: {board: {lane_field: 'status'}, table: {lines: true}}}, query: {sort: NAME}}});
    await page.view.openView('A');
    await settle();
    assert.deepEqual([page.state(), page.head.saveLevel], [[false, false], 'copy']);
    await page.sort('date', 'desc');
    assert.deepEqual(page.state(), [true, true]);
    const asked = [];
    page.head._openKind = (kind) => { asked.push(kind); };
    await page.press('_saveOpenView');
    assert.deepEqual([asked, page.last('view.save')], [['view-new'], undefined]);
    const fields = {'[data-name]': {value: 'Моё'}, '[data-shared]': null};
    page.head._settings = {table: {density: 'compact'}};
    const press = {closest: (selector) => (selector === '[data-act]' ? press : null), getAttribute: () => 'view-save-new'};
    page.head._onPanelClick({target: press}, {querySelector: (selector) => fields[selector] ?? null, querySelectorAll: () => []});
    await settle();
    const made = copy(page.last('view.save'));
    assert.notEqual(made.key, 'A');
    assert.deepEqual([made.label, made.revision, made.query.sort, made.roles], ['Моё', undefined, DATE, {title: 'name'}]);
    assert.deepEqual(made.settings.layouts, {board: {lane_field: 'status'}, table: {lines: true, density: 'compact'}});
    assert.deepEqual(copy(page.list[0].query.sort), NAME, 'the system view is as it was');
    await page.press('_resetView');
    assert.deepEqual([page.order(), page.state()], [NAME, [false, false]]);
  });
}

test('the button of a changed system view names what it does and opens the name window', () => {
  assert.match(headSource, /this\.saveLevel === "copy" \? "headViewSaveMine" : "headViewChanged"/u);
  const view = {savedViews: [{key: 'A', level: 'system'}], query: {}, hostOffers: () => true, _givenView: 'A', _openedLook: {key: 'A', fields: null, order: NAME, from: {sort: NAME}}, layoutKind: 'table'};
  view.query = {view: {id: 'A'}, sort: DATE};
  const head = new ListHead(view, {text: (key) => key});
  const shown = [];
  head._show = (kind) => { shown.push(kind); };
  const popover = {__sfViewHeadKind: null, getAttribute: () => 'state', setAttribute: () => {}, querySelector: () => null, closest() { return this; }};
  head.root = {contains: () => true, querySelectorAll: () => []};
  head._markTrigger = () => {};
  let held = false;
  head._onPopoverOpen({target: popover, preventDefault: () => { held = true; }});
  assert.deepEqual([shown, held], [['view-new'], false]);
});

test('a host that keeps no views offers no copy of a system view', async () => {
  const page = await open({level: 'system', own: {sort: NAME}, capabilities: []});
  await page.sort('date', 'desc');
  assert.deepEqual([page.head.saveLevel, page.state()], [null, [false, false]]);
});
