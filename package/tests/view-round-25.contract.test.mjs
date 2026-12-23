import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// View round 25 (round/view-r25): the pair ui-22467e65a6a9, «Сохранить» only
// where the host declares the write, the head row laid before its first frame.
// Evidence: ui-control control/evidence/2026-12-03-view-r25/.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('FK-11: View keeps no row of its own for a short choice (the pair keeps it, sf-input-choice 1.12.3)', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.doesNotMatch(css, /\.sf-choice--list\[data-flow='row'\] \.sf-choice-options \{\s*flex-direction: row;/u);
});

test('a shared view is saved for everyone only where the host declares shared-saved-views', () => {
  const head = read('src/smart/view/js/head.js');
  assert.match(head, /get sharesViews\(\) \{\n\s+return Boolean\(this\.permissions\.shared_settings \|\| this\.permissions\.share_views\)\n\s+&& this\.view\.hostOffers\("shared-saved-views"\);/u);
  assert.match(head, /get saveLevel\(\) \{[\s\S]{0,300}?if \(this\.viewLevel\(view\) === "shared" && this\.sharesViews\) return "shared";\n\s+return this\.view\.hostOffers\("saved-views"\) \? "personal" : null;/u);
  // «Сохранить» drawn only with a level; the press writes at that level.
  assert.match(head, /return Boolean\(view\) && String\(view\.key\) !== this\.view\._awaitedView && this\.viewChanged && this\.saveLevel !== null;/u);
  assert.match(head, /const saves = this\.viewSavable;\n[\s\S]{0,200}?set\(host, "hidden", saves \? null : ""\);/u);
  assert.match(head, /_saveOpenView\(\) \{\n\s+if \(!this\.viewChanged\) return;\n\s+const view = this\.currentView;\n\s+const level = this\.saveLevel;\n\s+if \(!view \|\| !level\) return;/u);
  // «Для всех» in the new view's window only where the host writes shared views.
  assert.match(head, /if \(kind === "view-new"\) \{[\s\S]{0,200}?const shared = this\.sharesViews;/u);
  // A setting has no «Сохранить» to wait for where nothing would save it.
  assert.match(head, /if \(!this\.currentView \|\| this\.saveLevel === null\) \{ this\._commitSettings\(\); this\._settings = null; \}/u);
  assert.doesNotMatch(head, /const level = this\.viewLevel\(view\) === "shared" && \(this\.permissions/u);
});

test('N4: the head row is laid again at the start of the next frame, before the first paint', () => {
  const head = read('src/smart/view/js/head.js');
  assert.match(head, /_layRowNextFrame\(\) \{\n\s+if \(this\._rowFrame\) return;[\s\S]{0,300}?this\._rowFrame = next\(\(\) => \{\n\s+this\._rowFrame = null;\n\s+if \(this\.root\?\.isConnected\) this\._layRow\(\);/u);
  assert.match(head, /this\._layRow\(\);\n\s+this\._layRowNextFrame\(\);/u);
  assert.match(head, /if \(this\._rowFrame\) \(globalThis\.cancelAnimationFrame \?\? globalThis\.clearTimeout\)\(this\._rowFrame\);/u);
});
