// View round 33 (owner 2026-12-04, msg-7af31fe006de40a08ed4 item 1; register VL-128): after a
// reload a list opens the view the person opened last, per person and per list.
// - a host with the person's layer (port 1.16.0) is read as since 1.27.0;
// - without one the view is kept under preferences-key in SF.Preferences, beside the sort and
//   the page size: no new port call, no new store;
// - a view no longer listed is not opened; the first paint waits.
// Acceptance returns R1-R5 (ui-control control/evidence/2026-12-08-view-r33-accept, owner decision C464):
// - R1: the kept view has a field of its own, lastView; the field view is the table's look;
// - R2, R3: the kept view opens when the connected port answers, also over a printed first answer
//   whose rows the port repeats, and nothing is asked before the port is there;
// - R4: the person's last view wins over a view the page names (as since 1.27.0);
// - R5: a kept view the host will not open is dropped quietly.
// The behaviour is held by real presses in tests/browser/view-last-view.browser.mjs and
// tests/browser/view-last-view-returns.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-08-view-r33-last-view.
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
  assert.match(keep, /preferences\(\)\?\.write\(kept, \{\.\.\.stored, v: 1, lastView: String\(key\)\}\);/u, 'one more field of what the list keeps');
  const open = between('    openView(key) {', '    // The view the person opened last, kept for this list');
  assert.match(open, /this\._keepView\(key\);/u);
  assert.match(open, /this\._savePersonal\(\{view: String\(key\)\}\)/u, 'the layer is still written');
  assert.match(view, /deleteView\(key\) \{\n\s+this\._forgetView\(key\);/u);
  // The table's own views picker and the list head on a host without view.open.
  assert.match(between('    async _openTemplate(detail) {', '    deleteView(key) {'), /this\._keepView\(detail\.key\);/u);
  assert.match(view, /if \(intent === "view\.open"\) return this\._openTemplate\(copy\(event\.detail \?\? \{\}\)\);\n\s+if \(intent === "view\.delete"\) this\._forgetView\(event\.detail\?\.key\);/u);
  assert.match(read('src/smart/view/js/head.js'), /if \(!opens\) this\.view\._keepView\?\.\(key\);\n\s+if \(!opens\) this\.view\._openedLook = null;\n\s+if \(opens\) this\.view\.openView\?\.\(key\);/u);
});

test('2: on load the browser\'s view opens only where the host keeps no layer of the person', () => {
  const last = between('    _openLastView() {', '    // The kept view the host lists but will not open');
  assert.match(last, /if \(this\._lastViewDone \|\| !this\.hostPort \|\| !this\._viewsArrived\) return false;/u, 'once, with a connected port that answered its views');
  assert.match(last, /if \(this\._personalOffered\(\)\) \{[^}]*if \(!this\._personalLayer\) return false;\n\s+layer = this\._personalLayer;\n\s+\} else \{\n\s+const kept = this\._storedPreferences\(this\.preferencesKey\)\.lastView;/u, 'the layer says it, never the browser');
  assert.match(last, /return layer \? this\._openKeptView\(layer\) : false;/u);
});

test('3: a view gone is not opened, the first paint waits', () => {
  const kept = between('    _openKeptView(layer) {', '    // The part of a saved view that belongs to the table rather than to the');
  assert.match(kept, /if \(key === null\) return false;/u);
  assert.match(kept, /if \(!views\.some\(\(view\) => String\(view\?\.key\) === key\)\) return false;/u);
  assert.match(kept, /this\._keptViewWait = held;/u);
  assert.match(view, /if \(this\._keptViewWait\) return;/u);
});

