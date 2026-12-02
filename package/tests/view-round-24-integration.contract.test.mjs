import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// View round 24 integration (round/view-r24): the fixes laid over parts a-d.
// Evidence: ui-control control/evidence/2026-12-02-view-r24-integration/.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));

test('R19-save-kind: a stored layout yields only to a kind that was chosen, not to the kind the first draw names', () => {
  const view = read('src/smart/view/index.js');
  const opening = view.slice(view.indexOf('    _openStoredLayout() {'), view.indexOf('    _openKeptView(layer) {'));
  assert.doesNotMatch(opening, /query\.view\?\.type/u, 'the query names the drawn kind after the first draw');
  assert.equal((opening.match(/this\._kindChosen/gu) ?? []).length, 2);
  assert.match(opening, /this\._storedSwitch = true;\n\s+try \{\n\s+this\.switchLayout\(layout\);/u);
  assert.match(view, /switchLayout\(kind, \{refresh = true\} = \{\}\) \{[\s\S]{0,400}?if \(!this\._storedSwitch\) this\._kindChosen = true;/u);
  assert.match(view, /_seedPrintedQuery\([\s\S]*?if \(this\.query\.view\?\.type\) this\._kindChosen = true;/u);
  assert.match(view, /changeQuery\(patch, reason = "query-change"\) \{[\s\S]*?patch\.view\.type\) this\._kindChosen = true;/u);
});

test('one word «Поля» for the fields of every kind, the table too', () => {
  assert.equal(json('src/smart/view/lang/ru.json').runtime['head-columns'], 'Поля');
  assert.equal(json('src/smart/view/lang/en.json').runtime['head-columns'], 'Fields');
  assert.equal(json('src/smart/view/lang/ru.json').runtime['head-fields-tab'], 'Поля');
});

test('VL-64 with FK-11 (a): a choice edited in place keeps its row', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /\.sf-property-view-row--edit \.sf-property-view-choice-row \.sf-choice--list\[data-flow='row'\] \.sf-choice-options \{\n\s+flex-direction: row;\n\s+\}/u);
});

test('the row under the pointer draws its own actions cell, not the table', () => {
  const table = read('src/smart/view-table/index.js');
  const set = table.slice(table.indexOf('    setActionsRow(kind, key) {'), table.indexOf('    drawsRowActionButtons() {'));
  assert.match(set, /if \(this\.redrawRowActions\(\[before, next\]\)\) return;[\s\S]*requestComponentUpdate\("row-actions"\)/u);
  assert.match(table, /redrawRowActions\(keys\) \{/u);
  const template = read('src/smart/view-table/js/templates/default.js');
  assert.match(template, /actionsCell\(\(\) => fullCell\(row, column\), component\)/u);
  assert.match(template, /cell\._sfActionsDraw = \(\) => \{/u);
});
