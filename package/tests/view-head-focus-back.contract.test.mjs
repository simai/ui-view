import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {headImports} from './fixtures/head-imports.mjs';

// A press that changes the filter draws its button anew, or finds it shut while the
// list is read: the focus is given back when the read has ended (sf-view 1.57.7).
// By real presses: tests/browser/view-another-list.browser.mjs.
const source = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, headImports);
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

function stand({chips = ['city', 'status'], inside = true} = {}) {
  const shown = {chips, shut: false};
  const body = {}; const page = {activeElement: body, body}; globalThis.document = page;
  const button = (name) => ({getClientRects: () => [1], focus() { if (!shown.shut) page.activeElement = name; }});
  // Drawn, the button inside carries the attribute; not drawn yet, its host.
  const chip = (name) => (inside ? {...button(name), getAttribute: () => name, matches: () => true, querySelector: () => null} : {getAttribute: () => name, matches: () => false, querySelector: () => button(name)});
  const view = {query: {filters: {status: {operator: 'in', values: ['new']}}, filters_chosen: ['status']}, savedViews: [], savedFilters: [], renders: () => true, _dataState: 'populated',
    changeQuery() { view._dataState = 'loading'; page.activeElement = body; }};
  const head = new ListHead(view, {text: String, raise() {}});
  head.description = {fields: [{key: 'status', label: 'Status', propertyType: 'choice'}]};
  head.render = () => {}; head._closeOpen = () => { head.open = null; };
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
// At 390, by real presses: another list refuses the filter, «Очистить», and the timer's
// turn comes before the render that lets the filter's button be pressed (sf-view 1.57.9).
test('the button is still shut when its turn comes: the render that opens it gives the focus', async () => {
  for (const [name, to] of [['clear', 'filter'], ['value-reset', 'status']]) {
    const one = stand(); one.shown.shut = true;
    if (name === 'clear') click(one.head, name); else act(one.head, name);
    one.end();
    assert.equal(one.page.activeElement, one.body, `${name}: shut, it takes none`);
    await wait(80); one.shown.shut = false; one.end();
    assert.equal(one.page.activeElement, to, name);
    assert.equal(one.head._focusBack, null, `${name}: given once`);
  }
});
test('shut, and then the person goes on, another window opens or the head is taken off: not given back', async () => {
  const gone = stand(); gone.shown.shut = true; act(gone.head, 'value-reset'); gone.end();
  gone.page.activeElement = 'search'; gone.shown.shut = false; gone.end();
  assert.equal(gone.page.activeElement, 'search');
  gone.page.activeElement = gone.body; gone.end();
  assert.equal(gone.page.activeElement, gone.body, 'given up, not put off');
  const under = stand(); under.shown.shut = true; act(under.head, 'value-reset'); under.end();
  under.shown.shut = false; under.head.open = {kind: 'filter'}; under.end();
  assert.equal(under.page.activeElement, under.body);
  under.head._focusBack = null;
  const off = stand(); off.shown.shut = true; act(off.head, 'value-reset'); off.end();
  const root = off.head.root; root.remove = () => {}; off.head.detach(); off.head.root = root; off.shown.shut = false; off.end();
  assert.equal(off.page.activeElement, off.body);
});
// 1.57.12: nothing took the focus, and minutes later it jumped to the button.
test('a key pressed with the focus nowhere ends the wait, over a read that hangs too; the press that chose does not', () => {
  const pressed = (press) => {
    const one = stand(); const heard = {};
    Object.assign(one.page, {addEventListener: (type, say) => { heard[type] = say; }, removeEventListener: (type) => { delete heard[type]; }});
    click(one.head, 'clear');
    press((more) => heard.keydown?.({key: 'ArrowDown', target: one.body, ...more}));
    one.end();
    return [one.page.activeElement === one.body ? null : one.page.activeElement, one.head._focusBack, Object.keys(heard)];
  };
  assert.deepEqual(pressed((key) => key()), [null, null, []], 'reads on');
  assert.deepEqual(pressed((key) => { key({key: 'Enter', repeat: true}); key({key: ' ', repeat: true}); }), ['filter', null, []], 'held down');
  assert.deepEqual(pressed((key) => key({target: {}})), ['filter', null, []], 'in a window of the head');
  assert.deepEqual(pressed(() => {}), ['filter', null, []]);
});
// sf-button-icon carries the inert of its host on the button inside and lets it go with its
// own render, after the head's last one: nobody tried again (sf-view 1.57.11).
test('the button opens after the last render of the head: its own render gives the focus, unless the person went on', async () => {
  const watching = new Set();
  globalThis.MutationObserver = class { constructor(say) { this.say = say; } observe(node, how) { Object.assign(this, {node, how}); watching.add(this); } disconnect() { watching.delete(this); } };
  const shut = (name = 'clear') => {
    const one = stand(); one.shown.shut = true; const heard = {};
    Object.assign(one.page, {addEventListener: (type, say) => { heard[type] = say; }, removeEventListener: (type) => { delete heard[type]; }});
    if (name === 'clear') click(one.head, name); else act(one.head, name);
    one.end(); one.end();
    assert.equal(watching.size, 1, 'one watch');
    return Object.assign(one, {heard, opens: () => { one.shown.shut = false; for (const each of [...watching]) each.say([], each); }});
  };
  try {
    for (const [name, to] of [['clear', 'filter'], ['value-reset', 'status']]) {
      const one = shut(name); const [watch] = watching;
      assert.equal(watch.node, one.head.root);
      assert.deepEqual([watch.how.attributeFilter, watch.how.subtree, watch.how.childList], [['inert', 'disabled'], true, true]);
      watch.say([], watch);
      assert.equal(one.page.activeElement, one.body, 'still shut');
      await wait(1300); one.opens();
      assert.equal(one.page.activeElement, to, name);
      assert.deepEqual([one.head._focusBack, watching.size, Object.keys(one.heard)], [null, 0, []], 'nothing waits on');
    }
    for (const type of ['focusin', 'pointerdown']) {
      const one = shut(); one.heard[type]();
      assert.deepEqual([one.head._focusBack, watching.size, Object.keys(one.heard)], [null, 0, []], type);
      one.shown.shut = false; one.end();
      assert.equal(one.page.activeElement, one.body, `${type}: the person went on`);
    }
    const again = shut(); click(again.head, 'clear');
    assert.equal(watching.size, 0, 'another press of the filter');
    again.head._focusBack = null;
    const off = shut(); const root = off.head.root; root.remove = () => {}; off.head.detach(); off.head.root = root;
    assert.equal(watching.size, 0, 'the head taken off');
  } finally { delete globalThis.MutationObserver; }
});

// «Сбросить» of the empty state goes with it, as a press on the filter does.
test('the empty state’s reset: the filter’s button once the read has ended, or the search of a head with no filter', () => {
  const one = stand(); one.head.waitReset(); one.head.view.changeQuery(); one.head._layListLeft();
  assert.equal(one.page.activeElement, one.body, 'not while the list is read');
  one.end('empty');
  assert.equal(one.page.activeElement, 'filter');
  const bare = stand(); bare.head.description = {fields: []}; Object.defineProperty(bare.head, 'filterShown', {value: false});
  const asked = []; const search = {getClientRects: () => [1], matches: (selector) => selector.includes('input'), focus() { bare.page.activeElement = 'search'; }};
  bare.head.root.querySelector = (selector) => { asked.push(selector); return selector.includes('.sf-view-head-search') ? search : null; };
  bare.head.waitReset(); bare.head.view.changeQuery(); bare.end();
  assert.equal(bare.page.activeElement, 'search', String(asked));
});
test('the empty state’s reset: a person who went on is left alone', async () => {
  const one = stand(); one.head.waitReset(); one.head.view.changeQuery(); one.page.activeElement = 'elsewhere'; one.end(); await wait(80);
  assert.equal(one.page.activeElement, 'elsewhere');
});
