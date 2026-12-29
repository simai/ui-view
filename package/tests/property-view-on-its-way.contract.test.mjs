import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource, handlers} from './fixtures/class-harness.mjs';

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

// 1.47.22: the page hears of the new record and turns the card at once.
test('a page that turns the card inside the created event is not turned back', async () => {
  const turned = async (turn, later) => {
    const one = card('create');
    one.setAttribute('collection', 'orders');
    one.waits = {};
    one.sent = [];
    one.dispatchEvent = (event) => { if (event.type === 'sf-view-properties-created') turn(one); return true; };
    one.changeField(field(one), 'sent');
    one.saveAll();
    await settle();
    if (later) one.changeField(field(one), 'sent and more');
    await answer(one, 'record.create', {answer: 'applied', record_id: 'r9'});
    return one;
  };
  for (const later of [false, true]) {
    const other = await turned((one) => { one.setAttribute('mode', 'auto'); one.setAttribute('record-id', 'r2'); }, later);
    assert.deepEqual([other.recordId, other._goesOn, Object.fromEntries(other.changed)], ['r2', null, {}]);
    assert.deepEqual(other.sent.filter(([intent]) => intent === 'record.load').map(([, id]) => id), ['r2'], 'only the page’s record is read');
    const list = await turned((one) => one.setAttribute('collection', 'deals'), later);
    assert.deepEqual([list.collection, list.recordId === 'r9', list._goesOn], ['deals', false, null]);
    const same = await turned((one) => { one.setAttribute('mode', 'auto'); one.setAttribute('record-id', 'r9'); }, later);
    assert.deepEqual([same.recordId, Object.fromEntries(same.changed)], ['r9', later ? {name: 'sent and more'} : {}]);
  }
});

// 1.47.26: a card with no collection, named by the page on hearing of the record.
const name = (one) => one.setAttribute('collection', 'orders');
const number = (one) => { one.setAttribute('mode', 'auto'); one.setAttribute('record-id', 'r9'); };
for (const [what, ...writes] of [['the collection alone', name], ['the collection, then the number', name, number], ['the number, then the collection', number, name]]) {
  test(`a collection named for the first time inside the created event is no turn: ${what}`, async () => {
    const one = card('create');
    assert.equal(one.collection, '');
    one.dispatchEvent = (event) => { if (event.type === 'sf-view-properties-created') writes.forEach((write) => write(one)); return true; };
    one.changeField(field(one), 'sent');
    one.saveAll();
    await settle();
    one.changeField(field(one), 'sent and more');
    await answer(one, 'record.create', {answer: 'applied', record_id: 'r9'});
    assert.deepEqual([one.collection, one.recordId, one.mode, Object.fromEntries(one.changed)], ['orders', 'r9', 'auto', {name: 'sent and more'}]);
    await answer(one, 'record.load');
    one.saveAll();
    await settle();
    assert.deepEqual(one.sent.map(([intent, id]) => [intent, id]), [['record.create', undefined], ['record.load', 'r9'], ['record.save', 'r9']], 'one record');
  });
}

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

// 1.47.17: a create answered with the number alone draws what was sent until the
// record is read, and nothing of it is taken for the record.
const drawn = (one, key = 'name') => {
  const draw = fromSource('src/smart/view-properties/js/field-value.js', 'renderFieldValue', {
    html: (strings, ...values) => ({strings, values}), nothing: null, renderSetField: () => null, isRowChoice: () => false,
    renderViewField: (_field, value) => (value === null || value === undefined || value === '' ? null : {shown: value}),
    renderEditField: (_field, value) => ({typed: value}),
  });
  const at = one.sections[0].groups[0].fields.find((entry) => entry.key === key);
  const context = {component: one, changed: one.changed, emptyText: 'not filled in'};
  const read = (editing) => { const told = draw(context, at, editing); const inside = told.values?.[0]; return told.shown ?? (inside && typeof inside === 'object' ? inside.typed : inside); };
  return {view: read(false), edit: read(true)};
};
const EMPTY = [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: null}, {key: 'city', value: null}, {key: 'files', type: 'file', value: null}, {key: 'extra', value: null, when: {}}]}]}];
async function numbered(values = {name: 'Казань'}, given = {answer: 'applied', record_id: 'r9'}, meanwhile = () => {}) {
  const one = card('create');
  one.sections = structuredClone(EMPTY);
  for (const [key, value] of Object.entries(values)) one.changeField({key, value: null}, value);
  one.saveAll();
  await settle();
  meanwhile(one);
  await answer(one, 'record.create', given);
  return one;
}
const read9 = (name, city = null) => ({answer: 'applied', record: {...record('r9'), sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: name}, {key: 'city', value: city}]}]}]}});

test('made: what was sent is drawn until the record is read, then what the server gave', async () => {
  for (const [given, city] of [['Казань', null], ['КАЗАНЬ', 'by the server'], [null, null]]) {
    const one = await numbered();
    assert.equal(one.recordOnItsWay, true);
    assert.equal(drawn(one).view, 'Казань');
    assert.equal(drawn(one, 'city').view, 'not filled in', 'what was not sent is not invented');
    assert.equal(one.fieldValues().get('name'), 'Казань');
    await answer(one, 'record.load', read9(given, city));
    assert.equal(drawn(one).view, given ?? 'not filled in');
    assert.equal(drawn(one, 'city').view, city ?? 'not filled in');
    assert.equal(one.changed.size, 0);
  }
});

