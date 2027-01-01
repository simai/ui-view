import assert from 'node:assert/strict';
import test from 'node:test';
import * as boardParts from '../src/smart/view-board/js/board.js';
import {fromSource} from './fixtures/class-harness.mjs';
import {DataView} from './fixtures/view-harness.mjs';

// What a lane stands for goes to the host and into a record as the host gave it. The board
// made a string of it: a lane of no value sent the text "null" with a move, «Показать ещё»
// and «+» (Larena, 2026-12-31: loading more of «никого» answered nothing). Inside, a lane
// goes by a string still: its options, its rules and the board's own events.
const Board = fromSource('src/smart/view-board/index.js', 'SfViewBoard', {...boardParts});
const FIELD = {key: 'owner', type: 'choice', options: [{value: 'a', label: 'Анна'}]};
const lane = (value, ...ids) => ({...(value === undefined ? {} : {value}), total: ids.length + 5, records: ids.map((id) => ({id, ...(value === undefined ? {} : {owner: value})}))});
const boardOf = (lanes, {field = FIELD, options = {}} = {}) => {
  const board = new Board();
  Object.assign(board, {word: (key) => key, _say() {}, _refuse(text) { board.refused = text; }, recordTitle: () => 'T', requestComponentUpdate() {}, contains: () => true,
    parseJsonAttribute: (_name, fallback) => fallback});
  board.fields = [field];
  board.options = {lane_field: 'owner', ...options};
  board.lanes = lanes;
  return board;
};
const keys = (board) => board.boardLanes.map(({value}) => value);
// What the view tells the host of an event of the board, with the board's own detail.
async function told(board, verb, act, lanes = board.lanes) {
  const from = board.events.length;
  act();
  const [, detail] = board.events.slice(from).find(([name]) => name === verb);
  const sent = [];
  const view = {board, boardLanes: structuredClone(lanes), sequence: 1, _layoutQuery: (window) => ({window}), _raise: async (intent, payload) => { sent.push(payload); return {answer: 'refused', reason: 'no'}; }};
  await DataView.prototype._onBoardEvent.call(view, {type: `sf-view-board-${verb}`, detail, target: {closest: () => board}});
  return sent[0];
}
const moved = (board, id, to) => told(board, 'move', () => board.moveRecord(id, to)).then(({value}) => value);
const more = (board, key) => told(board, 'more', () => board.showMore(key)).then(({query}) => query.window.lane);
const made = (board, key) => told(board, 'create', () => board.createIn(key)).then(({values}) => values.owner);
const held = (board, id) => board.lanes.flatMap(({records}) => records).find((record) => record.id === id);

test('a lane of no value: null goes to the host, and its card holds null', async () => {
  for (const [value, name] of [[null, 'null'], [undefined, 'no value']]) {
    const lanes = () => [lane('a', 1), lane(value, 2)];
    assert.deepEqual(keys(boardOf(lanes())), ['a', 'null'], name);
    assert.equal(await more(boardOf(lanes()), 'null'), null, name);
    assert.equal(await made(boardOf(lanes()), 'null'), null, name);
    assert.equal(await moved(boardOf(lanes()), 1, 'null'), null, name);
    const board = boardOf(lanes());
    board.moveRecord(1, 'null');
    assert.equal(held(board, 1).owner, null, name);
  }
});

test('a move refused gives the card back the value it had', () => {
  const board = boardOf([lane('a', 1), lane(null, 2)]);
  board.moveRecord(2, 'a');
  assert.equal(held(board, 2).owner, 'a');
  board.settleMove('2', {answer: 'refused', reason: 'no'});
  assert.equal(held(board, 2).owner, null);
});

test('a lane of an empty text: its buttons work and the text goes to the host', async () => {
  const lanes = () => [lane('a', 1), lane('', 2)];
  assert.equal(await more(boardOf(lanes()), ''), '');
  assert.equal(await made(boardOf(lanes()), ''), '');
  assert.equal(await moved(boardOf(lanes()), 1, ''), '');
  for (const [name, method] of [['add', 'createIn'], ['lanemenu', 'openLaneMenu'], ['more', 'showMore'], ['unfold', 'foldLane']]) {
    const board = boardOf(lanes());
    const asked = [];
    board[method] = (key) => asked.push(key);
    const target = {dataset: {[name]: ''}, hasAttribute: () => false, closest: () => target, matches: () => false};
    board._onClick({target, preventDefault() {}, stopPropagation() {}});
    assert.deepEqual(asked, [''], name);
  }
  const board = boardOf(lanes());
  board._selected = new Set(['1']);
  board._menu = async ({entries}) => entries.find(({text}) => text === '');
  await board._bulk('move');
  assert.equal(held(board, 1).owner, '');
});

