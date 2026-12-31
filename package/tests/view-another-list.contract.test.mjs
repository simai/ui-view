import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';
import {list, settle} from './fixtures/marked-list.mjs';
import {DataView, FakeChild} from './fixtures/view-harness.mjs';
import {headImports} from './fixtures/head-imports.mjs';

// The list under the view becomes another one (sf-view 1.57.1, 2026-12-28): the
// records of the new list have the same numbers, and what was marked, typed or
// asked for the old ones went to them. Read anew, the same list keeps it all.
const CAPS = ['row-actions', 'bulk-under-filter', 'inline-edit', 'row-reorder', 'tree', 'tree-move'];
function another() {
  const asked = [];
  const port = {version: '1.18.0', capabilities: CAPS, raise: async (intent, payload) => {
    if (intent === 'query.change') {
      return {answer: 'applied', sequence: payload.sequence, data: {total: 60, total_exact: true, columns: [{key: 'title', role: 'title'}],
        records: Array.from({length: 20}, (_, index) => ({id: String(index + 1), revision: 'B', title: `Other ${index + 1}`, actions: ['delete']}))}};
    }
    asked.push([intent, plain(payload)]);
    return {answer: 'applied'};
  }};
  return {asked, port};
}
const WAYS = {
  'port-group': async (one, port) => {
    one.host.setAttribute('port-group', 'b');
    one.host.attributeChangedCallback('port-group', 'a', 'b');
    one.host.setHostPort(port);
  },
  setHostPort: async (one, port) => { one.host.setHostPort(port); },
};
const turn = async (one, how) => { const {asked, port} = another(); await WAYS[how](one, port); await settle(); return asked; };
const start = async (options) => {
  const one = await list({total: 60, ...options});
  one.table.contains = () => false;
  one.host.hostPort.capabilities.push(...CAPS);
  return one;
};
// The windows of the Framework over the page the view's code runs in: open()
// answers when it is closed.
const page = DataView.prototype.setHostPort.constructor('return globalThis')();
const held = {document: page.document, customElements: page.customElements, requestAnimationFrame: page.requestAnimationFrame};
class Part extends FakeChild {
  constructor(tag) { super(tag); this.localName = tag; this.dataset = {}; this.style = {}; }
  prepend() {}
  remove() {}
}
class Modal extends Part {
  open() { this.shown = true; return new Promise((next) => { this.finish = next; }); }
  close() { this.shown = false; this.finish?.({outcome: 'cancelled'}); this.dispatchEvent({type: 'sf-modal-closed', target: this}); }
}
function windows(one) {
  const made = [];
  page.document = {createElement: (tag) => { const node = new (tag === 'sf-modal' ? Modal : Part)(tag); made.push(node); return node; }};
  page.customElements = {get: () => Part, whenDefined: () => Promise.resolve()};
  page.requestAnimationFrame = (run) => queueMicrotask(run);
  return {of: (tag) => made.filter((node) => node.localName === tag), restore: () => Object.assign(page, held)};
}
const headModule = () => import(`data:text/javascript;base64,${Buffer.from(readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8')
  .replace(/^import .*$/gmu, headImports)).toString('base64')}`);
// The view's own arrays are of the page's realm.
const plain = (value) => JSON.parse(JSON.stringify(value));

