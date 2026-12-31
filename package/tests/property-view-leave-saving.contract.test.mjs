import assert from 'node:assert/strict';
import {warnOfAnswer} from '../src/smart/view-common/answer-warning.js';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {sameMoment} from '../src/smart/view-common/field-validity.js';

// Leaving the record card while its save is on its way (Backend, 390×844): the
// same save already sent is not asked about, the card waits for the answer and
// closes; a refusal keeps it open and forgets the leaving; the question is about
// what was entered after the save only; a host that never answers does not lock
// the person in. By real presses:
// tests/browser/property-view-leave-saving.browser.mjs.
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
const HEADS = ['async saveGroup({confirm = null} = {})', 'async saveAll({confirm = null} = {})', '_setState(state, message = "", {cause = ""} = {})',
  'async _raise(intent, payload, {stale = () => false} = {})', '_askedToConfirm(answer)', '_saveKind()', '_refusedForReason(answer)', '_cancelled(answer)', '_hostWords(answer)', '_saveUnanswered(answer)',
  '_withClientKey(intent, payload)', '_raiseSave(intent, payload, options)', 'changeField(field, value)', '_inDoubt(key)', '_settleSave(answer, sent)', '_dropOwn(keys)', '_clearInputs()', 'fieldAt(key)', 'get unsavedFields()',
  'cancelEdit()', '_dropEntries()', 'async answerLeave(answer)', 'async answerSwitch(answer)', '_openSwitchTarget()', '_releaseSave()', '_entriesSince(sent, kept, answered = false, dropped = false)', '_wordsSince()', '_heldSince()',
  '_keepEntries(left)', '_saveLetGo(answer)', '_saveOrWait()', 'async _saveOrWait()', 'step(direction)', 'editGroup(section, group, {focus = null} = {})',
  'closePanel(reason = "close", {asked = false} = {})', 'startQuick(section, group, key)', 'endQuick(key = null)', 'async saveQuick({confirm = null} = {})',
  'get panelOpen()', 'syncPanelOpen()', 'setHostPort(host)', '_saveOnItsWay()', '_laterFields()', '_holdReason()', '_takeReason()', '_dropLater()', '_askLeave(ask)', 'async _withdrawAsk(name)',
  '_holdLeave(way)', 'async _leaveOnAnswer(way)', 'holdQuick(key, reason)', '_leaveFor(id, go)'];
const Card = new Function('sameMoment', 'warnOfAnswer', 'pageText', 'copy', 'CustomEvent', 'PROPERTY_VIEW_TEXT', 'versionAtLeast', 'LEAVE_AGAIN_MS', 'SUPPORTED_PORT_VERSIONS', `return class {
${HEADS.filter(has).map(method).join('\n')}
}`)(sameMoment, warnOfAnswer, (_pack, key) => key, structuredClone, class { constructor(name, init) { Object.assign(this, {type: name}, init); } }, {}, () => true, 800, ['1.24.0']);

