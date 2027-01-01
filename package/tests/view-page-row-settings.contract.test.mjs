import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {pageCount, rowActions, rowFlag, sizesOf} from '../src/smart/view/js/page-row.js';
import {list, settle} from './fixtures/marked-list.mjs';

// SIMAI Framework retires the actions, «for all» and the page sizes of sf-pagination after
// 2027-01-31 (setting-pagination-band-to-view, value-pagination-footer-parts-to-view): they are
// the list's own work. The page row here is the real one with those parts taken away.
const GONE = ['actions', 'action', 'bulkActions', 'bulkPageCount', 'bulkCountText', 'selectedCount', 'selectedLabel', 'actionForAll', 'showActionForAll', 'pageSizes', 'showPageSize', 'pageSizeLabel',
  'actionsRegionLabel', 'clearSelectionLabel', 'setAction', 'setActionForAll', 'setPageSize', 'applyAction', 'applyBulkAction', 'askCountForAll', 'clearSelection'];
const LEFT = ['top', 'bottom', 'show-actions', 'action', 'show-action-for-all', 'action-for-all', 'selected-count', 'page-sizes', 'show-page-size', 'data-sf-view-for-all', 'data-sf-view-page-sizes'];

async function later(options) {
  const one = await list(options);
  for (const name of GONE) Object.defineProperty(one.pagination, name, {get: () => undefined, set() {}, configurable: true});
  one.table.contains = () => false;
  one.pagination.closest = () => one.host;
  one.written = () => LEFT.filter((name) => one.pagination.getAttribute(name) !== null);
  const bar = one.host._bulkBar;
  one.bar = () => ['label', 'count', 'count-text', 'page-count', 'total', 'all-selected'].map((name) => bar.getAttribute(name));
  return one;
}

test('marks, all under the filter, the action and the cross need nothing of the page row', async () => {
  const one = await later({row: {'actions-region-label': 'Выбранные', actions: 'archive:В архив|purge:Стереть::danger,disabled'}});
  await one.mark(['1', '2']);
  assert.deepEqual(one.bar(), ['Выбранные', '2', 'Отмечено: 2', '20', '22', null]);
  assert.deepEqual(one.host._bulkBar.actions.map(({id, text, status, disabled, confirm}) => [id, text, status, disabled, confirm]),
    [['archive', 'В архив', '', false, false], ['purge', 'Стереть', 'danger', true, false]]);
  await one.press('selection');
  assert.equal(one.store.asked.at(-1)[0], 'bulk.apply_selected');
  await one.mark(one.page);
  one.host._setBulkForAll(true);
  assert.deepEqual(one.bar(), ['Выбранные', '20', null, '20', '22', '']);
  await one.press('all');
  assert.deepEqual(one.store.asked.at(-1), ['bulk.apply_under_filter', {action_id: 'archive', filters: {}, confirmed_total: 22}]);
  one.host._clearMarks();
  await settle();
  assert.deepEqual([one.bar(), one.host._forAll], [['Выбранные', '0', null, '20', '22', null], false]);
  assert.deepEqual(one.written(), []);
});

test('the bar nobody named keeps the name the page row gave it, and with no page row its own', async () => {
  const one = await later();
  await one.mark(['1']);
  assert.equal(one.bar()[0], 'Actions for the selected');
  const words = (language) => JSON.parse(readFileSync(new URL(`../src/smart/view/lang/${language}.json`, import.meta.url), 'utf8')).runtime['actions-region-label'];
  assert.deepEqual([words('en'), words('ru')], ['Actions for the selected', 'Действия с отмеченными']);
  one.host._bulkBar.removeAttribute('label');
  Object.defineProperty(one.host, 'pagination', {value: null, configurable: true});
  one.host._bulkActions = [{id: 'archive', label: 'Archive'}];
  one.host._renderBulkBar(['1']);
  assert.equal(one.bar()[0], null);
});

test('another number of marks takes «all» back', async () => {
  const one = await later();
  await one.mark(one.page);
  one.host._setBulkForAll(true);
  one.host._countMarks(20);
  assert.equal(one.host._forAll, true, 'the same number');
  one.host._countMarks(19);
  assert.equal(one.host._forAll, false);
});

test('a list without its number asks for it when the whole page is marked, and when all are chosen', async () => {
  for (const [name, act] of [['the page is marked', (one) => one.mark(one.page)], ['all are chosen', async (one) => { one.host._setBulkForAll(true); await settle(); }]]) {
    const one = await later();
    const asked = [];
    one.host.count = async (reason) => { asked.push(reason); };
    one.pagination.setState({countKnown: false, canCount: true, total: 0});
    await one.mark(['1']);
    assert.deepEqual(asked, [], `${name}: one row is not the page`);
    await act(one);
    assert.deepEqual(asked, ['action-for-all'], name);
  }
});

