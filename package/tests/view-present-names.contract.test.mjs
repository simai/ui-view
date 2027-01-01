import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {badgeColour, presentEditor, presentEntry, presentField, presentFilter, presentFilterField} from '../src/smart/view-common/present-names.js';
import * as presentNames from '../src/smart/view-common/present-names.js';
import {hostFilters, normalFilters} from './fixtures/head-source.mjs';
import {tableClass} from './fixtures/class-harness.mjs';

// A host may write the names the Framework drops in January 2027 or the present ones: what
// reaches the Framework is the present name (view-common/present-names.js), and the host's
// own objects stay as they came.
const frozen = (value) => {
  if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); }
  return value;
};
const FORMER = {type: 'choice', key: 'state', options: [{value: 1, label: 'One', scheme: 'danger'}, {value: 2, label: 'Two', scheme: 'teal'}]};

test('the type is propertyType, the colour of an option color, and nothing of the host is written to', () => {
  const field = presentField(frozen(structuredClone(FORMER)));
  assert.equal(field.propertyType, 'choice');
  assert.deepEqual(field.options.map(({scheme, color}) => [scheme, color]), [[undefined, 'error'], [undefined, 'teal']]);
  assert.equal(presentField({dataType: 'date'}).propertyType, 'date');
  assert.equal(presentField({propertyType: 'number', type: 'text'}).propertyType, 'number');
  assert.deepEqual(presentEditor({options: [{value: 1, swatch: '#ff0000'}]}).options[0].color, '#ff0000');
  assert.equal(presentField({options: [{value: 1, swatch: '#ff0000'}]}).options[0].color, undefined, 'a cell never drew a swatch');
  assert.deepEqual(presentField({constraints: {options: [{value: 1, scheme: 'info'}]}}).constraints.options[0].color, 'info');
  for (const nothing of [undefined, null]) assert.equal(presentField(nothing), nothing);
});

test('every renderer of the set is given the field in the present names, its other arguments as they were', () => {
  const source = readFileSync(new URL('../src/smart/view-common/field-renderers.js', import.meta.url), 'utf8').replace(/^import [\s\S]*?from .*$|^export \* .*$/gmu, '').replace(/^export /gmu, '');
  const names = ['renderCellField', 'renderViewField', 'renderEditField', 'dateTimeAttribute', 'fieldTemplate', 'renderFilterField'];
  const framework = Object.fromEntries(names.map((name) => [name, (...given) => given]));
  const set = new Function('framework', 'present', `const {isSecret, presentEditor, presentField, presentFilterField, presentType, shownValue} = present;const {${names.map((name) => `${name}: set${name[0].toUpperCase()}${name.slice(1)}`).join()}} = framework;\n${source}\nreturn {${names.join()}};`)(framework, presentNames);
  const host = {setFieldValue() {}, getFilterControlValue: () => ({})};
  for (const name of names) {
    const [field, ...rest] = set[name](frozen(structuredClone(FORMER)), ...(name === 'renderFilterField' ? [host] : [1, host, {size: '1'}].slice(0, name === 'fieldTemplate' ? 0 : name === 'dateTimeAttribute' ? 1 : 3)));
    assert.deepEqual([field.propertyType, field.options.map(({color}) => color)], ['choice', ['error', 'teal']], name);
    if (rest.length === 3) assert.deepEqual([rest[0], rest[1] === host, rest[2]], [1, true, {size: '1'}], name);
  }
});

test('a condition is said by its present name', () => {
  const said = {'not-empty': 'not_empty', startsWith: 'starts_with', 'last-days': 'last_days', 'next-days': 'next_days', notContains: 'not_contains', ne: 'neq', not_eq: 'neq', 'not-in': 'not_in', 'kind-in': 'kind_in', eq: 'eq'};
  for (const [former, now] of Object.entries(said)) assert.deepEqual(presentEntry(frozen({operator: former, value: 3})), {operator: now, value: 3});
  for (const [former, now] of Object.entries({today: 'today', week: 'this-week', month: 'this-month'})) assert.deepEqual(presentEntry({operator: former, value: null}), {operator: 'period', value: now});
  const flag = {type: 'boolean'};
  assert.deepEqual(presentEntry({operator: 'eq', value: false}, flag), {operator: 'in', values: [false]});
  assert.deepEqual(presentEntry({operator: 'empty'}, flag), {operator: 'in', values: [null]});
  assert.deepEqual(presentEntry({operator: 'eq', value: 5}, {type: 'number'}), {operator: 'eq', value: 5});
});