const tick = async () => { for (let turn = 0; turn < 3; turn += 1) await new Promise((done) => { setImmediate(done); }); };
const FORMS = ['create', 'whole', 'all', 'group', 'window'];
function card(form) {
  const attributes = new Map([['open', 'true'], ['mode', form === 'create' ? 'create' : form === 'whole' ? 'edit' : 'auto'], ...(form === 'create' ? [] : [['record-id', 'r1']])]);
  const fields = ['name', 'note'].map((key) => ({key, value: ''}));
  const sections = [{key: 's', groups: [{key: 'g', fields}]}, {key: 't', groups: [{key: 'h', fields: []}]}];
  const waiting = [];
  const one = Object.assign(new Card(), {
    attributes, waiting, sent: [], closed: [], steps: [], saveKeys: new SaveKeys(), isConnected: true, epoch: 0, sections, unplaced: [], hidden: false, panel: true,
    record: {revision: '1', actions: ['record.edit'], sections}, collection: 'c', changed: new Map(), errors: new Map(), uploads: new Map(), _filesComing: [], _sendImagesAgain() {}, inputErrors: new Map(), get heldErrors() { return this.inputErrors; }, controlErrors: new Set(), askedErrors: new Map(),
    editing: form === 'group' ? {section: 's', group: 'g'} : null, quick: form === 'window' ? {section: 's', group: 'g', key: 'name'} : null, quickEdit: form === 'window',
    formEdit: null, editAll: form === 'all', conflict: null, confirmation: null, message: '', recordActions: ['record.edit'], mayEdit: true, reasonRequired: false,
    conflictText: 'conflict', leaveAsk: null, switchAsk: null, leaving: null, _sentEntries: null, _leaveAt: 0, _switchAfterSave: null,
    getAttribute: (name) => attributes.get(name) ?? null, dispatchEvent() {}, requestComponentUpdate() {}, _forgetGoneEntries() {},
    // The page closes the card when it is asked to, as sf-view does.
    sfEmit(name, detail) {
      if (name !== 'close') return true;
      this.closed.push({reason: detail.reason, unsaved: detail.unsaved_fields, asked: detail.asked});
      if (this.keepsOpen) return false;
      attributes.set('open', 'false');
      this.syncPanelOpen?.();
      return true;
    },
    setAttribute(name, value) { attributes.set(name, value); if (name === 'record-id') { this._dropEntries(); this.leaveAsk = null; } },
    _askFields() {}, _sayTyped() {}, _keepUnsent() {}, _typedNow: () => null, _askedFields: () => [], _keepStanding() {}, _leaveTyped() { this._commitTyping(); this._askFields(); }, _missingRequired: () => new Map(), _savedValues() { return Object.fromEntries(this.changed); }, _checkReason: () => true, _reasonPayload: () => ({}),
    _resetReason() {}, _reasonValue: () => '', _showSection() {}, _commitFocusedEntry() {}, _commitTyping() {}, _focusSaveAgain() {}, _rereadAfterConflict: async () => {}, announceSaved() {}, markSaved() {},
    _takeSections(record) { if (record?.sections) this.sections = record.sections; }, _takeRefusal(answer) { this.conflict = answer.message ?? null; }, load: async () => {},
    _formEditOf: () => null, _keepFormEntries() {}, _focusSaveOfEdit() {}, _emitStep(direction) { this.steps.push(direction); return {outcome: 'applied'}; }, _quickPopover: () => null,
    hostPort: {version: '1.24.0', raise(intent, payload) {
      one.sent.push({intent, ...payload});
      return new Promise((answer, fail) => { waiting.push({answer, fail}); });
    }},
  });
  Object.defineProperties(one, {recordId: {get: () => attributes.get('record-id') ?? null}, mode: {get: () => attributes.get('mode')},
    openAll: {get() { return this.mode === 'create' || this.mode === 'edit' || this.editAll; }}});
  return one;
}
const enter = (one, key, value) => one.changeField(one.fieldAt(key).field, value);
const save = (one) => (one.openAll ? one.saveAll() : one.saveGroup());
const stored = (one) => {
  const {values} = one.sent.at(-1);
  const sections = [{key: 's', groups: [{key: 'g', fields: ['name', 'note'].map((key) => ({key, value: values[key] ?? ''}))}]}, {key: 't', groups: [{key: 'h', fields: []}]}];
  return {answer: 'applied', record_id: one.recordId ?? 'r9', revision: '2', record: {revision: '2', actions: ['record.edit'], sections}};
};
const sending = (form) => {
  const one = card(form);
  enter(one, 'name', 'A');
  save(one);
  assert.equal(one.sent.length, 1, form);
  return one;
};
const ENDS = {
  refused: (one) => one.answer({answer: 'refused', message: 'No'}),
  conflict: (one) => one.answer({answer: 'conflict'}),
  unavailable: (one) => one.answer({answer: 'unavailable'}),
  broken: (one) => one.fail(new TypeError('Failed to fetch')),
  confirm: (one) => one.answer({answer: 'refused', reason: 'confirm_required', confirm: {digest: 'd', summary: 'Sure?'}}),
};
// The clock of the second press, moved by the test.
const later = async (ms, walk) => {
  const clock = Date.now;
  const from = clock();
  Date.now = () => from + ms;
  try { return await walk(); } finally { Date.now = clock; }
};