test('R1: the kept view and the table\'s own look live side by side under one key', async () => {
  // The table's look is the field `view` (an object) of sf-table/<key>; the kept view is `lastView`.
  const table = read('src/smart/view-table/index.js');
  assert.match(table, /preferences\(\)\?\.read\(key\)\?\.view \?\? \{\}/u, 'the table reads its look from the field view');
  assert.doesNotMatch(between('    _keepView(key) {', '    // On load: the view the person opened last opens'), /[{ ,]view: /u, 'sf-view writes nothing into the field view');
  // Driven: the two writers over one store, in both orders.
  const store = new Map();
  const prefs = {read: (key) => (store.has(key) ? JSON.parse(store.get(key)) : null), write: (key, value) => store.set(key, JSON.stringify(value))};
  const body = (name, end) => `${between(`    ${name}(`, end).replace(/^\s*\/\/.*$/gmu, '').replace(/preferences\(\)\?\./gu, 'prefs.').trimEnd()},`;
  const make = new Function('prefs', `return {
    preferencesKey: 'sf-table/orders',
    ${body('_storedPreferences', '    _keepPreference(patch) {')}
    ${body('_keepView', '    // A view deleted is no longer the one to open next time.')}
    ${body('_forgetView', '    // On load: the view the person opened last opens')}
  };`);
  const list = make(prefs);
  // What sf-view-table does on «Сохранить» of a look: {view: {...own, ...patch}} over what is stored.
  const saveLook = (patch) => prefs.write('sf-table/orders', {...(prefs.read('sf-table/orders') ?? {}), v: 1, view: {...(prefs.read('sf-table/orders')?.view ?? {}), ...patch}});
  const resetLook = () => prefs.write('sf-table/orders', {...(prefs.read('sf-table/orders') ?? {}), v: 1, view: {}});
  list._keepView('urgent');
  saveLook({lines: true});
  assert.deepEqual(prefs.read('sf-table/orders'), {v: 1, lastView: 'urgent', view: {lines: true}}, 'pick a view, then save a look');
  list._keepView('paid');
  assert.deepEqual(prefs.read('sf-table/orders'), {v: 1, lastView: 'paid', view: {lines: true}}, 'another pick keeps the look');
  resetLook();
  assert.equal(prefs.read('sf-table/orders').lastView, 'paid', 'a look reset keeps the view');
  list._forgetView('paid');
  assert.deepEqual(prefs.read('sf-table/orders'), {v: 1, view: {}}, 'a view forgotten keeps the look');
  // A stored value that is not an object is never spread into letter keys.
  store.set('sf-table/orders', JSON.stringify('urgent'));
  list._keepView('all');
  assert.deepEqual(prefs.read('sf-table/orders'), {v: 1, lastView: 'all'});
});

test('R2, R3: the kept view opens when the port answers, also the printed rows; nothing is asked before the port', () => {
  const same = between('            if (printed && sameAnswer(printed, data)) {', '            inPlace = Boolean(printed);');
  assert.match(same, /if \(data\.preferences && typeof data\.preferences === "object"\) this\._acceptPersonal\(data\.preferences\);\n\s+\/\/[^\n]*\n\s+if \(!this\._openLastView\(\)\) this\._openStoredLayout\(\);\n\s+const refused = this\._dropRefused\(data\.echo\);\n\s+if \(refused\) \{[^}]*\}\n\s+this\._tellRefused\(refused\);\n\s+return;/u, 'the same answer still reads the person and opens their view');
  assert.match(view, /if \(data\.preferences && typeof data\.preferences === "object"\) this\._acceptPersonal\(data\.preferences\);\n\s+\/\/[^\n]*\n\s+\/\/[^\n]*\n\s+this\._openLastView\(\);\n\s+if \(Array\.isArray\(data\.saved_filters\)\)/u, 'after the layer of the answer is read');
  const personal = between('    _acceptPersonal(layer) {', '    refresh(reason = "refresh") {');
  assert.match(personal, /const first = Boolean\(this\.hostPort\) && !this\._layerActed;/u, 'a layer printed before the port is read, not acted on');
  assert.match(personal, /const opened = first && this\._openLastView\(\);/u);
});

test('R4 (C464): a view the page names does not stop the person\'s last view', () => {
  assert.doesNotMatch(view, /_viewNamed/u);
  const kept = between('    _openKeptView(layer) {', '    // The part of a saved view that belongs to the table rather than to the');
  assert.match(kept, /const showing = shown != null && shown !== "" \? String\(shown\) === key : String\(fallback\?\.key\) === key;/u, 'only a view already shown is not opened again');
  // sf-view 1.51.0 (view 1.26.1) carries the round; 1.51.1 (the record card's tabs) came after it.
  const entry = json('src/smart/view/component.json')['x-history'].find((one) => one.version === '1.51.0');
  assert.match(entry.consumer, /^Nothing to change for a host\./u);
  assert.match(entry.consumer, /The person's last view wins over a view the page names in its first query/u);
  assert.doesNotMatch(entry.consumer, /should stop naming it/u);
});

test('R5: a kept view the host will not open is asked quietly and dropped', () => {
  const kept = between('    _openKeptView(layer) {', '    // The part of a saved view that belongs to the table rather than to the');
  assert.match(kept, /this\._keptOpening = offered \? key : null;/u);
  assert.match(kept, /if \(answer && answer\.answer !== "applied" && this\.isConnected\) this\._dropKeptView\(key, before\);/u);
  const open = between('    openView(key) {', '    // The view the person opened last, kept for this list');
  assert.match(open, /const quiet = this\._keptOpening != null && String\(this\._keptOpening\) === String\(key\);\n\s+this\._keptOpening = null;\n\s+this\._viewOpening = this\._raise\("view\.open", \{key\}, \{quiet\}\);/u, 'only the kept view\'s own opening is quiet');
  assert.match(view, /if \(!quiet && !inBar && !inWindow && /u, 'no notice');
  const drop = between('    _dropKeptView(key, before) {', '    // R19 (VL-115, view round 24)');
  assert.match(drop, /this\._forgetView\(key\);/u, 'not tried again from the browser');
  assert.match(drop, /this\._savePersonal\(\{view: null\}\);/u, 'nor from the layer (port 1.16.0: null removes the field)');
});

test('4: no new port call and no new store', () => {
  const component = json('src/smart/view/component.json');
  // The port editions and the capabilities are those of round 32; 1.18.0 (saved
  // filters named) joined later and is no call of this round.
  assert.ok(component['x-port'].supports.includes('1.17.0'));
  assert.ok(['1.17.0', '1.18.0', '1.19.0', '1.20.0'].includes(component['x-port'].supports.at(-1)));
  assert.doesNotMatch(between('    _keepView(key) {', '    // R19 (VL-115, view round 24)'), /hostPort\.raise|localStorage|sessionStorage|"preferences\.save"/u);
});

// The round was built as sf-view 1.48.0 on round/view-r33 and never released; the
// release line went 1.49.0 and 1.50.0 meanwhile, so it ships in 1.51.0 (view 1.26.1).
test('5: the round ships as sf-view 1.51.0, journalled, described and probed', () => {
  const component = json('src/smart/view/component.json');
  const entry = component['x-history'].find((one) => one.version === '1.51.0');
  assert.equal(entry.kind, 'minor');
  assert.match(entry.consumer, /view round 33, never released as 1\.48\.0/u);
  assert.ok(!component['x-history'].some((one) => one.version === '1.48.0'), '1.48.0 was never released');
  assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === '1.50.0' && one.to === '1.51.0'
    && one.changes.some((change) => change.includes('round/view-r33-returns'))));
  assert.match(component.settings['preferences-key'].summary, /the saved view opened last/u);
  assert.match(read('src/smart/view/docs.md'), /\*\*The view opened last, without a layer\*\* \(from sf-view 1\.51\.0/u);
  assert.match(read('src/smart/view/docs.md'), /the last view is kept\n\s+per browser, not per person/u, 'said plainly (C464)');
  assert.ok(existsSync(resolve(root, 'tests/browser/view-last-view.browser.mjs')));
  assert.ok(existsSync(resolve(root, 'tests/browser/view-last-view-returns.browser.mjs')));
});