test('the sizes offered: the page row\'s own, else the view\'s, and every size the list was read by', async () => {
  const one = await later();
  assert.deepEqual([...one.host._pageSizes], [10, 20, 50, 100]);
  one.host._setPageSize(15);
  await settle();
  assert.deepEqual([one.host.query.per_page, one.host.query.page, one.pagination.pageSize, [...one.host._pageSizes]], [15, 1, 15, [10, 15, 20, 50, 100]]);
  one.host._setPageSize(50);
  await settle();
  assert.deepEqual([...one.host._pageSizes], [10, 15, 20, 50, 100], 'the one before stays');
  const own = await later({row: {'page-sizes': '40,20'}});
  assert.deepEqual([...own.host._pageSizes], [40, 20], 'as the page wrote them');
  assert.deepEqual(own.written(), ['page-sizes']);
});

test('a page that calls its page row is heard until the names go', async () => {
  const one = await list();
  one.table.contains = () => false;
  one.pagination.closest = () => one.host;
  await one.mark(['1']);
  one.pagination.setActionForAll(true);
  assert.equal(one.host._forAll, true);
  one.pagination.setPageSize(50);
  await settle();
  assert.deepEqual([one.host.query.per_page, one.host._pageSizes.includes(50)], [50, true]);
  one.pagination.clearSelection();
  await settle();
  assert.deepEqual([[...one.host.markedIds], one.host._forAll], [[], false]);
});

// Until 2027-01-31 a page may listen for «for all» on its page row and read the number and
// the choice there. `answer` is that page: it hears the row before the view does.
async function listened(options, answer = () => {}) {
  const one = await list(options);
  const tell = one.pagination.sfEmit;
  one.heard = [];
  one.pagination.sfEmit = (verb, detail) => {
    if (verb === 'action-for-all-change') {
      one.heard.push(detail);
      if (one.heard.length > 20) throw new Error('the page and the view answer each other for ever');
      answer(one, detail['action-for-all']);
    }
    tell(verb, detail);
  };
  one.row = () => [one.pagination.selectedCount, one.pagination.actionForAll, one.host._forAll];
  one.said = () => one.heard.splice(0).map((detail) => detail['action-for-all']);
  return one;
}

for (const kind of ['table', 'cards']) {
  test(`${kind}: the page row says «for all» once and keeps the number and the choice`, async () => {
    const one = await listened({kind});
    const mark = async (ids) => {
      if (kind === 'table') return one.mark(ids);
      one.cards.setSelected?.(ids);
      one.host._noteMarks(one.page, ids);
      one.host._countMarks(ids.length);
      return settle();
    };
    await mark(['1', '2']);
    assert.deepEqual([one.row(), one.said()], [[2, false, false], []]);
    await mark(one.page);
    one.host._setBulkForAll(true);
    assert.deepEqual([one.row(), one.heard], [[20, true, true], [{previous: false, 'action-for-all': true}]]);
    await settle();
    one.said();
    one.host._setBulkForAll(true);
    assert.deepEqual(one.said(), [], 'said already');
    one.host._setBulkForAll(false);
    assert.deepEqual([one.row().slice(1), one.heard], [[false, false], [{previous: true, 'action-for-all': false}]]);
    one.said();
    one.host._setBulkForAll(true);
    await settle();
    one.said();
    one.host._clearMarks();
    await settle();
    assert.deepEqual([one.row(), one.said()], [[0, false, false], [false]], 'the cross');
  });
}

test('a row taken off under «all» is said once, with the number left', async () => {
  const one = await listened();
  await one.mark(one.page);
  one.host._setBulkForAll(true);
  one.said();
  one.table.updateRows((row) => (String(row.id) === '3' ? {...row, selected: false, checked: false} : row), 'select');
  await settle();
  one.host._onEvent({type: 'sf-view-table-select', detail: {ids: one.page.filter((id) => id !== '3')}, target: one.table, currentTarget: null});
  assert.deepEqual([one.row(), one.said()], [[19, false, false], [false]]);
});

test('what the list ends by itself is kept on the page row without an event, as before', async () => {
  const ends = {
    'the choice dropped by the page': (one) => one.host.clearSelection(),
    'another filter': (one) => one.read({filters: {title: 'x'}}, 'filter'),
    'a number refused': async (one) => { one.host._raise = async () => ({answer: 'refused'}); await one.host.count('action-for-all'); },
  };
  for (const [name, end] of Object.entries(ends)) {
    const one = await listened();
    await one.mark(one.page);
    one.host._setBulkForAll(true);
    one.said();
    await end(one);
    await settle();
    assert.deepEqual([one.row().slice(1), one.said()], [[false, false], []], name);
    if (name !== 'a number refused') assert.equal(one.pagination.selectedCount, 0, name);
  }
});

