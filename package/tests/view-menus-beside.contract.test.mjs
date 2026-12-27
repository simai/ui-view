import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';

// The page sizes of a list and the menu of a column's head open through
// SF.menu.open (sf-view 1.56.3, sf-view-table 1.46.9): from SIMAI Framework
// GB42 on a menu opened from a button is a bottom sheet on a phone, and the
// page's one menu of actions stays beside its button. Run without a page: the
// real methods over a stand-in for the menu. How the menus stand is the
// browser probe view-menus-beside.

class Node {
  constructor(tagName = 'BUTTON', data = {}) { this.tagName = tagName; this.dataset = data; this.isConnected = true; this.found = {}; this.focused = 0; }
  querySelector(selector) { return this.found[selector] ?? null; }
  focus() { this.focused += 1; }
}
const settle = () => new Promise((done) => setImmediate(done));
/** A stand-in for SF.menu.open: keeps what it was asked and answers when told. */
const menu = () => {
  const asked = [];
  const open = (options) => new Promise((answer) => { asked.push({...options, answer: async (id) => { answer(id === null ? null : {id, entry: {id}}); await settle(); }}); });
  return {asked, open};
};

const view = (more = {}) => {
  const opened = menu();
  // What the module reads as it loads: no words are needed here, only their place.
  const words = Object.fromEntries(['en', 'ru', 'tableEn', 'tableRu', 'paginationEn', 'paginationRu'].map((name) => [name, {runtime: {}}]));
  const View = fromSource('src/smart/view/index.js', 'SfDataView', {...words, HTMLElement: class {}, customElements: {get: () => undefined, define() {}}, CARDS_EVENTS: [], CALENDAR_EVENTS: [], menuOpen: opened.open});
  const one = Object.create(View.prototype);
  const sizes = [];
  const pagination = {pageSizes: [20, 50, 100], pageSize: 20, pageSizeLabel: 'На странице:', sfWord: (key, {vars}) => `По ${vars.size}`};
  for (const [name, value] of Object.entries({pagination, footerStart: {}, controlSize: '1/2', isConnected: true, _setPageSize: (size) => sizes.push(size), ...more})) {
    Object.defineProperty(one, name, {value, writable: true, configurable: true});
  }
  return {one, sizes, opened};
};

test('page sizes: the menu is asked for at the button the sf-button draws, with its name, size and rows', async () => {
  const {one, sizes, opened} = view();
  const inner = new Node();
  one._togglePageSizeMenu({querySelector: () => inner});
  const [{anchor, align, label, size, entries}] = opened.asked;
  assert.equal(anchor, inner);
  assert.deepEqual([align, label, size], ['end', 'На странице:', '1/2']);
  assert.deepEqual(entries, [
    {id: '20', text: 'По 20', kind: 'radio', checked: true}, {id: '50', text: 'По 50', kind: 'radio', checked: false}, {id: '100', text: 'По 100', kind: 'radio', checked: false}]);
  await opened.asked[0].answer('50');
  assert.deepEqual(sizes, ['50']);
});

test('page sizes: closed without a choice, or chosen after the list left the page, nothing is set', async () => {
  const {one, sizes, opened} = view({controlSize: null});
  one._togglePageSizeMenu(new Node());
  assert.equal(opened.asked[0].size, '', 'no size of its own: the menu follows its opener');
  await opened.asked[0].answer(null);
  one._togglePageSizeMenu(new Node());
  one.isConnected = false;
  await opened.asked[1].answer('50');
  assert.deepEqual(sizes, []);
});

test('page sizes: no page row, no menu', async () => {
  const {one, opened} = view({pagination: null});
  await one._togglePageSizeMenu(new Node());
  assert.equal(opened.asked.length, 0);
});

const table = () => {
  const opened = menu();
  const frames = [];
  const page = {activeElement: null, body: {append() {}}, documentElement: {}, made: [],
    createElement() {
      const heard = {};
      const own = Object.assign(new Node('SF-MENU-CONTEXT'), {
        heard, points: [], setAttribute() {}, addEventListener: (name, act) => { heard[name] = act; },
        openAt(...point) { own.points.push(point); return Promise.resolve({outcome: 'applied'}); },
        close() { heard['sf-menu-context-closed']?.(); },
      });
      page.made.push(own);
      return own;
    }};
  const Table = tableClass({Element: Node, document: page, customElements: {}, menuOpen: opened.open, requestAnimationFrame: (act) => frames.push(act)});
  const one = new Table();
  one.isConnected = true;
  const columns = [{key: 'title', label: 'Заказ', role: 'title'}, {key: 'sum', label: 'Сумма', sortable: true}];
  const draw = (key) => {
    const stop = new Node();
    const edge = new Node('SPAN');
    const cell = Object.assign(new Node('TH', {key}), {stop, edge, found: {'[data-sf-column-resizer]': edge, '.sf-table-sort-button': stop}});
    head.found[`thead th[data-key="${key}"]`] = cell;
    return cell;
  };
  const head = new Node('TABLE');
  const done = [];
  Object.defineProperties(one, Object.fromEntries(Object.entries({
    refs: {table: {value: head}}, getColumns: () => columns, menuSize: '1', isGrid: false, text: (key) => key, getAttribute: () => null,
    getColumnItems: () => columns, isColumnVisible: () => true, isColumnPinned: () => false, getPropsContext: () => ({}), state: {sort: {}},
    setSort: (...sort) => done.push(['sort', ...sort]), emitTableEvent: () => true, toggleColumnPinned: (column) => done.push(['pin', column.key]),
    patchColumnSettings: (key) => done.push(['hide', key]), fitColumnToContent: (key) => done.push(['fit', key]), resetColumnWidth: (key) => done.push(['default', key]),
  }).map(([name, value]) => [name, {value, writable: true, configurable: true}])));
  /** The old cell is off the page, another one stands for the same column. */
  const redraw = (cell) => { cell.isConnected = false; cell.stop.isConnected = false; return draw(cell.dataset.key); };
  return {one, opened, page, draw, redraw, done, run: () => frames.splice(0).forEach((act) => act())};
};

