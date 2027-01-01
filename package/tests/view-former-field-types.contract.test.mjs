import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import './fixtures/without-former-names.mjs';
import {realRenderers} from './fixtures/real-renderers.mjs';
import {drawn, fromSource, tableClass} from './fixtures/class-harness.mjs';

// A host may write a field's type and template by the names the Framework drops: integer,
// compound, select, image-card, image-list, and the key `variant` (a string with the variant
// phone or password, a look of any other type). The renderers here are the Framework's own,
// with its reading of them taken out: what is drawn right is said right by this set. Before
// this change a password was drawn by them as the text it is.
globalThis.location = {href: 'https://list.test/', origin: 'https://list.test'};
globalThis.document = {documentElement: {lang: 'ru', getAttribute: () => 'ru'}, querySelectorAll: () => []};
const framework = await realRenderers();
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
globalThis.SF.language.registerPack({schema: 'simai.language-pack', schema_version: 1, lang: 'ru', words: {'sf-field-renderers': JSON.parse(read('src/smart/field-renderers/lang/ru.json')).runtime}});
const names = await import('../src/smart/view-common/present-names.js');
const set = await import('../src/smart/view-common/field-renderers.js');
const boardParts = await import('../src/smart/view-board/js/board.js');
const cardParts = await import('../src/smart/view-cards/js/cards.js');
const calendarParts = await import('../src/smart/view-calendar/js/calendar.js');

const SECRET = 'hunter2-secret';
// Everything a template holds, its settings and words, in one line.
const all = (one, seen = new Set()) => {
  if (one === null || one === undefined || typeof one === 'function' || typeof one === 'symbol') return '';
  if (typeof one !== 'object') return String(one);
  if (seen.has(one)) return '';
  seen.add(one);
  return Object.values(one).map((value) => all(value, seen)).join(' ');
};
const frozen = (value) => { if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); } return value; };
const PASSWORDS = {
  variant: {type: 'string', variant: 'password'},
  propertyType: {propertyType: 'password'},
  'the port’s property_type': {property_type: 'password'},
  'with a template': {type: 'string', variant: 'password', template: 'inline'},
  'as its template': {type: 'string', template: 'password'},
  'of a filter': {type: 'string', filter: {variant: 'password'}},
  'with a filter control': {type: 'string', variant: 'password', filter: {control: 'text'}},
  'a long text': {type: 'text', variant: 'password'},
};
const SHAPES = {text: SECRET, '{value}': {value: SECRET}, '{text}': {text: SECRET}, '{label}': {value: 7, label: SECRET}, list: [SECRET]};
const each = (look) => {
  for (const [name, field] of Object.entries(PASSWORDS)) for (const [shape, value] of Object.entries(SHAPES)) look(frozen({key: 'secret', label: 'Код', ...field}), frozen(value), `${name}, ${shape}`);
};
const host = {setFieldValue() {}, size: '1', text: (key) => key};

test('the Framework here knows no former name', () => {
  assert.equal(framework.renderCellField({type: 'string', variant: 'password'}, SECRET, null) === 'Задан', false);
  assert.notEqual(framework.fieldTemplate({type: 'integer'}).type, 'number');
});

test('a password is never drawn: a cell, a record and a form say whether it is set', () => {
  each((field, value, name) => {
    assert.equal(set.renderCellField(field, value, null), 'Задан', name);
    const view = set.renderViewField(field, value, null, {size: '1'});
    assert.match(drawn(view), /Задан/u, name);
    const edit = set.renderEditField(field, value, host, {size: '1'});
    assert.match(drawn(edit), /input-type="password"/u, name);
    for (const one of [view, edit]) assert.equal(all(one).includes(SECRET), false, name);
  });
  for (const value of [null, undefined, '', {set: false}, {value: null}, []]) assert.equal(set.renderCellField(PASSWORDS.variant, value, null), 'Не задан');
  assert.equal(set.renderCellField(PASSWORDS.variant, {set: true}, null), 'Задан');
});

test('the filter of a password asks whether it is set, whatever control the host names', () => {
  each((field) => {
    const shown = set.renderFilterField(field, {...host, getFilterControlValue: () => ({operator: 'contains', value: SECRET}), patchTempFilterValue() {}});
    assert.equal(all(shown).includes(SECRET), false);
    assert.match(all(shown), /Не задан/u);
  });
});

