import assert from 'node:assert/strict';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';

// Larena, 2026-12-30: «Последние 7 дней» showed every record with the condition
// in colour. The list sent {operator: "period"}, the server knows today, week and
// month: it left the condition out, named it in echo.filters_rejected and sent it
// back as chosen. The names and rules are the Framework's own module; the server
// answers as Larena's DataviewFilterQuery and StorageWorkbenchDataviewPort do.
const notes = [];
const entry = {state: null, replaceState(state) { this.state = JSON.parse(JSON.stringify(state)); }};
globalThis.SF = {notify: ({title, status}) => { notes.push([status, title]); return {close() {}}; }};
globalThis.history = entry;
await realRenderers();
const {DataView, ListHead, connect, tick} = await import('./fixtures/view-harness.mjs');
const {tableClass} = await import('./fixtures/class-harness.mjs');

const DATE = ['eq', 'in', 'gt', 'gte', 'lt', 'lte', 'between', 'today', 'week', 'month'];
const field = (key, label, type, operators) => ({key, label, type, filter: {control: type, ...(operators ? {operators} : {})}});
const FIELDS = [field('due', 'Due', 'date', DATE), field('paid', 'Paid', 'boolean', ['eq']), field('note', 'Note', 'text', ['contains', 'eq'])];
const period = (value) => ({operator: 'period', value});
const plain = (value) => JSON.parse(JSON.stringify(value));

// ROWS all told, 2 under a condition the server applied.
const larena = (fields, {all = false, silent = false} = {}) => (query) => {
  const chosen = query.filters ?? {};
  const takes = (key) => !all && fields.find((one) => one.key === key)?.filter.operators?.includes(chosen[key].operator);
  const applied = Object.fromEntries(Object.entries(chosen).filter(([key]) => takes(key)));
  const rejected = Object.keys(chosen).filter((key) => !takes(key));
  const total = Object.keys(applied).length ? 2 : 5;
  const sets = 'saved_filter' in query && Array.isArray(query.filters_chosen);
  return {columns: fields, records: Array.from({length: total}, (_one, at) => ({id: String(at)})), total,
    echo: {...(sets ? {filters_chosen: query.filters_chosen, filters: chosen, saved_filter: query.saved_filter} : {filters_chosen: chosen, filters: applied}),
      ...(silent ? {filters_chosen: undefined, filters: applied} : {}),
      filters_rejected: rejected, search: query.search ?? '', sort: query.sort ?? [], page: query.page ?? 1, per_page: 20}};
};
async function listOf({fields = FIELDS, answer = larena(fields), history = null, savedFilters = null} = {}) {
  const view = new DataView();
  view.setAttribute('collection', 'orders');
  entry.state = history ? {sfView: {orders: plain(history)}} : null;
  const asked = [];
  view.hostPort = {version: '1.19.0', capabilities: ['saved-filters', 'bulk-under-filter'], raise: async (intent, payload) => {
    asked.push([intent, plain(payload)]);
    return intent === 'query.change' ? {answer: 'applied', sequence: payload.sequence, data: {...answer(payload.query), ...(savedFilters ? {saved_filters: savedFilters} : {})}} : {answer: 'applied'};
  }};
  // The list's head without its page: what it holds, nothing drawn.
  const head = Object.assign(new ListHead(view, {text: (key) => key, raise() {}}), {description: {fields}, render() {}, attach() {}, detach() {}, describe() {}});
  Object.defineProperty(view, '_head', {get: () => head, set() {}});
  connect(view);
  for (let turn = 0; turn < 3; turn += 1) await tick();
  const first = asked.at(-1)?.[1].query;
  notes.length = 0;
  return {view, asked, first, sent: () => asked.at(-1)[1], choose: async (patch) => { await view.changeQuery(patch, 'head'); await tick(); }};
}

