import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join, resolve, dirname} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {list, settle} from './fixtures/marked-list.mjs';

// Larena, 2026-12-30: one call takes the whole choice off, whatever holds it.
const root = process.env.SET_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const part = (kind, slot) => {
  let marks = ['1', '2'];
  return {localName: `sf-view-${kind}`, slot, get selected() { return [...marks]; }, clearSelection() { marks = []; }};
};
const clear = (one) => { assert.deepEqual(JSON.parse(JSON.stringify(one.host.clearSelection())), {outcome: 'applied'}); };
const nothing = (one) => assert.deepEqual(
  [one.host.markedIds.length, one.table.getSelectedRecordIds().length, one.pagination.actionForAll === true, one.host._bulkBar.getAttribute('all-selected'), one.host._bulkBar.getAttribute('count'), one.cards?.selected.length ?? 0, one.cards?.allSelected ?? false],
  [0, 0, false, null, '0', 0, false]);

for (const kind of ['table', 'cards']) for (const all of [false, true]) {
  test(`${kind}, ${all ? 'all under the filter' : 'marks of two pages'}: one call, nothing is marked, and nothing comes back`, async () => {
    const one = await list({total: 60, kind});
    const mark = (id) => (one.cards ? one.cards._setSelected(id, true) : one.table.applyRowSelection(id, true));
    if (all) { if (one.cards) one.cards.selected = one.page; await one.mark(one.page); one.host._setBulkForAll(true); } else { mark('1'); await settle(); await one.read({page: 2}); mark('21'); }
    await settle();
    assert.equal(one.host.markedIds.length, all ? 20 : 2);
    clear(one);
    await settle();
    nothing(one);
    for (const page of [1, 2]) { await one.read({page}); nothing(one); }
    await one.press('all');
    await one.press('selection');
    assert.deepEqual(one.store.asked.filter(([intent]) => intent.startsWith('bulk.')), [], 'nor is anything sent');
  });
}

test('the board and the calendar, on screen or put aside, and the choices of the kinds left', async () => {
  const one = await list({total: 60});
  const parts = [part('board', 'content'), part('calendar', 'sf-view-parked'), part('cards', 'sf-view-parked')];
  one.host._otherParts = () => parts;
  one.host._marksOf = {...one.host._marksOf, cards: {key: one.host._markKey(), ids: new Map([['5', '5']])}};
  one.host._allMarkedOf = {cards: {key: one.host._markKey(), search: '', filters: {}, total: 60, exact: true}};
  clear(one);
  assert.deepEqual(parts.map((each) => each.selected), [[], [], []]);
  assert.equal(one.host._allMarkedOf, null);
  assert.equal(one.host._marksOf?.cards ?? null, null);
});

test('the cross of the bar takes off the marks of the kind on screen alone (C413)', async () => {
  const one = await list({total: 60});
  const left = {key: one.host._markKey(), ids: new Map([['5', '5']])};
  one.host._marksOf = {...one.host._marksOf, cards: left};
  one.table.applyRowSelection('1', true);
  await settle();
  one.pagination.sfEmit('selection-clear', {});
  await settle();
  assert.equal(one.host.markedIds.length, 0);
  assert.equal(one.host._marksOf.cards, left);
});

test('a filter takes off the marks of a kind put aside too', async () => {
  const one = await list({total: 60});
  const parts = [part('board', 'sf-view-parked'), part('calendar', 'sf-view-parked')];
  one.host._otherParts = () => parts;
  await one.read({filters: {status: ['b']}}, 'filter');
  assert.deepEqual(parts.map((each) => each.selected), [[], []]);
});

test('the method is described: what it takes off and what it returns', () => {
  const said = json('src/smart/view/smart.manifest.json').methods.clearSelection;
  assert.match(said.summary, /every mark[\s\S]*on every page[\s\S]*«for all»/u);
  assert.deepEqual([said.arguments, said.returns.type], [[], 'object']);
  assert.match(said.returns.description, /outcome: 'applied'/u);
});
