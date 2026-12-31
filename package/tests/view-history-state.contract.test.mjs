// View 1.26.1. Three changes, held by real presses in
// tests/browser/view-history-state.browser.mjs (Back, the multi-choice filter),
// tests/browser/property-view-switch-dirty.browser.mjs and
// tests/browser/property-view-leave-dirty.browser.mjs (C462). Here: the code
// paths, driven where they can be without a browser, and the journal.
// Evidence: ui-control control/evidence/2026-12-10-view-1261.
//
// 1. Larena msg-1334f95e: sf-view keeps the query it asks in the current
//    history entry (history.state.sfView[<key>], replaceState, the port's own
//    keys) and asks it again when the list starts on that entry or a popstate
//    brings another one; the address is never written.
// 2. Owner decision C462 (detail in C464): the question over unsaved entries
//    has no block name and two answers, «Сохранить» and «Отмена», both go on;
//    Esc stays. The switch of groups and the close or step ask the same.
// 3. The data standard probe 2026-12-10: sf-view-table hands the filter
//    renderer's selection to its option rows, so a multi-choice filter keeps
//    every tick.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const view = read('src/smart/view/index.js');
const body = (source, head) => {
  const at = source.indexOf(head);
  assert.ok(at !== -1, head);
  const end = source.indexOf('\n    }\n', at);
  return source.slice(at, end + 6);
};

test('1: the query is kept in the history entry with the port\'s own keys, never in the address', () => {
  assert.match(view, /const HISTORY_KEYS = \["page", "per_page", "search", "sort", "filters", "filters_chosen", "saved_filter"\];/u);
  const write = body(view, '    _writeHistory() {');
  assert.match(write, /history\.replaceState\(\{\.\.\.state, sfView: \{\.\.\.lists, \[key\]: query\}\}, ""\)/u);
  assert.doesNotMatch(write, /pushState|location|URLSearchParams/u);
  assert.doesNotMatch(view, /history\.pushState|location\.search|new URLSearchParams/u, 'the view writes no address');
  // Written at every query but show more, before it is asked.
  assert.match(view, /if \(!this\.continuing\) this\._runStart = Number\(this\.query\.page\) \|\| 1;\n\s+if \(!this\.continuing\) this\._writeHistory\(\);/u);
  // And again from the answer's echo: a view opened after the first answer (the kept one, C464) is the entry's.
  assert.match(view, /\.\.\.\(echo\.view && typeof echo\.view === "object" \? \{view: copy\(echo\.view\)\} : \{\}\),\n\s+\};\n\s+refused = this\._dropRefused\(echo, askedFilters\);\n(\s+\/\/.*\n)+\s+if \(!this\.continuing\) this\._writeHistory\(\);/u);
  // Read before the printed query is seeded, applied over it, and Back inside the document followed.
  assert.match(view, /this\._historyQuery = this\._readHistoryQuery\(\);\n\s+this\._seedPageSize\(\);\n\s+this\._seedPrintedQuery\(\);\n\s+this\._applyHistoryQuery\(\);\n\s+globalThis\.addEventListener\?\.\("popstate", \(\) => this\._followHistory\(\), \{signal: this\._controller\.signal\}\);/u);
  assert.match(view, /\.\.\.copy\(this\._keptState \?\? \{\}\), \.\.\.copy\(this\._historyQuery \?\? \{\}\)\};/u);
  // A printed answer that does not answer the entry's query is not drawn.
  assert.match(body(view, '    _printedAnswerFits(data) {'), /if \(HISTORY_KEYS\.some\(differs\)\) return false;/u);
  // The view is not the entry's: the person's kept view (C464) opens by view.open, then the
  // entry's own keys are asked again inside it.
  assert.doesNotMatch(body(view, '    _openLastView() {'), /_historyQuery/u);
  assert.match(view, /else if \(this\.isConnected\) this\._askHistoryAgain\(\);/u);
  assert.match(body(view, '    _askHistoryAgain() {'), /this\._historyQuery = null;[\s\S]*this\._byItself\(\(\) => this\.refresh\("history"\)\);/u);
});

