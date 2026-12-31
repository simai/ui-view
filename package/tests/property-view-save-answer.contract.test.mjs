import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {warnOfAnswer} from '../src/smart/view-common/answer-warning.js';
import {fieldConditions} from '../src/smart/view-properties/js/conditions.js';

// What a save of the record card is told, and where the card says it: beside
// Save, where a conflict stands, never in the line over the record, which is
// out of sight under a long form. Looked at in a browser:
// tests/browser/property-view-save-answer.browser.mjs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, 'src/smart/view-properties', path), 'utf8');
const source = read('index.js');
const template = read('js/templates/default.js');
const method = (head) => {
  const at = source.indexOf(`\n    ${head} {\n`);
  assert.ok(at >= 0, head);
  return source.slice(at + 1, source.indexOf('\n    }\n', at) + 6);
};
const WORDS = {saveFailedText: 'The save failed', stateLoadFailed: 'The record could not be read', stateUnavailable: 'The record is unavailable',
  deleteFailedText: 'The delete failed', viewSaveFailedText: 'The view could not be saved'};
const setState = ['_setState(state, message = "", {cause = ""} = {})', '_setState(state, message = "")'].find((head) => source.includes(`\n    ${head} {\n`));
// The card's own save, over a card without a page.
const Card = new Function('warnOfAnswer', 'pageText', 'copy', 'CustomEvent', 'fieldConditions', 'PROPERTY_VIEW_TEXT', 'VIEW_REFUSALS', `return class {
${['async saveGroup({confirm = null} = {})', 'async saveAll({confirm = null} = {})', setState,
    'async _raise(intent, payload, {stale = () => false} = {})', '_askedToConfirm(answer)', '_saveKind()', '_refusedForReason(answer)', '_cancelled(answer)', '_deleteAnswered(answer)', '_hostWords(answer)',
    'async startFieldUpload(field, items)', 'getFieldUploads(field)', 'async _viewProfileIntent(intent, payload)', 'selectViewProfile(id)', 'async _readView(id, {asked = false} = {})',
    'viewRefusalText(answer, fallback = this.viewDeniedText)',
    '_takeRefusal(answer)', 'visible(entries, {conditions = true} = {})', 'fieldValues()', 'get errorList()',
    ...(source.includes('asDrawn(field) {') ? ['get sentValues()', 'asDrawn(field)'] : []),
    ...(source.includes('_saveUnanswered(answer) {') ? ['_saveUnanswered(answer)'] : []),
    ...(source.includes('_fieldsOnScreen() {') ? ['_fieldsOnScreen()'] : []),
    ...(source.includes('_saidElsewhere({key, label, message}) {') ? ['_saidElsewhere({key, label, message})'] : [])].map(method).join('\n')}
}`)(warnOfAnswer, (_pack, key) => WORDS[key] ?? key, structuredClone, class { constructor(type, init) { Object.assign(this, {type}, init); } }, fieldConditions, {}, {});

const FIELDS = [{key: 'name', label: 'Name', value: 'a'}, {key: 'kind', label: 'Kind', value: 'x'},
  {key: 'hid', label: 'Hidden', when: {visible: {field: 'kind', op: 'eq', value: 'y'}}}, {key: 'away', label: 'Away', hidden: true}, {key: 'seldom', label: 'Seldom', rare: true}];
