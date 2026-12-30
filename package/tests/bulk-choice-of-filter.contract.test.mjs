import assert from 'node:assert/strict';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';
import {list, settle} from './fixtures/marked-list.mjs';

// The desk, 2026-12-30: all 150 of a filter were chosen, the filter was cleared,
// and the choice became all 450; an action, a delete too, went to 450. A choice
// of all belongs to the filter and the search it was made under, as the marks do.
const B = {status: ['b']};
const FOUND = {b: 150, c: 90};
const size = (query) => (query.search ? 50 : FOUND[query.filters?.status?.[0]] ?? 450);

// 450 records, 150 under the filter b, 90 under c, 50 found by a search.
async function filtered({kind = 'table', version = '1.20.0'} = {}) {
  const one = await list({total: 450, kind});
  one.table.contains = () => false;
  one.pagination.closest = () => one.host;
  const {raise} = one.host.hostPort;
  const all = [...one.store.ids];
  one.saved = {f1: {status: ['c']}};
  one.host.setHostPort({...one.host.hostPort, version, raise: async (intent, payload) => {
    if (!['query.change', 'view.open'].includes(intent)) return raise(intent, payload);
    const query = {...payload.query ?? {}};
    if (query.saved_filter) query.filters = one.saved[query.saved_filter];
    one.store.ids = all.slice(0, one.total ?? size(query));
    const answer = await raise('query.change', {...payload, query});
    answer.data.echo = {filters: query.filters ?? {}, filters_chosen: Object.keys(query.filters ?? {}), search: query.search ?? '', sort: query.sort ?? [],
      page: query.page ?? 1, per_page: 20, ...(query.saved_filter ? {saved_filter: query.saved_filter} : {}), ...(query.view ? {view: query.view} : {})};
    return answer;
  }});
  await settle();
  one.store.act = (payload) => {
    const total = size(payload);
    return payload.confirmed_total === total ? undefined : {answer: 'conflict', reason: 'total-changed', current_total: total};
  };
  one.choose = async (query = {filters: B}) => {
    if (query) await one.read({...query, page: 1}, 'filter');
    if (one.cards) one.cards.selected = one.page;
    await one.mark(one.page);
    one.host._setBulkForAll(true);
    await settle();
    return one;
  };
  one.bar = () => [one.host._bulkBar.getAttribute('all-selected') !== null, one.host._bulkBar.getAttribute('count'), one.pagination.actionForAll === true];
  one.sent = () => one.store.asked.filter(([intent]) => intent.startsWith('bulk.')).map(([, payload]) => [payload.filters, payload.search, payload.confirmed_total]);
  return one;
}

const WAYS = {
  'the filter is cleared': (one) => one.read({filters: {}}, 'filter'),
  'the filter is another': (one) => one.read({filters: {status: ['c']}}, 'filter'),
  'a condition of the list head': (one) => one.read({filters: {...B, owner: ['me']}, filters_chosen: ['status', 'owner']}, 'filter'),
  'a search is written': (one) => one.read({search: 'coffee'}, 'search'),
  'a saved filter': (one) => one.read({saved_filter: 'f1', filters_chosen: ['status']}, 'filter'),
  'another view, its filter the same': (one) => one.read({view: {id: 'mine', type: 'table'}}, 'view'),
  'reset': (one) => one.read({search: '', filters: {}, sort: []}, 'filter'),
  'the filter of the address (Back)': async (one) => { one.host._historyQuery = {filters: {}, search: '', page: 1}; one.host._askHistoryAgain(); await settle(); },
  'the page writes the query and asks': async (one) => { one.host.query = {...one.host.query, filters: {}}; one.host.refresh('page'); await settle(); },
  'the page writes the query alone': async (one) => { one.host.query = {...one.host.query, filters: {}}; one.host._renderBulkBand(); await settle(); },
};
for (const kind of ['table', 'cards']) for (const [way, change] of Object.entries(WAYS)) {
  test(`${kind}: ${way}: the choice of all goes, and nothing is sent for the new list`, async () => {
    const one = await (await filtered({kind})).choose();
    assert.deepEqual(one.bar(), [true, '20', true], 'all 150 chosen');
    await change(one);
    assert.deepEqual(one.bar(), [false, '0', false]);
    assert.equal(one.host.markedIds.length, 0);
    if (one.cards) assert.equal(one.cards.allSelected, false);
    // The page marked anew is the page, not all.
    if (one.cards) one.cards.selected = ['1'];
    await one.mark(['1']);
    assert.equal(one.bar()[0], false);
  });
}

test('a search taken away: 50 chosen do not become 450', async () => {
  const one = await (await filtered()).choose({search: 'coffee'});
  await one.read({search: ''}, 'search');
  assert.deepEqual(one.bar(), [false, '0', false]);
});

