import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';

// A press on the words of a field in the filter sheet marked every row of the
// list (ab4fb5c5, 2026-12-29): the Framework numbers a box without an id by its
// place on the page as it is drawn, the sheet is drawn before the table, and two
// boxes were sf-checkbox-1. By real presses: tests/browser/table-filter-save-capability.
const own = 'src/smart/view-common/control-id.js';
const {nameControls = () => {}, keyWord = String} = existsSync(new URL(`../${own}`, import.meta.url)) ? await import(`../${own}`) : {};
const lit = {nameControls, Directive: class {}, directive: (made) => (...values) => ({made, values})};

// The page: the controls in document order and the Framework's own rule for their
// ids (core/js/instance-path.js, component/checkable-text-helper.js, GB26 and GB41).
class Page {
  order = [];
  control(name, words = '') { return {name, words, id: '', input: '', get localName() { return name; }}; }
  // What is newly drawn draws itself after the drawing that put it there.
  settle() {
    for (const one of this.order) {
      if (one.input) continue;
      const counted = this.order.filter((other) => other.name === one.name && !other.id);
      one.input = (one.id ? `page-${one.id}` : `${one.name}-${counted.indexOf(one) + 1}`).replace(/\W+/gu, '-') + '--input';
    }
  }
  // The label presses the first control of the page that has its id.
  press(one) { return this.order.find((other) => other.input === one.input); }
  repeated() { const ids = this.order.map((one) => one.input); return ids.filter((id, at) => ids.indexOf(id) !== at); }
}
const root = (controls) => ({
  controls,
  querySelector: () => null,
  querySelectorAll: (selector) => controls.filter((one) => selector.split(',').includes(`${one.name}:not([id])`) && !one.id),
});

// The controls a drawn template holds, the tags of its markup and the Smart elements.
function controlsOf(page, template) {
  const found = [];
  const walk = (one) => {
    if (Array.isArray(one)) one.forEach(walk);
    else if (one?.strings) one.strings.forEach((text, at) => {
      for (const [, tag] of text.matchAll(/<(sf-(?:checkbox|radio|switch|tabs))[\s>]/gu)) found.push(page.control(tag));
      if (at < one.values.length) walk(one.values[at]);
    });
    else if (one?.type && one.props) found.push(page.control(`sf-${one.type.replace(/^sf-/u, '')}`, one.props.label));
  };
  walk(template);
  return found;
}

const FIELDS = [{key: 'status', label: 'Состояние', type: 'choice', filter: {options: [{value: 'new', label: 'Новый'}, {value: 'old', label: 'Старый'}]}}, {key: 'domain', label: 'Домен'}];

// A list at 390 with its boxes, and a window opened over it.
function scene({menu = 'filter-settings', selectable = true, templates = false, id = 't', page = new Page()} = {}) {
  const rows = selectable ? ['all', 's1', 's2', 's3'].map(() => page.control('sf-checkbox')) : [];
  page.order.push(...rows);
  page.settle();
  let drawnHere = [];
  const Table = tableClass({nameControls, globalThis: {}, render: (template, host) => {
    drawnHere = controlsOf(page, template);
    page.order.splice(page.order.indexOf(rows[0] ?? null) < 0 ? 0 : page.order.indexOf(rows[0]), 0, ...drawnHere);
    host.controls = drawnHere;
  }});
  const one = new Table();
  Object.assign(one, {getInstanceId: () => id, offersFilterTemplates: () => templates, _filterTab: 'fields', openFilterSheet: () => {}});
  const portal = {controls: [], querySelector: () => null, querySelectorAll: (selector) => root(portal.controls).querySelectorAll(selector)};
  portal.querySelector = (selector) => (selector === '.sf-table-filter-sheet' ? portal : null);
  one.getPortalContainer = () => portal;
  for (const name of ['unbindContextEvent', 'unbindContextViewport', 'stopContextMenuPositions', 'hidePortal']) one[name] = () => one;
  one.renderFilterControl = (field) => field.filter.options.map((option) => one.renderFilterOption(field, option, new Set()));
  one.setFilterFields(FIELDS);
  one.state = {...one.state, contextMenu: {open: true, menu, fieldKey: 'status'}};
  one.drawFilterSheet(one.state.contextMenu);
  page.settle();
  // The sheet takes its content to the end of the page.
  page.order = [...page.order.filter((other) => !drawnHere.includes(other)), ...drawnHere];
  return {page, rows, sheet: drawnHere, table: one};
}

for (const [name, options] of Object.entries({
  'with row selection and no tabs': {},
  'with row selection and tabs': {templates: true},
  'without row selection': {selectable: false},
  'the window of one condition': {menu: 'tag-settings'},
})) {
  test(`the filter sheet: every control answers for its own words, ${name}`, () => {
    const {page, sheet} = scene(options);
    assert.ok(sheet.filter((one) => one.name === 'sf-checkbox').length >= 2);
    assert.deepEqual(page.repeated(), []);
    for (const one of sheet) assert.equal(page.press(one), one, one.words);
  });
}

