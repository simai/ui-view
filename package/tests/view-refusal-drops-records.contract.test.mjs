import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import test from 'node:test';
import {badgeColour} from '../src/smart/view-common/present-names.js';
import {DataView, FakeChild, connect, json, root, tick} from './fixtures/view-harness.mjs';

// A query the host refuses leaves no record of the last answer on the board and
// the calendar (desk note 6-1 of view 1.28.4): both kept the old records, also
// when access was refused, and only a notice told it. In their place stands
// what the table says. By real presses: tests/browser/view-refusal-drops-records.browser.mjs.
const plain = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const RECORDS = [{id: 'one', status: 'new', day: '2026-12-24'}, {id: 'two', status: 'new', day: '2026-12-25'}];
const answered = (payload, kind) => ({answer: 'applied', sequence: payload.sequence, data: {
  records: RECORDS, columns: [{key: 'title'}, {key: 'status', type: 'choice'}, {key: 'day', type: 'date'}], total: 2,
  layouts: {board: {lane_field: 'status'}, calendar: {date_field: 'day'}},
  ...(kind === 'board' ? {lanes: [{value: 'new', total: 9, records: RECORDS, cursor: 'c1'}]} : {}),
  echo: {filters: {}, search: payload.query?.search ?? '', sort: [], page: 1, per_page: 25},
}});
async function viewOf(kind) {
  const view = new DataView();
  const element = new FakeChild(`sf-view-${kind}`);
  element.appendLane = () => {};
  element.setAttribute('slot', 'content');
  view.append(element);
  view.setAttribute('layout', kind);
  connect(view);
  let answer = (payload) => answered(payload, kind);
  let undated = () => ({answer: 'applied', data: {records: [{id: 'none'}], total: 1}});
  const raise = (_intent, payload) => (payload.reason === 'undated' ? undated(payload) : answer(payload));
  view.setHostPort({version: '1.18.0', capabilities: ['row-actions'], raise});
  await tick(); await tick();
  return {view, element, ask: async (next, patch = {search: 'x'}) => { answer = next; await view.changeQuery(patch, 'search'); await tick(); await tick(); }, undated: (next) => { undated = next; }};
}
const shown = (kind, element) => (kind === 'board' ? element.lanes.flatMap((lane) => lane.records) : [...element.records, ...element.undated]);
const refusal = (reason, more = {}) => (payload) => ({answer: 'refused', reason, sequence: payload.sequence, ...more});

for (const kind of ['board', 'calendar']) {
  test(`${kind}: a refused query takes the old records away and says why`, async () => {
    const {view, element, ask} = await viewOf(kind);
    assert.equal(shown(kind, element).length, kind === 'board' ? 2 : 3, 'the answered records are drawn');
    assert.equal(element.emptyContext, null);
    await ask(refusal('query_invalid', {message: 'Too long'}));
    assert.deepEqual(plain(shown(kind, element)), []);
    assert.deepEqual(plain(element.emptyContext), {kind: 'error', message: 'Too long', refused: true, hint: 'Change the search or the filters'});
    await ask(refusal('access_denied'));
    assert.deepEqual(plain(shown(kind, element)), []);
    assert.deepEqual(plain(element.emptyContext), {kind: 'no-access'});
    // The next answer brings the records back.
    await ask((payload) => answered(payload, kind), {search: ''});
    assert.equal(shown(kind, element).length, kind === 'board' ? 2 : 3);
    assert.equal(element.emptyContext, null);
    assert.equal(view.getAttribute('data-state'), 'populated');
  });

  test(`${kind}: a load that fails says so in place of the records, as the table does, and keeps them`, async () => {
    const away = (more = {}) => (payload) => ({answer: 'unavailable', reason: 'down', sequence: payload.sequence, ...more});
    const thrown = () => { throw new Error('No connection'); };
    const count = kind === 'board' ? 2 : 3;
    for (const [answer, brick] of [[away({message: 'The list is being built'}), {kind: 'error', message: 'The list is being built'}],
      [away(), {kind: 'error'}], [thrown, {kind: 'error'}]]) {
      const {view, element, ask} = await viewOf(kind);
      await ask(answer);
      assert.deepEqual(plain(element.emptyContext), brick, 'with «Повторить»: nothing says refused');
      assert.equal(view.getAttribute('data-state'), 'error');
      assert.equal(shown(kind, element).length, count, 'the records are not lost');
      // Asked again: they are drawn while the answer is on its way.
      let give;
      const going = ask((payload) => new Promise((done) => { give = () => done(answered(payload, kind)); }), {search: ''});
      await tick();
      assert.equal(element.emptyContext, null);
      give();
      await going;
      assert.equal(element.emptyContext, null);
      assert.equal(shown(kind, element).length, count);
    }
    const refused = await viewOf(kind);
    await refused.ask(refusal('access_denied'));
    await refused.ask(away());
    assert.deepEqual(plain(refused.element.emptyContext), {kind: 'error'}, 'after a refusal: nothing to bring back');
  });
}

