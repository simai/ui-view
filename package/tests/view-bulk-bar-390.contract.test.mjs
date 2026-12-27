import assert from 'node:assert/strict';
import test from 'node:test';
import * as barActions from '../src/smart/bulk-actions/js/actions.js';
import * as cardParts from '../src/smart/view-cards/js/cards.js';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';
import {loadPagination} from './fixtures/pagination-harness.mjs';
import {connect, DataView, json, tick} from './fixtures/view-harness.mjs';

// Larena, 2026-12-27, a list of 22 records by 20, the host's count word
// «Отмечено:» (selected-label): after «Выбрать все 22» the bar read
// «Отмечено: 20», and after the archive of all «Отмечено: 0» stood with the
// button over an empty list. The Framework's own pagination and bar and the
// real table under the real sf-view; on screen:
// tests/browser/view-bulk-bar-390.browser.mjs.
const Bar = fromSource('src/smart/bulk-actions/index.js', 'SfBulkActions', {...barActions});
const Table = tableClass();
const {SfPagination} = await loadPagination();
const Cards = fromSource('src/smart/view-cards/index.js', 'SfViewCards', {...cardParts});
globalThis.SF = {...globalThis.SF, notify: () => ({close() {}}), Preferences: {read: () => null, write() {}, subscribe: () => () => {}}};
const settle = async () => { for (let turn = 0; turn < 40; turn += 1) await tick(); };

async function list({label = 'Отмечено:', total = 22, size = 20, place = 'row', answers = {answer: 'applied'}, kind = 'table'} = {}) {
  const host = new DataView();
  if (kind === 'cards') host.setAttribute('layout', 'cards');
  connect(host);
  // The footer needs the page's DOM and says nothing of the bar.
  host._drawFooter = () => {};
  const pagination = new SfPagination({...(label ? {'selected-label': label} : {}), actions: 'archive:В архив', 'page-size': String(size)});
  Object.assign(pagination, {isConnected: true, matches: (name) => name === 'sf-pagination',
    sfEmit: (verb, detail) => host._onEvent({type: `sf-pagination-${verb}`, detail, target: pagination, currentTarget: null})});
  const setState = pagination.setState.bind(pagination);
  pagination.setState = (state) => {
    const before = pagination.getAttribute('selected-count');
    setState(state);
    const after = pagination.getAttribute('selected-count');
    if (before !== after) pagination.attributeChangedCallback('selected-count', before, after);
  };
  const table = new Table();
  Object.assign(table, {_isMounted: true, matches: (name) => name === 'sf-view-table', closest: () => host, toggleAttribute() {},
    onEmit: (verb, detail) => host._onEvent({type: `sf-view-table-${verb}`, detail, target: table, currentTarget: null})});
  // The table tells of its marks after it has drawn.
  const set = table.set.bind(table);
  table.set = (...change) => { const done = set(...change); queueMicrotask(() => table.syncSelectionPort()); return done; };
  Object.defineProperty(host, 'table', {configurable: true, value: table});
  Object.defineProperty(host, 'pagination', {configurable: true, value: pagination});

  // The gallery stands in the content slot beside the table.
  const cards = kind === 'cards' ? new Cards() : null;
  if (cards) {
    Object.assign(cards, {localName: 'sf-view-cards', closest: () => cards, _say() {}, word: (key) => key, parseJsonAttribute: (_name, fallback) => fallback,
      toggleAttribute: (name, on) => (on ? cards.setAttribute(name, '') : cards.removeAttribute(name)),
      onEmit: (verb, detail) => host._onEvent({type: `sf-view-cards-${verb}`, detail, target: cards, currentTarget: null})});
    const query = host.querySelector.bind(host);
    host.querySelector = (selector) => (selector.includes('sf-view-cards') ? cards : query(selector));
  }

  const store = {ids: Array.from({length: total}, (_, index) => String(index + 1)), exact: true, asked: [], act: () => {}};
  host.setHostPort({version: '1.18.0', capabilities: ['row-actions', 'bulk-under-filter'], raise: async (intent, payload) => {
    if (intent === 'query.change') {
      const page = Number(payload.query.page) || 1;
      return {answer: 'applied', sequence: payload.sequence, data: {total: store.ids.length, total_exact: store.exact, columns: [{key: 'title', role: 'title'}],
        records: store.ids.slice((page - 1) * size, page * size).map((id) => ({id, revision: '1', title: `Запись ${id}`, actions: []}))}};
    }
    store.asked.push([intent, payload]);
    store.act(payload);
    return answers;
  }});
  await settle();

  const bar = new Bar();
  const results = [];
  Object.assign(bar, {sfWord: (key, {count} = {}) => (count === undefined ? key : `${key} ${count}`), say() {},
    sfHostState() {}, hasSlotContent: () => false, getRootClass: () => '', getPropsContext: () => ({}), createTemplateContext: (context) => context, result: (one) => { results.push(one.ok); }});
  Object.defineProperty(bar, 'actionList', {get: () => bar.actions});
  bar.setAttribute('place', place);
  host._bulkBar = bar;
  host._placeBulkBar = () => {};
  host._renderBulkBand = () => host._renderBulkBar({pagination, selected: host._bulkIds(), actions: pagination.actions});
  const mark = async (ids) => {
    const on = new Set(ids);
    table.updateRows((row) => {
      if (!on.has(String(row.id))) return row;
      const chosen = {...row, selected: true, checked: true};
      return {...chosen, select: table.getDefaultRowCell(table.TABLE_SELECT_COLUMN, chosen)};
    }, 'select');
    await settle();
  };
  // What the bar draws: whether it stands, its count line and its offer.
  const said = () => {
    const {shown, countText, offer} = bar.templateContext();
    return {shown, words: shown ? countText : '', offer: offer?.text ?? '', marks: host.markedIds.length};
  };
  const press = async (scope) => { await host._onBulkBarAction({detail: {id: 'archive', scope}}); await settle(); };
  const read = async (query = {}) => { host.changeQuery(query, 'page'); await settle(); };
  return {host, table, cards, pagination, store, results, mark, said, press, read, page: Array.from({length: size}, (_, index) => String(index + 1))};
}

