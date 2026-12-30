import assert from 'node:assert/strict';
import test from 'node:test';
import {fromSource} from './fixtures/class-harness.mjs';

// The menu of a card offers of the host's actions those its record allows, as the
// row menu of the table does. Before it offered them all, and the press was refused.
// By real presses: tests/browser/view-card-menu-actions.browser.mjs.
const Cards = fromSource('src/smart/view-cards/index.js', 'SfViewCards', {escape: String});

async function menu(record, {actions = [{id: 'archive', text: 'В архив'}, {id: 'delete', text: 'Удалить', status: 'danger'}], selectable = true, choice = null} = {}) {
  const one = Object.create(Cards.prototype);
  const sent = [];
  let entries;
  Object.assign(one, {_records: [{id: 7, title: 'Заказ 7', ...record}], _actions: actions, _selected: new Set(),
    word: (key) => key, recordTitle: () => 'Заказ 7', querySelector: () => null, getProp: (name) => (name === 'selectable' ? selectable : null),
    sfEmit: (verb, detail) => { sent.push([verb, detail]); return true; }, _go() {},
    _menu: (options) => { entries = options.entries; return Promise.resolve(choice && {id: choice}); }});
  await one.openCardMenu('7');
  return {ids: entries.map((entry) => entry.id ?? entry.type), sent};
}

test('only the actions the record allows', async () => {
  assert.deepEqual((await menu({actions: ['view', 'archive']})).ids, ['open', 'select', 'separator', 'act:archive']);
});

test('a record that allows none of them: what the cards do themselves, with no line under it', async () => {
  for (const actions of [[], ['view']]) assert.deepEqual((await menu({actions})).ids, ['open', 'select']);
  assert.deepEqual((await menu({actions: []}, {selectable: false})).ids, ['open'], 'never an empty menu');
});

test('a record that names no actions is offered them all, as a row of the table', async () => {
  for (const record of [{}, {actions: null}, {actions: 'archive'}, {actions: [{id: 'archive'}]}]) assert.deepEqual((await menu(record)).ids, ['open', 'select', 'separator', 'act:archive', 'act:delete']);
});

test('the action chosen goes out for this record alone', async () => {
  const {sent} = await menu({actions: ['delete']}, {choice: 'act:delete'});
  assert.deepEqual(sent.at(-1), ['apply', {action: 'delete', ids: ['7'], scope: 'record'}]);
});