test('the cards draw the reason of a failed load over the records they hold, and an empty list only without any', async () => {
  const text = readFileSync(resolve(root, 'src/smart/view-cards/index.js'), 'utf8');
  const line = text.match(/^ {8}const empty = .*;$/mu)[0];
  const fix = text.match(/^ {8}if \(empty && state === "error"\).*;$/mu)[0];
  const emptyOf = (state, records, _empty) => new Function('state', 'records', `${line}\n${fix}\nreturn empty;`).call({_empty}, state, records);
  assert.deepEqual(emptyOf('error', RECORDS, {kind: 'error', message: 'The list is being built'}), {kind: 'error', message: 'The list is being built'});
  assert.deepEqual(emptyOf('error', RECORDS, null), {kind: 'error'});
  for (const state of ['loading', 'populated', 'empty', 'no-access']) assert.equal(emptyOf(state, RECORDS, null), null, state);
  assert.deepEqual(emptyOf('empty', [], null), {kind: 'no-data'});
  assert.match(readFileSync(resolve(root, 'src/smart/view-cards/js/templates/default.js'), 'utf8'), /context\.selectable && !context\.empty && context\.bulkBar/u, 'no selection bar over it');
});

test('calendar: the records without a date go when their own query is refused', async () => {
  const {element, ask, undated} = await viewOf('calendar');
  assert.equal(element.undated.length, 1);
  undated(() => ({answer: 'refused', reason: 'access_denied'}));
  await ask((payload) => answered(payload, 'calendar'));
  assert.deepEqual(plain(element.undated), []);
  assert.equal(element.records.length, 2);
  assert.equal(element.emptyContext, null);
});

test('board: «Показать ещё» of one lane that is refused keeps the board, as before', async () => {
  const {view, element} = await viewOf('board');
  view.hostPort = {...view.hostPort, raise: async (_intent, payload) => refusal('query_invalid')(payload)};
  await view._onBoardEvent({type: 'sf-view-board-more', target: {closest: () => element}, detail: {lane: 'new', cursor: 'c1'}});
  assert.equal(shown('board', element).length, 2);
  assert.equal(element.emptyContext, null);
});

test('«Повторить» in the brick asks the host again', async () => {
  for (const kind of ['board', 'calendar']) {
    const {view, element} = await viewOf(kind);
    const asked = [];
    view.refresh = async (reason) => { asked.push(reason); };
    await view._onEvent({type: `sf-view-${kind}-refresh`, target: {closest: () => element}});
    assert.deepEqual(asked, ['retry'], kind);
  }
});

test('the boards of another layout do not come back after a refusal', async () => {
  const {view, ask} = await viewOf('board');
  await ask(refusal('access_denied'));
  assert.deepEqual(plain(view.boardLanes), []);
  assert.deepEqual(plain(view._calendarRecords), []);
});

