import assert from 'node:assert/strict';
import test from 'node:test';
import {handlers, tableClass} from './fixtures/class-harness.mjs';
import {connect, DataView, tick} from './fixtures/view-harness.mjs';

// The window «Сохранить» of the table, a name typed that a view there has. It sent no
// revision, so a view another person had changed meanwhile was written over without a
// word (2026-12-30); and it closed with the press, so a refusal took the name and the
// ticks with it. The real table saves by its form, its events go to the real sf-view.
const Table = tableClass();
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const settle = async (turns = 10) => { for (let turn = 0; turn < turns; turn += 1) await tick(); };
const view = (key, label, revision = 'r1') => ({key, label, level: 'personal', ...(revision ? {revision} : {}), query: {sort: [], per_page: 25}, layout: {columns: [{key: 'title'}]}, settings: {filter_fields: ['status']}});

// A host that compares the revision it is given, and takes a write without one.
async function page(list, {conflict = () => ({}), lists = true, applied = () => ({})} = {}) {
  const stored = new Map(list.map((one) => [one.key, one]));
  const sent = [];
  const reads = [];
  const said = [];
  let hold = null;
  let given = 0;
  const host = new DataView();
  connect(host);
  const port = (name) => ({version: '1.19.0', capabilities: ['saved-views'], name, raise: async (intent, payload) => {
    if (intent === 'query.change') {
      reads.push(payload.reason);
      return {answer: 'applied', sequence: payload.sequence, data: {records: [], columns: [{key: 'title'}], total: 0,
        ...(lists || !given++ ? {saved_views: copy([...stored.values()])} : {}), echo: {sort: [], per_page: 25}}};
    }
    if (intent !== 'view.save') return {answer: 'applied'};
    sent.push(copy(payload));
    if (hold) await hold.promise;
    const held = stored.get(payload.key);
    if (held?.revision && payload.revision !== undefined && payload.revision !== held.revision) return {answer: 'conflict', reason: 'stale-revision', ...conflict(held, stored)};
    stored.set(payload.key, {...held, ...copy(payload), ...(held?.revision ? {revision: `${held.revision}+`} : {})});
    return {answer: 'applied', ...applied(stored.get(payload.key))};
  }});
  host.notify = (text) => { if (text) said.push(text); return host; };
  host.setHostPort(port('one'));
  await settle();
  const table = new Table();
  Object.assign(table, {getPortalContainer: () => ({}), hidePortal() {}, stopContextMenuPositions() {}, unbindContextEvent() {}, unbindContextViewport() {},
    setDataState() {}, setColumns() {}, setRows() {}, setSort() {}, matches: () => false, closest: () => host});
  table.setAttribute('filter-templates', 'true');
  table.setFilterFields([{key: 'status', label: 'Status'}]);
  table.setTemplates(Object.fromEntries(list.map((item) => [item.key, copy(item)])));
  Object.defineProperty(host, 'table', {configurable: true, value: table});
  table.onEmit = (verb, detail) => host._onEvent({type: `sf-view-table-${verb}`, detail, target: table, currentTarget: null});
  const draw = () => table.renderFilterFavoritesContextMenu({x: 0, y: 0});
  const one = {host, table, stored, sent, reads, said, port, draw,
    isOpen: () => table.state.contextMenu?.open === true && table._saveForm !== null,
    open(name) { table.closeContextMenu(false); table.set({contextMenu: {open: true, menu: 'filter-favorites'}}); draw(); if (name) table.set({saveInputValue: name}); },
    tick(at, checked) { handlers(draw(), 'change', '').filter((handler) => /form\.template_/u.test(String(handler)))[at]({target: {checked}}); },
    press() {
      const real = globalThis.FormData;
      globalThis.FormData = class { * [Symbol.iterator]() { yield ['template_name', table.state.saveInputValue]; if (table._saveForm?.template_default) yield ['template_default', '1']; } };
      try { table.refs.templateForm = {value: {}}; return table.saveFilterTemplate(); } finally { globalThis.FormData = real; }
    },
    hold() { hold = {}; hold.promise = new Promise((done) => { hold.done = done; }); },
    async release() { hold?.done(); hold = null; await settle(); }};
  return one;
}
const theirs = (one, key, over = {}) => one.stored.set(key, {...one.stored.get(key), revision: 'r2', settings: {filter_fields: ['theirs']}, ...over});
const NEW_NAME = '{"key":"NEW","label":"Next","query":{"sort":[],"per_page":25},"roles":{},"layout":{"columns":[{"key":"title"}]},"settings":{"filter_fields":[]}}';
const NO_REVISION = '{"key":"b","label":"Mine","query":{"sort":[],"per_page":25},"roles":{},"layout":{"columns":[{"key":"title"}]},"settings":{"filter_fields":[]}}';
const LIST = () => [view('a', 'All'), view('b', 'Mine')];

