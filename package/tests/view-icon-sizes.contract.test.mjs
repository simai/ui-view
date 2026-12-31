import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

// The old icon scale (size 1 and 1/2: 16 and 14, 12 on a phone) goes from SIMAI Framework in
// January 2027. The glyphs that stood on it keep their size by --sf-icon-glyph-size, from a token
// of the system, and name a ladder step, whose optical size (20) is the one they had.
const read = (path) => readFileSync(new URL(`../src/smart/${path}`, import.meta.url), 'utf8');
const FOLDERS = ['view', 'view-table', 'view-properties', 'view-flow', 'view-board', 'view-cards', 'view-calendar'];

test('no glyph of the set stands on the old scale', () => {
  for (const folder of FOLDERS) {
    const paths = folder === 'view' ? ['view/index.js', 'view/js/head.js'] : [`${folder}/index.js`, `${folder}/js/templates/default.js`];
    for (const path of paths) {
      const text = read(path);
      for (const [icon] of text.matchAll(/<sf-icon\b[^>]*>/gu)) if (/\bsize=/u.test(icon)) assert.match(icon, /data-sf-icon-scale="ladder"/u, `${path}: ${icon}`);
      assert.doesNotMatch(text, /sf-icon--size-(?!1\/3)/u, path);
    }
  }
});

test('the sizes are the tokens the old scale read, 60rem and up apart', () => {
  assert.match(read('view-cards/js/templates/default.css'), /\.sf-view-cards__none > sf-icon \{ --sf-icon-glyph-size: var\(--sf-text-height-1\\\/3\); \}/u);
  for (const [folder, places] of [['view-flow', ['.sf-view-flow__toggle', '.sf-view-flow__status']], ['view-properties', ['.sf-property-view-pen', '.sf-property-view-group--unplaced']]]) {
    const css = read(`${folder}/js/templates/default.css`);
    const [, base, wide] = css.match(/(:is\([^{]*) \{[^}]*--sf-icon-glyph-size: var\(--sf-icon-size-1\\\/3\);\s*\}\s*@media \(width >= 60rem\) \{\s*(:is\([^{]*) \{ --sf-icon-glyph-size: var\(--sf-icon-size-1\\\/2\); \}/u) ?? [];
    assert.equal(base, wide, folder);
    for (const place of places) assert.ok(base.includes(place), place);
  }
});
