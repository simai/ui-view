// sf-view 1.53.1: desk notes N1 and N3 of the view 1.53.0 acceptance
// (ui-control control/evidence/2026-12-21-view-1.53.0-dataview-1.18.0-accept).
//
// N3: a filter.update conflict may carry data.saved_filters, the host's list
// as it now is. When that list no longer holds the open saved filter (it was
// deleted meanwhile), the list is taken as it is, no current_revision is
// written into a set the host no longer lists, and the head is drawn again,
// so «Сохранить» beside the set goes: nothing stale is sent again. Before
// 1.53.1 the list was taken but the head was not drawn again, so «Сохранить»
// stayed on screen and a press on it did nothing at all.
//
// N1: tests/browser/view-filter-update-conflict.browser.mjs now fails when the
// conflict notice is missing (it only recorded it before); it also drives the
// N3 hosts with real presses.
//
// Evidence: ui-control control/evidence/2026-12-21-view-conflict-n1-n3.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const view = read('src/smart/view/index.js');
const between = (from, to) => {
  const at = view.indexOf(from);
  assert.notEqual(at, -1, `no ${from.trim()}`);
  return view.slice(at, view.indexOf(to, at));
};

// _takeSavedFilterRevision run on its own source, with a head that counts its draws.
const take = (() => {
  const method = between('    _takeSavedFilterRevision(id, answer) {', '    async _raise(');
  const context = vm.createContext({copy: (value) => structuredClone(value)});
  vm.runInContext(`class View { ${method} }\nthis.View = View;`, context);
  return (savedFilters, id, answer, {head = true} = {}) => {
    const one = new context.View();
    let draws = 0;
    if (head) one._head = {render: () => { draws += 1; }};
    one.savedFilters = savedFilters;
    one._takeSavedFilterRevision(id, answer);
    return {list: one.savedFilters, draws};
  };
})();

const LIST = [{id: 'f1', name: 'Новые сайты', revision: 'r1'}, {id: 'f2', name: 'Другой', revision: 'q1'}];

test('N3: a conflict whose list no longer holds the open set takes the list and draws the head again', () => {
  const sent = [{id: 'f2', name: 'Другой', revision: 'q1'}];
  // With current_revision (the port requires it on a conflict): the list wins, the
  // revision is not written into a set the host no longer lists.
  const withRevision = take(LIST, 'f1', {answer: 'conflict', current_revision: 'r2', data: {saved_filters: sent}});
  assert.deepEqual(withRevision.list, sent);
  assert.equal(withRevision.list.some((item) => String(item.id) === 'f1'), false);
  assert.equal(withRevision.draws, 1, 'the head is drawn again, so «Сохранить» beside the gone set goes');
  // Without current_revision: the same.
  const bare = take(LIST, 'f1', {answer: 'conflict', data: {saved_filters: sent}});
  assert.deepEqual(bare.list, sent);
  assert.equal(bare.draws, 1);
  // An empty list: every set gone.
  const empty = take(LIST, 'f1', {answer: 'conflict', current_revision: 'r2', data: {saved_filters: []}});
  assert.deepEqual(empty.list, []);
  assert.equal(empty.draws, 1);
  // Ids compared as strings: a number id in the list still holds the open '7'.
  const numbered = take([{id: 7, revision: 'r1'}], '7', {answer: 'conflict', data: {saved_filters: [{id: 7, revision: 'r3'}]}});
  assert.equal(numbered.list[0].revision, 'r3');
  assert.equal(numbered.draws, 0);
  // The list is replaced, never written in place.
  assert.equal(LIST.length, 2);
  assert.equal(LIST[0].revision, 'r1');
});

test('N3: no head (a view without the list head) does not throw', () => {
  const sent = [{id: 'f2', revision: 'q1'}];
  assert.deepEqual(take(LIST, 'f1', {answer: 'conflict', data: {saved_filters: sent}}, {head: false}).list, sent);
});

test('N4 kept: a list that holds the open set, or current_revision alone, is not drawn again', () => {
  const sent = [{id: 'f1', revision: 'r2'}, {id: 'f2', revision: 'q1'}];
  const listed = take(LIST, 'f1', {answer: 'conflict', current_revision: 'r2', data: {saved_filters: sent}});
  assert.deepEqual(listed.list, sent);
  assert.equal(listed.draws, 0);
  const revision = take(LIST, 'f1', {answer: 'conflict', current_revision: 'r2'});
  assert.deepEqual(revision.list.map((item) => item.revision), ['r2', 'q1']);
  assert.equal(revision.draws, 0);
  // current_revision for a set the view does not list: nothing taken, nothing drawn.
  const unknown = take(LIST, 'f9', {answer: 'conflict', current_revision: 'r2'});
  assert.equal(unknown.list, LIST);
  assert.equal(unknown.draws, 0);
});