test('closing while the same save is on its way: no question, one write, closed with the answer', async () => {
  for (const form of FORMS) {
    for (const reason of ['close', 'escape', 'outside', 'api', ...(form === 'create' || form === 'whole' ? ['cancelled'] : [])]) {
      const one = sending(form);
      if (reason === 'cancelled') one.cancelEdit(); else one.closePanel(reason);
      assert.equal(one.leaveAsk, null, `${form} ${reason}: not asked`);
      assert.deepEqual(one.closed, [], `${form} ${reason}: waits`);
      one.waiting[0].answer(stored(one));
      await tick();
      assert.deepEqual(one.closed, [{reason, unsaved: 0, asked: false}], `${form} ${reason}`);
      assert.equal(one.sent.length, 1, form);
      assert.equal(one.unsavedFields, 0, form);
    }
  }
});

test('a save that does not apply keeps the card open with the entries and the words, and the leaving is forgotten', async () => {
  for (const form of FORMS) {
    for (const [name, end] of Object.entries(ENDS)) {
      if (form === 'create' && name === 'confirm') continue;
      const one = sending(form);
      one.closePanel('close');
      end(one.waiting[0]);
      await tick();
      assert.deepEqual(one.closed, [], `${form} ${name}: open`);
      assert.deepEqual([...one.changed], [['name', 'A']], `${form} ${name}: the entry stays`);
      assert.ok(one.conflict || one.confirmation, `${form} ${name}: with the words`);
      assert.equal(one.leaving, null, `${form} ${name}`);
      // Saved now, it stays open: closing was forgotten.
      if (name === 'confirm') continue;
      save(one);
      one.waiting[1].answer(stored(one));
      await tick();
      assert.deepEqual(one.closed, [], `${form} ${name}: the next save does not close it`);
    }
  }
});

test('what is entered after the save is asked about, alone', async () => {
  for (const form of ['all', 'group']) {
    // «Отмена» drops the later entry, waits for the save and closes.
    const drop = sending(form);
    enter(drop, 'note', 'later');
    enter(drop, 'name', 'AB');
    drop.closePanel('close');
    assert.equal(drop.leaveAsk?.kind, 'close', form);
    assert.equal(drop._laterFields?.(), 2, form);
    await drop.answerLeave('discard');
    assert.deepEqual([...drop.changed], [['name', 'A']], `${form}: what was sent stands`);
    assert.deepEqual(drop.closed, [], `${form}: closed before the answer`);
    drop.waiting[0].answer(stored(drop));
    await tick();
    assert.deepEqual([drop.closed.length, drop.sent.length], [1, 1], form);

    // The same with a refusal: it is seen.
    const refused = sending(form);
    enter(refused, 'note', 'later');
    refused.closePanel('close');
    await refused.answerLeave('discard');
    refused.waiting[0].answer({answer: 'refused', message: 'No'});
    await tick();
    assert.deepEqual([refused.closed, refused.conflict, [...refused.changed]], [[], 'No', [['name', 'A']]], form);

    // «Сохранить» saves the later entry too, after the first.
    const keep = sending(form);
    enter(keep, 'note', 'later');
    keep.closePanel('close');
    keep.answerLeave('save');
    await tick();
    assert.equal(keep.sent.length, 1, `${form}: one at a time`);
    keep.waiting[0].answer(stored(keep));
    await tick();
    assert.deepEqual(keep.sent[1]?.values, {note: 'later'}, form);
    assert.deepEqual(keep.closed, [], form);
    keep.waiting[1].answer(stored(keep));
    await tick();
    assert.equal(keep.closed.length, 1, form);

    // The save refused while the question stands: the question goes, the words stay.
    const over = sending(form);
    enter(over, 'note', 'later');
    over.closePanel('close');
    over.waiting[0].answer({answer: 'refused', message: 'No'});
    await tick();
    assert.deepEqual([over.leaveAsk, over.conflict, over.changed.size, over.closed], [null, 'No', 2, []], form);
    // Without a save on its way it is asked as before.
    over.closePanel('close');
    assert.equal(over.leaveAsk?.kind, 'close', form);
  }
  // A create and the whole form: the page asks, with the later entries counted.
  for (const form of ['create', 'whole']) {
    const one = sending(form);
    enter(one, 'note', 'later');
    one.closePanel('close');
    assert.deepEqual(one.closed, [{reason: 'close', unsaved: 1, asked: false}], form);
  }
});

