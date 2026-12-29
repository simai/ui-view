import assert from 'node:assert/strict';
import test from 'node:test';
import {list, settle} from './fixtures/marked-list.mjs';
import {json} from './fixtures/view-harness.mjs';

// The desk, 2026-12-27 (O1): the marks are kept over the pages and the bar
// counts them, but an action over marks of two pages never reached the host:
// the view looked for the records on the page shown and refused it itself.
// simai.dataview-port, bulk.apply_selected: every record with «the revision
// the browser last saw». By real presses: tests/browser/view-marks-over-pages.browser.mjs.
const sent = (one) => one.store.asked.filter(([intent]) => intent === 'bulk.apply_selected').map(([, payload]) => [payload.record_ids, payload.revisions]);
const remove = (one, ids) => { one.store.act = () => { one.store.ids = one.store.ids.filter((id) => !ids.includes(id)); }; };
const refusals = (one) => {
  const seen = [];
  const show = one.host._showAnswer.bind(one.host);
  one.host._showAnswer = (intent, answer, more) => { if (answer.answer !== 'applied') seen.push(answer.reason ?? answer.answer); return show(intent, answer, more); };
  return seen;
};
async function twoPages(options = {}) {
  const one = await list({total: 60, ...options});
  const mark = one.cards
    ? async (ids) => { for (const id of ids) one.cards._setSelected(id, true); await settle(); }
    : one.mark;
  await mark(['1', '2', '3']);
  await one.read({page: 2});
  const own = one.cards ? '30' : '21';
  await mark([own]);
  assert.deepEqual([one.host.query.page, one.said().marks], [2, 4]);
  return {...one, own, refused: refusals(one)};
}

for (const kind of ['table', 'cards']) {
  const size = kind === 'cards' ? 24 : 20;
  test(`${kind}: the action goes to the host with every marked record and the revision last seen`, async () => {
    const one = await twoPages({kind, size});
    remove(one, ['1', '2', '3', one.own]);
    await one.press('selection');
    assert.deepEqual(sent(one), [[['1', '2', '3', one.own], {1: '1', 2: '1', 3: '1', [one.own]: '1'}]]);
    assert.deepEqual([one.refused, one.results, one.said().marks, one.said().shown], [[], [4], 0, false]);
  });

  test(`${kind}: a refusal keeps every mark and names the records of the other page`, async () => {
    const one = await twoPages({kind, size});
    const failed = [];
    one.host._bulkBar.result = (given) => failed.push(...(given.failed ?? []));
    one.store.act = () => ({answer: 'conflict', conflicts: [{id: '2', current_revision: '7'}]});
    await one.press('selection');
    assert.equal(one.said().marks, 4);
    assert.deepEqual(failed.map((entry) => entry.text), ['1', '2', '3', one.own].map((id) => `Запись ${id}`));
    assert.notEqual(failed[1].reason, failed[0].reason, 'the stale one says so');
  });
}

test('a page read again gives the newer revision; without it the older one goes, for the host to refuse', async () => {
  const one = await twoPages();
  one.store.revisions.set('1', '9');
  await one.press('selection');
  assert.equal(sent(one)[0][1]['1'], '1', 'never seen: not made up');
  await one.read({page: 1});
  await one.read({page: 2});
  await one.press('selection');
  assert.equal(sent(one)[1][1]['1'], '9');
});

test('a host that answers with the records gives the revision of a row not shown', async () => {
  const one = await twoPages();
  one.store.act = (payload) => {
    for (const id of payload.record_ids) one.store.revisions.set(id, '2');
    return {answer: 'applied', data: {records: payload.record_ids.map((id) => ({id, revision: '2'}))}};
  };
  await one.press('selection');
  await one.press('selection');
  assert.deepEqual(sent(one)[1][1], {1: '2', 2: '2', 3: '2', 21: '2'});
  assert.equal(one.said().marks, 4, 'C441');
});

test('«Показать ещё»: the marks of both parts go, also when the list is read anew', async () => {
  const one = await list({total: 60});
  await one.mark(['1']);
  await one.read({page: 2}, 'show-more');
  await one.mark(['1', '21']);
  assert.equal(one.host.records.length, 40);
  await one.press('selection');
  await one.press('selection');
  assert.deepEqual(sent(one).map(([ids]) => ids), [['1', '21'], ['1', '21']]);
});

test('another filter or search has no marks of the one before to send', async () => {
  const one = await twoPages();
  await one.read({filters: {status: 'open'}}, 'filter');
  assert.deepEqual([one.said().marks, one.said().shown], [0, false]);
  await one.press('selection');
  assert.deepEqual(sent(one), []);
});

test('a record the browser never saw is not sent', async () => {
  const one = await twoPages();
  await one.host._action({action_id: 'archive', record_ids: ['1', '59']}, {selectedBulk: true});
  assert.deepEqual([sent(one), one.refused], [[], ['action-not-allowed']]);
});

test('a row\'s own action is asked of the page shown, as before', async () => {
  const one = await twoPages();
  await one.host._action({action_id: 'archive', record_ids: ['1']});
  assert.deepEqual([one.store.asked, one.refused], [[], ['action-not-allowed']]);
});

