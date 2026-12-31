import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';

// A save asks the drawn fields whether they take what is typed: a number past
// its bounds (sf-input-quantity), a date the field refuses (sf-input-date
// 1.19.0) went to the port, or the value before it did. The number is judged
// by the pinned component's own code, the date by a stand-in with the state
// 1.19.0 has. By real presses: tests/browser/save-asks-fields.browser.mjs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, 'src/smart', path), 'utf8');
const load = (path) => import(pathToFileURL(resolve(root, 'src/smart', path)).href);
const {SaveKeys} = await load('view-properties/js/client-key.js');
const {syncFieldValidity} = await load('helpers/form-field.js');
const {fieldRefusal, FieldAsking, sameMoment} = existsSync(resolve(root, 'src/smart/view-common/field-validity.js')) ? await load('view-common/field-validity.js') : {};
const methods = (source, heads) => heads.filter((head) => source.includes(`\n    ${head} {\n`)).map((head) => {
  const at = source.indexOf(`\n    ${head} {\n`);
  return source.slice(at + 1, source.indexOf('\n    }\n', at) + 6);
}).join('\n');

const card = read('view-properties/index.js');
const Card = new Function('sameMoment', 'FieldAsking', 'fieldRefusal', 'CSS', 'pageText', 'PROPERTY_VIEW_TEXT', 'versionAtLeast', `return class {
${methods(card, ['async saveGroup({confirm = null} = {})', '_saveKind()', 'async saveAll({confirm = null} = {})', 'async saveQuick({confirm = null} = {})',
    '_refuseWithErrors(errors)', '_saidElsewhere({key, label, message})', '_askFields(but = null)', '_fieldAsking()', 'get standing()', '_keepStanding()', '_stand(key, control)', '_settleStanding()', '_fieldRoot(key)', '_askedRoot(key)',
    '_missingRequired()', '_editedFields()', '_askedFields()', '_fieldsOnScreen()', 'get errorList()', 'changeField(field, value)', '_inDoubt(key)', '_settleSave(answer, sent)', '_dropOwn(keys)', '_clearInputs()', 'fieldAt(key)',
    'reportFieldError(field, message)', 'get unsavedFields()', '_withClientKey(intent, payload)', '_raiseSave(intent, payload, options)',
    '_commitFocusedEntry()', '_entriesSince(sent, kept, answered = false, dropped = false)', '_wordsSince()', '_heldSince()', 'selectSection(key, {quiet = false} = {})'])}
}`)(sameMoment, FieldAsking, fieldRefusal, {escape: String}, (_pack, key) => key, {}, () => true);

class Control extends EventTarget {
  localName = 'sf-input-quantity';
  isConnected = true;
  willValidate = true;
  validity = {valid: true};
  validationMessage = '';
  sfInternals = {setValidity: (flags, message = '') => {
    this.validity = {valid: Object.keys(flags).length === 0, ...flags};
    this.validationMessage = message;
  }};
  querySelectorAll() { return []; }
  contains(node) { return node === this; }
}
// sf-input-quantity of the pin: its ownValidity over the real validity helper.
const quantity = read('input-quantity/index.js');
const ownValidity = quantity.slice(quantity.indexOf('  ownValidity(value = this.value) {'));
const Quantity = new Function('Control', 'formatNumber', `return class extends Control {
${ownValidity.slice(0, ownValidity.indexOf('\n  }\n') + 5)}
}`)(Control, String);
function number(value, {min = null, max = null} = {}) {
  const one = Object.assign(new Quantity(), {min, max, step: 1, sfWord: (key, {vars} = {}) => `${key} ${Object.values(vars ?? {}).join()}`.trim()});
  one.type = (next) => { one.value = next; syncFieldValidity(one, null, one.ownValidity()); };
  one.sfFormValue = () => (one.value === null ? '' : String(one.value));
  one.type(value);
  return one;
}
// sf-input-date 1.19.0 holding a refused text: no form value, its own words.
function refusedDate() {
  const one = Object.assign(new Control(), {localName: 'sf-input-date', sfFormValue: () => null});
  syncFieldValidity(one, null, {rangeOverflow: 'Не позже 31.12.2026'});
  return one;
}

