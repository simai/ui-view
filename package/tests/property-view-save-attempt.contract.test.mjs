import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';

// The attempt of a save (simai.property-view-port 1.24.0; Larena T-039): one
// press of Save or Create is one attempt, 32 lowercase hex digits, sent on
// record.create, record.save and group.save. The same values pressed again
// while the outcome is unknown reuse it; an answer that says what happened, or
// any change of what is sent, makes the next one new. The life cycle runs here
// on js/attempt.js itself; the wiring is read from index.js.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const view = read('src/smart/view-properties/index.js');
const {ATTEMPT_INTENTS, ATTEMPT_PATTERN, SaveAttempts, attemptFingerprint, newAttemptId} = await import(
  pathToFileURL(resolve(root, 'src/smart/view-properties/js/attempt.js')).href);

const group = (values, extra = {}) => ({record_id: 'r-1', collection: 'clients', section: 'main', group: 'about', values, revision: '8', ...extra});
const record = (values, extra = {}) => ({record_id: 'r-1', collection: 'clients', values, revision: '8', ...extra});
const create = (values) => ({collection: 'clients', values});

test('an attempt is 32 lowercase hex digits from the random source', () => {
  const ids = new Set();
  for (let index = 0; index < 200; index += 1) {
    const id = newAttemptId();
    assert.match(id, ATTEMPT_PATTERN);
    assert.match(id, /^[0-9a-f]{32}$/u);
    ids.add(id);
  }
  assert.equal(ids.size, 200);
  assert.deepEqual([...ATTEMPT_INTENTS], ['record.create', 'record.save', 'group.save']);
  assert.throws(() => newAttemptId(null), /getRandomValues/u);
  // The bytes are the random source's, printed in order.
  const fixed = {getRandomValues: (bytes) => bytes.fill(171)};
  assert.equal(newAttemptId(fixed), 'ab'.repeat(16));
});

for (const [intent, payload] of [['record.create', create], ['record.save', record], ['group.save', group]]) {
  test(`${intent}: the same values after a lost answer are the same attempt`, () => {
    const attempts = new SaveAttempts();
    const first = attempts.take(intent, payload({title: 'A'}));
    // The host threw, answered unavailable, or the answer was dropped as late.
    attempts.settle(first, {answer: 'unavailable', reason: 'host-threw'});
    assert.equal(attempts.take(intent, payload({title: 'A'})), first);
    attempts.settle(first, null);
    assert.equal(attempts.take(intent, payload({title: 'A'})), first);
    attempts.settle(first, {answer: 'unavailable', reason: 'network'});
    assert.equal(attempts.take(intent, payload({title: 'A'})), first);
  });

  test(`${intent}: changed values are a new attempt`, () => {
    const attempts = new SaveAttempts();
    const first = attempts.take(intent, payload({title: 'A'}));
    attempts.settle(first, {answer: 'unavailable'});
    const second = attempts.take(intent, payload({title: 'B'}));
    assert.notEqual(second, first);
    assert.match(second, ATTEMPT_PATTERN);
    // forget() is what a change of a value calls: A -> B -> A is new too.
    attempts.forget();
    assert.notEqual(attempts.take(intent, payload({title: 'B'})), second);
  });

  test(`${intent}: an answer that says what happened ends the attempt`, () => {
    for (const answer of ['applied', 'conflict', 'refused']) {
      const attempts = new SaveAttempts();
      const first = attempts.take(intent, payload({title: 'A'}));
      attempts.settle(first, {answer});
      assert.equal(attempts.open, null, answer);
      assert.notEqual(attempts.take(intent, payload({title: 'A'})), first, answer);
    }
  });
}

test('the order of keys is not a change; the place, the intent and the reason are', () => {
  assert.equal(attemptFingerprint('group.save', group({a: 1, b: {c: 2, d: 3}})), attemptFingerprint('group.save', group({b: {d: 3, c: 2}, a: 1})));
  assert.notEqual(attemptFingerprint('group.save', group({a: 1})), attemptFingerprint('group.save', group({a: 1}, {group: 'terms'})));
  assert.notEqual(attemptFingerprint('group.save', group({a: 1})), attemptFingerprint('group.save', group({a: 1}, {record_id: 'r-2'})));
  assert.notEqual(attemptFingerprint('record.save', record({a: 1})), attemptFingerprint('record.save', record({a: 1}, {reason: 'договор'})));
  assert.notEqual(attemptFingerprint('record.save', record({a: 1})), attemptFingerprint('group.save', record({a: 1})));
});

test('the revision and the confirmation do not identify an attempt', () => {
  const attempts = new SaveAttempts();
  const first = attempts.take('record.save', record({title: 'A'}));
  attempts.settle(first, {answer: 'unavailable'});
  assert.equal(attempts.take('record.save', record({title: 'A'}, {revision: '9', confirm: 'digest-1'})), first);
  assert.equal(attemptFingerprint('record.save', record({a: 1}, {attempt: 'x'})), attemptFingerprint('record.save', record({a: 1})));
});

test('an answer to another attempt leaves the open one', () => {
  const attempts = new SaveAttempts();
  const first = attempts.take('group.save', group({title: 'A'}));
  attempts.settle('0'.repeat(32), {answer: 'applied'});
  assert.equal(attempts.open, first);
});

test('the card sends the attempt on the three saves, from port 1.24.0 only', () => {
  assert.match(view, /import \{SaveAttempts\} from "\.\/js\/attempt\.js";/u);
  assert.match(view, /const SUPPORTED_PORT_VERSIONS = \[[^\]]*"1\.23\.0", "1\.24\.0"\];/u);
  const helper = view.slice(view.indexOf('    _withAttempt(intent, payload) {'), view.indexOf('    async saveGroup('));
  assert.match(helper, /if \(!versionAtLeast\(this\.hostPort\?\.version, "1\.24\.0"\)\) return \{payload, attempt: null\};/u);
  assert.match(helper, /return \{payload: \{\.\.\.payload, attempt\}, attempt\};/u);
  const saveGroup = view.slice(view.indexOf('    async saveGroup('), view.indexOf('    async saveAll('));
  assert.match(saveGroup, /this\._withAttempt\("group\.save", \{/u);
  assert.match(saveGroup, /await this\._raise\("group\.save", payload,[^\n]*\n\s+if \(attempt\) this\.saveAttempts\.settle\(attempt, answer\);/u);
  const saveAll = view.slice(view.indexOf('    async saveAll('), view.indexOf('    _askedToConfirm('));
  assert.match(saveAll, /const intent = creating \? "record\.create" : "record\.save";/u);
  assert.match(saveAll, /await this\._raise\(intent, payload,[^\n]*\n\s+if \(attempt\) this\.saveAttempts\.settle\(attempt, answer\);/u);
  const change = view.slice(view.indexOf('    changeField(field, value) {'), view.indexOf('    _clearInputs() {'));
  assert.match(change, /this\.saveAttempts\.forget\(\);/u);
});

test('the manifest and the component accept 1.24.0', () => {
  const component = JSON.parse(read('src/smart/view-properties/component.json'));
  const manifest = JSON.parse(read('src/smart/view-properties/smart.manifest.json'));
  assert.ok(component['x-port'].supports.includes('1.24.0'));
  assert.ok(manifest.composition.declarative.host_port.supported_versions.includes('1.24.0'));
  assert.ok(manifest.provenance.source_artifacts.some(({path}) => path === 'src/smart/view-properties/js/attempt.js'));
});