test('a page that answers with a choice of its own has the last word, and nobody goes round', async () => {
  const no = await listened({}, (one, all) => { if (all) one.pagination.setActionForAll(false); });
  await no.mark(no.page);
  no.host._setBulkForAll(true);
  await settle();
  assert.deepEqual([no.row(), no.said()], [[20, false, false], [true, false]]);
  const cards = await listened({kind: 'cards'}, (one, all) => { if (all) one.pagination.setActionForAll(false); });
  const marked = [];
  cards.cards.selectAll = (on) => { marked.push(on); };
  cards.host._setBulkForAll(true);
  assert.deepEqual([cards.row().slice(1), cards.said(), marked], [[false, false], [true, false], []], 'the cards are not marked after it');
});

// A page that chooses «all» again as it hears that it ended, and two ends of it.
async function choosesAgain() {
  const yes = await listened({}, (one, all) => { if (!all) one.pagination.setActionForAll(true); });
  await yes.mark(yes.page);
  yes.host._setBulkForAll(true);
  yes.said();
  return {row: yes.row, said: yes.said, ends: [() => yes.host._setBulkForAll(false), () => yes.host._countMarks(19)]};
}

test('a page that chooses «all» again as it hears that it ended has the choice and the number right', async () => {
  const {row, ends} = await choosesAgain();
  const rows = ends.map((end) => { end(); return row(); });
  assert.deepEqual(rows, [[20, true, true], [19, true, true]], 'and another number under «all»');
});

// Since 56d66a04 the end of «all» is said twice where the page chooses it again as it hears of it. Left in
// view 1.31.0 (a page's own answer on the former page row, until 2027-01-31); mended on fix/view-for-all-said-once.
test('a page that chooses «all» again as it hears that it ended is told of the end once', {todo: 'the end of «all» is said twice; fix/view-for-all-said-once'}, async () => {
  const {said, ends} = await choosesAgain();
  assert.deepEqual(ends.map((end) => { end(); return said(); }), [[false, true], [false, true]]);
});

test('a page that chooses «all» on its page row is not told twice, and the number is asked for once', async () => {
  const one = await listened();
  const asked = [];
  one.host.count = async (reason) => { asked.push(reason); };
  one.pagination.setState({countKnown: false, canCount: true, total: 0});
  await one.mark(['1']);
  one.pagination.setActionForAll(true);
  await settle();
  assert.deepEqual([one.row(), one.said(), asked], [[1, true, true], [true], ['action-for-all']]);
  one.pagination.setState({counting: false});
  one.pagination.setActionForAll(false);
  one.host._setBulkForAll(true);
  await settle();
  assert.deepEqual([one.said(), asked], [[false, true], ['action-for-all', 'action-for-all']]);
});

test('a page row put in the place of another gets the number and the choice', async () => {
  const one = await listened();
  await one.mark(one.page);
  one.host._setBulkForAll(true);
  one.said();
  one.pagination.removeAttribute('selected-count');
  one.pagination.removeAttribute('action-for-all');
  one.host._marksCounted = {row: null, count: 20};
  one.host._countMarks(20);
  assert.deepEqual([one.row(), one.said()], [[20, true, true], []]);
});

test('what is read of the page row\'s markup', () => {
  const row = (attributes) => ({getAttribute: (name) => attributes[name] ?? null});
  assert.deepEqual(rowActions(row({actions: ' a:Go: now | b | :Name |c:C::Disabled, danger|'})).map(({id, text, disabled, danger}) => [id, text, disabled, danger]),
    [['a', 'Go: now', false, false], ['b', 'b', false, false], ['action-3', 'Name', false, false], ['c', 'C', true, true]]);
  assert.deepEqual([rowActions(row({})), rowActions(null)], [[], []]);
  assert.deepEqual(['', 'true', 'False', 'no', undefined].map((value) => rowFlag(row({x: value}), 'x', 'else')), [true, true, false, false, 'else']);
  assert.deepEqual([sizesOf('10, 20.5 -1 x,50'), sizesOf(null)], [[10, 50], []]);
  assert.deepEqual([{pageSize: 20, total: 22, current: 2}, {pageSize: 20, total: 0, current: 1, countKnown: false}, {pageSize: 20, total: 22, current: 2, totalExact: false}, {}, undefined].map(pageCount), [2, 20, 20, undefined, undefined]);
});