const FORMS = ['create', 'whole', 'group', 'window'];
function make(form, controls, {required = false, tab = 's'} = {}) {
  const field = (key) => ({key, label: key.toUpperCase(), value: '5', required});
  const sections = [{key: 's', groups: [{key: 'g', fields: [field('a'), field('b')]}]}, {key: 't', groups: [{key: 'h', fields: [field('c')]}]}];
  const one = Object.assign(new Card(), {
    sent: [], drawn: controls, saveKeys: new SaveKeys(), epoch: 0, sections, unplaced: [], record: {revision: '1', sections}, collection: 'c', recordId: 'r1',
    mode: form === 'create' ? 'create' : 'edit', openAll: form === 'create' || form === 'whole', formEdit: null, selectedSection: tab,
    editing: form === 'group' ? {section: 's', group: 'g'} : null, quick: form === 'window' ? {section: 's', group: 'g', key: 'a'} : null,
    changed: new Map(), errors: new Map(), uploads: new Map(), _filesComing: [], _sendImagesAgain() {}, inputErrors: new Map(), get heldErrors() { return this.inputErrors; }, _hiddenByCondition: () => new Set(), controlErrors: new Set(), askedErrors: new Map(),
    conflict: null, confirmation: null, requiredErrorText: 'Заполните поле', visible: (list) => list ?? [], fieldDisabled: () => false,
    fieldValues() { return new Map(sections.flatMap((s) => s.groups.flatMap((g) => g.fields.map((f) => [f.key, this.changed.has(f.key) ? this.changed.get(f.key) : f.value])))); },
    _savedValues() { return Object.fromEntries(this.changed); }, _checkReason: () => true, _reasonPayload: () => ({}), requestComponentUpdate() {}, _forgetGoneEntries() {}, _noteFormMarks() {},
    _bringTabIntoView() {}, _keepFormEntries() {}, _readShownGroups() {}, _sectionChanged() {}, contains: () => false, _commitTyping() { this._askFields(); }, _leaveTyped() { this._askFields(); }, _sayTyped() {}, _keepUnsent() {}, _typedNow: () => null,
    // The value's place of a field: drawn when its section is the open one.
    querySelector(selector) {
      const key = /"(.+)"/u.exec(selector)[1];
      const place = this.drawn[key];
      const here = this.sections.find((s) => s.key === this.selectedSection).groups.some((g) => g.fields.some((f) => f.key === key));
      return !place || !here ? null : {querySelector: () => null, querySelectorAll: () => [place]};
    },
    hostPort: {version: '1.24.0'}, _raise(intent, payload) { this.sent.push(payload.values); return new Promise(() => {}); },
    _quickPopover: () => null, endQuick() { this.ended = true; },
  });
  if (one._fieldAsking) one.askedErrors = one._fieldAsking();
  return one;
}
const enter = (one, key, value) => { one.drawn[key].type(value); one.changeField(one.fieldAt(key).field, value); };
const save = (one) => Promise.race([one.quick ? one.saveQuick() : one.openAll ? one.saveAll() : one.saveGroup(), new Promise((done) => { setImmediate(done, 'sent'); })]);

test('a number past its bounds is not sent; its words and the focus are at the field', async () => {
  for (const form of FORMS) {
    const one = make(form, {a: number(5, {max: 100}), b: number(5)});
    enter(one, 'a', 500);
    const answer = await save(one);
    assert.deepEqual(one.sent, [], form);
    assert.deepEqual(answer, {answer: 'refused', reason: 'input_invalid', errors: {a: 'range-overflow 100'}}, form);
    assert.equal(one.changed.get('a'), 500, 'the entry stays');
    assert.deepEqual(one.errorList.map(({key}) => key), ['a']);
    assert.equal(one.controlErrors.has('a'), false, 'drawn by the card\'s one error, at the control');
    assert.equal(one._focusErrorsAfterRender, true);
    assert.equal(one.conflict, null);
    enter(one, 'a', 50);
    assert.equal(one.inputErrors.size, 0, 'gone once right');
    assert.equal(await save(one), 'sent');
    assert.deepEqual(one.sent, [{a: 50}], form);
  }
});

test('a refused date is no change, and the save is still held; nothing is left when it is corrected', async () => {
  for (const form of FORMS) {
    const date = refusedDate();
    const one = make(form, {a: date, b: number(5)});
    if (!one.quick) enter(one, 'b', 6);
    assert.deepEqual((await save(one)).errors, {a: 'Не позже 31.12.2026'}, form);
    assert.deepEqual([one.sent, one.ended, one.unsavedFields], [[], undefined, one.quick ? 1 : 2], form);
    // The date the field held, typed again: no change is said.
    syncFieldValidity(date, null, {});
    date.sfFormValue = () => '5';
    date.dispatchEvent(new Event('change'));
    await new Promise((done) => { setTimeout(done, 5); });
    assert.equal(one.inputErrors.size, 0, form);
  }
  const closing = make('group', {a: refusedDate(), b: number(5)});
  globalThis.document = {activeElement: null};
  closing._commitFocusedEntry();
  delete globalThis.document;
  assert.equal(closing.unsavedFields, 1, 'closing asks about it');
  const late = make('group', {a: refusedDate(), b: number(5)});
  assert.deepEqual([[...late._entriesSince(new Map(), true)], late._heldSince()], [[], true], 'typed while a save was on its way: the edit stays open, and it is no change');
});

