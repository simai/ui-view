import assert from 'node:assert/strict';
import {warnOfAnswer} from '../src/smart/view-common/answer-warning.js';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {sameMoment} from '../src/smart/view-common/field-validity.js';

// A save of the record card is busy until the port answers (Larena): a second
// press sends nothing, also after ten seconds and after a field was edited; the
// button is there again after a refusal and a broken connection; what was
// entered meanwhile is not lost; a host that never answers is let go of by the
// person. The delete holds the same. By real presses:
// tests/browser/property-view-save-busy.browser.mjs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, 'src/smart/view-properties', path), 'utf8');
const source = read('index.js');
const template = read('js/templates/default.js');
const {SaveKeys} = await import(pathToFileURL(resolve(root, 'src/smart/view-properties/js/client-key.js')).href);
const has = (head) => source.includes(`\n    ${head} {\n`);
const method = (head) => {
  const at = source.indexOf(`\n    ${head} {\n`);
  assert.ok(at >= 0, head);
  return source.slice(at + 1, source.indexOf('\n    }\n', at) + 6);
};
const raiseSave = ['_raiseSave(intent, payload, options)', 'async _raiseSave(intent, payload, options)'].find(has);
const NEW = ['_releaseSave()', '_entriesSince(sent, kept, answered = false, dropped = false)', '_wordsSince()', '_heldSince()', '_keepEntries(left)', '_saveLetGo(answer)', ['_saveOrWait()', 'async _saveOrWait()'].find(has),
  '_saveOnItsWay()', '_laterFields()', '_holdReason()', '_takeReason()', '_reasonValue()', '_dropLater()', '_holdLeave(way)', 'async _leaveOnAnswer(way)'];
const Card = new Function('sameMoment', 'warnOfAnswer', 'pageText', 'copy', 'CustomEvent', 'PROPERTY_VIEW_TEXT', 'versionAtLeast', 'LEAVE_AGAIN_MS', `return class {
${['async saveGroup({confirm = null} = {})', 'async saveAll({confirm = null} = {})', '_setState(state, message = "", {cause = ""} = {})',
    'async _raise(intent, payload, {stale = () => false} = {})', '_askedToConfirm(answer)', '_saveKind()', '_refusedForReason(answer)', '_cancelled(answer)', '_saveUnanswered(answer)',
    '_withClientKey(intent, payload)', raiseSave, 'changeField(field, value)', '_inDoubt(key)', '_settleSave(answer, sent)', '_dropOwn(keys)', '_clearInputs()', 'fieldAt(key)', 'get unsavedFields()',
    'cancelEdit()', '_dropEntries()', 'async answerLeave(answer)', 'async answerSwitch(answer)', '_openSwitchTarget()', 'async deleteRecord()',
    'async _raiseDelete({reason = "", confirm = null})', '_deleteAnswered(answer)', '_hostWords(answer)', ...NEW.filter((head) => head && has(head))].map(method).join('\n')}
}`)(sameMoment, warnOfAnswer, (_pack, key) => key, structuredClone, class { constructor(type, init) { Object.assign(this, {type}, init); } }, {}, () => true, 800);

