import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {connect, DataView, json, tick} from './fixtures/view-harness.mjs';

// What a list keeps in its history entry beside the query is what it compares
// with after a reload. The entry was written with a query alone, so after
// «Сохранить» of a view it still held the view as it was opened: a reload showed
// «Сохранить» and «Сбросить изменения» over a saved view, and that save went over
// the old revision and met a conflict. By real presses:
// tests/browser/view-order-is-the-views.browser.mjs.
const headSource = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, 'const menuOpen = null;');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(headSource).toString('base64')}`);
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const settle = async () => { for (let turn = 0; turn < 12; turn += 1) await tick(); };
const world = DataView.prototype.setHostPort.constructor('return globalThis')();
world.SF = {Preferences: {read: () => null, write: () => {}, subscribe: () => () => {}}};
const NEW = {status: {operator: 'in', values: ['new']}};
const OLD = {status: {operator: 'in', values: ['old']}};

/** A host that keeps one view and one filter, and pages opened over it in one history entry. */
function site({level = 'shared', list = true, mute = false} = {}) {
  const views = [{key: 'A', label: 'A', level, revision: 1, query: {sort: [{key: 'name', direction: 'asc'}]}, settings: {layout: 'table', filter_fields: []}}];
  const filters = [{id: 'f', name: 'F', kind: 'personal', mine: true, revision: 1, fields: ['status'], filters: copy(NEW)}];
  const sent = [];
  const history = {state: null, replaceState(state) { this.state = copy(state); }};
  world.history = history;
  const lists = () => ({saved_views: copy(views), saved_filters: copy(filters)});
  const write = (item, patch, revision) => {
    if (revision != null && revision !== item.revision) return {answer: 'conflict', ...(mute ? {} : {current_revision: item.revision})};
    Object.assign(item, patch, {revision: item.revision == null ? null : item.revision + 1});
    return {answer: 'applied', ...(list ? {data: lists()} : {})};
  };
  const page = async () => {
    const view = new DataView();
    view.notify = () => {};
    view.setAttribute('preferences-key', 'list');
    view._syncHead = () => {};
    connect(view);
    view.setAttribute('head', 'list');
    const head = new ListHead(view, {text: (key) => key, raise: (intent, payload) => view._raise(intent, payload)});
    head.render = () => {};
    head.description = {fields: [{key: 'status', label: 'Status', propertyType: 'choice'}], layouts: ['table'], permissions: {shared_settings: true}};
    view._head = head;
    view.setHostPort({version: '1.18.0', capabilities: ['saved-views', 'shared-saved-views', 'saved-filters'], raise: async (intent, payload) => {
      sent.push({intent, ...copy(payload)});
      if (intent === 'query.change') return {answer: 'applied', sequence: payload.sequence, data: {records: [], total: 0, ...lists(), echo: {filters: {}, filters_chosen: [], ...payload.query}}};
      if (intent === 'view.save' || intent === 'view.save_shared') return write(views[0], {settings: copy(payload.settings), query: copy(payload.query)}, payload.revision);
      if (intent === 'filter.update') return write(filters[0], {fields: copy(payload.fields), filters: copy(payload.filters)}, payload.revision);
      if (intent === 'filter.rename') return write(filters[0], {name: payload.name});
      return {answer: 'applied'};
    }});
    await settle();
    return {view, head, do: async (act) => { await act(); await settle(); }, state: () => [head.viewChanged, head.viewSavable]};
  };
  return {page, sent, views, filters, history, entry: () => history.state.sfView.list, last: (intent) => sent.filter((one) => one.intent === intent).at(-1)};
}

for (const list of [true, false]) {
  test(`a view saved, ${list ? 'the list of views in the answer' : 'answered with «applied» alone'}: nothing to save after a reload`, async () => {
    const host = site({list});
    const first = await host.page();
    await first.do(() => first.head._query({filters_chosen: ['status']}));
    assert.deepEqual(first.state(), [true, true]);
    await first.do(() => first.head._saveOpenView());
    assert.equal(host.views[0].revision, 2);
    assert.deepEqual(first.state(), [false, false]);
    const again = await host.page();
    assert.deepEqual(again.state(), [false, false], 'the save is not offered over a saved view');
    assert.equal(host.entry().opened_view.revision, 2);
    await again.do(() => again.head._query({filters_chosen: []}));
    await again.do(() => again.head._saveOpenView());
    assert.equal(host.last('view.save_shared').revision, 2, 'written over the revision the host holds');
    assert.equal(host.views[0].revision, 3);
  });
}

test('a view changed and not saved is still to save after a reload', async () => {
  const host = site();
  const first = await host.page();
  await first.do(() => first.head._query({filters_chosen: ['status']}));
  assert.deepEqual((await host.page()).state(), [true, true]);
});

test('the open filter renamed: a condition not saved yet goes over the new revision after a reload', async () => {
  const host = site();
  const first = await host.page();
  await first.do(() => first.head._useSaved('f'));
  await first.do(() => first.head._query({filters: copy(OLD)}));
  await first.do(() => first.view._raise('filter.rename', {id: 'f', name: 'G'}));
  assert.equal(host.filters[0].revision, 2);
  const again = await host.page();
  assert.equal(again.head.savable(again.head.openFilter), true);
  await again.do(() => again.head._writeFilter('f'));
  assert.equal(host.last('filter.update').revision, 2);
  assert.deepEqual(host.filters[0].filters, OLD);
});

// «Показать ещё» goes on with the list: its page is not the entry's, which a
// reload opens, and what a write changed is written all the same.
test('«Показать ещё», then a view saved: nothing to save after a reload, which opens the page the list began at', async () => {
  for (const [start, lost] of [[1, false], [3, false], [3, true]]) {
    const host = site();
    const first = await host.page();
    await first.do(() => first.head._query({filters_chosen: ['status']}));
    if (start > 1) await first.do(() => first.view.changeQuery({page: start}, 'page-change'));
    await first.do(() => first.view.changeQuery({page: start + 1}, 'show-more'));
    assert.equal(host.entry().page, start);
    // The page of the host put a state of its own in place of the list's.
    if (lost) host.history.state = {own: true};
    await first.do(() => first.head._saveOpenView());
    assert.equal(host.entry().opened_view.revision, 2);
    assert.equal(host.entry().page, start);
    assert.equal(first.view.query.page, start + 1, 'the list goes on from where it is');
    const again = await host.page();
    assert.deepEqual(again.state(), [false, false]);
    assert.equal(host.last('query.change').query.page, start);
    await again.do(() => again.head._query({filters_chosen: []}));
    await again.do(() => again.head._saveOpenView());
    assert.equal(host.views[0].revision, 3, 'written at the first press');
  }
});

test('«Показать ещё», then the open filter renamed or written: its new revision is in the entry, the page is not', async () => {
  for (const write of ['rename', 'update']) {
    const host = site();
    const first = await host.page();
    await first.do(() => first.head._useSaved('f'));
    if (write === 'update') await first.do(() => first.head._query({filters: copy(OLD)}));
    await first.do(() => first.view.changeQuery({page: 2}, 'show-more'));
    await first.do(() => (write === 'rename' ? first.view._raise('filter.rename', {id: 'f', name: 'G'}) : first.head._writeFilter('f')));
    assert.equal(host.filters[0].revision, 2, write);
    assert.equal(host.entry().opened_filter.revision, 2, write);
    assert.equal(host.entry().page, 1, write);
  }
});

test('a conflict that named the revision, said before a reload, is not said again after it: the next press writes', async () => {
  const host = site();
  const first = await host.page();
  await first.do(() => first.head._query({filters_chosen: ['status']}));
  Object.assign(host.views[0], {revision: 2, settings: {layout: 'table', filter_fields: ['other']}});
  await first.do(() => first.head._saveOpenView());
  assert.equal(host.views[0].revision, 2, 'a conflict');
  const again = await host.page();
  assert.deepEqual(again.state(), [true, true]);
  await again.do(() => again.head._saveOpenView());
  assert.equal(host.views[0].revision, 3);
  await again.do(() => again.head._useSaved('f'));
  await again.do(() => again.head._query({filters: copy(OLD)}));
  Object.assign(host.filters[0], {revision: 2, filters: {status: {operator: 'in', values: ['third']}}});
  await again.do(() => again.head._writeFilter('f'));
  assert.equal(host.filters[0].revision, 2, 'a conflict');
  const third = await host.page();
  await third.do(() => third.head._writeFilter('f'));
  assert.equal(host.filters[0].revision, 3);
  assert.deepEqual(host.filters[0].filters, OLD);
});

// Another writes, the conflict is said, another writes once more or not, the page
// is reloaded, the person presses «Сохранить» once. Said twice is allowed, a
// change nobody told of written over is not.
const HOSTS = {
  'names its revision': {},
  'names none in the conflict': {mute: true},
  'keeps no revisions': {revision: null},
  'gives a changed one the same revision': {still: true},
};
for (const kind of ['view', 'filter']) for (const [name, {mute = false, still = false, revision = 1}] of Object.entries(HOSTS)) for (const third of [true, false]) {
  test(`a conflict, ${third ? 'one more change by another, ' : ''}a reload, one press; ${kind}, the host ${name}`, async () => {
    const host = site({mute});
    const item = kind === 'view' ? host.views[0] : host.filters[0];
    item.revision = revision;
    const other = (word) => Object.assign(item, kind === 'view' ? {settings: {layout: 'table', filter_fields: [word]}} : {filters: {status: {operator: 'in', values: [word]}}},
      still || revision === null ? {} : {revision: item.revision + 1});
    const holds = () => (kind === 'view' ? item.settings.filter_fields : item.filters.status.values).join();
    const press = (page) => page.do(() => (kind === 'view' ? page.head._saveOpenView() : page.head._writeFilter('f')));
    const first = await host.page();
    if (kind === 'filter') await first.do(() => first.head._useSaved('f'));
    await first.do(() => first.head._query(kind === 'view' ? {filters_chosen: ['status']} : {filters: copy(OLD)}));
    other('second');
    // Without a revision of its own to go by, the view learns of it from the list.
    if (still || revision === null) await first.do(() => first.view.refresh());
    await press(first);
    assert.equal(holds(), 'second', 'a conflict');
    if (third) other('third');
    const again = await host.page();
    await press(again);
    // A field the page does not know stays beside the person's own.
    const mine = () => holds().split(',').includes(kind === 'view' ? 'status' : 'old');
    if (third) assert.equal(holds(), 'third', 'the person was not told of it');
    else if (name === 'names its revision') assert.ok(mine(), 'said once is enough');
    // A filter's conflict that names no revision is said at every press, as before.
    if (kind === 'filter' && mute) return;
    await press(again);
    assert.ok(mine(), 'told, the next press writes');
  });
}

test('the version: sf-view 1.56.5 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((entry) => entry.version === '1.56.5')?.kind, 'patch');
  for (const {migrations} of [component['x-registry'].compatibility, json('src/smart/view/smart.manifest.json').compatibility]) {
    assert.ok(migrations.some((entry) => entry.from === '1.56.3' && entry.to === '1.56.5'));
  }
});