const tables = {renderCellField: set.renderCellField, renderEditField: set.renderEditField, dateTimeAttribute: set.dateTimeAttribute};
const Table = tableClass(tables);
const tableOf = (columns, rows = []) => {
  const table = new Table();
  table.getColumnItems = () => columns;
  table.getTableData = () => ({columns, rows});
  return table;
};
// The one function of the template that draws a cell, with the table it asks.
const cellOf = (table) => {
  const body = read('src/smart/view-table/js/templates/default.js').split('    function renderCellValue(row, column) {')[1].split('\n    }\n')[0];
  const html = (strings, ...values) => ({strings, values});
  const known = {...names, html, nothing: null, keyed: (_key, one) => one, context: {component: table, size: '1'}, state: {actions: []}, LONG_TEXT_TYPES: new Set(['text', 'html']),
    renderLinkCell: (value) => html`<a>${value}</a>`, renderFactBadge: (fact) => fact, renderComponent: (one) => one, renderCellItem: (one) => one, renderCellValues: (list) => list};
  return new Function(...Object.keys(known), 'row', 'column', body).bind(null, ...Object.values(known));
};

test('a table says it in a cell, a phone row, a status, a fact and the title, and names no row by it', () => {
  each((field, value, name) => {
    const row = {id: 5, secret: value, name: 'Пять'};
    for (const look of [{}, {role: 'title'}, {list: 'status'}, {list: 'fact'}, {renderer: 'link'}]) {
      const column = {...field, ...look};
      const table = tableOf([column, {key: 'name'}], [row]);
      const cell = cellOf(table)(row, column);
      assert.equal(cell, 'Задан', `${name} ${JSON.stringify(look)}`);
      assert.equal(table.listText(column, value), 'Задан', name);
      assert.equal(table.listFact(column, row).text, 'Задан', name);
      assert.equal(table.listStatus(column, row).word, 'Задан', name);
      assert.equal(all([table.listFact(column, row), table.listStatus(column, row)]).includes(SECRET), false, name);
      assert.equal(table.getRowNameText(row), 'Пять', name);
    }
  });
});

test('a board, a calendar and tiles say it in a field and never as a record’s title', () => {
  const Board = fromSource('src/smart/view-board/index.js', 'SfViewBoard', {...boardParts, renderCellField: set.renderCellField});
  const Calendar = fromSource('src/smart/view-calendar/index.js', 'SfViewCalendar', {...calendarParts, renderCellField: set.renderCellField});
  const Cards = fromSource('src/smart/view-cards/index.js', 'SfViewCards', {...cardParts, renderCellField: set.renderCellField});
  each((field, value, name) => {
    const record = {id: 5, secret: value, name: 'Пять'};
    for (const View of [Board, Calendar, Cards]) {
      const view = Object.create(View.prototype, {fields: {value: [field]}, cardsOptions: {value: {titleField: 'secret'}}, cellHost: {value: null}, getProp: {value: () => 'secret'}});
      assert.equal(view.cellShape(field, record), 'Задан', name);
      assert.equal(view.recordTitle(record), 'Пять', name);
    }
    const [event] = calendarParts.eventsOf([{...record, day: '2027-01-01'}], {options: {dateField: 'day', colorField: 'secret', hours: [8, 20], slot: 30}, fields: [{key: 'day', type: 'date'}, field], zone: 'UTC', titleField: 'secret'});
    assert.deepEqual([event.title, event.label], ['Пять', ''], name);
  });
});

// A host's own formatFieldValue that throws is enough for it.
test('where the renderer fails or draws nothing, a password is still not said', async () => {
  const {cellText} = await import('../src/smart/view-properties/js/history-port.js');
  const failing = [() => { throw new Error('no renderer'); }, () => null, () => undefined];
  for (const renderCellField of failing) {
    const views = [
      fromSource('src/smart/view-board/index.js', 'SfViewBoard', {...boardParts, renderCellField}),
      fromSource('src/smart/view-calendar/index.js', 'SfViewCalendar', {...calendarParts, renderCellField}),
      fromSource('src/smart/view-cards/index.js', 'SfViewCards', {...cardParts, renderCellField}),
    ].map((View) => Object.create(View.prototype, {cellHost: {value: null}}));
    each((field, value, name) => {
      for (const view of views) assert.equal(all(view.cellShape(field, {id: 5, secret: value})).includes(SECRET), false, name);
    });
    const valueText = fromSource('src/smart/view-properties/js/history.js', 'valueText', {cellText, renderCellField});
    each((field, value, name) => assert.equal(valueText(field, value, null).includes(SECRET), false, name));
    // Any other field is said as it was.
    assert.equal(valueText({key: 'name', type: 'string'}, 'Пять', null), 'Пять');
    assert.equal(valueText(null, 'Пять', null), 'Пять');
    for (const view of views) {
      assert.equal(view.cellShape({key: 'name', type: 'string'}, {name: 'Пять'}), 'Пять');
      assert.equal(view.cellShape({key: 'name', type: 'choice'}, {name: {value: 5, label: 'Пять'}}), 'Пять');
    }
  }
});

