import assert from 'node:assert/strict';
import test from 'node:test';
import {tableClass, fromSource} from './fixtures/class-harness.mjs';

// The whole text of what a cell cuts, in the table's one tooltip (sf-view-table
// 1.46.25; Larena on 1.29.1: a status and a short text cut by a fitted column
// had it nowhere). The page is a stand-in: a text has the width of its letters
// and its cell the room it is given. In a browser: table-clipped-text.
const LETTER = 8;
const TIP = 'tip-title';
class Node {
  constructor(name, {text = '', room = 1000, title = null, parent = null, inside = []} = {}) {
    Object.assign(this, {name, text, room, inside, parentElement: parent, listeners: [], writes: 0, attributes: new Map(title === null ? [] : [['title', title]])});
    for (const one of inside) one.parentElement = this;
  }
  get textContent() { return this.text + this.inside.map((one) => one.textContent).join(''); }
  set textContent(value) { this.text = value; this.writes += 1; }
  get clientWidth() { return this.room; }
  get scrollWidth() { return Math.max(this.room, this.textContent.trim().length * LETTER); }
  get clientHeight() { return 20; }
  get scrollHeight() { return 20; }
  get firstElementChild() { return this.inside[0] ?? null; }
  hasAttribute(name) { return this.attributes.has(name); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  setAttribute(name, value) { this.writes += 1; this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.writes += 1; this.attributes.delete(name); }
  toggleAttribute(name, on) { return on ? this.setAttribute(name, '') : this.removeAttribute(name); }
  all() { return [this, ...this.inside.flatMap((one) => one.all())]; }
  // Only the selectors the table asks with.
  matches(selector) {
    if (selector === '.sf-table-title-link') return this.name === 'link';
    if (selector === 'tbody [data-tooltip]') return this.hasAttribute('data-tooltip');
    return (selector.includes('.sf-tag-container') && this.name === 'tag-label') || (selector.includes('[title]') && this.hasAttribute('title'))
      || (selector.includes('sf-reference-link') && this.name === 'reference');
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest?.(selector) ?? null; }
  querySelector(selector) { return this.inside.flatMap((one) => one.all()).find((one) => one.matches(selector)) ?? null; }
}

const CUT = new Set(['text', 'clip', 'word']);
function page(cells) {
  const words = new Node('words');
  const surface = new Node('surface', {inside: [words]});
  surface.querySelector = () => words;
  const table = new Node('table', {inside: cells});
  table.addEventListener = (type, done, capture) => table.listeners.push({type, done, capture});
  table.querySelectorAll = (selector) => {
    const all = table.inside.flatMap((one) => one.all());
    // Before 1.46.25 only the text of a name was asked for.
    if (selector === 'tbody td[data-sf-cell="title"] .sf-table-cell-text') return all.filter((one) => one.name === 'text' && one.closest('.sf-table-title-link'));
    if (selector === 'tbody [data-tooltip]') return all.filter((one) => one.hasAttribute('data-tooltip'));
    return all.filter((one) => CUT.has(one.name) || (one.parentElement.hasAttribute('data-sf-first-cut') && one.parentElement.inside[0] === one));
  };
  const Table = tableClass({Element: Node, document: {getElementById: (id) => (id === TIP ? surface : null)}, getComputedStyle: (one) => ({display: one.name === 'badge' ? 'contents' : 'block'})});
  const one = new Table();
  one.tipId = () => TIP;
  one.refs.table.value = table;
  return {
    one, table, surface,
    mark() { one.markClippedTitles(); return table.inside.flatMap((cell) => cell.all()).filter((each) => each.getAttribute('data-tooltip') === TIP).map((each) => each.name); },
    says(type, target) {
      const heard = table.listeners.filter((each) => each.type === type);
      // The tooltip opens in the target's own listener: only one on the way down comes before it.
      assert.ok(heard.length === 1 && (heard[0].capture === true || heard[0].capture?.capture === true), 'written on the way down');
      heard[0].done({target});
      return words.textContent;
    },
  };
}
const LONG = 'Ожидает подтверждения поставщика';
const status = (text, room) => new Node('status', {inside: [new Node('dot'), new Node('word', {text, room})]});
const name = (text, room) => new Node('link', {inside: [new Node('text', {text, room})]});
const values = (item, cut = true) => { const box = new Node('values', {inside: [item]}); if (cut) box.attributes.set('data-sf-first-cut', ''); return box; };
const badge = (text, more = {}) => new Node('badge', {inside: [new Node('box', {text, room: 40, ...more})]});

test('a status, a text and a name say their whole text only where they are cut', () => {
  for (const [make, trigger] of [[status, 'word'], [(text, room) => new Node('text', {text, room}), 'text'], [name, 'link']]) {
    assert.deepEqual(page([make(LONG, 100)]).mark(), [trigger], `${trigger}: cut`);
    assert.deepEqual(page([make(LONG, 400)]).mark(), [], `${trigger}: whole`);
  }
});

test('the first of several values, cut, says it on the box it is drawn in; one that is whole does not', () => {
  assert.deepEqual(page([values(badge(LONG))]).mark(), ['box']);
  assert.deepEqual(page([values(badge(LONG), false)]).mark(), []);
});

test('what has a title or a tooltip of its own gets no second one', () => {
  assert.deepEqual(page([new Node('text', {text: LONG, room: 100, title: LONG})]).mark(), [], 'a title');
  assert.deepEqual(page([new Node('clip', {text: LONG, room: 100, title: LONG})]).mark(), [], 'a long text');
  assert.deepEqual(page([values(new Node('tag', {inside: [new Node('tag-label', {text: LONG, room: 40})]}))]).mark(), [], 'sf-tag');
  assert.deepEqual(page([values(new Node('reference', {text: LONG, room: 40}))]).mark(), [], 'sf-reference-link');
  assert.deepEqual(page([values(badge(LONG, {title: LONG}))]).mark(), [], 'a badge with a title');
});

test('widened, the text fits and the tooltip goes; narrowed, it is back; nothing is written twice', () => {
  const cell = status(LONG, 100);
  const it = page([cell, name(LONG, 100)]);
  assert.deepEqual(it.mark(), ['word', 'link']);
  const writes = () => it.table.all().reduce((sum, one) => sum + one.writes, 0);
  const before = writes();
  assert.deepEqual([it.mark(), writes()], [['word', 'link'], before]);
  cell.inside[1].room = 400;
  assert.deepEqual(it.mark(), ['link']);
  cell.inside[1].room = 100;
  assert.deepEqual(it.mark(), ['word', 'link']);
  assert.equal(it.surface.getAttribute('role'), 'tooltip', 'the surface keeps its role whichever trigger goes');
});

test('the pointer or the focus says the text it is on, and another page or value says its own', () => {
  const [first, second] = [name('Общество с ограниченной ответственностью «Ромашка»', 100), status(LONG, 100)];
  const it = page([first, second]);
  it.mark();
  assert.equal(it.says('focusin', first), first.textContent, 'the focus is on the link of the name');
  assert.equal(it.says('pointerover', second.inside[1]), LONG);
  // The rows are drawn anew under a pointer that rests: the same element, another text.
  second.inside[1].text = 'Возвращено на доработку автору';
  it.mark();
  assert.equal(it.surface.inside[0].textContent, 'Возвращено на доработку автору');
  // One that fits now says nothing, and leaves the words of the other alone.
  second.inside[1].text = 'Готово';
  assert.deepEqual(it.mark(), ['link']);
  assert.equal(it.says('pointerover', first.inside[0]), first.textContent);
});

test('widths given after the draw are read for the tooltip too', () => {
  const Table = tableClass();
  const one = new Table();
  const done = [];
  for (const step of ['applyColumnWidths', 'fitCellValues', 'measurePinnedColumns', 'markClippedTitles']) one[step] = () => done.push(step);
  one.widthsChanged();
  assert.deepEqual(done, ['applyColumnWidths', 'fitCellValues', 'measurePinnedColumns', 'markClippedTitles']);
});
