import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fromSource} from './fixtures/class-harness.mjs';
import {list, settle} from './fixtures/marked-list.mjs';

// Between the turn to another list and its first answer (sf-view 1.57.5): the rows, the
// saved filters and the views on screen are the old list's. The desk's cases of 2026-12-28,
// D and E, then what a failed read leaves. The columns: view-columns-per-view.
const CAPS = ['row-actions', 'bulk-under-filter', 'inline-edit', 'row-reorder', 'tree', 'tree-move'];
const plain = (v) => JSON.parse(JSON.stringify(v));
async function start(options) {
  const one = await list({total: 60, ...options});
  one.table.contains = () => false;
  one.host.hostPort.capabilities.push(...CAPS);
  return one;
}
function heldPort(version = '1.18.0') {
  const asked = []; let land = [];
  const answer = (payload, rev) => ({answer: 'applied', sequence: payload.sequence, data: {total: 60, total_exact: true, columns: [{key: 'title', role: 'title'}],
    records: Array.from({length: 20}, (_, i) => ({id: String(i + 1), revision: rev, title: `Other ${i + 1}`, actions: ['delete']}))}});
  const port = {version, capabilities: CAPS, raise: (intent, payload) => {
    if (intent === 'query.change') return new Promise((next) => land.push(() => next(answer(payload, 'B'))));
    asked.push([intent, plain(payload)]);
    return Promise.resolve({answer: 'applied'});
  }};
  return {asked, port, land: () => { for (const l of land.splice(0)) l(); }};
}
const WAYS = {
  setHostPort: (one, port) => one.host.setHostPort(port),
  'port-group': (one, port) => { one.host.setAttribute('port-group', 'b'); one.host.attributeChangedCallback('port-group', 'a', 'b'); one.host.setHostPort(port); },
};
for (const how of Object.keys(WAYS)) {
  test(`D1 ${how}: row menu opened on an old row while the new list loads, «delete» chosen after it landed`, async () => {
    const one = await start(); const next = heldPort();
    WAYS[how](one, next.port); await settle();
    one.table._rowMenuContext = {row: {id: '5'}, items: [{id: 'delete'}], anchor: null, ids: null};
    let closed = 0; one.table._rowMenu = {close() { closed += 1; }};
    next.land(); await settle();
    const ctx = one.table._rowMenuContext;
    if (ctx) one.table.requestActionIntent('delete', [ctx.row.id]);
    await settle();
    assert.deepEqual([next.asked, closed], [[], 1]);
  });
  test(`D2 ${how}: cell opened on an old row while the new list loads, applied after it landed`, async () => {
    const one = await start(); const next = heldPort();
    WAYS[how](one, next.port); await settle();
    let open = true; one.table.closeCellPopover = () => { open = false; };
    const old = {...one.host.records[4]};
    next.land(); await settle();
    if (open) one.table.setCellValue(old, {key: 'title'}, 'typed for the old 5');
    await settle();
    assert.deepEqual(next.asked, []);
  });
}
test('D3 cell choices menu: opened during the load, chosen after', async () => {
  const one = await start(); const next = heldPort();
  WAYS.setHostPort(one, next.port); await settle();
  const turn = one.table._listTurns; next.land(); await settle();
  assert.notEqual(one.table._listTurns, turn);
});
test('D4 a control: the same list read anew keeps the row menu and the cell', async () => {
  const one = await start();
  one.host.setAttribute('collection', 'orders'); const p = one.host.hostPort; one.host.setHostPort(p); await settle();
  let closed = 0; one.table.closeCellPopover = () => { closed += 1; }; one.table._rowMenuContext = {row: {id: '5'}};
  await one.mark(['5']);
  one.host.setHostPort({...p}); await one.host.refresh('retry'); await settle();
  assert.deepEqual([closed, one.table._rowMenuContext?.row.id, plain(one.host.markedIds)], [0, '5', ['5']]);
});
test('D5 a re-read whose new port object comes while an answer is on its way keeps the marks', async () => {
  const one = await start();
  one.host.setAttribute('collection', 'orders'); const p = one.host.hostPort; one.host.setHostPort(p); await settle();
  await one.mark(['5', '7']);
  one.host.refresh('retry'); one.host.setHostPort({...p}); one.host.setHostPort({...p}); await settle();
  assert.deepEqual([plain(one.host.markedIds), one.host._rowsLeft ?? false], [['5', '7'], false]);
});
test('D6 the collection written after the port, then the same port object', async () => {
  const one = await start(); await one.mark(['5']); const p = one.host.hostPort;
  one.host.setAttribute('collection', 'orders'); one.host.setHostPort(p); await settle();
  assert.deepEqual(plain(one.host.markedIds), ['5']);
});
test('D8 the new list refuses: rows left take nothing', async () => {
  const one = await start(); const asked = [];
  one.host.setHostPort({version: '1.18.0', capabilities: CAPS, raise: async (i, p) => i === 'query.change' ? {answer: 'unavailable', sequence: p.sequence} : (asked.push(i), {answer: 'applied'})});
  await settle(); await one.host.setCell({id: '5', key: 'title', value: 'x'}); assert.deepEqual(asked, []);
});
const STORES = ['row-actions', 'inline-edit', 'saved-views', 'saved-filters', 'personal-column-settings', 'filter-store'];
function next() { const asked = []; const land = []; return {asked, land: () => { for (const l of land.splice(0)) l(); }, port: {version: '1.18.0', capabilities: STORES, raise: (i, p) => i === 'query.change' ? new Promise((n) => land.push(() => n({answer: 'applied', sequence: p.sequence, data: {total: 0, total_exact: true, records: [], columns: []}}))) : (asked.push([i, plain(p)]), Promise.resolve({answer: 'applied'}))}}; }
test('E1 a column save waiting behind one on its way is not sent to the new host', async () => {
  const one = await list({total: 60}); one.host.hostPort.capabilities.push(...STORES);
  let done; const {raise} = one.host.hostPort;
  one.host.hostPort.raise = (i, p) => i === 'settings.save_personal' ? new Promise((n) => { done = n; }) : raise(i, p);
  one.host.columnSettings = {target: {kind: 'collection', key: 'x', revision: 3}, layers: {personal: {columns: {}, revision: 3}}}; const r1 = one.host._saveOwnColumns({order: ['a']}, {}); const r2 = one.host._saveOwnColumns({order: ['b']}, {}); await settle(); Promise.all([r1, r2]).catch(() => {});
  const n = next(); one.host.setHostPort(n.port); await settle();
  done?.({answer: 'applied'}); await settle();
  assert.deepEqual(n.asked, []);
});
test('E2 a saved filter of the old list deleted while the new one loads', async () => {
  const one = await list({total: 60}); one.host.offersSavedFilters = () => true; one.host.savedFilters = [{id: '7', name: 'Old'}];
  const n = next(); one.host.setHostPort(n.port); await settle();
    await one.host._raise('filter.delete', {id: '7'}); await one.host._raise('view.delete', {view_id: '7'}).catch(() => {}); assert.deepEqual(n.asked, []);
});
test('E3 the board: a card taken while the new list loads, dropped after it landed', () => {
  const Board = fromSource('src/smart/view-board/index.js', 'SfViewBoard', {}); const one = Object.create(Board.prototype); const moved = [];
  Object.assign(one, {_held: null, _pending: new Map(), _refusals: new Map(), clearSelection() {}, requestComponentUpdate() {}, _check: () => ({ok: true}), _listLane: () => 'done', moveRecord: (id) => moved.push(id)});
  Object.defineProperty(one, 'boardLanes', {value: []});
  one._leaveList(); one._onDragState({detail: {state: 'picked', item: '5'}}); /* rows of the new list land here: nothing tells the board */
  one._onSortableMove({detail: {item: '5', to: 'x'}, stopPropagation() {}}); assert.deepEqual(moved, []);
});