for (const how of Object.keys(WAYS)) {
  for (const kind of ['table', 'cards']) {
    test(`${how}: what was marked in the ${kind} is not marked in the new list`, async () => {
      const one = await start({kind, size: kind === 'cards' ? 24 : 20});
      if (kind === 'cards') { one.cards._setSelected('5', true); await settle(); } else await one.mark(['5']);
      one.host._setBulkForAll(true);
      const asked = await turn(one, how);
      assert.deepEqual(plain([one.host._bulkIds(), one.host.markedIds, one.host._forAll]), [[], [], false]);
      await one.press('selection');
      assert.deepEqual(asked, []);
    });
  }

  test(`${how}: the confirm window closes and its digest is not sent`, async () => {
    const one = await start();
    const shown = windows(one);
    try {
      one.host.records[4].actions = ['delete'];
      for (const reason of [undefined, {required: false}]) {
        one.store.act = () => ({answer: 'refused', reason: 'confirm_required', data: {confirm: {digest: 'of-5', summary: 'Delete 5?', ...(reason ? {reason} : {})}}});
        one.host._raise('record.mutate', {action_id: 'delete', record_ids: ['5']});
        await settle();
        const modal = shown.of('sf-modal').at(-1);
        assert.equal(modal.shown, true);
        const asked = await turn(one, how);
        assert.equal(modal.shown, false);
        shown.of('sf-confirm').at(-1)?.dispatchEvent({type: 'sf-confirm-answer', target: shown.of('sf-confirm').at(-1), detail: {accepted: true}, preventDefault() {}});
        await settle();
        assert.deepEqual(asked, []);
        one.host.setHostPort({version: '1.18.0', capabilities: CAPS, raise: async (intent, payload) => (intent === 'query.change' ? {answer: 'applied', sequence: payload.sequence, data: {records: []}} : one.store.act())});
        await settle();
      }
    } finally { shown.restore(); }
  });

  test(`${how}: the move window closes and moves nothing`, async () => {
    const one = await start();
    const shown = windows(one);
    try {
      one.store.act = () => ({answer: 'applied', data: {move_targets: {root: true, parents: [{id: '9', label: 'P'}]}}});
      const moved = one.host.openMoveDialog(one.host.records[4]);
      await settle();
      const modal = shown.of('sf-modal').at(-1);
      assert.equal(modal.shown, true);
      const asked = await turn(one, how);
      assert.equal(modal.shown, false);
      assert.equal(await moved, null);
      assert.deepEqual(asked, []);
    } finally { shown.restore(); }
  });

  test(`${how}: the open cell, its choices and the row menu close`, async () => {
    const one = await start();
    let closed = 0;
    let row = 0;
    one.table.closeCellPopover = () => { closed += 1; };
    one.table._rowMenu = {close: () => { row += 1; }};
    one.table._rowMenuContext = {row: {id: '5'}, items: [{id: 'delete'}]};
    await turn(one, how);
    assert.ok(closed > 0 && row > 0);
    assert.equal(one.table._rowMenuContext, null, 'a choice that comes late finds no row');
  });

  test(`${how}: until the new list answers, a press on a row left on screen asks nothing`, async () => {
    const one = await start();
    const {asked, port} = another();
    const {raise} = port;
    let land;
    port.raise = (intent, payload) => (intent === 'query.change' ? new Promise((next) => { land = () => next(raise(intent, payload)); }) : raise(intent, payload));
    const said = [];
    one.host.notify = (text) => { if (text) said.push(text); };
    await WAYS[how](one, port);
    await settle();
    const answer = await one.host.setCell({id: '5', key: 'title', value: 'typed for the old 5'});
    assert.deepEqual([answer.answer, answer.reason], ['unavailable', 'list-loading']);
    assert.deepEqual(said, ['The action is unavailable.']);
    one.host._noteMarks([], ['5']);
    land();
    await settle();
    assert.deepEqual([asked, plain(one.host.markedIds)], [[], []]);
    await one.host.setCell({id: '5', key: 'title', value: 'typed for the new 5'});
    assert.deepEqual(asked, [['record.set', {record_id: '5', key: 'title', value: 'typed for the new 5', revision: 'B'}]]);
  });
}

test('rows put in another order and refused late do not bring the old list back', async () => {
  const one = await start();
  let answer;
  const {raise} = one.host.hostPort;
  one.host.hostPort.raise = (intent, payload) => (intent === 'record.reorder' ? new Promise((next) => { answer = next; }) : raise(intent, payload));
  const done = one.host.reorderRows({ids: ['2'], before: '1'});
  await turn(one, 'setHostPort');
  answer({answer: 'refused', reason: 'no'});
  await done;
  assert.equal(one.host.records[0].title, 'Other 1');
});

