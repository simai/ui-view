import assert from 'node:assert/strict';
import test from 'node:test';
import * as barActions from '../src/smart/bulk-actions/js/actions.js';
import {fromSource} from './fixtures/class-harness.mjs';
import {connect, DataView, json, tick} from './fixtures/view-harness.mjs';

// Larena, 2026-12-27: a group action answered `applied` with the host's own
// message was said twice, the second time as «Готово: N» with the number of the
// marked rows, false when the host did some of them. With a message the bar says
// no result. The Framework's own bar (sf-bulk-actions) under the real sf-view;
// on screen: tests/browser/view-bulk-host-words.browser.mjs.
const Bar = fromSource('src/smart/bulk-actions/index.js', 'SfBulkActions', {...barActions});
const WORDS = 'Опубликовано 1 из 2: у второй записи нет адреса.';
const TOTAL = 40;
const notices = [];
globalThis.SF = {...globalThis.SF, notify: (options) => { notices.push(options); return {close() {}}; }};

async function press({answer, scope = 'selection', place = 'row', action = 'publish'}) {
  const host = new DataView();
  connect(host);
  const asked = [];
  host.setHostPort({version: '1.19.0', capabilities: ['row-actions', 'bulk-under-filter'], raise: async (intent, payload) => {
    if (intent === 'query.change') {
      return {answer: 'applied', sequence: payload.sequence, data: {total: TOTAL, columns: [{key: 'title', role: 'title'}],
        records: ['7', '8'].map((id) => ({id, revision: '1', title: `Запись ${id}`, actions: []}))}};
    }
    asked.push(intent);
    return answer;
  }});
  await tick(); await tick();
  const bar = new Bar();
  const order = [];
  const lines = [];
  const setAttribute = bar.setAttribute.bind(bar);
  bar.setAttribute = (name, value) => { const before = bar.getAttribute(name); setAttribute(name, value); bar.attributeChangedCallback(name, before, String(value)); };
  Object.assign(bar, {actions: ['publish', 'delete'].map((id) => ({id, text: id})), sfWord: (key, {vars, count} = {}) => [key, count, ...Object.values(vars ?? {})].filter((one) => one !== undefined).join(' '),
    // The live region speaks 300 ms later; here at once.
    say: (text) => { lines.push(typeof text === 'function' ? text() : text); }});
  Object.defineProperty(bar, 'actionList', {get: () => bar.actions});
  bar.result = (one) => { order.push(['result', JSON.parse(JSON.stringify(one))]); return bar.showResult(one); };
  bar.setAttribute('place', place);
  bar.setAttribute('count', '2');
  bar.setAttribute('total', String(TOTAL));
  if (scope === 'all') {
    setAttribute('all-selected', '');
    // What the view keeps of a choice of all (bulk-choice-of-filter).
    host._allOf = {key: host._markKey(), search: '', filters: {}, total: TOTAL, exact: true};
  }
  host._bulkBar = bar;
  host._bulkIds = () => ['7', '8'];
  host.clearSelection = () => { order.push(['clear']); bar.removeAttribute('all-selected'); bar.setAttribute('count', '0'); };
  let answered;
  bar.onEmit = (verb, detail) => { if (verb === 'action') answered = host._onBulkBarAction({detail}); };
  lines.length = 0; notices.length = 0;
  await bar.runAction(bar.actions.find((one) => one.id === action));
  await answered;
  clearTimeout(bar._doneTimer);
  return {bar, order, lines, asked, state: bar.runState, count: bar.getAttribute('count')};
}

for (const scope of ['selection', 'all']) for (const place of ['row', 'dock']) for (const status of [undefined, 'warning']) for (const action of ['publish', 'delete']) {
  test(`applied with the host's words: the bar says no result (${scope}, ${place}, ${status ?? 'no message_status'}, ${action})`, async () => {
    const got = await press({scope, place, action, answer: {answer: 'applied', message: ` ${WORDS} `, ...(status ? {message_status: status} : {})}});
    const clears = place !== 'row' || action === 'delete';
    assert.deepEqual(got.asked, [scope === 'all' ? 'bulk.apply_under_filter' : 'bulk.apply_selected']);
    assert.deepEqual(got.order, clears ? [['clear']] : [], 'the marks as before, and no result');
    assert.deepEqual([got.count, got.state], clears ? ['0', 'hidden'] : ['2', 'shown'], 'not left running');
    assert.deepEqual(got.lines, clears ? ['cleared-text'] : [], 'the live region says no result');
    assert.deepEqual(notices.map((one) => [one.status, one.title]), status ? [['warning', WORDS]] : [], 'the view says a warning\'s words, the page any other');
  });
}

for (const [name, message] of [['none', undefined], ['empty', ''], ['blank', ' \n '], ['not a string', 5]]) {
  for (const scope of ['selection', 'all']) for (const place of ['row', 'dock']) for (const action of ['publish', 'delete']) {
    test(`applied, message ${name}: the result as before (${scope}, ${place}, ${action})`, async () => {
      const got = await press({scope, place, action, answer: {answer: 'applied', message}});
      const ok = scope === 'all' ? TOTAL : 2;
      const result = ['result', {id: action, ok, failed: []}];
      assert.deepEqual(got.order, place !== 'row' || action === 'delete' ? [['clear'], result] : [result]);
      // The row says it in a notice, the dock in place of the count (C441).
      if (place === 'row') assert.deepEqual(notices.map((one) => one.title), [`done-text ${ok}`]);
      else assert.deepEqual([got.state, got.lines.at(-1)], ['done', `done-text ${ok}`]);
    });
  }
}

for (const [name, answer, reason] of [
  ['refused', {answer: 'refused', reason: 'action-not-allowed', message: WORDS}, WORDS],
  ['unavailable', {answer: 'unavailable', reason: 'port-error', message: WORDS}, WORDS],
  ['conflict', {answer: 'conflict', message: WORDS, conflicts: [{id: '8', current_revision: '2'}]}, WORDS],
]) {
  test(`${name} with the host's words: the rows and the reason in the bar, as before`, async () => {
    const got = await press({answer});
    assert.equal(got.order.length, 1);
    const [[verb, {ok, failed}]] = got.order;
    assert.deepEqual([verb, ok, failed.map((one) => [one.id, one.text]), got.state, got.count], ['result', 0, [['7', 'Запись 7'], ['8', 'Запись 8']], 'result', '2']);
    assert.equal(failed[0].reason, reason);
    assert.equal(failed[1].reason === reason, name !== 'conflict', 'a row the conflict names says it changed');
    assert.deepEqual((await press({answer, scope: 'all'})).order, [], 'all under the filter: the view\'s own notice says it');
  });
}

test('sf-view 1.56.4 is a patch, journalled', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((entry) => entry.version === '1.56.4')?.kind, 'patch');
  for (const one of [component['x-registry'], json('src/smart/view/smart.manifest.json')]) assert.ok(one.compatibility.migrations.some((entry) => entry.from === '1.56.3' && entry.to === '1.56.4'));
});
