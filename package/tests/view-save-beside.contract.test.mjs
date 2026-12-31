import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';
import {createReferenceHost} from './fixtures/dataview-reference-host.mjs';
import {headImports} from './fixtures/head-imports.mjs';

// The page's own history and preferences, before the harness reads them.
const store = new Map();
const pages = {state: null, replaceState(state) { this.state = state; }};
globalThis.history = pages;
globalThis.SF = {...globalThis.SF, Preferences: {read: (key) => (store.has(key) ? structuredClone(store.get(key)) : null), write: (key, value) => { store.set(key, structuredClone(value)); }, subscribe: () => () => {}}};
const {connect, DataView, tick} = await import('./fixtures/view-harness.mjs');

// The head's «Сохранить» on a view for everyone the person may not change sent
// view.save with the key of that view. The port does not say what a host does then:
// the reference host made it the person's, and everyone lost it (2026-12-30).
const source = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, headImports);
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const settle = async () => { for (let turn = 0; turn < 14; turn += 1) await tick(); };
const sort = (direction) => [{key: 'title', direction}];
const team = (over) => ({key: 't', label: 'Team', level: 'shared', revision: 'r1', query: {sort: sort('asc'), per_page: 20, dataview_id: 'board'},
  roles: {editors: ['write']}, layout: {columns: [{key: 'title'}]}, settings: {layout: 'table', filter_fields: ['status'], x_host: 1}, ...over});

// The real head and sf-view over the reference host; lists: whether every answer lists the views, or the first alone;
// ownKey: the host keeps a new view under a key of its own and names it. before: the page reloaded.
async function page(list, {permissions = {}, shares = true, lists = true, ownKey = null} = {}, before = null) {
  if (!before) { store.clear(); pages.state = null; }
  const twin = before?.twin ?? createReferenceHost({capabilities: ['saved-views', ...(shares ? ['shared-saved-views'] : [])], saved_views: list, columns: [{key: 'title'}]});
  const held = before?.held ?? new Map(list.map((one) => [one.key, copy(one)]));
  const [sent, intents, said, drawn] = [[], [], [], []];
  const one = {twin, held, sent, intents, said, drawn, cleared: 0, answers: {}, hold: null};
  let given = 0;
  const view = new DataView();
  view.notify = (text) => { if (text) said.push(text); };
  view._syncHead = () => {};
  view.setAttribute('preferences-key', 'list');
  connect(view);
  view.setAttribute('head', 'list');
  const {table} = view;
  const {setRows} = table;
  table.setRows = function rows(...args) { drawn.push('rows'); return setRows.apply(this, args); };
  table.clearSelection = () => { one.cleared += 1; };
  const head = new ListHead(view, {text: (key) => key, raise: (intent, payload) => view._raise(intent, payload)});
  head.render = () => {};
  head.description = {fields: [{key: 'status', label: 'Status'}, {key: 'city', label: 'City'}], layouts: ['table'], permissions};
  view._head = head;
  if (!before) view.query = {...view.query, view: {id: list[0].key}, filters_chosen: ['status'], sort: sort('asc')};
  view.setHostPort({version: '1.19.0', capabilities: twin.capabilities, raise: async (intent, payload) => {
    intents.push(intent === 'query.change' ? `query ${payload.reason}` : intent);
    if (one.answers[intent]) return one.answers[intent]();
    const key = ownKey && intent === 'view.save' && !held.has(payload.key) ? ownKey : payload.key;
    const answer = twin.raise(intent, copy({...payload, ...(key ? {key} : {})}));
    if (intent === 'query.change') {
      answer.data.echo = {...answer.data.echo, view: payload.query.view, filters_chosen: payload.query.filters_chosen};
      if (lists || !given++) answer.data.saved_views = copy([...held.values()]);
      return answer;
    }
    if (intent.startsWith('view.save')) {
      sent.push({intent, ...copy(payload)});
      if (answer.answer === 'applied') held.set(key, {...held.get(key), ...copy(payload), key, level: twin.level(key), revision: `${payload.revision ?? 'v0'}+`});
      if (one.hold) await one.hold.wait;
      return ownKey ? {...answer, key} : answer;
    }
    return answer;
  }});
  await settle();
  return Object.assign(one, {view, head, open: () => String(head.currentView?.key), reload: () => page(list, {permissions, shares, lists, ownKey}, one),
    wait() { one.hold = {}; one.hold.wait = new Promise((done) => { one.hold.done = done; }); },
    async release() { one.hold.done(); one.hold = null; await settle(); },
    save: async (change) => { change?.(); head._saveOpenView(); await settle(); }});
}
const fields = (one, chosen) => () => { one.view.query = {...one.view.query, filters_chosen: chosen}; };