test('sorting, another page and a read again keep the choice', async () => {
  const one = await (await filtered()).choose();
  for (const [query, reason] of [[{sort: [{key: 'title', direction: 'asc'}]}, 'sort'], [{page: 2}, 'page-change'], [{page: 1}, 'page-change']]) {
    await one.read(query, reason);
    assert.deepEqual(one.bar(), [true, '20', true], reason);
  }
  one.host.refresh('refresh');
  await settle();
  await one.press('all');
  assert.deepEqual(one.sent(), [[B, '', 150]]);
});

// 150 chosen, ten records come, the list is read again or a page turned.
for (const [name, act, kind] of [
  ['the bar', (one) => one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all', count: Number(one.host._bulkBar.getAttribute('total'))}})],
  ['a question open over 150', (one) => one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all', count: one.asked ??= 150}})],
  ['the page row', (one) => one.pagination.sfEmit('apply', {scope: 'filter', action: 'archive', total: one.pagination.total})],
  ['the band', (one) => { one.pagination.setAction('archive'); return one.host.applyBulkAction(); }],
  ['the cards', (one) => one.host._onEvent({type: 'sf-view-cards-apply', detail: {action: 'archive', scope: 'all', ids: []}, target: one.cards}), 'cards'],
]) for (const [way, turn] of [['read again', (one) => one.host.refresh('refresh')], ['another page', (one) => one.host.changeQuery({page: 2}, 'page-change')]]) {
  test(`${name}, ${way}: the number moved since all were chosen: nothing is sent, the new one is said and asked anew`, async () => {
    const one = await (await filtered({kind})).choose();
    one.store.act = () => {};
    const said = [];
    one.host.notify = (text, more) => { if (text) said.push(more?.code ?? text); };
    one.total = 160;
    turn(one);
    await settle();
    await act(one);
    await settle();
    assert.deepEqual([one.sent(), said], [[], ['total-changed']], '160 were not agreed to');
    assert.deepEqual([one.host.total, one.bar()[0], one.host._bulkBar.getAttribute('total')], [160, true, '160']);
    one.asked = 160;
    await act(one);
    await settle();
    assert.deepEqual(one.sent(), [[B, '', 160]]);
  });
}

test('the host counts another number than the view knows: it is shown and asked anew', async () => {
  const one = await (await filtered()).choose();
  one.store.act = (payload) => (payload.confirmed_total === 160 ? undefined : {answer: 'conflict', reason: 'total-changed', current_total: 160});
  await one.press('all');
  assert.deepEqual([one.sent(), one.host._bulkBar.getAttribute('total')], [[[B, '', 150]], '160']);
  await one.press('all');
  assert.deepEqual(one.sent().at(-1), [B, '', 160]);
});

test('the filter goes under the open question: what was agreed to is sent, not the list on screen', async () => {
  const one = await (await filtered()).choose();
  await one.read({filters: {}}, 'filter');
  assert.equal(one.host.total, 450);
  await one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all', count: 150}});
  await settle();
  assert.deepEqual(one.sent(), [[B, '', 150]]);
  assert.equal(one.host.total, 450, 'the number on screen is its own');
});

test('a query written past the view: every way of the action sends the query of the choice', async () => {
  for (const [name, act, kind] of [
    ['the bar', (one) => one.press('all')],
    ['the page row', (one) => one.pagination.sfEmit('apply', {scope: 'filter', action: 'archive', total: 450})],
    ['the band', (one) => one.host.applyBulkAction()],
    ['the cards', (one) => one.host._onEvent({type: 'sf-view-cards-apply', detail: {action: 'archive', scope: 'all', ids: []}, target: one.cards}), 'cards'],
  ]) {
    const one = await (await filtered({kind})).choose();
    one.pagination.setAction('archive');
    one.host.query = {...one.host.query, filters: {}};
    one.host.total = 450;
    await act(one);
    await settle();
    assert.deepEqual(one.sent(), [[B, '', 150]], name);
  }
});

test('the choice of a kind left waits for its own filter only', async () => {
  const one = await (await filtered()).choose();
  one.host._allMarkedOf = {table: one.host._keepChoice()};
  assert.equal(one.host._allMarkedOf.table.total, 150);
  one.host._takeForAll(one.host._allMarkedOf.table);
  assert.equal(one.pagination.actionForAll, true);
  one.host.query = {...one.host.query, filters: {}};
  one.host._takeForAll(one.host._allMarkedOf.table);
  assert.equal(one.pagination.actionForAll, false);
});

test('chosen by the page itself, unheard: the filter that goes takes it too', async () => {
  const one = await filtered();
  await one.read({filters: B, page: 1}, 'filter');
  await one.mark(one.page);
  one.pagination.setState({actionForAll: true});
  await one.read({filters: {}}, 'filter');
  assert.deepEqual(one.bar(), [false, '0', false]);
});

test('another list: a question left open over the one before sends nothing', async () => {
  const one = await (await filtered()).choose();
  one.host._letGo();
  await one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all', count: 150}});
  await settle();
  assert.deepEqual(one.sent(), []);
});

test('a table on its own: another filter or search ends its choice of all, sorting does not', () => {
  const Table = tableClass();
  for (const verb of ['filter-change', 'search-change', 'sort-change']) {
    const table = new Table();
    table._bulkAll = true;
    table.emitTableEvent(verb, {});
    assert.equal(table._bulkAll, verb === 'sort-change', verb);
  }
});

// The desk on Pro aef797e3: the bar is drawn with every answer, and its open «⋯»
// and the focus on its button must stay. By presses: the browser probe of this name.
test('the list read again gives the bar no new actions when they are the same', async () => {
  const one = await (await filtered()).choose();
  const {actions} = one.host._bulkBar;
  assert.ok(actions.length);
  await one.host.refresh('refresh');
  await one.read({page: 2});
  assert.equal(one.host._bulkBar.actions, actions);
  one.pagination.setAttribute('actions', 'archive:В архив,publish:Опубликовать');
  one.host._renderBulkBand();
  assert.notEqual(one.host._bulkBar.actions, actions);
});

// The desk on 819810c5: all chosen, page 2, its rows taken off: as many marks as
// before were left, and the bar went on saying all.
const pageOf = (one) => one.host.records.map((record) => String(record.id));
for (const [total, left] of [[450, 20], [21, 20]]) for (const kind of ['table', 'cards']) for (const how of ['the page', 'one row']) {
  test(`${kind}, all ${total} chosen, ${how} of page 2 taken off: it is not all any more`, async () => {
    const one = await filtered({kind});
    if (one.cards) one.store.size = 20;
    one.total = total;
    await one.read({page: 1}, 'refresh');
    await one.choose(null);
    assert.equal(one.bar()[0], true);
    await one.read({page: 2});
    await new Promise((done) => { setTimeout(done, 60); });
    await settle();
    const here = pageOf(one);
    assert.deepEqual([one.bar()[0], here.length], [true, total === 21 ? 1 : 20]);
    const off = how === 'the page' ? here : here.slice(0, 1);
    if (one.cards) for (const id of off) one.cards._setSelected(id, false);
    else if (how === 'the page') { one.table.updateRows((row) => { const next = {...row, selected: false, checked: false}; return {...next, select: one.table.getDefaultRowCell(one.table.TABLE_SELECT_COLUMN, next)}; }, 'select'); }
    else one.table.applyRowSelection(off[0], false);
    await settle();
    const marks = left + here.length - off.length;
    assert.deepEqual([one.bar(), one.host.markedIds.length], [[false, String(marks), false], marks]);
    await one.press('selection');
    const sent = one.store.asked.filter(([intent]) => intent.startsWith('bulk.'));
    assert.deepEqual([sent.length, sent[0]?.[0], sent[0]?.[1].record_ids.length, off.some((id) => sent[0]?.[1].record_ids.includes(id))], [1, 'bulk.apply_selected', marks, false]);
  });
}

// The desk on 819810c5: the board and the calendar hold their marks themselves,
// and those outlived the filter. The parts themselves: the browser probe.
for (const kind of ['board', 'calendar']) for (const [way, query, stays] of [
  ['another filter', {filters: B}], ['a search', {search: 'coffee'}], ['another view', {view: {id: 'mine', type: kind}}], ['another page', {page: 2}, true],
]) {
  test(`${kind}, two marked, ${way}: ${stays ? 'the marks stay' : 'nothing is marked, before the answer too'}`, async () => {
    const one = await filtered();
    // A list just opened: no kind has given its marks to the view yet.
    one.host._marksOf = null;
    let marks = ['1', '2'];
    const part = {localName: `sf-view-${kind}`, get selected() { return [...marks]; }, clearSelection() { marks = []; }};
    if (kind === 'board') Object.defineProperty(one.host, 'board', {configurable: true, get: () => part});
    else { const find = one.host.querySelector.bind(one.host); one.host.querySelector = (css) => (css.includes('sf-view-calendar') ? part : find(css)); }
    const asked = one.host.changeQuery(query, 'filter');
    assert.deepEqual(marks, stays ? ['1', '2'] : []);
    // Marked over the old records while the answer is on its way.
    if (!stays) marks = ['3'];
    await asked;
    await settle();
    assert.deepEqual(marks, stays ? ['1', '2'] : []);
  });
}
