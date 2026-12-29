import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass} from './fixtures/class-harness.mjs';

// A record is its collection and its number together. A page that writes `collection`
// alone turns the card as another record-id does (since 1.47.13; in the set 1.29.1 it
// read nothing and «Сохранить» wrote the old values into the new collection), and
// what was asked for the record before is not taken for the new one (1.47.33). By real
// presses: tests/browser/property-view-collection.browser.mjs.
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, document: page, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  timelineItems: (events) => events, CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };
const OTHER = {orders: 'total', products: 'price'};
// Each collection has a field of its own beside the common ones: the set of fields is told apart.
const record = (id, collection) => ({record_id: id, collection, revision: `${collection}-${id}-1`, actions: ['record.edit', 'record.delete'], view: {profiles: [{id: 'full', label: 'full'}], profile: 'full', editable: ['personal']},
  sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: `name of ${collection} ${id}`}, {key: 'doc', propertyType: 'file', value: null}, {key: OTHER[collection] ?? 'none', value: 1}]}]}]});

/** A card over orders r1, read; every answer waits in `waits` until answer() gives it. */
async function card(mode = 'auto', {capabilities = ['field-upload', 'record-history', 'record-neighbours'], collection = 'orders', ...more} = {}) {
  const one = new Card();
  one.waits = {};
  one.sent = [];
  one.contains = () => true;
  one.whenRendered = () => {};
  one.dispatchEvent = () => true;
  one.setAttribute = (name, value) => { const before = one.getAttribute(name); one.attributes.set(name, String(value)); one.attributeChangedCallback(name, before, String(value)); };
  one.setAttribute('mode', mode);
  if (collection) one.setAttribute('collection', collection);
  if (mode !== 'create') one.setAttribute('record-id', 'r1');
  Object.assign(one, more);
  one.setHostPort({version: '1.25.0', capabilities, raise(intent, payload) {
    one.sent.push({intent, id: payload.record_id, collection: payload.collection, values: payload.values});
    return new Promise((next, fail) => { (one.waits[intent] ??= []).push({fail, give: (answer) => next(answer ?? {answer: 'applied', record: record(payload.record_id, payload.collection)})}); });
  }});
  if (more.unread) return one;
  await settle();
  await answer(one, 'record.load');
  one.sent = [];
  return one;
}
const answer = async (one, intent, given) => { one.waits[intent].shift().give(given); await settle(); };
const field = (one, key = 'name') => ({...one.sections[0].groups[0].fields.find((at) => at.key === key), entrySeat: one.entrySeat});
const asked = (one, kind = /./u) => one.sent.filter(({intent}) => kind.test(intent)).map(({intent, id, collection}) => [intent, id, collection].join(' '));
/** The two ways to another record; what is asked of one holds for the other. */
const TURNS = {
  'another collection': [(one) => one.setAttribute('collection', 'products'), 'r1', 'products'],
  'another record-id': [(one) => one.setAttribute('record-id', 'r2'), 'r2', 'orders'],
  'both in one go': [(one) => { one.setAttribute('collection', 'products'); one.setAttribute('record-id', 'r2'); }, 'r2', 'products'],
};
const shows = (one, id, collection) => {
  assert.deepEqual([one.recordId, one.collection, one.recordOnItsWay, one.revision], [id, collection, false, `${collection}-${id}-1`]);
  assert.deepEqual([...one.fieldValues().keys()], ['name', 'doc', OTHER[collection]], 'the fields of its collection');
  assert.equal(one.fieldValues().get('name'), `name of ${collection} ${id}`);
  assert.deepEqual([one.unsavedFields, one.errors.size, one.conflict, one.uploads.size], [0, 0, null, 0]);
};