test('without the right «Сохранить» saves one\'s own beside the view, and everyone\'s stays', async () => {
  for (const options of [{}, {shares: false, permissions: {share_views: true}}, {ownKey: 'srv-1'}, {lists: false, ownKey: 'srv-1'}]) {
    const one = await page([team()], options);
    const was = copy(one.held.get('t'));
    assert.equal(one.head.viewSavable, false);
    await one.save(fields(one, ['status', 'city']));
    const why = JSON.stringify(options);
    const [first] = one.sent;
    const mine = {...first, key: options.ownKey ?? first.key};
    assert.equal(one.twin.level('t'), 'shared', why);
    assert.deepEqual(one.held.get('t'), was, why);
    assert.deepEqual([mine.intent, mine.label, mine.revision, one.twin.level(mine.key)], ['view.save', 'Team', undefined, 'personal'], why);
    assert.deepEqual([mine.roles, mine.query.dataview_id, mine.settings], [was.roles, 'board', {layout: 'table', filter_fields: ['status', 'city'], x_host: 1}], `${why}: with what the host holds`);
    assert.notEqual(mine.query.view.id, 't', `${why}: not under the name of the other`);
    // The list goes over to it, with nothing left to save, in the page's memory and in the history entry too.
    assert.deepEqual([one.open(), one.head.viewChanged, one.view._openedLook.key], [mine.key, false, mine.key], why);
    assert.deepEqual([one.view._storedPreferences(one.view.preferencesKey).lastView, pages.state.sfView.list.opened_view.key, one.said], [mine.key, mine.key, []], why);
    // Pressed again it is that one's own «Сохранить».
    if (options.lists === false) continue;
    await one.save(fields(one, ['city']));
    assert.deepEqual([one.sent[1].key, one.sent[1].revision, one.held.size, one.sent.length], [mine.key, 'v0+', 2, 2], why);
    assert.deepEqual(one.held.get(mine.key).settings.filter_fields, ['city'], why);
  }
});

test('the list goes over without its rows read or drawn anew; what is marked stays', async () => {
  const one = await page([team()]);
  one.view.table.getSelectedRecordIds = () => ['1'];
  one.view._keepChoice();
  Object.assign(one, {cleared: 0}); one.drawn.length = 0; one.intents.length = 0;
  const {sequence} = one.view;
  await one.save(fields(one, ['status', 'city']));
  // The list of views alone, as after any save, and the host told what is open.
  assert.deepEqual([one.intents, one.drawn, one.cleared, one.view.sequence], [['view.save', 'query refresh', 'view.open'], [], 0, sequence]);
  one.view.changeQuery({page: 2}, 'page-change');
  await settle();
  assert.equal(one.cleared, 0, 'nor with the next read of the list');
});

test('a reload after the save opens what was saved', async () => {
  const one = await page([team()]);
  await one.save(() => { fields(one, ['status', 'city'])(); one.view._notePlace({sort: sort('desc')}); one.view.changeQuery({sort: sort('desc')}, 'sort'); });
  const mine = one.sent[0].key;
  const again = await one.reload();
  assert.equal(again.open(), mine);
  assert.deepEqual([copy(again.view.query.sort), copy(again.view.query.filters_chosen), again.head.viewChanged], [sort('desc'), ['status', 'city'], false]);
  await again.save(fields(again, ['city']));
  assert.deepEqual([again.sent.length, again.sent[0].key, again.held.size], [1, mine, 2]);
});