test('two lists on one page and rows that come while the sheet is open share no id', () => {
  const page = new Page();
  const first = scene({id: 'one', page});
  const second = scene({id: 'two', page});
  page.order.splice(4, 0, ...['s4', 's5', 's6'].map(() => page.control('sf-checkbox')));
  page.settle();
  for (const one of [...first.sheet, ...second.sheet]) assert.equal(page.press(one), one);
});

test('a row put in above the others takes no id of theirs, in the list and in the table', () => {
  const one = new (tableClass({keyWord}))();
  const boxes = (ids) => ids.map((id) => one.getDefaultRowCell(one.getSelectColumn(), {id}));
  const cells = [one.getSelectColumn(), ...boxes(['a.b', 'a-b', 'заказ', 'закат', 5])];
  const page = new Page();
  const put = (list) => list.map((cell) => Object.assign(page.control('sf-checkbox'), {id: cell.component.props.id ?? ''}));
  const old = put(cells);
  page.order.push(...old);
  page.settle();
  page.order.unshift(...put(boxes(['new'])));
  page.settle();
  assert.deepEqual(page.repeated(), []);
  for (const box of old) assert.equal(page.press(box), box);
  const row = {id: 'a.b'};
  row.select = one.getDefaultRowCell(one.getSelectColumn(), row);
  assert.equal(one.rowMarkupCell(row, {key: 'select'}).id, row.select.component.props.id);
  const template = readFileSync(new URL('../src/smart/view-table/js/templates/default.js', import.meta.url), 'utf8');
  assert.match(template, /'<label id=', ROW_HOLE, ' class=', ROW_HOLE/u);
  assert.match(template, /data-cell-edit=\$\{column\.key\}\s+id=\$\{context\.component\.boxId\('edit', key, column\.key\)\}/u);
});

test('a window at its button names its controls as the sheet does', () => {
  const named = [];
  const Table = tableClass({nameControls: (...given) => named.push(given), render: () => {}, globalThis: {}});
  const one = new Table();
  const portal = {querySelector: () => null, querySelectorAll: () => []};
  Object.assign(one, {getPortalContainer: () => portal, renderMainContextMenu: () => '', getInstanceId: () => 't'});
  for (const name of ['showPortal', 'bindContextEvent', 'bindContextViewport']) one[name] = () => one;
  one.state = {...one.state, contextMenu: {open: true, menu: 'filter-settings'}};
  one.renderContextMenu(one.state.contextMenu);
  assert.deepEqual(named, [[portal, 't', 'filter-settings']]);
});

test('a name is given once: a drawn control keeps it, a new one takes another', () => {
  const page = new Page();
  const boxes = ['a', 'b'].map(() => page.control('sf-checkbox'));
  nameControls(root(boxes), 'card', 'tags');
  const [a, b] = boxes.map((one) => one.id);
  boxes.push(page.control('sf-checkbox'));
  nameControls(root(boxes), 'card', 'tags');
  assert.deepEqual(boxes.slice(0, 2).map((one) => one.id), [a, b]);
  assert.equal(new Set(boxes.map((one) => one.id)).size, 3);
  assert.ok(a.startsWith('card--tags--'));
});

test('the ticks of a long choice in the card are named as they are drawn, before they stand in the page', () => {
  const page = new Page();
  const boxes = [page.control('sf-checkbox'), page.control('sf-radio')];
  const made = fromSource('src/smart/view-common/lit-directives.js', 'ownIds', lit)('card', 'tags');
  new made.made().update({startNode: {parentNode: root(boxes)}}, made.values);
  assert.ok(boxes.every((one) => one.id.startsWith('card--tags--')));
  const asked = [];
  const draw = fromSource('src/smart/view-properties/js/field-value.js', 'renderFieldValue', {ownIds: (...given) => { asked.push(given); return ''; },
    renderSetField: () => null, isRowChoice: () => false, renderEditField: () => 'edit', renderViewField: () => 'view'});
  const context = {component: {id: 'card', asDrawn: (field) => field}, changed: new Map(), viewHost: {}};
  draw(context, {key: 'tags'}, true);
  draw(context, {key: 'tags'}, false);
  assert.deepEqual(asked, [['card', 'tags']]);
});

test('the view\'s head names its own, and two heads share no radio group', () => {
  const head = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8');
  const view = readFileSync(new URL('../src/smart/view/index.js', import.meta.url), 'utf8');
  assert.equal((head.match(/this\.view\._nameControls\?\.\(/gu) ?? []).length, 3, 'the window, its tab and a field\'s values');
  assert.match(view, /_nameControls\(root, key\) \{ nameControls\(root, this\.instanceId, key\); \}/u);
  assert.doesNotMatch(head, /name="sf-view-head-saved"/u);
});
