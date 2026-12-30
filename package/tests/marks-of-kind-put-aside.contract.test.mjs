import assert from 'node:assert/strict';
import test from 'node:test';
import * as boardParts from '../src/smart/view-board/js/board.js';
import * as calendarParts from '../src/smart/view-calendar/js/calendar.js';
import * as cardParts from '../src/smart/view-cards/js/cards.js';
import {fromSource} from './fixtures/class-harness.mjs';
import {list, settle} from './fixtures/marked-list.mjs';

// Records marked in one kind, the table opened, the filter changed there, the kind
// opened again: its marks went with the filter. The part a page wrote itself is put
// aside while another kind is on screen (_swapContent), its own marks in it; the one
// the view made is made anew. The view and the parts are the real ones.
const CLASSES = {
  board: fromSource('src/smart/view-board/index.js', 'SfViewBoard', {...boardParts}),
  cards: fromSource('src/smart/view-cards/index.js', 'SfViewCards', {...cardParts}),
  calendar: fromSource('src/smart/view-calendar/index.js', 'SfViewCalendar', {...calendarParts}),
};
// The harness's base keeps a list of what was said under this name; the calendar's is its own.
const {get} = Object.getOwnPropertyDescriptor(CLASSES.calendar.prototype, 'events');
Object.defineProperty(CLASSES.calendar.prototype, 'events', {configurable: true, get, set() {}});
const FOUND = ['11', '12', '13', '14'];

async function stand(kind, own) {
  const one = await list({total: 20});
  const {host} = one;
  const make = () => {
    const part = new CLASSES[kind]();
    const tag = `sf-view-${kind}`;
    Object.assign(part, {localName: tag, tagName: tag.toUpperCase(), isConnected: true, requestComponentUpdate() {}, _say() {}, word: (key) => key,
      parseJsonAttribute: (_name, fallback) => fallback, contains: () => false, querySelector: () => null, querySelectorAll: () => [],
      matches: (css) => css.split(',').some((name) => name.trim() === tag), closest: (css) => (css === tag ? part : null),
      toggleAttribute: (name, on = !part.hasAttribute(name)) => (on ? part.setAttribute(name, '') : part.removeAttribute(name)),
      remove() { host.children = host.children.filter((child) => child !== part); }});
    part.sfEmit = part.onEmit = (verb, detail) => host._onEvent({type: `${tag}-${verb}`, detail, target: part, currentTarget: null});
    return part;
  };
  // What the view makes of its own is the real part too.
  const append = host.append.bind(host);
  host.append = (...nodes) => nodes.forEach((node) => {
    if (String(node.tagName).toLowerCase() !== `sf-view-${kind}`) return append(node);
    const part = make();
    for (const [name, value] of node.attributes) part.setAttribute(name, value);
    host.children.push(part);
    return part;
  });
  // The code of every kind is here already: nothing to hold a place for.
  host._holdLayoutLoad = () => {};
  // As in a page: a written attribute is told to the element.
  for (const name of ['setAttribute', 'removeAttribute']) {
    const write = host[name].bind(host);
    host[name] = (key, value) => { const was = host.getAttribute(key); write(key, value); if (key === 'layout') host.attributeChangedCallback(key, was, host.getAttribute(key)); };
  }
  const find = host.querySelector.bind(host);
  host.querySelector = (css) => {
    const named = String(css).match(/sf-view-(?:board|cards|calendar|table)/u)?.[0];
    if (!named) return find(css);
    return host.children.find((child) => child.localName === named && (!css.includes('slot="content"') || child.getAttribute('slot') === 'content')) ?? null;
  };
  if (own) { const part = make(); part.setAttribute('slot', 'sf-view-parked'); part.setAttribute('data-sf-view-parked', ''); host.children.push(part); }
  const port = host.hostPort;
  const record = (id) => ({id, revision: '1', title: `Запись ${id}`, actions: ['view'], lane: Number(id) % 2 ? 'a' : 'b', day: '2026-12-30'});
  host.setHostPort({...port, raise: async (intent, payload) => {
    if (intent !== 'query.change') return port.raise(intent, payload);
    const filtered = payload.query.filters?.status;
    const records = (filtered ? FOUND : Array.from({length: 20}, (_, at) => String(at + 1))).map(record);
    return {answer: 'applied', sequence: payload.sequence, data: {records, total: records.length, total_exact: true, columns: [{key: 'title', role: 'title'}],
      layouts: {board: {lane_field: 'lane'}, calendar: {date_field: 'day'}},
      ...(host.layoutKind === 'board' ? {lanes: ['a', 'b'].map((value) => ({value, label: value, records: records.filter(({lane}) => lane === value), total: records.length / 2}))} : {})}};
  }});
  await settle();
  one.part = () => host.children.find((child) => child.localName === `sf-view-${kind}` && child.getAttribute('slot') === 'content');
  one.turn = async (name) => { host.switchLayout(name); await settle(); await new Promise((done) => { setTimeout(done, 60); }); await settle(); };
  one.say = () => ({marks: [...one.part().selected].sort(), bar: kind === 'cards' ? one.said().marks : one.part().selected.length, view: host.markedIds.length});
  one.act = async () => {
    if (kind === 'cards') await one.press('selection');
    // The bar of a board and of a calendar is their own: its buttons are for what they hold.
    else if (one.part().selected.length) one.part()._onBulkAction({detail: {id: 'archive', scope: 'selection'}, preventDefault() {}});
    await settle();
    return one.store.asked.splice(0).filter(([intent]) => intent.startsWith('bulk.')).map(([, payload]) => [...payload.record_ids].sort());
  };
  return one;
}