test('a column head: the menu is asked for at the head\'s stop, with its name, size and rows', async () => {
  const {one, opened, page, draw} = table();
  const cell = draw('sum');
  one.openColumnMenu(cell, cell.stop);
  const [{anchor, label, size, entries, x, returnTo}] = opened.asked;
  assert.equal(anchor, cell.stop);
  assert.deepEqual([label, size, x, returnTo], ['columnMenuLabel: Сумма', '1', undefined, undefined]);
  assert.deepEqual(entries.map((entry) => entry.id ?? entry.type), ['sort-asc', 'sort-desc', 'separator', 'pin', 'hide', 'all', 'separator', 'resize', 'fit', 'default']);
  assert.equal(page.made.length, 0, 'no menu of the table\'s own');
});

for (const [id, did] of [['sort-desc', ['sort', 'sum', 'desc']], ['pin', ['pin', 'sum']], ['fit', ['fit', 'sum']], ['default', ['default', 'sum']]]) {
  test(`a column head: «${id}» is done and the focus is on the head`, async () => {
    const {one, opened, draw, done, run} = table();
    const cell = draw('sum');
    one.openColumnMenu(cell, cell.stop);
    await opened.asked[0].answer(id);
    run();
    assert.deepEqual([done, cell.stop.focused], [[did], 1]);
  });
}

test('a column head: «Изменить ширину» takes the focus to the edge', async () => {
  const {one, opened, draw, run} = table();
  const cell = draw('sum');
  one.openColumnMenu(cell, cell.stop);
  await opened.asked[0].answer('resize');
  run();
  assert.deepEqual([cell.edge.focused, cell.stop.focused], [1, 0]);
});

test('a head drawn anew while its menu is open: a choice and Escape go to the head that stands now', async () => {
  const {one, opened, draw, redraw, done, run} = table();
  const first = draw('sum');
  one.openColumnMenu(first, first.stop);
  const second = redraw(first);
  await opened.asked[0].answer('sort-desc');
  run();
  assert.deepEqual([done, first.stop.focused, second.stop.focused], [[['sort', 'sum', 'desc']], 0, 1]);
  one.openColumnMenu(second, second.stop);
  const third = redraw(second);
  await opened.asked[1].answer('resize');
  run();
  assert.deepEqual([second.edge.focused, third.edge.focused], [0, 1]);
  one.openColumnMenu(third, third.stop);
  const fourth = redraw(third);
  await opened.asked[2].answer(null);
  assert.equal(fourth.stop.focused, 1);
});

test('closed without a choice: the focus is left to the menu, and to a person who is elsewhere', async () => {
  const {one, opened, page, draw, redraw} = table();
  const cell = draw('sum');
  one.openColumnMenu(cell, cell.stop);
  await opened.asked[0].answer(null);
  assert.equal(cell.stop.focused, 0, 'the head stands: the menu gave the focus back itself');
  one.openColumnMenu(cell, cell.stop);
  const next = redraw(cell);
  page.activeElement = new Node('INPUT');
  await opened.asked[1].answer(null);
  assert.equal(next.stop.focused, 0);
});

test('a right click on a head: the menu stands at the point and names no object', async () => {
  const {one, opened, page, draw, redraw, done, run} = table();
  const cell = draw('sum');
  await one.openColumnMenu(cell, cell.stop, {x: 40, y: 12});
  assert.equal(opened.asked.length, 0, 'not the shared menu: its point with an object is a sheet on a phone');
  const [own] = page.made;
  assert.deepEqual(own.points, [[40, 12]]);
  own.heard['sf-menu-context-select']({detail: {id: 'sort-desc'}});
  run();
  assert.deepEqual([done, cell.stop.focused], [[['sort', 'sum', 'desc']], 1]);
  await one.openColumnMenu(cell, cell.stop, {x: 41, y: 12});
  const next = redraw(cell);
  own.close();
  assert.equal(next.stop.focused, 1, 'the focus came back to the head that stands now');
});

test('no internal mark of the Framework is written by the set', () => {
  for (const name of ['view', 'view-table', 'view-properties', 'view-board', 'view-cards', 'view-calendar', 'view-flow']) {
    assert.doesNotMatch(readFileSync(new URL(`../src/smart/${name}/index.js`, import.meta.url), 'utf8'), /data-sf-menu-owned|data-sf-menu-shared["'`],/u, name);
  }
});