test('1b: reading and writing the entry, driven', () => {
  // The methods taken out of the class and run over a fake history.
  const source = ['get historyKey() {', '_readHistoryQuery() {', '_applyHistoryQuery() {', '_openHistoryFilter() {', '_forHost(payload) {', '_kept(key) {', '_writeHistory() {', '_followHistory() {']
    .map((head) => body(view, `    ${head}`)).join('\n');
  const copy = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)));
  const canonical = (value) => JSON.stringify(value, (key, item) => (item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map((name) => [name, item[name]])) : item));
  const HISTORY_KEYS = ['page', 'per_page', 'search', 'sort', 'filters', 'filters_chosen', 'saved_filter'];
  const Fake = new Function('copy', 'canonical', 'HISTORY_KEYS', 'hostFilters', 'filterId', `return class {\n${source}\n}`)(copy, canonical, HISTORY_KEYS, (filters) => filters,
    (query) => (query?.saved_filter == null ? null : String(query.saved_filter)));
  const writes = [];
  const history = {state: {sfRegion: true, scroll: 10},
    replaceState(state) { writes.push(state); this.state = state; }};
  const saved = {history: globalThis.history, document: globalThis.document};
  globalThis.history = history;
  globalThis.document = {querySelectorAll: () => []};
  try {
    const list = new Fake();
    list.isConnected = true;
    list.getAttribute = (name) => ({'preferences-key': 'demo_solutions'})[name] ?? null;
    list.query = {page: 2, per_page: 20, search: 'Биллинг', sort: [{key: 'kind', direction: 'asc'}], filters: {}, extra: 'not kept'};
    list._writeHistory();
    assert.deepEqual(history.state, {sfRegion: true, scroll: 10, sfView: {demo_solutions: {page: 2, per_page: 20, search: 'Биллинг', sort: [{key: 'kind', direction: 'asc'}], filters: {}}}});
    list._writeHistory();
    assert.equal(writes.length, 1, 'the same query is not written twice');
    // A new list on the same entry reads it back; garbage is left out.
    history.state.sfView.demo_solutions.page = 0;
    const again = new Fake();
    again.getAttribute = list.getAttribute;
    assert.deepEqual(again._readHistoryQuery(), {per_page: 20, search: 'Биллинг', sort: [{key: 'kind', direction: 'asc'}], filters: {}});
    history.state = null;
    assert.equal(again._readHistoryQuery(), null, 'a new entry holds nothing');
    // The open saved filter goes beside the query as it was opened, and comes back with it.
    const opened = {id: 'f1', fields: ['kind'], filters: {kind: {values: ['a']}}, revision: 4};
    list.query = {page: 1, saved_filter: 'f1', filters: {}};
    list._openedFilter = opened;
    list._writeHistory();
    assert.deepEqual(history.state.sfView.demo_solutions.opened_filter, opened);
    const back = new Fake();
    back.getAttribute = list.getAttribute;
    back._historyQuery = back._readHistoryQuery();
    assert.equal(back._historyQuery.opened_filter, undefined, 'it is no part of the query');
    back._applyHistoryQuery();
    assert.deepEqual(back._openedFilter, {...opened, returned: true});
    list._openedFilter = {...opened, id: 'f2'};
    list._writeHistory();
    assert.equal(history.state.sfView.demo_solutions.opened_filter, undefined, 'another filter is not kept');
    history.state = null;
    // Popstate inside the document: another state is asked, the same or none is not.
    const asked = [];
    again.isConnected = true;
    again.query = {page: 1, search: ''};
    again._syncSearchBoxes = () => {};
    again.refresh = (reason) => asked.push([reason, again.query.page, again.query.search]);
    again._followHistory();
    history.state = {sfView: {demo_solutions: {page: 3, search: 'x'}}};
    again._followHistory();
    again._followHistory();
    assert.deepEqual(asked, [['history', 3, 'x']]);
  } finally {
    globalThis.history = saved.history;
    globalThis.document = saved.document;
  }
});