test('what never holds a save: no such state, a stored value nobody touched, an empty required field, the page\'s own error', async () => {
  const bare = {localName: 'sf-segmented'};
  const custom = Object.assign(new Control(), {validity: {valid: false, customError: true}, validationMessage: 'x'});
  const empty = Object.assign(new Control(), {validity: {valid: false, valueMissing: true}, validationMessage: 'x'});
  const off = Object.assign(number(500, {max: 100}), {willValidate: false});
  for (const a of [bare, custom, empty, off, number(500, {max: 100})]) {
    for (const form of ['create', 'whole', 'group']) {
      const one = make(form, {a, b: number(5)});
      enter(one, 'b', 6);
      assert.equal(await save(one), 'sent', `${form} ${a.localName}`);
    }
  }
  // As before: required and empty is said by the card, but not in the window of one value.
  const required = make('group', {a: number(null), b: number(5)}, {required: true});
  enter(required, 'a', null);
  assert.deepEqual(await save(required), {answer: 'refused', reason: 'required', errors: {a: 'Заполните поле'}});
  const window = make('window', {a: Object.assign(empty, {type() {}})}, {required: true});
  enter(window, 'a', null);
  assert.equal(await save(window), 'sent');
});

test('a wrong entry in a section left open no more is said beside Save, by the field\'s name', async () => {
  const one = make('whole', {a: number(5, {max: 100}), b: number(5), c: number(5)});
  enter(one, 'a', 500);
  one.selectSection('t');
  const answer = await save(one);
  assert.deepEqual([one.sent, answer.reason, one.conflict], [[], 'input_invalid', 'A: range-overflow 100']);
  one.selectSection('s');
  enter(one, 'a', 50);
  assert.equal(await save(one), 'sent');
});

test('two wrong fields: the summary, in their order; a text the renderers report is not asked twice', async () => {
  const one = make('group', {a: number(5, {max: 100}), b: number(5, {min: 1})});
  enter(one, 'a', 500);
  enter(one, 'b', 0);
  one.reportFieldError({key: 'b'}, 'Не число');
  assert.deepEqual((await save(one)).errors, {a: 'range-overflow 100', b: 'Не число'});
  assert.deepEqual([one.errorList.length, one.askedErrors.has('b')], [2, false]);
});

test('a group sf-form draws is checked by the form when the save comes from a question', async () => {
  const one = make('group', {});
  const checked = [];
  Object.assign(one, {formEdit: {}, _formOf: () => ({controlOf: () => number(500, {max: 100}), checkFields: (how) => { checked.push(how); return false; }})});
  one.changed.set('a', 500);
  assert.equal((await save(one)).reason, 'input_invalid');
  assert.deepEqual([one.sent, checked, one._focusErrorsAfterRender], [[], [{focus: true}], undefined]);
});

test('the cell of a table: the window stays with a wrong entry, and letters in a number are not sent as empty', () => {
  const Table = new Function('sameMoment', 'fieldRefusal', 'document', 'render', 'html', 'renderEditField', 'positioning', 'openLayer', 'requestAnimationFrame', `${/const cellText = [\s\S]*?;\n/u.exec(read('view-table/index.js'))?.[0] ?? ''}return class {
${methods(read('view-table/index.js'), ['openCellPopover(row, column, cell, value, label)'])}
}`);
  const open = (control) => {
    const seen = {set: [], closed: 0};
    const box = {className: '', setAttribute() {}, querySelector: () => control, querySelectorAll: () => [control], contains: () => true};
    const values = [];
    const table = Object.assign(new (Table(sameMoment, fieldRefusal, {createElement: () => box, body: {append() {}}}, () => {}, (_strings, ...parts) => { values.push(...parts); return {}; },
      (_field, _value, host) => { seen.host = host; return null; }, () => ({anchor: () => null}), () => {}, () => {}))(), {
      text: String, getPropsContext: () => ({}), closeCellPopover() { seen.closed += 1; }, setCellValue: (_row, _column, value) => seen.set.push(value)});
    table.openCellPopover({}, {key: 'n', type: 'number'}, {closest: () => null}, 5, 'N');
    seen.closed = 0;
    // Apply is the first press without arguments after the field.
    const presses = values.filter((part) => typeof part === 'function' && part.length === 0);
    return {seen, apply: presses[0], cancel: presses[1]};
  };
  const control = number(500, {max: 100});
  let focused = 0;
  const attributes = {};
  Object.assign(control, {checkValidity() {}, focus() { focused += 1; }, querySelector: () => null, setAttribute(name, value) { attributes[name] = value; }});
  const past = open(control);
  past.seen.host.setFieldValue({}, 500);
  past.apply();
  assert.deepEqual([past.seen.set, past.seen.closed, focused], [[], 0, 1]);
  control.type(50);
  past.seen.host.setFieldValue({}, 50);
  past.apply();
  assert.deepEqual([past.seen.set, past.seen.closed], [[50], 1]);
  const letters = open(control);
  // As the renderers write a wrong text (writeDecimal, renderNumberEdit).
  if (letters.seen.host.setFieldError) {
    letters.seen.host.setFieldError({}, 'Не число');
    letters.seen.host.setFieldValue({}, '12a');
  } else letters.seen.host.setFieldValue({}, undefined);
  letters.apply();
  assert.deepEqual([letters.seen.set, letters.seen.closed, attributes['error-message']], [[], 0, 'Не число']);
  letters.cancel();
  assert.deepEqual([letters.seen.set, letters.seen.closed], [[], 1]);
});