function card(answer, {group = false, sections = [{key: 's', groups: [{key: 'g', fields: FIELDS}]}], ...own} = {}) {
  const attributes = new Map();
  const events = [];
  return Object.assign(new Card(), {_settleSave() {},
    events, attributes, sections, unplaced: [], showRare: false, selectedSection: 's', sectionsFeed: false,
    openAll: !group, editing: group ? {section: 's', group: 'g'} : null, quick: null, mode: 'edit', recordId: 'r1', collection: 'c',
    record: {revision: '1'}, changed: new Map([['name', 'b']]), errors: new Map(), uploads: new Map(), _filesComing: [], _sendImagesAgain() {}, _chosenHere: () => null, _fileSettled() {}, inputErrors: new Map(), get heldErrors() { return this.inputErrors; }, conflict: null, message: '',
    epoch: 0, isConnected: true, saveKeys: {pending: () => false, releases: 0}, _focusSaveAgain() {}, reasonOpen: false,
    conflictText: 'The record changed; read it again',
    hostPort: {raise: async () => { if (answer instanceof Error) throw answer; return answer; }},
    setAttribute: (name, value) => attributes.set(name, value), getAttribute: (name) => attributes.get(name) ?? null,
    dispatchEvent: (event) => events.push(event), requestComponentUpdate() {}, _askFields() {}, _sayTyped() {}, _typedNow: () => null, _missingRequired: () => new Map(),
    _savedValues: () => ({name: 'b'}), _checkReason: () => true, _reasonPayload: () => ({}), _formOf: () => null,
    _withClientKey: (_intent, payload) => ({payload, clientKey: null}), _raiseSave(...rest) { return this._raise(...rest); },
    _rereadAfterConflict: async () => {}, _showReasonError(words) { this.reasonError = words; }, ...own,
  });
}
const save = (one) => (one.openAll ? one.saveAll() : one.saveGroup());

for (const group of [false, true]) {
  const what = group ? 'a group in place' : 'the whole form';
  test(`${what}: a save nobody answered is said beside Save, not over the record`, async () => {
    for (const [answer, words] of [[{answer: 'unavailable'}, 'The save failed'], [{answer: 'unavailable', message: 'The server did not answer'}, 'The server did not answer'],
      [new TypeError('Failed to fetch'), 'The save failed']]) {
      const one = card(answer, {group});
      await save(one);
      assert.equal(one.conflict, words);
      assert.equal(one.message, '', 'the line over the record stays empty: said once');
      assert.equal(one.attributes.get('data-state'), 'error');
      assert.equal(one.events.at(-1).detail.message, words, 'the state event says it as before');
      assert.deepEqual([...one.changed], [['name', 'b']], 'the entries stay');
    }
  });

  test(`${what}: the next answer takes the words away`, async () => {
    const digest = {answer: 'refused', reason: 'confirm_required', confirm: {digest: 'd', summary: 'Sure?'}};
    for (const answer of [digest, {answer: 'refused', reason: 'reason_required'}]) {
      const one = card(answer, {group, conflict: 'The server did not answer', reasonOffered: true});
      await save(one);
      assert.equal(one.conflict, null, answer.reason);
    }
  });
}

// What a broken call throws is the page's to know and no sentence for a person.
test('a host that throws: the card says its own words, the state event carries the cause', async () => {
  const broken = new TypeError('Failed to fetch');
  const words = (one) => [one.conflict, one.message, ...one.events.map((event) => event.detail.message)].join(' | ');
  const cause = (one) => one.events.map((event) => event.detail.cause).filter(Boolean);
  for (const group of [false, true]) {
    const one = card(broken, {group});
    const answer = await save(one);
    assert.doesNotMatch(words(one), /fetch|host-threw/u);
    assert.deepEqual(cause(one), ['Failed to fetch']);
    assert.deepEqual([answer.answer, answer.reason, answer.cause], ['unavailable', 'host-threw', 'Failed to fetch']);
  }
  const own = {uploads: new Map(), viewProfile: 'a', viewProfiles: [{id: 'a'}, {id: 'b'}], viewDeniedText: 'No right to it'};
  const cut = card(broken, own);
  cut._deleteAnswered(await cut._raise('record.delete', {}));
  assert.equal(cut.message, 'The delete failed');
  const refused = card(null, own);
  refused._deleteAnswered({answer: 'refused', message: 'Closed by the accountant'});
  assert.equal(refused.message, 'Closed by the accountant');
  for (const [act, said] of [[(one) => one.selectViewProfile('b'), 'The record could not be read'], [(one) => one._viewProfileIntent('view.rename', {}), 'The view could not be saved']]) {
    const one = card(broken, own);
    await act(one);
    assert.equal(one.message, said);
    const closed = card({answer: 'refused'}, own);
    await act(closed);
    assert.equal(closed.message, 'No right to it', 'a refusal says what it said');
  }
  const file = card(broken, {...own, uploads: new Map()});
  await file.startFieldUpload({key: 'doc'}, [{name: 'a.pdf'}]);
  assert.deepEqual(file.uploads.get('doc').map((one) => [one.state, one.errorMessage]), [['error', '']], '«Не загрузился», the list\'s own word');
});

