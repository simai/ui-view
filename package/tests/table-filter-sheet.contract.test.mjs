import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {URL} from 'node:url';
import {drawn, handlers, tableClass} from './fixtures/class-harness.mjs';

// The filter windows of a list on a phone are the bottom sheet with a heading
// and the close, as the view's own head opens (Larena, 2026-12-28): the
// anchored window was stretched over the screen, unnamed, and its close lay
// under it. A table, and a list drawn wide, keep the window at its button.
// By real presses: the browser probe table-filter-sheet.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const source = read('src/smart/view-table/index.js');
const css = read('src/smart/view-table/js/templates/default.css');

// Which way renderContextMenu takes: the sheet, or the window at its button.
const MENUS = ['filter-settings', 'tag-settings', 'columns-settings', 'row'];
function way({list, width, menu}) {
  const rendered = [];
  const Table = tableClass({render: (template, host) => rendered.push(drawn(template) + String(host)), globalThis: {}});
  const one = new Table();
  Object.defineProperty(one, 'isList', {value: list});
  one._responsiveWidth = width;
  one.state = {...one.state, contextMenu: {open: true, menu, fieldKey: 'status'}};
  let sheet = 0;
  Object.assign(one, {drawFilterSheet: () => { sheet += 1; }, renderMainContextMenu: () => 'window', getPortalContainer: () => ({querySelector: () => null, querySelectorAll: () => []})});
  for (const name of ['showPortal', 'bindContextEvent', 'bindContextViewport', 'clampContextMenusToViewport', 'redrawWhenComponentsUpgrade', 'watchContextMenuPositions']) one[name] = () => one;
  one.renderContextMenu(one.state.contextMenu);
  return sheet ? 'sheet' : rendered.some((text) => text.includes('window')) ? 'window' : 'nothing';
}

test('a list on a phone opens its two filter windows as the sheet, and nothing else', () => {
  assert.deepEqual(MENUS.map((menu) => way({list: true, width: 358, menu})), ['sheet', 'sheet', 'window', 'window']);
});

test('a table at any width, and a list drawn wide, keep the window at its button', () => {
  for (const width of [358, 736, 1408]) assert.equal(way({list: false, width, menu: 'filter-settings'}), 'window', `table ${width}`);
  for (const width of [736, 1408]) assert.equal(way({list: true, width, menu: 'filter-settings'}), 'window', `list ${width}`);
});

const table = () => {
  const one = new (tableClass())();
  one.closed = 0;
  one.closeContextMenu = () => { one.closed += 1; };
  one.setFilterFields([{key: 'status', label: 'Статус'}]);
  return one;
};

