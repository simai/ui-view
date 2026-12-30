import assert from 'node:assert/strict';
import test from 'node:test';
import {list, settle} from './fixtures/marked-list.mjs';

// 2026-12-30, found in Pro and here: a page marked whole marked the rows drawn after
// it too. Another filter, page or order, and rows nobody had marked stood ticked; an
// action went to them. A mark is of the record, by its id, not of a place in the list.
const ids = (from, to) => Array.from({length: to - from + 1}, (_, index) => String(from + index));
const PAGE = ids(1, 20);
const plain = (value) => JSON.parse(JSON.stringify(value));

async function marked(by, kind = 'table') {
  const one = await list({total: 60, kind});
  one.table.contains = () => false;
  one.pagination.closest = () => one.host;
  const {raise} = one.host.hostPort;
  const all = [...one.store.ids];
  one.host.setHostPort({...one.host.hostPort, raise: (intent, payload) => {
    if (intent === 'query.change') {
      const {filters, search, sort} = payload.query;
      const found = Object.keys(filters ?? {}).length || search ? all.slice(30) : [...all];
      one.store.ids = sort?.length ? found.reverse() : found;
    }
    return raise(intent, payload);
  }});
  await settle();
  one.drawn = () => one.table.getTableData().rows.map((row) => row.id);
  one.ticked = () => one.table.getSelectedRecordIds();
  one.sent = async () => { await one.press('selection'); return one.store.asked.filter(([intent]) => intent.startsWith('bulk.')).map(([, payload]) => payload.record_ids); };
  one.box = async (checked) => { one.table.TABLE_SELECT_COLUMN.component.props['@change']({target: {checked}}); await settle(); };
  if (by === 'the box of the page') await one.box(true);
  else if (by === 'three rows') { await one.mark(['1', '2', '3']); return one; }
  else await one.mark(PAGE);
  assert.deepEqual(plain([one.host.markedIds, one.table.getSelectedRecordIds()]), [PAGE, PAGE]);
  return one;
}

for (const by of ['the box of the page', 'row by row']) {
  for (const [name, query, reason] of [['a filter', {filters: {status: ['b']}}, 'filter'], ['a search', {search: 'coffee'}, 'search']]) {
    test(`${by}, then ${name}: the new rows are not marked and nothing goes to them`, async () => {
      const one = await marked(by);
      await one.read(query, reason);
      assert.deepEqual(plain(one.drawn()), ids(31, 50));
      assert.deepEqual(plain([one.ticked(), one.host.markedIds]), [[], []]);
      assert.deepEqual(plain(await one.sent()), []);
    });
  }

  for (const [name, query, reason, shown] of [['another page', {page: 2}, 'page-change', ids(21, 40)],
    ['another order', {sort: [{key: 'title', direction: 'desc'}]}, 'sort', ids(41, 60).reverse()]]) {
    test(`${by}, then ${name}: the new rows are not marked, the marks stay on their records`, async () => {
      const one = await marked(by);
      await one.read(query, reason);
      assert.deepEqual(plain(one.drawn()), shown);
      assert.deepEqual(plain([one.ticked(), one.host.markedIds]), [[], PAGE]);
      one.table.applyRowSelection(shown[0], true);
      await settle();
      assert.deepEqual(plain(await one.sent()), [[...PAGE, shown[0]]], 'one more marked is one more');
      await one.read({page: 1, sort: []}, 'sort');
      assert.deepEqual(plain(one.ticked()), PAGE, 'back: its own marks');
    });
  }

  test(`${by}, then «Показать ещё»: the rows added are not marked`, async () => {
    const one = await marked(by);
    await one.read({page: 2}, 'show-more');
    assert.deepEqual(plain([one.drawn(), one.ticked(), one.host.markedIds]), [ids(1, 40), PAGE, PAGE]);
  });
}

test('all under the filter chosen: the rows of another page come marked, and the choice stays', async () => {
  const one = await marked('the box of the page');
  one.host._setBulkForAll(true);
  await one.read({page: 2}, 'page-change');
  assert.deepEqual(plain([one.ticked(), one.pagination.actionForAll]), [ids(21, 40), true]);
  await one.read({page: 3}, 'show-more');
  assert.deepEqual(plain(one.ticked()), ids(21, 60));
  await one.read({filters: {status: ['b']}}, 'filter');
  assert.deepEqual(plain([one.ticked(), one.host.markedIds, one.pagination.actionForAll]), [[], [], false]);
});

test('the box of the page marks and clears as before', async () => {
  const one = await marked('the box of the page');
  assert.equal(one.table.state.settingsChecked, true);
  await one.box(false);
  assert.deepEqual(plain([one.ticked(), one.host.markedIds]), [[], []]);
});

// The rule, 2026-12-30: another filter, saved filter, search or view leaves nothing
// marked, by whatever it was marked, and nothing comes back with the filter before.
for (const by of ['the box of the page', 'three rows']) {
  for (const [name, query, reason] of [['a filter', {filters: {status: ['b']}}, 'filter'], ['a saved filter of the same conditions', {saved_filter: 'f1'}, 'filter'],
    ['a search', {search: 'coffee'}, 'search'], ['another view of the same filter', {view: {id: 'mine', type: 'table'}}, 'view']]) {
    test(`${by}, then ${name}: nothing is marked, the bar is empty, nothing comes back`, async () => {
      const one = await marked(by);
      const before = plain(one.host.query);
      const empty = (when) => assert.deepEqual(plain([one.ticked(), one.host.markedIds, one.pagination.actionForAll, one.host._bulkBar.getAttribute('count')]), [[], [], false, '0'], when);
      const asked = one.host.changeQuery(query, reason);
      empty('at once, before the answer');
      await asked;
      await settle();
      empty('with the answer');
      await one.read({filters: {}, search: '', saved_filter: null, view: before.view ?? null}, 'filter');
      empty('the filter before is back');
      assert.deepEqual(plain(await one.sent()), []);
    });
  }
}

test('the marks of a kind left go with the filter too', async () => {
  const one = await marked('three rows');
  one.host._marksOf.board = {key: one.host._markKey(), ids: new Map([['5', '5']])};
  await one.read({filters: {status: ['b']}}, 'filter');
  await one.read({filters: {}}, 'filter');
  assert.equal(one.host._marksOf?.board?.ids?.size ?? 0, 0);
});

for (const [name, query] of [['a filter', {filters: {status: ['b']}}], ['a search', {search: 'coffee'}]]) {
  test(`${name}: a row marked over the old rows while the answer is on its way goes with them`, async () => {
    const one = await marked('three rows');
    const asked = one.host.changeQuery(query, 'filter');
    one.table.applyRowSelection('7', true);
    assert.deepEqual(plain(one.host.markedIds), ['7']);
    await asked;
    await settle();
    assert.deepEqual(plain([one.ticked(), one.host.markedIds, one.host._bulkBar.getAttribute('count')]), [[], [], '0']);
    assert.deepEqual(plain(await one.sent()), []);
  });
}

test('another view is asked for: nothing is marked at once, before it answers', async () => {
  const one = await marked('three rows');
  const {raise} = one.host.hostPort;
  one.host.hostPort.raise = (intent, payload) => (intent === 'view.open' ? new Promise(() => {}) : raise(intent, payload));
  one.host.hostPort.capabilities = [...one.host.hostPort.capabilities, 'saved-views'];
  one.host._raise('view.open', {key: 'mine'});
  await settle();
  assert.deepEqual(plain([one.ticked(), one.host.markedIds]), [[], []]);
});
