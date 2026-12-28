import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';

// Until the record asked for is here (sf-view-properties 1.47.15, desk N1 to N3 of
// 2026-12-28): a call of the page does not lose its answer, a record just made takes
// what is typed, and the arranging bar does not look pressable.
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, document: page, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };
const record = (id) => ({record_id: id, revision: `${id}-1`, actions: ['record.edit'], view: {profiles: [{id: 'full', label: 'full'}, {id: 'short', label: 'short'}], profile: 'full', editable: ['personal']},
  sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: `name of ${id}`}]}]}]});
const field = (one) => one.sections[0].groups[0].fields[0];
function card(mode = 'auto') {
  const one = new Card();
  one.sent = [];
  one.waits = {};
  one.contains = () => true;
  one.whenRendered = () => {};
  one.dispatchEvent = () => true;
  one.setAttribute = (name, value) => { const before = one.getAttribute(name); one.attributes.set(name, String(value)); one.attributeChangedCallback(name, before, String(value)); };
  one.setAttribute('mode', mode);
  if (mode !== 'create') one.setAttribute('record-id', 'r1');
  Object.assign(one, {record: record(mode === 'create' ? null : 'r1'), sections: record('r1').sections, view: record('r1').view});
  one.hostPort = {version: '1.25.0', capabilities: ['view-settings'], raise(intent, payload) {
    one.sent.push([intent, payload.record_id, payload.values]);
    return new Promise((next) => { (one.waits[intent] ??= []).push((answer) => next(answer ?? {answer: 'applied', record: record(payload.record_id)})); });
  }};
  return one;
}
const answer = async (one, intent, given) => { one.waits[intent].shift()(given); await settle(); };

test('N1: a view made, renamed or deleted by the page during the read does not lose the record', async () => {
  for (const act of [(one) => one.createViewProfile('New'), (one) => one.renameViewProfile('short', 'New'), (one) => one.deleteViewProfile('short')]) {
    const one = card();
    one.setAttribute('record-id', 'r2');
    await settle();
    act(one);
    await settle();
    await answer(one, 'record.load');
    assert.equal(one.recordOnItsWay, false);
    assert.equal(one.fieldValues().get('name'), 'name of r2');
    assert.deepEqual(one.sent.map(([intent]) => intent), ['record.load']);
  }
});

test('N1: a view the page chose during the read, refused by the host: the record is read again', async () => {
  const one = card();
  one.setAttribute('record-id', 'r2');
  await settle();
  one.selectViewProfile('short');
  await settle();
  await answer(one, 'record.load');
  await answer(one, 'view.profile', {answer: 'refused', reason: 'forbidden'});
  assert.deepEqual(one.sent.map(([intent, id]) => [intent, id]), [['record.load', 'r2'], ['view.profile', 'r2'], ['record.load', 'r2']]);
  await answer(one, 'record.load');
  assert.deepEqual([one.recordOnItsWay, one.fieldValues().get('name'), one.getAttribute('data-state')], [false, 'name of r2', 'ready']);
});

async function made() {
  const one = card('create');
  one.changeField(field(one), 'sent');
  one.saveAll();
  await settle();
  one.changeField(field(one), 'sent and more');
  await answer(one, 'record.create', {answer: 'applied', record_id: 'r9'});
  return one;
}

test('N2: a create answered with the number alone goes on taking what is typed; the save waits', async () => {
  const one = await made();
  assert.deepEqual([one.recordId, one.recordOnItsWay, one.entriesWait], ['r9', true, false]);
  one.changeField({...field(one), entrySeat: one.entrySeat}, 'sent and more, and more');
  const seat = one.entrySeat;
  await one.saveAll();
  assert.deepEqual(one.sent.map(([intent]) => intent), ['record.create', 'record.load']);
  await answer(one, 'record.load');
  assert.equal(one.entrySeat, seat, 'the field typed in is the same field');
  assert.deepEqual(Object.fromEntries(one.changed), {name: 'sent and more, and more'});
  one.saveAll();
  await settle();
  assert.deepEqual(one.sent.at(-1), ['record.save', 'r9', {name: 'sent and more, and more'}]);
});

