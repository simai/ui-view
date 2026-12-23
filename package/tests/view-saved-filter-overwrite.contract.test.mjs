import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// A saved filter the host refused could be written over with an empty set by
// «Сохранить» (2026-12-23). It is written over only when the host gave its
// contents and the person changed them. By real presses:
// tests/browser/view-saved-filter-overwrite.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const headSource = read('src/smart/view/js/head.js');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(headSource.replace(/^import .*$/mu, 'const menuOpen = null;')).toString('base64')}`);
const view = read('src/smart/view/index.js');

const PAY = {salary: {operator: 'gt', value: '100'}};
const NEW = {status: {operator: 'in', values: ['new']}};
const LIVE = {status: {operator: 'in', values: ['live']}};
const SAVED = [{id: 'f-pay', name: 'Pay', kind: 'own', fields: ['salary'], filters: PAY},
  {id: 7, name: 'New', kind: 'own', revision: 'r1', fields: ['status', 'salary'], filters: {...NEW, ...PAY}},
  {id: 'f-bare', name: 'No fields named', kind: 'own', filters: NEW}];
const headOf = (query, loaded, refused = false) => {
  const sent = [];
  const head = new ListHead({query, savedViews: [], savedFilters: SAVED, _loadedFilter: loaded, _queryRefused: refused, renders: () => true},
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

const at = view.indexOf('    _noteFilterAnswer(asked, answer) {');
const body = view.slice(at, view.indexOf('\n    }\n', at) + 6);
const note = new Function('filterId', 'canonical', `return ({${body}})`)(
  (query) => (query?.saved_filter == null ? null : String(query.saved_filter)), (value) => JSON.stringify(value))._noteFilterAnswer;
const walk = (...steps) => { const self = {savedFilters: SAVED, _loadedFilter: null, _unopenedFilter: null}; for (const step of steps) note.call(self, ...step); return self._loadedFilter; };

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
  assert.equal(walk([ask, {answer: 'applied', data: {echo: {filters_rejected: ['salary']}}}]), null, 'the host left its condition out');
  assert.equal(walk([ask, applied], [{saved_filter: null}, applied]), null);
  assert.equal(walk([{}, {answer: 'applied', data: {echo: {saved_filter: 7}}}]), '7', 'the host opens the list with it');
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