test('the calendar says no password in an event’s tooltip, in the day’s list and among the undated', () => {
  const Calendar = fromSource('src/smart/view-calendar/index.js', 'SfViewCalendar', {...calendarParts, renderCellField: set.renderCellField});
  const undated = fromSource('src/smart/view-calendar/js/templates/default.js', 'renderUndated', {nothing: null});
  each((field, value, name) => {
    const other = {key: 'name', label: 'Имя', type: 'string'};
    const record = {id: 5, secret: value, name: 'Пять'};
    const event = {id: 5, title: 'Встреча', allDay: true, label: '', record, start: {date: '2027-01-01'}, end: {date: '2027-01-01'}, first: '2027-01-01', last: '2027-01-01'};
    const calendar = Object.create(Calendar.prototype, Object.fromEntries(Object.entries({
      fields: [field, other], eventFieldList: [field, other], events: [event], locale: 'ru', word: (key) => key, getProp: () => 'name',
      readOnly: () => false, _menu: async (options) => { calendar.menu = options; return null; },
    }).map(([key, one]) => [key, {value: one}])));
    Object.defineProperty(calendar, 'menu', {value: null, writable: true});
    const tip = calendar.eventTip(event);
    assert.equal(tip.includes(SECRET), false, name);
    assert.match(tip, /Имя: Пять/u, name);
    calendar.openDayList('2027-01-01');
    assert.equal(all(calendar.menu).includes(SECRET), false, name);
    assert.match(all(calendar.menu), /Пять/u, name);
    const column = undated({component: calendar, size: '1', undatedTotal: 1, undated: [record], pending: new Set()});
    assert.equal(drawn(column).includes(SECRET), false, name);
  });
});

test('the list’s head offers a password only where the host finds it by whether it is set, on any edition', async () => {
  const {ListHead} = await import('./fixtures/view-harness.mjs');
  const fields = Object.getOwnPropertyDescriptor(ListHead.prototype, 'fields').get;
  const offered = (field) => fields.call({description: {fields: [{key: 'secret', ...field}, {key: 'name', type: 'string'}]}, _offered: ListHead.prototype._offered}).map(({key}) => key);
  const before = globalThis.SF.fieldRenderers;
  try {
    // One of every edition, and one without the word of what is offered.
    for (const page of [before, {...before, filterWindow: {...before.filterWindow, offered: undefined}}]) {
      globalThis.SF.fieldRenderers = page;
      for (const [name, field] of Object.entries(PASSWORDS)) {
        assert.deepEqual(offered(field), ['name'], name);
        assert.deepEqual(offered({...field, filter: {...field.filter, presence: true}}), ['secret', 'name'], name);
      }
    }
  } finally { globalThis.SF.fieldRenderers = before; }
  const table = tableOf([]);
  table.getFilterFields = () => [{key: 'secret', ...PASSWORDS.variant}, {key: 'asked', ...PASSWORDS.variant, filter: {presence: true}}, {key: 'name'}];
  assert.deepEqual(table.filterWindowFields().map(({key}) => key), ['asked', 'name']);
});

test('sf-view names no record by a password', () => {
  const source = read('src/smart/view/index.js').split('    _recordName(record) {')[1].split('\n    }\n')[0];
  const name = new Function('isSecret', 'record', source).bind({columns: [{key: 'secret', role: 'title', ...PASSWORDS.variant}]}, names.isSecret);
  assert.equal(name({id: 5, secret: SECRET}), undefined);
});

