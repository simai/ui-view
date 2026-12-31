import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';
import {connect, DataView, tick} from './fixtures/view-harness.mjs';
import {headImports} from './fixtures/head-imports.mjs';

// A view saved beside the open one, and what the person changes while the answer is
// on its way (2026-12-30): a column's width went into the view left and off the
// screen. The real table under the real sf-view, over a host that keeps the columns
// of each view as Larena does. By the mouse: tests/browser/view-save-form.browser.mjs.
const source = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, headImports);
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const settle = async () => { for (let turn = 0; turn < 30; turn += 1) await tick(); };
const KEYS = ['a', 'b', 'c'];
const KEPT = ['visible', 'order', 'width', 'min_width', 'priority', 'sticky'];
const kept = (options) => Object.fromEntries(Object.entries(options ?? {}).filter(([name, value]) => KEPT.includes(name) && value != null));
const layerOf = (columns) => Object.fromEntries(Object.entries(columns).map(([key, options]) => [key, kept(options)]).filter(([, options]) => Object.keys(options).length));
const sort = (direction) => [{key: 'a', direction}];

function rootElement() {
  const marks = new Set();
  const watchers = new Set();
  const mark = (name, on) => {
    marks[on ? 'add' : 'delete'](name);
    for (const watcher of watchers) queueMicrotask(() => watchers.has(watcher) && watcher.told([], watcher));
  };
  return {element: {classList: {add: (name) => mark(name, true), remove: (name) => mark(name, false)}, hasAttribute: (name) => marks.has(name),
    setAttribute: (name) => mark(name, true), removeAttribute: (name) => mark(name, false)},
  Observer: class { constructor(told) { this.told = told; } observe() { watchers.add(this); } disconnect() { watchers.delete(this); } }};
}

