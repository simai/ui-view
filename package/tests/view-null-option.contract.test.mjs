import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';
import {tableClass} from './fixtures/class-harness.mjs';

// The port asks a filter for a text, a number or a yes and no. An option of an explicit value
// null was taken for its label, and the label went to the host. It is not offered now; no value
// is the condition `empty`. Of a yes-or-no field «Не задано» is the Framework's own, and goes
// to the host as {operator: 'in', values: [null]}.
globalThis.location = {href: 'https://list.test/', origin: 'https://list.test'};
globalThis.document = {documentElement: {lang: 'ru', getAttribute: () => 'ru'}, querySelectorAll: () => []};
const renderers = await realRenderers();
const ru = JSON.parse(readFileSync(new URL('../src/smart/field-renderers/lang/ru.json', import.meta.url), 'utf8')).runtime;
globalThis.SF.language.registerPack({schema: 'simai.language-pack', schema_version: 1, lang: 'ru', words: {'sf-field-renderers': ru}});
const {ListHead} = await import('./fixtures/view-harness.mjs');

const frozen = (value) => { if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); } return value; };
const NONE = frozen({value: null, label: 'Не заполнено'});
const REST = frozen([{value: 'null', label: 'Null'}, {value: '', label: 'Пусто'}, {value: 0, label: 'Ноль'}, {id: 'old', label: 'По id'}, {label: 'По подписи'}]);
const ROWS = frozen([NONE, ...REST]);
const labels = (options) => options.map(({label}) => label);
const LEFT = labels(REST);
// The console names a field once for the whole page: each case has a key of its own.
let fields = 0;
const key = () => `field-${fields += 1}`;
const warned = async (run) => {
  const [lines, own] = [[], console.warn];
  console.warn = (...words) => lines.push(words.join(' '));
  try { await run(); } finally { console.warn = own; }
  return lines;
};
const PLACES = {
  'filter.options': (options) => ({filter: {options}}),
  options: (options) => ({options}),
  'filter.optionsSource.items': (options) => ({filter: {optionsSource: {items: options}}}),
};

function headOf(field, filters = {}) {
  const view = {query: {filters, filters_chosen: [field.key]}, savedViews: [], savedFilters: [], instanceId: 'v', isConnected: true,
    getAttribute: () => null, renders: () => true, closest: () => ({getAttribute: () => 'ru'})};
  const head = new ListHead(view, {text: (word) => word, raise() {}});
  Object.assign(head, {description: {fields: [field]}, mode: 'desktop', _waitFocus() {}, _renderFields() {}});
  head._query = (patch) => { view.query = {...view.query, ...patch}; };
  return head;
}
// What the head gives the Framework's window, and what the window is answered with.
async function opened(head, answer = null) {
  const own = renderers.filterWindow.open;
  let given = null;
  renderers.filterWindow.open = async (options) => { given = options; return answer; };
  try { await head._openWindow(head.fields[0].key, {}); } finally { renderers.filterWindow.open = own; }
  return given;
}

test('the head’s window offers no option of the value null, wherever the host wrote it, and the console says so once', async () => {
  const current = globalThis.SF.fieldRenderers;
  try {
    // One that knows the present names, and one of before them.
    for (const page of [current, {...current, NUMBER_FILTER_OPERATORS: []}]) {
      globalThis.SF.fieldRenderers = page;
      for (const [place, put] of Object.entries(PLACES)) {
        const field = frozen({key: key(), label: 'Состояние', type: 'choice', ...put(ROWS)});
        const head = headOf(field);
        let [given, own] = [];
        const lines = await warned(async () => { for (let time = 0; time < 3; time += 1) { given = await opened(head); own = head._ownOptions(head.fields[0]); } });
        const {filter, options} = given.field;
        // The items of a source are not read by the Framework: the head's own list is made of them.
        assert.deepEqual(labels(filter?.options ?? options ?? own), LEFT, place);
        assert.equal(lines.length, 1, place);
        assert.match(lines[0], new RegExp(`"${field.key}".*empty.*filter\\.presence`, 'u'));
      }
    }
  } finally { globalThis.SF.fieldRenderers = current; }
});

test('the rows of a host’s provider come without it, and the provider stays one', async () => {
  const provider = async () => ({items: ROWS, nextCursor: 'n'});
  const head = headOf({key: key(), type: 'choice', filter: {provider}});
  await warned(async () => {
    const [first, second] = [await opened(head), await opened(head)];
    assert.equal(first.field.filter.provider, second.field.filter.provider);
    const page = await first.field.filter.provider('', {});
    assert.deepEqual([labels(page.items), page.nextCursor], [LEFT, 'n']);
  });
});

