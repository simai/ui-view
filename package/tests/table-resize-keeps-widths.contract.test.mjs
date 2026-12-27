import assert from 'node:assert/strict';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';

// One column widened, the others keep their widths (the 1.29.1 run at 1440: the
// name, 68.4 px wide, was kept at 68 and «Сайт 2» went onto two lines). By a
// real drag: tests/browser/table-resize-keeps-widths.browser.mjs.
const Table = tableClass();
const WIDTHS = {settings: 48, title: 68.40625, owner: 93.015625, state: 101.5, plan: 1097.078125};
const BOX = 1408;

function table({surplus = true, widths = WIDTHS} = {}) {
  const one = new Table();
  const cols = Object.fromEntries(Object.keys(widths).map((key) => [key, {style: {}}]));
  const node = {
    querySelector: (selector) => {
      const [, tag, key] = /^(?:thead )?(th|col)\[data-key="(.+)"\]$/u.exec(selector);
      return tag === 'col' ? cols[key] ?? null : key in widths ? {getBoundingClientRect: () => ({width: widths[key]})} : null;
    },
  };
  one.getColumns = () => Object.keys(widths).map((key) => ({key, ...(key === 'settings' ? {system: true} : {})}));
  one._contentSurplus = surplus;
  one._contentWidths = new Map([['title', 68.40625], ['owner', 93.015625], ['state', 101.5], ['plan', 70.3]]);
  return {one, node, cols};
}
const pixels = (value) => Number.parseFloat(value);

test('a column nobody touched is never kept narrower than it is', () => {
  const {one, node, cols} = table();
  const frozen = one.freezeColumnsWidthForResize(node);
  assert.deepEqual(frozen, {title: '69px', owner: '94px', state: '102px', plan: '1095px'});
  for (const key of ['title', 'owner', 'state']) assert.ok(pixels(cols[key].style.width) >= WIDTHS[key], key);
});

test('the spare room gives back the rounding: the columns are no wider together than the box', () => {
  const {one, node, cols} = table();
  one.freezeColumnsWidthForResize(node);
  const sum = Object.values(cols).reduce((all, col) => all + pixels(col.style.width), 0);
  assert.ok(sum <= BOX && sum > BOX - 2, String(sum));
});

test('with no spare room the last column keeps its content too, and whole widths stay as they are', () => {
  const {one, node} = table({surplus: false, widths: {...WIDTHS, title: 69, plan: 70.3}});
  const frozen = one.freezeColumnsWidthForResize(node);
  assert.equal(frozen.title, '69px');
  assert.equal(frozen.plan, '71px');
});

test('«По содержимому» keeps a width its content fits in', () => {
  const {one, node} = table();
  const kept = [];
  one.applyColumnResizeWidths = (key, width) => { kept.push([key, width]); return one; };
  one.getColumnResizeLimits = () => ({minWidth: 24, maxWidth: Infinity});
  one.columnWidthCap = () => 320;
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
