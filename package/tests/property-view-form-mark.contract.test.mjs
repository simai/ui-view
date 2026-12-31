import assert from 'node:assert/strict';
import test from 'node:test';
import {FieldAsking, fieldRefusal} from '../src/smart/view-common/field-validity.js';
import {validityWords} from '../src/smart/helpers/form-field.js';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';
import {DATES, drawnDate} from './fixtures/drawn-date.mjs';

// A group drawn by sf-form, left for another section and come back to: the form is made
// anew and remembers no mistake. The reason was gone till «Сохранить» (the save was held
// all the same). The marks come back by themselves: the ones that were there, no other,
// and the focus stays. The card and the form are the real classes; the controls and the
// drawing are stand-ins. In a browser: not run.
globalThis.CSS ??= {escape: String};
const later = () => new Promise((done) => { setTimeout(done, 0); });
const settle = async () => { for (let turn = 0; turn < 6; turn += 1) await later(); };
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
const Form = fromSource('src/smart/form/index.js', 'SfForm', {validityWords, OWN_ERROR_CONTROLS: new Set(['sf-input', 'sf-input-date']), PROPERTY_TYPES: [], numberValue: (_field, value) => value,
  propertyModes: () => ({edit: true, view: true}), fieldTemplate: () => ({}), SfBaseElement: class { static define() {} }, isObject: (one) => one !== null && typeof one === 'object'});
