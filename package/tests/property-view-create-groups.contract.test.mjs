import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {warnOfAnswer} from '../src/smart/view-common/answer-warning.js';

// A record made in the card by a host that reads by group (group-load): every
// group of the section on screen is filled without the card being opened again
// (Larena: some stayed grey bars). record-id begins a read of the record, the
// answer of record.create marked every group as read, and the read's answer
// carries one group. By real presses:
// tests/browser/property-view-create-groups.browser.mjs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, 'src/smart/view-properties', path), 'utf8');
const source = read('index.js');
const method = (head) => {
  const at = source.indexOf(`\n    ${head} {\n`);
  assert.ok(at >= 0, head);
  return source.slice(at + 1, source.indexOf('\n    }\n', at) + 6);
};
const setState = ['_setState(state, message = "", {cause = ""} = {})', '_setState(state, message = "")'].find((head) => source.includes(`\n    ${head} {\n`));
const notRead = source.match(/^const groupNotRead = [\s\S]*?;$/mu)[0];
const Card = new Function('warnOfAnswer', 'pageText', 'copy', 'CustomEvent', 'PROPERTY_VIEW_TEXT', `${notRead}
return class {
${['async load(reason = "requested")', '_saveKind()', 'async saveAll({confirm = null} = {})', setState, 'async _raise(intent, payload, {stale = () => false} = {})',
    'get readsByGroup()', '_takeSections(record)', '_settleRead(record, since)', '_formFollows()', '_shownGroups()', '_readShownGroups(reason = "started", {force = false} = {})',
    'async _readGroup(section, group, reason)', '_takeChangeReason(answer)'].map(method).join('\n')}
}`)(warnOfAnswer, (_pack, key) => key, structuredClone, class { constructor(type, init) { Object.assign(this, {type}, init); } }, {});

const KEYS = ['one', 'two', 'three'];
// The record as the host gives it: the named groups with fields, the others counted.
const record = (groups, revision, name = 'made') => ({record_id: 'r9', ...(revision ? {revision} : {}), sections: [{key: 's', groups: KEYS.map((key) => (groups.includes(key)
  ? {key, fields: [{key: `${key}-field`, value: name}]} : {key, fields: [], field_count: 1}))}]});
function card({created, revision = '1', capabilities = ['group-load']}) {
  const attributes = new Map([['mode', 'create']]);
  const asked = [];
  const one = Object.assign(new Card(), {
    asked, attributes, isConnected: true, epoch: 0, groupEpoch: 0, groupReads: new Map(), groupsReading: new Set(), groupsRefused: new Map(),
    sections: [{key: 's', groups: KEYS.map((key) => ({key, fields: [{key: `${key}-field`, value: 'typed'}]}))}], record: null, collection: 'c', changed: new Map([['one-field', 'typed']]),
    errors: new Map(), uploads: new Map(), _filesComing: [], _sendImagesAgain() {}, inputErrors: new Map(), get heldErrors() { return this.inputErrors; }, controlErrors: new Set(), editableLayers: [], selectedSection: 's', openAll: false, sectionsFeed: false, configuring: false,
    saveKeys: {pending: () => false, settle() {}, releases: 0}, _focusSaveAgain() {}, _settleSave() {}, _entriesSince: () => new Map(), _keepEntries() { this.changed.clear(); }, editAll: false, requestedSection: null,
    getAttribute: (name) => attributes.get(name) ?? null, dispatchEvent() {}, requestComponentUpdate() {}, sfEmit() {},
    setAttribute(name, value) { attributes.set(name, value); if (name === 'record-id') this.reading = this.load('record-id-changed'); },
    _dropEntries() {}, _askFields() {}, _sayTyped() {}, _keepStanding() {}, _leaveTyped() {}, _missingRequired: () => new Map(), _savedValues: () => ({'one-field': 'typed'}), _resetReason() {}, _clearInputs() {},
    _withClientKey: (_intent, payload) => ({payload, clientKey: null}), _wordsSince: () => [], _heldSince: () => false, _raiseSave(...rest) { return this._raise(...rest); },
    hostPort: {capabilities, raise: async (intent, payload) => {
      asked.push(payload.group === undefined ? intent : `${intent}:${payload.group}`);
      if (intent === 'record.create') return {answer: 'applied', record_id: 'r9', ...(created ? {record: created} : {})};
      await new Promise((done) => { setTimeout(done, 2); });
      if (intent === 'group.load') return {answer: 'applied', group: payload.group ?? 'one', revision, record: record([payload.group ?? 'one'], revision)};
      return {answer: 'applied', record: record(KEYS, revision)};
    }},
  });
  Object.defineProperties(one, {recordId: {get: () => attributes.get('record-id') ?? null}, mode: {get: () => attributes.get('mode')},
    revision: {get() { return this.record?.revision === undefined || this.record?.revision === null ? '' : String(this.record.revision); }}});
  return one;
}
const values = (one) => one.sections[0].groups.map((group) => group.fields.map((field) => field.value).join());
const settled = async (one) => { for (let at = 0; at < 20 && (at < 2 || one.groupsReading.size); at += 1) { await one.reading; await new Promise((done) => { setTimeout(done, 3); }); } };

