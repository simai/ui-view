import assert from 'node:assert/strict';
import test from 'node:test';
import {list, settle} from './fixtures/marked-list.mjs';
import {json} from './fixtures/view-harness.mjs';

// Larena, 2026-12-27, a list of 22 records by 20, the host's count word
// «Отмечено:» (selected-label): after «Выбрать все 22» the bar read
// «Отмечено: 20», and after the archive of all «Отмечено: 0» stood with the
// button over an empty list. The Framework's own pagination and bar and the
// real table under the real sf-view; on screen:
// tests/browser/view-bulk-bar-390.browser.mjs.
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
  assert.deepEqual([one.host.query.page, one.said().marks], [2, 2]);
  await one.press('selection');
  assert.deepEqual(one.store.asked.map(([intent, payload]) => [intent, payload.record_ids]), [['bulk.apply_selected', ['1', '2']]], 'the host was asked');
  assert.deepEqual(one.said(), {shown: true, words: 'Отмечено: 2', offer: 'select-all-text 22', marks: 2}, 'not on this page, and the number is as it was');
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

test('the cards, some archived: their marks go, with those of the other page; the cards shown keep theirs', async () => {
  const one = await list({kind: 'cards', total: 30, size: 24});
  for (const id of ['1', '2', '3']) one.cards._setSelected(id, true);
  await one.read({page: 2});
  one.cards._setSelected('30', true);
  await settle();
  assert.deepEqual([one.host.query.page, one.said().marks], [2, 4], 'kept over the pages');
  one.store.act = () => { one.store.ids = one.store.ids.filter((id) => !['1', '2'].includes(id)); };
  await one.host._action({action_id: 'archive', record_ids: ['1', '2']}, {selectedBulk: true});
  await settle();
  assert.deepEqual([[...one.cards.selected].sort(), one.said().words, one.said().marks], [['30'], 'Отмечено: 1', 1]);
});

// It does not tell which of the rows not shown are there still, no more than no
// number does: their marks go (one rule with Pro, 2026-12-30).
test('an estimated number after an action: the marks of the rows not shown go', async () => {
  const one = await list();
  await one.mark(['1', '2']);
  one.store.exact = false;
  one.store.act = () => { one.store.ids = one.store.ids.slice(5); };
  await one.press('selection');
  assert.equal(one.said().marks, 0);
});

test('a refused action takes no marks', async () => {
  const one = await list({answers: {answer: 'refused', reason: 'action-not-allowed'}});
  await one.mark(['1', '2']);
  await one.press('selection');
  one.store.ids = one.store.ids.slice(1);
  await one.read({page: 1});
  assert.equal(one.said().marks, 2, 'a row went by another hand: it may be on the page not read yet');
  await one.read({page: 2});
  assert.deepEqual([...one.host.markedIds].map(String), ['2'], 'on no page');
});

test('sf-view 1.56.6 is a patch, journalled', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((entry) => entry.version === '1.56.6')?.kind, 'patch');
  for (const one of [component['x-registry'], json('src/smart/view/smart.manifest.json')]) assert.ok(one.compatibility.migrations.some((entry) => entry.from === '1.56.5' && entry.to === '1.56.6'));
});