for (const kind of ['board', 'cards', 'calendar']) for (const own of [true, false]) {
  const whose = own ? 'the page\'s own' : 'made by the view';
  test(`${kind}, ${whose}: marked, the table, another filter, back: nothing is marked and nothing is sent`, async (t) => {
    const one = await stand(kind, own);
    await one.turn(kind);
    for (const id of ['1', '2']) one.part()._setSelected(id, true);
    await settle();
    assert.deepEqual(one.say().marks, ['1', '2'], 'the scene: two are marked');
    await one.turn('table');
    assert.equal(one.part(), undefined, 'the scene: the table is on screen');
    await one.read({filters: {status: ['b']}}, 'filter');
    await one.turn(kind);
    const back = one.say();
    const sent = await one.act();
    t.diagnostic(JSON.stringify({kind, own, shown: one.host.records.map(({id}) => id), ...back, sent}));
    assert.deepEqual([back, sent], [{marks: [], bar: 0, view: 0}, []]);
  });

  test(`${kind}, ${whose}: marked, the table, back under the same filter: its marks are there (C413)`, async () => {
    const one = await stand(kind, own);
    await one.turn(kind);
    for (const id of ['1', '2']) one.part()._setSelected(id, true);
    await settle();
    await one.turn('table');
    await one.turn(kind);
    assert.deepEqual(one.say().marks, ['1', '2']);
    assert.deepEqual(await one.act(), [['1', '2']]);
  });
}

// The desk on 558e5f0e: the page's own table is put aside with its rows, and back on
// it the same rows are not given again, so their boxes stood and went to the action.
async function parked(total) {
  const one = await list({total, kind: 'cards'});
  const {host, table} = one;
  table.localName = 'sf-view-table';
  Object.defineProperty(host, 'table', {configurable: true, get: () => (host.layoutKind === 'table' ? table : null)});
  let others = [...host.children];
  Object.defineProperty(host, 'children', {configurable: true, get: () => [table, ...others], set: (all) => { others = all.filter((child) => child !== table); }});
  one.turn = async (kind) => { host.switchLayout(kind); await settle(); await new Promise((done) => { setTimeout(done, 60); }); await settle(); };
  one.say = () => ({boxes: [...table.getSelectedRecordIds()].map(String), marks: host.markedIds.length, bar: host._bulkBar.getAttribute('count')});
  await one.turn('table');
  for (const id of ['1', '2']) table.applyRowSelection(id, true);
  await settle();
  assert.equal(one.say().bar, '2', 'the scene: two are marked');
  await one.turn('cards');
  return one;
}
const NONE = {boxes: [], marks: 0, bar: '0'};
for (const total of [5, 60]) for (const [what, act] of [
  ['clearSelection()', (one) => one.host.clearSelection()],
  ['a filter all its rows pass', (one) => one.read({filters: {status: ['b']}}, 'filter')],
  ['a filter there and back', async (one) => { await one.read({filters: {status: ['b']}}, 'filter'); await one.read({filters: {}}, 'filter'); }],
]) {
  test(`the page's own table of ${total}, put aside: ${what}: back on it nothing is marked and nothing is sent`, async () => {
    const one = await parked(total);
    await act(one);
    await settle();
    await one.turn('table');
    assert.deepEqual(one.say(), NONE);
    await one.press('selection');
    assert.deepEqual(one.store.asked.filter(([intent]) => intent.startsWith('bulk.')), []);
  });
}
test('the page\'s own table put aside: with no call between, its marks come back (C413)', async () => {
  const one = await parked(5);
  await one.turn('table');
  assert.deepEqual(one.say(), {boxes: ['1', '2'], marks: 2, bar: '2'});
});
test('what a table put aside says of its marks is not taken for the cards on screen', async () => {
  const one = await parked(5);
  one.cards._setSelected('3', true);
  await settle();
  one.table.clearSelection();
  await settle();
  assert.deepEqual([[...one.host.markedIds].map(String), [...one.cards.selected].map(String)], [['3'], ['3']]);
});