// The templates, with a stand-in for lit's html that joins what is written.
const flat = (value) => (value === null || value === undefined || value === '' ? '' : Array.isArray(value) ? value.map(flat).join('') : typeof value === 'object' ? JSON.stringify(value) : String(value));
const htmlOf = (strings, ...values) => strings.reduce((text, part, at) => text + part + (at < values.length ? flat(values[at]) : ''), '');
const templateOf = (kind, name) => {
  const text = readFileSync(resolve(root, `src/smart/view-${kind}/js/templates/default.js`), 'utf8').replace(/^import .*;\n/gmu, '').replace(/^export /gmu, '');
  return new Function('html', 'nothing', 'repeat', 'barLanes', 'onDay', 'placeTimed', 'weekday', 'badgeColour', `${text}; return ${name};`)(htmlOf, '', (list, _key, draw) => list.map(draw), () => [], () => false, () => [], () => 0, badgeColour);
};
const component = {word: (key) => key, periodTitle: 'December', laneCountOf: () => ({text: '9'}), laneSumsOf: () => [], recordTitle: (record) => record.id, cap: (text) => text, dayName: (day) => day, monthTitle: () => '', locale: 'en'};
const boardContext = {component, size: '1/2', lanes: [{value: 'new', label: 'New', total: 9, records: RECORDS}], cardFields: [], selected: new Set(['one']), pending: new Map(), refusals: new Map(), loadingLanes: new Set(), selectable: true, actions: [], label: 'Board', message: ''};
const calendarContext = {component, size: '1/2', mode: 'list', modes: ['month', 'list'], options: {}, range: {days: ['2026-12-24']}, events: [], undated: [], undatedTotal: 4, selected: new Set(), pending: new Map(), label: 'Calendar', message: ''};

test('the board and the calendar draw the brick in place of the records', () => {
  const board = templateOf('board', 'renderViewBoardTemplate');
  assert.match(board({...boardContext, empty: null}), /data-id=one/u);
  const refused = board({...boardContext, empty: {kind: 'error', refused: true, message: 'Too long', hint: 'Change it'}});
  assert.doesNotMatch(refused, /data-id=|__lanes|data-bulk|data-clear/u, 'no card, no lane, no selection bar');
  assert.match(refused, /<sf-empty-state kind=error[^>]*heading=Too long\s+text=Change it\s+\.actions=>/u);
  assert.match(board({...boardContext, empty: {kind: 'no-access', message: 'Closed'}}), /kind=no-access[^>]*text=Closed/u);
  const calendar = templateOf('calendar', 'renderViewCalendarTemplate');
  assert.match(calendar({...calendarContext, empty: null}), /undated-text[\s\S]*__main/u);
  const asked = calendar({...calendarContext, empty: {kind: 'error', refused: true, message: 'Too long', hint: 'Change it'}});
  assert.match(asked, /data-page="1"/u, 'the days can be changed: they are part of the query');
  assert.doesNotMatch(asked, /__main|undated-text/u);
  assert.doesNotMatch(calendar({...calendarContext, empty: {kind: 'no-access'}}), /__bar|__main/u, 'as the table draws no toolbar');
});

test('the versions: sf-view 1.53.9 (patch), sf-view-board 1.6.0 and sf-view-calendar 1.4.0 (minor), journalled', () => {
  for (const [folder, version, from, kind] of [['view', '1.53.9', '1.53.8', 'patch'], ['view-board', '1.6.0', '1.5.5', 'minor'], ['view-calendar', '1.4.0', '1.3.5', 'minor']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    assert.equal(component.version, manifest.version);
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, kind);
    for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === version));
    }
    if (folder !== 'view') assert.ok(manifest.events[`sf-${folder}-refresh`]);
  }
});

test('the versions: sf-view 1.53.12 and sf-view-cards 1.7.3 (patch), journalled', () => {
  for (const [folder, version, from] of [['view', '1.53.12', '1.53.11'], ['view-cards', '1.7.3', '1.7.2']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    assert.equal(component.version, manifest.version);
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, 'patch');
    for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === version));
    }
  }
});
