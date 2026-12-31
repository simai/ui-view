import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass} from './fixtures/class-harness.mjs';

// After a save the host broke off: what nobody typed is not sent, and a record read asked
// for after it says what the host holds (ui-control evidence 2026-12-31-view-after-lighter, B1).
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, document: page, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };
const FIELDS = {name: 'string', due: 'date', count: 'number'};
const FIRST = {name: 'A', due: null, count: '30'};
const rec = (values, revision, keys = Object.keys(FIELDS)) => ({record_id: 'r1', revision, actions: ['record.edit'], view: {editable: []},
  sections: [{key: 's', groups: [{key: 'g', fields: keys.map((key) => ({key, type: FIELDS[key], value: {...FIRST, ...values}[key]}))}]}]});
const applied = (values, revision, keys) => ({answer: 'applied', revision, record: rec(values, revision, keys)});

function card(mode, capabilities = []) {
  const one = new Card();
  one.contains = () => true;
  one.dispatchEvent = () => true;
  one.whenRendered = () => {};
  one._fieldRoot = () => null;
  one.formDraws = () => mode === 'form';
  one.setAttribute('mode', mode === 'edit' ? 'edit' : 'auto');
  one.setAttribute('record-id', 'r1');
  Object.assign(one, {record: rec({}, 'v1'), sections: rec({}, 'v1').sections, view: {editable: []}, sent: [], waits: []});
  one.hostPort = {version: '1.25.0', capabilities, raise(intent, payload) {
    one.sent.push([intent, payload.values && structuredClone(payload.values)]);
    return new Promise((next) => { one.waits.push(next); });
  }};
  one.open = () => { if (mode !== 'edit') one.editGroup('s', 'g'); one.typed = {}; };
  one.type = (key, value) => { one.typed[key] = value; one.changeField({...one.fieldAt(key).field, entrySeat: one.entrySeat}, value); };
  one.save = async () => {
    const before = one.sent.length;
    // sf-form says every value it holds: what is typed in it, else what it was given, a
    // number as a number and an empty field as an empty text.
    if (mode === 'form') one.submitForm({detail: {value: {name: '', due: '', ...one.formEdit.value, count: Number(one.formEdit.value.count), ...one.typed}}});
    else (one.editing ? one.saveGroup() : one.saveAll());
    await settle();
    return one.sent.slice(before)[0]?.[1];
  };
  one.answer = async (given, at = 0) => { one.waits.splice(at, 1)[0](given); await settle(); };
  one.read = async (given) => { one.load('requested'); await settle(); await one.answer(given); };
  one.open();
  return one;
}
async function broken(mode, key = 'due', value = '2026-10-14') {
  const one = card(mode);
  one.type(key, value);
  assert.deepEqual(await one.save(), {[key]: value});
  await one.answer({answer: 'unavailable'});
  return one;
}

for (const mode of ['edit', 'group', 'form']) {
  test(`${mode}: broken, cancelled, read again: the next save carries what is typed, and another person's value stays`, async () => {
    const one = await broken(mode);
    one.cancelEdit();
    await one.read(applied({}, 'v1'));
    one.open();
    one.type('name', 'C');
    assert.deepEqual(await one.save(), {name: 'C'});
    await one.answer({answer: 'conflict', revision: 'v7'});
    await one.answer(applied({due: '2026-12-25', count: '41'}, 'v7'));
    assert.deepEqual([...one.changed], [['name', 'C']]);
    assert.deepEqual(await one.save(), {name: 'C'});
  });

  test(`${mode}: broken and cancelled, not read again: a field not typed is not sent`, async () => {
    const one = await broken(mode);
    one.cancelEdit();
    one.open();
    one.type('name', 'C');
    assert.deepEqual(await one.save(), {name: 'C'});
  });

  test(`${mode}: broken, cancelled, read again, typed and put back: no entry`, async () => {
    const one = await broken(mode);
    one.cancelEdit();
    await one.read(applied({}, 'v1'));
    one.open();
    one.type('due', '2026-11-05');
    one.type('due', '');
    assert.equal(one.changed.size, 0);
    assert.equal(await one.save(), undefined);
  });

  test(`${mode}: broken, put back, read again: an entry only where the save was made after all`, async () => {
    for (const [held, left] of [[null, []], ['2026-10-14', ['due']]]) {
      const one = await broken(mode);
      one.type('due', '');
      assert.deepEqual([...one.changed.keys()], ['due'], 'in doubt');
      await one.read(applied({due: held}, 'v2'));
      assert.deepEqual([...one.changed.keys()], left);
    }
  });

  test(`${mode}: a read asked for before the save was over ends no doubt, the next one does`, async () => {
    const one = card(mode);
    one.type('due', '2026-10-14');
    await one.save();
    one.cancelEdit();
    one.load('requested');
    await settle();
    await one.answer({answer: 'unavailable'});
    await one.answer(applied({}, 'v1'));
    one.open();
    one.type('due', '2026-11-05');
    one.type('due', '');
    assert.deepEqual([...one.changed.keys()], ['due']);
    await one.read(applied({}, 'v1'));
    assert.equal(one.changed.size, 0);
  });

  test(`${mode}: a read answers for the fields it brings`, async () => {
    const one = await broken(mode);
    await one.read(applied({}, 'v1', ['name', 'count']));
    assert.equal(one._inDoubt('due'), true);
    await one.read(applied({}, 'v1'));
    assert.equal(one._inDoubt('due'), false);
  });

  test(`${mode}: the record read after a conflict of the next save ends the doubt too`, async () => {
    const one = await broken(mode);
    one.cancelEdit();
    one.open();
    one.type('name', 'C');
    await one.save();
    await one.answer({answer: 'conflict', revision: 'v7'});
    assert.equal(one._inDoubt('due'), true);
    await one.answer(applied({due: '2026-12-25'}, 'v7'));
    assert.equal(one._inDoubt('due'), false);
  });

  test(`${mode}: what the person put back over the conflict still goes`, async () => {
    const one = card(mode);
    one.type('name', 'C');
    await one.save();
    await one.answer({answer: 'conflict', revision: 'v7'});
    await one.answer(applied({due: '2026-12-25'}, 'v7'));
    one.type('due', '2026-11-05');
    one.type('due', '');
    assert.deepEqual(await one.save(), {name: 'C', due: ''});
  });
}

test('read group by group: the group on screen ends the doubt of its fields', async () => {
  const one = card('group', ['group-load']);
  one.type('due', '2026-10-14');
  await one.save();
  await one.answer({answer: 'unavailable'});
  one._readGroup('s', 'g', 'requested');
  await settle();
  assert.equal(one._inDoubt('due'), true);
  await one.answer(applied({}, 'v1'));
  assert.equal(one._inDoubt('due'), false);
});