for (const [what, [turn, id, collection]] of Object.entries(TURNS)) {
  for (const mode of ['auto', 'view', 'edit']) test(`${what}, ${mode}: one read, the old values go with what was typed, the save writes the new record`, async () => {
    const one = await card(mode);
    if (mode === 'auto') one.editGroup('s', 'g');
    if (mode !== 'view') one.changeField(field(one), 'typed in orders r1');
    turn(one);
    assert.equal(one.recordOnItsWay, true, 'the values before are read, not written');
    await one.saveAll();
    await settle();
    assert.deepEqual(asked(one), [`record.load ${id} ${collection}`]);
    await answer(one, 'record.load');
    shows(one, id, collection);
    if (mode === 'view') return;
    if (mode === 'auto') one.editGroup('s', 'g');
    one.changeField(field(one), 'typed here');
    if (mode === 'auto') one.saveGroup(); else one.saveAll();
    await settle();
    const {values, ...sent} = one.sent.at(-1);
    assert.deepEqual([sent.id, sent.collection, values], [id, collection, {name: 'typed here'}]);
  });

  for (const [given, reply] of Object.entries({applied: undefined, 'a conflict': {answer: 'conflict', revision: 'x'}, 'a refusal': {answer: 'refused', message: 'no', errors: {name: 'no'}}}))
    test(`${what}: the save on its way stays with the record before, ${given} is not drawn and closes nothing`, async () => {
      const one = await card('edit');
      one.changeField(field(one), 'sent');
      one.saveAll();
      await settle();
      assert.deepEqual(asked(one), ['record.save r1 orders']);
      turn(one);
      await settle();
      await answer(one, 'record.load');
      one.changeField(field(one), 'typed here');
      await answer(one, 'record.save', reply);
      assert.deepEqual([Object.fromEntries(one.changed), one.unsavedFields, one.fieldValues().get(OTHER[collection])], [{name: 'typed here'}, 1, 1]);
      assert.deepEqual([one.revision, one.errors.size, one.conflict, one.getAttribute('data-state')], [`${collection}-${id}-1`, 0, null, 'ready']);
      assert.deepEqual(asked(one, /save|load/u), ['record.save r1 orders', `record.load ${id} ${collection}`]);
    });

  test(`${what}: a read of the record before that comes late is not drawn`, async () => {
    const one = await card('auto', {unread: true});
    turn(one);
    await settle();
    await answer(one, 'record.load', {answer: 'applied', record: record('r1', 'orders')});
    assert.equal(one.record, null);
    await answer(one, 'record.load');
    shows(one, id, collection);
  });

  test(`${what}: a short field's save and its window are of the record before`, async () => {
    const one = await card();
    one.quick = {key: 'name', section: 's', group: 'g'};
    one.changeField(field(one), 'short');
    one.saveQuick();
    await settle();
    assert.deepEqual(asked(one, /save/u), ['group.save r1 orders']);
    turn(one);
    assert.equal(one.quick, null);
    await settle();
    await answer(one, 'record.load');
    await answer(one, 'group.save');
    shows(one, id, collection);
  });

  test(`${what}: a file on its way is not put into it`, async () => {
    const one = await card('edit');
    one.startFieldUpload(field(one, 'doc'), [{name: 'a.txt', file: {name: 'a.txt'}}]);
    await settle();
    turn(one);
    await settle();
    await answer(one, 'record.load');
    await answer(one, 'field.upload', {answer: 'applied', file: {value: 'f1'}});
    shows(one, id, collection);
  });

  test(`${what}: a create on its way is its own, the form of the new one is empty`, async () => {
    if (id === 'r2') return;
    const one = await card('create');
    one.changeField(field(one), 'typed in orders');
    turn(one);
    await one.saveAll();
    await settle();
    assert.deepEqual(one.sent.map(({intent, id: at, collection: of}) => [intent, at, of]), [['record.load', null, 'products']]);
    await answer(one, 'record.load');
    assert.equal(one.unsavedFields, 0);
    one.changeField(field(one), 'typed in products');
    one.saveAll();
    await settle();
    assert.deepEqual([one.sent.at(-1).intent, one.sent.at(-1).collection, one.sent.at(-1).values], ['record.create', 'products', {name: 'typed in products'}]);
  });

  test(`${what}: the history goes, a page of it that comes late is not drawn`, async () => {
    const one = await card();
    one.openHistory();
    await settle();
    turn(one);
    assert.deepEqual([one.historyOpen, one.historyFeed], [false, null]);
    await settle();
    await answer(one, 'record.load');
    const {historyFeed} = one;
    await assert.doesNotReject(answer(one, 'record.history', {answer: 'applied', events: [{id: 'e1'}]}));
    assert.equal(one.historyFeed, historyFeed);
    one.openHistory();
    await settle();
    assert.equal(asked(one, /history/u).at(-1), `record.history ${id} ${collection}`);
  });

  test(`${what}: a record that keeps no history says nothing of the next one`, async () => {
    const one = await card();
    one.openHistory();
    await settle();
    await answer(one, 'record.history', {answer: 'unavailable', reason: 'not-offered'});
    assert.equal(one.historyOffered, false);
    turn(one);
    await settle();
    await answer(one, 'record.load');
    assert.equal(one.historyOffered, true);
  });

  test(`${what}: a neighbour asked for the record before does not turn the card`, async () => {
    const one = await card();
    const step = one.step('next');
    await settle();
    turn(one);
    await settle();
    await answer(one, 'record.neighbours', {answer: 'applied', next: {record_id: 'r7'}});
    await step;
    assert.equal(one.recordId, id);
    await answer(one, 'record.load');
    shows(one, id, collection);
  });

  test(`${what}: what was sent to make the record before is not drawn over the next`, async () => {
    const one = await card('create');
    one.changeField(field(one), 'sent to orders');
    one.saveAll();
    await settle();
    await answer(one, 'record.create', {answer: 'applied', record_id: 'r1'});
    assert.equal(one.sentValues?.get('name'), 'sent to orders');
    turn(one);
    assert.equal(one.sentValues, null);
  });
}

