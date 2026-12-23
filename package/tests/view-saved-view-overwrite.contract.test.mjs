import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// A view the host did not open could be changed and saved, with the columns
// of the view before (2026-12-23). By real presses:
// tests/browser/view-saved-view-overwrite.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(read('src/smart/view/js/head.js').replace(/^import .*$/mu, 'const menuOpen = null;')).toString('base64')}`);
const view = read('src/smart/view/index.js');
const method = (name) => { const at = view.indexOf(`    ${name}`); assert.ok(at > 0, name); return view.slice(at, view.indexOf('\n    }\n', at) + 6); };
const viewId = (query) => String(query?.view?.id ?? '');
const notes = new Function('viewId', `return ({${method('_noteViewAsked(intent, payload) {')},${method('_noteViewGiven(intent, payload, data) {')}})`)(viewId);

const VIEWS = [{key: 'all', label: 'All', level: 'shared', settings: {filter_fields: ['status']}},
  {key: 'pay', label: 'Pay', level: 'shared', settings: {filter_fields: ['status', 'salary']}, layout: {columns: [{key: 'salary'}]}}];
const given = (list, id, named) => { const self = {savedViews: VIEWS, _unnamedView: null, _awaitedView: null, _awaitedOpening: false};
  for (const views of list) notes._noteViewGiven.call(self, 'query.change', {query: id ? {view: {id}} : {}}, {saved_views: views, echo: named ? {view: {id: named}} : {}}); return self._givenView; };
const query = (id) => ['query.change', {query: id ? {view: {id}} : {}}];
const open = (key) => ['view.open', {key}];
const walk = (...steps) => {
  const self = {savedViews: VIEWS, _givenView: undefined, _awaitedView: null, _awaitedOpening: false};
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
  const self = {savedViews: VIEWS, _givenView: 'all', _unnamedView: 'all', _awaitedView: null, _awaitedOpening: false};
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