test('the same list read anew keeps the marks, the open cell and the window', async () => {
  const one = await start();
  await one.mark(['5']);
  let closed = 0;
  one.table.closeCellPopover = () => { closed += 1; };
  one.host._listWindows = new Set([() => { closed += 1; }]);
  await one.host.refresh('retry');
  one.host.setHostPort(one.host.hostPort);
  await settle();
  assert.deepEqual([plain(one.host.markedIds), closed], [['5'], 0]);
});

for (const [folder, name] of [['view-cards', 'SfViewCards'], ['view-board', 'SfViewBoard'], ['view-calendar', 'SfViewCalendar']]) {
  test(`${name}: the menu open over the list left closes, and its choice is nobody's`, async () => {
    const Part = fromSource(`src/smart/${folder}/index.js`, name, {});
    const one = Object.create(Part.prototype);
    Object.assign(one, {_selected: new Set(), _pending: new Map(), _held: null, clearSelection() {}});
    let choose;
    let closed = 0;
    globalThis.SF.menu = {open: () => new Promise((next) => { choose = next; })};
    globalThis.document = {querySelector: (selector) => (selector === '[data-sf-menu-shared]' ? {close: () => { closed += 1; }} : null)};
    try {
      const waited = one._menu({entries: []});
      one._leaveList();
      choose({id: 'act:delete'});
      assert.deepEqual([await waited, closed], [null, 1]);
      const next = one._menu({entries: []});
      choose({id: 'open'});
      assert.deepEqual(await next, {id: 'open'});
      one._leaveList();
      assert.equal(closed, 1, 'a menu of somebody else is not closed');
    } finally { delete globalThis.document; }
  });
}

test('the choices of a cell open over the list left close, and a late one is not written', async () => {
  let choose;
  let closed = 0;
  const table = new (tableClass({menuOpen: () => new Promise((next) => { choose = next; })}))();
  const written = [];
  Object.assign(table, {cellShortEditable: () => true, cellPending: () => false, returnToRow() {}, clearSelection() {}, closeCellPopover() {}, text: (key) => key, setCellValue: (row, column, value) => { written.push([row.id, value]); }});
  const before = globalThis.Element;
  globalThis.Element = class {};
  globalThis.document = {querySelector: () => ({close: () => { closed += 1; }})};
  try {
    const open = () => table.openCellEditor({id: '5', status: 'a'}, {key: 'status', options: [{value: 'a', label: 'A'}, {value: 'b', label: 'B'}]}, new globalThis.Element());
    const left = open();
    table._leaveList();
    choose({id: '1'});
    assert.equal(await left, null);
    assert.deepEqual([written, closed], [[], 1]);
    const stays = open();
    choose({id: '1'});
    await stays;
    assert.deepEqual(written, [['5', 'b']]);
  } finally { delete globalThis.document; globalThis.Element = before; }
});

// ── a new host object for the same list (sf-view 1.57.2) ──

// Larena's lists inside a card: she answers sf-host-port-request with a new object
// every time (form-state.js), so the list is known by its owner, record and group.
async function related(attributes) {
  const one = await start();
  for (const [name, value] of Object.entries(attributes)) one.host.setAttribute(name, value);
  const given = one.host.hostPort;
  const port = () => ({...given});
  one.host.setHostPort(port());
  await settle();
  one.again = async () => { one.host.setHostPort(port()); await settle(); };
  await one.mark(['5']);
  one.closed = 0;
  one.table.closeCellPopover = () => { one.closed += 1; };
  one.host._listWindows = new Set([() => { one.closed += 1; }]);
  return one;
}
const INSIDE = {'port-owner': 'property-view', 'port-record': 'r1', 'port-group': 'sites'};