test('a condition the host did not apply leaves the list and is named', async () => {
  for (const [key, condition, words] of [['due', period('last-7-days'), 'Due: in the last 7 days'], ['due', {operator: 'empty', value: true}, 'Due: empty'],
    ['paid', {operator: 'in', values: [true, false]}, 'Paid: '], ['note', {operator: 'not_contains', value: 'x'}, 'Note: ']]) {
    for (const saved of [{}, {filters_chosen: [key], saved_filter: null}]) {
      const {view, choose} = await listOf();
      await choose({filters: {[key]: condition}, ...saved});
      assert.deepEqual(plain(view.query.filters), {}, `${key} ${condition.operator}`);
      assert.equal(view._head._summary(key, view.query.filters[key]).active, false);
      assert.equal(view.total, 5);
      assert.equal(notes.length, 1);
      assert.equal(notes[0][0], 'warning');
      assert.ok(notes[0][1].startsWith(words), notes[0][1]);
      assert.equal(view.shadowRoot.status.textContent, notes[0][1], 'said to a screen reader too');
      assert.deepEqual(entry.state.sfView.orders.filters, {}, 'a reload does not bring it back');
      await choose({search: 'a'});
      assert.equal(notes.length, 1, 'said once');
    }
  }
});

test('every condition left out at once: each is named, and one applied stays', async () => {
  const two = {due: {operator: 'between', value: ['2026-12-01', '2026-12-30']}, note: {operator: 'contains', value: 'x'}};
  const none = await listOf({answer: larena(FIELDS, {all: true})});
  await none.choose({filters: two});
  assert.deepEqual(plain(none.view.query.filters), {});
  assert.match(notes[0][1], /^Due: .+; Note: .+\. /u);
  // Not sent back at all: named all the same.
  const silent = await listOf({answer: larena(FIELDS, {all: true, silent: true})});
  await silent.choose({filters: two});
  assert.deepEqual(plain(silent.view.query.filters), {});
  assert.match(notes[0]?.[1] ?? '', /^Due: .+; Note: /u);
  const one = await listOf();
  await one.choose({filters: {...two, note: {operator: 'not_contains', value: 'x'}}});
  assert.deepEqual(plain(one.view.query.filters), {due: two.due});
  assert.equal(one.view.total, 2);
});

test('a saved filter with a condition left out is not given, so it is not written over', async () => {
  const set = {id: '7', name: 'Week', fields: ['due'], filters: {due: period('last-7-days')}, revision: 'r1'};
  const {view, choose} = await listOf({savedFilters: [set]});
  await choose({saved_filter: '7', filters_chosen: ['due'], filters: set.filters});
  assert.deepEqual(plain(view.query.filters), {});
  assert.equal(view.query.saved_filter, '7');
  assert.equal(view._openedFilter, null);
  assert.equal(view._head.savable(set), false);
  assert.equal(notes.length, 1);
});

test('today, this week and this month go as the host names them, and stay chosen', async () => {
  for (const [name, former] of [['today', 'today'], ['this-week', 'week'], ['this-month', 'month']]) {
    for (const saved of [{}, {filters_chosen: ['due'], saved_filter: null}]) {
      const {view, choose, sent, asked} = await listOf();
      await choose({filters: {due: period(name)}, ...saved});
      const wire = {operator: former, value: null};
      assert.deepEqual(sent().query.filters, {due: wire});
      assert.deepEqual(plain(view.query.filters), {due: period(name)});
      assert.equal(view.total, 2);
      assert.deepEqual(notes, []);
      // A reload asks before the fields are known: the entry has the host's form.
      const again = await listOf({history: entry.state.sfView.orders});
      assert.deepEqual(again.first.filters, {due: wire});
      assert.deepEqual(plain(again.view.query.filters), {due: period(name)});
      assert.equal(again.view.total, 2);
      const last = (intent) => asked.findLast(([one]) => one === intent)[1];
      await view._raise('query.count', {query: {search: '', filters: view.query.filters}, reason: 'total'});
      assert.deepEqual(last('query.count').query.filters, {due: wire});
      await view._raise('filter.save', {filter: {name: 'N', fields: ['due'], filters: view.query.filters}});
      assert.deepEqual(last('filter.save').filter.filters, {due: wire});
    }
  }
});