test('not saved, not named or not opened by the host: the list stays where it was, with the change to save', async () => {
  const failed = () => { throw new Error('offline'); };
  for (const [name, answers, options] of [['refused', {'view.save': () => ({answer: 'refused', reason: 'forbidden'})}], ['no answer', {'view.save': failed}],
    ['a conflict', {'view.save': () => ({answer: 'conflict', current_revision: 'r9'})}], ['no key, not listed', {}, {lists: false}],
    ['opening refused', {'view.open': () => ({answer: 'refused', reason: 'forbidden'})}], ['opening failed', {'view.open': failed}]]) {
    const one = await page([team()], options);
    one.answers = answers;
    one.head._settings = {table: {density: 'compact'}};
    await one.save(fields(one, ['status', 'city']));
    assert.deepEqual([one.open(), one.head.viewChanged, one.head.viewSavable, one.head._settings], ['t', true, true, {table: {density: 'compact'}}], name);
    assert.deepEqual([one.view._storedPreferences(one.view.preferencesKey).lastView, one.view._openedLook.key], [undefined, 't'], name);
    if (options) continue;
    one.answers = {};
    await one.save();
    assert.deepEqual([one.open() !== 't', one.head.viewChanged, one.held.size], [true, false, 2], `${name}: pressed again`);
  }
});

test('another view opened while the answer was on its way stays open; so does one put back', async () => {
  const other = team({key: 'o', label: 'Other', settings: {layout: 'table', filter_fields: ['status']}});
  for (const [name, leave, open] of [['left', (one) => one.head._openSavedView('o'), 'o'], ['left and back', async (one) => { one.head._openSavedView('o'); await settle(); one.head._openSavedView('t'); }, 't'],
    ['put back', (one) => one.head._resetView(), 't']]) {
    const one = await page([team(), other]);
    one.wait();
    await one.save(fields(one, ['status', 'city']));
    assert.equal(one.head.viewChanged, true, `${name}: still to save till it is saved`);
    await leave(one);
    await settle();
    await one.release();
    assert.deepEqual([one.open(), one.held.size, one.head.viewChanged], [open, 3, false], name);
    assert.ok([undefined, open].includes(one.view._storedPreferences(one.view.preferencesKey).lastView), name);
  }
});

test('pressed again while the first is on its way sends nothing; what was changed since is still to save, in one\'s own', async () => {
  const one = await page([team()]);
  one.wait();
  await one.save(fields(one, ['status', 'city']));
  await one.save(fields(one, ['city']));
  assert.equal(one.sent.length, 1);
  await one.release();
  assert.deepEqual([one.open(), one.head.viewChanged], [one.sent[0].key, true]);
  await one.save();
  assert.deepEqual([one.sent.length, one.sent[1].key, one.held.size, one.head.viewChanged], [2, one.sent[0].key, 2, false]);
});

test('a read of the list on its way is asked again under the view gone over to', async () => {
  const one = await page([team()]);
  one.wait();
  await one.save(fields(one, ['status', 'city']));
  let answer;
  one.answers['query.change'] = () => new Promise((done) => { answer = done; });
  one.view.changeQuery({page: 2}, 'page-change');
  await settle();
  one.answers = {};
  await one.release();
  answer({answer: 'applied', data: {records: [], total: 0, echo: {view: {id: 't'}, page: 2, per_page: 20}}});
  await settle();
  assert.deepEqual([one.open(), one.view._givenView, one.view.query.page], [one.sent[0].key, one.sent[0].key, 2]);
});

test('the settings waiting for «Сохранить» go with the view', async () => {
  const one = await page([team({settings: {layout: 'table', filter_fields: ['status'], layouts: {table: {lines: true}, board: {lane_field: 'status'}}}})]);
  one.head._settings = {table: {density: 'compact'}};
  await one.save();
  assert.deepEqual(one.sent[0].settings.layouts, {table: {lines: true, density: 'compact'}, board: {lane_field: 'status'}});
  assert.deepEqual([one.head._settings, one.head.viewChanged, one.intents.includes('settings.save')], [null, false, false]);
});

