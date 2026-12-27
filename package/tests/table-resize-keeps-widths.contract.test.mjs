import assert from 'node:assert/strict';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';

// One column widened, the others keep their widths (the 1.29.1 run at 1440: the
// name, 68.4 px wide, was kept at 68 and «Сайт 2» went onto two lines). By a
// real drag: tests/browser/table-resize-keeps-widths.browser.mjs.
const Table = tableClass();
const WIDTHS = {settings: 48, title: 68.40625, owner: 93.015625, state: 101.5, plan: 1097.078125};
const BOX = 1408;
const CONTENT = {title: 68.40625, owner: 93.015625, state: 101.5, plan: 70.3};

function table({widths = WIDTHS} = {}) {
  const one = new Table();
  const cols = Object.fromEntries(Object.keys(widths).map((key) => [key, {style: {}}]));
  const node = {
    querySelector: (selector) => {
      const [, tag, key] = /^(?:thead )?(th|col)\[data-key="(.+)"\]$/u.exec(selector);
      return tag === 'col' ? cols[key] ?? null : key in widths ? {getBoundingClientRect: () => ({width: widths[key]})} : null;
    },
  };
  one.getColumns = () => Object.keys(widths).map((key) => ({key, ...(key === 'settings' ? {system: true} : {})}));
  one.columnWidthCap = () => 320;
  one._contentWidths = new Map(Object.entries(CONTENT));
  return {one, node, cols};
}
const pixels = (value) => Number.parseFloat(value);

test('a column nobody touched is never kept narrower than it is', () => {
  const {one, node, cols} = table();
  const frozen = one.freezeColumnsWidthForResize(node);
  assert.deepEqual(frozen, {title: '69px', owner: '94px', state: '102px'});
  for (const key of ['title', 'owner', 'state']) assert.ok(pixels(cols[key].style.width) >= WIDTHS[key], key);
});

test('«По содержимому» keeps a width its content fits in', () => {
  const {one, node} = table();
  const kept = [];
  one.applyColumnResizeWidths = (key, width) => { kept.push([key, width]); return one; };
  one.getColumnResizeLimits = () => ({minWidth: 24, maxWidth: Infinity});
  globalThis.HTMLTableElement ??= class {};
  Object.setPrototypeOf(node, HTMLTableElement.prototype);
  node.classList = {add() {}, remove() {}};
  node.style = {getPropertyValue: () => '', setProperty() {}, removeProperty() {}};
  node.getBoundingClientRect = () => ({height: 100, width: BOX});
  const style = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({tableLayout: 'auto', getPropertyValue: () => ''});
  try {
    one.refs.table.value = node;
    one.fitColumnToContent('title');
  } finally {
    globalThis.getComputedStyle = style;
  }
  assert.deepEqual(kept, [['title', 69]]);
});

// The table laid out by the rules a fixed table has: as wide as its box, its
// least width or its columns together, whichever is most; a column without a
// width takes what the others leave, and where every column has one they share
// what is left over by their widths.
const columnStyle = fromSource('src/smart/view-table/js/templates/default.js', 'columnStyle', {Directive: class {}, AsyncDirective: class {}});
const KEYS = ['title', 'owner', 'state', 'plan'];
globalThis.HTMLTableElement ??= class {};
globalThis.document ??= {documentElement: {hasAttribute: () => false}};
globalThis.CSS ??= {escape: String};