const tick = () => new Promise((done) => { setImmediate(done); });
// `form`: create, whole (mode="edit"), all («Изменить всё»), group.
function card(form) {
  const attributes = new Map([['mode', form === 'create' ? 'create' : form === 'whole' ? 'edit' : 'auto'], ...(form === 'create' ? [] : [['record-id', 'r1']])]);
  const fields = ['name', 'note'].map((key) => ({key, value: ''}));
  const sections = [{key: 's', groups: [{key: 'g', fields}]}, {key: 't', groups: [{key: 'h', fields: []}]}];
  const waiting = [];
  const one = Object.assign(new Card(), {
    attributes, waiting, sent: [], events: [], closed: [], opened: [], saveKeys: new SaveKeys(), isConnected: true, epoch: 0, sections, unplaced: [],
    record: {revision: '1', actions: ['record.edit', 'record.delete'], sections}, collection: 'c', changed: new Map(), errors: new Map(), uploads: new Map(), _filesComing: [], _sendImagesAgain() {}, inputErrors: new Map(), get heldErrors() { return this.inputErrors; }, controlErrors: new Set(), askedErrors: new Map(),
    editing: form === 'group' ? {section: 's', group: 'g'} : null, quick: null, formEdit: null, editAll: form === 'all', conflict: null, confirmation: null, message: '',
    recordActions: ['record.edit', 'record.delete'], mayEdit: true, reasonRequired: false, conflictText: 'conflict', leaveAsk: null, switchAsk: null, leaving: null, _sentEntries: null, _leaveAt: 0,
    getAttribute: (name) => attributes.get(name) ?? null, dispatchEvent(event) { this.events.push(event.type); }, requestComponentUpdate() {}, _forgetGoneEntries() {}, sfEmit(name) { this.events.push(name); },
    setAttribute(name, value) { attributes.set(name, value); if (name === 'record-id') this._dropEntries(); },
    _askFields() {}, _sayTyped() {}, _keepUnsent() {}, _typedNow: () => null, _askedFields: () => [], _keepStanding() {}, _leaveTyped() { this._commitTyping(); this._askFields(); }, _missingRequired: () => new Map(), _savedValues() { return Object.fromEntries(this.changed); }, _checkReason: () => true, _reasonPayload: () => ({}),
    _resetReason() {}, _showSection() {}, _commitFocusedEntry() {}, _commitTyping() {}, _focusSaveAgain() {}, _rereadAfterConflict: async () => {}, announceSaved() {}, markSaved() {},
    _takeSections(record) { if (record?.sections) this.sections = record.sections; }, _takeRefusal(answer) { this.conflict = answer.message ?? null; }, load: async () => {},
    editGroup(section, group) { this.opened.push(group); this.editing = {section, group}; }, _focusSaveOfEdit() {},
    closePanel(reason) { this.closed.push(reason); }, _emitStep() {}, panel: false,
    hostPort: {version: '1.24.0', raise(intent, payload) {
      this.owner.sent.push({intent, ...payload});
      return new Promise((answer, fail) => { waiting.push({answer, fail}); });
    }},
  });
  one.hostPort.owner = one;
  Object.defineProperties(one, {recordId: {get: () => attributes.get('record-id') ?? null}, mode: {get: () => attributes.get('mode')},
    openAll: {get() { return this.mode === 'create' || this.mode === 'edit' || this.editAll; }}});
  return one;
}
const type = (one, key, value) => one.changeField(one.fieldAt(key).field, value);
const save = (one) => (one.openAll ? one.saveAll() : one.saveGroup());
// What the host has stored, given back.
const stored = (one, revision = '2') => {
  const {values} = one.sent.at(-1);
  const sections = [{key: 's', groups: [{key: 'g', fields: ['name', 'note'].map((key) => ({key, value: values[key] ?? ''}))}]}, {key: 't', groups: [{key: 'h', fields: []}]}];
  return {answer: 'applied', record_id: one.recordId ?? 'r9', revision, record: {revision, actions: ['record.edit'], sections}};
};
const FORMS = ['create', 'whole', 'all', 'group'];

test('a second press sends nothing until the port answers: at once, after ten seconds, after an edit', async () => {
  const clock = Date.now;
  try {
    for (const form of FORMS) {
      const one = card(form);
      type(one, 'name', 'A');
      const first = save(one);
      assert.equal(one.saveKeys.pending('', {}), true);
      assert.equal(await Promise.race([save(one), tick().then(() => 'sent')]), null, `${form}: at once`);
      Date.now = () => clock() + 11000;
      assert.equal(await Promise.race([save(one), tick().then(() => 'sent')]), null, `${form}: after ten seconds`);
      Date.now = clock;
      type(one, 'name', 'B');
      assert.equal(await Promise.race([save(one), tick().then(() => 'sent')]), null, `${form}: after an edit`);
      assert.equal(one.sent.length, 1, form);
      one.waiting[0].answer(stored(one));
      await first;
      assert.equal(one.saveKeys.pending(), false);
    }
  } finally { Date.now = clock; }
});

test('the button is there again after a refusal, an unavailable host and a broken connection', async () => {
  for (const form of FORMS) {
    for (const end of [(one) => one.answer({answer: 'refused', message: 'No'}), (one) => one.answer({answer: 'unavailable'}), (one) => one.fail(new TypeError('Failed to fetch')), (one) => one.answer({answer: 'conflict'})]) {
      const one = card(form);
      type(one, 'name', 'A');
      const first = save(one);
      end(one.waiting[0]);
      await first;
      assert.equal(one.saveKeys.pending(), false, form);
      assert.deepEqual([...one.changed], [['name', 'A']], 'the entry stays');
      save(one);
      assert.equal(one.sent.length, 2, `${form}: the next press goes`);
    }
  }
});

test('what is entered while the save is on its way is not lost with its answer', async () => {
  for (const form of FORMS) {
    // Edited again; another field; put back to what it was.
    for (const [edit, left] of [[(one) => type(one, 'name', 'AB'), {name: 'AB'}], [(one) => type(one, 'note', 'later'), {note: 'later'}], [(one) => type(one, 'name', ''), {name: ''}]]) {
      const one = card(form);
      type(one, 'name', 'A');
      const first = save(one);
      edit(one);
      one.waiting[0].answer(stored(one));
      await first;
      assert.deepEqual(Object.fromEntries(one.changed), left, form);
      assert.ok(one.openAll || one.editing, `${form}: the edit stays open with it`);
      if (form === 'create') assert.equal(one.recordId, 'r9', 'an edit of the record just made');
      save(one);
      assert.deepEqual(one.sent[1].values, left, `${form}: and the next press sends it`);
      assert.notEqual(one.sent[1].intent, 'record.create');
    }
    const plain = card(form);
    type(plain, 'name', 'A');
    const first = save(plain);
    plain.waiting[0].answer(stored(plain));
    await first;
    assert.equal(plain.changed.size, 0);
    assert.deepEqual([plain.editing, plain.editAll], [null, false], `${form}: nothing entered: as before`);
  }
});

