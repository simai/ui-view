import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {URL} from 'node:url';

// Several values in a row of the phone list (Larena, 2026-12-26, sf-view-table
// 1.46.4): on one line they ran out of the row, and a long badge's text, held at
// its full width inside a badge no wider than the row, was drawn over the badge
// before it. They wrap; «+N» stays the table cell's. In a browser: the probe
// view-list-phone.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const css = read('src/smart/view-table/js/templates/default.css').replace(/\/\*[\s\S]*?\*\//gu, '');
const template = read('src/smart/view-table/js/templates/default.js');
const table = read('src/smart/view-table/index.js');
// The rules that name the row of values: [selectors, declarations].
const rules = [...css.matchAll(/([^{}]*\.sf-table-cell-values[^{}]*)\{([^{}]*)\}/gu)]
  .map(([, selector, body]) => [selector.trim().split(/,\n\s*/u).map((one) => one.replace(':is(sf-view-table, sf-table) ', '')), body.trim().replace(/\s+/gu, ' ')]);
const rule = (selector) => rules.filter(([selectors]) => selectors.includes(selector)).map(([, body]) => body);

test('in the list the values wrap with the gaps of a row of tags', () => {
  assert.deepEqual(rule('.sf-table-list-value > .sf-table-cell-values'), ['flex-wrap: wrap; column-gap: var(--sf-gap--tags); row-gap: var(--sf-space-1\\/4);']);
  assert.deepEqual(rule('.sf-table-list-value > .sf-table-cell-values > *'), ['max-inline-size: 100%;']);
  // It comes after the row's own rule, and is the more specific one.
  const order = rules.map(([selectors]) => selectors[0]);
  assert.ok(order.indexOf('.sf-table-cell-values') < order.indexOf('.sf-table-list-value > .sf-table-cell-values'));
});

test('a value of the list keeps its own inside: the table\'s rule stops at it', () => {
  // flex: none inside a badge drawn as markup reached its text, which could
  // then neither shrink nor end in an ellipsis.
  assert.deepEqual(rule('.sf-table-cell-values > *'), ['flex: none;']);
  assert.deepEqual(rule(':not(.sf-table-list-value) > .sf-table-cell-values > * > *'), ['flex: none;']);
  assert.deepEqual(rule('.sf-table-cell-values > * > *'), []);
  assert.match(template, /<span class="sf-table-list-value" data-key=\$\{column\.key\}>\$\{renderCellValue\(row, column\)\}/u);
});

test('the table\'s cells are as they were: one line, folded into «+N» there alone', () => {
  assert.deepEqual(rule('.sf-table-cell-values'), ['flex-wrap: nowrap; min-inline-size: 0; overflow: hidden;']);
  const fit = table.slice(table.indexOf('    fitCellValues() {'), table.indexOf('\n    }\n', table.indexOf('    fitCellValues() {')));
  const asked = [...fit.matchAll(/querySelectorAll\('([^']*)'\)/gu)].map((one) => one[1]).filter((one) => one.includes('.sf-table-cell-values'));
  assert.equal(asked.length, 2);
  assert.ok(asked.every((one) => one.startsWith('tbody ')));
  assert.match(template, /<span class="sf-table-cell-more" aria-hidden="true" hidden><\/span>/u);
});

test('the version, journalled', () => {
  for (const name of ['component.json', 'smart.manifest.json']) {
    const data = JSON.parse(read(`src/smart/view-table/${name}`));
    const list = (data['x-registry'] ?? data).compatibility.migrations;
    assert.ok(list.some((one) => one.from === '1.46.3' && one.to === '1.46.4'), name);
  }
});
