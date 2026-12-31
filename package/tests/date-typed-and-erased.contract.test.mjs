import assert from 'node:assert/strict';
import test from 'node:test';
import {composeDateTime, composeTime, splitTime} from '../src/smart/field-renderers/datetime.js';
import * as datetime from '../src/smart/field-renderers/datetime.js';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import * as answer from '../src/smart/view-flow/js/answer.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource, tableClass} from './fixtures/class-harness.mjs';

// A day, a date with a time and a time of day typed where the record had none and erased: no
// change, and nothing of the field goes to the host. One the record has is still cleared, and
// put back after that it is the record's own, to the second and the zone. The same cases as in
// ui-pro f7360e5 (property-view-moment-taken-back), with sf-form, a flow and a table's cell.
// (The Framework has no editor for a period.)
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, document: page, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };

// What the Framework's editors write for a text shown (renderDateEdit, renderDateTimeEdit,
// renderTimeEdit): compared with the value they are drawn with, which is the entry before it.
const readMoment = datetime.readDateTime ?? datetime.splitDateTime;
const WRITES = {
  date: (drawn, text) => { const clock = /^\d{4}-\d\d-\d\d([T ].+)$/u.exec(drawn ?? '')?.[1]; return text && clock ? `${text}T${clock.slice(1)}` : text; },
  datetime(drawn, text) {
    const stored = readMoment(drawn);
    const [date = '', time = ''] = text.split('T');
    const {value} = composeDateTime(stored, {date, time});
    return (value === null ? stored.known && !stored.date : value === stored.raw) ? undefined : value;
  },
  time(drawn, text) {
    const stored = splitTime(drawn);
    const {value} = composeTime(stored, text);
    return (value === null ? stored.known && !stored.time : value === stored.raw) ? undefined : value;
  },
};
const KINDS = {
  date: {shown: '2026-10-14', other: '2026-11-05', held: ['2026-10-14', '2026-10-14T10:00:37Z', '2026-10-14 10:00'], cleared: ''},
  datetime: {shown: '2026-10-14T10:00', other: '2026-11-05T11:15', held: ['2026-10-14T10:00', '2026-10-14T10:00:37Z', '2026-10-14T10:00:00+03:00', '2026-10-14 10:00:37.5'], cleared: null},
  time: {shown: '10:00', other: '11:15', held: ['10:00', '10:00:37'], cleared: null},
};
const NONE = {'null': {value: null}, 'an empty text': {value: ''}, 'nothing said': {}, 'an empty value with words': {value: {value: null, text: ''}}};
const bare = (value) => value?.value ?? (value && typeof value === 'object' ? null : value);

function card(mode, type, own) {
  const one = new Card();
  const field = {key: 'due', type, ...own};
  one.contains = () => true;
  one.dispatchEvent = () => true;
  one.whenRendered = () => {};
  one.setAttribute('mode', mode === 'group' || mode === 'form' ? 'auto' : mode);
  if (mode !== 'create') one.setAttribute('record-id', 'r1');
  const sections = [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: 'A'}, field]}]}];
  Object.assign(one, {record: {record_id: mode === 'create' ? null : 'r1', revision: 'v1', actions: ['record.edit'], view: {editable: []}, sections}, sections, view: {editable: []}, sent: [], waits: []});
  one.hostPort = {version: '1.25.0', capabilities: [], raise(_intent, payload) { one.sent.push(structuredClone(payload.values)); return new Promise((next) => { one.waits.push(next); }); }};
  if (mode === 'group' || mode === 'form') one.editGroup('s', 'g');
  one._fieldRoot = () => null;
  const typed = (at, value) => one.changeField({...at, entrySeat: one.entrySeat}, value);
  one.type = (...texts) => { for (const text of texts) typed(field, WRITES[type](one.changed.has('due') ? one.changed.get('due') : bare(field.value), text)); };
  one.save = async () => {
    typed(sections[0].groups[0].fields[0], 'B');
    if (mode === 'form') {
      // The form says every value it holds: what was typed into it, else what it was given.
      one.formEdit = {group: 'g', fields: [{key: 'name'}, {key: 'due'}], value: {name: 'A', due: field.value}};
      one.submitForm({detail: {value: {name: 'B', due: one.last}}});
    } else (one.editing ? one.saveGroup() : one.saveAll());
    await settle();
    return one.sent.at(-1);
  };
  return one;
}