test('more is typed after closing was asked for: the card stays with it', async () => {
  const one = sending('group');
  one.closePanel('close');
  enter(one, 'note', 'later');
  one.waiting[0].answer(stored(one));
  await tick();
  assert.deepEqual([one.closed, [...one.changed]], [[], [['note', 'later']]]);
});

test('a host that never answers: the same press on purpose goes, a double click does not', async () => {
  for (const form of FORMS) {
    const one = sending(form);
    one.closePanel('close');
    one.closePanel('close');
    assert.deepEqual(one.closed, [], `${form}: a double click is one press`);
    await later(1000, async () => { one.closePanel('escape'); });
    assert.deepEqual(one.closed, [{reason: 'escape', unsaved: 0, asked: false}], form);
    assert.equal(one.sent.length, 1, `${form}: nothing sent again`);
    assert.equal(one.saveKeys.pending(), false, form);
    // Opened again before the late answer, which closes nothing.
    one.attributes.set('open', 'true');
    one.waiting[0].answer(stored(one));
    await tick();
    assert.equal(one.closed.length, 1, form);
  }
  // The page that refuses the closing keeps the card, still waiting.
  const kept = sending('group');
  kept.keepsOpen = true;
  kept.closePanel('close');
  await later(1000, async () => { kept.closePanel('close'); });
  assert.deepEqual([kept.closed.length, kept.saveKeys.pending(), kept.changed.size], [1, true, 1]);
});

test('the neighbours and another group wait for the save the same way', async () => {
  for (const form of ['all', 'group', 'window']) {
    const one = sending(form);
    one.step('next');
    assert.deepEqual([one.leaveAsk, one.steps], [null, []], form);
    one.waiting[0].answer(stored(one));
    await tick();
    assert.deepEqual([one.steps, one.closed], [['next'], []], form);
    const stuck = sending(form);
    stuck.step('next');
    await later(1000, async () => { stuck.step('next'); });
    assert.deepEqual(stuck.steps, ['next'], `${form}: again, on purpose`);
  }
  for (const form of ['group', 'window']) {
    const turn = sending(form);
    turn.editGroup('t', 'h');
    assert.equal(turn.switchAsk, null, form);
    assert.notEqual(turn.editing?.group, 'h', form);
    turn.waiting[0].answer(stored(turn));
    await tick();
    assert.equal(turn.editing?.group, 'h', form);
    const refused = sending(form);
    refused.editGroup('t', 'h');
    refused.waiting[0].answer({answer: 'refused', message: 'No'});
    await tick();
    assert.deepEqual([refused.editing?.group === 'h', refused.conflict, refused.changed.size], [false, 'No', 1], form);
  }
  // Another way out taken meanwhile: the last one counts.
  const other = sending('group');
  other.editGroup('t', 'h');
  other.closePanel('close');
  other.waiting[0].answer(stored(other));
  await tick();
  assert.deepEqual([other.closed.length, other.editing], [1, null]);
});

