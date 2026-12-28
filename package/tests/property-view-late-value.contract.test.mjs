import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';

// A value said late (sf-view-properties 1.47.12): the page turns the card to another
// record while a person types, and the field says its value once it is taken off the
// page. It became an entry of the next record, and a card open all at once saved it
// there. By real presses: tests/browser/property-view-late-value.browser.mjs.
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, document: page, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };
const VIEWS = ['full', 'short'].map((id) => ({id, label: id}));
const record = (id, profile = 'full') => ({record_id: id, revision: `${id}-1`, actions: ['record.edit'], view: {profiles: VIEWS, profile, editable: []},
  sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: `name of ${id}`}, {key: 'doc', propertyType: 'file', value: null}]}]}]});
const field = (one, key = 'name') => one.sections[0].groups[0].fields.find((at) => at.key === key);

function card(mode, id = 'r1') {
  const one = new Card();
  one.sent = [];
  one.contains = () => true;
  one.whenRendered = () => {};
  one.setAttribute = (name, value) => { const before = one.getAttribute(name); one.attributes.set(name, String(value)); one.attributeChangedCallback(name, before, String(value)); };
  one.setAttribute('mode', mode);
  if (id) one.setAttribute('record-id', id);
  Object.assign(one, {record: record(id), sections: record(id).sections, view: record(id).view});
  one.hostPort = {version: '1.25.0', capabilities: ['field-upload'], raise(intent, payload) {
    one.sent.push({intent, ...payload});
    return Promise.resolve({answer: 'applied', record: record(payload.record_id, payload.profile), file: {value: 'f1'}});
  }};
  if (mode === 'auto') one.editGroup('s', 'g');
  return one;
}
// A field typed in and not left yet: it says its value once, as it loses the focus
// or as the skeleton takes it off the page.
function typed(one, value = 'typed in r1') {
  const at = field(one);
  let said = false;
  const input = {isConnected: true, matches: () => true, focus() {}, blur() { if (!said) one.changeField(at, value); said = true; }};
  page.activeElement = input;
  return () => { input.isConnected = false; page.activeElement = null; input.blur(); };
}
const saves = (one) => one.sent.filter(({intent}) => /save|create/u.test(intent)).map(({intent, record_id: id, values}) => [intent, id, values]);
const clean = (one, id) => {
  assert.equal(one.recordId, id);
  assert.deepEqual(Object.fromEntries(one.changed), {}, 'no entry nobody made');
  assert.equal(one.unsavedFields, 0);
  assert.equal(one.fieldValues().get('name'), `name of ${id}`);
};

for (const way of [['r2'], ['r2', 'r1']]) {
  const last = way.at(-1);
  test(`edit, r1 to ${way.join(' to ')}: nothing typed in r1 is sent for ${last}`, async () => {
    const one = card('edit');
    const leave = typed(one);
    for (const id of way) one.setAttribute('record-id', id);
    leave();
    await settle();
    await one.saveAll();
    assert.deepEqual(saves(one), []);
    clean(one, last);
    one.changeField(field(one), 'typed here');
    await one.saveAll();
    assert.deepEqual(saves(one), [['record.save', last, {name: 'typed here'}]], 'what is typed here is saved here');
  });

  test(`a group, r1 to ${way.join(' to ')}: the view chosen after opens with no question`, async () => {
    const one = card('auto');
    const leave = typed(one);
    for (const id of way) one.setAttribute('record-id', id);
    leave();
    await settle();
    clean(one, last);
    one._chooseView('short');
    await settle();
    assert.equal(one.leaveAsk ?? null, null);
    assert.equal(one.viewProfile, 'short');
    assert.deepEqual(saves(one), []);
  });
}

for (const [mode, from] of [['edit', 'r1'], ['auto', 'r1'], ['create', null]]) test(`${mode}: off the page, given another record and put back, the card holds nothing of the last one`, async () => {
  const one = card(mode, from);
  one.changeField(field(one), 'typed before');
  one.isConnected = false;
  if (mode === 'create') one.setAttribute('mode', 'edit');
  one.setAttribute('record-id', 'r2');
  one.isConnected = true;
  one.onConnected();
  await settle();
  clean(one, 'r2');
  assert.equal(one.editing, null);
  if (one.openAll) await one.saveAll();
  assert.deepEqual(saves(one), []);
});

test('off the page and back with the same record the entries stay', async () => {
  const one = card('edit');
  one.changeField(field(one), 'typed before');
  one.isConnected = false;
  one.isConnected = true;
  one.onConnected();
  await settle();
  assert.deepEqual(Object.fromEntries(one.changed), {name: 'typed before'});
});

test('a view the page chooses ends the edit with the field typed in', async () => {
  const one = card('auto');
  const leave = typed(one);
  await one.selectViewProfile('short');
  leave();
  clean(one, 'r1');
});

// The card's own drawing of a field: what its control says goes through here.
const forEntries = fromSource('src/smart/view-properties/js/templates/default.js', 'forEntries');
const drawnFor = (one, key) => forEntries({entrySeat: one.entrySeat}, field(one, key));

test('every control of an edit is given its field with the entries it was drawn for', () => {
  const read = (path) => readFileSync(new URL(`../src/smart/view-properties/${path}`, import.meta.url), 'utf8');
  const template = read('js/templates/default.js');
  const calls = [...template.matchAll(/renderFieldValue\(context, (.*?), (?:true|editing)\b/gu)].map(([, at]) => at);
  assert.equal(calls.length, 4);
  assert.ok(calls.every((at) => at === 'forEntries(context, field)'), calls.join());
  assert.match(template, /changeField\(forEntries\(context, at\.field\), event\.detail\?\.value\)/u);
  assert.match(read('index.js'), /component: this,\n +entrySeat: this\.entrySeat,/u);
});

test('a control already gone writes nothing, whenever it says so', async () => {
  for (const way of [['r2'], ['r2', 'r1']]) {
    const one = card('edit');
    const [name, doc] = [drawnFor(one, 'name'), drawnFor(one, 'doc')];
    one.changeField(name, 'typed');
    assert.equal(one.changed.get('name'), 'typed', 'drawn for this record, it writes');
    for (const id of way) one.setAttribute('record-id', id);
    await settle();
    one.changeField(name, 'late');
    one.reportFieldError(name, 'not a value yet');
    await one.startFieldUpload(doc, [{name: 'a.txt', file: {name: 'a.txt'}}]);
    clean(one, way.at(-1));
    assert.deepEqual(one.sent.filter(({intent}) => intent === 'field.upload'), []);
    one.changeField(drawnFor(one, 'name'), 'typed here');
    assert.equal(one.changed.get('name'), 'typed here', 'drawn anew, it writes');
  }
});
