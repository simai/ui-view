import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {realRenderers} from './fixtures/real-renderers.mjs';

// Larena on View 1.29.1, 2026-12-30: the name offered for a filter said «period
// this-week», and nothing for «Не задано»; after a reload the tooltip of a
// field's button stayed English («this week», «no or not set»), since the page's
// language comes in a file of its own after the first draw. The words are the
// Framework's own module and its own Russian file, which arrives as a page gets it.
const notes = [];
globalThis.SF = {notify: ({title}) => { const note = {title, open: true}; notes.push(note); return {close() { note.open = false; }}; }};
globalThis.history = {state: null, replaceState(state) { this.state = JSON.parse(JSON.stringify(state)); }};
globalThis.document = {documentElement: {lang: 'ru', getAttribute: () => 'ru'}, querySelectorAll: () => []};
const renderers = await realRenderers();
const {DataView, ListHead, connect, tick} = await import('./fixtures/view-harness.mjs');
const ru = JSON.parse(readFileSync(new URL('../src/smart/field-renderers/lang/ru.json', import.meta.url), 'utf8')).runtime;
const language = globalThis.SF.language;
const comes = () => language.registerPack({schema: 'simai.language-pack', schema_version: 1, lang: 'ru', words: {'sf-field-renderers': ru}});

// GB19 (core.runtime 1.69), the lowest edition the set promises, takes a former «week» for no condition. Known there and
// nowhere else, and only as this very answer; view 1.31.0's changelog names it.
const GB19 = /CORE_RUNTIME = '1\.69\./u.test(readFileSync(new URL('../src/core/js/sets.js', import.meta.url), 'utf8'));
function says(t, now, right, onGB19) {
  if (!GB19) return assert.deepEqual(now, right);
  assert.deepEqual(now, onGB19, 'on GB19, another answer than the known one');
  return t.diagnostic(`KNOWN on GB19: ${JSON.stringify(now)}`);
}
// Whether the edition's summary says every condition: the name offered says the field alone for one it does not know.
const KNOWS = typeof renderers.filterWindow.searchType === 'function';

const FIELDS = [{key: 'due', label: 'Срок', type: 'date'}, {key: 'paid', label: 'Оплачен', type: 'boolean'},
  {key: 'kind', label: 'Вид', type: 'choice', filter: {options: [{value: 'a', label: 'Акт'}, {value: 'b', label: 'Договор'}]}},
  {key: 'note', label: 'Заметка', type: 'text'}, {key: 'mail', label: 'Почта', type: 'email'},
  {key: 'pin', label: 'Код', type: 'password', filter: {presence: true}}, {key: 'old', label: 'Код', type: 'string', variant: 'password', filter: {presence: true}}, {key: 'scan', label: 'Скан', type: 'file'}];
const week = {operator: 'period', value: 'this-week'};
const noOrNone = {operator: 'in', values: [false, null]};

