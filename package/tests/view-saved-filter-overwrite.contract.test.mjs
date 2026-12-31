import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {headImports} from './fixtures/head-imports.mjs';

// A saved filter the host refused could be written over with an empty set by
// «Сохранить» (2026-12-23). It is written over only when the host gave its
// contents and the person changed them. By real presses:
// tests/browser/view-saved-filter-overwrite.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const headSource = read('src/smart/view/js/head.js');
const {ListHead, conditionActive, openedSet, sameFilters, sameSet, setPrint} = await import(`data:text/javascript;base64,${Buffer.from(headSource.replace(/^import .*$/gmu, headImports)).toString('base64')}`);
const view = read('src/smart/view/index.js');

const PAY = {salary: {operator: 'gt', value: '100'}};
const NEW = {status: {operator: 'in', values: ['new']}};
const LIVE = {status: {operator: 'in', values: ['live']}};
const SAVED = [{id: 'f-pay', name: 'Pay', kind: 'own', fields: ['salary'], filters: PAY},
  {id: 7, name: 'New', kind: 'own', revision: 'r1', fields: ['status', 'salary'], filters: {...NEW, ...PAY}},
  {id: 'f-bare', name: 'No fields named', kind: 'own', filters: NEW}];
const headOf = (query, loaded, refused = false) => {
  const sent = [];
  const head = new ListHead({query, savedViews: [], savedFilters: SAVED, _openedFilter: loaded === null ? null : openedSet(SAVED.find((one) => String(one.id) === loaded)), _queryRefused: refused, renders: () => true},
    {text: (key) => key, raise: (intent, payload) => { sent.push([intent, payload]); }});
  head.description = {fields: [{key: 'status', label: 'Status', propertyType: 'choice'}]};
  head.render = () => {};
  return {head, sent};
};

test('only the open filter, given by the host and changed, may be written', () => {
  const changed = {saved_filter: '7', filters_chosen: ['status', 'salary'], filters: {...LIVE, ...PAY}};
  const {head, sent} = headOf(changed, '7');
  assert.equal(head.savable(SAVED[1]), true);
  head._writeFilter(7);
  assert.deepEqual(sent, [['filter.update', {id: 7, fields: ['status', 'salary'], filters: {...PAY, ...LIVE}, revision: 'r1'}]], 'the condition out of sight is kept');
  assert.equal(head.savable(SAVED[0]), false, 'not the open one');
  assert.equal(headOf(changed, null).head.savable(SAVED[1]), false, 'not given yet');
  assert.equal(headOf(changed, '7', true).head.savable(SAVED[1]), false, 'the list is refused now');
  assert.equal(headOf({...changed, filters: LIVE}, '7').head.savable(SAVED[1]), false, 'a condition out of sight went');
  assert.equal(headOf({...changed, filters: {...NEW, ...PAY}}, '7').head.savable(SAVED[1]), false, 'nothing changed');
  assert.equal(headOf({saved_filter: 'f-bare', filters_chosen: ['status'], filters: NEW}, 'f-bare').head.changed, false, 'fields absent read as the keys of filters');
});

test('a filter just opened is not changed because of a field the list does not describe', () => {
  assert.equal(headOf({saved_filter: 'f-pay', filters_chosen: ['salary'], filters: PAY}, null).head.changed, false);
});

