import assert from 'node:assert/strict';
import test from 'node:test';
import {connect, DataView, json, tick} from './fixtures/view-harness.mjs';

// Larena, 2026-12-27: over a tree a search answers a flat list whose records
// carry their path (tree.mode "flattened"). «Переместить…» of such a row read
// «Действие» and went to the host as a plain record.mutate, which it refused.
// By real presses and keys: tests/browser/view-tree-search-move.browser.mjs.
const words = json('src/smart/view/lang/en.json');
const settle = async () => { for (let turn = 0; turn < 6; turn += 1) await tick(); };

async function list(mode, capabilities = ['row-actions', 'tree', 'tree-move', 'create-record', 'row-reorder']) {
  const view = new DataView();
  view.notify = () => {};
  connect(view);
  const sent = [];
  const place = {path: ['Site'], parent: 'site'};
  view.setHostPort({version: '1.18.0', capabilities, raise: async (intent, payload) => {
    sent.push({intent, ...JSON.parse(JSON.stringify(payload))});
    if (intent === 'query.change') {
      return {answer: 'applied', sequence: payload.sequence, data: {total: 1, columns: [{key: 'title'}],
        records: [{id: 'team', revision: 'r1', title: 'Team', actions: ['view', 'move', 'create'], ...place}], ...(mode ? {tree: {mode}} : {})}};
    }
    if (intent === 'node.targets') return {answer: 'applied', data: {move_targets: {id: 'team', root: true, parents: []}}};
    if (intent === 'node.move') Object.assign(place, {path: [], parent: null});
    return {answer: 'applied'};
  }});
  await settle();
  return {view, sent, names: () => Object.fromEntries((view.table.ACTIONS_SETTINGS_ROW ?? []).map((action) => [action.id, action.name]))};
}

for (const mode of ['tree', 'flattened']) {
  test(`${mode}: move and create are named, and are the view's own`, async () => {
    const {view, sent, names} = await list(mode);
    assert.equal(names().move, words.runtime['move-action']);
    assert.equal(names().create, words.runtime['create-child-action']);
    const asked = [];
    view.openMoveDialog = (record) => asked.push(record.id);
    view._action({action_id: 'move', record_ids: ['team']});
    assert.deepEqual(asked, ['team']);
    await view._action({action_id: 'create', record_ids: ['team']});
    assert.equal(sent.some(({intent}) => intent === 'record.mutate'), false);
    assert.equal(sent.find(({intent}) => intent === 'view.create_record').parent, 'team');
  });

  test(`${mode}: rows are not dragged into another order, a node has its own move`, async () => {
    const {view} = await list(mode);
    assert.equal(view.table.getAttribute('row-reorder'), 'false');
  });
}

for (const mode of ['flat', null]) {
  test(`${mode ?? 'no tree'}: an action called move is the host's own`, async () => {
    const {view, sent} = await list(mode);
    view.openMoveDialog = () => assert.fail('no window over a list with no levels');
    await view._action({action_id: 'move', record_ids: ['team']});
    assert.equal(sent.find(({intent}) => intent === 'record.mutate').action_id, 'move');
    assert.equal(view.table.getAttribute('row-reorder'), 'true');
  });
}

test('moved from a search: the same search is asked again and the row has its new path; closed, nothing is sent', async () => {
  const {view, sent} = await list('flattened');
  await view.changeQuery({search: 'team'}, 'search');
  await settle();
  view._dialog = async () => null;
  view._action({action_id: 'move', record_ids: ['team']});
  await settle();
  assert.equal(sent.some(({intent}) => intent === 'node.move'), false);
  view._dialog = async () => ({parent: null, index: null});
  view._action({action_id: 'move', record_ids: ['team']});
  await settle();
  const at = sent.findIndex(({intent}) => intent === 'node.move');
  assert.deepEqual(sent[at], {intent: 'node.move', id: 'team', parent: null, index: null, revision: 'r1'});
  assert.equal(sent.slice(at).find(({intent}) => intent === 'query.change').query.search, 'team');
  assert.deepEqual([...view.records[0].path], []);
});