const mine = (over) => team({key: 'm', level: 'personal', revision: 'r7', settings: {layout: 'table', filter_fields: [], y_host: 2}, ...over});

test('one\'s own of that name, there already, is never written over: the new one goes with a number', async () => {
  // The name as a host compares it: the case and the spaces around it are no difference.
  for (const [names, label] of [[['Team'], 'Team 2'], [['  TEAM '], 'Team 2'], [['Team', 'team 2'], 'Team 3'], [['Team', 'Team 3'], 'Team 2'], [['Team 2'], 'Team']]) {
    const own = names.map((name, at) => mine({key: `m${at}`, label: name}));
    const one = await page([team(), ...own]);
    const was = copy([...one.held.values()]);
    await one.save(fields(one, ['city']));
    const why = names.join();
    assert.deepEqual([one.sent[0].label, one.sent[0].revision, one.sent.length], [label, undefined, 1], why);
    assert.deepEqual(copy([...one.held.values()]).slice(0, was.length), was, `${why}: all there were are as they were`);
    assert.deepEqual([one.open(), one.head.viewChanged, one.held.size], [one.sent[0].key, false, was.length + 1], why);
    // And back on the view for everyone, with another change: one more, not over it.
    one.head._openSavedView('t');
    await settle();
    await one.save(fields(one, []));
    assert.deepEqual([one.held.size, new Set([...one.held.values()].map((item) => item.label.trim().toLowerCase())).size], [was.length + 2, was.length + 1], `${why}: every name of one\'s own once`);
  }
});

test('one\'s own that is this very view already is opened, and nothing is written', async () => {
  const same = {roles: {editors: ['write']}, settings: {x_host: 1, filter_fields: ['city', 'status'], layout: 'table'}};
  for (const [name, over, wrote] of [['the same', {}, false], ['with its number', {label: 'team 2'}, false], ['another order', {query: {sort: sort('desc'), per_page: 20}}, true],
    ['another page size', {query: {sort: sort('asc'), per_page: 50}}, true], ['another setting', {settings: {...same.settings, x_host: 2}}, true], ['other roles', {roles: {}}, true],
    ['other columns', {layout: {columns: [{key: 'title'}, {key: 'city'}]}}, true], ['a width of its own', {layout: {columns: [{key: 'title', width: 90}]}}, true]]) {
    const first = over.label ? [mine({key: 'n'})] : [];
    const one = await page([team(), ...first, mine({...same, ...over})]);
    await one.save(fields(one, ['status', 'city']));
    assert.equal(one.sent.length, wrote ? 1 : 0, name);
    assert.deepEqual([one.open() === 'm', one.head.viewChanged, one.view._openedLook.revision === 'r7'], [!wrote, false, !wrote], name);
    assert.deepEqual(one.held.get('m'), copy(mine({...same, ...over})), name);
  }
});

test('one\'s own with a condition, a search, the archived records or a key unknown here is another view', async () => {
  const same = {roles: {editors: ['write']}, settings: {x_host: 1, filter_fields: ['city'], layout: 'table'}};
  const query = (over) => ({query: {...team().query, ...over}});
  const layout = (over) => ({layout: {columns: [{key: 'title'}], ...over}});
  for (const [name, over, wrote] of [['a condition', query({filters: {status: {operator: 'eq', value: 'new'}}}), true], ['a search', query({search: 'abc'}), true],
    ['the archived records', query({include_archived: true}), true], ['a saved filter', query({saved_filter: 'f1'}), true], ['an unknown key of the query', query({x_scope: 'all'}), true],
    ['another type kept by the host', query({dataview_id: 'table'}), true], ['an unknown key of the view', {x_rows: [1]}, true], ['an unknown key of its data', {data: {values: {a: 1}}}, true],
    ['an unknown key of the layout', layout({x_group: 'city'}), true],
    // As Larena lists a view without them; the page and what names the view do not count.
    ['empty ones', {...query({filters: {}, search: '', saved_filter: null, x_scope: []}), data: {template_save_for_all: false}, x_rows: null}, false],
    ['the page and the name', query({page: 3, view: {id: 'm'}, filters_chosen: ['x']}), false]]) {
    const one = await page([team(), mine({...same, ...over})]);
    const was = copy(one.held.get('m'));
    await one.save(fields(one, ['city']));
    assert.deepEqual([one.sent.length, one.sent[0]?.label, one.open() === 'm', one.head.viewChanged], wrote ? [1, 'Team 2', false, false] : [0, undefined, true, false], name);
    assert.deepEqual(one.held.get('m'), was, name);
  }
});

