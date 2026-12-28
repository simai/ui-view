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
const record = (id, profile = 'full') => ({record_id: id, revision: `${id}-1`, actions: ['record.edit', 'record.delete'], view: {profiles: VIEWS, profile, editable: []},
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
const saves = (one) => one.sent.filter(({intent}) => /save|create|delete/u.test(intent)).map(({intent, record_id: id, values}) => [intent, id, values]);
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

// Until the record asked for answers, the one before is drawn (1.47.13): its live
// fields wrote into the record the card named already.
function slow(mode, more = {}) {
  const one = card(mode);
  Object.assign(one, more);
  const raise = one.hostPort.raise;
  one.reads = [];
  one.hostPort.raise = (intent, payload) => (intent === 'record.load'
    ? new Promise((next) => { one.reads.push({...payload, land: (answer) => next(answer ?? {answer: 'applied', record: {...record(payload.record_id), collection: payload.collection ?? undefined}})}); })
    : raise(intent, payload));
  if (mode === 'auto') { one.editing = null; one.changed.clear(); }
  return one;
}
const acts = (one) => {
  if (one.mode === 'auto') one.editGroup('s', 'g');
  one.changeField(drawnFor(one, 'name'), 'typed over r1');
  one.reportFieldError(drawnFor(one, 'name'), 'not a value yet');
  one.setReason('why');
  return one.startFieldUpload(drawnFor(one, 'doc'), [{name: 'a.txt', file: {name: 'a.txt'}}]);
};

for (const mode of ['edit', 'auto']) {
  test(`${mode}: nothing typed over the record before is saved in the next, before its answer or after`, async () => {
    for (const early of [true, false]) {
      const one = slow(mode);
      one.setAttribute('record-id', 'r2');
      await settle();
      await acts(one);
      if (early) await (one.openAll ? one.saveAll() : one.saveGroup());
      one.reads[0].land();
      await settle();
      await (one.openAll ? one.saveAll() : one.saveGroup());
      assert.deepEqual(one.sent, [], 'the host is asked for nothing');
      clean(one, 'r2');
      assert.equal(one.editing, null);
      if (mode === 'auto') one.editGroup('s', 'g');
      one.changeField(drawnFor(one, 'name'), 'typed here');
      await one.saveGroup();
      assert.deepEqual(saves(one), [[mode === 'edit' ? 'record.save' : 'group.save', 'r2', {name: 'typed here'}]]);
    }
  });
}

test('a control drawn while the record was on its way writes nothing once it is here', async () => {
  const one = slow('edit');
  one.setAttribute('record-id', 'r2');
  await settle();
  const name = drawnFor(one, 'name');
  one.reads[0].land();
  await settle();
  one.changeField(name, 'late');
  clean(one, 'r2');
});

test('no act of the card reaches the host for the record on its way: delete, star, menu, view, short field', async () => {
  const one = slow('auto');
  one.setAttribute('record-id', 'r2');
  await settle();
  assert.equal(await one.deleteRecord(), false);
  assert.equal(await one._raiseDelete({}), null);
  assert.equal(one.toggleFavourite(), false);
  assert.equal(one.openPanelMenu({}), null);
  assert.equal(one.chooseMenuItem('edit-all'), false);
  assert.equal(one.editAll, false);
  assert.equal(one.startQuick('s', 'g', 'name'), false);
  assert.equal(one.startConfiguringView(), false);
  assert.equal(one._chooseView('short'), null);
  for (const intent of ['view.save', 'view.reset', 'view.create', 'record.delete', 'group.save']) assert.equal(await one._raise(intent, {}), null);
  assert.deepEqual(one.sent, []);
  assert.ok(!one.events.some(([name]) => /delete|favourite/u.test(name)));
  one.reads[0].land();
  await settle();
  await one.deleteRecord();
  assert.deepEqual(saves(one), [['record.delete', 'r2', undefined]], 'here, it deletes the record on screen');
});

test('a read that fails is said, and nothing is written until one succeeds', async () => {
  const one = slow('edit');
  one.setAttribute('record-id', 'r2');
  await settle();
  one.reads[0].land({answer: 'unavailable', message: 'Нет связи'});
  await settle();
  assert.equal(one.getAttribute('data-state'), 'error');
  assert.equal(one.loadFailure.text, 'Нет связи');
  await acts(one);
  await one.saveAll();
  assert.equal(await one.deleteRecord(), false);
  assert.deepEqual(one.sent, []);
  const again = one.load('retry');
  one.reads[1].land();
  await again;
  clean(one, 'r2');
  one.changeField(drawnFor(one, 'name'), 'typed here');
  await one.saveAll();
  assert.deepEqual(saves(one), [['record.save', 'r2', {name: 'typed here'}]]);
});

test('another collection is another record: read once, nothing of the first one is sent', async () => {
  const orders = {...record('r1'), collection: 'orders'};
  for (const start of [(one) => one.setAttribute('collection', 'orders'), (one) => { one.record = orders; }]) {
    const one = slow('edit');
    start(one);
    await settle();
    assert.equal(one.reads.length, 0, 'the first name, or the one the record says');
    one.changeField(drawnFor(one, 'name'), 'typed in orders');
    one.setAttribute('collection', 'products');
    await one.saveAll();
    await settle();
    assert.deepEqual(one.reads.map(({record_id: id, collection}) => [id, collection]), [['r1', 'products']]);
    assert.equal(one.unsavedFields, 0);
    one.reads[0].land();
    await settle();
    await one.saveAll();
    assert.deepEqual(one.sent, []);
    clean(one, 'r1');
    one.setAttribute('collection', 'products');
    await settle();
    assert.equal(one.reads.length, 1, 'the same one again');
  }
});

test('both written in one go, in either order: one read of the two together', async () => {
  const pair = [['collection', 'products'], ['record-id', 'r2']];
  for (const order of [pair, pair.toReversed()]) {
    const one = slow('edit');
    one.setAttribute('collection', 'orders');
    one.changeField(drawnFor(one, 'name'), 'typed in orders');
    for (const [name, value] of order) one.setAttribute(name, value);
    await settle();
    assert.deepEqual(one.reads.map(({record_id: id, collection}) => [id, collection]), [['r2', 'products']]);
    one.reads[0].land();
    await settle();
    await one.saveAll();
    assert.deepEqual(one.sent, []);
    clean(one, 'r2');
  }
});

test('written apart, the answer of the first read is dropped', async () => {
  const one = slow('edit');
  one.setAttribute('collection', 'orders');
  one.setAttribute('record-id', 'r2');
  await settle();
  one.setAttribute('collection', 'products');
  await settle();
  assert.equal(one.reads.length, 2);
  one.reads[0].land({answer: 'applied', record: record('of orders')});
  await settle();
  assert.equal(one.recordOnItsWay, true);
  one.reads[1].land();
  await settle();
  clean(one, 'r2');
});

test('off the page and back with another collection: read as another record', async () => {
  const one = slow('edit');
  one.setAttribute('collection', 'orders');
  one.changeField(drawnFor(one, 'name'), 'typed in orders');
  one.isConnected = false;
  one.setAttribute('collection', 'products');
  one.isConnected = true;
  one.onConnected();
  await settle();
  one.reads[0].land();
  await settle();
  clean(one, 'r1');
});

test('what cannot take a text does not seem to: inert while the record is on its way', () => {
  const template = readFileSync(new URL('../src/smart/view-properties/js/templates/default.js', import.meta.url), 'utf8');
  assert.match(template, /class="sf-property-view-layout [^>]*\n +\?inert=\$\{context\.recordOnItsWay\}/u);
  assert.ok(template.match(/\?inert=\$\{context\.recordOnItsWay\}/gu).length >= 6);
});

// The window «Удалить запись?» stands outside the card and outlives a turn of it.
test('the question of a delete left open over the turn deletes nothing, and closes', async () => {
  const made = [];
  class Part {
    constructor(tag) { Object.assign(this, {tag, dataset: {}, heard: {}, isConnected: false, closed: 0}); made.push(this); }
    setAttribute() {} removeAttribute() {} toggleAttribute() {} append() {} prepend() {} remove() {} open() {}
    addEventListener(name, call) { this.heard[name] = call; }
    close() { this.closed += 1; this.heard['sf-modal-closed']?.(); }
  }
  const kept = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
  Object.defineProperty(globalThis, 'customElements', {configurable: true, value: {get: () => Part}});
  Object.assign(page, {createElement: (tag) => new Part(tag), body: {append() {}}});
  try {
    const press = (ask) => ask.heard['sf-confirm-answer']({target: ask, detail: {accepted: true}, preventDefault() {}});
    const asking = async (one) => {
      made.length = 0;
      const answered = one._askDelete({});
      await settle();
      return {answered, ask: made.find(({tag}) => tag === 'sf-confirm'), modal: made.find(({tag}) => tag === 'sf-modal')};
    };
    const still = slow('auto');
    const here = await asking(still);
    await press(here.ask);
    assert.deepEqual(saves(still), [['record.delete', 'r1', undefined]], 'on its own record it deletes');

    for (const landed of [false, true]) {
      const one = slow('auto');
      const {answered, ask, modal} = await asking(one);
      one.setAttribute('record-id', 'r2');
      await settle();
      if (landed) { one.reads[0].land(); await settle(); }
      await press(ask);
      assert.deepEqual(one.sent, [], 'nothing is deleted');
      assert.equal(await answered, false);
      assert.ok(modal.closed > 0, 'it closes with its record');
    }
  } finally {
    if (kept) Object.defineProperty(globalThis, 'customElements', kept); else delete globalThis.customElements;
  }
});