for (const [what, attributes] of [['a list inside a card', INSIDE], ['a list with its collection', {collection: 'orders'}]]) {
  test(`${what}: a new host object for it keeps the marks, the open cell and the window`, async () => {
    const one = await related(attributes);
    await one.again();
    assert.deepEqual([plain(one.host.markedIds), one.closed], [['5'], 0]);
    await one.press('selection');
    assert.deepEqual(one.store.asked.at(-1)[1].record_ids, ['5']);
  });
}

test('the order of a card: another group is written, the port asked for, a new object given', async () => {
  const one = await related(INSIDE);
  one.host.dispatchEvent = (event) => { if (event.type === 'sf-host-port-request') one.asked = (one.asked ?? 0) + 1; return true; };
  one.host.setAttribute('port-group', 'licences');
  one.host.attributeChangedCallback('port-group', 'sites', 'licences');
  assert.ok(one.closed > 0);
  await one.again();
  assert.deepEqual(plain(one.host.markedIds), []);
  // The same group again, by another object: nothing goes.
  await one.mark(['3']);
  one.closed = 0;
  await one.again();
  assert.deepEqual([plain(one.host.markedIds), one.closed], [['3'], 0]);
});

test('another collection is another list, by the same host object too', async () => {
  const one = await related({collection: 'orders'});
  one.host.setAttribute('collection', 'products');
  one.host.setHostPort(one.host.hostPort);
  await settle();
  assert.deepEqual(plain(one.host.markedIds), []);
  assert.ok(one.closed > 0);
});

// ── what is named or held (sf-view 1.57.3) ──

test('the windows that name a filter or a view close, a late choice of their menu is nobody\'s', async () => {
  let choose;
  const shared = {closed: 0, close() { this.closed += 1; }};
  const Head = fromSource('src/smart/view/js/head.js', 'ListHead', {menuOpen: () => new Promise((next) => { choose = next; }), document: {querySelector: () => shared}});
  globalThis.document = {querySelector: () => shared};
  try {
    const raised = [];
    const head = new Head({}, {text: (key) => key, raise: (...asked) => { raised.push(asked); }});
    const popover = {open: true, closed: 0, hasAttribute: () => true, close() { this.closed += 1; }};
    head.root = {querySelectorAll: (selector) => (selector === 'sf-popover' ? [popover] : []), querySelector: () => null};
    head.open = {kind: 'rename:7', host: popover, body: {}};
    head.temp = {operator: 'eq'};
    const chosen = head._menu(null, 'Filter', []);
    head._leaveList();
    choose({id: 'delete'});
    assert.equal(await chosen, null);
    assert.deepEqual([head.open, {...head.temp}, popover.closed, shared.closed, raised], [null, {}, 1, 1, []]);
    const next = head._menu(null, 'Filter', []);
    choose({id: 'rename'});
    assert.equal(await next, 'rename');
  } finally { delete globalThis.document; }
});

test('the view tells its head that the list is another', async () => {
  const one = await start();
  let left = 0;
  one.host._head = {_leaveList() { left += 1; }, describe: () => Promise.resolve(), render() {}, attach() {}, detach() {}};
  one.host._leaveList();
  assert.equal(left, 1);
});

test('the table: its window of a named filter closes, a row held is let go', () => {
  const table = new (tableClass())();
  let closed = 0;
  Object.assign(table, {clearSelection() {}, closeCellPopover() {}, closeContextMenu: () => { closed += 1; }, _reorderDrag: ['5'], tempSettings: {filter: {}}});
  table.state.contextMenu = {open: true, menu: 'filter-favorites'};
  table._leaveList();
  assert.deepEqual([closed, table._reorderDrag, table.tempSettings], [1, null, null]);
});