// A head over a box that keeps what was written into it.
function headOf(filters) {
  const box = {hidden: false, innerHTML: '', toggleAttribute() {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}};
  const view = {query: {filters, filters_chosen: Object.keys(filters)}, savedViews: [], savedFilters: [], instanceId: 'v', getAttribute: () => null, renders: () => true};
  const head = new ListHead(view, {text: (key) => key, raise() {}});
  Object.assign(head, {description: {fields: FIELDS}, mode: 'desktop'});
  Object.defineProperty(head, 'root', {value: {isConnected: true, querySelector: (selector) => (selector === '[data-fields]' ? box : null), querySelectorAll: () => []}});
  return {head, view, box, titles: () => [...box.innerHTML.matchAll(/data-field="(\w+)"[^>]*? title="([^"]*)"/gu)].map(([, key, title]) => [key, title])};
}
const drawn = (made) => { made.head._renderFields(); return made.titles(); };

test('the tooltip is said again when the language comes; its place in the page is asked', () => {
  language.forget();
  const made = headOf({due: week, paid: noOrNone});
  // An early edition has no words for «no or not set»: no tooltip there.
  const shown = (...titles) => (KNOWS ? titles : titles.slice(0, 1));
  const english = shown(['due', 'Срок: this week'], ['paid', 'Оплачен: no or not set']);
  assert.deepEqual(drawn(made), english);
  comes();
  assert.deepEqual(drawn(made), shown(['due', 'Срок: на этой неделе'], ['paid', 'Оплачен: нет или не задано']));
  const was = made.box.innerHTML;
  made.box.innerHTML = 'kept';
  drawn(made);
  assert.equal(made.box.innerHTML, 'kept', 'the same words are not drawn twice');
  // A list in an English part of a Russian page.
  made.view.closest = () => ({getAttribute: () => 'en'});
  assert.deepEqual(drawn(made), english);
  assert.notEqual(made.box.innerHTML, was);
});

test('a former «this week» is a condition', (t) => {
  language.forget(); comes();
  says(t, headOf({due: {operator: 'week', value: null}}).head._suggestName(), 'Срок: на этой неделе', '');
});

test('the name offered for a filter never says another condition', () => {
  language.forget(); comes();
  const name = (key, entry) => headOf({[key]: entry}).head._suggestName();
  assert.notEqual(name('note', {operator: 'not_contains', value: 'x'}), name('note', {operator: 'contains', value: 'x'}));
  assert.deepEqual([{operator: 'in', values: [null]}, noOrNone].map((entry) => name('paid', entry)), KNOWS ? ['Оплачен: не задано', 'Оплачен: нет или не задано'] : ['Оплачен', 'Оплачен']);
});

// GB19-GB22 as they answer, on any edition: «содержит» for a condition they have no word for, the first value of yes or no.
function early(run) {
  const held = globalThis.SF.fieldRenderers;
  const summary = (field, {operator, value, values}) => ({active: true, count: 0, words: field.type === 'boolean' ? (values ? (values[0] === true ? 'Да' : 'Нет') : 'не задано')
    : `${operator === 'startsWith' ? 'начинается с' : 'содержит'} ${value}`});
  const conditions = (field) => (field.type === 'text' ? ['contains', 'startsWith', 'empty', 'not_empty'] : []);
  globalThis.SF.fieldRenderers = {...held, NUMBER_FILTER_OPERATORS: [], filterWindow: {open() {}, summary, conditions}};
  try { run(); } finally { globalThis.SF.fieldRenderers = held; }
}

test('a summary that does not know a condition is not asked for its words', () => {
  language.forget(); comes();
  early(() => {
    const name = (key, entry) => headOf({[key]: entry}).head._suggestName();
    for (const [key, entry, said] of [['note', {operator: 'not_contains', value: 'x'}, 'Заметка'], ['note', {operator: 'starts_with', value: 'x'}, 'Заметка'],
      ['note', {operator: 'startsWith', value: 'x'}, 'Заметка: начинается с x'], ['note', {operator: 'contains', value: 'x'}, 'Заметка: содержит x'],
      ['paid', {operator: 'in', values: [null]}, 'Оплачен'], ['paid', noOrNone, 'Оплачен'], ['paid', {operator: 'in', values: [false]}, 'Оплачен: Нет'],
      ['paid', {operator: 'empty'}, 'Оплачен: не задано']]) assert.equal(name(key, entry), said, JSON.stringify(entry));
  });
});

const EXCLUDING = [['paid', {operator: 'neq', value: true}], ['paid', {operator: 'not_in', values: [true]}], ['paid', {operator: 'not_in', values: [false, null]}],
  ['mail', {operator: 'not_contains', value: 'x'}]];

test('a condition the field does not have is not named by the one it has', () => {
  language.forget(); comes();
  const name = (key, entry) => headOf({[key]: entry}).head._suggestName();
  for (const [key, entry] of EXCLUDING) assert.equal(name(key, entry), key === 'paid' ? 'Оплачен' : 'Почта', JSON.stringify(entry));
  // The table has a word for the operator, not for «не равно Да».
  const {head, view} = headOf({paid: {operator: 'neq', value: true}});
  view.table = {getFilterOperatorLabel: () => 'Не равно'};
  assert.equal(head._suggestName(), 'Оплачен');
  // Empty and not empty are said as before.
  assert.deepEqual(['empty', 'not_empty'].map((operator) => name('paid', {operator, value: true})), KNOWS ? ['Оплачен: не задано', 'Оплачен: да или нет'] : ['Оплачен: не задано', 'Оплачен: задано']);
  assert.match(name('mail', {operator: 'contains', value: 'x'}), /^Почта: содержит x$/iu);
});

test('nor in the tooltip, and its button stays marked', () => {
  language.forget(); comes();
  const look = (key, entry) => { const made = headOf({[key]: entry}); return [drawn(made), made.head._active(key, entry)]; };
  for (const [key, entry] of EXCLUDING) assert.deepEqual(look(key, entry), [[], true], JSON.stringify(entry));
  early(() => {
    assert.deepEqual(look('note', {operator: 'not_contains', value: 'x'}), [[], true]);
    assert.deepEqual(look('paid', noOrNone), [[], true]);
    assert.deepEqual(look('due', week), [[['due', 'Срок: на этой неделе']], true], 'a date has words of its own');
    assert.deepEqual(look('note', {operator: 'contains', value: 'x'}), [[['note', 'Заметка: содержит x']], true]);
  });
});

test('a condition never says a password', () => {
  language.forget(); comes();
  const asked = [{operator: 'eq', value: 'hunter2'}, {operator: 'contains', value: 'hunter2'}, {operator: 'in', values: ['hunter2', 'hunter3']}];
  const run = () => {
    for (const key of ['pin', 'old']) {
      for (const entry of asked) {
        const made = headOf({[key]: entry});
        assert.deepEqual([made.head._suggestName(), drawn(made)], ['Код', []], `${key} ${JSON.stringify(entry)}`);
      }
      for (const entry of [...asked, {value: 'hunter2'}, {values: ['hunter2']}, {operator: 'not-empty', value: 'hunter2'}]) {
        const made = headOf({[key]: entry});
        drawn(made);
        // _conditionWords: the notice of conditions the host left out, the head's own window of a field.
        const said = [made.box.innerHTML, made.head._suggestName(), made.head._conditionWords(made.head.field(key), entry)].join();
        assert.ok(!said.includes('hunter'), `${key} ${JSON.stringify(entry)}: ${said}`);
      }
    }
  };
  run();
  early(run);
  // Set and not set are said as before, whatever stands beside them.
  for (const operator of ['empty', 'not_empty']) assert.match(headOf({pin: {operator, value: 'hunter2'}}).head._suggestName(), /^Код: (?!.*hunter)./u);
});

test('a file asked by «in» is said by its kind in the tooltip', {skip: !KNOWS && 'an early edition has no kinds of a file'}, () => {
  language.forget(); comes();
  const [asked, kind] = ['in', 'kind_in'].map((operator) => drawn(headOf({scan: {operator, values: ['image']}})));
  assert.equal(kind.length, 1);
  assert.deepEqual(asked, kind);
});

test('the name offered for a filter says every condition', () => {
  language.forget(); comes();
  // GB19 begins «Да» and «Нет» with a capital.
  const [yes, no] = [ru.yes, ru.no].map((word) => (GB19 ? word : word.toLocaleLowerCase()));
  for (const [key, entry, name] of [['due', week, 'Срок: на этой неделе'],
    ['due', {operator: 'empty'}, 'Срок: пусто'], ['paid', {operator: 'in', values: [true]}, `Оплачен: ${yes}`],
    ['paid', {operator: 'eq', value: true}, `Оплачен: ${yes}`], ['paid', {operator: 'eq', value: false}, `Оплачен: ${no}`],
    ['kind', {operator: 'in', values: ['a', 'b']}, 'Вид: Акт, Договор']]) {
    assert.equal(headOf({[key]: entry}).head._suggestName(), name, JSON.stringify(entry));
  }
  for (const entry of [{operator: 'empty'}, {operator: 'not_contains', value: 'x'}, {operator: 'not_in', values: ['a']}]) {
    const key = entry.values ? 'kind' : 'note';
    const {head} = headOf({[key]: entry});
    const {label} = head.field(key);
    assert.equal(head._suggestName(), KNOWS || entry.operator !== 'not_contains' ? `${label}: ${renderers.filterWindow.summary(head.field(key), entry).words}` : label);
    assert.doesNotMatch(head._suggestName(), /not_|empty|: $/u);
  }
});

test('before the renderers a condition is not said by its name in the query, nor as a gap', () => {
  const held = globalThis.SF.fieldRenderers;
  globalThis.SF.fieldRenderers = undefined;
  try {
    const {head} = headOf({due: week, paid: {operator: 'in', values: [null]}, kind: {operator: 'in', values: ['a']}});
    assert.equal(head._suggestName(), 'Срок, Оплачен, Вид: Акт');
  } finally { globalThis.SF.fieldRenderers = held; }
});

test('the name in an open window follows the language until the person writes their own', () => {
  language.forget();
  const {head} = headOf({due: week});
  const input = {value: head._suggestName(), setAttribute() {}, getAttribute: () => null};
  Object.assign(head, {open: {kind: 'save', body: {querySelector: () => input}}, render() {}});
  assert.equal(input.value, 'Срок: this week');
  comes();
  head.wordsChanged();
  assert.equal(input.value, 'Срок: на этой неделе');
  input.value = 'Моё';
  head.wordsChanged();
  assert.equal(input.value, 'Моё');
});

test('a condition not applied, said before the renderers and the language came, is said again', async () => {
  language.forget();
  notes.length = 0;
  const held = globalThis.SF.fieldRenderers;
  globalThis.SF.fieldRenderers = undefined;
  let load;
  globalThis.SF.whenFieldRenderers = () => new Promise((done) => { load = done; });
  const view = new DataView();
  view.setAttribute('collection', 'orders');
  view.setAttribute('head', 'list');
  const {head} = headOf({});
  Object.assign(head, {view, attach() {}, detach() {}, describe() {}, render() { head._renderFields(); }});
  Object.defineProperty(view, '_head', {get: () => head, set() {}});
  view.query.filters = {due: week};
  view.query.filters_chosen = ['due'];
  view.hostPort = {version: '1.19.0', capabilities: ['saved-filters'], raise: async (_intent, payload) => ({answer: 'applied', sequence: payload.sequence,
    data: {columns: FIELDS, records: [{id: '1'}], total: 1, echo: {filters: payload.query.filters, filters_chosen: ['due'], filters_rejected: ['due'], saved_filter: null, page: 1, per_page: 20}}})};
  connect(view);
  for (let turn = 0; turn < 3; turn += 1) await tick();
  const status = view.shadowRoot.status;
  const said = () => [status.textContent, notes.filter((note) => note.open && note.title).map((note) => note.title)];
  const sentence = status.textContent;
  assert.doesNotMatch(sentence, /period|this-week/u);
  try {
    globalThis.SF.fieldRenderers = held;
    load(held);
    await tick();
    assert.match(status.textContent, /«Срок: this week»/u, 'the renderers are here, the language is not');
    comes();
    assert.match(status.textContent, /«Срок: на этой неделе»/u);
    assert.deepEqual(said()[1], [status.textContent], 'one notice, with the same words');
    // Off the page it listens no more.
    view.isConnected = false;
    view.disconnectedCallback();
    assert.equal(view._languageOff, null);
  } finally { globalThis.SF.fieldRenderers = held; delete globalThis.SF.whenFieldRenderers; }
});