test('record.create answers the whole record: its three groups are filled at once and stay, and are not read again', async () => {
  const one = card({created: record(KEYS, '1')});
  await one.saveAll();
  assert.deepEqual(values(one), ['made', 'made', 'made'], 'at once');
  await settled(one);
  assert.deepEqual(values(one), ['made', 'made', 'made'], 'after the read the new record-id began');
  assert.deepEqual(one.asked, ['record.create', 'group.load:null']);
  assert.equal(one.attributes.get('data-state'), 'ready');
});

test('record.create answers a part of the record, or none of it: the other groups are read', async () => {
  for (const [created, asked] of [[record(['two'], '1'), ['group.load:three']], [record(['one'], '1'), ['group.load:two', 'group.load:three']],
    [record([], '1'), ['group.load:two', 'group.load:three']], [{record_id: 'r9', revision: '1'}, ['group.load:two', 'group.load:three']]]) {
    const one = card({created});
    await one.saveAll();
    await settled(one);
    assert.deepEqual(values(one), ['made', 'made', 'made'], JSON.stringify(created));
    assert.deepEqual(one.asked.slice(2), asked, 'only what was not read');
  }
  const bare = card({created: null});
  await bare.saveAll();
  await settled(bare);
  assert.deepEqual(values(bare), ['made', 'made', 'made'], 'an id alone');
});

test('a record that moved on meanwhile, or came without its revision, is read again group by group', async () => {
  for (const created of [record(KEYS, '1', 'old'), record(KEYS, null, 'old')]) {
    const one = card({created, revision: '2'});
    await one.saveAll();
    await settled(one);
    assert.deepEqual(values(one), ['made', 'made', 'made']);
    assert.deepEqual(one.asked.slice(1), ['group.load:null', 'group.load:two', 'group.load:three']);
  }
});

test('another record after it takes nothing over from the one just made', async () => {
  const one = card({created: record(KEYS, '1', 'old')});
  await one.saveAll();
  one.setAttribute('record-id', 'r10');
  await settled(one);
  assert.deepEqual(values(one), ['made', 'made', 'made'], 'every group is its own');
  assert.deepEqual(one.asked.slice(-2), ['group.load:two', 'group.load:three']);
});

test('without group-load the record is read once, whole', async () => {
  const one = card({created: record(KEYS, '1'), capabilities: []});
  await one.saveAll();
  await settled(one);
  assert.deepEqual(values(one), ['made', 'made', 'made']);
  assert.deepEqual(one.asked, ['record.create', 'record.load']);
});

test('the version: sf-view-properties 1.41.1 (patch), journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.41.1')?.kind, 'patch');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.41.0' && one.to === '1.41.1'));
  }
});