test('the board: a card held over the turn moves nowhere, the next one does', () => {
  const Board = fromSource('src/smart/view-board/index.js', 'SfViewBoard', {});
  const one = Object.create(Board.prototype);
  const moved = [];
  Object.assign(one, {_held: null, _pending: new Map([['5', {}]]), _refusals: new Map(), lanes: [], clearSelection() {}, requestComponentUpdate() {},
    _check: () => ({ok: true}), _listLane: () => 'done', moveRecord: (...asked) => { moved.push(asked[0]); }});
  Object.defineProperty(one, 'boardLanes', {value: []});
  const pick = () => one._onDragState({detail: {state: 'picked', item: '5'}});
  const drop = () => {
    let refused = false;
    one._onCheck({detail: {item: '5', to: 'x'}, preventDefault() { refused = true; }});
    one._onDragState({detail: {state: 'dropped', item: '5'}});
    one._onSortableMove({detail: {item: '5', to: 'x'}, stopPropagation() {}});
    return refused;
  };
  pick();
  one._leaveList();
  assert.deepEqual([drop(), moved, one._pending.size], [true, [], 0]);
  one._leaveList({left: () => false});
  pick();
  assert.deepEqual([drop(), moved], [false, ['5']]);
});

test('the calendar: a record held over the turn is let go', () => {
  const Calendar = fromSource('src/smart/view-calendar/index.js', 'SfViewCalendar', {});
  const one = Object.create(Calendar.prototype);
  const moved = [];
  Object.assign(one, {_pending: new Map([['5', {}]]), _drag: {id: '5', pointer: 1, active: true}, clearSelection() {}, querySelector: () => null, querySelectorAll: () => [], moveRecord: (id) => { moved.push(id); }});
  one._leaveList();
  one._onPointerUp({pointerId: 1, type: 'pointerup'});
  assert.deepEqual([one._drag, one._pending.size, moved], [null, 0, []]);
});

// sf-view-table 1.46.21, sf-view 1.57.10: Chrome sends the last `change` of a field as its
// window is taken off the page, and a search typed waits for a pause: both were of the list before.
test('the table: a condition said as its window closes is not a condition of the new list', () => {
  const table = new (tableClass())();
  Object.assign(table, {clearSelection() {}, closeCellPopover() {},
    closeContextMenu() { this.patchTempFilterValue('city', {value: 'Kazan', operator: 'contains'}); }});
  table.state.contextMenu = {open: true, menu: 'tag-settings'};
  table._leaveList();
  assert.equal(table.tempSettings, null);
});

test('a search typed for the group before does not go to the next one, in the head and in the table', async () => {
  const box = () => ({value: 'Kazan'});
  const table = new (tableClass())();
  const [own, headBox, said] = [box(), box(), []];
  Object.assign(table, {querySelector: (selector) => (selector.includes('sf_table_search') ? own : null), emitTableEvent: (name, detail) => said.push([name, detail])});
  table.searchChange({value: 'Kazan'});
  const {ListHead} = await headModule();
  const head = new ListHead({query: {}, changeQuery: (patch) => said.push(patch)}, {text: String, raise() {}});
  head.root = {querySelector: (selector) => (selector === '[data-search]' ? headBox : null)};
  head.render = () => {};
  headBox.closest = () => headBox;
  head._onInput({target: headBox});
  const one = {table, _head: head};
  page.document = {activeElement: null};
  try { DataView.prototype._syncSearchBoxes.call(one, 'given', {focused: true}); } finally { Object.assign(page, held); }
  await new Promise((done) => { setTimeout(done, 650); });
  assert.deepEqual([own.value, headBox.value, said], ['given', 'given', []]);
  // Any other answer leaves a box typed in alone.
  own.value = 'Omsk';
  table.contains = () => true;
  page.document = {activeElement: own};
  try { DataView.prototype._syncSearchBoxes.call(one, 'other'); } finally { Object.assign(page, held); }
  assert.equal(own.value, 'Omsk');
});
