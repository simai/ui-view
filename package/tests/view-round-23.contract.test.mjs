import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// View round 23 phase A (round/view-r23): table rows and settings (V1), table
// states (V8), table and head speed (V10). Evidence: ui-control
// control/evidence/2026-11-30-view-r23a/.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const table = () => read('src/smart/view-table/index.js');
const view = () => read('src/smart/view/index.js');

test('V1: three row heights without a density island; the phone row in its own tab (R18)', () => {
  const source = table();
  assert.match(source, /\["compact", "normal", "wide"\]\.includes\(density\)/u);
  // R18 (C457, view round 24): the phone is its own tab «Телефон», not a
  // switch per row.
  assert.doesNotMatch(source, /phoneSwitch: phone\.length > 0/u);
  assert.match(source, /\{id: "phone-columns", type: "fields", text: this\.text\("settingsPhoneTab"\), options: phoneOptions\}/u);
  assert.match(source, /if \(id === "phone-columns"\) \{\n\s+this\.applyPhoneSetting\(value\);/u);
  assert.doesNotMatch(source, /const island = density === "compact"/u);
  const css = read('src/smart/view-table/js/templates/default.css');
  assert.match(css, /\[data-key="select"\]:first-child \{\n\s+padding-inline: calc\(\(var\(--sf-b6\) \+ var\(--sf-px\) \* 2\) \/ 2\);/u);
});

test('V8: the first paint names its chrome cells and holds the box column; a state cell moves no rail', () => {
  assert.match(view(), /<span data-chrome="select">/u);
  assert.match(view(), /if \(skeleton && skeleton\.hasAttribute\("data-select"\) !== held\)/u);
  const sheet = read('src/smart/view/js/first-paint.css');
  assert.match(sheet, /grid-template-columns: minmax\(0, 1fr\);/u);
  assert.match(sheet, /padding-inline: var\(--sf-data-view-skeleton--cell-x\);/u);
  assert.match(table(), /if \(cell\.colSpan > 1 \|\| cell\.querySelector\?\.\(":scope > \.sf-table-state"\)\) return;/u);
  const css = read('src/smart/view-table/js/templates/default.css');
  assert.match(css, /\.sf-table-state:has\(> sf-empty-state\) \{\n\s+--sf-empty-state-padding-block: var\(--sf-space-2\);/u);
});

test('V10: no table render on hover without row buttons, nor for the same answer', () => {
  const source = table();
  assert.match(source, /if \(!this\.drawsRowActionButtons\(\)\) return;/u);
  assert.match(source, /if \(normalized === 'populated' && this\.getAttribute\('data-state'\) === 'populated'\) return this;/u);
  assert.match(view(), /if \(!unchanged\) table\.setColumns\?\.\(listColumns\);/u);
  assert.match(view(), /else if \(!revalidating && !quiet\)/u);
  assert.match(read('src/smart/view/js/head.js'), /this\.view\.changeQuery\(patch, "head"\);\n[\s\S]{0,400}?this\.render\(\);/u);
});
