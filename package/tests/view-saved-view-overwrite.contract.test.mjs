import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {headImports} from './fixtures/head-imports.mjs';

// A view the host did not open could be changed and saved, with the columns
// of the view before (2026-12-23). By real presses:
// tests/browser/view-saved-view-overwrite.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const {ListHead, openedLook} = await import(`data:text/javascript;base64,${Buffer.from(read('src/smart/view/js/head.js').replace(/^import .*$/gmu, headImports)).toString('base64')}`);
const view = read('src/smart/view/index.js');
const method = (name) => { const at = view.indexOf(`    ${name}`); assert.ok(at > 0, name); return view.slice(at, view.indexOf('\n    }\n', at) + 6); };
const viewId = (query) => String(query?.view?.id ?? '');
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const notes = new Function('viewId', 'copy', 'canonical', 'openedLook', `return ({${['_noteViewAsked(intent, payload) {', '_noteViewGiven(intent, payload, data) {', '_takeSavedViews(list) {', '_noteViewWritten(payload, answer) {', '_noteViewStored(payload, answer) {', '_placeWritten({sort, per_page: size} = {}) {', '_toldOf(opened, listed, known, answer, print) {'].map(method).join(',')}, query: {}, _writeHistory() {}, _showInTable() {}, _askListsAgain() {}})`)(viewId, copy, (value) => JSON.stringify(value), openedLook);

const VIEWS = [{key: 'all', label: 'All', level: 'shared', settings: {filter_fields: ['status']}},
  {key: 'pay', label: 'Pay', level: 'shared', settings: {filter_fields: ['status', 'salary']}, layout: {columns: [{key: 'salary'}]}}];
const given = (list, id, named) => { const self = {...notes, savedViews: VIEWS, _unnamedView: null, _awaitedView: null, _awaitedOpening: false};
  for (const views of list) notes._noteViewGiven.call(self, 'query.change', {query: id ? {view: {id}} : {}}, {saved_views: views, echo: named ? {view: {id: named}} : {}}); return self._givenView; };
const query = (id) => ['query.change', {query: id ? {view: {id}} : {}}];
const open = (key) => ['view.open', {key}];
const walk = (...steps) => {
  const self = {...notes, savedViews: VIEWS, _givenView: undefined, _awaitedView: null, _awaitedOpening: false};
  for (const [step, applied] of steps) { notes._noteViewAsked.call(self, ...step); if (applied) notes._noteViewGiven.call(self, ...step); }
  return self._awaitedView;
};

test('which view is on screen', () => {
  assert.equal(walk([query(), true]), null);
  assert.equal(walk([query(), true], [query('all'), false]), null, 'the first view named is the one shown');
  assert.equal(walk([query(), true], [open('pay'), false]), 'pay', 'refused or on its way');
  assert.equal(walk([query(), true], [open('pay'), false], [query('pay'), true]), 'pay', 'a later query does not open it');
  assert.equal(walk([query(), true], [open('pay'), true]), 'pay', 'its rows are still on the way');
  assert.equal(walk([query(), true], [open('pay'), true], [query('pay'), true]), null);
  assert.equal(walk([query('all'), true], [query('pay'), false]), 'pay', 'by the query alone, not answered');
  assert.equal(walk([query('all'), true], [query('pay'), true]), null);
  assert.equal(walk([query('pay'), false]), null, 'the first answer names the view itself');
});

const headOf = (over = {}, extra = {}) => {
  const saved = [];
  const head = new ListHead({query: {view: {id: 'pay'}, filters_chosen: ['city'], ...over}, savedViews: VIEWS, savedFilters: [], _awaitedView: null, _unopenedFilter: null,
    hostOffers: () => true, saveView: (one) => saved.push(one), renders: () => true, ...extra}, {text: (key) => key, raise: () => {}});
  head.description = {fields: ['status', 'city'].map((key) => ({key, label: key, propertyType: 'choice'})), permissions: {share_views: true}};
  head.render = () => {};
  Object.defineProperty(head, 'kind', {value: 'table'});
  Object.defineProperty(head, 'kinds', {value: ['table']});
  return {head, saved};
};

test('a view that is not on screen is not written', () => {
  const {head, saved} = headOf({}, {_awaitedView: 'pay'});
  assert.equal(head.viewChanged, true);
  assert.equal(head.viewSavable, false);
  head._saveOpenView(); head._saveViewForAll();
  assert.deepEqual(saved, []);
});

test('the view the host gave', () => {
  assert.equal(given([VIEWS]), 'all', 'the first one, named by no query');
  assert.equal(given([VIEWS, VIEWS.slice(1)]), 'all', 'gone since: the next one was not given');
  assert.equal(given([VIEWS], 'pay'), 'pay');
  assert.equal(given([VIEWS], '', 'pay'), 'pay', 'named by the echo');
  const self = {...notes, savedViews: VIEWS, _givenView: 'all', _unnamedView: 'all', _awaitedView: null, _awaitedOpening: false};
  for (const step of [open('pay'), query()]) { notes._noteViewAsked.call(self, ...step); notes._noteViewGiven.call(self, ...step); }
  assert.deepEqual([self._givenView, self._awaitedView], ['pay', null], 'openView() of a page');
});