test('another list in the same place takes nothing seen of the one before', async () => {
  const one = await twoPages();
  one.host._askPortAgain();
  await one.host._action({action_id: 'archive', record_ids: ['1', '2']}, {selectedBulk: true});
  assert.deepEqual(sent(one), []);
});

test('a tree: a marked node of a level not held any more goes too', async () => {
  const node = (id, more = {}) => ({id, revision: `r-${id}`, title: `Узел ${id}`, actions: [], ...more});
  let roots = [node('a'), node('b')];
  const one = await list({tree: () => ({records: roots, tree: {mode: 'tree', parent: null, has_next: false}, columns: [{key: 'title', role: 'title'}]})});
  assert.equal(one.host.treeMode, 'tree');
  one.host._noteMarks([], ['a', 'b']);
  roots = [node('b')];
  await one.host.refresh('retry');
  await settle();
  await one.press('selection');
  assert.deepEqual(sent(one), [[['a', 'b'], {a: 'r-a', b: 'r-b'}]]);
});

// N1 and a part of the marked taken out: the number says how many went, not which.
test('some of the marked went: all stay counted until the pages tell which, then those go', async () => {
  const one = await twoPages();
  remove(one, ['1', '2']);
  await one.press('selection');
  assert.equal(one.said().marks, 4, 'two went, four are unseen or shown: not known which');
  one.store.act = () => {};
  await one.read({page: 1});
  assert.deepEqual([[...one.host.markedIds], one.said().words], [['3', '21'], 'Отмечено: 2']);
});

test('all under the filter, some went: once the whole list is on the page, the marks of the gone go', async () => {
  const one = await list({total: 22});
  await one.mark(['1', '2', '3']);
  await one.read({page: 2});
  await one.mark(['21']);
  one.host._setBulkForAll(true);
  remove(one, ['1', '2']);
  await one.press('all');
  assert.equal(one.said().marks, 4);
  await one.read({page: 1});
  assert.deepEqual([[...one.host.markedIds], one.said().words], [['3', '21'], 'Отмечено: 2']);
});

test('all under the filter, some went, more pages: the bar says the number of all, and no mark goes on a guess', async () => {
  const one = await twoPages();
  one.host._setBulkForAll(true);
  remove(one, ['50', '51']);
  await one.press('all');
  await new Promise((done) => { setTimeout(done, 60); });
  assert.equal(one.said().words, 'all-text 58');
  await one.read({page: 3});
  await one.read({page: 2});
  assert.equal(one.said().marks, 4, 'the rows gone were others');
});

// C441; the desk, 2026-12-27 (1.56.6 to 1.56.8): the number fell by as many as
// were marked and not shown, and the marks of rows still there went.
for (const kind of ['table', 'cards']) for (const [name, gone] of [['others', ['51', '52', '53']], ['one of the marked and others', ['3', '51', '52', '53']]]) {
  test(`${kind}: all under the filter, ${name} went, as many as are marked and not shown: every mark stays`, async () => {
    const one = await twoPages({kind, size: kind === 'cards' ? 24 : 20});
    one.host._setBulkForAll(true);
    await settle();
    // «Выбрать все» in the cards marks those shown as well.
    const marked = () => [...one.host.markedIds].sort();
    const before = marked();
    for (const id of ['1', '2', '3', one.own]) assert.ok(before.includes(id));
    remove(one, gone);
    await one.press('all');
    assert.deepEqual(marked(), before, 'nothing says which rows went');
    if (one.cards) assert.deepEqual([...one.cards.selected].sort(), before);
    one.store.act = () => {};
    for (const page of [3, 1]) await one.read({page});
    assert.deepEqual(marked(), before, 'nor do other pages');
  });
}

test('all under the filter, all the marked went: their marks go with the whole list read', async () => {
  const one = await list({total: 26});
  await one.mark(['1', '2', '3']);
  await one.read({page: 2});
  one.host._setBulkForAll(true);
  remove(one, ['1', '2', '3', '4', '5', '6', '7']);
  await one.press('all');
  assert.equal(one.said().marks, 3);
  await one.read({page: 1});
  assert.deepEqual([one.host.records.length, one.said().marks, one.said().shown], [19, 0, false]);
});

test('a revision the page gave through updateRecord() goes from another page too', async () => {
  const one = await list({total: 60});
  await one.mark(['1']);
  one.host.updateRecord('1', {revision: '5'});
  await one.read({page: 2});
  await one.press('selection');
  assert.equal(sent(one)[0][1]['1'], '5');
});

for (const [from, to] of [['1.56.7', '1.56.8'], ['1.56.8', '1.56.9'], ['1.56.9', '1.56.10']]) test(`sf-view ${to} is a patch, journalled`, () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((entry) => entry.version === to)?.kind, 'patch');
  for (const one of [component['x-registry'], json('src/smart/view/smart.manifest.json')]) assert.ok(one.compatibility.migrations.some((entry) => entry.from === from && entry.to === to));
});
