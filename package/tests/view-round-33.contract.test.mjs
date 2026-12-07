// View round 33 (owner 2026-12-04, msg-7af31fe006de40a08ed4 item 1; register VL-128): after a
// reload a list opens the view the person opened last, per person and per list.
// - a host with the person's layer (port 1.16.0) is read as since 1.27.0;
// - without one the view is kept under preferences-key in SF.Preferences, beside the sort and
//   the page size: no new port call, no new store;
// - a view no longer listed is not opened; a view the page names wins; the first paint waits.
// The behaviour is held by real presses in tests/browser/view-last-view.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-08-view-r33.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const view = read('src/smart/view/index.js');
const between = (from, to) => view.slice(view.indexOf(from), view.indexOf(to));

test('1: the view opened is kept under the list\'s own key, and a deleted one forgotten', () => {
  const keep = between('    _keepView(key) {', '    // A view deleted is no longer the one to open next time.');
  assert.match(keep, /const kept = this\.preferencesKey;\n\s+if \(!kept \|\| key == null \|\| key === ""\) return;/u, 'no key, nothing kept');
  assert.match(keep, /preferences\(\)\?\.write\(kept, \{\.\.\.stored, v: 1, view: String\(key\)\}\);/u, 'one more field of what the list keeps');
  const open = between('    openView(key) {', '    // The view the person opened last, kept for this list');
  assert.match(open, /this\._keepView\(key\);/u);
  assert.match(open, /this\._savePersonal\(\{view: String\(key\)\}\)/u, 'the layer is still written');
  assert.match(view, /deleteView\(key\) \{\n\s+this\._forgetView\(key\);/u);
  // The table's own views picker and the list head on a host without view.open.
  assert.match(view, /if \(intent === "view\.open"\) this\._keepView\(event\.detail\?\.key\);\n\s+if \(intent === "view\.delete"\) this\._forgetView\(event\.detail\?\.key\);/u);
  assert.match(read('src/smart/view/js/head.js'), /if \(!opens\) this\.view\._keepView\?\.\(key\);\n\s+if \(opens\) this\.view\.openView\?\.\(key\);/u);
});

test('2: on load the browser\'s view opens only where the host keeps no layer of the person', () => {
  const browser = between('    _openBrowserView() {', '    // R19 (VL-115, view round 24)');
  assert.match(browser, /if \(this\._browserViewDone \|\| !this\.hostPort\) return;/u, 'once, and only with a connected port');
  assert.match(browser, /if \(this\._personalOffered\(\)\) return;/u, 'the layer says it, never the browser');
  assert.match(browser, /this\._openKeptView\(\{view: kept\}\)/u);
  assert.match(view, /this\._openStoredLayout\(\);\n\s+this\._openBrowserView\(\);/u, 'when the host\'s views arrive');
});

test('3: a view gone is not opened, a view the page names wins, the first paint waits', () => {
  const kept = between('    _openKeptView(layer) {', '    // The part of a saved view that belongs to the table rather than to the');
  assert.match(kept, /if \(key === null \|\| this\._viewNamed\) return false;/u);
  assert.match(kept, /if \(!views\.some\(\(view\) => String\(view\?\.key\) === key\)\) return false;/u);
  assert.match(kept, /this\._keptViewWait = held;/u);
  assert.match(view, /if \(this\._keptViewWait\) return;/u);
  assert.match(view, /if \(printed\.view\?\.id != null && printed\.view\.id !== ""\) this\._viewNamed = true;/u);
  assert.match(view, /if \(!this\._answered && patch\.view && typeof patch\.view === "object" && patch\.view\.id != null && patch\.view\.id !== ""\) this\._viewNamed = true;/u);
});

test('4: no new port call and no new store', () => {
  const component = json('src/smart/view/component.json');
  // The port editions and the capabilities are those of round 32.
  assert.equal(component['x-port'].supports.at(-1), '1.17.0');
  assert.doesNotMatch(between('    _keepView(key) {', '    // R19 (VL-115, view round 24)'), /hostPort\.raise|localStorage|sessionStorage/u);
});

test('5: sf-view 1.48.0 journalled, described and probed', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component.version, '1.48.0');
  assert.equal(json('src/smart/view/smart.manifest.json').version, '1.48.0');
  assert.equal(component['x-history'][0].version, '1.48.0');
  assert.equal(component['x-history'][0].kind, 'minor');
  assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === '1.47.0' && one.to === '1.48.0'));
  assert.match(component.settings['preferences-key'].summary, /the saved view opened last/u);
  assert.match(read('src/smart/view/docs.md'), /\*\*The view opened last, without a layer\*\* \(from sf-view 1\.48\.0/u);
  assert.ok(existsSync(resolve(root, 'tests/browser/view-last-view.browser.mjs')));
});