const Card = cardClass({SaveKeys, FieldAsking, fieldRefusal, CSS, document: page, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const judge = {amount: (value) => (Number(value) > 100 ? 'At most 100' : ''), mail: (value) => (!value || String(value).includes('@') ? '' : 'Not an address')};
const FIELDS = [{key: 'amount', label: 'Amount', type: 'number', value: 5}, {key: 'mail', label: 'Mail', type: 'string', value: 'a@b'},
  {key: 'name', label: 'Name', type: 'string', value: 'x', required: true}, {key: 'city', label: 'City', type: 'string', required: true}];

function control(key, form) {
  const waiting = [];
  const heard = new Set();
  const attributes = new Map();
  const one = {localName: 'sf-input', isConnected: true, isRendered: false, willValidate: true, attributes, querySelectorAll: () => [], querySelector: () => null, contains: (node) => node === one,
    value: () => form._values[key],
    get wrong() { return one.isRendered ? (one.text ?? judge[key]?.(one.value()) ?? '') : ''; },
    get validity() { return {valid: !one.wrong, valueMissing: false}; }, get validationMessage() { return one.wrong; },
    sfFormValue: () => (one.text ? null : String(one.value() ?? '')),
    addEventListener: (type, done) => type === 'change' && heard.add(done), removeEventListener: (type, done) => heard.delete(done),
    changed: () => [...heard].forEach((done) => done({currentTarget: one, target: one})),
    hasAttribute: (name) => attributes.has(name), getAttribute: (name) => attributes.get(name) ?? null, setAttribute: (name, value) => attributes.set(name, String(value)), removeAttribute: (name) => attributes.delete(name),
    whenRendered: () => (one.isRendered ? Promise.resolve() : new Promise((done) => { waiting.push(done); }))};
  one.draw = () => { one.isRendered = true; waiting.splice(0).forEach((done) => done()); };
  return one;
}

function stand({date = null} = {}) {
  const list = date ? [...FIELDS, {key: 'until', label: 'Until', type: date, value: DATES[date].held}] : FIELDS;
  const card = new Card();
  let after = [];
  const sent = [];
  let answer = null;
  let form = null;
  let given = null;
  const focused = [];
  card.contains = () => true;
  card.whenRendered = (done) => { after.push(done); };
  card.wide = true;
  card.formDraws = () => true;
  Object.defineProperties(card, {sectionsLayout: {get: () => 'tabs'}, sectionsViewChoice: {get: () => 'single'}, historyOffered: {value: true}});
  card.loadHistory = () => {};
  Object.assign(card, {sections: [{key: 's1', groups: [{key: 'a', fields: list.map((field) => ({...field}))}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'note', label: 'Note', value: ''}]}]}],
    selectedSection: 's1', record: {record_id: 'r1', revision: '1', actions: ['record.edit']}});
  card.setAttribute('mode', 'auto');
  card.setAttribute('record-id', 'r1');
  card.record = {record_id: 'r1', revision: '1', actions: ['record.edit']};
  card.hostPort = {version: '1.25.0', capabilities: [], raise: (_intent, payload) => { sent.push(payload.values); return new Promise((done) => { answer = done; }); }};
  card.editGroup('s1', 'a');
  // sf-form as the card's template draws it.
  const make = () => {
    const one = new Form();
    let waits = [];
    let nexts = [];
    const controls = {};
    Object.assign(one, {isConnected: true, isRendered: false, fields: card.formEdit.fields, mode: 'edit', busy: false, savedAt: '', apply: '', readonly: false,
      ownerDocument: page, sfHostState() {}, sfWord: (key) => key, markConsents() {}, linkMessages() {}, syncBusy() {}, querySelector: () => null,
      controlOf: (key) => (one.isRendered ? controls[key] ?? null : null), focusField: (key) => focused.push(key), focusSummary: () => focused.push('summary'),
      contains: () => true, requestComponentUpdate: () => queueMicrotask(() => {
        if (!one.isRendered) return;
        controls.until?.give(one._values.until);
        one.syncControls();
        nexts.splice(0).forEach((done) => done());
      }),
      setErrors: ({errors}) => one.applyHostErrors(errors),
      whenDrawn: (done) => setTimeout(done, 0), whenRendered: (done, {next = false} = {}) => (next ? nexts.push(done) : one.isRendered ? done?.() : waits.push(done)),
      sfEmit(verb, detail) {
        if (verb === 'input') card.changeField({...card.fieldAt(detail.key).field, entrySeat: card.entrySeat}, detail.value);
        if (verb === 'invalid') card.formRefused({detail});
        if (verb === 'submit') card.submitForm({detail, preventDefault() {}});
        return verb !== 'submit';
      }});
    one.value = given = card.formEdit.value;
    for (const field of list) controls[field.key] = field.key === 'until' ? drawnDate(date, one._values.until, {changed: (next) => one.writeValue('until', next)}) : control(field.key, one);
    one.controls = controls;
    one.drawn = () => { one.isRendered = true; waits.splice(0).forEach((done) => done?.()); one.syncControls(); };
    return one;
  };
  card._formOf = () => form;
  let feed = false;
  const shown = () => (feed || card.selectedSection === 's1') && !card.historyOpen && card.formEdit;
  // The card's render hands the form its value when that is another one.
  const give = () => {
    if (!form || given === card.formEdit.value) return;
    given = card.formEdit.value;
    form.value = given;
  };
  const it = {
    card, sent, focused, form: () => form, read: () => { feed = true; },
    async draw({anew = false} = {}) {
      if ((anew || !shown()) && form) { form.isConnected = false; Object.values(form.controls).forEach((one) => { one.isConnected = false; }); form = null; }
      const fresh = shown() && !form;
      if (fresh) form = make();
      give();
      after.splice(0).forEach((done) => done());
      if (fresh) {
        form.drawn();
        await later();
        Object.values(form.controls).forEach((one) => (one.draw ?? one.judge)());
      }
      await settle();
      give();
      after.splice(0).forEach((done) => done());
      await settle();
    },
    // Typed and left, as the form hears it.
    async type(key, value) {
      const now = form.controls[key];
      if (!now.box) now.text = null;
      form.writeValue(key, value);
      now.changed?.();
      const box = {matches: () => false, contains: () => false, getAttribute: () => key};
      form.onFieldLeave({target: {closest: () => box}, relatedTarget: null});
      await settle();
    },
    marks: () => Object.fromEntries(Object.entries(form.controls).filter(([, one]) => one.hasAttribute('invalid')).map(([key, one]) => [key, one.getAttribute('error-message')])),
    async save() { form.submit(); await settle(); return sent.length; },
    answer: async (said) => { answer(said); await settle(); },
  };
  return it;
}
const WAYS = {
  'another section': [(card) => card.selectSection('s2'), (card) => card.selectSection('s1')],
  'the history': [(card) => card.openHistory(), (card) => card.closeHistory()],
};
const there = async (it, [away, back]) => {
  away(it.card);
  await it.draw();
  assert.equal(it.form(), null);
  back(it.card);
  await it.draw();
  assert.ok(it.form());
  for (const [key, value] of it.card.changed) assert.deepEqual(it.form()._values[key], value, `${key}: what was typed is in it`);
};

