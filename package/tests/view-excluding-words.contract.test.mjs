import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';

// «Not equal» on a list said the opposite, «любой из»: with several values under
// neq, and with one of the field's own options (acceptance 2806ac6c9, N1 and N2).
// Its window showed nothing ticked, and «Применить» there took the condition off.
// The words and the window are the Framework's own module.
globalThis.document = {documentElement: {lang: 'ru', getAttribute: () => 'ru'}, querySelectorAll: () => []};
const renderers = await realRenderers();
const ru = JSON.parse(readFileSync(new URL('../src/smart/field-renderers/lang/ru.json', import.meta.url), 'utf8')).runtime;
globalThis.SF.language.registerPack({schema: 'simai.language-pack', schema_version: 1, lang: 'ru', words: {'sf-field-renderers': ru}});
const {ListHead} = await import('./fixtures/view-harness.mjs');
const {OptionNames} = await import('../src/smart/view-common/options-source.js');

const STATUS = (operators) => ({key: 'status', label: 'Статус', type: 'choice',
  filter: {options: [{value: 'new', label: 'Новый'}, {value: 'old', label: 'Старый'}, {value: 3, label: 'Третий'}], ...(operators ? {operators} : {})}});
function headOf(field, entry) {
  const asked = [];
  const view = {query: {filters: {status: entry}, filters_chosen: ['status']}, savedViews: [], savedFilters: [], instanceId: 'v', isConnected: true,
    getAttribute: () => null, renders: () => true, closest: () => ({getAttribute: () => 'ru'})};
  const head = new ListHead(view, {text: (key) => key, raise() {}, OptionNames});
  Object.assign(head, {description: {fields: [field]}, mode: 'desktop', _waitFocus() {}});
  Object.defineProperty(head, 'root', {writable: true, value: {isConnected: true, querySelector: () => null, querySelectorAll: () => []}});
  head._query = (patch) => { asked.push(patch.filters?.status ?? null); view.query = {...view.query, ...patch}; };
  return {head, asked, words: () => head._summary('status', view.query.filters.status)};
}
// The window opened and ended by the person; value is what it was given.
async function ended(head, change) {
  const own = renderers.filterWindow.open;
  let given;
  renderers.filterWindow.open = async ({field, value}) => {
    given = value;
    return {action: 'apply', value: renderers.filterWindow.entry?.(field, change(value)) ?? change(value)};
  };
  try { await head._openWindow('status', {}); } finally { renderers.filterWindow.open = own; }
  return given;
}

for (const operator of ['neq', 'ne', 'not_eq']) {
  test(`${operator} on a list is «none of», with one value and with several`, () => {
    for (const operators of [null, ['eq', operator], ['in', 'not_in', operator]]) {
      const field = STATUS(operators);
      assert.equal(headOf(field, {operator, value: 'new'}).words().words, 'ни один из Новый');
      assert.equal(headOf(field, {operator, values: ['new', 3]}).words().words, 'ни один из Новый, Третий');
      assert.equal(headOf(field, {operator, value: 3}).words().count, 1);
    }
  });
}

test('a condition of one value on the field\'s own options says the option\'s name', () => {
  const {head, words} = headOf(STATUS(), {operator: 'eq', value: 'new'});
  assert.equal(words().words, 'любой из Новый');
  assert.equal(head._suggestName(), 'Статус: Новый');
});

test('its window has the value ticked; applied as it was, nothing is asked and nothing is lost', async () => {
  for (const entry of [{operator: 'neq', value: 'new'}, {operator: 'neq', values: ['new', 3]}, {operator: 'eq', value: 3}]) {
    const {head, asked} = headOf(STATUS(['eq', 'neq']), entry);
    const given = await ended(head, (value) => value);
    assert.deepEqual(given.values.map(String), (entry.values ?? [entry.value]).map(String));
    assert.equal(given.operator, entry.operator === 'neq' ? 'not_in' : 'in');
    assert.ok(asked.length === 0 || JSON.stringify(asked.at(-1)) === JSON.stringify(entry), JSON.stringify(asked));
  }
});

test('another value goes out by the words the field takes', async () => {
  const to = (values) => (value) => ({...value, values});
  const sent = async (operators, entry, values) => {
    const {head, asked} = headOf(STATUS(operators), entry);
    await ended(head, to(values));
    return asked.at(-1);
  };
  assert.deepEqual(await sent(['eq', 'neq'], {operator: 'neq', value: 'new'}, ['old']), {operator: 'neq', value: 'old'});
  assert.deepEqual(await sent(['eq', 'neq'], {operator: 'neq', values: ['new', 'old']}, ['old']), {operator: 'neq', value: 'old'});
  assert.deepEqual(await sent(['eq', 'neq'], {operator: 'neq', value: 'new'}, ['new', 'old']), {operator: 'neq', values: ['new', 'old']});
  assert.deepEqual(await sent(['in', 'not_in', 'neq'], {operator: 'neq', value: 'new'}, ['new', 'old']), {operator: 'not_in', values: ['new', 'old']});
});

