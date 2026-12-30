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
  one._leaveList({left: () => true}); one._onDragState({detail: {state: 'picked', item: '5'}}); /* rows of the new list land here: nothing tells the board */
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
test('what is held: a board, cards or calendar only while they load, the table by its rows, the head’s filters while it loads, its views and saves until the list answers', async () => {
  const one = await start(); const next = heldPort();
  const part = () => { const has = new Map(); return {has, setAttribute: (name, value) => has.set(name, value), hasAttribute: (name) => has.has(name), removeAttribute: (name) => has.delete(name)}; };
  const board = part(); one.host._otherParts = () => [board];
  const Head = fromSource('src/smart/view/js/head.js', 'ListHead', {}); const head = new Head(one.host, {text: String, raise() {}}); const fields = part(); const views = part();
  head._leaveList = () => {}; head.describe = () => Promise.resolve(); head.attach = () => {}; head.render = () => {}; head.root = {querySelectorAll: (selector) => [selector.includes('data-fields') ? fields : views]}; one.host._head = head;
  const held = () => [board.has.has('inert'), one.table._listLeft?.() === true, fields.has.has('inert'), views.has.has('inert')];
  await one.host.refresh('retry'); assert.deepEqual(held(), [false, false, false, false]);
  one.host.setHostPort(next.port); assert.deepEqual(held(), [true, true, true, true]);
  one.host._setState('error'); assert.deepEqual(held(), [false, true, false, true]);
  one.host._setState('loading'); assert.deepEqual(held(), [true, true, true, true]);
  next.land(); await settle(); assert.deepEqual(held(), [false, false, false, false]);
});
test('the table draws the old rows inert while the new list loads, and only then', () => {
  const text = readFileSync(new URL('../src/smart/view-table/js/templates/default.js', import.meta.url), 'utf8');
  assert.equal(text.match(/\?inert=\$\{(?:busy|dataState === 'loading') && context\.rowsLeft === true\}/gu)?.length, 3);
});

// The desk's second round: every way the first read of the new list can end leaves the
// person a way on, and nothing of the list before is sent until it has answered.
const good = (payload, n = 2) => ({answer: 'applied', sequence: payload.sequence, data: {total: n, total_exact: true, columns: [{key: 'title', role: 'title'}],
  records: Array.from({length: n}, (_, i) => ({id: String(i + 1), revision: 'N', title: 'N'}))}});