test('2: C462: one question, no block name, two answers, Esc stays', () => {
  const template = read('src/smart/view-properties/js/templates/default.js');
  const card = read('src/smart/view-properties/index.js');
  const switchAsk = template.slice(template.indexOf('function renderSwitchAsk('), template.indexOf('function renderGroupEditBar('));
  const leaveAsk = template.slice(template.indexOf('function renderLeaveAsk('), template.indexOf('function renderActions('));
  for (const [part, prefix] of [[switchAsk, 'switch'], [leaveAsk, 'leave']]) {
    assert.deepEqual([...part.matchAll(/data-action="([^"]+)"/gu)].map(([, action]) => action), [`${prefix}-save`, `${prefix}-cancel`], `${prefix}: two answers`);
    assert.match(part, /text=\$\{context\.saveText\}/u);
    assert.match(part, /text=\$\{context\.cancelText\}/u);
    assert.match(part, /if \(event\.key !== 'Escape'\) return;/u);
    assert.doesNotMatch(part, /sf-confirm|switchDiscardText|closeUnsaved|leaveUnsaved/u);
  }
  assert.match(switchAsk, /data-action="switch-cancel"\n\s+@click=\$\{\(\) => context\.component\.answerSwitch\('discard'\)\}/u);
  assert.match(switchAsk, /answerSwitch\('cancel'\);/u, 'Esc stays');
  assert.match(leaveAsk, /const question = context\.word\('switchUnsavedPlainText'\);/u);
  assert.match(leaveAsk, /answerLeave\('save'\)[\s\S]*answerLeave\('discard'\)[\s\S]*/u);
  assert.match(leaveAsk, /context\.component\.answerLeave\('stay'\);/u);
  assert.match(body(card, '    get switchQuestion() {'), /return pageText\(PROPERTY_VIEW_TEXT, "switchUnsavedPlainText", this\);/u);
  const answer = body(card, '    async answerLeave(answer) {');
  assert.match(answer, /const said = answer === true \? "discard" : answer === false \? "stay" : String\(answer \?\? "stay"\);/u);
  assert.match(answer, /if \(Object\.keys\(this\._savedValues\(\)\)\.length \|\| this\.heldErrors\.size \|\| this\._filesComing\.length \|\| this\._heldSince\(\) \|\| this\.confirmation \|\| this\.conflict\) \{/u);
  for (const lang of ['ru', 'en']) {
    const words = json(`src/smart/view-properties/lang/${lang}.json`).runtime;
    assert.ok(words['switch-unsaved-plain-text'], `${lang}: the one question`);
    for (const gone of ['switch-unsaved-text', 'switch-discard-text', 'close-unsaved-text', 'close-unsaved-accept-text', 'leave-unsaved-text']) {
      assert.equal(words[gone], undefined, `${lang}: ${gone} is gone`);
    }
  }
  assert.equal(json('src/smart/view-properties/lang/ru.json').runtime['switch-unsaved-plain-text'], 'Сохранить изменения?');
});

test('3: the multi-choice filter hands its selection to the option rows', () => {
  const table = read('src/smart/view-table/index.js');
  assert.match(table, /renderFilterOption: \(item, option, selected\) => this\.renderFilterOption\(item, option, selected\),/u);
  assert.doesNotMatch(table, /renderFilterOption: \(item, option\) =>/u);
});

test('4: versions journalled for view 1.26.1', () => {
  for (const [folder, from, to, kind] of [['view', '1.50.0', '1.51.0', 'minor'], ['view-table', '1.45.0', '1.45.1', 'patch'], ['view-properties', '1.37.0', '1.38.0', 'minor']]) {
    // The record card's tabs (2026-12-14) moved sf-view and sf-view-properties on
    // (1.51.1, 1.39.0): the 1.26.1 entries stay journalled.
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    const entry = component['x-history'].find((one) => one.version === to);
    assert.deepEqual([entry?.version, entry?.kind], [to, kind], folder);
    assert.match(entry.evidence, /2026-12-10-view-1261/u);
    const migration = component['x-registry'].compatibility.migrations.find((one) => one.to === to);
    assert.deepEqual([migration?.from, migration?.to], [from, to]);
    assert.ok(manifest.compatibility.migrations.some((one) => one.to === to), folder);
  }
  const docs = read('src/smart/view/docs.md');
  assert.match(docs, /## Back and Forward: the list as it was left \(from 1\.51\.0\)/u);
  assert.match(docs, /\| `history\.state\.sfView\[<key>\]` \| `query\.change` query \|/u);
});
