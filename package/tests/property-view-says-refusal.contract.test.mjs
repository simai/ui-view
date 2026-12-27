import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';
import {refusalWord} from '../src/smart/view-calendar/js/calendar.js';

// What the host did not do for the record card is said (sf-view-properties
// 1.47.3): a reference that did not open, a group that was not read, a save
// refused without a word. The host's words, else the card's own, as the list
// says its answers. By real presses: tests/browser/property-view-says-refusal.browser.mjs.
const Card = cardClass({SaveKeys, FieldAsking, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const FILE = {key: 'company', type: 'record', value: {id: '9', text: 'Orion'}};
const WORDS = 'The company is closed to you.';

async function cardOf(answer, run) {
  const said = [];
  const before = globalThis.SF;
  globalThis.SF = {notify: (one) => { said.push(one); return {close() {}}; }};
  try {
    const one = new Card();
    one._readShownGroups = () => [];
    one.setAttribute('record-id', 'r1');
    one.record = {revision: '1', actions: ['record.edit']};
    one.sections = [{key: 's', groups: [{key: 'g', fields: [FILE]}]}];
    one.selectedSection = 's';
    one.setAttribute('data-state', 'ready');
    one.hostPort = {version: '1.18.0', capabilities: ['group-load'], raise: async (intent) => answer(intent)};
    const got = await run(one);
    return {one, said, got};
  } finally { globalThis.SF = before; }
}
const open = (one) => one.openReference(FILE, FILE.value);
const read = (one) => one._readGroup('s', 'g', 'started');

for (const [what, run, general] of [['a reference', open, 'Запись недоступна'], ['a group', read, 'Не удалось загрузить']]) {
  for (const answer of ['refused', 'unavailable']) {
    test(`${what} ${answer}: the host's words, else the card's own, once`, async () => {
      const {one, said, got} = await cardOf(() => ({answer, reason: 'closed', message: ` ${WORDS} `}), run);
      assert.deepEqual(said.map(({status, title}) => [status, title]), [['error', WORDS]]);
      assert.equal(got.answer, answer, 'the caller has the answer as before');
      assert.equal(one.getAttribute('data-state'), 'ready', 'the record stays as it was');
      for (const message of [undefined, '', '  ', {text: 'x'}]) {
        const bare = await cardOf(() => ({answer, reason: 'E_CLOSED_17', message}), run);
        assert.deepEqual(bare.said.map(({title}) => title), [general], 'no machine code');
      }
    });
  }

  test(`${what}, applied: nothing is said`, async () => {
    const {said} = await cardOf(() => ({answer: 'applied'}), run);
    assert.deepEqual(said, []);
  });

  test(`${what}, left meanwhile: nothing is said`, async () => {
    const {said} = await cardOf(() => ({answer: 'refused', message: WORDS}), (one) => {
      const asked = run(one);
      one.isConnected = false;
      return asked;
    });
    assert.deepEqual(said, []);
  });
}

test('a reference whose call broke: said once, no technical text, the record is no error', async () => {
  const {one, said} = await cardOf(() => { throw new Error('Failed to fetch'); }, open);
  assert.deepEqual(said.map(({title}) => title), ['Запись недоступна']);
  assert.equal(one.getAttribute('data-state'), 'ready');
  assert.equal(one.message, '');
});

test('two groups refused in the same words share one notice', async () => {
  const {said} = await cardOf(() => ({answer: 'refused', reason: 'closed', message: WORDS}), (one) => Promise.all([read(one), one._readGroup('s', 'h', 'started')]));
  assert.equal(said.length, 2);
  assert.equal(new Set(said.map(({key}) => key)).size, 1);
  const {said: other} = await cardOf(() => ({answer: 'refused', reason: 'closed'}), async (one) => { await open(one); return read(one); });
  assert.equal(new Set(other.map(({key}) => key)).size, 2, 'other words are another notice');
});

test('a Framework without SF.notify: the line over the record', async () => {
  const {one} = await cardOf(() => ({answer: 'refused', message: WORDS}), (card) => { globalThis.SF = {}; return open(card); });
  assert.equal(one.message, WORDS);
});

test('a save refused without words and without fields is said beside Save', () => {
  const one = new Card();
  one._fieldsOnScreen = () => ({here: [FILE], elsewhere: []});
  one._saidElsewhere = () => null;
  one._takeRefusal({answer: 'refused', reason: 'E_CLOSED_17'});
  assert.equal(one.conflict, 'Не удалось сохранить');
  one._takeRefusal({answer: 'refused', message: WORDS});
  assert.equal(one.conflict, WORDS);
  one._takeRefusal({answer: 'refused', errors: {company: 'Not this one'}});
  assert.equal(one.conflict, null, 'the field says it');
});

const CODES = ['E_CLOSED_17', 'forbidden', 'record_locked'];
test('a delete refused: the host\'s words, else «Не удалось удалить», never the code (1.47.4)', () => {
  const said = (answer) => { const one = new Card(); one._deleteAnswered(answer); return [one.getAttribute('data-state'), one.message]; };
  for (const answer of ['refused', 'unavailable']) {
    assert.deepEqual(said({answer, reason: 'E_CLOSED_17', message: WORDS}), ['ready', WORDS]);
    for (const reason of [...CODES, undefined]) assert.deepEqual(said({answer, reason}), ['ready', 'Не удалось удалить'], `${answer} ${reason}`);
  }
  assert.deepEqual(said({answer: 'refused', reason: 'cancelled'}), ['ready', '']);
});

test('an upload refused: the host\'s words, else the file\'s own line, never the code (1.47.4)', async () => {
  const field = {key: 'doc'};
  const send = (answer) => cardOf(() => answer, async (one) => { one.errors.set('doc', 'Said before'); await one.startFieldUpload(field, [{name: 'a.pdf'}]); });
  const shown = ({one}) => [one.getFieldUploads(field).map((item) => [item.state, item.errorMessage]), one.errors.get('doc') ?? null];
  assert.deepEqual(shown(await send({answer: 'refused', reason: 'E_CLOSED_17', message: WORDS})), [[['error', WORDS]], WORDS]);
  for (const reason of CODES) {
    assert.deepEqual(shown(await send({answer: 'refused', reason})), [[['error', '']], null], reason);
    assert.deepEqual(shown(await send({answer: 'unavailable', reason})), [[['error', '']], 'Said before'], reason);
  }
});

test('an event the host does not move: the calendar\'s words for the code, never the code (sf-view 1.56.10)', async () => {
  const words = JSON.parse(readFileSync(new URL('../src/smart/view-calendar/lang/ru.json', import.meta.url), 'utf8')).runtime;
  const Calendar = fromSource('src/smart/view-calendar/index.js', 'SfViewCalendar', {refusalWord});
  const move = async (answer) => {
    let said = null;
    const calendar = {settleMove: (_id, result) => {
      said = Calendar.prototype.refusalText.call({word: (key) => words[key]}, result.message || result.reason || '', result.code ?? result.reason ?? '');
    }};
    const onCalendarEvent = fromSource('src/smart/view/js/calendar.js', 'onCalendarEvent', {calendarOptionsOf: () => ({date_field: 'day'}), copy: structuredClone});
    await onCalendarEvent({querySelector: () => calendar, _raise: async () => answer}, {type: 'sf-view-calendar-move', target: {closest: () => calendar}, detail: {id: '1', patch: {day: '2026-12-30'}}});
    return said;
  };
  assert.equal(await move({answer: 'refused', reason: 'forbidden', message: WORDS}), WORDS);
  assert.equal(await move({answer: 'refused', reason: 'denied'}), 'Нет права менять');
  assert.equal(await move({answer: 'refused', reason: 'storage_calendar_update_past'}), 'Дата уже прошла');
  for (const reason of CODES) assert.equal(await move({answer: 'refused', reason}), 'Сюда нельзя', reason);
});

test('the versions: sf-view-properties 1.47.3 and 1.47.4 (patch), journalled', () => {
  const read_ = (name) => JSON.parse(readFileSync(new URL(`../src/smart/view-properties/${name}`, import.meta.url), 'utf8'));
  const component = read_('component.json');
  for (const [from, to] of [['1.47.2', '1.47.3'], ['1.47.3', '1.47.4']]) {
    assert.equal(component['x-history'].find((one) => one.version === to)?.kind, 'patch');
    for (const {migrations} of [component['x-registry'].compatibility, read_('smart.manifest.json').compatibility]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === to));
    }
  }
});