test('the head\'s own window ticks a number for its word and holds no value twice', async () => {
  const {head} = headOf(STATUS(), {operator: 'neq', value: 3});
  const held = globalThis.SF;
  let boxes = [];
  const html = (strings, ...values) => ({strings, values});
  globalThis.SF = {...held, html, render: () => {}, fieldRenderers: {renderFilterField: (field, host) => {
    boxes = host.getVisibleFilterOptions(field).map((option) => host.renderFilterOption(field, option, new Set(host.getFilterControlValue('status').values)));
    return boxes;
  }}};
  const body = {setAttribute() {}, replaceChildren(end) { end.parentNode = body; }};
  globalThis.document.createComment = () => ({});
  try {
    head.open = {kind: 'value:status', body};
    head.temp = {...head._listedEntry(head.field('status'), head.filters.status)};
    await head._renderValue('status', body);
    const at = (name) => boxes[0].strings.findIndex((text) => text.endsWith(name));
    assert.deepEqual(boxes.map((box) => box.values[at('?checked=')]), [false, false, true]);
    boxes[2].values[at('@change=')]({target: {checked: true}});
    assert.deepEqual(head.temp.values, [3]);
    boxes[2].values[at('@change=')]({target: {checked: false}});
    assert.deepEqual([head.temp.operator, head.temp.values], ['not_in', []]);
  } finally { globalThis.SF = held; }
});

test('the head\'s windows: a tick changes the values of «none of», the last one off takes the condition off', async () => {
  const box = (field, entry) => {
    const {head, asked} = headOf(field, entry);
    const body = {setAttribute() {}, replaceChildren(end) { end.parentNode = body; }};
    let host;
    const html = (strings, ...values) => ({strings, values});
    globalThis.SF = {...held, html, render: () => {}, fieldRenderers: {renderFilterField: (_field, given) => { host = given; return ''; }}};
    return {
      asked, async open() {
        Object.assign(head, {open: {kind: 'value:status', body}, _closeOpen() { head.open = null; }, temp: {...head._listedEntry(head.field('status'), head.filters.status)}});
        await head._renderValue('status', body);
      },
      press(value, checked) {
        const drawn = host.renderFilterOption(field, {value, label: ''}, new Set(host.getFilterControlValue('status').values));
        drawn.values[drawn.strings.findIndex((text) => text.endsWith('@change='))]({target: {checked}});
      },
      apply() { const act = {getAttribute: () => 'value-apply'}; head._onPanelClick({target: {closest: (at) => (at === '[data-act]' ? act : null)}}, body); return asked.at(-1); },
    };
  };
  const held = globalThis.SF;
  globalThis.document.createComment = () => ({});
  try {
    for (const operator of ['not_in', 'neq']) {
      const field = STATUS(['in', 'not_in', 'neq']);
      field.filter.defaultOperator = 'in';
      const more = box(field, {operator, values: ['new', 3]});
      await more.open();
      more.press('old', true);
      assert.deepEqual(more.apply(), {operator: 'not_in', values: ['new', 3, 'old']});
      const off = box(field, {operator, values: ['new']});
      await off.open();
      off.press('new', false);
      assert.equal(off.apply(), null);
    }
  } finally { globalThis.SF = held; }
  // The Framework's window.
  for (const operator of ['not_in', 'neq']) {
    const field = STATUS(['in', 'not_in', 'neq']);
    const {head, asked} = headOf(field, {operator, values: ['new', 3]});
    await ended(head, (value) => ({...value, values: [...value.values, 'old']}));
    assert.deepEqual(asked.at(-1), {operator: 'not_in', values: ['new', 3, 'old']});
    await ended(head, (value) => ({...value, values: []}));
    assert.equal(asked.at(-1), null);
  }
});

test('a tick in the Framework\'s own list keeps the condition it is given', () => {
  const field = STATUS();
  const seen = [];
  const drawn = renderers.renderFilterField(field, {getFilterControlValue: () => ({operator: 'not_in', values: ['new']}), patchTempFilterValue: (_key, patch) => seen.push(patch),
    getVisibleFilterOptions: () => field.filter.options, getFilterOptionSearch: () => '', getEndpointFilterPage: () => null, getFilterOperatorLabel: String, getFieldText: () => null});
  const walk = (one) => (Array.isArray(one) ? one.forEach(walk) : one?.values?.forEach((value, at) => {
    if (typeof value === 'function' && one.strings[at].endsWith('change=')) value({detail: {values: ['new', 'old']}, target: {}});
    else walk(value);
  }));
  walk(drawn);
  assert.ok(seen.length > 0);
  for (const patch of seen) assert.equal(patch.operator ?? 'not_in', 'not_in');
});
