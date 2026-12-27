import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {URL} from 'node:url';

// Several values in a table cell fold into «+N» where they do not fit
// (sf-view-table 1.46.10). A column's content is measured with all its values:
// measured folded, a column that was narrow once stayed so when the room came
// back. In a browser: the probe table-values-fold.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const css = read('src/smart/view-table/js/templates/default.css').replace(/\/\*[\s\S]*?\*\//gu, '');
const body = (selector) => {
  const at = css.indexOf(`${selector} {`);
  return at < 0 ? null : css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).trim().replace(/\s+/gu, ' ');
};
const TABLE = ':is(sf-view-table, sf-table)';

test('while the table is measured the folded values stand in their line, without the counter', () => {
  const folded = body(`${TABLE} .sf-table-cell-values .sf-table-cell-folded`);
  const measured = body(`${TABLE} table.sf-table-measuring .sf-table-cell-values .sf-table-cell-folded`);
  assert.ok(folded && measured);
  // Everything the folding takes from a value's width is given back.
  assert.match(folded, /position: absolute; inline-size: 1px; block-size: 1px;/u);
  assert.equal(measured, 'position: static; inline-size: auto; block-size: auto;');
  assert.equal(body(`${TABLE} table.sf-table-measuring .sf-table-cell-more`), 'display: none;');
});

test('the folding itself reads the drawn cell, every value put back first', () => {
  const table = read('src/smart/view-table/index.js');
  const start = table.indexOf('    fitCellValues() {');
  const fit = table.slice(start, table.indexOf('\n    }\n', start));
  const back = fit.indexOf("classList.remove('sf-table-cell-folded')");
  const asked = fit.indexOf('box.scrollWidth > box.clientWidth + 1');
  assert.ok(back > 0 && asked > back);
});

test('the version, journalled', () => {
  for (const name of ['component.json', 'smart.manifest.json']) {
    const data = JSON.parse(read(`src/smart/view-table/${name}`));
    const list = (data['x-registry'] ?? data).compatibility.migrations;
    assert.ok(list.some((one) => one.from === '1.46.9' && one.to === '1.46.10'), name);
  }
});