for (const [name, way] of Object.entries(WAYS)) {
  test(`${name} and back: the marks are there again, no other, and the focus stays`, async () => {
    const it = stand();
    await it.draw();
    await it.type('amount', 500);
    await it.type('mail', 'nobody');
    await it.type('name', '');
    const before = it.marks();
    assert.deepEqual(before, {amount: 'At most 100', mail: 'Not an address', name: 'value-missing'});
    for (let turn = 0; turn < 2; turn += 1) {
      await there(it, way);
      assert.deepEqual(it.marks(), before, `turn ${turn}: «City», empty and not touched, is not marked`);
    }
    assert.deepEqual([it.focused, it.sent], [[], []]);
    await it.type('amount', 50);
    assert.deepEqual(Object.keys(it.marks()), ['mail', 'name'], 'right: its mark goes');
    await it.type('mail', 'n@b');
    await it.type('name', 'y');
    assert.deepEqual(it.marks(), {});
    await there(it, way);
    assert.deepEqual(it.marks(), {}, 'put right, it does not come back');
  });
}

test('nothing was marked: nothing is, an empty required field neither', async () => {
  const it = stand();
  await it.draw();
  await it.type('amount', 7);
  await there(it, WAYS['another section']);
  assert.deepEqual([it.marks(), it.focused], [{}, []]);
});

test('marked by «Сохранить», the fields are marked again', async () => {
  const it = stand();
  await it.draw();
  await it.type('amount', 500);
  assert.equal(await it.save(), 0);
  const before = it.marks();
  assert.deepEqual(before, {amount: 'At most 100', city: 'value-missing'});
  it.focused.length = 0;
  await there(it, WAYS['another section']);
  assert.deepEqual([it.marks(), it.focused], [before, []]);
});

test('what the host refused is said again, till the field is changed', async () => {
  const it = stand();
  await it.draw();
  await it.type('city', 'Рим');
  await it.type('name', 'y');
  assert.equal(await it.save(), 1);
  await it.answer({answer: 'refused', message: 'No', errors: {name: 'Taken'}});
  await it.draw();
  assert.deepEqual(it.marks(), {name: 'Taken'});
  it.focused.length = 0;
  await there(it, WAYS['another section']);
  assert.deepEqual([it.marks(), it.focused], [{name: 'Taken'}, []]);
  await it.type('name', 'z');
  assert.deepEqual(it.marks(), {});
  await there(it, WAYS['another section']);
  assert.deepEqual(it.marks(), {});
});

test('the edit let go of and begun again has no marks of the one before', async () => {
  const it = stand();
  await it.draw();
  await it.type('amount', 500);
  it.card.selectSection('s2');
  await it.draw();
  it.card.cancelEdit();
  await it.draw();
  it.card.selectSection('s1');
  it.card.editGroup('s1', 'a');
  await it.draw();
  assert.deepEqual(it.marks(), {});
});

test('the sections turn from tabs to a column under the edit: the form made anew has what was typed, and its marks', async () => {
  const it = stand();
  await it.draw();
  await it.type('amount', 500);
  await it.type('mail', 'n@b');
  const before = it.form();
  it.card._leaveDrawn();
  await it.draw({anew: true});
  assert.notEqual(it.form(), before);
  assert.deepEqual([it.form()._values.amount, it.form()._values.mail, it.marks(), it.focused], [500, 'n@b', {amount: 'At most 100'}, []]);
  await it.type('amount', 50);
  assert.deepEqual([it.marks(), await it.save(), it.sent], [{}, 0, []], '«City» is asked for');
  // The same form drawn on: nothing is given to it again.
  it.card._leaveDrawn();
  const value = it.card.formEdit.value;
  await it.draw();
  assert.equal(it.card.formEdit.value, value);
});

test('every section on one page, the person turns to another: the form stays, and so do its marks', async () => {
  const it = stand();
  it.read();
  await it.draw();
  await it.type('amount', 500);
  await it.type('name', '');
  const [form, before] = [it.form(), it.marks()];
  it.card.selectSection('s2');
  await it.draw();
  assert.deepEqual([it.form() === form, it.marks(), it.focused], [true, before, []]);
});