for (const [type, {shown, other, held, cleared}] of Object.entries(KINDS)) for (const mode of ['edit', 'group', 'create']) {
  test(`${type}, ${mode}: typed where there was none and erased is no change`, async () => {
    for (const [words, own] of Object.entries(NONE)) {
      const one = card(mode, type, own);
      one.type(shown);
      assert.equal(one.changed.size, 1, words);
      one.type('');
      assert.equal(one.changed.size, 0, words);
      one.type(shown, other, '');
      assert.deepEqual(await one.save(), {name: 'B'}, words);
      const kept = card(mode, type, own);
      kept.type(shown, '', other);
      assert.deepEqual(Object.keys(await kept.save()).sort(), ['due', 'name'], `${words}: one that stays goes`);
    }
  });

  test(`${type}, ${mode}: the one the record has is cleared, and put back is no change`, async () => {
    for (const value of held) for (const own of [{value}, {value: {value, text: 'words'}}]) {
      const gone = card(mode, type, own);
      gone.type('');
      assert.deepEqual(await gone.save(), {name: 'B', due: cleared}, `${value}: cleared`);
      const back = card(mode, type, own);
      back.type('', shown);
      assert.equal(back.changed.size, 0, `${value}: put back`);
      back.type(other, shown);
      assert.equal(back.changed.size, 0, `${value}: another and back`);
      back.type(other, '', shown);
      assert.deepEqual(await back.save(), {name: 'B'}, `${value}: another, none and back`);
      const next = card(mode, type, own);
      next.type('', other);
      assert.equal(String((await next.save()).due).slice(0, other.length), other, `${value}: another one goes`);
    }
  });
}

test('a group sf-form draws: the same on its Save', async () => {
  for (const [type, {shown, held, cleared}] of Object.entries(KINDS)) {
    for (const own of Object.values(NONE)) for (const last of ['', null]) {
      const one = Object.assign(card('form', type, own), {last});
      assert.deepEqual(await one.save(), {name: 'B'});
    }
    for (const value of held) {
      assert.deepEqual(await Object.assign(card('form', type, {value}), {last: cleared}).save(), {name: 'B', due: cleared});
      assert.deepEqual(await Object.assign(card('form', type, {value}), {last: shown}).save(), {name: 'B'});
    }
  }
});

test('erased while the save that carries it is on its way: the next save clears it', async () => {
  for (const [type, {shown}] of Object.entries(KINDS)) for (const [words, own] of Object.entries(NONE).slice(0, 3)) {
    const one = card('edit', type, own);
    one.type(shown);
    const first = await one.save();
    assert.ok(Object.hasOwn(first, 'due'), words);
    one.type('');
    one.waits.shift()({answer: 'applied', record: {...one.record, revision: 'v2', sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: 'B'}, {key: 'due', type, value: first.due}]}]}]}});
    await settle();
    assert.ok(one.changed.has('due'), `${type}, ${words}: it is an entry`);
    assert.ok([null, ''].includes(one.changed.get('due')), `${type}, ${words}: an empty one`);
  }
});

test('sent with a create and erased before the record is read, it is an entry', () => {
  const one = card('edit', 'date', {value: null});
  one._made = {id: 'r1', values: new Map([['due', '2026-10-14']])};
  one.type('');
  assert.equal(one.changed.get('due'), '');
});

test('other zones, other seconds given by a page, other types: as before', () => {
  const one = card('edit', 'datetime', {value: '2026-10-14T10:00:00Z'});
  const {field} = one.fieldAt('due');
  one.changeField({...field, entrySeat: one.entrySeat}, '2026-10-14T10:00:00+03:00');
  assert.equal(one.changed.get('due'), '2026-10-14T10:00:00+03:00', 'the same digits of another zone are another moment');
  one.changeField(field, '2026-10-14T10:00:37Z');
  assert.equal(one.changed.get('due'), '2026-10-14T10:00:37Z', 'what a page gives is compared as it is');
  one.changeField({key: 'name', type: 'string', value: null, entrySeat: one.entrySeat}, '');
  assert.equal(one.changed.get('name'), '', 'a text emptied is told as it was');
});

test('a block in a flow: the same', () => {
  const Flow = fromSource('src/smart/view-flow/index.js', 'SfViewFlow', {...answer, elementFromManifest: () => class {}, FieldAsking,
    confirmSurface: () => class { static define() {} getAttribute() { return null; } requestComponentUpdate() {} }});
  for (const [propertyType, {shown, held, cleared}] of Object.entries(KINDS)) {
    const one = new Flow();
    const type = (value, text) => one.changeField({key: 'due', propertyType, value, entrySeat: one.entriesKey}, text);
    type(null, shown);
    assert.equal(one._changed.size, 1);
    type(null, cleared);
    assert.equal(one._changed.size, 0, propertyType);
    for (const value of held) {
      type(value, cleared);
      assert.equal(one._changed.get('due'), cleared);
      type(value, shown);
      assert.equal(one._changed.size, 0, value);
    }
  }
});

// The scenes of the desk's flight.mjs (ui-pro f7360e5, returned: B1, B2): what is no change is
// told against what the host will hold after a save already sent.
const fresh = (one, name, due, type, revision = 'v2') => ({...one.record, revision, sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: name}, {key: 'due', type, value: due}]}]}]});