test('a type and a template go by their present names; the field’s own template and digits win', () => {
  const look = (field) => { const {propertyType, template, decimals, variant} = names.presentField(frozen({key: 'f', ...field})); return [propertyType, template, decimals, variant]; };
  const u = undefined;
  for (const [field, said] of [
    [{type: 'integer'}, ['number', u, 0, u]], [{type: 'integer', decimals: 2}, ['number', u, 2, u]], [{type: 'integer', precision: 1}, ['number', u, 1, u]],
    [{type: 'integer', decimals: 3, precision: 1}, ['number', u, 3, u]], [{type: 'number'}, ['number', u, u, u]],
    [{type: 'integer', variant: 'scale'}, ['number', 'scale', 0, u]], [{type: 'integer', variant: 'scale', template: 'plain'}, ['number', 'plain', 0, u]],
    [{type: 'compound'}, ['complex', u, u, u]], [{type: 'string', variant: 'phone'}, ['phone', u, u, u]], [{type: 'string', variant: 'phone', template: 'inline'}, ['string', 'inline', u, u]],
    [{type: 'choices', variant: 'select'}, ['choices', u, u, 'select']], [{type: 'choices', template: 'select'}, ['choices', 'select', u, u]], [{type: 'choices', variant: 'badges'}, ['choices', 'badges', u, u]],
    [{type: 'file', variant: 'image-card'}, ['file', 'image_card', u, u]], [{type: 'file', template: 'image-list'}, ['file', 'image_list', u, u]], [{type: 'file', filter: {variant: 'image'}}, ['file', 'image', u, u]],
  ]) assert.deepEqual(look(field), said, JSON.stringify(field));
  assert.equal(names.presentField({type: 'file', filter: {variant: 'image'}}).filter.variant, undefined);
  const filter = names.presentFilter({type: 'integer', filter: {control: 'integer', operators: ['eq']}});
  assert.deepEqual([filter.propertyType, filter.filter.control, filter.decimals], ['number', 'number', 0]);
  assert.deepEqual(['integer', 'password', 'money'].map((type) => Boolean(set.propertyModes(type)?.view)), [true, true, true]);
  // The Framework names the parts of a value and leaves the drawing to this set.
  assert.equal(set.propertyModes('complex').view, false);
  assert.match(read('src/smart/view-properties/js/set-fields.js'), /^ {4}complex: \{edit: renderCompoundEdit, view: renderCompoundView\},$/mu);
});

// Larena, 2026-12-30: the first page of a list names the look of three columns by `template`,
// a later answer of the port by `variant`. One of the two is the other.
const LARENA = [
  [{type: 'integer'}, 'scale', [0, 40, 100, 1500, null]],
  [{type: 'choices', options: [{value: 'a', label: 'Альфа', color: 'info'}, {value: 'b', label: 'Бета'}]}, 'badges', [['a', 'b'], ['a'], []]],
  [{type: 'file'}, 'image', [{value: 1, label: 'Фото.png', mime: 'image/png', href: '/photo.png', url: '/photo.png'}]],
  [{type: 'date'}, 'relative', ['2027-01-01']],
];
test('a column looks the same whichever of the two words names its look', () => {
  for (const [field, look, values] of LARENA) {
    const [first, later] = [{key: 'f', ...field, template: look}, {key: 'f', ...field, variant: look}];
    const table = tableOf([first]);
    const shape = (column, value) => JSON.stringify([table.cellValue(column, value), table.cellTitle(column, value), table.listText(column, value), table.isNumberColumn(column)]);
    for (const value of values) assert.equal(shape(later, value), shape(first, value), `${look} ${JSON.stringify(value)}`);
    assert.deepEqual(set.fieldTemplate(later), set.fieldTemplate(first), look);
    assert.equal(cardParts.isImageField(later), cardParts.isImageField(first), look);
  }
  assert.match(all(set.renderCellField({type: 'integer', variant: 'scale'}, 40, null)), /scale|progress/u);
  assert.equal(cardParts.isImageField({type: 'file', template: 'plain', variant: 'image'}), false, 'template wins');
});

test('a whole number is edited and filtered as one', () => {
  const now = {key: 'n', label: 'N', propertyType: 'number', decimals: 0};
  const former = {key: 'n', label: 'N', type: 'integer'};
  assert.equal(drawn(set.renderEditField(former, 5, host, {size: '1'})), drawn(set.renderEditField(now, 5, host, {size: '1'})));
  const filter = {...host, getFilterControlValue: () => ({operator: 'eq', value: 5}), getFilterOperatorLabel: (word) => word, patchTempFilterValue() {}};
  assert.equal(drawn(set.renderFilterField(former, filter)), drawn(set.renderFilterField(now, filter)));
  assert.equal(set.renderCellField(former, '5', null), set.renderCellField(now, '5', null));
});

test('the form of a record card is given its fields in the present names', () => {
  assert.match(read('src/smart/view-properties/js/templates/default.js'), /\.fields=\$\{guard\(\[form\], \(\) => form\.fields\.map\(presentEditor\)\)\}/u);
});
