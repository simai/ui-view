import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';

// Escape in the list takes the marks off, as on the board and the cards (C295,
// C148 (3)); in the rows it did nothing when the bar stood in the list head.
// The real table under the real sf-view; the focus, the page and the layer
// stack are stand-ins. By the keyboard: tests/browser/bulk-orders-page.browser.mjs.
class Element {
  constructor(tag, {classes = [], attrs = {}, parent = null, type = ''} = {}) { Object.assign(this, {tag, classes, attrs, parent, type}); }
  matches(list) {
    return list.split(',').some((one) => {
      const [, tag, rest] = /^([\w-]*)(.*)$/u.exec(one.trim());
      return (!tag || tag === this.tag)
        && [...rest.matchAll(/\.([\w-]+)/gu)].every(([, name]) => this.classes.includes(name))
        && [...rest.matchAll(/\[([\w-]+)\]/gu)].every(([, name]) => name in this.attrs);
    });
  }
  closest(list) { return this.matches(list) ? this : this.parent?.closest(list) ?? null; }
  focus() { page.focus = this; }
}
const page = {focus: null, tip: false, drag: false, over: null};
globalThis.Element = Element;
globalThis.topLayer = () => page.over;
globalThis.document = {documentElement: {hasAttribute: () => page.drag}, querySelector: () => (page.tip ? {} : null)};
// What the table listens to on itself.
const heard = new WeakMap();
Object.getPrototypeOf(tableClass().prototype).addEventListener = function (type, told) {
  heard.set(this, [...heard.get(this) ?? [], [type, told]]);
};
const {list, settle} = await import('./fixtures/marked-list.mjs');

function parts(table, look) {
  const host = new Element('sf-view-table');
  const own = host.closest.bind(host);
  host.closest = (selector) => (own(selector) ? table : null);
  const inside = (tag, parent, more = {}) => new Element(tag, {...more, parent});
  const body = look === 'list' ? inside('ul', host, {classes: ['sf-table-list']}) : inside('table', host);
  const row = look === 'list' ? inside('li', body, {classes: ['sf-table-list-item'], attrs: {'data-row-id': '1'}}) : inside('tr', body, {attrs: {'data-row-id': '1'}});
  const head = look === 'list' ? inside('div', host, {classes: ['sf-table-list-head']}) : inside('th', body);
  return {row, box: inside('input', row, {type: 'checkbox'}), link: inside('a', row), button: inside('button', row), search: inside('input', row, {type: 'search'}),
    area: inside('textarea', row), headBox: inside('input', head, {type: 'checkbox'}), toolbar: inside('button', host), other: inside('button', inside('table', new Element('sf-view-table')))};
}

async function open({look = 'table', bar = 'row', alone = false} = {}) {
  Object.assign(page, {focus: null, tip: false, drag: false, over: null});
  const one = await list({total: 45, place: bar});
  if (alone) Object.assign(one.table, {closest: () => null, onEmit: () => {}});
  const at = parts(one.table, look);
  const press = async (target = page.focus, more = {}) => {
    page.focus = target;
    const event = {key: 'Escape', target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...more};
    for (const [type, told] of heard.get(one.table) ?? []) if (type === 'keydown') told.call(one.table, event);
    await settle();
    return event.defaultPrevented;
  };
  const marks = () => [one.table.getSelectedRecordIds().length, alone ? 0 : one.host.markedIds.length];
  return {...one, at, press, marks};
}

for (const look of ['table', 'list']) for (const bar of ['row', 'dock']) {
  for (const control of ['box', 'link', 'button']) test(`${look}, the bar ${bar}: from the ${control} of a row to the row, then the marks go`, async () => {
    const one = await open({look, bar});
    await one.mark(['1', '2']);
    assert.deepEqual(one.marks(), [2, 2]);
    assert.equal(await one.press(one.at[control]), true);
    assert.equal(page.focus, one.at.row);
    assert.deepEqual(one.marks(), [2, 2]);
    assert.equal(await one.press(), true);
    assert.deepEqual(one.marks(), [0, 0]);
    assert.equal(one.said().shown, false);
    assert.equal(page.focus, one.at.row, 'the focus stays');
    assert.equal(await one.press(), false, 'nothing marked: the window outside may close');
  });
  test(`${look}, the bar ${bar}: from the head at once`, async () => {
    const one = await open({look, bar});
    await one.mark(['1']);
    assert.equal(await one.press(one.at.headBox), true);
    assert.deepEqual(one.marks(), [0, 0]);
  });
}