test('another group over later entries: «Отмена» drops them alone, «Сохранить» saves them too', async () => {
  const drop = sending('group');
  enter(drop, 'note', 'later');
  drop.editGroup('t', 'h');
  assert.equal(drop.switchAsk?.group, 'h');
  await drop.answerSwitch('discard');
  assert.equal(drop.editing?.group, 'g', 'waits');
  drop.waiting[0].answer(stored(drop));
  await tick();
  assert.deepEqual([drop.editing?.group, drop.sent.length], ['h', 1]);
  const keep = sending('group');
  enter(keep, 'note', 'later');
  keep.editGroup('t', 'h');
  keep.answerSwitch('save');
  keep.waiting[0].answer(stored(keep));
  await tick();
  assert.deepEqual(keep.sent[1]?.values, {note: 'later'});
  keep.waiting[1].answer(stored(keep));
  await tick();
  assert.equal(keep.editing?.group, 'h');
});

test('the window of one value stays until the answer when pressed away, and goes when pressed away again', async () => {
  const one = sending('window');
  assert.equal(one.holdQuick('name', 'outside'), true);
  assert.equal(one.startQuick('s', 'g', 'note'), false, 'no other window over it');
  one.waiting[0].answer({answer: 'refused', message: 'No'});
  await tick();
  assert.deepEqual([one.quick?.key, one.conflict, one.changed.size], ['name', 'No', 1]);
  assert.equal(one.holdQuick('name', 'outside'), false, 'nothing on its way: it goes');
  const stuck = sending('window');
  stuck.holdQuick('name', 'escape');
  await later(1000, async () => { assert.equal(stuck.holdQuick('name', 'escape'), false); });
  assert.equal(sending('window').holdQuick('name', 'api'), false, '«Отмена» of the window goes at once');
  assert.match(template, /if \(context\.component\.holdQuick\(key, event\.detail\?\.reason\)\) event\.preventDefault\(\);\s+else context\.component\.endQuick\(key\);/u);
});

test('the page takes the card itself: closed, another record, another port -- nothing closes it later', async () => {
  for (const take of [
    (one) => { one.attributes.set('open', 'false'); one.syncPanelOpen(); },
    (one) => one.setAttribute('record-id', 'r2'),
    (one) => one.setHostPort({version: '1.24.0', raise: async () => ({answer: 'applied'})}),
  ]) {
    const one = sending('group');
    one.closePanel('close');
    try { take(one); } catch { /* setHostPort goes on to load, outside this test */ }
    one.waiting[0].answer(stored(one));
    await tick();
    assert.deepEqual([one.closed, one.leaving], [[], null]);
  }
  // A delete says «deleted» and is not held.
  const gone = sending('group');
  gone.closePanel('deleted');
  assert.equal(gone.closed.length, 1);
});

// sf-view's own way of opening a record, over the card above.
const viewSource = readFileSync(resolve(root, 'src/smart/view/index.js'), 'utf8');
const viewMethod = (name) => {
  const at = viewSource.search(new RegExp(`\\n    ${name}\\(id, detail[^\\n]*\\{\\n`, 'u'));
  assert.ok(at >= 0, name);
  return viewSource.slice(at + 1, viewSource.indexOf('\n    }\n', at) + 6);
};
const View = new Function(`return class {\n${viewMethod('_openRecord')}\n}`)();
const list = (one) => Object.assign(new View(), {recordCard: one, isConnected: true, current: 'r1', raised: [], hosted: [],
  sfEmit(name, detail) { this.raised.push(detail.id); return !this.refuses; }, _watchHostRecordClose() {}, _raise(intent) { this.hosted.push(intent); },
  _openBeside(card, id) { this.current = id; card.setAttribute('record-id', id); card.setAttribute('open', 'true'); }});
const press = (view, id = 'r2', ...rest) => view._openRecord(id, {record_id: id}, ...rest);

