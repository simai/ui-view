import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';

// Larena, 2026-12-30: «Последние 7 дней» showed every record with the condition
// in colour. The list sent {operator: "period"}, the server knows today, week and
// month: it left the condition out, named it in echo.filters_rejected and sent it
// back as chosen. The names and rules are the Framework's own module; the server
// answers as Larena's DataviewFilterQuery and StorageWorkbenchDataviewPort do.
const notes = [];
const entry = {state: null, replaceState(state) { this.state = JSON.parse(JSON.stringify(state)); }};
const up = new Set();
globalThis.SF = {notify: ({title, status}) => { const note = [status, title]; notes.push(note); up.add(note); return {close: () => up.delete(note)}; }};
const standing = () => [...up].map(([, title]) => title);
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
      filters_rejected: rejected, ...(query.view ? {view: query.view} : {}), search: query.search ?? '', sort: query.sort ?? [], page: query.page ?? 1, per_page: 20}};
};
async function listOf({fields = FIELDS, answer = larena(fields), history = null, savedFilters = null, message = '', printed = null, keep = false, capabilities = [], other = null, kept = null, layouts = null} = {}) {
  const view = new DataView();
  view.setAttribute('collection', 'orders');
  if (layouts) view.canDrawLayout = () => true;
  if (kept) view._storedPreferences = () => ({lastView: kept});
  entry.state = history ? {sfView: {orders: plain(history)}} : null;
  if (printed) view._firstAnswer = {...plain(answer(printed)), query: printed};
  const asked = [];
  notes.length = 0;
  up.clear();
  view.hostPort = {version: '1.19.0', capabilities: ['saved-filters', 'bulk-under-filter', ...capabilities], raise: async (intent, payload) => {
    asked.push([intent, plain(payload)]);
    const own = other?.(intent, payload, answer);
    if (own) return own;
    return intent === 'query.change' ? {answer: 'applied', ...(message ? {message} : {}), sequence: payload.sequence, data: {...answer(payload.query), ...(savedFilters ? {saved_filters: savedFilters} : {})}} : {answer: 'applied'};
  }};
  // The list's head without its page: what it holds, nothing drawn.
  const head = Object.assign(new ListHead(view, {text: (key) => key, raise() {}}), {description: {fields, ...(layouts ? {layouts} : {})}, render() {}, attach() {}, detach() {}, describe() {}});
  Object.defineProperty(view, '_head', {get: () => head, set() {}});
  connect(view);
  for (let turn = 0; turn < 3; turn += 1) await tick();
  const first = asked.at(-1)?.[1].query;
  if (!keep) notes.length = 0;
  return {view, asked, first, sent: () => asked.at(-1)[1], choose: async (patch) => { await view.changeQuery(patch, 'head'); await tick(); }};
}