// lists: the answer to settings.save_personal brings the columns with the change in them, as Larena's.
async function open({way = 'save', lists = true, columns = {}} = {}) {
  globalThis.SF = {...globalThis.SF, Preferences: {read: () => null, write() {}, subscribe: () => () => {}}};
  const page = rootElement();
  const Table = tableClass({document: {documentElement: page.element}, MutationObserver: page.Observer, getComputedStyle: () => ({direction: 'ltr', getPropertyValue: () => ''})});
  const table = new Table();
  const host = new DataView();
  connect(host);
  Object.assign(table, {setDataState() {}, setRows() {}, setSort() {}, syncSelectionPort() {}, matches: () => false, closest: () => host, getPortalContainer: () => ({}), hidePortal() {},
    showColumnResizeGuide() {}, hideColumnResizeGuide() {}, widthBesideResized: () => null, passSpareRoom() {}, suppressNextHeaderClick() {}});
  const drawnWidth = (key) => table.getColumnSetting(key).width ?? '100px';
  table.freezeColumnsWidthForResize = () => ({});
  table.setAttribute('preferences-key', 'list');
  table.setAttribute('filter-templates', 'true');
  table.setFilterFields([{key: 'status', label: 'Status'}, {key: 'city', label: 'City'}]);
  Object.defineProperty(host, 'table', {configurable: true, value: table});
  table.onEmit = (verb, detail) => host._onEvent({type: `sf-view-table-${verb}`, detail, target: table, currentTarget: null});
  const view = (key, label, level) => ({key, label, level, revision: 1, query: {sort: sort('asc'), per_page: 20}, roles: {}, settings: {filter_fields: ['status'], layout: 'table'}});
  const stored = new Map([['t', view('t', 'Team', 'shared')], ['o', view('o', 'Other', 'personal')]]);
  const layers = {t: copy(columns), o: {}};
  let opened = 't';
  const entry = (key) => ({...copy(stored.get(key)), layout: {columns: Object.entries(layers[key]).map(([name, options]) => ({key: name, ...options}))}});
  const settings = () => ({layers: {personal: {revision: stored.get(opened).revision, columns: copy(layers[opened])}}, target: {kind: 'saved_view', key: opened, revision: stored.get(opened).revision}});
  const drawn = () => KEYS.map((key) => ({key, pinned: false, ...(lists ? layers[opened][key] : {})}));
  const one = {host, table, stored, layers, writes: [], saved: [], said: [], intents: [], answer: null};
  let [gate, slow] = [null, null];
  host.setHostPort({version: '1.19.0', capabilities: ['personal-column-settings', 'saved-views'], describe: async () => ({permissions: {}}), raise: async (intent, payload) => {
    one.intents.push(intent);
    if (intent === 'query.change') return {answer: 'applied', sequence: payload.sequence, data: {records: [], total: 0, columns: drawn(), column_settings: settings(), saved_views: [...stored.keys()].map(entry),
      echo: {sort: payload.query.sort, per_page: payload.query.per_page, view: payload.query.view, filters: {}}}};
    if (intent === 'view.open') { opened = payload.key; return {answer: 'applied', data: {column_settings: settings()}}; }
    if (intent === 'settings.save_personal') {
      one.writes.push({view: opened, base: payload.base_revision, columns: layerOf(payload.columnSettings)});
      if (slow) await slow.wait;
      if (payload.base_revision !== stored.get(opened).revision) return {answer: 'conflict', current_revision: stored.get(opened).revision, data: {column_settings: settings()}};
      layers[opened] = layerOf(payload.columnSettings);
      stored.get(opened).revision += 1;
      return {answer: 'applied', data: {column_settings: settings(), ...(lists ? {columns: drawn()} : {})}};
    }
    if (intent === 'view.save') {
      one.saved.push(copy(payload));
      if (gate) await gate.wait;
      if (one.answer) return one.answer;
      stored.set(payload.key, {...copy(payload), level: 'personal', revision: 1});
      layers[payload.key] = layerOf(Object.fromEntries(payload.layout.columns.map(({key, ...options}) => [key, options])));
      return {answer: 'applied', key: payload.key};
    }
    return {answer: 'applied'};
  }});
  host.notify = (text) => { if (text) one.said.push(text); return host; };
  await settle();
  let head = null;
  if (way === 'head') {
    host._syncHead = () => {};
    host.setAttribute('head', 'list');
    head = new ListHead(host, {text: (key) => key, raise: (intent, payload) => host._raise(intent, payload)});
    head.render = () => {};
    head.description = {fields: [{key: 'status', label: 'Status'}, {key: 'city', label: 'City'}], layouts: ['table'], permissions: {}};
    host._head = head;
  }
  host._setLayout?.('table');
  await host.openView?.('t');
  await settle();
  if (way !== 'head') table.selectFilterTemplate?.('t');
  host.query = {...host.query, view: {...host.query.view, id: 't'}, sort: sort('asc'), per_page: 20, ...(head ? {filters_chosen: ['status']} : {})};
  host._giveColumnLayer(table);
  await settle();
  one.intents.length = one.writes.length = 0;
  const deferred = () => { const it = {}; it.wait = new Promise((done) => { it.done = done; }); return it; };
  const edge = (key) => table.columnResizeSession({closest: () => ({dataset: {key}, style: {}, getBoundingClientRect: () => ({width: parseFloat(drawnWidth(key))})})});
  // As «Применить» of the filter window.
  const fields = (keys, values) => {
    table.setActiveFilterFields(keys);
    table.set((state) => ({filter: table.patchFilterTemplateData(state.filter, {tags: table.getCurrentFilterTags(state.filter), values}), filterDataDirty: true}), () => table.emitTableEvent('filter-change', table.filterUpdate()));
  };
  const shownFields = () => (head ? copy(host.query.filters_chosen) : [table.getActiveFilterFieldKeys(), copy(table.getCurrentFilterValues())]);
  return Object.assign(one, {head, edge, fields, shownFields, isOpen: () => host._givenView,
    own: () => layerOf(table.getColumnSettings()),
    edit: async (key, patch) => { table.patchColumnSettings(key, patch); await settle(); },
    order: () => table.getColumnItems().map((column) => column.key).filter((key) => KEYS.includes(key)).join(''),
    hold: () => { gate = deferred(); }, release: async () => { const it = gate; gate = null; it?.done(); await settle(); },
    slow: () => { slow = deferred(); }, quick: async () => { const it = slow; slow = null; it.done(); await settle(); },
    save: async () => {
      if (way === 'head') { host.query = {...host.query, filters_chosen: ['city']}; head._saveOpenView(); }
      else if (way === 'save') table.saveCurrentFilterTemplateData();
      else {
        const real = globalThis.FormData;
        globalThis.FormData = class { * [Symbol.iterator]() { yield ['template_name', 'New']; } };
        table._saveForm = table.newSaveForm();
        table._saveForm.typed = true;
        try { table.refs.templateForm = {value: {}}; table.saveFilterTemplate(); } finally { globalThis.FormData = real; }
      }
      await settle();
    }});
}
const WAYS = ['save', 'form', 'head'];