for (const [label, page, some] of [['Отмечено:', 'Отмечено: 20', 'Отмечено: 3'], ['', 'count-text 20', 'count-text 3']]) {
  test(`the page and all under the filter are said apart (${label || 'no word of the host'})`, async () => {
    const one = await list({label});
    await one.mark(['1', '2', '3']);
    assert.equal(one.said().words, some);
    await one.mark(one.page);
    assert.deepEqual(one.said(), {shown: true, words: page, offer: 'select-all-text 22', marks: 20});
    one.host._setBulkForAll(true);
    await settle();
    assert.deepEqual(one.said(), {shown: true, words: 'all-text 22', offer: 'clear-text', marks: 20}, 'all: the bar\'s own words with the number of all');
    one.host._setBulkForAll(false);
    await settle();
    assert.equal(one.said().words, page, 'back to the page');
  });
}

for (const place of ['row', 'dock']) {
  test(`all archived: nothing is marked and the number done is what was confirmed (${place})`, async () => {
    const one = await list({place});
    await one.mark(one.page);
    one.host._setBulkForAll(true);
    one.store.act = () => { one.store.ids = []; };
    await one.press('all');
    assert.deepEqual(one.store.asked.map(([intent, payload]) => [intent, payload.confirmed_total]), [['bulk.apply_under_filter', 22]]);
    assert.deepEqual([one.said().shown, one.said().marks], [false, 0]);
    assert.deepEqual(one.results, [22]);
  });
}