test('made: an answer with a record of no sections is the number alone too', async () => {
  const one = await numbered({name: 'Казань'}, {answer: 'applied', record_id: 'r9', record: {record_id: 'r9', revision: 'r9-1'}});
  assert.equal(drawn(one).view, 'Казань');
  await answer(one, 'record.load', read9('from the server'));
  assert.equal(drawn(one).view, 'from the server');
});

test('made: a read that fails keeps it and says its error; the next read takes over', async () => {
  const one = await numbered();
  await answer(one, 'record.load', {answer: 'unavailable', message: 'no answer'});
  assert.deepEqual([drawn(one).view, one.getAttribute('data-state'), one.loadFailure.text], ['Казань', 'error', 'no answer']);
  one.load('retry');
  await settle();
  assert.equal(drawn(one).view, 'Казань');
  await answer(one, 'record.load', read9('from the server'));
  assert.equal(drawn(one).view, 'from the server');
});

test('made: it is not the record: nothing unsaved, no revision, the fields as they were', async () => {
  const one = await numbered();
  assert.equal(one.changed.size, 0);
  assert.equal(one.sections[0].groups[0].fields[0].value, null);
  assert.notEqual(one.record.record_id, 'r9');
  one.setAttribute('record-id', 'r2');
  await settle();
  assert.equal(drawn(one).view, 'not filled in', 'another record does not take it');
});

test('made: what is typed meanwhile stands above it, back to the sent value and cleared too', async () => {
  const one = await numbered({name: 'Казань', city: 'sent'}, undefined, (card) => card.changeField({key: 'name', value: null}, 'Уфа'));
  const type = (value) => one.changeField({key: 'name', value: 'Казань', entrySeat: one.entrySeat}, value);
  assert.deepEqual([drawn(one).edit, drawn(one, 'city').edit], ['Уфа', 'sent']);
  type(null);
  assert.deepEqual([one.changed.has('name'), one.changed.get('name')], [true, null]);
  type('Казань');
  assert.equal(one.changed.get('name'), 'Казань');
  await answer(one, 'record.load', read9('from the server', 'sent'));
  assert.equal(drawn(one).edit, 'Казань');
});

test('made: a file and a reference look as in the form; a file that lands later joins the sent one', async () => {
  const [first, second] = [{id: 'f1', name: 'one.pdf'}, {id: 'f2', name: 'two.pdf'}];
  const item = {name: 'two.pdf', file: {name: 'two.pdf'}};
  const city = {value: 16, label: 'Казань'};
  const one = await numbered({files: [first], city}, undefined, (card) => { card.startFieldUpload({key: 'files', value: null}, [item]); });
  assert.deepEqual([drawn(one, 'files').view, drawn(one, 'city').view], [[first], city]);
  await answer(one, 'field.upload', {answer: 'applied', file: second});
  assert.deepEqual(one.changed.get('files'), [first, second]);
});

// Chrome says the last change of a field typed in as the render takes it off the page,
// and by then the next record may be here (sf-view-properties 1.47.18).
test('a name typed in the arranging for one collection is not written into the arrangement of the next', async () => {
  const keys = [];
  const keyed = (key, drawn) => { keys.push(key); return drawn; };
  const draw = (name) => fromSource('src/smart/view-properties/js/templates/default.js', name, {keyed});
  const [settings, entry] = [draw('renderFieldSettings'), draw('renderEntryName')];
  const typed = {key: 'Enter', target: {value: 'typed for the first', closest: () => ({querySelector: () => ({value: 'typed for the first'})})}};
  const drawnBy = (one) => {
    const context = {component: one, entrySeat: one.entrySeat, entriesKey: one.entriesKey, configuring: true, renaming: {kind: 'section', key: 's'}};
    return [...handlers(settings(context, field(one), 'name'), 'change', ''), ...handlers(entry(context, 'section', 's', 'S', ''), 'keydown', '')];
  };
  const one = card();
  one.attributes.set('collection', 'orders');
  Object.defineProperty(one, 'canConfigureView', {value: true});
  Object.assign(one, {_layerCopy: () => ({fields: {}, sections: {}, groups: {}}), _bindSectionDropTarget() {}, _focusAfterRender() {}, _readShownGroups() {}});
  assert.equal(one.startConfiguringView(), true);
  const before = drawnBy(one);
  assert.equal(before.length, 4, 'the name, the hint, the width and the name of a section');
  const seat = keys.at(-1);
  assert.deepEqual(keys, ['name', seat, seat], 'other controls for another record, and for another field');
  one.setAttribute('collection', 'products');
  await settle();
  await answer(one, 'record.load');
  assert.deepEqual([one.configuring, one.recordOnItsWay], [true, false], 'the arranging goes on over the next record');
  for (const say of before) say(typed);
  assert.deepEqual([one.layerDraft, one.layerDirty], [{fields: {}, sections: {}, groups: {}}, false]);
  assert.notEqual(one.entriesKey, seat);
  drawnBy(one)[0](typed);
  assert.equal(one.layerDraft.fields.name.label, 'typed for the first');
});
