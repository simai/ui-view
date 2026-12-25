// A link in a value of the phone list opens its record through the host, as the
// same link in a table cell does (Larena, 2026-12-25: at 390 a file's preview
// opened the file, not its card). The table asked only for a link inside a
// td[data-key]; a list row draws no cells, and its values carried no field.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/smart/view-table/${path}`, import.meta.url), 'utf8');
const source = read('index.js');
const template = read('js/templates/default.js');

const start = source.indexOf('    openReferenceFromCell(event, row) {');
assert.ok(start > 0, 'the handler is found');
const body = source.slice(start, source.indexOf('\n    }\n', start) + 6);
const openReferenceFromCell = new Function(`return {${body.trim()}}.openReferenceFromCell`)();

// The few selectors the handler uses, over a chain of plain nodes.
const node = (tag, {classes = [], data = {}, attributes = {}, parent = null} = {}) => ({
  tag, classes, dataset: data, parent, target: attributes.target ?? '',
  getAttribute: (name) => attributes[name] ?? null,
  hasAttribute: (name) => name in attributes,
  matches(selector) {
    const parts = /^([a-z]*)((?:\.[\w-]+)*)((?:\[[\w-]+\])*)$/u.exec(selector.trim());
    assert.ok(parts, `the test reads the selector ${selector}`);
    const [, name, wanted, asked] = parts;
    return (!name || name === tag) && wanted.split('.').filter(Boolean).every((one) => classes.includes(one))
      && [...asked.matchAll(/\[([\w-]+)\]/gu)].every(([, one]) => (one === 'data-key' ? 'key' in data : one in attributes));
  },
  closest(selector) {
    for (let at = this; at; at = at.parent) if (selector.split(',').some((one) => at.matches(one))) return at;
    return null;
  },
});
const press = (place, {event = {}, link = {}, taken = true} = {}) => {
  const asked = [];
  const table = {
    contains: () => true,
    emitTableEvent: (name, detail) => { asked.push([name, detail]); return !taken; },
  };
  const a = node('a', {attributes: {href: '/files/7', ...link}, parent: place});
  const click = {defaultPrevented: false, button: 0, target: node('span', {parent: a}), preventDefault() { this.defaultPrevented = true; }, ...event};
  openReferenceFromCell.call(table, click, {id: '7', file: {text: 'scan.pdf', href: '/files/7'}});
  return {asked, stopped: click.defaultPrevented};
};
// What the template writes on the element, read from the template itself.
const drawn = (name) => {
  const open = new RegExp(`<\\w+ class="${name}"([^>]*)>`, 'u').exec(template);
  assert.ok(open, `${name} is drawn`);
  return node('span', {classes: [name], data: /\sdata-key=\$\{/u.test(open[1]) ? {key: 'file'} : {}, parent: node('li')});
};
const PLACES = {
  'a table cell': () => node('td', {data: {key: 'file'}, parent: node('tr')}),
  'a value of the list': () => drawn('sf-table-list-value'),
  'the title of the list': () => drawn('sf-table-list-title'),
};
const DETAIL = {recordId: '7', field: 'file', value: {text: 'scan.pdf', href: '/files/7'}, href: '/files/7'};

for (const [name, place] of Object.entries(PLACES)) {
  test(`${name}: the link asks for the record and the page stays`, () => {
    // Enter on a link comes as a click too, with detail 0.
    for (const event of [{}, {detail: 0}]) {
      assert.deepEqual(press(place(), {event}), {asked: [['reference-open', DETAIL]], stopped: true});
    }
  });

  test(`${name}: a link nobody takes is followed`, () => {
    assert.deepEqual(press(place(), {taken: false}), {asked: [['reference-open', DETAIL]], stopped: false});
  });

  test(`${name}: a modifier, a new tab, a download stay the browser's`, () => {
    for (const options of [{event: {ctrlKey: true}}, {event: {metaKey: true}}, {event: {shiftKey: true}}, {event: {altKey: true}}, {event: {button: 1}},
      {link: {target: '_blank'}}, {link: {download: ''}}, {link: {href: '#part'}}]) {
      assert.deepEqual(press(place(), options), {asked: [], stopped: false}, JSON.stringify(options));
    }
  });
}

test('each place of the list names the field it shows', () => {
  assert.match(template, /<div class="sf-table-list-title" data-key=\$\{title\?\.key \?\? nothing\}>/u);
  assert.match(template, /<span class="sf-table-list-value" data-key=\$\{column\.key\}>\$\{renderCellValue\(row, column\)\}/u);
  // The row's own handler carries the click there, in both kinds of list.
  assert.equal(template.match(/@click=\$\{\(event\) => (?:context\.)?component\.handleRowClick\(event, row, rowIndex\)\}/gu)?.length, 2);
});

test('the version, journalled', () => {
  for (const name of ['component.json', 'smart.manifest.json']) {
    const data = JSON.parse(read(name));
    const list = (data['x-registry'] ?? data).compatibility.migrations;
    assert.ok(list.some((one) => one.from === '1.46.1' && one.to === '1.46.2'), name);
  }
});
