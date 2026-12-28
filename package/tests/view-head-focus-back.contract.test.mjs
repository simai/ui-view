import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

// A press that changes the filter draws its button anew, or finds it shut while the
// list is read: the focus is given back when the read has ended (sf-view 1.57.7).
// By real presses: tests/browser/view-another-list.browser.mjs.
const source = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, 'const menuOpen = null;');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

function stand({chips = ['city', 'status'], inside = true} = {}) {
  const body = {}; const page = {activeElement: body, body}; globalThis.document = page;
  const button = (name) => ({getClientRects: () => [1], focus() { page.activeElement = name; }});
  // Drawn, the button inside carries the attribute; not drawn yet, its host.
  const chip = (name) => (inside ? {...button(name), getAttribute: () => name, matches: () => true, querySelector: () => null} : {getAttribute: () => name, matches: () => false, querySelector: () => button(name)});
  const view = {query: {filters: {status: {operator: 'in', values: ['new']}}, filters_chosen: ['status']}, savedViews: [], savedFilters: [], renders: () => true, _dataState: 'populated',
    changeQuery() { view._dataState = 'loading'; page.activeElement = body; }};
  const head = new ListHead(view, {text: String, raise() {}});
  head.description = {fields: [{key: 'status', label: 'Status', propertyType: 'choice'}]};
  head.render = () => {}; head._closeOpen = () => { head.open = null; };
  const shown = {chips};
  head.root = {isConnected: true, querySelector: () => ({querySelector: () => button('filter')}), querySelectorAll: (selector) => (selector === '[data-fields] [data-field]' ? shown.chips.map(chip) : [])};
  const end = (state = 'populated') => { view._dataState = state; head._layListLeft(); };
  return {head, page, body, end, shown};
}
const click = (head, name) => head._onClick({target: {closest: (selector) => (selector === `[data-${name}]` ? {getAttribute: () => 'status'} : null)}});
const act = (head, name) => { head.open = {kind: 'value:status'}; head._onPanelClick({target: {closest: (selector) => (selector === '[data-act]' ? {getAttribute: () => name} : null)}}, {querySelectorAll: () => []}); };

test('after a field’s window: its own button, when the read has ended, refused or not', () => {
  for (const state of ['populated', 'empty', 'error']) {
    const one = stand(); act(one.head, 'value-reset');
    one.head._layListLeft();
    assert.equal(one.page.activeElement, one.body, 'not while the list is read');
    one.end(state);
    assert.equal(one.page.activeElement, 'status', state);
  }
});
test('the Framework’s window: the same', async () => {
  const one = stand(); Object.defineProperty(one.head, 'filterWindow', {value: {open: async () => ({action: 'reset'})}});
  await one.head._openWindow('status', {});
  one.end();
  assert.equal(one.page.activeElement, 'status');
});
test('a button whose attribute stands on its host is found too', () => {
  const one = stand({inside: false}); act(one.head, 'value-apply'); one.end();
  assert.equal(one.page.activeElement, 'status');
});
test('the field is gone, «Очистить» or the cross of a field: the filter’s button', () => {
  for (const name of ['clear', 'unchoose']) { const one = stand(); click(one.head, name); one.end(); assert.equal(one.page.activeElement, 'filter', name); }
  const gone = stand({chips: ['city']}); act(gone.head, 'value-reset'); gone.end();
  assert.equal(gone.page.activeElement, 'filter');
});
test('a window that lets the focus go only after the read has ended is waited for', async () => {
  const one = stand(); act(one.head, 'value-reset'); one.page.activeElement = 'the window'; one.end(); one.end();
  assert.equal(one.page.activeElement, 'the window');
  one.page.activeElement = one.body; await wait(80);
  assert.equal(one.page.activeElement, 'status');
});
test('a focus that stands is left, and so is a list read by itself', async () => {
  const one = stand(); act(one.head, 'value-reset'); one.page.activeElement = 'search'; one.end(); await wait(80);
  assert.equal(one.page.activeElement, 'search');
  one.head.root.isConnected = false; await wait(80);
  assert.equal(one.head._focusBack, null, 'nothing waits on');
  const other = stand(); other.end(); await wait(80);
  assert.equal(other.page.activeElement, other.body);
});
test('another window of the head is open: the focus is not taken behind it, now or when it closes late', async () => {
  const one = stand(); act(one.head, 'value-reset'); one.head.open = {kind: 'filter'}; one.end();
  assert.equal(one.page.activeElement, one.body);
  await wait(1300); one.head.open = null; one.end();
  assert.equal(one.page.activeElement, one.body);
});
test('taken off the page during the read and put back: nothing is given back', () => {
  const one = stand(); act(one.head, 'value-reset');
  const root = one.head.root; root.remove = () => {}; one.head.detach(); one.head.root = root; one.end();
  assert.equal(one.page.activeElement, one.body);
});
