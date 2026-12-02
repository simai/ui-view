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

test('VL-64 with FK-11 (a): a short choice keeps its row in every editor', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /\n  \.sf-property-view-choice-row \.sf-choice--list\[data-flow='row'\] \.sf-choice-options \{\n\s+flex-direction: row;\n\s+\}/u);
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

test('R19 on a host with no saved view: a setting is kept at once, there is no «Сохранить» to wait for', () => {
  const head = read('src/smart/view/js/head.js');
  const apply = head.slice(head.indexOf('    _applySetting(kind, key, value) {'), head.indexOf('    _showSetting(kind, key, value) {'));
  assert.match(apply, /this\._showSetting\(kind, key, value\);\n[\s\S]*?if \(!this\.currentView\) \{ this\._commitSettings\(\); this\._settings = null; \}\n\s+this\.render\(\);/u);
  assert.match(head, /get viewChanged\(\) \{\n\s+const view = this\.currentView;\n\s+if \(!view\) return false;/u);
});

test('P2: the View stylesheets carry no Russian words in their comments', () => {
  for (const folder of ['view', 'view-table', 'view-properties', 'view-cards', 'view-board', 'view-calendar', 'view-flow']) {
    for (const path of [`src/smart/${folder}/js/templates/default.css`, ...(folder === 'view' ? ['src/smart/view/js/head.css', 'src/smart/view/js/first-paint.css'] : [])]) {
      let css;
      try { css = read(path); } catch { continue; }
      assert.doesNotMatch(css, /\p{Script=Cyrillic}/u, path);
    }
  }
  // sf-view's own shadow-root sheet, written in index.js.
  const view = read('src/smart/view/index.js');
  const sheet = view.slice(view.indexOf('          <style>\n            :host { display: block; }'), view.indexOf('          </style>'));
  assert.ok(sheet.length > 1000);
  assert.doesNotMatch(sheet, /\p{Script=Cyrillic}/u, 'sf-view shadow-root sheet');
});

test('first paint: the head windows draw no box before sf-settings is defined', () => {
  // The undefined «Поля» window was an empty flex item of the head: one more
  // row gap until the Framework's code came (slow line, the table moved up).
  const css = read('src/smart/view/js/head.css');
  assert.match(css, /\.sf-view-head > sf-settings\[data-look-menu\],\n\.sf-view-head > sf-settings\[data-fields-menu\] \{ display: contents; \}/u);
  assert.match(read('src/smart/view/js/head.js'), /fieldsMenu\.setAttribute\("data-fields-menu", ""\);/u);
});

test('first paint: the panel «⋯» stands while the record loads (C456 «Разделы»)', () => {
  const view = read('src/smart/view-properties/index.js');
  assert.match(view, /menuOnTheWay: this\.getAttribute\("data-state"\) === "loading" && !this\.record && !this\.configuring && !this\.historyOpen\n\s+&& !\(this\.hasAttribute\("sections-as"\) && this\.sectionsViewChoice === "auto"\),/u);
  const template = read('src/smart/view-properties/js/templates/default.js');
  assert.match(template, /if \(!items\.length && !host && !views && !record && !context\.menuOnTheWay\) return nothing;/u);
});
