import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';
import {createReferenceHost} from './fixtures/dataview-reference-host.mjs';
import {connect, DataView, tick} from './fixtures/view-harness.mjs';

// The head's «Сохранить» on a view for everyone the person may not change sent
// view.save with the key of that view. The port does not say what a host does then:
// the reference host made it the person's, and everyone lost it (2026-12-30).
const source = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, 'const menuOpen = null;');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const settle = async () => { for (let turn = 0; turn < 14; turn += 1) await tick(); };
const sort = (direction) => [{key: 'title', direction}];
const team = (over) => ({key: 't', label: 'Team', level: 'shared', revision: 'r1', query: {sort: sort('asc'), per_page: 20, dataview_id: 'board'},
  roles: {editors: ['write']}, layout: {columns: [{key: 'title'}]}, settings: {layout: 'table', filter_fields: ['status'], x_host: 1}, ...over});

// The real head and sf-view over the reference host; names: whether an answer lists the views.
async function page(list, {permissions = {}, shares = true, lists = true} = {}) {
  const twin = createReferenceHost({capabilities: ['saved-views', ...(shares ? ['shared-saved-views'] : [])], saved_views: list, columns: [{key: 'title'}]});
  const held = new Map(list.map((one) => [one.key, copy(one)]));
  const sent = [];
  let given = 0;
  const view = new DataView();
  view.notify = () => {};
  view._syncHead = () => {};
  connect(view);
  view.setAttribute('head', 'list');
  const head = new ListHead(view, {text: (key) => key, raise: (intent, payload) => view._raise(intent, payload)});
  head.render = () => {};
  head.description = {fields: [{key: 'status', label: 'Status'}, {key: 'city', label: 'City'}], layouts: ['table'], permissions};
  view._head = head;
  view.query = {...view.query, view: {id: list[0].key}, filters_chosen: ['status'], sort: sort('asc')};
  view.setHostPort({version: '1.19.0', capabilities: twin.capabilities, raise: async (intent, payload) => {
    const answer = twin.raise(intent, copy(payload));
    if (intent === 'query.change') {
      answer.data.echo = {...answer.data.echo, view: payload.query.view, filters_chosen: payload.query.filters_chosen};
      if (lists || !given++) answer.data.saved_views = copy([...held.values()]);
      return answer;
    }
    if (intent.startsWith('view.save')) {
      sent.push({intent, ...copy(payload)});
      if (answer.answer === 'applied') held.set(payload.key, {...held.get(payload.key), ...copy(payload), level: twin.level(payload.key), revision: `${payload.revision ?? 'v0'}+`});
    }
    return answer;
  }});
  await settle();
  return {view, head, twin, held, sent, save: async (change) => { change(); head._saveOpenView(); await settle(); }};
}
const fields = (one, chosen) => () => { one.view.query = {...one.view.query, filters_chosen: chosen}; };

test('without the right «Сохранить» saves one\'s own beside the view, and everyone\'s stays', async () => {
  for (const options of [{}, {shares: false, permissions: {share_views: true}}, {lists: false}]) {
    const one = await page([team()], options);
    const was = copy(one.held.get('t'));
    assert.equal(one.head.viewSavable, false);
    await one.save(fields(one, ['status', 'city']));
    const why = JSON.stringify(options);
    const [mine] = one.sent;
    assert.equal(one.twin.level('t'), 'shared', why);
    assert.deepEqual(one.held.get('t'), was, why);
    assert.deepEqual([mine.intent, mine.label, mine.revision, one.twin.level(mine.key)], ['view.save', 'Team', undefined, 'personal'], why);
    assert.deepEqual([mine.roles, mine.query.dataview_id, mine.settings], [was.roles, 'board', {layout: 'table', filter_fields: ['status', 'city'], x_host: 1}], `${why}: with what the host holds`);
    // The view for everyone is the open one, with nothing left to save in it; pressed again it is the same own one.
    assert.deepEqual([one.view.query.view.id, one.head.viewChanged], ['t', false], why);
    await one.save(fields(one, ['city']));
    // A host that lists nothing and names no revision names it with its refusal.
    if (options.lists === false) await one.save(() => {});
    assert.deepEqual([one.sent.at(-1).key, one.sent.at(-1).revision, one.held.size], [mine.key, 'v0+', 2], why);
    assert.deepEqual(one.held.get(mine.key).settings.filter_fields, ['city'], why);
  }
});

test('one\'s own of that name, there already, is written over its revision', async () => {
  const own = team({key: 'm', level: 'personal', revision: 'r7', settings: {layout: 'table', filter_fields: [], y_host: 2}});
  const one = await page([team(), own]);
  await one.save(fields(one, ['city']));
  assert.deepEqual([one.sent[0].key, one.sent[0].revision, one.held.size, one.twin.level('t')], ['m', 'r7', 2, 'shared']);
  assert.deepEqual(one.sent[0].settings, {layout: 'table', filter_fields: ['city'], y_host: 2}, 'what the host keeps of their own');
});

test('the order saved in one\'s own is no change waiting any more; one pressed meanwhile is', async () => {
  const one = await page([team()]);
  // As a press on a column's heading does (_onEvent).
  const press = (order) => { one.view._notePlace({sort: order}); one.view.changeQuery({sort: order}, 'sort'); };
  await one.save(() => press(sort('desc')));
  assert.deepEqual(one.sent[0].query.sort, sort('desc'));
  assert.deepEqual([one.head.placeChanges, one.head.viewChanged], [{}, false]);
  press(sort('asc'));
  one.head._saveOpenView();
  press([{key: 'city', direction: 'asc'}]);
  await settle();
  assert.deepEqual([one.sent[1].query.sort, one.head.viewChanged], [sort('asc'), true]);
});

test('with the right, one\'s own and a view without a level are written in place as before', async () => {
  for (const [level, permissions, intent] of [['shared', {share_views: true}, 'view.save_shared'], ['personal', {}, 'view.save'], ['', {}, 'view.save']]) {
    const one = await page([team({level})], {permissions});
    await one.save(fields(one, ['city']));
    assert.deepEqual([one.sent[0].intent, one.sent[0].key, one.sent[0].revision, one.sent.length], [intent, 't', 'r1', 1], level);
  }
});

test('the menu of a view in the filter window: no «Сделать по умолчанию» in sf-view, which has no word for it', async () => {
  const offered = [];
  const Table = tableClass({menuOpen: async ({entries}) => { offered.push(entries.map(({id}) => id)); return null; }});
  for (const shares of [undefined, false, true]) {
    const table = new Table();
    if (shares !== undefined) table._setSharesViews(shares);
    await table.openTemplateActionsMenu({}, {key: 't', label: 'Team'});
  }
  assert.deepEqual(offered, [['rename', 'default', 'delete'], ['rename', 'delete'], ['rename', 'delete']]);
});