test('B1: put back while the save is on its way: the next one carries the bare value', async () => {
  for (const mode of ['edit', 'group']) for (const [type, {shown, other}] of Object.entries(KINDS)) {
    for (const [own, back] of [[{value: null, text: ''}, ''], [{value: shown, text: 'words'}, shown], [shown, shown], [null, '']]) {
      for (const late of [false, true]) {
        const one = card(mode, type, {value: own});
        one.type(other);
        await one.save();
        one.type(back);
        const answer = {answer: 'applied', record: fresh(one, 'B', {value: other, text: 'words'}, type)};
        if (late) { await one.save(); assert.equal(one.sent.length, 1, 'a press meanwhile sends nothing'); }
        one.waits.shift()(answer);
        await settle();
        (one.editing ? one.saveGroup() : one.saveAll());
        await settle();
        const {due, ...rest} = one.sent[1];
        assert.deepEqual([typeof due === 'string' && due ? due.slice(0, back.length) : due || null, rest], [back || null, {}], `${mode}, ${type}, ${JSON.stringify(own)}`);
      }
    }
  }
});

test('refused, what was put back meanwhile is no entry', async () => {
  for (const answer of [{answer: 'refused', errors: {name: 'no'}}, {answer: 'conflict', revision: 'v2'}]) for (const [type, {shown, other}] of Object.entries(KINDS)) for (const [own, back] of [[null, ''], [{value: shown, text: 'words'}, shown]]) {
    const one = card('edit', type, {value: own});
    one.type(other);
    await one.save();
    one.type(back);
    one.waits.shift()(answer);
    await settle();
    assert.deepEqual([...one.changed], [['name', 'B']], `${answer.answer}, ${type}`);
  }
});

for (const [words, letGo] of Object.entries({
  'the host broke off': async (one) => { one.waits.shift()({answer: 'unavailable'}); await settle(); },
  'let go of by another port': async (one) => { one.isConnected = false; one.setHostPort({...one.hostPort}); one.isConnected = true; },
})) test(`B2: put back after a save not answered (${words}), it goes with the next one`, async () => {
  for (const [type, {shown}] of Object.entries(KINDS)) for (const [second, held] of [[{answer: 'applied'}, []], [{answer: 'refused', errors: {name: 'no'}}, ['due', 'name']], [{answer: 'conflict', revision: 'v2'}, ['due', 'name']]]) {
    const one = card('edit', type, {value: null});
    one.type(shown);
    one.changeField({...one.fieldAt('name').field, entrySeat: one.entrySeat}, 'C');
    one.saveAll();
    await settle();
    await letGo(one);
    one.type('');
    // A text put back as well, by the page and by the person.
    one.changeField({...one.fieldAt('name').field, entrySeat: one.entrySeat}, 'A');
    one.saveAll();
    await settle();
    assert.deepEqual([one.sent[1].name, one.sent[1].due || null, Object.hasOwn(one.sent[1], 'due')], ['A', null, true], type);
    one.waits.at(-1)(second.answer === 'applied' ? {...second, record: fresh(one, 'A', null, type, 'v3')} : second);
    await settle();
    // The first answer, late, changes nothing.
    if (one.waits.length > 1) { one.waits[0]({answer: 'applied', record: fresh(one, 'C', shown, type)}); await settle(); }
    assert.deepEqual([...one.changed.keys()].sort(), held, `${type}, ${second.answer}`);
    if (held.length) continue;
    // Settled: again compared with the record.
    one.type(shown, '');
    assert.equal(one.changed.size, 0);
  }
});

test('the cell of a table: the same, and a value put back is not sent as none', () => {
  const box = {setAttribute() {}, querySelector: () => null, append() {}, remove() {}};
  let host = null;
  let press = null;
  const Table = tableClass({document: {createElement: () => box, body: box}, fieldRefusal: () => null, BundledPosition: {anchor: () => null},
    render: (one) => { press = one.values?.find((value) => typeof value === 'function'); },
    renderEditField: (_field, _draft, given) => { host = given; return null; }});
  for (const [propertyType, {shown, other, held, cleared}] of Object.entries(KINDS)) {
    const ask = (value, ...texts) => {
      const table = new Table();
      const set = [];
      table.setCellValue = (_row, _column, next) => set.push(next);
      table.returnToRow = () => {};
      table.openCellPopover({id: 1}, {key: 'due', propertyType}, {closest: () => null}, value, 'Due');
      for (const text of texts) host.setFieldValue({}, text);
      press({preventDefault() {}});
      return set;
    };
    for (const none of [null, '', undefined]) assert.deepEqual(ask(none, shown, cleared), []);
    for (const value of held) {
      assert.deepEqual(ask(value, cleared), [cleared]);
      assert.deepEqual(ask(value, cleared, shown), []);
      assert.deepEqual(ask(value, other, undefined), [], 'the editor says undefined for the value it was drawn with');
      assert.deepEqual(ask(value, other), [other]);
    }
  }
});
