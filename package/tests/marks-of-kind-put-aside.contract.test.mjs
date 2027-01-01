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
  // Records the host does not have any more.
  one.gone = new Set();
  const record = (id) => ({id, revision: '1', title: `Запись ${id}`, actions: ['view'], lane: Number(id) % 2 ? 'a' : 'b', day: '2026-12-30'});
  host.setHostPort({...port, raise: async (intent, payload) => {
    if (intent !== 'query.change') return port.raise(intent, payload);
    // The calendar asks for the records without a date too: every one here has its day.
    if (payload.query.window?.undated) return {answer: 'applied', sequence: payload.sequence, data: {records: [], total: 0}};
    const filtered = payload.query.filters?.status;
    const records = (filtered ? FOUND : Array.from({length: 20}, (_, at) => String(at + 1))).filter((id) => !one.gone.has(id)).map(record);
    return {answer: 'applied', sequence: payload.sequence, data: {records, total: records.length, total_exact: true, columns: [{key: 'title', role: 'title'}],
      layouts: {board: {lane_field: 'lane'}, calendar: {date_field: 'day'}},
      ...(host.layoutKind === 'board' ? {lanes: ['a', 'b'].map((value) => ({value, label: value, records: records.filter(({lane}) => lane === value), total: records.length / 2}))} : {})}};
  }});
  await settle();
  one.confirmed = [];
  const asked = host.hostPort.raise;
  host.hostPort.raise = (intent, payload) => { if (payload?.confirm) one.confirmed.push(payload); return asked(intent, payload); };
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
  assert.equal(one.host._forAll, !off);
  await one.press(off ? 'selection' : 'all');
  assert.deepEqual(sent(one), [off ? ['bulk.apply_selected', Array.from({length: 19}, (_, at) => String(at + 2)).sort()] : ['bulk.apply_under_filter', 60]]);
});

// The answer to a switch on its way, as long as the test wants: the person marks over
// the records known before it (acceptance, 2026-12-30: the board and the calendar took
// such a mark off as the answer came, and gave back one taken off).
const rest = async () => { await settle(); await new Promise((done) => { setTimeout(done, 60); }); await settle(); };
function onItsWay({hostPort}) {
  const {raise} = hostPort;
  let go;
  const gate = new Promise((done) => { go = done; });
  hostPort.raise = async (intent, payload) => { if (intent === 'query.change') await gate; return raise(intent, payload); };
  return async () => { hostPort.raise = raise; go(); await rest(); };
}
for (const kind of ['board', 'cards', 'calendar']) for (const own of [true, false]) for (const before of [['1', '2'], []]) {
  test(`${kind}, ${own ? 'the page\'s own' : 'made by the view'}, ${before.length ? 'two marked before' : 'nothing marked before'}: marked and unmarked while the answer to the switch is on its way`, async () => {
    const one = await stand(kind, own);
    await one.turn(kind);
    for (const id of before) one.part()._setSelected(id, true);
    await settle();
    await one.turn('table');
    const answer = onItsWay(one.host);
    one.host.switchLayout(kind);
    await rest();
    one.part()._setSelected('3', true);
    if (before.length) one.part()._setSelected('1', false);
    await rest();
    const wanted = before.length ? ['2', '3'] : ['3'];
    assert.deepEqual(one.say().marks, wanted, 'on the way');
    await answer();
    assert.deepEqual(one.say().marks, wanted);
    assert.equal(Number(one.say().bar), wanted.length);
    assert.deepEqual(await one.act(), [wanted]);
  });
  test(`${kind}, ${own ? 'the page\'s own' : 'made by the view'}, ${before.length ? 'two marked before' : 'nothing marked before'}: a record marked on the way that the answer does not have is not counted and not sent`, async () => {
    const one = await stand(kind, own);
    await one.turn(kind);
    for (const id of before) one.part()._setSelected(id, true);
    await settle();
    await one.turn('table');
    const answer = onItsWay(one.host);
    one.host.switchLayout(kind);
    await rest();
    one.part()._setSelected('3', true);
    await rest();
    one.gone.add('3');
    await answer();
    assert.deepEqual(one.say().marks, before);
    assert.equal(Number(one.say().bar), before.length);
    if (before.length || kind !== 'cards') assert.deepEqual(await one.act(), before.length ? [before] : []);
  });
}
for (const changed of [false, true]) test(`the table, ${changed ? 'its rows given anew by the answer' : 'the same rows'}: marked and unmarked on the way, one of them gone with the answer`, async () => {
  const one = await parked(5);
  const answer = onItsWay(one.host);
  one.host.switchLayout('table');
  await rest();
  one.table.applyRowSelection('3', true);
  one.table.applyRowSelection('1', false);
  if (changed) one.table.applyRowSelection('4', true);
  await rest();
  if (changed) { one.store.ids = one.store.ids.filter((id) => id !== '4'); one.store.revisions.set('5', '2'); }
  await answer();
  says(one, ['2', '3']);
  await one.press('selection');
  assert.deepEqual(sent(one), [['bulk.apply_selected', ['2', '3']]]);
});