test('no write that names a filter, a view or the columns of the list left goes to the new host; after the landing it does', async () => {
  const one = await start(); const next = heldPort(); next.port.capabilities = [...CAPS, ...STORES, 'shared-saved-views', 'shared-column-settings'];
  one.host.offersSavedFilters = () => true; one.host.savedViews = [{key: 'old', label: 'Old'}];
  const said = []; one.host.notify = (text) => { if (text) said.push(text); };
  one.host.setHostPort(next.port); await settle();
  const ALL = ['filter.save', 'filter.update', 'filter.rename', 'filter.default', 'filter.share', 'filter.delete', 'view.save', 'view.save_shared', 'view.delete', 'settings.save', 'settings.save_personal', 'settings.save_shared', 'tree.expand'];
  for (const intent of ALL) assert.equal((await one.host._raise(intent, {id: '7'})).reason, 'list-loading', intent);
  assert.equal((await one.host.openView('old')).reason, 'list-loading');
  assert.equal(one.host._openedView ?? null, null, 'nothing of it is kept');
  assert.deepEqual([next.asked, said.length], [[], ALL.length + 1]);
  next.land(); await settle();
  await one.host._raise('filter.delete', {id: '7'});
  assert.deepEqual(next.asked, [['filter.delete', {id: '7'}]]);
});
test('a read that failed: the old rows take nothing, «Try again» reads, and then the list is open', async () => {
  const one = await start(); const asked = []; let fails = true;
  const {port} = heldPort();
  one.host.setHostPort({...port, raise: async (intent, payload) => {
    if (intent !== 'query.change') { asked.push([intent, plain(payload)]); return {answer: 'applied'}; }
    return fails ? {answer: 'unavailable', sequence: payload.sequence} : {answer: 'applied', sequence: payload.sequence, data: {total: 0, total_exact: true, columns: [], records: []}};
  }});
  await settle();
  assert.deepEqual([one.host._dataState, one.host._rowsLeft], ['error', true]);
  await one.host.setCell({id: '5', key: 'title', value: 'x'});
  await one.host._raise('view.delete', {key: 'old'});
  assert.deepEqual(asked, []);
  let closed = 0; one.table.closeCellPopover = () => { closed += 1; };
  fails = false; await one.host.refresh('retry'); await settle();
  assert.deepEqual([one.host._dataState, one.host._rowsLeft, closed], ['empty', false, 1]);
  await one.host.refresh('retry'); await settle();
  assert.equal(closed, 1, 'the same list read again closes nothing');
});
test('what is held: a board, cards or calendar only while they load, the table by its rows, the head until the list answers', async () => {
  const one = await start(); const next = heldPort();
  const part = () => { const has = new Map(); return {has, setAttribute: (name, value) => has.set(name, value), hasAttribute: (name) => has.has(name), removeAttribute: (name) => has.delete(name)}; };
  const board = part(); one.host._otherParts = () => [board];
  const Head = fromSource('src/smart/view/js/head.js', 'ListHead', {}); const head = new Head(one.host, {text: String, raise() {}}); const zone = part();
  head._leaveList = () => {}; head.describe = () => Promise.resolve(); head.attach = () => {}; head.render = () => {}; head.root = {querySelectorAll: () => [zone]}; one.host._head = head;
  const held = () => [board.has.has('inert'), one.table._rowsLeft === true, zone.has.has('inert')];
  await one.host.refresh('retry'); assert.deepEqual(held(), [false, false, false]);
  one.host.setHostPort(next.port); assert.deepEqual(held(), [true, true, true]);
  one.host._setState('error'); assert.deepEqual(held(), [false, true, true]);
  one.host._setState('loading'); assert.deepEqual(held(), [true, true, true]);
  next.land(); await settle(); assert.deepEqual(held(), [false, false, false]);
});
test('the table draws the old rows inert while the new list loads, and only then', () => {
  const text = readFileSync(new URL('../src/smart/view-table/js/templates/default.js', import.meta.url), 'utf8');
  assert.equal(text.match(/\?inert=\$\{(?:busy|dataState === 'loading') && context\.rowsLeft === true\}/gu)?.length, 3);
});