test('N2: turned to another record before the read, it takes nothing for that one', async () => {
  const one = await made();
  one.setAttribute('record-id', 'r2');
  one.changeField(field(one), 'typed over r9');
  assert.equal(one.entriesWait, true);
  await settle();
  assert.deepEqual(Object.fromEntries(one.changed), {});
});

test('N3: the saves of the arranging bar are off while the record is on its way, its Cancel is not', () => {
  const draw = fromSource('src/smart/view-properties/js/templates/default.js', 'renderConfigureBar', {html: (strings, ...values) => ({strings, values})});
  const off = (recordOnItsWay) => {
    const seen = {};
    const walk = (one) => {
      if (!one?.strings) return;
      const text = one.strings.map((part, at) => part + (['string', 'number', 'boolean'].includes(typeof one.values[at]) ? one.values[at] : '')).join('');
      for (const button of text.split('<sf-button').slice(1)) {
        const act = button.match(/data-action="([^"]+)"/u)?.[1];
        if (act) seen[act] = /\?disabled=true/u.test(button);
      }
      one.values.forEach(walk);
    };
    walk(draw({canConfigureView: true, configuring: true, canWriteShared: true, layerDirty: true, word: (key) => key, component: {}, recordOnItsWay}));
    return seen;
  };
  assert.deepEqual(off(true), {'done-configuring': true, 'publish-view': true, 'cancel-configuring': false});
  assert.deepEqual(off(false), {'done-configuring': false, 'publish-view': false, 'cancel-configuring': false});
});

// 1.47.16: the person types on while the record is made: the field typed in stays the
// same control with its focus, and what it says is wrong still holds the save.
test('a create answered while the person types: the field is the same one and is not left', async () => {
  for (const given of [{answer: 'applied', record_id: 'r9'}, {answer: 'applied', record: record('r9')}]) {
    const one = card('create');
    one.changeField(field(one), 'sent');
    one.saveAll();
    await settle();
    const [seat, controls] = [one.entrySeat, one.entriesKey];
    one.phoneSection = 's';
    one.changeField(field(one), '12,');
    one.reportFieldError({key: 'name', entrySeat: seat}, 'half typed');
    let left = 0;
    page.activeElement = {matches: () => true, isConnected: true, blur() { left += 1; }, focus() { left -= 1; }};
    try { await answer(one, 'record.create', given); } finally { page.activeElement = null; }
    assert.equal(left, 0, 'the focus is where it was');
    assert.deepEqual([one.recordId, one.entrySeat === seat, one.entriesKey === controls, one.editAll, one.phoneSection], ['r9', true, true, true, 's']);
    assert.deepEqual([[...one.inputErrors], [...one.controlErrors], one.changed.get('name')], [[['name', 'half typed']], ['name'], '12,']);
    one.changeField({key: 'name', value: null, entrySeat: seat}, '12,5');
    assert.equal(one.changed.get('name'), '12,5');
  }
});

test('a create with nothing typed since lets its fields go, and so does another record', async () => {
  const one = card('create');
  one.changeField(field(one), 'sent');
  one.saveAll();
  await settle();
  const seat = one.entrySeat;
  await answer(one, 'record.create', {answer: 'applied', record_id: 'r9'});
  assert.notEqual(one.entrySeat, seat);
  const typed = await made();
  const kept = typed.entrySeat;
  let left = 0;
  page.activeElement = {matches: () => true, isConnected: true, blur() { left += 1; }, focus() {}};
  try { typed.setAttribute('record-id', 'r2'); } finally { page.activeElement = null; }
  assert.deepEqual([typed.entrySeat === kept, left], [false, 1]);
});