for (const way of WAYS) for (const lists of [true, false]) {
  const name = `${way}, ${lists ? 'the host lists the columns' : 'it does not'}`;
  test(`columns changed while the save is on its way are the new view's, by one write: ${name}`, async () => {
    const one = await open({way, lists, columns: {c: {width: '90px'}}});
    one.hold();
    await one.save();
    assert.equal(one.saved.length, 1);
    await one.edit('a', {width: '333px'});
    await one.edit('b', {visible: false});
    one.table.applyColumnOrder(['c', 'a'], {});
    await settle();
    assert.deepEqual([one.writes, one.order()], [[], 'cab'], 'nothing goes into the view left');
    const shown = one.own();
    await one.release();
    const [{key}] = one.saved;
    assert.deepEqual([one.isOpen(), one.own(), one.order()], [key, shown, 'cab']);
    assert.deepEqual([one.writes.length, one.writes[0].view, one.writes[0].base, one.said], [1, key, 1, []]);
    assert.deepEqual([one.layers[key], one.layers.t], [shown, {c: {width: '90px'}}]);
    // And the next change is the new view's as ever.
    await one.edit('a', {width: '200px'});
    assert.deepEqual([one.writes.length, one.layers[key].a.width, one.layers.t], [2, '200px', {c: {width: '90px'}}]);
  });

  test(`columns changed before the press are in the view saved: ${name}`, async () => {
    const one = await open({way, lists});
    await one.edit('a', {width: '333px'});
    await one.edit('b', {visible: false});
    const shown = one.own();
    await one.save();
    const [{key}] = one.saved;
    assert.deepEqual([one.isOpen(), one.own(), one.layers[key], one.writes.length], [key, shown, shown, 2]);
  });
}

test('a width still on its way to the view left when «Сохранить» is pressed stays in both; the one after it goes to the new one alone', async () => {
  const one = await open();
  one.slow();
  await one.edit('a', {width: '111px'});
  await one.edit('a', {width: '222px'});
  one.hold();
  await one.save();
  await one.edit('b', {width: '333px'});
  await one.release();
  await one.quick();
  const [{key}] = one.saved;
  assert.deepEqual([one.isOpen(), one.own()], [key, {a: {width: '222px'}, b: {width: '333px'}}]);
  assert.deepEqual(one.layers[key], {a: {width: '222px'}, b: {width: '333px'}});
  assert.equal(JSON.stringify(one.layers.t).includes('333px'), false);
});

test('not saved: the list stays, the columns changed meanwhile are on screen and kept in the view that is open', async () => {
  for (const way of WAYS) for (const answer of [{answer: 'refused', reason: 'forbidden'}, {answer: 'conflict', current_revision: 5}]) {
    const one = await open({way});
    one.answer = answer;
    one.hold();
    await one.save();
    await one.edit('a', {width: '333px'});
    await one.release();
    assert.deepEqual([one.isOpen(), one.own(), one.layers.t, one.writes.length], ['t', {a: {width: '333px'}}, {a: {width: '333px'}}, 1], `${way} ${answer.answer}`);
    await one.edit('a', {width: '200px'});
    assert.equal(one.layers.t.a.width, '200px');
  }
});