test('a field of a filter: its control, look, list of conditions and rows', async () => {
  const provider = async () => ({items: [{value: 1, label: 'Ann', scheme: 'info'}], nextCursor: 'n'});
  const field = frozen({key: 'who', type: 'string', filter: {control: 'entity-multi-select', optionRenderer: 'avatar-checkbox', operators: ['in', 'not-empty'], defaultOperator: 'not-in',
    options: [{value: 1, label: 'Ann', imageUrl: '/a.png'}], provider}});
  const given = presentFilter(field);
  assert.equal(given.propertyType, 'lookup');
  assert.deepEqual([given.filter.operators, given.filter.defaultOperator], [['in', 'not_empty'], 'not_in']);
  assert.deepEqual(given.filter.options[0].avatar, {image: '/a.png', text: 'Ann'});
  assert.equal(given.filter.provider, presentFilter(field).filter.provider, 'one provider, one wrapper');
  const page = await given.filter.provider('a', {cursor: null});
  assert.deepEqual([page.nextCursor, page.items[0].color, page.items[0].avatar.text], ['n', 'info', 'Ann']);
  const type = (one) => presentFilter(one).propertyType;
  assert.deepEqual(['single-select', 'multi-select', 'entity-single-select', 'number'].map((control) => type({filter: {control}})), ['choice', 'choices', 'lookup', 'number']);
  assert.deepEqual([type({type: 'datetime', filter: {control: 'date-range'}}), type({filter: {control: 'date-range'}}), type({type: 'percent', filter: {control: 'range'}}), type({filter: {control: 'range'}})], ['datetime', 'date', 'percent', 'number']);
  assert.deepEqual([presentFilter({filter: {optionRenderer: 'swatch'}}).templateParams, presentFilter({filter: {optionRenderer: 'badge'}, templateParams: {badge: false, tone: 1}}).templateParams], [{badge: false}, {badge: false, tone: 1}]);
  const date = presentFilter({type: 'date', filter: {operators: ['eq', 'today', 'week'], defaultOperator: 'week'}});
  assert.deepEqual([date.filter.operators, date.filter.defaultOperator], [['eq', 'period', 'last_days', 'next_days'], 'period:this-week']);
});

test('the control in a filter window: a number and a date hear the present name, a text keeps the word of its host', () => {
  const ask = (type, entry, filter = {}) => {
    let heard = null;
    presentFilterField((field, host) => { heard = {field, entry: host.getFilterControlValue('f'), rows: host.getVisibleFilterOptions?.(field)}; }, frozen({key: 'f', type, filter}),
      {getFilterControlValue: () => entry, getVisibleFilterOptions: () => [{value: 1, scheme: 'info'}]});
    return heard;
  };
  assert.deepEqual(ask('number', {operator: 'not-empty'}).entry, {operator: 'not_empty'});
  assert.deepEqual(ask('date', {operator: 'today'}).entry, {operator: 'period', value: 'today'});
  const text = ask('string', {operator: 'startsWith', value: 'a'}, {defaultOperator: 'startsWith'});
  assert.deepEqual([text.entry.operator, text.field.filter.defaultOperator, text.rows[0].color], ['startsWith', 'startsWith', 'info']);
});

test('a badge says a status word as its status', () => {
  assert.deepEqual(['success', 'danger', 'primary', 'teal', undefined].map((word) => badgeColour(word)), [{status: 'success'}, {status: 'error'}, {scheme: 'primary'}, {scheme: 'teal'}, {scheme: undefined}]);
  assert.deepEqual([badgeColour('primary', 'critical'), badgeColour('primary', 'made-up'), badgeColour('success', 'warning')], [{status: 'error'}, {scheme: 'primary'}, {status: 'warning'}]);
});

test('the host is answered in its own words; an early edition of the renderers is told the former ones', () => {
  const fields = [{key: 'd', filter: {operators: ['today', 'not-empty']}}, {key: 'n', filter: {operators: ['period', 'not_empty']}}];
  const before = globalThis.SF;
  try {
    globalThis.SF = {fieldRenderers: {NUMBER_FILTER_OPERATORS: ['eq', 'not_empty']}};
    assert.deepEqual(hostFilters({d: {operator: 'period', value: 'today'}, n: {operator: 'today'}}, fields), {d: {operator: 'today', value: null}, n: {operator: 'period', value: 'today'}});
    assert.deepEqual(normalFilters({d: {operator: 'not-empty'}}), {d: {operator: 'not_empty'}});
    globalThis.SF = {fieldRenderers: {NUMBER_FILTER_OPERATORS: ['eq', 'not-empty']}};
    assert.deepEqual(normalFilters({d: {operator: 'not-empty'}}), {d: {operator: 'not-empty'}});
  } finally { globalThis.SF = before; }
});

test('the table asks the page’s date filter in the present names', () => {
  const before = globalThis.SF;
  const heard = [];
  try {
    // One that reads the present names alone, as from January 2027.
    globalThis.SF = {fieldRenderers: {NUMBER_FILTER_OPERATORS: ['not_empty'], dateFilter: {requestContext: () => ({}), normalizeEntry: (entry) => entry,
      isEmptyEntry: (entry) => { heard.push(entry.operator); return !['period', 'not_empty'].includes(entry.operator); }, chipText: (field, entry) => `${field.propertyType} ${entry.operator} ${entry.value ?? ''}`}}};
    const Table = tableClass();
    const table = new Table();
    table.getFilterFields = () => [{key: 'due', type: 'date', filter: {}}];
    table.getCurrentFilterValues = () => ({due: {operator: 'week'}});
    assert.equal(table.isEmptyFilterEntry({operator: 'not-empty'}), false);
    assert.equal(table.filterChipText('due', {label: 'Due'}), 'date period this-week');
    assert.deepEqual(heard, ['not_empty', 'period']);
  } finally { globalThis.SF = before; }
});