test('an arrangement of one collection answered late does not become the arrangement of the other', async () => {
  const one = await card('auto', {capabilities: ['view-settings']});
  one.startConfiguringView();
  one.view = {...one.view, layers: {personal: {revision: 'o1', view: {}}}};
  one.layerDraft = {labels: {name: 'Orders'}};
  one._saveViewNow();
  await settle();
  assert.deepEqual(asked(one, /view/u), ['view.save  orders']);
  one.setAttribute('collection', 'products');
  await settle();
  await answer(one, 'record.load');
  const view = JSON.stringify(one.view);
  await answer(one, 'view.save', {answer: 'applied', revision: 'o2'});
  assert.equal(JSON.stringify(one.view), view);
});

// The page names the record first and its collection a moment later: the read without the
// collection is not the record's.
for (const [what, before] of Object.entries({
  'its first read on the way': async (one) => one,
  'a read that failed': async (one) => { await answer(one, 'record.load', {answer: 'refused', reason: 'collection_unknown'}); return one; },
  'another record-id on the way': async (one) => { await answer(one, 'record.load', {answer: 'applied', record: {...record('r1'), collection: undefined}}); one.setAttribute('record-id', 'r2'); await settle(); return one; },
})) test(`a collection named for the first time over ${what}: the record is read in it`, async () => {
  const one = await before(await card('edit', {collection: '', unread: true}));
  const {recordId} = one;
  one.setAttribute('collection', 'orders');
  await settle();
  assert.equal(asked(one).at(-1), `record.load ${recordId} orders`);
  while (one.waits['record.load'].length > 1) await answer(one, 'record.load', {answer: 'applied', record: record('of nowhere')});
  assert.equal(one.recordOnItsWay || !one.record, true, 'the read without a collection is not drawn');
  await answer(one, 'record.load');
  shows(one, recordId, 'orders');
});

test('a collection named for the first time over a record that is here reads nothing, as before', async () => {
  const one = await card('edit', {collection: '', unread: true});
  await answer(one, 'record.load', {answer: 'applied', record: {...record('r1'), collection: undefined}});
  one.changeField(field(one), 'typed');
  one.setAttribute('collection', 'orders');
  await settle();
  assert.deepEqual([asked(one).length, one.unsavedFields], [1, 1]);
});
