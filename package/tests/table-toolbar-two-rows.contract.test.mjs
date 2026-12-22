import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// C404 / VL-09: the table's own toolbar is one row or two whole rows, by the
// width the list has. The end group (search, layout switch, «Создать», menu)
// must ask the toolbar for its whole width, or it wraps inside itself and
// «Фильтр» stands between its lines (Larena, 610 px beside a docked record,
// 2026-12-22). Measured by tests/browser/table-toolbar-two-rows.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const rule = (css, selector) => {
  const at = css.indexOf(`${selector} {`);
  assert.ok(at >= 0, selector);
  return css.slice(at, css.indexOf('}', at));
};
const MEASURE = 'var(--sf-measure-44, calc(44 * var(--sf-text--size-1) / 2))';

test('the search asks for its measure as a width and gives way to 12rem, in the table and in the first paint', () => {
  const table = read('src/smart/view-table/js/templates/default.css');
  const paint = read('src/smart/view/js/first-paint.css');
  for (const field of [rule(table, ':is(sf-view-table, sf-table) .sf-table-toolbar .sf-search-input'),
    rule(paint, '.sf-data-view-skeleton-toolbar .sf-skeleton-text[data-control="field"]')]) {
    assert.ok(field.includes(`inline-size: ${MEASURE};`), field);
    assert.ok(field.includes('flex: 1 1 12rem;'), field);
  }
  assert.ok(rule(table, ':is(sf-view-table, sf-table) .sf-table-toolbar').includes('flex-wrap: wrap-reverse;'));
  assert.ok(rule(paint, '.sf-data-view-skeleton-toolbar > [data-part="end"]').includes('flex-wrap: wrap;'));
  // The compact toolbar's field takes what is left and asks for no width.
  assert.match(rule(table, ':is(sf-view-table, sf-table) .sf-table-toolbar--list .sf-search-input'), /inline-size: auto;/u);
  assert.equal(paint.match(/order: -1;\n +inline-size: auto;\n +flex: 1 1 0;/gu)?.length, 2);
  // The list head keeps the same floor.
  assert.match(read('src/smart/view/js/head.css'), /\.sf-view-head-search \{[^}]*min-inline-size: 12rem;/u);
});

test('the versions: sf-view-table 1.45.5 and sf-view 1.53.2 (patch), journalled', () => {
  for (const [folder, version, from] of [['view-table', '1.45.5', '1.45.4'], ['view', '1.53.2', '1.53.1']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    // sf-view-table moved on to 1.45.6 (table-filter-save-capability), both
    // to 1.45.7 and 1.53.3 (table-column-reset).
    assert.equal(component.version, manifest.version);
    const entry = component['x-history'].find((one) => one.version === version);
    assert.equal(entry?.kind, 'patch');
    assert.match(entry.evidence, /2026-12-22-view-toolbar-narrow/u);
    for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === version));
    }
  }
});