test('the marked rows archived, others left: their marks go, the marks of rows still there stay', async () => {
  const one = await list();
  await one.mark(['1', '2', '3']);
  one.store.act = () => { one.store.ids = one.store.ids.filter((id) => !['1', '2'].includes(id)); };
  await one.press('selection');
  assert.deepEqual([...one.host.markedIds].map(String), ['3']);
  assert.deepEqual(one.said(), {shown: true, words: 'Отмечено: 1', offer: '', marks: 1});
});

test('an action that leaves the rows keeps every mark (C441), those of another page too', async () => {
  const one = await list();
  await one.mark(['1', '2']);
  await one.read({page: 2});
  assert.equal(one.said().marks, 2);
  await one.press('selection');
  assert.deepEqual(one.said(), {shown: true, words: 'Отмечено: 2', offer: '', marks: 2}, 'not on this page, and the number is as it was');
});

test('a list emptied later, by an action done in the background, holds no marks', async () => {
  const one = await list();
  await one.mark(one.page);
  one.host._setBulkForAll(true);
  await one.press('all');
  assert.equal(one.said().marks, 20, 'the first read still has the rows');
  one.store.ids = [];
  await one.read({page: 1});
  assert.deepEqual([one.said().shown, one.said().marks], [false, 0]);
});

test('the cards, all archived: no card is marked, nor any that comes to the list later', async () => {
  const one = await list({kind: 'cards', total: 30, size: 24});
  for (const id of one.page) one.cards._setSelected(id, true);
  await settle();
  assert.deepEqual(one.said(), {shown: true, words: 'Отмечено: 24', offer: 'select-all-text 30', marks: 24});
  one.host._setBulkForAll(true);
  await settle();
  assert.deepEqual([one.cards.allSelected, one.said().words], [true, 'all-text 30']);
  one.store.act = () => { one.store.ids = []; };
  await one.press('all');
  assert.deepEqual([one.cards.selected, one.cards.allSelected, one.said().shown, one.said().marks], [[], false, false, 0]);
  assert.deepEqual(one.results, [30]);
  one.store.ids = ['91'];
  await one.read({page: 1});
  assert.deepEqual([one.cards.selected, one.cards.allSelected, one.said().shown], [[], false, false]);
});

test('the cards, some archived: their marks go, the marks of cards still there and of another page stay', async () => {
  const one = await list({kind: 'cards', total: 30, size: 24});
  for (const id of ['1', '2', '3']) one.cards._setSelected(id, true);
  await one.read({page: 2});
  one.cards._setSelected('30', true);
  await settle();
  assert.equal(one.said().marks, 4, 'kept over the pages');
  one.store.act = () => { one.store.ids = one.store.ids.filter((id) => !['1', '2'].includes(id)); };
  await one.host._action({action_id: 'archive', record_ids: ['1', '2']});
  await settle();
  assert.deepEqual([[...one.cards.selected].sort(), one.said().words, one.said().marks], [['3', '30'], 'Отмечено: 2', 2]);
});

test('an estimated number takes no marks', async () => {
  const one = await list();
  await one.mark(['1', '2']);
  one.store.exact = false;
  one.store.act = () => { one.store.ids = one.store.ids.slice(5); };
  await one.press('selection');
  assert.equal(one.said().marks, 2);
});

test('a refused action takes no marks', async () => {
  const one = await list({answers: {answer: 'refused', reason: 'action-not-allowed'}});
  await one.mark(['1', '2']);
  await one.press('selection');
  one.store.ids = one.store.ids.slice(2);
  await one.read({page: 1});
  assert.equal(one.said().marks, 2, 'the rows went by another hand, as before');
});

test('sf-view 1.56.6 is a patch, journalled', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((entry) => entry.version === '1.56.6')?.kind, 'patch');
  for (const one of [component['x-registry'], json('src/smart/view/smart.manifest.json')]) assert.ok(one.compatibility.migrations.some((entry) => entry.from === '1.56.5' && entry.to === '1.56.6'));
});
