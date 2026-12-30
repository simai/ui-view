import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {list, settle} from './fixtures/marked-list.mjs';

// «Для всех (N)» under a search (sf-view 1.57.0, 2026-12-28): the payload had the
// filters alone, the host answered with the number of the whole list, and the next
// press acted on all of it. simai.dataview-port 1.20.0 (a draft) adds the search.
const VERSIONS = JSON.parse(readFileSync(new URL('../src/smart/view/index.js', import.meta.url), 'utf8').match(/const SUPPORTED_PORT_VERSIONS = (\[[^\]]+\]);/u)[1]);
const EARLIER = VERSIONS.filter((one) => one !== '1.20.0');
// The bar offers all the records with their number, and says so once they are chosen.
const offered = (one) => one.host._bulkBar.getAttribute('total');

async function found(version, {own = false} = {}) {
  const one = await list({total: 22});
  one.table.contains = () => false;
  one.pagination.closest = () => one.host;
  const port = one.host.hostPort;
  const all = [...one.store.ids];
  const searched = {...port, version, raise: (intent, payload) => {
    // The search finds three, the list without it holds 22.
    if (intent === 'query.change') one.store.ids = payload.query.search ? all.slice(0, 3) : all;
    return port.raise(intent, payload);
  }};
  one.host.setHostPort(searched);
  if (own) {
    one.pagination.removeAttribute('data-sf-view-for-all');
    one.pagination.setAttribute('show-action-for-all', 'true');
  }
  await settle();
  one.search = async (text) => { await one.read({search: text, page: 1}, 'search'); await one.mark(['2']); };
  one.store.act = (payload) => {
    const total = payload.search ? 3 : 22;
    return payload.confirmed_total === total ? undefined : {answer: 'conflict', reason: 'total-changed', current_total: total};
  };
  return one;
}

test('1.20.0: offered under a search, and the search goes with the number of what it finds', async () => {
  const one = await found('1.20.0');
  await one.search('coffee');
  assert.equal(offered(one), '3');
  one.host._setBulkForAll(true);
  await one.press('all');
  assert.deepEqual(one.store.asked, [['bulk.apply_under_filter', {action_id: 'archive', filters: {}, confirmed_total: 3, search: 'coffee'}]]);
  one.store.asked.length = 0;
  await one.search('');
  one.host._setBulkForAll(true);
  await one.press('all');
  assert.deepEqual(one.store.asked, [['bulk.apply_under_filter', {action_id: 'archive', filters: {}, confirmed_total: 22, search: ''}]]);
});

for (const own of [false, true]) {
  test(`every earlier edition${own ? ', the attribute written by the page' : ''}: not offered and not sent under a search, whoever asks`, async () => {
    for (const version of own ? ['1.19.0'] : EARLIER) {
      const one = await found(version, {own});
      await one.mark(['2']);
      assert.equal(offered(one), '22', version);
      one.host._setBulkForAll(true);
      await one.search('coffee');
      assert.equal(offered(one), null, version);
      assert.equal(one.pagination.getAttribute('show-action-for-all'), own ? 'true' : null, version);
      const said = [];
      one.host.notify = (text) => { if (text) said.push(text); };
      for (const press of [() => one.press('all'), () => one.pagination.sfEmit('apply', {scope: 'filter', action: 'archive', total: 3})]) await press();
      const answer = await one.host.applyUnderFilter('archive', 3);
      assert.deepEqual([answer.answer, answer.reason], ['unavailable', 'search-not-read'], version);
      assert.deepEqual(one.store.asked, [], `${version}: nothing is sent`);
      assert.deepEqual(said, Array(3).fill('The action is unavailable.'), `${version}: said in words`);
      // Without the search it is as it was, and the payload too.
      await one.search('');
      assert.equal(offered(one), '22', version);
      one.host._setBulkForAll(true);
      await one.press('all');
      assert.deepEqual(one.store.asked, [['bulk.apply_under_filter', {action_id: 'archive', filters: {}, confirmed_total: 22}]], version);
    }
  });
}

test('a page that adds the search itself gives the same value: one search, not two', async () => {
  const one = await found('1.20.0');
  const {raise} = one.host.hostPort;
  one.host.hostPort.raise = (intent, payload) => {
    if (intent !== 'bulk.apply_under_filter') return raise(intent, payload);
    assert.equal(payload.search, one.host.query.search);
    return raise(intent, {...payload, search: one.host.query.search});
  };
  await one.search(' Coffee ');
  one.host._setBulkForAll(true);
  await one.press('all');
  assert.deepEqual(one.store.asked, [['bulk.apply_under_filter', {action_id: 'archive', filters: {}, confirmed_total: 3, search: ' Coffee '}]]);
});

test('the number of the query before is not confirmed for the one asked', async () => {
  const one = await found('1.19.0');
  await one.mark(['2']);
  one.host._setBulkForAll(true);
  const {raise} = one.host.hostPort;
  let land;
  one.host.hostPort.raise = (intent, payload) => {
    if (intent === 'query.count') return Promise.resolve({answer: 'applied', data: {total: 7}});
    return intent === 'query.change' ? new Promise((next) => { land = () => next(raise(intent, payload)); }) : raise(intent, payload);
  };
  one.host.changeQuery({filters: {status: ['b']}, page: 1}, 'filter');
  await settle();
  // The choice went with its query (bulk-choice-of-filter); a page may still ask.
  await one.host.applyUnderFilter('archive', 22);
  assert.deepEqual(one.store.asked, [], '22 were of the list before');
  assert.equal(one.host.total, 7, 'the number of this one is shown first');
  land();
});

test('a conflict of a list left meanwhile does not put its number over this one', async () => {
  const one = await found('1.19.0');
  await one.mark(['2']);
  one.host._setBulkForAll(true);
  let answer;
  const {raise} = one.host.hostPort;
  one.host.hostPort.raise = (intent, payload) => (intent === 'bulk.apply_under_filter' ? new Promise((next) => { answer = next; }) : raise(intent, payload));
  one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all'}});
  await settle();
  one.store.ids = one.store.ids.slice(0, 5);
  await one.read({search: 'coffee', page: 1}, 'search');
  assert.equal(one.host.total, 3);
  answer({answer: 'conflict', reason: 'total-changed', current_total: 40});
  await settle();
  assert.equal(one.host.total, 3);
});
