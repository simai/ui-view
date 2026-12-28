import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
// Not in a release before 1.29: the test is run on 1.28.4 as well.
const {FieldAsking} = await import('../src/smart/view-common/field-validity.js').catch(() => ({}));
import {cardClass} from './fixtures/class-harness.mjs';

// What a person enters while a save is on its way is not lost with its answer
// (sf-view-properties 1.42.0, 1.44.0 and 1.45.0). The real
// card's source; the host answers when the test lets it.
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const tick = () => new Promise((done) => { setTimeout(done, 0); });
// Not the save's own promise: a conflict goes on to read the record again.
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await tick(); };

const record = (values = {}, revision = '1') => ({revision, actions: ['record.edit'], sections: [{key: 's', groups: [
  {key: 'g', fields: ['name', 'note'].map((key) => ({key, value: values[key] ?? ''}))},
  {key: 'h', fields: [{key: 'city', value: values.city ?? ''}]}]}]});

function card(mode) {
  const one = new Card();
  one.waiting = [];
  one.sent = [];
  const plain = one.setAttribute.bind(one);
  one.setAttribute = (name, value) => {
    const before = one.getAttribute(name);
    plain(name, value);
    if (one.hostPort) one.attributeChangedCallback(name, before, String(value));
  };
  one.setAttribute('mode', mode);
  if (mode !== 'create') one.setAttribute('record-id', 'r1');
  one.record = record();
  one.sections = record().sections;
  one.hostPort = {version: '1.25.0', capabilities: [], raise(intent, payload) {
    if (intent === 'record.load') return new Promise(() => {});
    one.sent.push({intent, ...payload});
    return new Promise((answer, fail) => { one.waiting.push({answer, fail}); });
  }};
  if (mode === 'auto') one.editGroup('s', 'g');
  return one;
}
const field = (one, key) => one.sections.flatMap(({groups}) => groups).flatMap(({fields}) => fields).find((entry) => entry.key === key);
const type = (one, key, value) => one.changeField(field(one, key), value);
const save = (one) => (one.openAll ? one.saveAll() : one.saveGroup());
const applied = (values) => ({answer: 'applied', record_id: 'r9', revision: '2', record: record(values, '2')});

for (const mode of ['auto', 'edit', 'create']) {
  test(`${mode}: what is entered while the save is on its way stays, unsaved, with the edit open`, async () => {
    for (const [key, value] of [['name', 'AB'], ['note', 'later'], ['name', '']]) {
      const one = card(mode);
      type(one, 'name', 'A');
      save(one);
      type(one, key, value);
      one.waiting[0].answer(applied({name: 'A'}));
      await settle();
      assert.deepEqual(Object.fromEntries(one.changed), {[key]: value});
      assert.ok(one.openAll || one.editing, 'the edit stays open');
      save(one);
      assert.deepEqual(one.sent.at(-1).values, {[key]: value}, 'the next press sends it');
      assert.notEqual(one.sent.at(-1).intent, 'record.create');
    }
  });

  test(`${mode}: with nothing entered meanwhile the save ends the edit as before`, async () => {
    const one = card(mode);
    type(one, 'name', 'A');
    save(one);
    one.waiting[0].answer(applied({name: 'A'}));
    await settle();
    assert.equal(one.changed.size, 0);
    assert.equal(one.editing, null);
    if (mode === 'create') assert.equal(one.getAttribute('mode'), 'auto');
  });
}

test('a create pressed again after an edit is held: one record is made', async () => {
  const one = card('create');
  type(one, 'name', 'A');
  save(one);
  type(one, 'name', 'AB');
  assert.equal(await Promise.race([save(one), tick().then(() => 'sent')]), null);
  assert.equal(one.sent.length, 1);
  one.waiting[0].answer(applied({name: 'A'}));
  await settle();
  assert.deepEqual(Object.fromEntries(one.changed), {name: 'AB'});
});

test('another group opened while a save is on its way: neither group loses its entries', async () => {
  for (const [answer, left] of [[applied({name: 'A'}), {}], [{answer: 'refused', errors: {name: 'Taken'}}, {name: 'A'}], [{answer: 'conflict', message: 'Moved'}, {name: 'A'}]]) {
    const one = card('auto');
    type(one, 'name', 'A');
    save(one);
    one.editGroup('s', 'h');
    // Held until the answer, the group is not open: nothing can be typed there.
    const opened = one.editing.group === 'h';
    if (opened) type(one, 'city', 'Kazan');
    one.waiting[0].answer(answer);
    await settle();
    assert.deepEqual(Object.fromEntries(one.changed), opened ? {city: 'Kazan'} : left, answer.answer);
  }
});

test('what was entered for one record is not written into the next', async () => {
  for (const mode of ['auto', 'edit']) {
    const one = card(mode);
    type(one, 'name', 'for r1');
    one.setAttribute('record-id', 'r2');
    assert.equal(one.changed.size, 0, mode);
    assert.equal(one.editing, null);
    assert.equal(await save(one), null);
    assert.deepEqual(one.sent, []);
  }
});

test('the answer to a save of the record left does not reach the next one', async () => {
  for (const mode of ['auto', 'edit']) {
    const one = card(mode);
    type(one, 'name', 'A');
    save(one);
    type(one, 'name', 'AB');
    one.setAttribute('record-id', 'r2');
    // Typed in the next record once it is here (1.47.13: not before).
    one.record = record();
    if (mode === 'edit') type(one, 'note', 'for r2');
    one.waiting[0].answer(applied({name: 'A'}));
    await settle();
    const entries = Object.fromEntries(one.changed);
    assert.equal(entries.name, undefined, mode);
    assert.equal(entries.note, mode === 'edit' ? 'for r2' : undefined, mode);
    assert.notEqual(one.record?.revision, '2', mode);
  }
});