const no = (payload, reason) => ({answer: 'refused', reason, sequence: payload.sequence});
const node = (own = []) => { const has = new Set(own); return {has, setAttribute: (name) => has.add(name), hasAttribute: (name) => has.has(name), removeAttribute: (name) => has.delete(name)}; };
function port(answer) {
  const asked = []; const queries = [];
  return {asked, queries, port: {version: '1.18.0', capabilities: [...CAPS, ...STORES], raise: async (intent, payload) => {
    if (intent !== 'query.change') { asked.push(intent); return {answer: 'applied'}; }
    queries.push(plain(payload.query)); return answer(payload);
  }}};
}
function withHead(one) {
  Object.defineProperty(one.host, 'listHead', {configurable: true, value: true});
  const Head = fromSource('src/smart/view/js/head.js', 'ListHead', {}); const head = new Head(one.host, {text: String, raise() {}});
  const fields = node(); const kept = node();
  Object.assign(head, {_leaveList() {}, describe: () => Promise.resolve(), attach() {}, detach() {}, render() {}});
  head.root = {querySelectorAll: (selector) => [...(selector.includes('data-fields') ? [fields] : []), ...(selector.includes('data-filter-save') ? [kept] : [])], querySelector: () => null};
  one.host._head = head;
  return {fields, kept};
}
function boardIn(moved) {
  const Board = fromSource('src/smart/view-board/index.js', 'SfViewBoard', {}); const board = Object.create(Board.prototype);
  Object.assign(board, {_selected: new Set(), _held: null, _pending: new Map(), _refusals: new Map(), clearSelection() {}, requestComponentUpdate() {}, _check: () => ({ok: true}), _listLane: () => 'done', moveRecord: (id) => moved.push(id)});
  Object.defineProperty(board, 'boardLanes', {value: []});
  return Object.assign(board, node());
}
const drag = (board) => { board._onDragState({detail: {state: 'picked', item: '5'}}); board._onSortableMove({detail: {item: '5', to: 'x'}, stopPropagation() {}}); board._onDragState({detail: {state: 'dropped'}}); };
const red = (payload) => Boolean(payload.query.filters?.colour);
// answer: the first read; on: what the person does then; state, retry: what stands before that.
const OUTCOMES = {
  applied: {first: (p) => good(p), state: 'populated', left: false},
  empty: {first: (p) => good(p, 0), state: 'empty', left: false},
  failed: {first: (p) => ({answer: 'unavailable', sequence: p.sequence}), state: 'error', left: true, retry: true, on: 'retry'},
  'a broken call': {first: () => { throw new Error('net'); }, state: 'error', left: true, retry: true, on: 'retry'},
  'access refused': {first: (p) => no(p, 'forbidden'), left: true, on: 'retry'},
  'the query refused': {first: (p) => (red(p) ? no(p, 'unknown_field') : good(p)), state: 'error', left: true, retry: false, on: 'filters', always: true},
  stale: {first: (p) => ({...good(p), sequence: -1}), state: 'loading', left: true, on: 'retry'},
};
for (const [name, want] of Object.entries(OUTCOMES)) {
  test(`the first read of the new list, ${name}: the person has a way on, and nothing old is sent before it`, async () => {
    const one = await list({total: 60}); await one.read({filters: {colour: {eq: 'red'}}}, 'filter');
    const {fields, kept} = withHead(one); const moved = []; const board = boardIn(moved); one.host._otherParts = () => [board];
    let first = true; const next = port((payload) => (first || want.always ? want.first(payload) : good(payload)));
    one.host.setHostPort(next.port);
    assert.deepEqual([fields, kept, board].map((part) => part.has.has('inert')), [true, true, true], 'while it is read');
    await settle(); first = false;
    if (want.state) assert.equal(one.host._dataState, want.state);
    assert.equal(one.host._rowsLeft, want.left);
    const loading = want.state === 'loading';
    assert.deepEqual([fields, kept, board].map((part) => part.has.has('inert')), [loading, want.left, loading], 'when it has ended');
    if ('retry' in want) { one.table.emptyContext = {caused: false, ...one.host._errorContext()}; one.table.text ??= String; assert.equal(one.table.emptyBrick('error').actions.some(({id}) => id === 'retry'), want.retry); }
    if (want.left) { await one.host._raise('view.delete', {key: 'old'}); await one.host.setCell({id: '5', key: 'title', value: 'x'}); drag(board); }
    assert.deepEqual([next.asked, moved], [[], []]);
    if (want.on === 'filters') await one.host.changeQuery({filters: {}}, 'filter'); else if (want.on) await one.host.refresh('retry');
    await settle(); drag(board);
    assert.deepEqual([one.host._rowsLeft, fields.has.size, kept.has.size, board.has.size, moved], [false, 0, 0, 0, ['5']], 'the list is open');
  });
}
test('a board put aside at the turn, or during the load, and put back is as open as the view', async () => {
  for (const when of ['at the turn', 'during the load']) {
    const one = await list({total: 60}); const moved = []; const board = boardIn(moved); let hold;
    let shown = true; one.host._otherParts = () => (shown ? [board] : []);
    const next = port(() => null); next.port.raise = (_intent, payload) => new Promise((done) => { hold = () => done(good(payload)); });
    if (when === 'at the turn') shown = false;
    one.host.setHostPort(next.port); await settle(); shown = false; hold(); await settle(); shown = true;
    one.host._layRowsLeft(); drag(board);
    assert.deepEqual([one.host._rowsLeft, board.has.size, moved], [false, 0, ['5']], when);
  }
});
test('the view tells the parts put aside too', async () => {
  const one = await list({total: 60}); const seen = [];
  const aside = (localName) => Object.assign(node(), {localName, tagName: localName.toUpperCase(), getAttribute: (name) => (name === 'slot' ? 'sf-view-parked' : null), matches: (name) => name.split(',').some((tag) => tag.trim() === localName), _leaveList: ({left}) => seen.push([localName, left()])});
  const tags = ['sf-view-table', 'sf-view-cards', 'sf-view-board', 'sf-view-calendar']; const parts = tags.map(aside);
  Object.defineProperty(one.host, 'children', {configurable: true, value: [...parts]});
  one.host.setHostPort(port((payload) => good(payload)).port);
  assert.deepEqual(parts.map((part) => part.has.has('inert')), [false, true, true, true]);
  await settle();
  assert.deepEqual(seen.map(([tag, left]) => `${tag} ${left}`), [true, false].flatMap((left) => tags.map((tag) => `${tag} ${left}`)));
  assert.deepEqual(parts.map((part) => part.has.size), [0, 0, 0, 0]);
});
test('off the page: turned there and put back, or taken off with the answer on its way', async () => {
  for (const turned of [true, false]) {
    const one = await list({total: 60}); const {fields} = withHead(one); const hold = [];
    const next = port(() => null); next.port.raise = (_intent, payload) => new Promise((done) => hold.push(() => done(good(payload))));
    const off = () => { one.host.isConnected = false; one.host.epoch += 1; };
    if (turned) off();
    one.host.setHostPort(next.port); await settle();
    if (!turned) { off(); hold.shift()(); await settle(); }
    assert.equal(one.host._rowsLeft, true);
    one.host.isConnected = true; one.host.epoch += 1; one.host.refresh('connected'); await settle(); hold.pop()(); await settle();
    assert.deepEqual([one.host._rowsLeft, one.host.records.length, fields.has.size], [false, 2, 0]);
  }
});
test('two turns in a row, the first answer late: the second list opens', async () => {
  const one = await list({total: 60}); let late;
  const first = port(() => null); first.port.raise = (_intent, payload) => new Promise((done) => { late = () => done(good(payload)); });
  one.host.setHostPort(first.port); await settle(); one.host.setHostPort(port((payload) => good(payload, 0)).port); await settle(); late(); await settle();
  assert.deepEqual([one.host._rowsLeft, one.host._dataState], [false, 'empty']);
});
test('an inert the page wrote itself stays', async () => {
  const one = await list({total: 60}); const mine = node(['inert']); mine._leaveList = () => {}; one.host._otherParts = () => [mine];
  one.host.setHostPort(port((payload) => good(payload)).port); await settle();
  assert.equal(mine.has.has('inert'), true);
});