test('a condition the host did not apply leaves the list and is named', async () => {
  for (const [key, condition, words] of [['due', period('last-7-days'), 'The filter «Due: in the last 7 days» was not applied. The records are shown without it.'], ['due', {operator: 'empty', value: true}, 'The filter «Due: empty» was not applied.'],
    ['paid', {operator: 'in', values: [true, false]}, 'The filter «Paid: '], ['note', {operator: 'not_contains', value: 'x'}, 'The filter «Note: ']]) {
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
  assert.match(notes[0][1], /^Filters not applied: «Due: .+», «Note: .+»\. The records are shown without them\.$/u);
  // Not sent back at all: named all the same.
  const silent = await listOf({answer: larena(FIELDS, {all: true, silent: true})});
  await silent.choose({filters: two});
  assert.deepEqual(plain(silent.view.query.filters), {});
  assert.match(notes[0]?.[1] ?? '', /^Filters not applied: «Due: .+», «Note: /u);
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

test('the host\'s own sentence is said in place of the list\'s', async () => {
  const {choose, view} = await listOf({message: '  The server does not know this period.  '});
  await choose({filters: {due: period('last-7-days')}});
  assert.deepEqual(notes.map(([, text]) => text), ['The server does not know this period.']);
  assert.deepEqual(plain(view.query.filters), {});
  // It says nothing where every condition was applied.
  await choose({filters: {due: period('today')}});
  assert.equal(notes.length, 1);
});

test('after a reload and after Back the list says what is true, once', async () => {
  const old = {page: 1, search: '', filters: {due: period('last-7-days'), note: {operator: 'not_contains', value: 'x'}}, filters_chosen: ['due', 'note'], saved_filter: null};
  const clean = (view) => {
    assert.deepEqual(plain(view.query.filters), {});
    assert.equal(view._head.clearable, false, '«Clear» has nothing to clear');
    assert.equal(view._head._summary('due', view.query.filters.due).active, false);
    assert.deepEqual(entry.state.sfView.orders.filters, {}, 'the entry is asked without them next time');
    assert.equal(view.total, 5);
    assert.match(view.shadowRoot.status.textContent, /^Filters not applied: «Due: .+», «Note: .+»\. /u);
  };
  // A reload over an entry that holds them.
  const {view, asked} = await listOf({history: old, keep: true});
  clean(view);
  assert.equal(notes.length, 1);
  assert.equal(asked.filter(([intent]) => intent === 'query.change').length, 1);
  // Back to an entry that holds them.
  notes.length = 0;
  entry.state = {sfView: {orders: plain(old)}};
  view._followHistory();
  for (let turn = 0; turn < 3; turn += 1) await tick();
  clean(view);
  assert.equal(notes.length, 1);
  // And a reload after that: no condition, no message.
  const again = await listOf({history: entry.state.sfView.orders, keep: true});
  assert.deepEqual(plain(again.view.query.filters), {});
  assert.deepEqual(notes, []);
  assert.equal(again.view.shadowRoot.status.textContent, '');
});

test('conditions in the page\'s address: the printed answer says it, the port\'s answer over it leaves it standing', async () => {
  const query = {page: 1, search: '', sort: [], filters: {due: period('last-7-days'), note: {operator: 'not_contains', value: 'x'}}};
  const {view, first} = await listOf({printed: query, keep: true});
  assert.deepEqual(first.filters, {}, 'not asked again');
  assert.deepEqual(plain(view.query.filters), {});
  assert.equal(notes.filter(([, text]) => text).length, 1);
  assert.match(view.shadowRoot.status.textContent, /^Filters not applied: /u);
});

test('Larena after its change: period taken and today, week, month still named, or no longer named', async () => {
  const takes = (operators) => larena([field('due', 'Due', 'date', operators), FIELDS[1], FIELDS[2]]);
  const both = [...DATE, 'period'];
  // Named as before, period understood: every period is applied.
  for (const name of ['today', 'this-week', 'this-month', 'last-7-days', 'last-month']) {
    const {view, choose} = await listOf({answer: takes(both)});
    await choose({filters: {due: period(name)}, filters_chosen: ['due'], saved_filter: null});
    assert.deepEqual(plain(view.query.filters), {due: period(name)});
    assert.equal(view.total, 2, name);
    assert.deepEqual(notes, []);
  }
  // No longer named, with period named or not: a saved filter still holds the former form.
  const without = DATE.filter((one) => !['today', 'week', 'month'].includes(one));
  for (const named of [without, [...without, 'period']]) {
    for (const [former, name] of [['today', 'today'], ['week', 'this-week'], ['month', 'this-month']]) {
      const set = {id: '7', name: 'W', fields: ['due'], filters: {due: {operator: former, value: null}}, revision: 'r1'};
      const fields = [field('due', 'Due', 'date', named), FIELDS[1], FIELDS[2]];
      const {view, choose, sent} = await listOf({fields, answer: takes([...without, 'period']), savedFilters: [set]});
      await choose({saved_filter: '7', filters_chosen: ['due'], filters: set.filters});
      assert.deepEqual(sent().query.filters, {due: period(name)});
      assert.equal(view.total, 2);
      assert.equal(view._openedFilter?.id, '7');
      assert.equal(view._head.changed, false);
      assert.deepEqual(notes, []);
    }
  }
});

const REFUSED = {due: period('last-7-days')};
const SAID = 'The filter «Due: in the last 7 days» was not applied. The records are shown without it.';
const reload = {page: 1, search: '', filters: REFUSED, filters_chosen: ['due'], saved_filter: null};
const turns = async (count = 14) => { for (let turn = 0; turn < count; turn += 1) await tick(); };
const stands = (view, why) => {
  assert.deepEqual(standing(), [SAID], why);
  assert.equal(view.shadowRoot.status.textContent, SAID, why);
};
const gone = (view, why) => {
  assert.deepEqual(standing(), [], why);
  assert.equal(view.shadowRoot.status.textContent, '', why);
};
const reasons = (asked) => asked.filter(([intent]) => intent === 'query.change').map(([, payload]) => payload.reason);

test('R1: a reload with a kept view: the list reads itself again and the message stands', async () => {
  const base = larena(FIELDS);
  const views = [{key: 'all', label: 'All', default: true}, {key: 'v2', label: 'Two'}];
  for (const capabilities of [['saved-views'], []]) {
    const {view, asked} = await listOf({history: reload, keep: true, kept: 'v2', capabilities, answer: (query) => ({...base(query), saved_views: views}),
      other: (intent) => (intent === 'view.open' ? {answer: 'applied', data: {}} : null)});
    await turns();
    assert.ok(reasons(asked).includes('view-switch'), reasons(asked).join());
    assert.equal(asked.some(([intent]) => intent === 'view.open'), capabilities.length > 0);
    stands(view, capabilities.join());
    assert.equal(notes.length, 1, 'said once');
    await view.changeQuery({search: 'a'}, 'search');
    gone(view);
  }
  // The view's stored kind, opened by the list too.
  const {view, asked} = await listOf({history: reload, keep: true, layouts: ['table', 'board'], answer: (query) => ({...base(query), saved_views: [{key: 'all', label: 'All', default: true, layout: 'board'}]})});
  await turns();
  assert.ok(reasons(asked).includes('layout-change'), reasons(asked).join());
  assert.deepEqual(standing(), [SAID]);
});

test('R1: a view the person opens: its own refusal stands over the read after it, and the one before goes', async () => {
  const {view, choose} = await listOf({capabilities: ['saved-views'], other: (intent, payload, answer) => (intent !== 'view.open' ? null
    : {answer: 'applied', data: payload.key === 'v2' ? answer({filters: REFUSED, page: 1}) : {}})});
  await view.openView('v2');
  await turns();
  stands(view);
  await view.openView('v3');
  await turns();
  gone(view);
  await choose({filters: REFUSED});
  stands(view);
});

test('R1: every read is the person\'s change or the list\'s own; only the first takes the message away', async () => {
  const source = readFileSync(new URL('../src/smart/view/index.js', import.meta.url), 'utf8');
  const READS = new Function(`${/const READS = [\s\S]*?\n\}\);/u.exec(source)[0]} return READS;`)();
  const all = [...READS.person, ...READS.list];
  assert.equal(new Set(all).size, all.length, 'in one group only');
  const files = ['index.js', 'js/head.js', 'js/cards.js', 'js/calendar.js'].map((name) => readFileSync(new URL(`../src/smart/view/${name}`, import.meta.url), 'utf8')).join('\n');
  const used = [...files.matchAll(/\.refresh(?:\?\.)?\("([a-z-]+)"\)|\bchangeQuery\((?:[^;\n]*), "([a-z-]+)"\)|reason: "(refresh|undated|lane-more|settings-late)"/gu)].map((found) => found[1] ?? found[2] ?? found[3]);
  assert.ok(new Set(used).size >= 20, String(new Set(used).size));
  for (const reason of used) assert.ok(all.includes(reason), `${reason} is in no group`);
  for (const reason of [...READS.list.filter((one) => one !== 'undated' && one !== 'lane-more'), 'a-reason-to-come']) {
    const {view, choose} = await listOf();
    await choose({filters: REFUSED});
    await view.refresh(reason);
    await turns(3);
    stands(view, reason);
    assert.equal(notes.length, 1, reason);
  }
  for (const reason of READS.person) {
    const {view, choose} = await listOf();
    await choose({filters: REFUSED});
    await view.refresh(reason);
    await turns(3);
    gone(view, reason);
  }
});

test('R1: a filter changed for one the host applies: no message; one asked while the list reads itself is not lost', async () => {
  const {view, choose} = await listOf();
  await choose({filters: REFUSED});
  await choose({filters: {due: period('today')}});
  assert.equal(view.total, 2);
  gone(view);
  await choose({filters: REFUSED});
  view.changeQuery({filters: {due: period('today')}}, 'head');
  view.refresh('after-write');
  await turns(3);
  gone(view, 'the later answer is the answer to the change as well');
});

test('R1: a read of its own that leaves out one more names both; a record written in place leaves the message', async () => {
  const {view, choose} = await listOf();
  await choose({filters: REFUSED});
  view.query.filters = {note: {operator: 'not_contains', value: 'x'}};
  await view.refresh('settings-late');
  assert.equal(standing().length, 1);
  assert.match(standing()[0], /«Due: in the last 7 days», «Note: /u);
  await choose({filters: REFUSED});
  view._applyRecordPatch([]);
  stands(view);
  // Another message of the view neither takes its place nor holds it.
  view.notify('A write failed');
  assert.deepEqual(standing(), [SAID, 'A write failed']);
  await choose({search: 'a'});
  assert.deepEqual(standing(), []);
});

test('R1: closed by the person it is not shown again; another list takes it away', async () => {
  const {view, choose} = await listOf();
  await choose({filters: REFUSED});
  up.clear();
  await view.refresh('after-write');
  assert.deepEqual(standing(), []);
  assert.equal(notes.length, 1);
  await choose({filters: REFUSED});
  stands(view);
  const port = view.hostPort;
  view.setHostPort({...port});
  await turns(3);
  gone(view, 'another list');
});

test('R1: the port\'s answer over the printed one, the same or another, leaves the message', async () => {
  const query = {page: 1, search: '', sort: [], filters: REFUSED};
  for (const more of [0, 1]) {
    let printed = true;
    const base = larena(FIELDS);
    const answer = (asked) => { const data = base(asked); if (!printed && more) { data.records.push({id: 'new'}); data.total += 1; } printed = false; return data; };
    const {view} = await listOf({printed: query, keep: true, answer});
    assert.equal(view.total, 5 + more);
    stands(view, `more ${more}`);
  }
});

test('N3: what was left out goes from the entry still to be asked and from the table\'s fields', async () => {
  const {view} = await listOf();
  const dropped = [];
  Object.defineProperty(view, 'table', {configurable: true, value: {_dropFilterValues: (keys) => dropped.push(keys)}});
  view.query.filters = plain(REFUSED);
  view._historyQuery = plain({...reload, filters: {...REFUSED, note: {operator: 'eq', value: 'x'}}});
  view._dropRefused({filters_rejected: ['due']});
  assert.deepEqual(Object.keys(view._historyQuery.filters), ['note']);
  assert.deepEqual(dropped, [['due']]);
});

test('N3: the calendar asks for the records without a date in the host\'s form too', () => {
  const calendar = readFileSync(new URL('../src/smart/view/js/calendar.js', import.meta.url), 'utf8');
  assert.match(calendar, /raise\("query\.change", view\._forHost\(\{sequence, reason: "undated", query\}\)/u);
});

test('R1: the person\'s page size over the kept view already on screen, or alone, is the list\'s own read', async () => {
  const base = larena(FIELDS);
  const answer = (query) => ({...base(query), saved_views: [{key: 'all', label: 'All', default: true}, {key: 'v2', label: 'Two'}]});
  for (const layer of [{view: 'all', page_size: 50}, {page_size: 50}]) {
    const {view, asked, choose} = await listOf({answer});
    await choose({filters: REFUSED});
    stands(view);
    if (layer.view) view._openKeptView(layer);
    else { Object.assign(view, {_layerActed: false, _personalOffered: () => true}); view._acceptPersonal(layer); }
    await turns();
    assert.ok(reasons(asked).includes('page-size-change'), JSON.stringify(layer));
    stands(view, JSON.stringify(layer));
  }
});

test('the message goes from the page with its list; the element moved in the page keeps it', async () => {
  const {view, choose} = await listOf();
  await choose({filters: REFUSED});
  const move = (on) => { view.isConnected = on; if (on) view.connectedCallback(); else view.disconnectedCallback(); };
  move(false);
  move(true);
  await turns();
  stands(view, 'moved');
  move(false);
  await tick();
  assert.deepEqual(standing(), []);
  move(true);
  await turns();
  gone(view, 'back later: nothing is said of what was before');
});
