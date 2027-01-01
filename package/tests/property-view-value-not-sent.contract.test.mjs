import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking, fieldRefusal} from '../src/smart/view-common/field-validity.js';
import {cardClass} from './fixtures/class-harness.mjs';

// A required field the host sent without the key `value`: whether it is empty is not
// known, so it does not hold the save of the others. An empty one still does, and so
// does a new field of a create. The card is the real class; nothing is drawn.
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, fieldRefusal, CSS: {escape: String}, document: page, versionAtLeast: () => true,
  propertyModes: () => ({edit: true, view: true}),
  fieldConditions: (field) => ({visible: true, enabled: true, required: field.required === true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 6; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };

const NONE = Symbol('no key');
function card(mode, held, more = {}) {
  const one = new Card();
  const owner = {key: 'owner', type: 'string', required: true, ...(held === NONE ? {} : {value: held}), ...more};
  const sections = [{key: 's', groups: [{key: 'g', fields: [{key: 'name', type: 'string', value: 'A'}, owner]}]}];
  one.contains = () => true;
  one.whenRendered = (call) => call?.();
  one.setAttribute('mode', mode === 'group' ? 'auto' : mode);
  if (mode !== 'create') one.setAttribute('record-id', 'r1');
  Object.assign(one, {record: {record_id: mode === 'create' ? null : 'r1', revision: '1', actions: ['record.edit'], sections}, sections, sent: []});
  one.hostPort = {version: '1.25.0', capabilities: [], raise: (_intent, payload) => { one.sent.push(structuredClone(payload.values)); return new Promise(() => {}); }};
  if (mode === 'group') one.editGroup('s', 'g');
  return one;
}
const type = (one, key, value) => one.changeField(one.fieldAt(key).field, value);
const save = async (one) => {
  const going = one.openAll ? one.saveAll() : one.saveGroup();
  return Promise.race([going, settle().then(() => 'sent')]);
};

for (const mode of ['edit', 'group']) {
  for (const when of [{}, {when: {required: {field: 'name', op: 'not_empty'}}}]) {
    test(`${mode}${when.when ? ', required by a condition' : ''}: a value not sent does not hold the save, and is not sent back`, async () => {
      const one = card(mode, NONE, when);
      type(one, 'name', 'B');
      assert.equal(await save(one), 'sent');
      assert.deepEqual(one.sent, [{name: 'B'}]);
      assert.equal(one.errors.size, 0);
    });
  }
  test(`${mode}: an empty value is asked for as before`, async () => {
    for (const held of [null, '', []]) {
      const one = card(mode, held);
      type(one, 'name', 'B');
      assert.deepEqual(Object.keys((await save(one)).errors), ['owner'], JSON.stringify(held));
      assert.deepEqual(one.sent, []);
    }
  });
  test(`${mode}: typed in and emptied, the field is asked for; typed in, it is sent`, async () => {
    for (const empty of [null, '']) {
      const one = card(mode, NONE);
      type(one, 'owner', 'C');
      type(one, 'owner', empty);
      assert.deepEqual(Object.keys((await save(one)).errors), ['owner'], JSON.stringify(empty));
      type(one, 'owner', 'D');
      assert.equal(await save(one), 'sent');
      assert.deepEqual(one.sent, [{owner: 'D'}]);
    }
  });
}

test('a create asks for it: the field is a new one', async () => {
  const one = card('create', NONE);
  type(one, 'name', 'B');
  assert.deepEqual(Object.keys((await save(one)).errors), ['owner']);
  assert.deepEqual(one.sent, []);
});

test('the create pressed, then the card turned to an edit: it is still a create', () => {
  const one = card('edit', NONE);
  one._pressedAs = 'create';
  one.editAll = true;
  assert.deepEqual([...one._missingRequired().keys()], ['owner']);
});

test('sf-form, which checks by itself, is not given such a field; in a create, and with a value, it is', (run) => {
  // The page has sf-form.
  const before = globalThis.customElements;
  globalThis.customElements = {get: () => class {}, whenDefined: async () => {}};
  run.after(() => { globalThis.customElements = before; });
  const group = (one) => one.sections[0].groups[0];
  for (const [mode, held, more, drawn] of [['group', NONE, {}, false], ['group', NONE, {required: false}, true], ['group', null, {}, true],
    ['group', 'C', {}, true], ['create', NONE, {}, true]]) {
    const one = card(mode, held, more);
    assert.equal(one.formDraws(group(one)), drawn, `${mode} ${String(held)} ${JSON.stringify(more)}`);
  }
});