// «For all» and one record taken off: the choice of all does not come back, by no way,
// and no action goes to all.
const every = (from, to, off) => Array.from({length: to - from + 1}, (_, at) => String(from + at)).filter((id) => id !== off).sort();
const notAll = async (one, wanted) => {
  assert.equal(one.host._forAll, false);
  await one.press('all');
  assert.deepEqual(sent(one), [], 'nothing is sent to all');
  await one.press('selection');
  assert.deepEqual(sent(one), [['bulk.apply_selected', wanted]]);
};
const allOf = async (one) => {
  for (const id of one.page) one.table.applyRowSelection(id, true);
  await settle();
  one.host._setBulkForAll(true);
  await settle();
  assert.equal(one.host._forAll, true, 'the scene: all are chosen');
};
for (const fresh of [false, true]) test(`«for all» of the table, a row taken off on the way back${fresh ? ', its rows given anew by the answer' : ''}: not all any more`, async () => {
  const one = await parked(60);
  await one.turn('table');
  await allOf(one);
  await one.turn('cards');
  const answer = onItsWay(one.host);
  one.host.switchLayout('table');
  await rest();
  one.table.applyRowSelection('1', false);
  await rest();
  if (fresh) one.store.revisions.set('5', '2');
  await answer();
  assert.equal(one.table.getSelectedRecordIds().map(String).includes('1'), false);
  await notAll(one, every(2, 20));
  await one.read({page: 2});
  await rest();
  assert.equal(one.host._forAll, false, 'nor with the next page');
});
for (const own of [true, false]) test(`«for all» of the cards, ${own ? 'the page\'s own' : 'made by the view'}, a card taken off on the way back: not all any more`, async () => {
  const one = await stand('cards', own);
  await one.turn('cards');
  for (const id of one.page) one.part()._setSelected(id, true);
  await settle();
  one.host._setBulkForAll(true);
  await settle();
  assert.equal(one.host._forAll, true, 'the scene: all are chosen');
  await one.turn('table');
  const answer = onItsWay(one.host);
  one.host.switchLayout('cards');
  await rest();
  one.part()._setSelected('1', false);
  await rest();
  await answer();
  assert.equal(one.part().allSelected, false);
  assert.equal(one.part().selected.includes('1'), false);
  await notAll(one, every(2, 20));
});
for (const [what, reason, off] of [['the next page', 'page-change', '21'], ['«Показать ещё»', 'show-more', '21'], ['«Показать ещё», a row of before', 'show-more', '1']]) {
  test(`«for all», ${what}: a row taken off in the frame the rows are drawn in stays off`, async () => {
    const one = await list({total: 60});
    await allOf(one);
    const frames = [];
    // The view reads the frame of its own page (view-harness runs it in one), not of this file.
    const page = one.host.setHostPort.constructor('return globalThis')();
    const {requestAnimationFrame} = page;
    page.requestAnimationFrame = (callback) => frames.push(callback);
    try {
      await one.read({page: 2}, reason);
      one.table.applyRowSelection(off, false);
      await settle();
    } finally {
      if (requestAnimationFrame) page.requestAnimationFrame = requestAnimationFrame;
      else delete page.requestAnimationFrame;
    }
    assert.ok(frames.length, 'the scene: the frame has not come');
    frames.forEach((callback) => callback());
    await rest();
    assert.equal(one.table.getSelectedRecordIds().map(String).includes(off), false);
    await notAll(one, every(1, 40, off));
  });
}
test('a question open over «for all», and a row taken off under it: nothing is sent', async () => {
  const one = await list({total: 60});
  await allOf(one);
  one.table.applyRowSelection('1', false);
  await settle();
  await one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all', count: 60}});
  await settle();
  assert.deepEqual(sent(one), []);
});
for (const kind of ['board', 'calendar']) test(`${kind}: all chosen by a page that calls its page row, and a record taken off: not all any more`, async () => {
  const one = await stand(kind, true);
  await one.turn(kind);
  for (const id of one.page) one.part()._setSelected(id, true);
  await settle();
  one.pagination.setActionForAll(true);
  assert.equal(one.host._forAll, true, 'the scene: all are chosen');
  one.part()._setSelected('1', false);
  await settle();
  assert.equal(one.host._forAll, false);
  assert.deepEqual(await one.act(), [every(2, 20)]);
});
for (const kind of ['board', 'cards', 'calendar']) for (const taken of [false, true]) test(`${kind}: the host asks before the action, ${taken ? 'a record taken off meanwhile: nothing goes' : 'nothing taken off: it goes'}`, async () => {
  const one = await stand(kind, true);
  await one.turn(kind);
  for (const id of ['1', '2', '3']) one.part()._setSelected(id, true);
  await settle();
  one.store.act = (payload) => (payload.confirm ? null : {answer: 'refused', reason: 'confirm_required', data: {confirm: {digest: 'd', summary: '?'}}});
  one.host._ensureElements = async () => {};
  one.host._dialog = async () => { if (taken) one.part()._setSelected('1', false); return true; };
  await one.act();
  await settle();
  assert.equal(one.confirmed.length, taken ? 0 : 1);
});
test('a table on its own: a row taken off, or the whole page, ends «all N» of its bar', async () => {
  const {table} = await list({total: 60});
  table.applyRowSelection('1', true);
  table._bulkAll = true;
  table.applyRowSelection('2', true);
  assert.equal(table._bulkAll, true, 'one more marked does not');
  table.applyRowSelection('1', false);
  assert.equal(table._bulkAll, false);
  table._bulkAll = true;
  table.TABLE_SELECT_COLUMN.component.props['@change']({target: {checked: false}});
  assert.equal(table._bulkAll, false);
});
