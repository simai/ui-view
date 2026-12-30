import assert from 'node:assert/strict';
import test from 'node:test';
import {askOptions, optionsAddress} from '../src/smart/view-common/options-source.js';
import {tableClass} from './fixtures/class-harness.mjs';

// The table's filter over an address that searches (Larena, 2026-12-30): what
// the host has found is shown as it came. Its search tells «е» from «ё» no more
// than a person does, and may find by a phone number; the table sifted the
// answer again by the name and hid both.
globalThis.location = {href: 'https://list.test/orders', origin: 'https://list.test'};
const SfTable = tableClass({askOptions, optionsAddress});
const PEOPLE = [{value: '1', label: 'Пчёлка', also: 'пчелка'}, {value: '2', label: 'Ромашка', also: '+7 900 100-20-30'}, {value: '3', label: 'Клён'}];
const FIELD = {key: 'client', label: 'Клиент', filter: {control: 'entity-multi-select', searchable: true, optionsSource: {type: 'endpoint', url: '/options'}}};
const settle = async () => { for (let turn = 0; turn < 8; turn += 1) await new Promise((done) => setImmediate(done)); };

async function tableOver(t, {searchable = true} = {}) {
  t.mock.timers.enable({apis: ['setTimeout']});
  const made = {asked: [], down: false, waits: []};
  globalThis.fetch = async (url, {signal}) => {
    const query = new URL(url).searchParams;
    const search = query.get('search');
    made.asked.push(search);
    const {down} = made;
    if (made.hold) await new Promise((done) => made.waits.push(done));
    if (signal.aborted) throw Object.assign(new Error('aborted'), {name: 'AbortError'});
    if (down) return {ok: false, status: 503, json: async () => ({status: 'unavailable', items: [], selected: []})};
    const found = PEOPLE.filter((one) => !search || [one.label, one.also].some((text) => text?.toLowerCase().includes(search.toLowerCase())));
    return {ok: true, status: 200, json: async () => ({status: 'ok', sequence: Number(query.get('sequence')), searchable, items: found.map(({value, label}) => ({value, label})), selected: [], next_cursor: null})};
  };
  const table = new SfTable();
  Object.assign(table, {state: {filter: {values: {}}}, tempSettings: {}, _filterOptionPages: new Map(), getFilterField: () => FIELD});
  made.table = table;
  made.rows = () => table.getVisibleFilterOptions(FIELD).map((one) => one.label);
  made.page = () => table.getEndpointFilterPage(FIELD);
  made.type = async (text, wait = 200) => { table.patchTempFilterOptionSearch('client', text); t.mock.timers.tick(wait); await settle(); };
  made.rows();
  await settle();
  return made;
}

test('what the host has found is shown as it came', async (t) => {
  const made = await tableOver(t);
  assert.deepEqual(made.rows(), ['Пчёлка', 'Ромашка', 'Клён']);
  await made.type(' пчелка ');
  assert.deepEqual([made.rows(), made.asked], [['Пчёлка'], [null, 'пчелка']]);
  await made.type('900 100');
  assert.deepEqual(made.rows(), ['Ромашка'], 'found by the phone, not by the name');
  await made.type('  ');
  assert.deepEqual([made.rows().length, made.asked.at(-1)], [3, null], 'an empty word is not sent');
});

test('one request 200 ms after the last key; the rows before stay until its answer', async (t) => {
  const made = await tableOver(t);
  await made.type('пче', 199);
  assert.deepEqual([made.asked.length, made.page().status, made.rows().length], [1, 'loading', 3]);
  made.hold = true;
  await made.type('пчелка');
  assert.deepEqual([made.asked, made.page().status, made.rows().length], [[null, 'пчелка'], 'loading', 3]);
  // Another word before the answer: the answer to the first one is not shown.
  made.table.patchTempFilterOptionSearch('client', 'клён');
  made.waits.shift()();
  await settle();
  assert.deepEqual([made.page().status, made.rows().length], ['loading', 3]);
  made.hold = false;
  t.mock.timers.tick(200);
  await settle();
  assert.deepEqual([made.page().status, made.rows()], ['ready', ['Клён']]);
});

test('a refusal is said in place of the rows, and asked again', async (t) => {
  const made = await tableOver(t);
  made.down = true;
  await made.type('клён');
  assert.deepEqual([made.page().status, made.rows()], ['error', []]);
  // The field's change after its input asks nothing more: «Повторить» does.
  await made.type('клён');
  assert.equal(made.asked.length, 2);
  made.down = false;
  made.hold = true;
  const again = made.table.loadEndpointFilterPage(FIELD, null, 'клён');
  assert.deepEqual([made.page().status, made.rows()], ['loading', []], 'the rows before do not come back meanwhile');
  made.waits.shift()();
  await again;
  assert.deepEqual([made.page().status, made.rows()], ['ready', ['Клён']]);
});

test('the window opened again has the whole list', async (t) => {
  const made = await tableOver(t);
  await made.type('клён');
  made.table.tempSettings = null;
  made.rows();
  assert.equal(made.page().status, 'loading');
  t.mock.timers.tick(0);
  await settle();
  assert.equal(made.rows().length, 3);
});

test('a host that does not search and options written in the field are sifted as before', async (t) => {
  const made = await tableOver(t, {searchable: false});
  await made.type('клён');
  assert.deepEqual([made.rows(), made.asked], [['Клён'], [null]]);
  const own = {key: 'client', filter: {control: 'multi-select', searchable: true, options: [{value: 'a', label: 'Пчёлка'}, {value: 'b', label: 'Клён'}]}};
  assert.deepEqual(made.table.getVisibleFilterOptions(own).map((one) => one.label), ['Клён']);
});