for (const [kind, {refused, held}] of Object.entries(DATES)) test(`${kind} the field did not take: the text is in the form made anew, marked, and holds the save`, async () => {
  for (const [text, [, said]] of Object.entries(refused)) for (const moved of [false, true]) for (const way of Object.values(WAYS)) {
    const it = stand({date: kind});
    await it.draw();
    it.form().controls.until.type(text);
    await it.type('until', it.form()._values.until);
    if (moved) await it.type('amount', 500);
    const marks = {...(moved ? {amount: 'At most 100'} : {}), until: said};
    assert.deepEqual(it.marks(), marks);
    // The record came with another value under the text; the form keeps the one it stood with.
    if (moved) {
      it.card._askFields();
      it.card._keepStanding();
      it.card.sections[0].groups[0].fields.find(({key}) => key === 'until').value = '2026-12-12T12:00';
    }
    for (let turn = 0; turn < 2; turn += 1) {
      await there(it, way);
      await it.draw();
      const date = it.form().controls.until;
      assert.deepEqual([date.box.value, it.marks(), Object.fromEntries(it.card.lostWords)], [text, marks, {}], `${text}, ${moved ? 'moved' : 'the same'}, turn ${turn}`);
      assert.equal(date.value, moved ? '2026-12-12T12:00' : held);
    }
    assert.deepEqual(it.focused, []);
    assert.deepEqual([await it.save(), it.sent], [0, []]);
  }
});

test('the record moved under a text not taken, and the form is made anew at once: its new values take neither the marks nor the text', async () => {
  const it = stand({date: 'date'});
  await it.draw();
  await it.type('amount', 500);
  it.form().controls.until.type('31.12');
  await it.type('until', it.form()._values.until);
  it.card._askFields();
  it.card._keepStanding();
  it.card.sections[0].groups[0].fields.find(({key}) => key === 'until').value = '2026-12-12';
  it.card._leaveDrawn();
  await it.draw({anew: true});
  await it.draw();
  const {until} = it.form().controls;
  assert.deepEqual([until.box.value, until.value, it.marks(), it.focused], ['31.12', '2026-12-12', {amount: 'At most 100', until: 'As DD.MM.YYYY'}, []]);
});

// After a conflict the record is read again (or its groups are): the form stood with the
// values it was given at first, another person's among them unseen.
const reread = (it, values, revision, groups) => {
  const record = structuredClone({...it.card.record, revision, sections: it.card.sections});
  const {fields} = record.sections[0].groups[0];
  for (const field of fields) if (field.key in values) field.value = values[field.key];
  if (groups) record.sections = record.sections.slice(0, 1);
  return {answer: 'applied', revision, record};
};
for (const groups of [false, true]) test(`a conflict, ${groups ? 'the groups' : 'the record'} read again: a field nobody typed shows the value it has now, an entry stays`, async () => {
  const it = stand();
  if (groups) it.card.hostPort.capabilities.push('group-load');
  assert.equal(it.card.readsByGroup, groups);
  await it.draw();
  await it.type('amount', 7);
  await it.type('city', 'Rome');
  assert.equal(await it.save(), 1);
  await it.answer({answer: 'conflict', revision: '2'});
  await it.answer(reread(it, {mail: 'other@b', amount: 9, name: null}, '2', groups));
  await it.draw();
  assert.deepEqual(['amount', 'mail', 'name', 'city'].map((key) => it.form()._values[key]), [7, 'other@b', undefined, 'Rome']);
  assert.deepEqual([it.marks(), it.focused, [...it.card.changed]], [{}, [], [['amount', 7], ['city', 'Rome']]]);
  await it.type('name', 'z');
  it.sent.length = 0;
  await it.save();
  assert.deepEqual(it.sent, [{amount: 7, city: 'Rome', name: 'z'}]);
});

test('read again under an open form: what it marked as wrong is marked still, and a date not taken keeps its text', async () => {
  const it = stand({date: 'date'});
  await it.draw();
  await it.type('amount', 500);
  it.form().controls.until.type('31.12');
  await it.type('until', it.form()._values.until);
  it.card._askFields();
  const before = it.marks();
  assert.deepEqual(before, {amount: 'At most 100', until: 'As DD.MM.YYYY'});
  it.card._takeSections(reread(it, {mail: 'other@b', until: '2026-12-12'}, '2').record);
  it.card._settleRead(it.card.record, 0);
  it.card.requestComponentUpdate('read');
  await it.draw();
  await it.draw();
  assert.deepEqual([it.form()._values.mail, it.form()._values.amount, it.form().controls.until.box.value, it.marks(), it.focused], ['other@b', 500, '31.12', before, []]);
});

test('read again with nothing other in it, the form is told nothing', async () => {
  const it = stand();
  await it.draw();
  await it.type('amount', 500);
  const {formEdit} = it.card;
  it.card._takeSections(reread(it, {amount: 6}, '2').record);
  it.card._settleRead(it.card.record, 0);
  assert.equal(it.card.formEdit, formEdit);
});