// Left and come back to with the same rows: what the person marks and unmarks after it
// counts, on the bar and in the action, whichever kind the page wrote itself. The table
// showed three marks, the bar said two and the action went to two (View 1.29.1 already).
for (const own of [true, false]) for (const kind of ['board', 'cards', 'calendar']) test(`${kind}, ${own ? 'the page\'s own' : 'made by the view'}, back on it with the same rows: a new mark and one taken off both count`, async () => {
  const one = await stand(kind, own);
  await one.turn(kind);
  for (const id of ['1', '2']) one.part()._setSelected(id, true);
  await settle();
  await one.turn('table');
  await one.turn(kind);
  one.part()._setSelected('3', true);
  await settle();
  assert.deepEqual(one.say().marks, ['1', '2', '3']);
  assert.equal(Number(one.say().bar), 3);
  one.part()._setSelected('1', false);
  await settle();
  one.host.refresh('refresh');
  await settle();
  assert.deepEqual(one.say().marks, ['2', '3']);
  assert.deepEqual((await one.act()).map((ids) => [...ids].sort()), [['2', '3']]);
});
const sent = (one) => one.store.asked.splice(0).filter(([intent]) => intent.startsWith('bulk.')).map(([intent, payload]) => [intent, payload.record_ids?.map(String).sort() ?? payload.confirmed_total]);
const says = (one, ids) => assert.deepEqual(one.say(), {boxes: ids, marks: ids.length, bar: String(ids.length)});
for (const total of [5, 60]) {
  test(`the page's own table of ${total}, back on it with the same rows: a new mark and one taken off both count`, async () => {
    const one = await parked(total);
    await one.turn('table');
    one.table.applyRowSelection('3', true);
    await settle();
    says(one, ['1', '2', '3']);
    await one.press('selection');
    assert.deepEqual(sent(one), [['bulk.apply_selected', ['1', '2', '3']]]);
    one.table.applyRowSelection('1', false);
    await settle();
    says(one, ['2', '3']);
    await one.press('selection');
    assert.deepEqual(sent(one), [['bulk.apply_selected', ['2', '3']]]);
  });
  test(`the page's own table of ${total}: marked and unmarked while the answer to the switch is on its way`, async () => {
    const one = await parked(total);
    one.host.switchLayout('table');
    one.table.applyRowSelection('3', true);
    one.table.applyRowSelection('1', false);
    await one.turn('table');
    says(one, ['2', '3']);
    await one.press('selection');
    assert.deepEqual(sent(one), [['bulk.apply_selected', ['2', '3']]]);
  });
}
test('the page\'s own table: the marks of its other page stay over the way there and back, with a new one', async () => {
  const one = await parked(60);
  await one.turn('table');
  await one.read({page: 2});
  one.table.applyRowSelection('21', true);
  await settle();
  await one.turn('cards');
  await one.turn('table');
  one.table.applyRowSelection('22', true);
  await settle();
  await one.press('selection');
  assert.deepEqual(sent(one), [['bulk.apply_selected', ['1', '2', '21', '22']]]);
});
for (const off of [false, true]) test(`the page's own table with «for all», back on it${off ? ', a row taken off before the answer: not all any more' : ': all still, and sent with the number'}`, async () => {
  const one = await parked(60);
  await one.turn('table');
  for (let id = 3; id <= 20; id += 1) one.table.applyRowSelection(String(id), true);
  await settle();
  one.host._setBulkForAll(true);
  await settle();
  await one.turn('cards');
  one.host.switchLayout('table');
  if (off) one.table.applyRowSelection('1', false);
  await one.turn('table');
  assert.equal(one.pagination.actionForAll, !off);
  await one.press(off ? 'selection' : 'all');
  assert.deepEqual(sent(one), [off ? ['bulk.apply_selected', Array.from({length: 19}, (_, at) => String(at + 2)).sort()] : ['bulk.apply_under_filter', 60]]);
});
