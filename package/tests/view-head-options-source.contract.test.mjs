import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';

// A field whose options are at an address (filter.optionsSource, type endpoint;
// Larena, 2026-12-30: a client, a person, a linked record). The head opened its
// window empty and said the value's number, «Клиент: любой из 42». The window and
// the words here are the Framework's own module; only the answers are written.
const ORIGIN = 'https://list.test';
globalThis.location = {href: `${ORIGIN}/orders`, origin: ORIGIN};
globalThis.document = {documentElement: {lang: 'ru', getAttribute: () => 'ru'}, querySelectorAll: () => []};
const renderers = await realRenderers();
const ru = JSON.parse(readFileSync(new URL('../src/smart/field-renderers/lang/ru.json', import.meta.url), 'utf8')).runtime;
globalThis.SF.language.registerPack({schema: 'simai.language-pack', schema_version: 1, lang: 'ru', words: {'sf-field-renderers': ru}});
const {ListHead} = await import('./fixtures/view-harness.mjs');
const {renderFilterWindowField} = await import('../src/smart/field-renderers/index.js');
// Not there before this change: the first test then says what the window held.
const {OptionNames} = await import('../src/smart/view-common/options-source.js').catch(() => ({}));

const CLIENTS = Array.from({length: 120}, (_, at) => ({value: String(at + 1), label: at === 41 ? 'Ромашка' : `Клиент № ${at + 1}`}));
const ADDRESS = '/admin/filter-options?field_key=client';
const CLIENT = {key: 'client', label: 'Клиент', type: 'record',
  filter: {control: 'entity-multi-select', defaultOperator: 'in', operators: ['eq', 'in'], optionsSource: {type: 'endpoint', url: ADDRESS}}};
const settle = async (turns = 12) => { for (let turn = 0; turn < turns; turn += 1) await new Promise((done) => setImmediate(done)); };

// What a condition on these names is called by the edition the test runs over: one writes «любой из Ромашка», an
// earlier one «любой из: Ромашка». The names are the view's own work, the words and the marks between them are not.
function titled(operator, ...names) {
  const {optionsSource: _, ...filter} = CLIENT.filter;
  const {words} = renderers.filterWindow.summary({...CLIENT, filter: {...filter, options: names.map((label, at) => ({value: `v${at}`, label}))}},
    {operator, values: names.map((_name, at) => `v${at}`)});
  assert.ok(words.length > names.join(', ').length && words.endsWith(names.join(', ')), `the edition's own words: «${words}»`);
  return `Клиент: ${words}`;
}

// The host: Larena's answers, 50 a page, a search refused with 422.
function host({searchable = false, refuseSearch = true} = {}) {
  const asked = [];
  const made = {asked, down: false, wait: null, gone: new Set(), label: (one) => one.label, searchable};
  globalThis.fetch = async (url, {signal} = {}) => {
    const query = new URL(url).searchParams;
    const request = {selected: query.getAll('selected_values[]'), cursor: query.get('cursor'), search: query.get('search'), limit: query.get('limit'), signal};
    asked.push(request);
    await made.wait;
    if (signal?.aborted) throw Object.assign(new Error('aborted'), {name: 'AbortError'});
    const answer = (status, body) => ({ok: status < 400, status, json: async () => body});
    if (made.down) return answer(503, {status: 'unavailable', items: [], selected: [], message: 'later'});
    if (request.search !== null && refuseSearch) return answer(422, {status: 'rejected', items: [], selected: []});
    const known = CLIENTS.filter((one) => !made.gone.has(one.value)).map((one) => ({value: one.value, label: made.label(one)}));
    const found = known.filter((one) => !request.search || one.label.includes(request.search));
    const from = Number(request.cursor ?? 0);
    return answer(200, {status: 'ok', sequence: Number(query.get('sequence')), searchable: made.searchable,
      items: found.slice(from, from + 50), next_cursor: from + 50 < found.length ? String(from + 50) : null,
      selected: known.filter((one) => request.selected.includes(one.value))});
  };
  return made;
}