test('nothing marked: no place of the list takes the press or moves the focus', async () => {
  const one = await open();
  for (const target of Object.values(one.at)) {
    assert.equal(await one.press(target), false);
    assert.equal(page.focus, target);
  }
});

test('the marks of another page go too, from a page with none', async () => {
  const one = await open();
  await one.mark(['1', '2']);
  await one.read({page: 2});
  assert.deepEqual(one.marks(), [0, 2]);
  assert.equal(await one.press(one.at.row), true);
  assert.deepEqual(one.marks(), [0, 0]);
  await one.read({page: 1});
  assert.deepEqual(one.marks(), [0, 0], 'and do not come back');
});

test('all under the filter chosen: gone whole, as by the cross of the bar', async () => {
  const one = await open();
  const state = async (it, way) => {
    it.pagination.closest = () => it.host;
    await it.mark(it.page);
    it.host._setBulkForAll(true);
    await settle();
    assert.equal(it.pagination.actionForAll, true);
    await way(it);
    await settle();
    return [it.marks(), it.pagination.actionForAll === true, it.host._bulkBar.getAttribute('all-selected'), it.host._bulkBar.getAttribute('count')];
  };
  const escaped = await state(one, (it) => it.press(it.at.row));
  const crossed = await state(await open(), (it) => it.host._clearMarks());
  assert.deepEqual(escaped, crossed);
  assert.deepEqual(escaped, [[0, 0], false, null, '0']);
});

test('what lies over the list closes first', async () => {
  const one = await open();
  await one.mark(['1']);
  const kept = async (what, target = one.at.row, more) => {
    assert.equal(await one.press(target, more), false, what);
    assert.deepEqual(one.marks(), [1, 1], what);
  };
  page.over = {owner: {contains: () => false}, root: () => ({contains: () => false})};
  await kept('a menu, a window, a cell being edited, the question over all');
  page.over = null;
  page.drag = true;
  await kept('a column being moved');
  page.drag = false;
  one.table._columnResizeState = {};
  await kept('a column being widened');
  one.table._columnResizeState = null;
  await kept('a search field', one.at.search);
  await kept('a text field', one.at.area);
  await one.press(one.at.row, {defaultPrevented: true});
  assert.deepEqual(one.marks(), [1, 1], 'taken already');
  await kept('another key', one.at.row, {key: 'Delete'});
  await kept('a button of the toolbar', one.at.toolbar);
  await kept('another list inside it', one.at.other);
  page.tip = true;
  assert.equal(await one.press(one.at.button), true, 'a tooltip takes the press alone: the bar and the window outside do not');
  assert.equal(page.focus, one.at.button);
  assert.deepEqual(one.marks(), [1, 1]);
  page.tip = false;
});

test('a list in a drawer or a window: the marks first, then the window', async () => {
  const one = await open();
  await one.mark(['1']);
  page.over = {owner: {contains: (node) => node === one.table}};
  assert.equal(await one.press(one.at.row), true);
  assert.deepEqual(one.marks(), [0, 0]);
  assert.equal(await one.press(one.at.row), false);
  page.over = {owner: {contains: () => false}, root: () => ({contains: (node) => node === one.table})};
  await one.mark(['1']);
  assert.equal(await one.press(one.at.row), true);
  assert.deepEqual(one.marks(), [0, 0]);
});

test('no boxes in the list: nothing to take off', async () => {
  const one = await open();
  await one.mark(['1']);
  one.host.renders = () => false;
  assert.equal(await one.press(one.at.row), false);
});

test('a table without a view: its own marks and its own «all»', async () => {
  const one = await open({alone: true});
  await one.mark(['1', '2']);
  one.table._bulkAll = true;
  assert.equal(await one.press(one.at.box), true);
  assert.equal(page.focus, one.at.row);
  assert.equal(await one.press(), true);
  assert.deepEqual([one.marks()[0], one.table._bulkAll], [0, false]);
  assert.equal(await one.press(), false);
});

test('the keys the component names: Escape of a row', () => {
  const {keyboard} = JSON.parse(readFileSync(new URL('../src/smart/view-table/component.json', import.meta.url)));
  assert.equal(keyboard.row.Escape, 'dismiss');
});