test('under the name of a view there the form sends its revision; saved, the window closes', async () => {
  const one = await page(LIST());
  one.open('Mine');
  one.press();
  await settle();
  assert.deepEqual([one.sent[0].key, one.sent[0].revision], ['b', 'r1']);
  assert.equal(one.isOpen(), false);
  assert.deepEqual(one.said, []);
});

test('a view changed elsewhere is not written over: the form stays as filled in, and the next press goes over the new revision', async () => {
  for (const [name, conflict, lists] of [['said bare', () => ({}), true], ['with its revision', (held) => ({current_revision: held.revision}), true],
    ['with the list', (_held, stored) => ({data: {saved_views: copy([...stored.values()])}}), true], ['with its revision, no list read', (held) => ({current_revision: held.revision}), false]]) {
    for (const key of ['a', 'b']) {
      const one = await page(LIST(), {conflict, lists});
      const label = one.stored.get(key).label;
      theirs(one, key);
      const held = copy(one.stored.get(key));
      one.open(label);
      one.tick(0, true);
      one.press();
      await settle();
      const why = `${name}, ${key}`;
      assert.deepEqual(one.stored.get(key), held, why);
      assert.equal(one.said.length, 1, why);
      assert.equal(one.isOpen(), true, why);
      assert.deepEqual([one.table.state.saveInputValue, one.table._saveForm.template_default, one.table._saveForm.saving], [label, true, false], why);
      if (lists) assert.deepEqual(copy(one.host.savedViews.find((item) => item.key === key).settings), {filter_fields: ['theirs']}, 'what it holds now is on the page');
      one.press();
      await settle();
      assert.deepEqual(one.sent.map((payload) => payload.revision), ['r1', 'r2'], why);
      assert.equal(one.isOpen(), false, why);
    }
  }
});

test('changed once more before the next press: told again, not written over', async () => {
  const one = await page(LIST(), {lists: false, conflict: (held) => ({current_revision: held.revision})});
  theirs(one, 'b');
  one.open('Mine');
  one.press();
  await settle();
  theirs(one, 'b', {revision: 'r3'});
  one.press();
  await settle();
  assert.equal(one.stored.get('b').revision, 'r3');
  assert.equal(one.said.length, 2);
  one.press();
  await settle();
  assert.deepEqual(one.sent.map((payload) => payload.revision), ['r1', 'r2', 'r3']);
});

test('the view on screen goes over the revision it was opened at, not one the list brought since', async () => {
  const one = await page(LIST());
  theirs(one, 'a');
  await one.host.refresh('refresh');
  await settle();
  assert.equal(one.host.savedViews[0].revision, 'r2');
  one.open('All');
  one.press();
  await settle();
  assert.equal(one.sent[0].revision, 'r1');
  assert.equal(one.said.length, 1);
});

test('while the answer is on its way a second press sends nothing, and the button says so', async () => {
  const one = await page(LIST());
  const busy = () => { const {strings, values} = one.draw(); return values[strings.findIndex((text) => /\?loading=$/u.test(text))]; };
  one.open('Mine');
  assert.equal(busy(), false);
  one.hold();
  one.press();
  assert.equal(busy(), true);
  one.press();
  one.table.set({saveInputValue: 'Other'});
  one.press();
  await settle();
  assert.equal(one.sent.length, 1);
  // Closed and opened again: the same name is still on its way, and the answer
  // closes nothing that was opened since.
  one.open('Mine');
  one.press();
  assert.equal(one.sent.length, 1);
  assert.equal(busy(), true);
  await one.release();
  assert.equal(one.isOpen(), true);
  assert.equal(busy(), false);
});

test('closed while it waits, refused after that: said, and nothing opens or closes', async () => {
  const one = await page(LIST());
  theirs(one, 'b');
  one.open('Mine');
  one.hold();
  one.press();
  await settle();
  one.table.closeContextMenu(false);
  await one.release();
  assert.equal(one.isOpen(), false);
  assert.equal(one.said.length, 1);
  assert.equal(one.stored.get('b').revision, 'r2');
});

test('the list is left while it waits: the window goes with it, the answer touches nothing of the new list', async () => {
  const one = await page(LIST());
  theirs(one, 'b');
  one.open('Mine');
  one.hold();
  one.press();
  await settle();
  one.host.setHostPort(one.port('two'));
  await settle();
  assert.equal(one.isOpen(), false);
  one.open('Mine');
  const form = one.table._saveForm;
  await one.release();
  assert.equal(one.table._saveForm, form);
  assert.equal(one.said.length, 0);
  one.press();
  await settle();
  assert.equal(one.sent.length, 2, 'a save of the new list is not held by the old one');
});

