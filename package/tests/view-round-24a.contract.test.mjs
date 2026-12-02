import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// View round 24, part a (round/view-r24-a): the saves of owner decision C440
// (remarks R6, R17, R19; register VL-105, VL-119, VL-115). Evidence:
// ui-control control/evidence/2026-12-02-view-r24-a/.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const head = () => read('src/smart/view/js/head.js');
const json = (path) => JSON.parse(read(path));

test('R6 (VL-105): «Сохранить» of a changed view saves at once; the reset is its own button', () => {
  const source = head();
  assert.doesNotMatch(source, /_stateMenu|id: "view-open-new"|class="sf-view-head-changed"[^>]*aria-haspopup/u);
  assert.match(source, /popover\.getAttribute\("data-pop"\) === "state"\) \{\n\s+event\.preventDefault\?\.\(\);\n\s+this\._saveOpenView\(\);/u);
  assert.match(source, /if \(target\.closest\("\[data-view-reset\]"\)\) \{\n\s+this\._resetView\(\);/u);
  assert.equal((source.match(/\$\{reset\}/gu) ?? []).length, 1, 'the phone zone holds the reset too');
});

test('R19 (VL-115): a setting waits for «Сохранить»; the reset writes nothing', () => {
  const source = head();
  const apply = source.slice(source.indexOf('    _applySetting(kind, key, value) {'), source.indexOf('    _showSetting(kind, key, value) {'));
  assert.doesNotMatch(apply, /_saveSettings|keepKindSetting/u, 'nothing is written before the save');
  assert.match(source, /setTableView\?\.\(\{density: value\}, \{keep: false\}\)/u);
  assert.match(source, /_commitSettings\(\) \{[\s\S]*?keepKindSetting[\s\S]*?this\.raise\("settings\.save", \{layer: "personal"/u);
  const reset = source.slice(source.indexOf('    _resetView() {'), source.indexOf('    _activeFilters() {'));
  assert.doesNotMatch(reset.slice(0, reset.indexOf('const filters')), /_saveSettings/u);
  const table = read('src/smart/view-table/index.js');
  assert.match(table, /setTableView\(patch = \{\}, \{everywhere = true, keep = true\} = \{\}\) \{\n\s+if \(!keep\) \{/u);
  assert.match(table, /commitPendingView\(\) \{/u);
  assert.match(table, /clearPendingView\(\) \{/u);
  const view = read('src/smart/view/index.js');
  assert.match(view, /this\.savedViews = copy\(data\.saved_views\);\n\s+this\._openStoredLayout\(\);/u);
  assert.match(view, /_openStoredLayout\(\) \{[\s\S]*?if \(this\._pageLayout != null && this\._pageLayout !== ""\) return;[\s\S]*?this\.switchLayout\(layout\);/u);
});

test('R17 (VL-119): «Фильтр» alone, the set saves in the row, «+ Сохранить текущий как новый» in «Сохранённые»', () => {
  const source = head();
  assert.doesNotMatch(source, /segment="start" icon-start="filter_list"|icon="bookmark_add"/u);
  assert.match(source, /data-filter-update/u);
  assert.match(source, /data-filter-revert/u);
  assert.match(source, /data-act="filter-new"[^`]*\$\{any \? "" : " disabled"\}/u);
  assert.match(source, /value="\$\{esc\(this\._suggestName\(\)\)\}"/u);
  assert.match(source, /data-filter-undo-line/u);
  assert.match(source, /other\.close\?\.\("api"\)/u);
  for (const lang of ['ru', 'en']) {
    const words = json(`src/smart/view/lang/${lang}.json`).runtime;
    for (const key of ['head-save-current-new', 'head-save-need-conditions', 'head-filter-undo', 'head-filter-undo-note']) assert.ok(words[key], `${lang} ${key}`);
  }
  assert.equal(json('src/smart/view/lang/ru.json').runtime['head-save-current-new'], 'Сохранить текущий как новый');
});