function list({settings = {}, box = BOX, columns = KEYS.map((key) => ({key})), content = CONTENT, right = false} = {}) {
  const one = new Table();
  const saves = [];
  one.state = {...one.state, columnSettings: structuredClone(settings)};
  one.getTableData = () => ({columns, rows: [{id: 1}]});
  one.getSystemColumns = () => [{key: 'settings', system: true, width: 48}, ...(right ? [{key: 'actions', system: true, width: 80}] : [])];
  one.columnWidthCap = () => 320;
  one.showColumnResizeGuide = () => {};
  one.toggleAttribute = () => {};
  one.remeasureWhenDrawn = () => {};
  one.leastContentWidths = () => new Map(Object.keys(content).map((key) => [key, 40]));
  one.longTextFloor = () => 40;
  one.getColumnResizeLimits = () => ({minWidth: 24, maxWidth: Infinity});
  one.onEmit = (verb, detail) => { if (verb === 'save') saves.push(structuredClone(detail.columnSettings)); };
  const cols = new Map();
  const vars = new Map();
  let measuring = false;
  const shown = () => one.getColumns().map(({key}) => key);
  const layout = () => {
    const keys = shown();
    if (measuring) return Object.fromEntries(keys.map((key) => [key, content[key] ?? 48]));
    const given = Object.fromEntries(keys.map((key) => [key, pixels(cols.get(key)?.style.width) || 0]));
    const sized = keys.reduce((sum, key) => sum + given[key], 0);
    const least = pixels(vars.get('--sf-table--content-inline-size')) || 0;
    const left = Math.max(box, least, sized) - sized;
    const open = keys.filter((key) => !given[key]);
    return Object.fromEntries(keys.map((key) => [key, open.length ? given[key] || left / open.length : given[key] * (1 + left / sized)]));
  };
  const cells = new Map();
  const cell = (key) => cells.get(key) ?? cells.set(key, {dataset: {key}, style: {}, getBoundingClientRect: () => ({width: layout()[key]}), closest() { return this; }}).get(key);
  const node = Object.setPrototypeOf({
    isConnected: true, parentElement: {clientWidth: box},
    classList: {add: () => { measuring = true; }, remove: () => { measuring = false; }, toggle() {}},
    style: {getPropertyValue: (name) => vars.get(name) ?? '', setProperty: (name, value) => vars.set(name, value), removeProperty: (name) => vars.delete(name)},
    getBoundingClientRect: () => ({height: 100, width: Object.values(layout()).reduce((sum, width) => sum + width, 0)}),
    querySelector: (selector) => {
      const [, tag, key] = /(th|col)\[data-key="(.+)"\]$/u.exec(selector) ?? [];
      if (tag) return shown().includes(key) ? (tag === 'col' ? cols.get(key) : cell(key)) : null;
      return selector === 'tbody tr td' ? {} : null;
    },
    querySelectorAll: (selector) => (selector.startsWith('thead') ? shown().map(cell) : []),
  }, HTMLTableElement.prototype);
  one.refs.table.value = node;
  one.refs.scroll.value = {clientWidth: box};
  one.querySelectorAll = (selector) => (selector.startsWith('thead') ? shown().map(cell) : []);
  const quietly = (act) => {
    const style = globalThis.getComputedStyle;
    globalThis.getComputedStyle = () => ({tableLayout: 'auto', direction: 'ltr', getPropertyValue: () => ''});
    try { return act(); } finally { globalThis.getComputedStyle = style; }
  };
  const styled = () => {
    one._fitCache = null;
    const styles = one.getColumns().map((column) => [column.key, columnStyle(one, column)]);
    for (const [key, text] of styles) cols.set(key, {style: {width: /(?:^|; )width: ([^;]+)/u.exec(text)?.[1] ?? ''}});
    one._fitCache = null;
  };
  // A render: the columns styled, measured, then styled by what was read.
  const draw = () => quietly(() => { styled(); one.measureContentWidths(); styled(); one.applyColumnWidths(); });
  const total = () => Object.values(layout()).reduce((sum, width) => sum + width, 0);
  draw();
  return {one, saves, draw, widths: layout, scrolls: () => total() > box + 0.5, total,
    own: () => Object.fromEntries(Object.entries(one.state.columnSettings ?? {}).filter(([, value]) => value.width).map(([key, value]) => [key, value.width])),
    resize: (key, by) => quietly(() => {
      const session = one.columnResizeSession(cell(key));
      const from = session.measure();
      session.apply(from + by / 2);
      session.apply(from + by);
      const during = {widths: layout(), scrolls: total() > box + 0.5};
      session.commit(from + by);
      draw();
      return during;
    }),
    fit: (key) => quietly(() => { one.fitColumnToContent(key); draw(); })};
}
const near = (now, was, keys) => { for (const key of keys) assert.ok(now[key] >= was[key] - 0.02 && now[key] <= was[key] + 1, `${key}: ${was[key]} -> ${now[key]}`); };