test('refused or unavailable: the form stays; a list read meanwhile does not take the name typed', async () => {
  for (const answer of [{answer: 'refused', message: 'No.'}, {answer: 'unavailable'}, new Error('gone')]) {
    const one = await page(LIST());
    const {raise} = one.host.hostPort;
    one.host.hostPort.raise = (intent, payload) => { if (intent !== 'view.save') return raise(intent, payload); if (answer instanceof Error) throw answer; return answer; };
    one.open('Next');
    one.tick(1, true);
    one.press();
    await settle();
    one.table.setTemplates({a: view('a', 'All', 'r9')});
    one.table.selectFilterTemplate('b');
    assert.equal(one.isOpen(), true);
    assert.deepEqual([one.table.state.saveInputValue, one.table._saveForm.template_save_for_all, one.table._saveForm.saving], ['Next', true, false]);
  }
});

test('a press on the message or on a question of the host leaves the form; a press on the page closes it', async () => {
  const one = await page(LIST());
  one.open('Mine');
  one.table.isContextMenuEvent = () => false;
  const press = (found) => one.table.contextEvent({composedPath: () => [{matches: (selector) => selector.includes(found)}, {}]});
  press('.sf-notifications');
  press('[role="dialog"]');
  assert.equal(one.isOpen(), true);
  press('nothing of these');
  assert.equal(one.isOpen(), false);
});

test('the same person saves twice in a row where the views come with the first answer alone: no refusal of one\'s own save', async () => {
  for (const [name, applied, revision] of [['no revision named', () => ({}), undefined], ['named', (held) => ({revision: held.revision}), 'r1+']]) {
    for (const key of ['a', 'b']) {
      const one = await page(LIST(), {lists: false, applied});
      for (let time = 0; time < 2; time += 1) { one.open(one.stored.get(key).label); one.press(); await settle(); }
      assert.deepEqual([one.sent.map((payload) => payload.revision), one.said], [['r1', revision], []], `${name}, ${key}`);
      assert.equal(one.isOpen(), false);
      // «Сохранить» itself, after the form.
      one.table.setTemplates(Object.fromEntries(one.host.savedViews.map((item) => [item.key, item])));
      one.table.dispatchFilterTemplateSave(key);
      await settle();
      assert.deepEqual(one.said, [], `${name}, ${key}: the ordinary save`);
      assert.equal(one.sent.length, 3);
    }
  }
});

test('a host that gives neither the views nor the revision: told once, then saved', async () => {
  const one = await page(LIST(), {lists: false});
  theirs(one, 'b');
  one.open('Mine');
  one.press();
  await settle();
  assert.deepEqual([one.said.length, one.stored.get('b').settings], [1, {filter_fields: ['theirs']}]);
  one.press();
  await settle();
  assert.deepEqual([one.sent.map((payload) => payload.revision), one.isOpen()], [['r1', undefined], false]);
});

test('what the host keeps in the settings of the view and the form does not know goes back', async () => {
  const kept = {filter_fields: ['status'], x_host: {a: 1}, widths: {title: 200}};
  const one = await page([view('a', 'All'), {...view('b', 'Mine'), settings: kept}]);
  one.open('Mine');
  one.press();
  await settle();
  assert.deepEqual(one.sent[0].settings, {...kept, filter_fields: []}, 'the fields of the filter are those on screen');
  one.open('Next');
  one.press();
  await settle();
  assert.deepEqual(one.sent[1].settings, {filter_fields: []}, 'a new one takes nothing from another');
});

// The requests as 27d0496d sent them, to the byte.
test('a new name, and a host without revisions, are sent what they were', async () => {
  const bytes = (payload) => JSON.stringify(payload).replace(/filter_template_\d+/u, 'NEW');
  const fresh = await page(LIST());
  fresh.open('Next');
  fresh.press();
  await settle();
  assert.equal(bytes(fresh.sent[0]), NEW_NAME);
  const plain = await page([view('a', 'All', null), view('b', 'Mine', null)]);
  plain.open('Mine');
  plain.press();
  await settle();
  assert.equal(bytes(plain.sent[0]), NO_REVISION);
  assert.equal(plain.isOpen(), false);
});

test('a table on its own closes the window with the press, as before', () => {
  const table = new Table();
  Object.assign(table, {getPortalContainer: () => ({}), hidePortal() {}, stopContextMenuPositions() {}, unbindContextEvent() {}, unbindContextViewport() {}});
  table.set({contextMenu: {open: true, menu: 'filter-favorites'}, saveInputValue: 'X'});
  const real = globalThis.FormData;
  globalThis.FormData = class { * [Symbol.iterator]() { yield ['template_name', 'X']; } };
  try { table.refs.templateForm = {value: {}}; table.saveFilterTemplate(); } finally { globalThis.FormData = real; }
  assert.equal(table.state.contextMenu.open, false);
});