test('a host that never answers is let go of by Cancel; its late answer does not touch what is edited then', async () => {
  for (const form of FORMS) {
    const one = card(form);
    type(one, 'name', 'A');
    const first = save(one);
    one.cancelEdit();
    assert.equal(one.saveKeys.pending(), false, form);
    if (form === 'group') one.editing = {section: 's', group: 'g'};
    if (form === 'all') one.editAll = true;
    type(one, 'name', 'C');
    one.waiting[0].answer(stored(one));
    await first;
    assert.deepEqual([...one.changed], [['name', 'C']], form);
    if (form === 'create') {
      assert.equal(one.mode, 'create', 'the record being typed in stays');
      assert.ok(one.events.includes('sf-view-properties-created'), 'the page is told of the one made');
    } else assert.equal(one.record.revision, '2', 'the record is the saved one');
  }
  const refused = card('group');
  type(refused, 'name', 'A');
  const first = save(refused);
  refused.cancelEdit();
  refused.waiting[0].fail(new Error('late'));
  await first;
  assert.deepEqual([refused.conflict, refused.getAttribute('data-state')], [null, 'ready']);
});

// The desk on simai/ui-pro 04ee4ee7, 2026-12-30: the same value typed for the second record
// was taken for the first one's, the card turned to that and the second was lost.
test('the same value typed after Cancel is of the second record; with nothing typed the record made is shown', async () => {
  for (const again of [true, false]) {
    const one = card('create');
    type(one, 'name', 'A');
    const first = save(one);
    one.cancelEdit();
    if (again) type(one, 'name', 'A');
    one.waiting[0].answer(stored(one));
    await first;
    assert.deepEqual([one.mode, one.recordId, Object.fromEntries(one.changed)], again ? ['create', null, {name: 'A'}] : ['auto', 'r9', {}]);
    assert.ok(one.events.includes('sf-view-properties-created'), 'the page is told of the one made');
  }
});

test('«Сохранить» of the questions waits for the save on its way and goes on after it', async () => {
  const leave = card('group');
  type(leave, 'name', 'A');
  save(leave);
  leave.leaveAsk = {kind: 'close', reason: 'escape'};
  const left = leave.answerLeave('save');
  await tick();
  assert.deepEqual(leave.closed, []);
  leave.waiting[0].answer(stored(leave));
  await left;
  assert.deepEqual([leave.closed, leave.sent.length], [['escape'], 1]);
  const turn = card('group');
  type(turn, 'name', 'A');
  save(turn);
  turn.switchAsk = {section: 't', group: 'h', focus: null};
  const turned = turn.answerSwitch('save');
  turn.waiting[0].answer(stored(turn));
  await turned;
  assert.deepEqual([turn.opened, turn.sent.length], [['h'], 1]);
});

test('a delete is asked once, and is there again after a refusal and a broken connection', async () => {
  const one = card('read');
  const first = one.deleteRecord();
  assert.equal(await Promise.race([one.deleteRecord(), tick().then(() => 'sent')]), false);
  assert.equal(one.sent.length, 1);
  one.waiting[0].fail(new Error('gone'));
  await first;
  assert.equal(one.message, 'deleteFailedText');
  const second = one.deleteRecord();
  assert.equal(one.sent.length, 2);
  // Another record in the card meanwhile: the answer is not its own.
  one.attributes.set('record-id', 'r2');
  one.waiting[1].answer({answer: 'applied'});
  assert.equal(await second, false);
  assert.deepEqual(one.closed, []);
});

test('every way out lets go: another record, closing, another port, the window of a value', () => {
  for (const head of ['_dropEntries()', 'endQuick(key = null)', 'cancelEdit()', 'editGroup(section, group, {focus = null} = {})', 'setHostPort(host)', 'closePanel(reason = "close", {asked = false} = {})']) {
    assert.match(method(head), /this\._releaseSave\(\);/u, head);
  }
});

test('the wait is the Framework\'s own loading, on every button that saves and on the «⋯» of a delete', () => {
  for (const action of ['data-action="save"', "data-action=\\$\\{creating \\? 'create' : 'save'\\}", 'data-action="quick-save"']) {
    assert.match(template, new RegExp(`${action}\\s+\\?loading=\\$\\{context\\.saving\\}`, 'u'), action);
  }
  assert.match(template, /\?busy=\$\{context\.saving\}\s+@sf-form-submit=/u);
  assert.match(template, /data-action="menu"\s+\?loading=\$\{context\.deleting\}/u);
});

test('the version: sf-view-properties 1.42.0 (minor), journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.42.0')?.kind, 'minor');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.41.2' && one.to === '1.42.0'));
  }
});
