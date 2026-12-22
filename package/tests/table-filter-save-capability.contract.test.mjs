import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// Larena, 2026-12-22: on a host that keeps no views «Сохранить» beside the
// conditions of the table's own toolbar ended in a refusal. Every way to that
// save asks one question, filter-templates, which sf-view writes from the
// capability saved-views. By real presses:
// tests/browser/table-filter-save-capability.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const table = read('src/smart/view-table/index.js');
const body = (head) => { const at = table.indexOf(head); assert.ok(at >= 0, head); return table.slice(at, table.indexOf('\n    }\n', at)); };

test('one guard, from the capability the view already reads', () => {
  assert.match(body('    keepsFilterTemplates() {'), /getBooleanAttr\("filter-templates", true\)/u);
  assert.match(read('src/smart/view/index.js'), /setAttribute\("filter-templates", this\.hostOffers\("saved-views"\) \? "true" : "false"\)/u);
  assert.match(read('src/smart/view/index.js'), /"view\.save": "saved-views"/u);
  for (const head of ['    hasUnsavedFilterDataChanges() {', '    dispatchFilterTemplateSave(key, filter, template = null) {',
    '    dispatchFilterTemplatesSave(templates = []) {', '    saveFilterTemplate() {']) assert.match(body(head), /keepsFilterTemplates\(\)/u, head);
  // Every template-save leaves through one of those three.
  assert.equal(table.match(/emitTableEvent\('template-save'/gu).length, 3);
  assert.match(table, /tabs=\$\{tabbed \? contextItems : nothing\}/u);
});

test('the version: sf-view-table 1.45.6 (patch), journalled', () => {
  const component = JSON.parse(read('src/smart/view-table/component.json'));
  const manifest = JSON.parse(read('src/smart/view-table/smart.manifest.json'));
  assert.equal(component.version, '1.45.6');
  assert.equal(manifest.version, '1.45.6');
  assert.deepEqual([component['x-history'][0].version, component['x-history'][0].kind], ['1.45.6', 'patch']);
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.45.5' && one.to === '1.45.6'));
  }
});
