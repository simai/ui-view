import assert from 'node:assert/strict';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';
import {list, settle} from './fixtures/marked-list.mjs';
import {DataView, FakeChild} from './fixtures/view-harness.mjs';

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
// The view's own arrays are of the page's realm.
const plain = (value) => JSON.parse(JSON.stringify(value));

for (const how of Object.keys(WAYS)) {
  for (const kind of ['table', 'cards']) {
    test(`${how}: what was marked in the ${kind} is not marked in the new list`, async () => {
      const one = await start({kind, size: kind === 'cards' ? 24 : 20});
      if (kind === 'cards') { one.cards._setSelected('5', true); await settle(); } else await one.mark(['5']);
      one.host._setBulkForAll(true);
      const asked = await turn(one, how);
      assert.deepEqual(plain([one.host._bulkIds(), one.host.markedIds, one.pagination.actionForAll]), [[], [], false]);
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
