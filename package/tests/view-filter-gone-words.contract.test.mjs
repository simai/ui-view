import assert from 'node:assert/strict';
import test from 'node:test';
import {DataView, FakeChild, connect, json, tick} from './fixtures/view-harness.mjs';

// «Сохранить» into a saved filter that was deleted meanwhile (a filter.update
// conflict whose data.saved_filters no longer holds it): the words said «repeat
// the action», which nothing is left to repeat on. In a browser:
// tests/browser/view-filter-update-conflict.browser.mjs, the gone hosts.
const F1 = {id: 'f1', name: 'New sites', revision: 'r1', filters_chosen: []};
const F2 = {id: 'f2', name: 'Other', revision: 'q1', filters_chosen: []};
async function said(answer, intent = 'filter.update') {
  const view = new DataView();
  view.ownerDocument = {createElement: (tag) => new FakeChild(tag)};
  const notices = [];
  const events = [];
  view.notify = (text, options) => { notices.push({text, ...options}); return view; };
  connect(view);
  view.setHostPort({version: '1.18.0', capabilities: ['saved-filters'], raise: async (asked, payload) => (asked === 'query.change'
    ? {answer: 'applied', sequence: payload.sequence, data: {records: [{id: '1'}], columns: [{key: 'title'}], total: 1, saved_filters: [F1, F2],
      echo: {filters: {}, search: '', sort: [], page: 1, per_page: 25}}}
    : structuredClone(answer))});
  await tick(); await tick();
  view.addEventListener('sf-view-answer', (event) => events.push(event.detail));
  notices.length = 0;
  await view._raise(intent, {id: 'f1', revision: 'r1'});
  return {texts: notices.map((one) => one.text), kind: notices[0]?.kind, event: events.at(-1)};
}
const words = (code) => json(`src/smart/view/lang/${code}.json`).runtime;
const gone = words('en')['notice-filter-gone'];

test('a deleted filter is said to be deleted, whatever the reason code; the state event is as before', async () => {
  for (const answer of [{answer: 'conflict', data: {saved_filters: [F2]}}, {answer: 'conflict', current_revision: 'r2', data: {saved_filters: []}},
    {answer: 'conflict', reason: 'stale-revision', data: {saved_filters: [F2]}}]) {
    const got = await said(answer);
    assert.deepEqual(got.texts, [gone]);
    assert.equal(got.kind, 'warning');
    assert.equal('filterGone' in got.event, false);
  }
});

test('the host\'s own sentence wins; a filter still listed, or no list, keeps the words of a conflict', async () => {
  assert.deepEqual((await said({answer: 'conflict', message: 'Anna deleted it', data: {saved_filters: [F2]}})).texts, ['Anna deleted it']);
  for (const answer of [{answer: 'conflict', current_revision: 'r2'}, {answer: 'conflict', data: {saved_filters: [{...F1, revision: 'r2'}, F2]}}]) {
    assert.deepEqual((await said(answer)).texts, [words('en')['notice-conflict']]);
  }
});

test('both languages have the words, and neither asks to repeat', () => {
  for (const code of ['ru', 'en']) {
    assert.ok(words(code)['notice-filter-gone'], code);
    assert.doesNotMatch(words(code)['notice-filter-gone'], /повторите|repeat/iu);
  }
});

test('the version: sf-view 1.53.11 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((one) => one.version === '1.53.11')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, json('src/smart/view/smart.manifest.json').compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.53.10' && one.to === '1.53.11'));
  }
});
