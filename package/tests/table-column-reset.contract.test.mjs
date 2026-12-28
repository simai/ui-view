import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// «Сбросить» of the column window brings back the defaults (C106, question 4
// of prototypes/dropdown-panels-study.html), not the state the window opened
// with (Larena, msg-e2cef5ce). By real presses, with reloads:
// tests/browser/table-column-reset.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const table = read('src/smart/view-table/index.js');
const view = read('src/smart/view/index.js');
const body = (source, head) => { const at = source.indexOf(head); assert.ok(at >= 0, head); return source.slice(at, source.indexOf('\n    }\n', at)); };

test('the window asks for the defaults and keeps no state of its opening', () => {
  const reset = body(table, '    onTableSettingsReset(event) {');
  assert.match(reset, /\{phoneFields: null\}, \{everywhere: false\}/u);
  assert.match(reset, /else this\.resetColumnSettings\(\);/u);
  assert.doesNotMatch(table, /OnOpen\b/u);
  const forget = body(table, '    forgetColumnSettings() {');
  assert.match(forget, /const \{columnSettings, widths, \.\.\.rest\} = kept;/u);
  assert.match(forget, /setColumnSettings\(\{\}, "column-settings-reset", false\)/u);
});

test('the view clears the browser and the host, and takes the columns anew', () => {
  const reset = body(view, '    async resetColumnSettings() {');
  assert.ok(reset.indexOf('forgetColumnSettings') < reset.indexOf('saveColumnSettings({}'));
  assert.match(reset, /if \(answer\?\.answer === "conflict"\) \{\n\s+if \(scope === this\._columnScope\) answer = await this\.saveColumnSettings\(this\.table\?\.getColumnSettings\?\.\(\) \?\? \{\}, \{\}\);/u);
  assert.match(reset, /!Array\.isArray\(answer\.data\?\.columns\)\) this\.refresh\("settings-reset"\)/u);
  // Without a reason, a page's own requestColumnSettingsReset(): the layer alone.
  assert.match(view, /event\.detail\?\.reason === "columns" \? this\.resetColumnSettings\(\) : this\.saveColumnSettings\(\{\}, \{\}\)/u);
});

test('the versions: sf-view-table 1.45.7 and sf-view 1.53.3 (patch), journalled', () => {
  for (const [folder, version, from] of [['view-table', '1.45.7', '1.45.6'], ['view', '1.53.3', '1.53.2']]) {
    const component = JSON.parse(read(`src/smart/${folder}/component.json`));
    const manifest = JSON.parse(read(`src/smart/${folder}/smart.manifest.json`));
    // Both may move on; the step stays journalled.
    assert.equal(component.version, manifest.version);
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, 'patch');
    for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === version));
    }
  }
});