test('N3: the head drops «Сохранить» beside a set it no longer finds, and offers «Сохранить фильтр»', () => {
  const head = read('src/smart/view/js/head.js');
  // The open set is looked up in the view's list at every draw and press.
  assert.match(head, /get openFilter\(\) \{ return this\.query\.saved_filter \? this\.savedFilter\(this\.query\.saved_filter\) : null; \}/u);
  assert.match(head, /const differs = keeps && Boolean\(open\) && this\.changed;/u);
  assert.match(head, /const fresh = keeps && !open && this\.anyCondition;/u);
  // A press with no open set sends nothing.
  assert.match(head, /return opened && this\.openFilter && opened\.id === String\(this\.openFilter\.id\) \? opened : null;/u);
  assert.match(head, /savable\(item\) \{\n\s+const opened = this\.openedFilter;\n\s+if \(!item \|\| !opened/u);
  assert.match(head, /if \(!this\.savable\(item\)\) return undefined;/u);
});

test('N1: the browser probe fails on a missing conflict notice and drives the N3 hosts', () => {
  const probe = read('tests/browser/view-filter-update-conflict.browser.mjs');
  assert.match(probe, /if \(!conflictSaid\) fail\(/u);
  assert.match(probe, /gone: \{version: '1\.18\.0'/u);
  assert.match(probe, /'gone-bare': \{version: '1\.18\.0'/u);
});

// Round 2, desk B1: the view's own conflict notice closes when «Сохранить фильтр» opens.
const closer = (() => {
  const method = between('    _closeFilterConflictNotice() {', '    get pagination() {');
  const context = vm.createContext({});
  vm.runInContext(`class View { ${method} notify(text) { this.cleared = text === ''; this._notifyHandle = null; return this; } }\nthis.View = View;`, context);
  return context.View;
})();

test('B1: the view remembers its own filter.update conflict notice, and only that one', () => {
  const show = between('    _showAnswer(intent, answer, {stated = false, quiet = false, filterGone = false, words = null} = {}) {', '    // The key the person');
  assert.match(show, /if \(intent === "filter\.update" && answer\.answer === "conflict"\) this\._filterConflictNotice = this\._notifyHandle \?\? this\._notice\?\.firstElementChild \?\? null;/u);
  // Recorded after the notice is shown, inside the branch that shows it.
  assert.ok(show.indexOf('this.notify(text,') < show.indexOf('this._filterConflictNotice ='));
});

test('B1: closing it closes the remembered notice and leaves any other', () => {
  // The current handle is the conflict notice: the view's clear closes it.
  const one = new closer();
  const handle = {close: () => { throw new Error('closed twice'); }};
  one._notifyHandle = handle;
  one._filterConflictNotice = handle;
  one._closeFilterConflictNotice();
  assert.equal(one.cleared, true);
  assert.equal(one._filterConflictNotice, null);
  // Another message of the view replaced it: only the conflict notice is closed, by its own handle.
  const two = new closer();
  let closed = 0;
  const other = {close: () => { throw new Error('another notice closed'); }};
  two._notifyHandle = other;
  two._filterConflictNotice = {close: () => { closed += 1; }};
  two._closeFilterConflictNotice();
  assert.equal(closed, 1);
  assert.equal(two.cleared, undefined);
  assert.equal(two._notifyHandle, other);
  // Nothing remembered: nothing closed, a second call is a no-op.
  const three = new closer();
  three._notifyHandle = other;
  three._closeFilterConflictNotice();
  assert.equal(three.cleared, undefined);
  two._closeFilterConflictNotice();
  assert.equal(closed, 1);
});

test('B1: the head closes it when the «Сохранить фильтр» window opens, every path', () => {
  const head = read('src/smart/view/js/head.js');
  const show = head.slice(head.indexOf('    _show(kind, host, body) {'), head.indexOf('    _closeOpen() {'));
  assert.match(show, /if \(kind === "save"\) this\.view\?\._closeFilterConflictNotice\?\.\(\);/u);
  // Every opening of the save window goes through _show.
  assert.equal((head.match(/this\._show\("save"/gu) ?? []).length + (head.match(/this\._show\(kind,/gu) ?? []).length >= 3, true);
  const probe = read('tests/browser/view-filter-update-conflict.browser.mjs');
  assert.match(probe, /the window\\'s «Сохранить» could not be pressed \(covered\)/u);
  assert.match(probe, /waitForFunction\(\(said\) => document\.body\.innerText\.includes\(said\), said, \{timeout: 5000\}\)/u);
});

test('the version: sf-view 1.53.1 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  // The toolbar's two rows moved it on to 1.53.2 (table-toolbar-two-rows); 1.53.1 stays journalled.
  assert.equal(component.version, manifest.version);
  const entry = component['x-history'].find((one) => one.version === '1.53.1');
  assert.equal(entry.kind, 'patch');
  assert.match(entry.evidence, /2026-12-21-view-conflict-n1-n3/u);
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.53.0' && one.to === '1.53.1'));
  }
  // No edition was added by it: 1.19.0 joined with sf-view 1.56.0.
  assert.ok(component['x-port'].supports.includes('1.18.0'));
});