test('the sheet is a bottom sf-drawer with a heading and its buttons at the foot', () => {
  const one = table();
  const fields = drawn(one.renderFilterSettingsContextMenu({}, {sheet: true}));
  assert.match(fields, /<sf-drawer\s[^>]*placement="bottom"\s+heading=Фильтр/u);
  assert.doesNotMatch(fields, /sf-menu-context|flex-1"?\s+aria-label/u);
  assert.equal((fields.match(/slot="footer"/gu) ?? []).length, 2);
  const field = drawn(one.renderTagsSettingsContextMenu({fieldKey: 'status'}, {sheet: true}));
  assert.match(field, /<sf-drawer\s[^>]*heading=Статус/u);
  assert.equal((field.match(/slot=footer/gu) ?? []).length, 2);
});

test('the window at the button is drawn as it was', () => {
  const one = table();
  const text = drawn(one.renderFilterSettingsContextMenu({}));
  assert.match(text, /<sf-menu-context/u);
  assert.doesNotMatch(text, /sf-drawer/u);
  assert.equal((text.match(/root-class=flex-1/gu) ?? []).length, 2);
});

test('closing the sheet drops what was not applied; a layer inside it closes nothing', () => {
  const one = table();
  one.patchTempFilterTagSettings('status', {active: true});
  const [closed] = handlers(one.renderFilterSettingsContextMenu({}, {sheet: true}), 'sf-drawer-closed', '');
  closed({target: 'inner', currentTarget: 'sheet'});
  assert.ok(one.tempSettings && !one.closed);
  closed({target: 'sheet', currentTarget: 'sheet'});
  assert.deepEqual([one.tempSettings, one.closed], [null, 1]);
});

test('nothing is stretched over the screen any more', () => {
  assert.doesNotMatch(css, /data-sf-sheet|sf-table-sheet-close/u);
  assert.doesNotMatch(source, /data-sf-sheet|sf-table-sheet-close/u);
  const relations = JSON.parse(read('src/smart/view-table/component.json'));
  assert.ok(JSON.stringify(relations).includes('"cl-drawer"'));
});

test('what the sheet holds is drawn again as its elements arrive', () => {
  // The sheet moves its content to a portal of its own; the body is remembered.
  const next = [];
  const one = new (tableClass({requestAnimationFrame: (step) => next.push(step)}))();
  const body = {};
  let held = true;
  const seen = [];
  Object.assign(one, {redrawWhenComponentsUpgrade: (root) => seen.push(root), openFilterSheet() {},
    getPortalContainer: () => ({querySelector: (selector) => (selector === 'sf-drawer' ? {} : held ? body : null)})});
  one.drawFilterSheet({menu: 'filter-settings'});
  held = false;
  one.drawFilterSheet({menu: 'filter-settings'});
  for (const step of next) step();
  assert.deepEqual(seen.map((root) => root === body), [true, true]);
});

test('a view renamed in its row: every button there has a name', () => {
  const one = new (tableClass())();
  one.setTemplates({mine: {key: 'mine', label: 'Мои'}, late: {key: 'late', label: 'Просроченные'}});
  one.set((state) => ({filter: {...state.filter, rename: 'late'}}));
  for (const sheet of [true, false]) {
    const text = drawn(one.renderFilterSettingsContextMenu({}, {sheet}));
    const buttons = text.match(/<sf-button-icon\b[^>]*>/gu);
    assert.deepEqual(buttons.filter((button) => !/aria-label="?\S/u.test(button)), []);
    const named = (icon) => buttons.find((button) => button.includes(`icon="${icon}"`)).match(/aria-label=([^\n]*?)(?:\s{2,}|\s\w+=|\s@|>|$)/u)[1].trim();
    assert.deepEqual(['close', 'check'].map(named), ['Отмена: Просроченные', 'Сохранить: Просроченные']);
  }
});

// sf-view-table 1.46.22: sf-drawer draws in a portal and never says it has rendered, so
// «Filter» on a phone waited for that word for good and opened nothing.
const opener = ({defined = true, answers = true, root = true} = {}) => {
  const frame = (step) => { setTimeout(step, 0); };
  const registry = {get: () => (defined ? class {} : undefined), whenDefined: () => (defined ? Promise.resolve() : new Promise(() => {}))};
  const page = {SF: {Loader: {ensure: () => Promise.resolve({ready: [], missing: ['sf-drawer']})}}};
  const one = new (tableClass({customElements: registry, globalThis: page, requestAnimationFrame: frame}))();
  const seen = {opened: 0, drawn: []};
  one.renderContextMenu = (data) => { seen.drawn.push(data.menu); };
  one.state.contextMenu = {open: true, menu: 'filter-settings'};
  const sheet = {isConnected: true, ...(defined ? {open() { seen.opened += 1; }} : {}), getDrawerRoot: () => (root ? {} : null),
    ...(answers ? {} : {whenRendered: () => new Promise(() => {})})};
  one._filterSheet = sheet;
  return {one, sheet, seen};
};
const inTime = (promise) => Promise.race([promise, new Promise((done) => { setTimeout(() => done('waits for good'), 1000); })]);

test('the sheet opens over a drawer that never says it has rendered, drawn or not yet', async () => {
  for (const root of [true, false]) {
    const {one, sheet, seen} = opener({answers: false, root});
    assert.notEqual(await inTime(one.openFilterSheet(sheet)), 'waits for good');
    assert.deepEqual(seen, {opened: 1, drawn: []});
  }
});

test('no drawer comes: the filter opens as the window at its button', async () => {
  const {one, sheet, seen} = opener({defined: false});
  assert.notEqual(await inTime(one.openFilterSheet(sheet)), 'waits for good');
  assert.deepEqual([seen, one._sheetGone], [{opened: 0, drawn: ['filter-settings']}, true]);
});

test('closed meanwhile, or another sheet by now: nothing opens', async () => {
  for (const turn of [(one, sheet) => { sheet.isConnected = false; }, (one) => { one._filterSheet = null; }]) {
    const {one, sheet, seen} = opener();
    const opening = one.openFilterSheet(sheet);
    turn(one, sheet);
    await inTime(opening);
    assert.deepEqual(seen, {opened: 0, drawn: []});
  }
});