test('another record pressed in the list: at once, asked about, or after the save', async () => {
  for (const form of ['all', 'group']) {
    const clean = card(form);
    const at = list(clean);
    press(at);
    assert.deepEqual([at.current, at.raised], ['r2', ['r2']], `${form}: nothing unsaved`);

    const dirty = () => { const one = card(form); enter(one, 'name', 'A'); return one; };
    const stay = dirty();
    const beside = list(stay);
    press(beside);
    assert.deepEqual([stay.leaveAsk?.kind, stay.recordId, beside.current, beside.raised], ['record', 'r1', 'r1', []], form);
    await stay.answerLeave('stay');
    assert.deepEqual([stay.leaveAsk, stay.recordId, beside.current, [...stay.changed]], [null, 'r1', 'r1', [['name', 'A']]], form);

    const drop = dirty();
    const dropped = list(drop);
    press(dropped);
    await drop.answerLeave('discard');
    assert.deepEqual([dropped.current, drop.recordId, drop.sent.length, drop.changed.size], ['r2', 'r2', 0, 0], form);

    const keep = dirty();
    const kept = list(keep);
    press(kept);
    keep.answerLeave('save');
    await tick();
    assert.deepEqual([kept.current, keep.sent.length], ['r1', 1], form);
    keep.waiting[0].answer(stored(keep));
    await tick();
    assert.deepEqual([kept.current, keep.recordId, kept.raised], ['r2', 'r2', ['r2']], form);

    const wait = sending(form);
    const waits = list(wait);
    press(waits);
    assert.deepEqual([wait.leaveAsk, waits.current], [null, 'r1'], `${form}: waits`);
    press(waits, 'r3');
    wait.waiting[0].answer(stored(wait));
    await tick();
    assert.deepEqual([waits.current, waits.raised, wait.sent.length], ['r3', ['r3'], 1], `${form}: the last one pressed`);

    for (const [name, end] of Object.entries(ENDS)) {
      const refused = sending(form);
      const stays = list(refused);
      press(stays);
      end(refused.waiting[0]);
      await tick();
      assert.deepEqual([stays.current, refused.recordId, [...refused.changed]], ['r1', 'r1', [['name', 'A']]], `${form} ${name}`);
      assert.ok(refused.conflict || refused.confirmation, `${form} ${name}: with the words`);
    }

    const stuck = sending(form);
    const silent = list(stuck);
    press(silent);
    press(silent);
    assert.equal(silent.current, 'r1', `${form}: a double click is one press`);
    await later(1000, async () => { press(silent); });
    assert.deepEqual([silent.current, stuck.sent.length], ['r2', 1], form);
  }
});

test('not held: the same record, a closed card, a script, a page without a card or that takes the opening', () => {
  const dirty = () => { const one = card('group'); enter(one, 'name', 'A'); return one; };
  const same = dirty();
  press(list(same), 'r1');
  assert.equal(same.leaveAsk, null);
  const shut = dirty();
  shut.attributes.set('open', 'false');
  const closed = list(shut);
  press(closed);
  assert.equal(closed.current, 'r2');
  const script = list(dirty());
  press(script, 'r2', {}, {ask: false});
  assert.equal(script.current, 'r2');
  const bare = list(null);
  press(bare);
  assert.deepEqual([bare.raised, bare.hosted], [['r2'], ['record.open']]);
  const own = list(card('group'));
  own.refuses = true;
  press(own);
  assert.deepEqual([own.current, own.raised], ['r1', ['r2']]);
  // The cards say who opened: a script is «api».
  assert.match(readFileSync(resolve(root, 'src/smart/view/js/cards.js'), 'utf8'), /\{ask: detail\.trigger !== "api"\}\)/u);
});

test('the version, journalled', () => {
  const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(name)));
  assert.equal(component['x-history'].find((one) => one.version === '1.44.0')?.kind, 'minor');
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.43.1' && one.to === '1.44.0'));
    assert.ok(list.some((one) => one.from === '1.44.0' && one.to === '1.45.0'));
  }
  const view = JSON.parse(readFileSync(resolve(root, 'src/smart/view/component.json'), 'utf8'));
  assert.equal(view['x-history'].find((one) => one.version === '1.54.0')?.kind, 'minor');
});