test('the first view is not written in place of one that is gone', () => {
  for (const [id, givenView, writes] of [['team', 'team', 0], ['team', 'all', 0], [undefined, 'team', 0], [undefined, 'all', 1], ['pay', 'pay', 1]]) {
    const {head, saved} = headOf({view: id ? {id} : undefined}, {_givenView: givenView});
    head._saveOpenView(); head._saveViewForAll();
    assert.equal(saved.length > 0, writes > 0, `${id} ${givenView}`);
  }
});

const TEAM = {key: 'pay', label: 'Pay', level: 'shared', revision: 1, settings: {filter_fields: ['status']}, layout: {columns: [{key: 'title'}]}};
const OTHER = {...TEAM, revision: 7, settings: {filter_fields: ['status', 'city']}};
const opened = () => { const self = {...notes, savedViews: [TEAM], _awaitedView: null, _awaitedOpening: false}; self._noteViewGiven('query.change', {query: {view: {id: 'pay'}}}, {saved_views: [OTHER]}); self._takeSavedViews([OTHER]); return self; };

test('the view as it was opened, not what another tab wrote since', () => {
  const self = opened();
  assert.deepEqual([self._openedLook.revision, self._openedLook.fields], [1, ['status']]);
  self._takeSavedViews([{...TEAM, label: 'Renamed', revision: 9}]);
  assert.equal(self._openedLook.revision, 9, 'the same contents');
  const list = opened();
  list._noteViewWritten({key: 'pay'}, {answer: 'conflict', current_revision: 7});
  assert.deepEqual([list._openedLook.revision, list._openedLook.told], [7, true]);
  const bare = opened();
  bare._noteViewWritten({key: 'pay'}, {answer: 'conflict'});
  assert.deepEqual([bare._openedLook.revision, bare._openedLook.told], [7, openedLook(OTHER).print], 'the one the list has, by its contents');
  bare._noteViewWritten({key: 'pay'}, {answer: 'applied', data: {saved_views: [{...OTHER, revision: 8}]}});
  assert.deepEqual([bare._openedLook.revision, bare._openedLook.fields], [8, ['status', 'city']]);
});

test('it is no change here, and is written over at the revision it was opened at', () => {
  const now = (chosen, over, item = OTHER) => headOf({filters_chosen: chosen}, {savedViews: [item], _givenView: 'pay', _openedLook: {...openedLook(TEAM), ...over}});
  assert.equal(now(['status']).head.viewChanged, false, 'only another tab changed it');
  const own = now(['city']);
  own.head._saveOpenView();
  assert.deepEqual(own.saved.map((one) => one.revision), [1]);
  const said = [];
  const bare = now(['city'], {revision: null}, {...OTHER, revision: undefined});
  bare.head.view._sayMoved = (intent) => said.push(intent);
  bare.head._saveOpenView();
  assert.deepEqual([bare.saved.length, said], [0, ['view.save_shared']], 'no revision: the conflict is said first');
});

test('one\'s own save, the list not read after it: the next goes over the last revision known, or the one the answer named', () => {
  for (const [answer, revision] of [[{answer: 'applied'}, 1], [{answer: 'applied', revision: 2}, 2], [{answer: 'applied', data: {revision: 2}}, 2]]) {
    const self = {...notes, savedViews: [TEAM], _openedLook: openedLook(TEAM)};
    self._noteViewWritten({key: 'pay', label: 'Pay', settings: {filter_fields: ['status', 'city']}}, answer);
    const {head, saved} = headOf({filters_chosen: ['city']}, {savedViews: self.savedViews, _givenView: 'pay', _openedLook: self._openedLook});
    head._saveOpenView(); head._saveViewForAll();
    assert.deepEqual(saved.map((one) => one.revision), [revision, revision]);
  }
});

test('after a conflict the settings changed here wait for «Сохранить» again', async () => {
  const {head} = headOf({}, {_givenView: 'pay', saveView: () => Promise.resolve({answer: 'conflict'})});
  head._settings = {table: {density: 'compact'}};
  head._commitSettings = () => {}; head._saveSettings = () => {};
  head._saveOpenView();
  await new Promise((done) => setTimeout(done));
  assert.deepEqual(head._settings, {table: {density: 'compact'}});
});

test('an open one is, with its own fields the list does not describe', () => {
  const {head, saved} = headOf();
  head._saveOpenView();
  assert.deepEqual(saved.map((one) => [one.key, one.level, one.settings.filter_fields]), [['pay', 'shared', ['city', 'salary']]]);
});

test('a saved filter that did not open is no change of the view', () => {
  const {head} = headOf({saved_filter: 'f', filters_chosen: ['salary']}, {_unopenedFilter: 'f'});
  assert.equal(head.viewChanged, false);
  assert.deepEqual(head._viewFields(VIEWS[1]), {filter_fields: ['status', 'salary']});
});

test('saveView never takes the columns on screen for a view that is not there', () => {
  assert.match(method('saveView({key'), /if \(layout === undefined && String\(key\) === this\._awaitedView\)/u);
});

test('the version: sf-view 1.53.7 (patch), journalled', () => {
  const component = JSON.parse(read('src/smart/view/component.json'));
  const manifest = JSON.parse(read('src/smart/view/smart.manifest.json'));
  assert.equal(component.version, manifest.version);
  assert.equal(component['x-history'].find((one) => one.version === '1.53.7')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.53.6' && one.to === '1.53.7'));
  }
});