test('a width the person has on screen and their own view has not is another view', async () => {
  const one = await page([team(), mine({roles: {editors: ['write']}, settings: {layout: 'table', filter_fields: ['city'], x_host: 1}})]);
  one.view.columns = [{key: 'title', width: 120}];
  await one.save(fields(one, ['city']));
  assert.equal(one.sent.length, 1);
});

test('a long name is cut before its number; refused for its length, the list stays with the change to save', async () => {
  const label = 'Я'.repeat(120);
  const one = await page([team({label}), mine({label})]);
  one.answers['view.save'] = () => ({answer: 'refused', reason: 'view_name_too_long', limit: 60});
  await one.save(fields(one, ['city']));
  assert.deepEqual([one.open(), one.head.viewChanged, one.held.size], ['t', true, 2]);
  one.answers = {};
  await one.save();
  assert.equal(one.sent[0].label, `${'Я'.repeat(98)} 2`);
});

test('a conflict over a new view names one this list did not know: the next press makes another, not over it', async () => {
  const one = await page([team()]);
  one.answers['view.save'] = (payload) => { one.held.set('theirs', mine({key: 'theirs'})); return {answer: 'conflict', current_revision: 'r7'}; };
  await one.save(fields(one, ['city']));
  assert.deepEqual([one.open(), one.head.viewChanged], ['t', true]);
  one.answers = {};
  await one.save();
  assert.deepEqual([one.sent[0].label, one.sent[0].revision, one.held.get('theirs').revision], ['Team 2', undefined, 'r7']);
});

test('after a conflict, and after a host kept the view under a key of its own, the next one goes under another key', async () => {
  for (const kept of [false, true]) {
    const one = await page([team()], kept ? {ownKey: 'h1'} : {});
    const asked = [];
    const {raise} = one.view.hostPort;
    one.view.hostPort.raise = async (intent, payload, ...rest) => {
      if (intent !== 'view.save') return raise(intent, payload, ...rest);
      asked.push(payload.key);
      return kept || asked.length > 1 ? raise(intent, payload, ...rest) : {answer: 'conflict', current_revision: 'r7'};
    };
    await one.save(fields(one, ['city']));
    if (kept) { one.head._openSavedView('t'); await settle(); }
    await one.save(fields(one, []));
    assert.equal(asked.length, 2, String(kept));
    assert.notEqual(asked[0], asked[1], String(kept));
  }
});

test('a changed system view is saved as one\'s own beside it, never under its key', async () => {
  for (const level of ['system', 'package']) {
    for (const permissions of [{}, {share_views: true}]) {
      const one = await page([team({level})], {permissions});
      const was = copy(one.held.get('t'));
      await one.save(fields(one, ['city']));
      const [mine] = one.sent;
      assert.deepEqual([one.sent.length, mine.intent, mine.label, mine.revision, mine.key === 't'], [1, 'view.save', 'Team', undefined, false], level);
      assert.deepEqual([mine.settings.filter_fields, mine.settings.x_host, mine.roles], [['city'], 1, {editors: ['write']}], level);
      assert.deepEqual([one.held.get('t'), one.open(), one.head.viewChanged, one.said], [was, mine.key, false, []], level);
    }
  }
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