test('every way to the write goes through one guard', () => {
  assert.equal(headSource.match(/raise\("filter\.update"/gu).length, 1);
  assert.match(headSource, /_writeFilter\(id\) \{\n\s+const item = this\.savedFilter\(id\);\n\s+if \(!this\.savable\(item\)\) return undefined;/u);
  assert.doesNotMatch(view, /_raise\("filter\.update"/u);
  assert.match(view, /if \(sequence === this\.sequence\) this\._noteFilterAnswer\(payload\.query, answer\);/u, 'a late broken call is not read');
});

test('a late answer to «Сохранить как новый» does not choose the new set over what is open by then', async () => {
  for (const [change, chosen] of [[{}, 1], [{saved_filter: 'f-pay'}, 0], [{filters: LIVE}, 0], [{filters: {}}, 0]]) {
    const {head} = headOf({saved_filter: null, filters_chosen: ['status'], filters: NEW}, null);
    let answer;
    head.raise = () => new Promise((done) => { answer = done; });
    const asked = [];
    head._query = (patch) => asked.push(patch);
    head._closeOpen = () => {};
    head.open = {kind: 'save', body: {querySelector: () => null}};
    head._value = () => 'New';
    head._onPanelClick({target: {closest: (what) => (what === '[data-act]' ? {getAttribute: () => 'filter-save'} : null)}}, head.open.body);
    Object.assign(head.view.query, change);
    answer({answer: 'applied'});
    await new Promise((done) => setTimeout(done));
    assert.equal(asked.length, chosen, JSON.stringify(change));
  }
});

const method = (name) => { const at = view.indexOf(`\n    ${name}`) + 1; assert.ok(at > 0, name); return view.slice(at, view.indexOf('\n    }\n', at) + 6); };
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const notes = new Function('filterId', 'copy', 'conditionActive', 'openedSet', 'sameFilters', 'sameSet', 'setPrint', `return ({${['_noteFilterAnswer(asked, answer) {', '_takeSavedFilters(list) {', '_noteFilterWritten(payload, answer) {', '_openHistoryFilter() {', '_takeSavedFilterRevision(id, answer) {', '_toldOf(opened, listed, known, answer, print) {'].map(method).join(',')}, _writeHistory() {}})`)(
  (query) => (query?.saved_filter == null ? null : String(query.saved_filter)), copy, conditionActive, openedSet, sameFilters, sameSet, setPrint);
const selfOf = (over = {}) => Object.assign(Object.create(notes), {savedFilters: copy(SAVED), _openedFilter: null, _unopenedFilter: null, query: {}}, over);
const walk = (...steps) => { const self = selfOf(); for (const step of steps) self._noteFilterAnswer(...step); return self._openedFilter?.id ?? null; };

test('which answer gives a filter', () => {
  const ask = {saved_filter: 'f-pay', filters: PAY};
  const applied = {answer: 'applied', data: {}};
  assert.equal(walk([ask, applied]), 'f-pay');
  for (const answer of [{answer: 'refused'}, {answer: 'unavailable'}]) {
    assert.equal(walk([ask, answer]), null);
    // The conditions changed and then answered: still not its contents.
    assert.equal(walk([ask, answer], [{saved_filter: 'f-pay', filters: NEW}, applied]), null);
    assert.equal(walk([ask, answer], [ask, applied]), 'f-pay', 'opened at last');
    assert.equal(walk([ask, applied], [{saved_filter: 'f-pay', filters: NEW}, answer]), 'f-pay', 'given before');
  }
  assert.equal(walk([ask, {answer: 'applied', data: {echo: {filters: {}, filters_rejected: ['salary']}}}]), null, 'the host left its condition out');
  assert.equal(walk([ask, {answer: 'applied', data: {echo: {filters: {}}}}]), null, 'and without saying so');
  assert.equal(walk([ask, applied], [{saved_filter: null}, applied]), null);
  assert.equal(walk([{}, {answer: 'applied', data: {echo: {saved_filter: 7, filters: {...PAY, ...NEW}}}}]), '7', 'the host opens the list with it');
  assert.equal(walk([{}, {answer: 'applied', data: {echo: {saved_filter: 7}}}]), null, 'and names no conditions');
});

const listed = (item) => ({answer: 'applied', data: {saved_filters: [item]}});
const SEVEN = SAVED[1];

test('the copy is the filter as it was opened, not what another tab wrote since', () => {
  const ask = {saved_filter: '7', filters: SEVEN.filters};
  const other = {...SEVEN, revision: 'r7', filters: LIVE};
  const self = selfOf();
  self._noteFilterAnswer(ask, listed(SEVEN));
  self._noteFilterAnswer({...ask, search: 'a'}, listed(other));
  self._takeSavedFilters([other]);
  assert.deepEqual([self._openedFilter.revision, self._openedFilter.filters], ['r1', SEVEN.filters]);
  const stale = selfOf();
  stale._noteFilterAnswer(ask, listed(other));
  assert.equal(stale._openedFilter.revision, 'r1', 'picked from a list already old');
  // The same contents under a new revision: renamed, shared.
  self._takeSavedFilters([{...SEVEN, name: 'Fresh', revision: 'r3'}]);
  assert.equal(self._openedFilter.revision, 'r3');
});

test('an empty filter is one like any other; one listed empty and answered whole is opened again', () => {
  const blank = {...SEVEN, fields: [], filters: {}};
  const own = selfOf({savedFilters: [blank]});
  own._noteFilterAnswer({saved_filter: '7', filters: {}}, listed(blank));
  assert.equal(own._openedFilter.id, '7');
  const {head, sent} = headOf({saved_filter: '7', filters_chosen: ['status'], filters: LIVE}, null);
  head.view.savedFilters = [blank];
  head.view._openedFilter = own._openedFilter;
  head._writeFilter(7);
  assert.deepEqual(sent[0][1], {id: 7, fields: ['status'], filters: LIVE, revision: 'r1'}, 'a condition added to it is saved');
  const self = selfOf({savedFilters: [blank]});
  self._noteFilterAnswer({saved_filter: '7', filters: {}}, listed(SEVEN));
  assert.deepEqual([self._openedFilter, self._unopenedFilter, self._reopenFilter], [null, '7', '7']);
  assert.match(view, /if \(filterId\(this\.query\) === id\) this\._byItself\(\(\) => this\._head\?\._useSaved\?\.\(id, \{quiet: true\}\)\);/u);
});

test('opened by the host with a condition already changed, it is the filter still', () => {
  const changed = {...LIVE, ...PAY};
  const live = {saved_filter: '7', filters: changed};
  const answer = (over = {}) => ({answer: 'applied', data: {saved_filters: [SEVEN], echo: {saved_filter: '7', filters_chosen: ['status', 'salary'], filters: changed, ...over}}});
  const opens = (asked, given, over) => { const self = Object.assign(selfOf({savedFilters: []}), over); self._noteFilterAnswer(asked, given); return self._openedFilter; };
  assert.deepEqual(opens({}, answer())?.filters, SEVEN.filters, 'the host names its own, with what the person had changed');
  assert.deepEqual(opens(live, answer())?.filters, SEVEN.filters, 'the page asks for it so');
  assert.equal(opens({}, answer({filters: LIVE})), null, 'a condition left out is not a changed one');
  assert.equal(opens({}, answer({filters_rejected: ['status']})), null, 'a condition the host rejected');
  assert.equal(opens(live, answer(), {_unopenedFilter: '7'}), null, 'after a refusal the conditions may be of the person alone');
});

test('a write and a conflict move the copy on', () => {
  const self = selfOf({_openedFilter: openedSet(SEVEN)});
  self._takeSavedFilterRevision(7, {answer: 'conflict', current_revision: 'r5'});
  assert.deepEqual([self._openedFilter.revision, self._openedFilter.told], ['r5', true]);
  self._noteFilterWritten({id: 7, fields: ['status'], filters: LIVE}, {answer: 'applied', data: {}});
  assert.deepEqual([self._openedFilter.fields, self._openedFilter.filters, self.savedFilters[1].filters], [['status'], LIVE, LIVE]);
  self._noteFilterWritten({id: 7, fields: ['status'], filters: LIVE}, listed({...SEVEN, fields: ['status'], filters: LIVE, revision: 'r6'}));
  assert.equal(self._openedFilter.revision, 'r6');
});

test('a reload keeps the copy over a failed answer, not over a refusal', () => {
  const changed = {saved_filter: '7', filters: PAY};
  for (const [answer, id] of [['unavailable', '7'], ['refused', null]]) {
    const self = selfOf({query: changed, _historyFilter: openedSet(SEVEN)});
    self._openHistoryFilter();
    self._noteFilterAnswer(changed, {answer});
    self._noteFilterAnswer(changed, listed(SEVEN));
    assert.equal(self._openedFilter?.id ?? null, id, answer);
  }
});

test('only the conditions of the filter are written, and all that are still in the query', () => {
  const site = {operator: 'eq', value: '5'};
  const {head, sent} = headOf({saved_filter: '7', filters_chosen: ['status', 'salary', 'site_id'], filters: {...LIVE, ...PAY, site_id: site}}, '7');
  head._writeFilter(7);
  assert.deepEqual([sent[0][1].fields, sent[0][1].filters], [['status', 'salary'], {...LIVE, ...PAY}], 'not the condition of the page');
  assert.equal(headOf({saved_filter: '7', filters_chosen: ['status', 'salary'], filters: {...NEW, ...PAY, site_id: site}}, '7').head.changed, false, 'which is no change either');
  const over = headOf({saved_filter: 'f-bare', filters_chosen: ['owner'], filters: NEW}, 'f-bare');
  over.head.description.fields.push({key: 'owner', label: 'Owner'});
  over.head._writeFilter('f-bare');
  assert.deepEqual([over.sent[0][1].fields, over.sent[0][1].filters], [['owner', 'status'], NEW], 'a view hides the chip, the condition stays');
});

test('changed elsewhere: written at the revision it was opened at, or the conflict is said first', () => {
  const query = {saved_filter: '7', filters_chosen: ['status', 'salary'], filters: {...LIVE, ...PAY}};
  const said = [];
  const at = (revision, opened = {}) => {
    const one = headOf(query, '7');
    one.head.view.savedFilters = [{...SEVEN, filters: {...PAY, owner: PAY.salary}, revision}];
    one.head.view._sayMoved = (intent) => { said.push(intent); };
    Object.assign(one.head.view._openedFilter, opened);
    one.head._writeFilter(7);
    return one.sent[0] ? [one.sent[0][1].revision, Object.keys(one.sent[0][1].filters).sort()] : null;
  };
  assert.deepEqual(at('r7'), ['r1', ['salary', 'status']], 'the host answers a conflict');
  assert.equal(at('r1'), null, 'no revision tells them apart');
  assert.deepEqual(said, ['filter.update']);
  assert.equal(at('r7', {revision: null}), null);
  assert.deepEqual(at('r7', {revision: 'r7', told: true}), ['r7', ['owner', 'salary', 'status']], 'after the conflict was said; what is out of sight in it stays');
});

test('a condition reads the same however the host wrote it back', () => {
  assert.equal(sameFilters({a: {operator: 'gt', value: '100'}, b: {values: ['x', 'y']}}, {b: {values: ['y', 'x']}, a: {value: 100, operator: 'gt'}}), true);
  assert.equal(sameFilters({a: {value: ['1', '2']}}, {a: {value: ['2', '1']}}), false, 'a range keeps its order');
});

test('the version: sf-view 1.53.6 (patch), journalled', () => {
  const component = JSON.parse(read('src/smart/view/component.json'));
  const manifest = JSON.parse(read('src/smart/view/smart.manifest.json'));
  assert.equal(component.version, manifest.version);
  assert.equal(component['x-history'].find((one) => one.version === '1.53.6')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.53.5' && one.to === '1.53.6'));
  }
});