test('a list read while the save is on its way, and a slow write into the new view, take nothing off the screen', async () => {
  const one = await open({columns: {c: {width: '90px'}}});
  one.hold();
  await one.save();
  await one.edit('a', {width: '333px'});
  await one.host.refresh('refresh');
  await settle();
  const all = {a: {width: '333px'}, c: {width: '90px'}};
  assert.deepEqual([one.own(), one.writes], [all, []]);
  // The host adds a width of its own to the new view: under the person's change.
  const {raise} = one.host.hostPort;
  one.host.hostPort.raise = async (intent, payload, ...rest) => {
    if (intent === 'view.open') one.layers[payload.key].b = {width: '70px'};
    return raise(intent, payload, ...rest);
  };
  one.slow();
  await one.release();
  const [{key}] = one.saved;
  assert.deepEqual([one.isOpen(), one.own(), one.writes.length], [key, {...all, b: {width: '70px'}}, 1], 'before the write is answered');
  await one.quick();
  assert.deepEqual([one.own(), one.layers[key]], [{...all, b: {width: '70px'}}, {...all, b: {width: '70px'}}]);
});

test('another view opened meanwhile: the columns changed before that are kept in the view left', async () => {
  const one = await open({way: 'head'});
  one.hold();
  await one.save();
  await one.edit('a', {width: '333px'});
  one.head._openSavedView('o');
  await settle();
  await one.release();
  assert.deepEqual([one.isOpen(), one.own(), one.layers.t, one.layers.o], ['o', {}, {a: {width: '333px'}}, {}]);
  await one.edit('b', {width: '200px'});
  assert.deepEqual([one.layers.o, one.layers.t], [{b: {width: '200px'}}, {a: {width: '333px'}}]);
});

test('an edge under the pointer when the answer comes: nothing moves, and the width dropped goes into the new view', async () => {
  for (const before of [false, true]) {
    const one = await open({columns: {c: {width: '90px'}}});
    one.hold();
    await one.save();
    if (before) await one.edit('a', {width: '333px'});
    const drag = one.edge('b');
    drag.start();
    drag.apply(170);
    const was = one.own();
    await one.release();
    const [{key}] = one.saved;
    assert.deepEqual([one.isOpen(), one.own()], [key, was], 'not redrawn under the pointer');
    drag.apply(180);
    drag.end();
    drag.commit(180);
    await settle();
    const all = {...(before ? {a: {width: '333px'}} : {}), b: {width: '180px'}, c: {width: '90px'}};
    assert.deepEqual([one.own(), one.layers[key], one.layers.t, one.said], [all, all, {c: {width: '90px'}}, []], String(before));
  }
});

test('the order, the page size and the filter fields changed meanwhile stay on screen, still to save', async () => {
  const event = (type, detail) => (one) => one.host._onEvent({type, detail, target: one.table, currentTarget: null});
  for (const way of WAYS) {
    for (const [name, change, now] of [
      ['the order', event('sf-view-table-sort-change', {key: 'a', direction: 'desc'}), (one) => copy(one.host.query.sort)],
      ['the page size', event('sf-pagination-size-change', {'page-size': 50}), (one) => one.host.query.per_page],
      ['the fields', (one) => (one.head ? one.host.changeQuery({filters_chosen: ['status', 'city']}, 'filter') : one.fields(['status', 'city'], {city: 'x'})), (one) => one.shownFields()]]) {
      const one = await open({way});
      one.hold();
      await one.save();
      const was = now(one);
      change(one);
      await settle();
      const shown = now(one);
      assert.notDeepEqual(shown, was, `${way}, ${name}: changed`);
      await one.release();
      const [{key}] = one.saved;
      assert.deepEqual([one.isOpen(), now(one)], [key, shown], `${way}, ${name}`);
      // Without the head the table marks the fields and the conditions alone.
      if (one.head) assert.equal(one.head.viewChanged, true, `${way}, ${name}: still to save`);
      else assert.equal(one.table.state.filterDataDirty, name === 'the fields', `${way}, ${name}: still to save`);
    }
  }
});

test('the fields and the conditions changed before the press stay on screen too, and are no change any more; not saved, they are', async () => {
  for (const way of ['save', 'form']) for (const refused of [false, true]) {
    const one = await open({way});
    if (refused) one.answer = {answer: 'refused', reason: 'forbidden'};
    one.fields(['status', 'city'], {city: 'x'});
    await settle();
    const shown = one.shownFields();
    await one.save();
    assert.deepEqual([one.shownFields(), one.table.state.filterDataDirty, one.isOpen() === 't'], [shown, refused, refused], `${way}, ${refused}`);
    assert.deepEqual(one.saved[0].settings.filter_fields, ['status', 'city']);
  }
});
