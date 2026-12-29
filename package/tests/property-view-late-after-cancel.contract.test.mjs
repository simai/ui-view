import assert from 'node:assert/strict';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';

// A value said after «Отмена» (desk note N1 to sf-view-properties 1.47.12, closed by 1.47.14):
// a control speaks as it loses the focus or leaves the page, and what it said became an
// unsaved entry of the same record. The three ways to cancel: a group, a short field's
// window, a card open all at once.
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, document: page, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const draw = fromSource('src/smart/view-properties/js/field-value.js', 'renderFieldValue', {renderSetField: () => null, isRowChoice: () => false,
  renderEditField: (field, value, host) => ({say: (next) => host.setFieldValue(field, next), refuse: (words) => host.setFieldError(field, words), choose: (items) => host.startFieldUpload(field, items)})});
const forEntries = fromSource('src/smart/view-properties/js/templates/default.js', 'forEntries');
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };
const record = () => ({record_id: 'r1', revision: '1', actions: ['record.edit'],
  sections: [{key: 's', groups: [{key: 'g', fields: [{key: 'name', value: 'A name'}, {key: 'note', value: 'A note'}, {key: 'doc', type: 'file', value: null}]}]}]});

function card(mode) {
  const one = new Card();
  one.contains = () => true;
  one.whenRendered = () => {};
  one.setAttribute('mode', mode);
  one.setAttribute('record-id', 'r1');
  Object.assign(one, {record: record(), sections: record().sections, uploading: []});
  one.hostPort = {version: '1.25.0', capabilities: ['field-upload'], raise: () => new Promise((next) => { one.uploading.push(next); })};
  // The control of a field, drawn with the entries of now.
  one.control = (key) => draw({component: one, changed: one.changed, canUploadFiles: true}, forEntries({entrySeat: one.entrySeat}, one.fieldAt(key).field), true);
  const drawn = one.control;
  // The drawn value, with or without the ids of its long lists beside it.
  one.control = (key) => { const made = drawn(key); return made.values ? made.values[0] : made; };
  return one;
}
const WAYS = {
  'a group': ['auto', (one) => one.editGroup('s', 'g')],
  'a short field': ['auto', (one, key = 'name') => { Object.defineProperty(one, 'quickEdit', {value: true, configurable: true}); assert.equal(one.startQuick('s', 'g', key), true); }],
  'a card open all at once': ['edit', () => {}],
};
const clean = (one, words) => assert.deepEqual([Object.fromEntries(one.changed), one.inputErrors.size, one.unsavedFields], [{}, 0, 0], words);

for (const [way, [mode, open]] of Object.entries(WAYS)) {
  test(`${way}: what a control says after «Отмена» is no entry, neither of the record nor of the next edit`, async () => {
    const one = card(mode);
    open(one);
    const late = one.control('name');
    late.say('typed');
    assert.equal(one.changed.get('name'), 'typed');
    one.cancelEdit();
    late.say('said late');
    late.refuse('Fill the whole field');
    clean(one, 'the record');
    open(one);
    late.say('said later still');
    late.refuse('Fill the whole field');
    clean(one, 'the next edit of the field');
    one.control('name').say('typed here');
    late.say('and later');
    assert.deepEqual(Object.fromEntries(one.changed), {name: 'typed here'});
  });

  test(`${way}: the edit begun after it keeps its entries and its file on the way`, async () => {
    const one = card(mode);
    open(one);
    const late = one.control('name');
    late.choose([{name: 'gone.pdf'}]);
    await settle();
    one.cancelEdit();
    if (way === 'a short field') open(one, 'doc');
    else {
      open(one);
      one.control('note').say('Another note');
    }
    one.control('doc').choose([{name: 'kept.pdf'}]);
    await settle();
    assert.equal(one.uploading.length, 2);
    late.say('said late');
    one.uploading[0]({answer: 'applied', file: {value: 'gone'}});
    one.uploading[1]({answer: 'applied', file: {value: 'kept'}});
    await settle();
    assert.deepEqual(Object.fromEntries(one.changed), {...(way === 'a short field' ? {} : {note: 'Another note'}), doc: [{value: 'kept'}]});
  });
}