// A head over a box that keeps the buttons written into it as nodes.
function headOf(filters, {field = CLIENT, page = {lang: 'ru'}} = {}) {
  const buttons = new Map();
  let html = '';
  const box = {hidden: false, draws: 0, toggleAttribute() {}, addEventListener() {}, querySelector: () => null,
    get innerHTML() { return html; },
    set innerHTML(text) {
      html = text;
      box.draws += 1;
      buttons.clear();
      for (const [tag, key] of text.matchAll(/<sf-button [^>]*?data-field="([^"]+)"[^>]*>/gu)) {
        const attributes = new Map([...tag.matchAll(/([\w-]+)="([^"]*)"/gu)].map(([, name, value]) => [name, value]));
        const node = {closest: (name) => (name === 'sf-button' ? node : null), getAttribute: (name) => attributes.get(name) ?? null, hasAttribute: (name) => attributes.has(name),
          setAttribute: (name, value) => attributes.set(name, value), removeAttribute: (name) => attributes.delete(name)};
        buttons.set(key, node);
      }
    },
    querySelectorAll: (selector) => (selector === '[data-field]' ? [...buttons.values()] : [])};
  const said = [];
  const view = {query: {filters, filters_chosen: Object.keys(filters)}, savedViews: [], savedFilters: [], instanceId: 'v', isConnected: true,
    getAttribute: () => null, renders: () => true, closest: () => ({getAttribute: () => page.lang}), _sayRefusedAgain: () => said.push(1)};
  const head = new ListHead(view, {text: (key) => (key === 'headUnavailable' ? 'недоступно' : key), raise() {}, OptionNames});
  Object.assign(head, {description: {fields: [field]}, mode: 'desktop'});
  Object.defineProperty(head, 'root', {writable: true, value: {isConnected: true, querySelector: (selector) => (selector === '[data-fields]' ? box : null), querySelectorAll: () => []}});
  head._query = (patch) => { view.query = {...view.query, ...patch}; head._renderFields(); };
  head._waitFocus = () => {};
  const button = () => { const node = buttons.get('client'); return {text: node?.getAttribute('text'), title: node?.getAttribute('title') ?? null}; };
  return {head, view, box, page, said, button, draw: () => { head._renderFields(); return button(); }};
}

