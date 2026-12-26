import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {URL} from 'node:url';

// The host's toolbar actions in the compact list (Larena, 2026-12-26,
// sf-view-table 1.46.3): the wide toolbar drew their «⋯», the list on a phone
// drew nothing, so «Опубликовать всё» was out of reach at 390. Same button, same
// menu, same event; no button without actions. By real presses: the probe
// view-list-phone.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const template = read('src/smart/view-table/js/templates/default.js');
const css = read('src/smart/view-table/js/templates/default.css');
const paint = read('src/smart/view/js/first-paint.css');
const from = template.indexOf('function renderListToolbar(context) {');
const source = template.slice(from, template.indexOf('\nfunction renderToolbar(context) {', from));

// The toolbar as written, run on a stand-in: the markup as text, the functions
// put into it in order.
const nothing = Symbol('nothing');
const drawn = (context) => {
  const calls = [];
  const html = (strings, ...values) => ({text: strings.reduce((all, part, index) => all + part + (index < values.length ? flat(values[index]) : ''), '')});
  const flat = (value) => {
    if (value === nothing || value === false || value === null || value === undefined) return '';
    if (typeof value === 'function') { calls.push(value); return `fn:${calls.length - 1}`; }
    if (Array.isArray(value)) return value.map(flat).join('');
    return typeof value === 'object' ? value.text : String(value);
  };
  const render = new Function('html', 'nothing', 'getEventInputValue', `${source}\nreturn renderListToolbar;`)(html, nothing, () => '');
  return {text: render(context).text.replace(/<!--[\s\S]*?-->/gu, ''), calls};
};
const context = ({actions = [], creatable = true, settings = true} = {}) => {
  const opened = [];
  return {opened, actions: true, creatable, settings, createText: 'Создать', filterText: 'Фильтр', searchPlaceholder: 'Поиск', component: {
    state: {search: {value: ''}, sort: {}, createItems: [], toolbarActions: actions},
    getCurrentFilterTags: () => ({}), getCurrentFilterValues: () => ({}), offersFilter: () => true,
    getColumns: () => [{key: 'title', sortable: true}], text: (key) => key,
    openContextMenu: (event, options) => opened.push([event, options]),
  }};
};
const icons = (text) => [...text.matchAll(/icon="([a-z_]+)"/gu)].map((one) => one[1]);
const PUBLISH = [{id: 'publish-all', label: 'Опубликовать всё'}];

test('the list draws the actions\' button last, beside «Создать»', () => {
  const one = context({actions: PUBLISH});
  const {text, calls} = drawn(one);
  assert.deepEqual(icons(text), ['filter_list', 'swap_vert', 'settings', 'add', 'more_horiz']);
  const end = text.slice(text.indexOf('<div class="sf-table-list-end-buttons flex items-cross-center gap-1/3">'));
  assert.deepEqual(icons(end), ['add', 'more_horiz']);
  const button = end.slice(end.lastIndexOf('<sf-button-icon'), end.lastIndexOf('</sf-button-icon>'));
  // Its look, name and menu are the wide toolbar's.
  assert.match(button, /appearance="outline"\s+scheme="on-surface"\s+icon="more_horiz"\s+aria-label=contextViewActionsLabel\s+aria-haspopup="menu"/u);
  const event = {};
  calls[Number(/@click=fn:(\d+)/u.exec(button)[1])](event);
  assert.deepEqual(one.opened, [[event, {menu: 'toolbar-actions'}]]);
});

test('no actions, or no settings of the view: no button and no empty group', () => {
  assert.deepEqual(icons(drawn(context()).text), ['filter_list', 'swap_vert', 'settings', 'add']);
  assert.ok(!icons(drawn(context({actions: PUBLISH, settings: false})).text).includes('more_horiz'));
  assert.doesNotMatch(drawn(context({creatable: false})).text, /sf-table-list-end-buttons/u);
});

test('without «Создать» the button is a group of its own', () => {
  const {text} = drawn(context({actions: PUBLISH, creatable: false}));
  assert.deepEqual(icons(text.slice(text.indexOf('sf-table-list-end-buttons'))), ['more_horiz']);
});

test('the gaps are the toolbar\'s own, and the first paint holds the place', () => {
  assert.match(css, /\.sf-table-list-end-buttons,\n\s*:is\(sf-view-table, sf-table\) \.sf-table-list-view-buttons \{\n\s*gap: var\(--sf-space-1\\\/3\);/u);
  assert.doesNotMatch(paint, /:is\([^)]*\[data-control="actions"\][^)]*\)[^{]*\{\s*display: none;/u);
  // The place stands 1/3 after «Создать», for the list and for a narrow container.
  assert.equal(paint.match(/:is\(\[data-control="create"\], \[data-part="create"\]\) \+ \[data-control="actions"\] \{\n\s*margin-inline-start: calc\(var\(--sf-space-1\\\/3\) - var\(--sf-space-1\)\);/gu)?.length, 2);
});

test('the versions, journalled', () => {
  for (const [folder, before, version] of [['view-table', '1.46.2', '1.46.3'], ['view', '1.54.3', '1.54.4']]) {
    for (const name of ['component.json', 'smart.manifest.json']) {
      const data = JSON.parse(read(`src/smart/${folder}/${name}`));
      const list = (data['x-registry'] ?? data).compatibility.migrations;
      assert.ok(list.some((one) => one.from === before && one.to === version), `${folder}/${name}`);
    }
  }
});