test('a record that could not be read for a broken call: the card\'s words, the cause to the page', () => {
  const load = method('async load(reason = "requested")');
  assert.match(load, /answer\.reason === "host-threw" \? "stateLoadFailed" : "stateUnavailable"/u);
  assert.match(load, /sfEmit\("failed", \{reason: String\(answer\.reason \?\? ""\), message: String\(answer\.message \?\? answer\.cause \?\? ""\)\}\)/u);
  assert.match(load, /text: answer\.message \|\| ""/u, 'the error state says its own words');
});

const refusal = async (errors, {message, ...own} = {}) => {
  const one = card({answer: 'refused', errors, ...(message ? {message} : {})}, own);
  await save(one);
  return {at: [...one.errors.keys()], said: one.conflict};
};

test('a refusal of a field that is not drawn is said beside Save, after the host\'s own words', async () => {
  for (const group of [false, true]) {
    for (const key of ['hid', 'away', 'seldom', 'stranger']) {
      assert.deepEqual(await refusal({[key]: 'Not this one'}, {group}), {at: [], said: 'Not this one'}, key);
      assert.deepEqual(await refusal({[key]: 'Not this one'}, {group, message: 'Not saved.'}), {at: [], said: 'Not saved. Not this one'}, key);
    }
    assert.deepEqual(await refusal({name: 'Too short', hid: 'Not this one'}, {group}), {at: ['name'], said: 'Not this one'});
  }
});

test('a refusal with a message and no field: group.save says it beside Save as record.save does, the entry stays', async () => {
  for (const more of [{}, {errors: {}}, {reason: 'locked'}]) {
    const [whole, group] = [false, true].map((own) => card({answer: 'refused', message: 'The period is closed', ...more}, {group: own}));
    for (const one of [whole, group]) {
      await save(one);
      assert.equal(one.conflict, 'The period is closed');
      assert.equal(one.errors.size, 0);
      assert.deepEqual([...one.changed], [['name', 'b']]);
    }
    assert.ok(group.editing, 'the group stays open');
  }
  // A group sf-form draws says it in the card's foot: the form has no place for it.
  assert.match(template, /const conflict = context\.editing && context\.formEdit && context\.conflict;/u);
});

test('what a drawn field says is not said twice', async () => {
  assert.deepEqual(await refusal({name: 'Too short'}, {message: 'Not saved.'}), {at: ['name'], said: null});
  assert.deepEqual(await refusal({}, {message: 'Not saved.'}), {at: [], said: 'Not saved.'});
  const shown = [{key: 's', groups: [{key: 'g', fields: FIELDS.map((field) => (field.key === 'kind' ? {...field, value: 'y'} : field))}]}];
  assert.deepEqual(await refusal({hid: 'Not this one'}, {sections: shown}), {at: ['hid'], said: null}, 'its condition holds: drawn');
});