// What the window's list is given: its rows in hand, the host's pages, its search row.
function drawnList(field, entry) {
  const found = {};
  const bind = (template) => {
    for (const [at, value] of (template?.values ?? []).entries()) {
      const name = /([.@?]?[\w-]+)=["']?$/u.exec(template.strings[at])?.[1];
      if (['.items', '.provider', '?searchable'].includes(name)) found[name] = value;
      for (const one of Array.isArray(value) ? value : [value]) if (one?.strings) bind(one);
    }
  };
  bind(renderFilterWindowField(field, {filterWindow: true, getFilterControlValue: () => entry, patchTempFilterValue() {}, getFieldText: (key) => key,
    getFilterOperatorLabel: (key) => key, getVisibleFilterOptions: (one) => one.filter.options ?? [], getFilterOptionsProvider: (one) => one?.filter?.provider ?? null}));
  return {rows: found['.items'] ?? [], pages: found['.provider'] ?? null, searchable: found['?searchable'] === true};
}

// Opens the window as a press does; answer is what the person ends it with.
async function opened(head, answer = null) {
  let given = null;
  const own = renderers.filterWindow.open;
  renderers.filterWindow.open = async (options) => { given = options; return typeof answer === 'function' ? answer(drawnList(options.field, options.value)) : answer; };
  try {
    await head._openWindow('client', {});
  } finally {
    renderers.filterWindow.open = own;
  }
  return {field: given.field, ...drawnList(given.field, given.value)};
}

test('the window of a field with an address holds the options of the address', async () => {
  host();
  const {rows, pages} = await opened(headOf({client: {operator: 'in', values: ['42']}}).head);
  const first = pages ? (await pages('', {cursor: null, limit: 20})).items : [];
  assert.ok(rows.length + first.length > 0, 'the window opened empty');
  assert.ok([...rows, ...first].some((one) => one.value === '42' && one.label === 'Ромашка'), 'the chosen client has its row and its name');
});

test('the list is read a page at a time, and a refusal can be asked again', async () => {
  const made = host();
  const {rows, pages, searchable} = await opened(headOf({}).head);
  assert.deepEqual([rows, searchable, made.asked.length], [[], false, 0], 'nothing is asked before the window is there');
  const first = await pages('', {cursor: null});
  assert.deepEqual([first.items.length, first.nextCursor], [50, '50']);
  const second = await pages('', {cursor: first.nextCursor});
  assert.deepEqual([second.items.length, second.items[0].value, second.nextCursor], [50, '51', '100']);
  made.down = true;
  await assert.rejects(pages('', {cursor: second.nextCursor}), 'the list says the refusal and offers «Повторить»');
  made.down = false;
  const third = await pages('', {cursor: second.nextCursor});
  assert.deepEqual([third.items.length, third.nextCursor], [20, null]);
  assert.deepEqual(made.asked.map((one) => [one.cursor, one.limit, one.search]), [[null, '50', null], ['50', '50', null], ['100', '50', null], ['100', '50', null]]);
  // As the table asks: the values chosen go with every request, the word without its outer spaces.
  const chosen = await opened(headOf({client: {operator: 'in', values: ['42']}}).head);
  await chosen.pages('  ', {cursor: '50'});
  assert.deepEqual([made.asked.at(-1).selected, made.asked.at(-1).search], [['42'], null]);
  const stop = new AbortController();
  const left = pages('', {cursor: null, signal: stop.signal});
  stop.abort();
  await assert.rejects(left, {name: 'AbortError'});
});

test('an address of another origin is not asked', async () => {
  const made = host();
  const field = {...CLIENT, filter: {...CLIENT.filter, optionsSource: {type: 'endpoint', url: 'https://other.test/clients'}}};
  const page = headOf({client: {operator: 'in', values: ['42']}}, {field});
  assert.deepEqual(page.draw(), {text: 'Клиент 1', title: null});
  await settle();
  await assert.rejects((await opened(page.head)).pages('', {}), /cross_origin/u);
  assert.equal(made.asked.length, 0);
});

test('the search row is there only for a host that searches; a refusal is said', async () => {
  const made = host({searchable: true, refuseSearch: false});
  const list = {searchable: null, closest: () => ({getAttribute: () => 'client'}), toggleAttribute(_name, on) { this.searchable = on; }};
  globalThis.document.querySelectorAll = (selector) => (selector === '[data-sf-filter-window] sf-input-choice' ? [list] : []);
  try {
    const {head} = headOf({});
    let pages;
    await opened(head, async (drawn) => {
      assert.equal(drawn.searchable, false, 'the host has not said yet');
      pages = drawn.pages;
      await pages('', {cursor: null});
      assert.equal(list.searchable, true, 'the row comes with the first answer');
    });
    assert.equal((await opened(head)).searchable, true, 'and is there at once the next time');
    assert.deepEqual((await pages(' Ромаш ', {cursor: null})).items.map((one) => one.label), ['Ромашка']);
    assert.equal(made.asked.at(-1).search, 'Ромаш');
    const many = await pages('Клиент', {cursor: null});
    assert.deepEqual([many.items.length, (await pages('Клиент', {cursor: many.nextCursor})).items.length], [50, 50], 'the cursor goes on through what is found');

    // A refusal of the search is said, with «Повторить»; the list before is not given for it.
    host({searchable: true});
    await opened(headOf({}).head, async (drawn) => {
      await drawn.pages('', {});
      await assert.rejects(drawn.pages('Ромаш', {}));
      assert.equal((await drawn.pages('', {})).items.length, 50);
    });

    host({searchable: true});
    const never = headOf({}, {field: {...CLIENT, filter: {...CLIENT.filter, searchable: false}}}).head;
    list.searchable = null;
    await opened(never, async (drawn) => { await drawn.pages('', {}); });
    assert.deepEqual([list.searchable, (await opened(never)).searchable], [null, false], 'the host said «no search» for the field');
  } finally {
    globalThis.document.querySelectorAll = () => [];
  }
});

test('a kept condition: one request, then the name; the buttons are not drawn anew', async () => {
  const made = host();
  let answer;
  made.wait = new Promise((done) => { answer = done; });
  const page = headOf({client: {operator: 'in', values: ['42']}});
  assert.deepEqual(page.draw(), {text: 'Клиент 1', title: null}, 'no number while the name is on the way');
  assert.equal(page.head._suggestName(), 'Клиент');
  page.draw();
  page.head._fieldsKey = null; // another page of records, the buttons drawn again
  page.draw();
  assert.equal(made.asked.length, 1);
  assert.deepEqual(made.asked[0].selected, ['42']);
  const draws = page.box.draws;
  answer();
  await settle();
  assert.deepEqual([page.button(), page.box.draws], [{text: 'Клиент 1', title: titled('in', 'Ромашка')}, draws]);
  assert.equal(page.head._suggestName(), 'Клиент: Ромашка');
  assert.ok(page.said.length, 'the message on a condition left out is said again');
  page.draw();
  assert.deepEqual([page.box.draws, made.asked.length], [draws, 1]);
});

test('a refused request leaves the count, and the window asks again', async () => {
  const made = host();
  made.down = true;
  const page = headOf({client: {operator: 'in', values: ['42']}});
  page.draw();
  await settle();
  assert.deepEqual(page.draw(), {text: 'Клиент 1', title: null});
  assert.equal(made.asked.length, 1, 'not again by itself');
  made.down = false;
  const {rows, pages} = await opened(page.head);
  assert.deepEqual(rows, []);
  assert.equal((await pages('', {cursor: null})).items[0].label, 'Ромашка');
  assert.equal(page.button().title, titled('in', 'Ромашка'));
});

test('a value chosen in the window is named at once with no request', async () => {
  const made = host();
  const page = headOf({client: {operator: 'in', values: []}});
  page.draw();
  await opened(page.head, async ({pages}) => { await pages('', {}); return {action: 'apply', value: {operator: 'in', values: ['7', '42']}}; });
  assert.deepEqual(page.button(), {text: 'Клиент 2', title: titled('in', 'Клиент № 7', 'Ромашка')});
  await settle();
  assert.equal(made.asked.length, 1);
});

test('a value the host does not name is unavailable, and can be taken off', async () => {
  const made = host();
  made.gone.add('100');
  const page = headOf({client: {operator: 'in', values: ['42', '100']}});
  page.draw();
  await settle();
  assert.equal(page.button().title, titled('in', 'Ромашка', 'недоступно'));
  assert.equal(page.head._suggestName(), 'Клиент: Ромашка, недоступно');
  const {rows, pages} = await opened(page.head);
  assert.deepEqual(rows.map((one) => one.label), ['Ромашка']);
  assert.deepEqual((await pages('', {})).items.filter((one) => one.value === '100').map((one) => one.label), ['недоступно']);
  made.gone.clear();
  await pages('', {});
  assert.equal(page.button().title, titled('in', 'Ромашка', 'Клиент № 100'), 'the window asks for it again');
});

test('more than a hundred values are asked for in parts', async () => {
  const made = host();
  const page = headOf({client: {operator: 'in', values: CLIENTS.map((one) => one.value)}});
  page.draw();
  await settle(40);
  assert.deepEqual(made.asked.map((one) => one.selected.length), [100, 20]);
  assert.ok(page.button().title.endsWith('Клиент № 120'));
});

test('another language: asked once again, the names before stand until the answer', async () => {
  const made = host();
  const page = headOf({client: {operator: 'in', values: ['42']}});
  page.draw();
  await settle();
  let answer;
  made.wait = new Promise((done) => { answer = done; });
  made.label = (one) => `Client ${one.value}`;
  page.page.lang = 'de';
  page.draw();
  page.draw();
  assert.match(page.button().title, /Ромашка$/u);
  answer();
  await settle();
  assert.match(page.button().title, /Client 42$/u);
  assert.equal(made.asked.length, 2);
  made.down = true;
  page.page.lang = 'fr';
  page.draw();
  await settle();
  page.draw();
  assert.match(page.button().title, /Client 42$/u);
  assert.equal(made.asked.length, 3);
});

test('the host\'s own options, «Я» and conditions with no value ask for nothing', async (t) => {
  const made = host();
  const own = {...CLIENT, filter: {...CLIENT.filter, options: [{value: '42', label: 'Свой'}]}};
  assert.equal(headOf({client: {operator: 'in', values: ['42']}}, {field: own}).draw().title, titled('in', 'Свой'));
  const person = {...CLIENT, type: 'user', filter: {...CLIENT.filter, control: undefined}};
  const me = headOf({client: {operator: 'in', values: ['@me']}}, {field: person});
  // The word is the edition's: group builds 19 to 22 have none, over 1.30.1 as well (the changelog says it).
  const early = typeof renderers.filterWindow.searchType !== 'function';
  assert.equal(me.draw().title, titled('in', early ? '@me' : 'Я'));
  if (early) t.diagnostic('KNOWN on this edition: «@me» in the tooltip and in the name offered');
  (early ? assert.match : assert.doesNotMatch)(me.head._suggestName(), /@me/u);
  assert.equal(headOf({client: {operator: 'empty', value: true}}).draw().title, 'Клиент: не задано');
  await settle();
  assert.equal(made.asked.length, 0);
  // One value kept outside a list is named too.
  const one = headOf({client: {operator: 'eq', value: '42'}});
  assert.deepEqual(one.draw(), {text: 'Клиент 1', title: null});
  await settle();
  assert.match(one.button().title, /Ромашка$/u);
});

test('a head taken off asks for nothing more', async () => {
  const made = host();
  let answer;
  made.wait = new Promise((done) => { answer = done; });
  const page = headOf({client: {operator: 'in', values: ['42']}});
  page.draw();
  page.head.names.clear();
  assert.equal(made.asked[0].signal.aborted, true);
  answer();
  await settle();
  assert.equal(page.button().title, null);
});

test('the view gives the head the names, and the word is in both languages', () => {
  const read = (path) => readFileSync(new URL(`../src/smart/${path}`, import.meta.url), 'utf8');
  assert.match(read('view/index.js'), /new ListHead\(this, \{[\s\S]{0,200}?OptionNames,/u);
  assert.match(read('view/js/head.js'), /this\.names\?\.clear\(\);\n\s+this\.root\?\.remove/u);
  for (const [language, word] of [['ru', 'недоступно'], ['en', 'unavailable']]) assert.ok(read(`view/lang/${language}.json`).includes(`"head-unavailable": "${word}"`));
});

test('nothing chosen and no window open: no request at the load of a page', async () => {
  const made = host();
  const page = headOf({});
  page.view.query.filters_chosen = ['client'];
  assert.deepEqual(page.draw(), {text: 'Клиент', title: null});
  page.head._suggestName();
  await settle();
  assert.equal(made.asked.length, 0);
});

// The head's own window, drawn where a field is pressed before the field
// renderers are here. The body keeps what is written and what is drawn into it.
function ownWindow({head, view}) {
  const body = {className: '', attributes: {}, note: '', drawn: null, kids: [],
    setAttribute(name, value) { this.attributes[name] = value; },
    toggleAttribute(name, on) { if (on) this.attributes[name] = ''; else delete this.attributes[name]; },
    set innerHTML(text) { this.note = text; this.drawn = null; this.kids = []; },
    replaceChildren(...kids) { this.note = ''; this.drawn = null; this.kids = kids; for (const kid of kids) kid.parentNode = this; }};
  globalThis.document.createComment = () => ({parentNode: null});
  globalThis.SF.html = (strings, ...values) => ({strings, values});
  globalThis.SF.render = (template, into, options) => {
    assert.equal(options?.renderBefore?.parentNode, into, 'drawn into a body with nothing left in it');
    into.drawn = template;
  };
  view._nameControls = () => {};
  const found = {};
  const list = () => {
    for (const name of Object.keys(found)) delete found[name];
    const walk = (template) => { for (const [at, value] of (template?.values ?? []).entries()) {
      const name = /([.@?]?[\w-]+)=["']?$/u.exec(template.strings[at])?.[1];
      if (['.items', '.provider', '?searchable', '.value', '?panel'].includes(name)) found[name] = value;
      for (const one of Array.isArray(value) ? value : [value]) if (one?.strings) walk(one);
    } };
    walk(body.drawn);
    return found;
  };
  return {body, list, open: () => head._show('value:client', {}, body)};
}

test('a field pressed before the field renderers come: the loading line, then the options by themselves', async () => {
  const made = host({searchable: true, refuseSearch: false});
  const own = globalThis.SF.fieldRenderers;
  let come;
  globalThis.SF.fieldRenderers = undefined;
  globalThis.SF.whenFieldRenderers = () => new Promise((done) => { come = () => { globalThis.SF.fieldRenderers = own; done(own); }; });
  try {
    const page = headOf({client: {operator: 'in', values: ['42']}});
    made.down = true; // the names were asked for and refused: the window asks again
    const {body, list, open} = ownWindow(page);
    open();
    assert.match(body.note, /stateLoading/u, 'the window is not empty meanwhile');
    come();
    await settle();
    assert.equal(body.note, '');
    const provider = list()['.provider'];
    assert.equal(typeof provider, 'function');
    await assert.rejects(provider('', {cursor: null}), 'a refusal is the list\'s to say, with «Повторить»');
    made.down = false;
    const answer = await provider('', {cursor: null});
    assert.deepEqual([answer.items[0].label, answer.items.length], ['Ромашка', 50]);
    await settle();
    assert.equal(list()['.provider'], provider, 'the list is not asked anew when it is drawn again');
    assert.deepEqual([list()['.items'].map((one) => one.label), list()['?searchable']], [['Ромашка'], true], 'the name and the search row come with the answer');
  } finally {
    globalThis.SF.fieldRenderers = own;
  }
});

test('the field renderers that do not come are told of, and the next press asks again', async () => {
  host();
  const own = globalThis.SF.fieldRenderers;
  globalThis.SF.fieldRenderers = undefined;
  globalThis.SF.whenFieldRenderers = () => Promise.reject(new Error('404'));
  try {
    const {body, list, open} = ownWindow(headOf({}));
    open();
    await settle();
    assert.match(body.note, /stateLoadFailed/u);
    globalThis.SF.whenFieldRenderers = () => { globalThis.SF.fieldRenderers = own; return Promise.resolve(own); };
    open();
    await settle();
    assert.equal(typeof list()['.provider'], 'function');
  } finally {
    globalThis.SF.fieldRenderers = own;
  }
});

// What the person's «Apply» leaves of a kept condition, and how many queries go.
async function applied(kept, change = null, field = CLIENT) {
  host();
  const {head, view} = headOf({client: kept}, {field});
  let queries = 0;
  const query = head._query;
  head._query = (patch) => { queries += 1; query(patch); };
  let given = null;
  const own = renderers.filterWindow.open;
  renderers.filterWindow.open = async ({value}) => { given = value; return {action: 'apply', value: {...structuredClone(value), ...change}}; };
  try {
    await head._openWindow('client', {});
  } finally {
    renderers.filterWindow.open = own;
  }
  return {given, kept: view.query.filters.client, queries, saved: head._activeFilters().client};
}

test('«Apply» with nothing changed leaves the kept condition as it is and asks for nothing', async () => {
  for (const kept of [{operator: 'eq', value: '42'}, {operator: 'eq', value: 42}, {value: '42'}, {operator: 'neq', value: '42'}, {operator: 'ne', value: '42'},
    {operator: 'not_eq', value: '42'}, {operator: 'gt', value: '42'}, {operator: 'contains', value: 'Ром'}, {operator: 'empty', value: true},
    {operator: 'in', values: ['42']}, {operator: 'not_in', values: ['42', '7']}]) {
    const {kept: left, queries, saved} = await applied(kept);
    assert.deepEqual([left, queries, saved], [kept, 0, kept], JSON.stringify(kept));
  }
});

test('a kept condition of one value is a ticked row, and another value goes in its form', async () => {
  for (const [operator, listed] of [['eq', 'in'], ['neq', 'not_in'], ['ne', 'not_in']]) {
    const {given, kept, saved} = await applied({operator, value: '42'}, {values: ['7']});
    assert.deepEqual(given, {operator: listed, values: ['42']}, 'no value key beside the values');
    assert.deepEqual([kept, saved], [{operator, value: '7'}, {operator, value: '7'}]);
  }
  // Two values are a list where the field takes one; not equal is said as it is.
  assert.deepEqual((await applied({operator: 'eq', value: '42'}, {values: ['42', '7']})).kept, {operator: 'in', values: ['42', '7']});
  const only = {...CLIENT, filter: {...CLIENT.filter, operators: ['eq']}};
  assert.equal((await applied({operator: 'eq', value: '42'}, {values: ['42', '7']}, only)).kept.operator, 'eq');
  assert.equal((await applied({operator: 'eq', value: '42'}, {operator: 'not_in'})).kept.operator, 'not_in');
  const page = headOf({client: {operator: 'neq', value: '42'}});
  page.draw();
  await settle();
  assert.equal(page.button().title, titled('not_in', 'Ромашка'));
});

test('the head\'s own window: the kept value is ticked, the search row comes with the first answer, «Apply» as in the other', async () => {
  host({searchable: true, refuseSearch: false});
  const page = headOf({client: {operator: 'eq', value: '42'}});
  let queries = 0;
  page.head._query = (patch) => { queries += 1; page.view.query = {...page.view.query, ...patch}; };
  const {list, body, open} = ownWindow(page);
  const button = {closest: (selector) => (selector === '[data-act]' ? button : null), getAttribute: () => 'value-apply'};
  const press = () => page.head._onPanelClick({target: button}, body);
  open();
  await settle();
  assert.deepEqual([list()['.value'], list()['?searchable']], [['42'], false]);
  assert.equal(list()['?panel'], true, 'the rows scroll inside the list, the buttons under them');
  assert.ok('data-sf-drawer-fill' in body.attributes, 'and in the phone\'s sheet');
  await list()['.provider']('', {cursor: null});
  assert.deepEqual([list()['.value'], list()['?searchable']], [['42'], true]);
  press();
  assert.deepEqual([page.head.filters.client, queries], [{operator: 'eq', value: '42'}, 0]);
  open();
  await settle();
  page.head.temp = {...page.head.temp, values: ['7']};
  press();
  assert.deepEqual([page.head.filters.client, queries], [{operator: 'eq', value: '7'}, 1]);
});