test('a widened column takes its room from the last one, and nothing scrolls while there is any', () => {
  const page = list();
  const before = page.widths();
  const during = page.resize('state', 60);
  assert.equal(during.scrolls, false, 'during the drag');
  near(during.widths, before, ['title', 'owner']);
  const after = page.widths();
  assert.equal(page.scrolls(), false, 'after it');
  near(after, before, ['title', 'owner']);
  assert.ok(Math.abs(before.plan - after.plan - 60) < 3, `${before.plan} -> ${after.plan}`);
  assert.deepEqual(page.own(), {title: '69px', owner: '94px', state: '162px'}, 'no width is kept for the last one');
  assert.deepEqual(Object.keys(page.saves.at(-1)).sort(), ['owner', 'state', 'title'], 'nor sent to the host');
  assert.equal(page.saves.length, 1);
});

test('the spare room used up, the last column stays at its content and the table scrolls', () => {
  const page = list();
  const during = page.resize('state', 1300);
  assert.equal(during.scrolls, true);
  for (const now of [during.widths, page.widths()]) assert.ok(Math.abs(now.plan - CONTENT.plan) < 0.02, String(now.plan));
  assert.equal(page.scrolls(), true);
  // Narrowed again, the room comes back to it.
  page.resize('state', -1200);
  assert.equal(page.scrolls(), false);
  near(page.widths(), {title: 69, owner: 94}, ['title', 'owner']);
  assert.ok(page.widths().plan > 900);
});

test('a width the person gave the last column is kept, and another one widened leaves it', () => {
  const page = list({right: true});
  page.resize('plan', 30);
  const plan = page.own().plan;
  assert.ok(plan, 'kept');
  page.resize('state', 40);
  assert.equal(page.own().plan, plan);
  assert.ok(page.scrolls(), 'its room is the person\'s own choice');
});

test('widths kept before are drawn as they were: nothing rewritten, nothing saved', () => {
  const settings = {title: {width: '68px'}, owner: {width: '93px'}, state: {width: '162px'}, plan: {width: '1083px'}};
  const page = list({settings});
  assert.deepEqual(page.one.state.columnSettings, settings);
  assert.equal(page.saves.length, 0);
  assert.equal(Math.round(page.widths().plan), 1083);
  assert.equal(page.scrolls(), true, 'as before: 1454 in 1408');
  page.resize('owner', 10);
  assert.equal(page.own().plan, '1083px');
  // «По умолчанию» on it, where it has an edge, or a reset of the columns gives the room back.
  page.one.resetColumnWidth('plan');
  page.draw();
  assert.equal(page.scrolls(), false);
});

test('hidden, pinned and moved columns: the one that holds the room goes on holding it', () => {
  const page = list({columns: ['title', 'owner', 'state', 'plan', 'gone'].map((key) => ({key, ...(key === 'gone' ? {visible: false} : {})}))});
  page.resize('state', 60);
  assert.equal(page.scrolls(), false);
  assert.equal('gone' in page.own(), false);
  page.one.patchColumnSettingsBatch({plan: {order: -1}, owner: {pinned: true}});
  page.draw();
  near(page.widths(), {title: 69, owner: 94, state: 162}, ['title', 'owner', 'state']);
  const during = page.resize('title', 50);
  assert.equal(during.scrolls, false);
  assert.equal(page.scrolls(), false);
  near(page.widths(), {owner: 94, state: 162}, ['owner', 'state']);
});

test('«По содержимому» on another column gives its room to the last one', () => {
  const page = list();
  page.resize('state', 200);
  page.fit('state');
  assert.deepEqual(page.own(), {title: '69px', owner: '94px', state: '102px'});
  assert.equal(page.scrolls(), false);
  near(page.widths(), {title: 69, owner: 94, state: 102}, ['title', 'owner', 'state']);
});

test('columns fitted into a small box keep the widths they were fitted to, the last one too', () => {
  const content = {title: 200, owner: 200, state: 200, plan: 200};
  const page = list({content, box: 700});
  const before = page.widths();
  assert.ok(before.plan < 199, 'fitted');
  page.resize('owner', 40);
  assert.ok(page.own().plan, 'kept, there is no room to give');
  near(page.widths(), before, ['title', 'state', 'plan']);
});
