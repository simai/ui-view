import assert from 'node:assert/strict';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';
import {DataView, connect} from './fixtures/view-harness.mjs';

// The reset of the empty state goes with the press, and the focus that stood on it fell
// to the page. The table hands it to its own toolbar; under a list head the head gives it
// back once the list is read (view-head-focus-back.contract.test.mjs).
// By real presses: tests/browser/empty-reset-focus.browser.mjs.
function empty(t, {scope = 'both', filter = true, bar = true} = {}) {
  const body = {name: 'page'};
  const page = {activeElement: body, body};
  const button = (name) => ({name, focus() { page.activeElement = this; }});
  const reset = button('reset');
  const listeners = {};
  const Table = tableClass();
  Table.prototype.addEventListener = (type, listener) => { listeners[type] = listener; };
  const one = new Table();
  one.closeContextMenu = () => {};
  one.emptyContext = {kind: 'nothing-found', reset: scope};
  const toolbar = {querySelector: (selector) => (selector.includes('sf-search-input') ? button('search') : filter && selector.includes('.sf-table-list-filter button') ? button('filter') : null)};
  one.querySelector = (selector) => (bar && selector === ':scope > .sf-table > .sf-table-toolbar' ? toolbar : null);
  const was = globalThis.document;
  globalThis.document = page;
  t.after(() => { globalThis.document = was; });
  const press = () => listeners['sf-empty-state-action']({detail: {id: 'reset-query'}, target: {contains: (node) => node === reset}, stopPropagation() {}});
  return {one, page, body, button, reset, press};
}

for (const scope of ['search', 'filters', 'both']) test(`the table’s reset, ${scope}: the focus on it is handed to «Фильтр»`, (t) => {
  const {page, reset, press} = empty(t, {scope});
  page.activeElement = reset;
  press();
  assert.equal(page.activeElement.name, 'filter');
});

test('a table that offers no filter: to its search; one with no toolbar leaves the focus where it is', (t) => {
  const bare = empty(t, {filter: false});
  bare.page.activeElement = bare.reset;
  bare.press();
  assert.equal(bare.page.activeElement.name, 'search');
  const none = empty(t, {bar: false});
  none.page.activeElement = none.reset;
  none.press();
  assert.equal(none.page.activeElement, none.reset);
});

test('a focus that stands elsewhere is left, and none is made', (t) => {
  for (const name of ['other', 'page']) {
    const {page, body, button, press} = empty(t);
    const place = name === 'page' ? body : button(name);
    page.activeElement = place;
    press();
    assert.equal(page.activeElement, place);
  }
});

test('the view: the reset of the table and of the cards, pressed with the focus on it, is told to the head', () => {
  const view = new DataView();
  connect(view);
  let told = 0;
  view._head = {waitReset() { told += 1; }};
  const press = (id, on) => { for (const heard of view.listeners.get('sf-empty-state-action') ?? []) heard({type: 'sf-empty-state-action', detail: {id}, target: {contains: () => on}}); };
  press('reset-query', true); press('reset', true);
  assert.equal(told, 2);
  press('reset-query', false); press('retry', true); press('create', true);
  assert.equal(told, 2, 'a focus elsewhere, and another button');
  view._head = null;
  press('reset', true);
});
