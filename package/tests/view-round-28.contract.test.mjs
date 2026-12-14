// View round 28 (DEV msg-095a0309e0674e558d4d): two phone defects of
// sf-view-properties at 390. The browser proof is in ui-control
// control/evidence/2026-12-05-view-r28.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('1: a section chosen without a press brings its phone tab into view', () => {
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /selectSection\(key(, \{quiet = false\} = \{\})?\) \{\n\s+this\._bringTabIntoView\(String\(key\)\);/u);
  assert.match(card, /_bringTabIntoView\(key\) \{[\s\S]{0,600}?if \(at >= 0\) tabs\.goTo\(at\);/u);
});

test('2: the phone tabs bar stays inside the panel scroller (no bleed, right to left too)', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  const bar = css.match(/\.sf-property-view-panel \.sf-property-view-tabs-bar \{([^}]*)\}/u);
  assert.ok(bar, 'the panel rule of the tabs bar');
  assert.doesNotMatch(bar[1], /margin-inline/u);
  assert.match(css, /\.sf-property-view-panel \.sf-property-view-feed-bar \{\s*margin-inline-start: calc\(-1 \* var\(--sf-property-view--panel-bleed, 0px\)\);/u);
  assert.match(css, /padding-inline: calc\(var\(--sf-property-view--panel-axis, var\(--sf-space-1\)\) - var\(--sf-property-view--panel-bleed, 0px\)\) var\(--sf-bar-gap/u);
});
