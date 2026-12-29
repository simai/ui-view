import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {tableClass} from './fixtures/class-harness.mjs';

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
    if (selector.endsWith('.sf-table-cell-values[title]')) return all.filter((one) => one.name === 'values' && one.hasAttribute('title'));
    return all.filter((one) => CUT.has(one.name) || (one.parentElement.hasAttribute('data-sf-first-cut') && one.parentElement.inside[0] === one));
  };
  const Table = tableClass({Element: Node, document: {getElementById: (id) => (id === TIP ? surface : null)}, getComputedStyle: (one) => ({display: one.name === 'badge' ? 'contents' : 'block'})});
  const one = new Table();
  one.tipId = () => TIP;
  one.refs.table.value = table;
  return {
    one, table, surface,
    mark() { one.markClippedTitles(); return table.inside.flatMap((cell) => cell.all()).filter((each) => each.getAttribute('data-tooltip') === TIP).map((each) => each.name); },
    says(type, target, more = {}) {
      const heard = table.listeners.filter((each) => each.type === type);
      // The tooltip opens in the target's own listener: only one on the way down comes before it.
      assert.ok(heard.length === 1 && (heard[0].capture === true || heard[0].capture?.capture === true), 'written on the way down');
      heard[0].done({type, target, ...more});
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
  for (const [make, trigger] of [[status, 'word'], [(text, room) => new Node('text', {text, room}), 'text'], [name, 'text']]) {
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
  assert.deepEqual(it.mark(), ['word', 'text']);
  const writes = () => it.table.all().reduce((sum, one) => sum + one.writes, 0);
  const before = writes();
  assert.deepEqual([it.mark(), writes()], [['word', 'text'], before]);
  cell.inside[1].room = 400;
  assert.deepEqual(it.mark(), ['text']);
  cell.inside[1].room = 100;
  assert.deepEqual(it.mark(), ['word', 'text']);
  assert.equal(it.surface.getAttribute('role'), 'tooltip', 'the surface keeps its role whichever trigger goes');
});

test('the pointer says the text it is on, and another page or value says its own', () => {
  const [first, second] = [name('Общество с ограниченной ответственностью «Ромашка»', 100), status(LONG, 100)];
  const it = page([first, second]);
  it.mark();
  assert.equal(it.says('pointerover', first.inside[0]), first.textContent);
  assert.equal(it.says('pointerover', second.inside[1]), LONG);
  // The rows are drawn anew under a pointer that rests: the same element, another text.
  second.inside[1].text = 'Возвращено на доработку автору';
  it.mark();
  assert.equal(it.surface.inside[0].textContent, 'Возвращено на доработку автору');
  // One that fits now says nothing.
  second.inside[1].text = 'Готово';
  assert.deepEqual(it.mark(), ['text']);
  assert.equal(it.surface.inside[0].textContent, '');
  assert.equal(it.says('pointerover', first.inside[0]), first.textContent);
});

// Desk return B1 of b029e893: the link of a name was a trigger too, and the focus and the
// pointer wrote the words of one row into the tooltip standing at another.
test('only the pointer opens the tooltip and writes its words: the focus on a name changes neither', () => {
  const [first, second] = [name('Общество с ограниченной ответственностью «Ромашка»', 100), status(LONG, 100)];
  const it = page([first, second]);
  it.mark();
  assert.equal(first.getAttribute('data-tooltip'), null, 'the link is no trigger');
  assert.equal(it.table.listeners.some((one) => one.type === 'focusin'), false, 'the focus writes nothing');
});

test('no words while the pointer is on no cut text; a finger lifted leaves them with the tooltip', () => {
  const [first, second] = [name(LONG, 100), status('Возвращено на доработку автору', 100)];
  const it = page([first, second]);
  it.mark();
  const text = first.inside[0];
  it.says('pointerover', text);
  assert.equal(it.says('pointerout', text, {relatedTarget: text}), LONG, 'inside the same text');
  assert.equal(it.says('pointerout', text, {relatedTarget: null, pointerType: 'touch'}), LONG, 'a finger');
  assert.equal(it.says('pointerout', text, {relatedTarget: null}), '', 'gone');
  it.mark();
  assert.equal(it.surface.inside[0].textContent, '', 'a draw does not bring them back');
  it.says('pointerover', text);
  assert.equal(it.says('pointerover', second), '', 'over a place that is not cut');
});

// Desk return B2: the tooltip holds two lines of 44 letters.
test('longer than the tooltip holds, a text has a title and no tooltip: one hint, whole', () => {
  const whole = 'Договор '.repeat(25).trim();
  const long = values(badge(whole));
  const it = page([long]);
  assert.deepEqual([it.mark(), long.getAttribute('title')], [[], whole]);
  // Another value in the same place.
  long.inside[0].inside[0].text = LONG;
  assert.deepEqual([it.mark(), long.getAttribute('title')], [['box'], null]);
  const template = readFileSync(new URL('../src/smart/view-table/js/templates/default.js', import.meta.url), 'utf8');
  assert.match(template, /The name as text[^;]*;\s*values\.push\('sf-table-cell-text', mark\.text\.length > 80 \? mark\.text : nothing, mark\.text\);/u, 'a name as text');
  assert.match(template, /<span class="sf-table-cell-text" title=\$\{text\.length > 80 \? text : nothing\}>/u, 'a name as a link, a text');
  assert.match(template, /<span title=\$\{state\.word\.length > 80 \? state\.word : nothing\}>\$\{state\.word\}/u, 'a status');
});

test('widths given after the draw are read for the tooltip too', () => {
  const Table = tableClass();
  const one = new Table();
  const done = [];
  for (const step of ['applyColumnWidths', 'fitCellValues', 'measurePinnedColumns', 'markClippedTitles']) one[step] = () => done.push(step);
  one.widthsChanged();
  assert.deepEqual(done, ['applyColumnWidths', 'fitCellValues', 'measurePinnedColumns', 'markClippedTitles']);
});