test('a field of a section that is not open: named beside Save, and at the field when the section opens', async () => {
  const sections = [{key: 's', groups: [{key: 'g', fields: FIELDS}]}, {key: 't', groups: [{key: 'h', fields: [{key: 'far', label: 'Far'}, {key: 'farther', label: 'Farther'}]}]}];
  assert.deepEqual(await refusal({far: 'Too long'}, {sections}), {at: ['far'], said: 'Far: Too long'});
  assert.deepEqual(await refusal({far: 'Too long'}, {sections, sectionsFeed: true}), {at: ['far'], said: null}, 'every section drawn');
  assert.deepEqual(await refusal({far: 'Too long', farther: 'Too far'}, {sections}), {at: ['far', 'farther'], said: null}, 'the summary lists them');
});

test('both bars and the one-value window draw that place, as an alert', () => {
  assert.equal(template.match(/sf-property-view-conflict color-error" role="alert">\$\{context\.conflict\}/gu)?.length, 3);
  assert.match(template, /const conflict = open && !error \? context\.conflict : null;/u);
});

test('the version: sf-view-properties 1.40.3 (patch), journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.40.3')?.kind, 'patch');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.40.2' && one.to === '1.40.3'));
  }
});

test('the version: sf-view-properties 1.40.4 (patch), journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.40.4')?.kind, 'patch');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.40.3' && one.to === '1.40.4'));
  }
});

test('the version: sf-view-properties 1.41.0 (minor), journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.41.0')?.kind, 'minor');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.40.4' && one.to === '1.41.0'));
  }
});

test('a refusal for the reason: under the reason\'s field, or beside Save where the host announces none', async () => {
  for (const group of [false, true]) {
    for (const [reason, own] of [['reason_required', 'reasonRequiredText'], ['reason_invalid', 'reasonInvalidText']]) {
      for (const message of ['Say why', '']) {
        const answer = {answer: 'refused', reason, ...(message ? {message} : {})};
        const none = card(answer, {group, reasonOffered: false});
        await save(none);
        assert.equal(none.conflict, message || own, 'on screen beside Save');
        assert.equal(none.reasonError, undefined, 'no field is opened that is not drawn');
        assert.deepEqual([...none.changed], [['name', 'b']], 'the entry stays');
        const asked = card(answer, {group, reasonOffered: true});
        await save(asked);
        assert.deepEqual([asked.conflict, asked.reasonError], [null, message || own]);
      }
    }
  }
});

test('the version: sf-view-properties 1.41.2 (patch), journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.41.2')?.kind, 'patch');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.41.1' && one.to === '1.41.2'));
  }
});

test('the words beside Save come on screen, not away from the wrong field in focus', () => {
  const Shown = new Function(`return class {\n${method('_showSaveWords()')}\n}`)();
  const seen = [];
  const bar = {scrollIntoView: (how) => seen.push(['bar', how.block])};
  const at = ({focused = false, inBar = true, errors = 0, panel = false}) => {
    seen.length = 0;
    const line = {closest: (what) => (inBar && what === '.sf-property-view-actions' ? bar : null), scrollIntoView: (how) => seen.push(['line', how.block])};
    const root = {querySelector: (what) => (what === '[data-field] :focus' ? (focused ? {} : null) : what === '.sf-property-view-conflict' ? line : null)};
    const one = Object.assign(new Shown(), {panel, errors: new Map(Array.from({length: errors}, (_, n) => [n, ''])), panelContent: () => root, querySelector: panel ? () => null : root.querySelector});
    one._showSaveWords();
    return seen.map((step) => step.join(' ')).join();
  };
  assert.equal(at({}), 'bar nearest');
  assert.equal(at({panel: true}), 'bar nearest');
  assert.equal(at({inBar: false}), 'line nearest', 'over sf-form, with no bar of the card');
  assert.equal(at({errors: 1, focused: true}), '', 'the wrong field keeps the screen');
  assert.equal(at({errors: 1}), 'bar nearest', 'a field that is not drawn has no focus');
  assert.equal(at({focused: true}), 'bar nearest', 'a person still in a field reads the words of the save');
  assert.match(source, /this\.conflict !== this\._wordsShown/u, 'new words alone, not every draw');
});