test('a host that names period, or names nothing, is sent the present form; a former one kept is read as it', async () => {
  for (const operators of [[...DATE, 'period'], undefined]) {
    const {view, choose, sent} = await listOf({fields: [field('due', 'Due', 'date', operators)], answer: larena([field('due', 'Due', 'date', ['period'])])});
    await choose({filters: {due: {operator: 'week'}}});
    assert.deepEqual(sent().query.filters, {due: period('this-week')});
    assert.deepEqual(plain(view.query.filters), {due: period('this-week')});
  }
});

test('«yes» or «no» goes as eq to a host that takes only eq', async () => {
  for (const value of [true, false]) {
    const chosen = {operator: 'in', values: [value]};
    const {view, choose, sent} = await listOf();
    await choose({filters: {paid: chosen}, filters_chosen: ['paid'], saved_filter: null});
    assert.deepEqual(sent().query.filters, {paid: {operator: 'eq', value}});
    assert.deepEqual(plain(view.query.filters), {paid: chosen});
    assert.equal(view.total, 2);
  }
  const {choose, sent} = await listOf({fields: [field('paid', 'Paid', 'boolean', ['in'])]});
  await choose({filters: {paid: {operator: 'in', values: [true]}}});
  assert.deepEqual(sent().query.filters, {paid: {operator: 'in', values: [true]}});
});

test('a saved filter kept in the former form is open and unchanged; «not set» is saved with it', async () => {
  const set = {id: '7', name: 'W', fields: ['due', 'paid'], filters: {due: {operator: 'week', value: null}, paid: {operator: 'eq', value: true}}, revision: 'r1'};
  const {view, choose} = await listOf({savedFilters: [set]});
  await choose({saved_filter: '7', filters_chosen: set.fields, filters: set.filters});
  assert.equal(view._openedFilter?.id, '7');
  assert.equal(view._head.changed, false);
  await choose({filters: {...view.query.filters, paid: {operator: 'in', values: [false]}}});
  assert.equal(view._head.changed, true);
  const head = new ListHead({query: {filters: {note: {operator: 'empty'}}, filters_chosen: ['note']}, savedViews: [], savedFilters: []}, {text: (key) => key, raise() {}});
  head.description = {fields: FIELDS};
  assert.deepEqual(head._setOnScreen({}).filters, {note: {operator: 'empty'}});
});

test('the table reads the Framework\'s date rules by their names', () => {
  const Table = tableClass();
  const table = new Table();
  let values = {};
  Object.assign(table, {getSelectedFilterTemplate: () => ({key: 'a', label: 'A', data: {}}), getCurrentFilterValues: () => values, getCurrentFilterTags: () => ({}),
    getFilterFields: () => [field('due', 'Due', 'date'), FIELDS[1], {...field('old', 'Old', 'date', DATE)}]});
  values = {due: {operator: 'week'}, old: {operator: 'week'}, paid: {operator: 'in', values: [null]}};
  const payload = table.getFilterPayload();
  assert.deepEqual(payload.values, {due: period('this-week'), old: {operator: 'week'}, paid: values.paid});
  assert.equal(payload.context.timeZone, Intl.DateTimeFormat().resolvedOptions().timeZone);
  assert.ok(Number.isInteger(payload.context.weekStart));
  assert.equal(table.filterChipText('due', {label: 'Due'}), 'Due: this week');
  assert.equal(table.isEmptyFilterEntry({operator: 'today'}), false);
  assert.equal(table.isEmptyFilterEntry(period('')), true);
  assert.equal(table.isEmptyFilterEntry(values.paid), false);
});