test('a block in a flow: a Send is stopped the same way, by the same asking', async () => {
  const flow = read('view-flow/index.js');
  const answers = await load('view-flow/js/answer.js');
  class Surface { answer() { this.sent.push(this._sent); return 'sent'; } }
  const Flow = new Function('sameMoment', 'Surface', 'FieldAsking', 'CSS', 'answers', 'refused', 'speakingControl', 'CONTROL', `const {answerValues, answeredFields, missingRequired, valuesOnScreen} = answers;
return class extends Surface {
${methods(flow, ['answer(params = {})', '_fieldAsking()', '_answeredFields()', '_valueRoot(key)', 'focusField(key)', '_ofBlockBefore(field)', 'changeField(field, value)', 'reportFieldError(field, message)'])}
}`)(sameMoment, Surface, FieldAsking, {escape: String}, answers, (reason) => reason, () => null, '');
  const flowOf = (controls, fields = Object.keys(controls).map((key) => ({key, value: 5}))) => {
    const one = Object.assign(new Flow(), {sent: [], focused: [], _changed: new Map(), _errors: new Map(), uploads: new Map(), _filesComing: [], _sendImagesAgain() {}, _inputErrors: new Map(), _controlErrors: new Set(), _askedErrors: new Map(),
      _message: '', _sent: null, mode: 'edit', shownState: 'open', blockGroups: answers.groupsOf({fields}), requiredErrorText: 'Заполните поле',
      readAnswer: () => true, getProp: () => '', sfWord: (key) => key, requestComponentUpdate() {}, whenRendered: (run) => run(),
      querySelector(selector) {
        const key = /"(.+)"/u.exec(selector)[1];
        const value = {querySelectorAll: () => [controls[key]].filter(Boolean), querySelector: () => null, focus: () => one.focused.push(key)};
        return key in controls ? {querySelector: () => value} : null;
      }});
    if (one._fieldAsking) one._askedErrors = one._fieldAsking();
    return one;
  };
  const a = number(5, {max: 100});
  const one = flowOf({a, b: number(5)});
  a.type(500);
  one.changeField({key: 'a', value: 5}, 500);
  assert.equal(one.answer(), 'invalid');
  assert.deepEqual([one.sent, [...one._inputErrors], one._controlErrors.size, one._message, one.focused], [[], [['a', 'range-overflow 100']], 0, 'invalid-text', ['a']]);
  a.type(50);
  one.changeField({key: 'a', value: 5}, 50);
  assert.equal(one.answer(), 'sent');
  assert.deepEqual(one.sent, [{a: 50, b: 5}]);
  // A refused date; corrected to the one it held it says no change.
  const date = refusedDate();
  const dated = flowOf({a: date});
  assert.equal(dated.answer(), 'invalid');
  syncFieldValidity(date, null, {});
  date.dispatchEvent(new Event('change'));
  await new Promise((done) => { setTimeout(done, 5); });
  assert.deepEqual([dated._inputErrors.size, dated._message], [0, '']);
  // The host's own value past the bound, untouched, and a control without validity.
  assert.equal(flowOf({a: number(500, {max: 100})}).answer(), 'sent');
  assert.equal(flowOf({a: {localName: 'sf-segmented'}}).answer(), 'sent');
  // An empty required field: as before, with the block's own word.
  const empty = flowOf({a: number(null)}, [{key: 'a', required: true, value: null}]);
  assert.equal(empty.answer(), 'invalid');
  assert.deepEqual([[...empty._errors], empty._inputErrors.size], [[['a', 'Заполните поле']], 0]);
});

test('the versions: sf-view-properties 1.43.0 and sf-view-table 1.46.0 (minor), journalled, on the same port', () => {
  for (const [folder, version, from] of [['view-properties', '1.43.0', '1.42.0'], ['view-table', '1.46.0', '1.45.9']]) {
    const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(`${folder}/${name}`)));
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, 'minor');
    for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(list.some((one) => one.from === from && one.to === version), folder);
    }
  }
});