// One provider function read in two ways on a page: the first reader's rows went to the other.
test('one provider is read by each reader and each field in its own way, whoever came first', async () => {
  const {offeredField, presentFilter} = await import('../src/smart/view-common/present-names.js');
  const rows = frozen([{value: 1, label: 'A', scheme: 'success'}, {value: null, label: 'N'}]);
  const provider = () => async () => ({items: rows});
  const of = (name, one, type = 'choice') => ({key: name, propertyType: type, filter: {optionRenderer: 'badge', provider: one}});
  const read = async (field) => JSON.parse(JSON.stringify((await field.filter.provider()).items));
  const [state, paid] = [key(), key()];
  await warned(async () => {
    const readers = {
      head: (one) => offeredField(of(state, one)),
      table: (one) => presentFilter(of(state, one)),
      both: (one) => presentFilter(offeredField(of(state, one))),
      'yes or no': (one) => presentFilter(of(paid, one, 'boolean')),
    };
    for (const [name, reader] of Object.entries(readers)) {
      const alone = await read(reader(provider()));
      for (const before of Object.values(readers)) {
        const one = provider();
        before(one);
        assert.deepEqual(await read(reader(one)), alone, name);
        // The window keeps its pages by it: drawn again, it is the same one.
        assert.equal(reader(one).filter.provider, reader(one).filter.provider, name);
      }
    }
    assert.deepEqual(await read(readers.table(provider())), [{value: 1, label: 'A', color: 'success'}]);
    assert.deepEqual((await read(readers['yes or no'](provider()))).map(({value}) => value), [1, null]);
  });
});

test('the table’s window offers it neither in its rows nor in the field the Framework reads', async () => {
  for (const [place, put] of Object.entries(PLACES)) {
    if (place === 'options') continue; // the table reads the options of a filter alone
    const {renderFilterField} = await import('../src/smart/view-common/field-renderers.js');
    const table = new (tableClass({renderFilterField}))();
    const field = frozen({key: key(), type: 'choice', ...put(ROWS)});
    const shown = [];
    table.renderFilterOption = (one, option) => { shown.push(option.label); return ''; };
    const lines = await warned(() => { table.renderFilterControl(field); table.renderFilterControl(field); });
    assert.deepEqual(shown, [...LEFT, ...LEFT], place);
    assert.equal(lines.length, 1, place);
  }
});

test('a list without such an option is the same list, and nothing is said', async () => {
  const {offeredOptions} = await import('../src/smart/view-common/present-names.js');
  const lines = await warned(() => assert.equal(offeredOptions({key: key(), type: 'choice'}, REST), REST));
  assert.deepEqual(lines, []);
});

test('a saved filter that holds null, or the label sent before, stays as it was saved', async () => {
  for (const values of [[null], ['Не заполнено'], [null, 'null']]) {
    const field = {key: key(), type: 'choice', filter: {options: ROWS}};
    const filters = frozen({[field.key]: {operator: 'in', values}});
    const head = headOf(field, filters);
    await warned(async () => {
      const given = await opened(head);
      assert.deepEqual(given.value.values, values);
      assert.equal(head.view.query.filters, filters);
    });
  }
});

test('«Не задано» of a yes-or-no field is offered as before, and goes to the host as null', async () => {
  const entry = {operator: 'in', values: [null]};
  // A host that lists the three itself keeps its three.
  const own = [{value: true, label: 'Да'}, {value: false, label: 'Нет'}, {value: null, label: 'Не задано'}];
  for (const more of [{}, {filter: {options: own}}]) {
    const field = {key: key(), label: 'Оплачен', type: 'boolean', ...more};
    const head = headOf(field);
    const lines = await warned(async () => {
      const given = await opened(head, {action: 'apply', value: entry});
      // The list kinds come with a list; the window of a yes-or-no field draws its own three and does not read it.
      assert.deepEqual(given.field.filter?.options ?? [], more.filter?.options ?? []);
    });
    assert.deepEqual(head.view.query.filters, {[field.key]: entry});
    assert.deepEqual(lines, []);
  }
  const table = new (tableClass())();
  for (const values of [[null], [true, null]]) assert.equal(table.isEmptyFilterEntry({operator: 'in', values}), false);
  const filter = {templates: [], selectedTemplateKey: '', unnamed: {tags: {paid: {active: true}}, values: {}}};
  const {values, tags} = table.getMergedFilterDraftData(filter, {values: {paid: entry}});
  assert.deepEqual(values.paid, entry);
  assert.ok(tags.paid);
});

test('null held by a condition does not tick an option of the text "null"', () => {
  const checked = ({strings, values}) => values[strings.findIndex((text) => text.endsWith('?checked='))];
  for (const [values, ticked] of [[[null], false], [['null'], true]]) {
    const table = new (tableClass({customElements: {get: () => undefined}}))();
    table.getFilterControlValue = () => ({operator: 'in', values});
    assert.equal(checked(table.renderFilterOption({key: 'state', filter: {}}, REST[0], new Set(values))), ticked);
  }
});