test('no value and the text "null" are two lanes, answered together or the text an option of the field', async () => {
  const option = {...FIELD, options: [{value: 'null', label: 'Ноль'}]};
  for (const [lanes, field] of [[() => [lane('null', 1), lane(null, 2), lane('a', 3)], FIELD], [() => [lane(null, 2), lane('a', 3)], option]]) {
    const board = boardOf(lanes(), {field});
    assert.deepEqual(keys(board).filter((key) => key.includes('null')).sort(), ['@null', 'null']);
    assert.equal(board._record(2).lane, '@null');
    assert.equal(await more(boardOf(lanes(), {field}), '@null'), null);
    assert.equal(await moved(boardOf(lanes(), {field}), 3, '@null'), null);
    assert.equal(await moved(boardOf(lanes(), {field}), 3, 'null'), 'null');
    assert.equal(await made(boardOf(lanes(), {field}), 'null'), 'null');
  }
  assert.equal(boardOf([lane(null, 2)], {field: option}).boardLanes.find(({value}) => value === 'null').label, 'Ноль');
});

test('what was saved of a lane of no value holds: hidden, folded, a limit, a rule, its place', async () => {
  const board = boardOf([lane('a', 1), lane(null, 2)], {options: {lanes: {order: ['null', 'a'], collapsed: ['null']}, limits: {null: 3}}});
  const [first] = board.boardLanes;
  assert.deepEqual([first.value, first.collapsed, first.limit], ['null', true, 3]);
  board.moves = {null: {from: ['b'], reason: 'нельзя'}};
  assert.equal(board._check(1, 'null').reason, 'нельзя');
  assert.deepEqual(keys(boardOf([lane('a', 1), lane(null, 2)], {options: {lanes: {hidden: ['null']}}})), ['a']);
  // The lane is empty now and not answered: the saved order alone names it.
  assert.equal(await moved(boardOf([lane('a', 1)], {options: {lanes: {order: ['null', 'a']}}}), 1, 'null'), null);
});

test('the next records and the sums of a lane come to it, not to the one that reads alike', () => {
  const lanes = [lane('null', 1), lane(null, 2)];
  const board = boardOf(structuredClone(lanes));
  const view = {board, boardLanes: structuredClone(lanes), _laneMore: {value: null}};
  DataView.prototype._acceptBoard.call(view, {lanes: [{value: null, total: 7, records: [{id: 9, owner: null}]}]});
  // The view's lists are of its own realm: made anew here to be compared.
  const ids = (list) => Array.from(list, ({records}) => Array.from(records, ({id}) => id));
  assert.deepEqual(ids(view.boardLanes), [[1], [2, 9]]);
  assert.deepEqual(ids(board.lanes), [[1], [2, 9]]);
  board.setLaneTotals([{value: null, totals: {sum: {RUB: '5'}}}]);
  assert.deepEqual(board.lanes.map(({totals}) => totals), [undefined, {sum: {RUB: '5'}}]);
});

const TYPED = {
  'a number': [1, {...FIELD, options: [{value: 1, label: 'Один'}]}],
  'a number of an option not answered': [2, {...FIELD, options: [{value: 1}, {value: 2}]}, [lane(1, 1)]],
  yes: [true, {key: 'owner', type: 'boolean'}],
  no: [false, {key: 'owner', type: 'boolean'}],
  'yes, not answered': [true, {key: 'owner', type: 'boolean'}, [lane(false, 1)]],
  'a text that reads as a number': ['1', FIELD],
  'a text in the place of a number of the field': ['1', {...FIELD, options: [{value: 1}]}],
};
test('a lane of a number or of yes and no goes to the host and into a card in its own type', async () => {
  for (const [name, [value, field, answered]] of Object.entries(TYPED)) {
    const lanes = () => structuredClone(answered ?? [lane('a', 1), lane(value, 2)]);
    const key = String(value);
    assert.equal(keys(boardOf(lanes(), {field})).filter((one) => one === key).length, 1, `${name}: one lane`);
    assert.equal(await moved(boardOf(lanes(), {field}), 1, key), value, name);
    assert.equal(await made(boardOf(lanes(), {field}), key), value, name);
    if (!answered) assert.equal(await more(boardOf(lanes(), {field}), key), value, name);
    const board = boardOf(lanes(), {field});
    board.moveRecord(1, key);
    assert.equal(held(board, 1).owner, value, name);
    const [name0, detail] = board.events.findLast(([verb]) => verb === 'move');
    assert.deepEqual([name0, typeof detail.to, typeof detail.from], ['move', 'string', 'string'], 'the board speaks of lanes in strings');
  }
});

test('1 and "1" answered together are two lanes, each with its own records', async () => {
  const lanes = () => [lane('1', 1), lane(1, 2), lane('a', 3)];
  assert.deepEqual(keys(boardOf(lanes())), ['a', '1', '@1'], 'the option of the field first, then the other two');
  assert.equal(await moved(boardOf(lanes()), 3, '@1'), 1);
  assert.equal(await moved(boardOf(lanes()), 3, '1'), '1');
  assert.equal(await more(boardOf(lanes()), '@1'), 1);
  const view = {board: boardOf(lanes()), boardLanes: lanes(), _laneMore: {value: 1}};
  DataView.prototype._acceptBoard.call(view, {lanes: [{value: 1, total: 7, records: [{id: 9, owner: 1}]}]});
  for (const list of [view.boardLanes, view.board.lanes]) assert.deepEqual(Array.from(list, ({records}) => Array.from(records, ({id}) => id)), [[1], [2, 9], [3]]);
});
