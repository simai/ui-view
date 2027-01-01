import assert from 'node:assert/strict';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';

// Acceptance of 1.30.1: a list whose first answer is printed in the page as a table,
// while its default view is kept as a board or as cards, stayed a table. The view
// judged the kept kind by the printed answer, before the port: the head knows no kinds
// but the table then, and a port that answered the same rows was not asked again.
// By real loads: tests/browser/view-opening-kind.browser.mjs.
globalThis.SF = {notify: () => ({close() {}})};
await realRenderers();
const {DataView, ListHead, connect, tick} = await import('./fixtures/view-harness.mjs');

const KINDS = ['table', 'cards', 'board'];
const plain = (value) => JSON.parse(JSON.stringify(value));
const settle = async () => { for (let turn = 0; turn < 12; turn += 1) await tick(); };

// The real view and its real head (nothing drawn). The page prints an answer, the port comes later.
async function opened({kind = 'cards', query = null, layout = null, same = true, kept = null, allowed = KINDS, printed = true, head = true} = {}) {
  const views = [{key: 'all', label: 'All', default: true, settings: {layout: kind}}, {key: 'mine', label: 'Mine', settings: {layout: 'table'}}];
  const answer = (asked = {}, title = 'a') => ({columns: [{key: 'title', label: 'Title'}], records: [{id: '1', revision: '1', title}], total: 1, saved_views: views,
    echo: {filters: {}, search: '', sort: [], page: 1, per_page: 20, view: {id: 'all', type: 'table', ...asked.view}}});
  const view = new DataView();
  view.setAttribute('collection', 'orders');
  if (layout) view.setAttribute('layout', layout);
  view.canDrawLayout = (one) => KINDS.includes(one);
  view._storedPreferences = () => (kept ? {lastView: kept} : {});
  const switched = [];
  const real = view.switchLayout;
  view.switchLayout = function switchLayout(one, options) {
    const before = this.layoutKind;
    const done = real.call(this, one, options);
    if (this.layoutKind !== before) switched.push(this.layoutKind);
    return done;
  };
  if (printed) view._firstAnswer = {...answer(), ...(query ? {query} : {})};
  const one = new ListHead(view, {text: (key) => key, raise() {}});
  Object.assign(one, {render() {}, attach() {}, detach() {}});
  Object.defineProperty(view, '_head', {get: () => (head ? one : null), set() {}});
  connect(view);
  await settle();
  const before = view.layoutKind;
  const asked = [];
  view.setHostPort({version: '1.19.0', capabilities: ['saved-views'], describe: () => ({fields: [], layouts: allowed}), raise: async (intent, payload) => {
    if (intent !== 'query.change') return {answer: 'applied'};
    asked.push(plain(payload.query));
    return {answer: 'applied', sequence: payload.sequence, data: answer(payload.query, same ? 'a' : 'b')};
  }});
  await settle();
  return {view, before, switched, asked};
}

for (const kind of ['cards', 'board']) for (const same of [true, false]) {
  test(`a printed table, the default view kept as ${kind}, the port answers ${same ? 'the same rows' : 'other rows'}: one switch`, async () => {
    const {view, before, switched, asked} = await opened({kind, same});
    assert.equal(before, 'table', 'as printed until the port is there');
    assert.deepEqual([view.layoutKind, switched], [kind, [kind]]);
    assert.deepEqual(plain(asked.at(-1).view), {id: 'all', type: kind});
  });
}

test('a printed query that names no kind leaves the kept one: the echo is no choice', async () => {
  for (const query of [{page: 1, per_page: 20}, {view: {id: 'all'}, page: 1, per_page: 20}]) {
    const {view, switched} = await opened({query});
    assert.deepEqual([view.layoutKind, switched], ['cards', ['cards']]);
  }
});

test('a kind the page names is the one it opens in: in the printed query, in layout', async () => {
  for (const named of [{query: {view: {id: 'all', type: 'table'}, page: 1, per_page: 20}}, {layout: 'table'}]) for (const same of [true, false]) {
    const {view, switched} = await opened({...named, same});
    assert.deepEqual([view.layoutKind, switched], ['table', []]);
  }
});

test('the view the person opened last goes before the default one and its kind', async () => {
  const {view, switched} = await opened({kept: 'mine'});
  assert.deepEqual([view.layoutKind, view.query.view?.id, switched], ['table', 'mine', []]);
});

test('a kind the host does not allow is not opened', async () => {
  const {view, switched} = await opened({allowed: ['table']});
  assert.deepEqual([view.layoutKind, switched], ['table', []]);
});

test('as before: nothing printed, and a list with no head', async () => {
  assert.equal((await opened({printed: false})).view.layoutKind, 'cards');
  assert.equal((await opened({head: false})).view.layoutKind, 'cards');
});
