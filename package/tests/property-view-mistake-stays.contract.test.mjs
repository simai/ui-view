import assert from 'node:assert/strict';
import test from 'node:test';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';

// A mistake once shown stays until the value is right, whatever way the field was left
// and come back to (sf-view-properties 1.47.28). A control drawn anew judges its value
// in its own render, a task after the card's: asked with the card's, it said nothing.
// In a browser: tests/browser/save-asks-fields.browser.mjs, the scene section.
const judge = {
  amount: (value) => (Number(value) > 100 ? {rangeOverflow: 'At most 100'} : null),
  mail: (value) => (String(value ?? '').includes('@') ? null : {typeMismatch: 'Not an address'}),
  from: () => null,
};

// A Framework control as core/js/smart-base.js draws one: valid until its first render.
function control(key, value, text = null) {
  const waiting = [];
  const heard = new Set();
  const attributes = new Map();
  const one = {localName: 'sf-input', isConnected: true, isRendered: false, willValidate: true, validity: {valid: true}, validationMessage: '',
    sfFormValue: () => (text === null ? String(value ?? '') : ''), addEventListener: (type, done) => type === 'change' && heard.add(done), querySelectorAll: () => [], contains: (node) => node === one,
    // Changed by the person: a day picked, the field cleared, another text typed.
    change: () => heard.forEach((done) => done({currentTarget: one})), attributes,
    hasAttribute: (name) => attributes.has(name), getAttribute: (name) => attributes.get(name) ?? null, setAttribute: (name, value) => attributes.set(name, value), removeAttribute: (name) => attributes.delete(name),
    whenRendered: () => (one.isRendered ? Promise.resolve() : new Promise((done) => { waiting.push(done); }))};
  one.judge = (wrong = text === null ? judge[key](value) : {customText: text}) => {
    one.isRendered = true;
    one.validity = {valid: !wrong, ...wrong};
    one.validationMessage = wrong ? Object.values(wrong)[0] : '';
    waiting.splice(0).forEach((done) => done());
  };
  return one;
}

function card(mode, layout, choice = 'single') {
  const Card = cardClass({SaveKeys, FieldAsking, document: {activeElement: null, querySelectorAll: () => [], addEventListener() {}}, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true})});
  const one = new Card();
  let after = [];
  one.contains = () => true;
  one.whenRendered = (done) => { after.push(done); };
  one.toggleAttribute = (name, on) => (on ? one.setAttribute(name, '') : one.removeAttribute(name));
  one.setAttribute('mode', mode === 'group' ? 'auto' : mode);
  one.setAttribute('show-rare', '');
  one.wide = true;
  one.loadHistory = () => {};
  Object.defineProperties(one, {sectionsLayout: {get: () => layout}, sectionsViewChoice: {get: () => choice}, historyOffered: {value: true}});
  const fields = [{key: 'amount', label: 'Amount', value: 5, rare: true}, {key: 'mail', label: 'Mail', value: 'a@b', rare: true},
    {key: 'from', label: 'From', value: '2026-10-14', rare: true}, {key: 'name', label: 'Name', value: 'x', required: true, rare: true}];
  Object.assign(one, {sections: [{key: 's1', groups: [{key: 'a', fields}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'note', label: 'Note', value: ''}]}]}],
    selectedSection: 's1', phoneSection: layout === 'level' ? 's1' : null, record: {record_id: 'r1', revision: '1', actions: ['record.edit']}});
  // One group edited in its place in the record.
  if (mode === 'group') one.editing = {section: 's1', group: 'a'};
  const sent = [];
  one.hostPort = {version: '1.24.0', capabilities: [], raise: (_intent, payload) => { sent.push(payload.values); return new Promise(() => {}); }};
  const shown = () => !one.historyOpen && one.showRare && (choice === 'feed' || (layout === 'level' ? one.phoneSection : one.selectedSection) === 's1');
  const value = (key) => (one.changed.has(key) ? one.changed.get(key) : one.fieldAt(key).field.value);
  let drawn = {};
  const make = () => { drawn = Object.fromEntries(Object.keys(judge).map((key) => [key, control(key, value(key))])); };
  make();
  Object.values(drawn).forEach((each) => each.judge());
  one._fieldRoot = (key) => (shown() ? drawn[key] ?? null : null);
  const settle = () => new Promise((next) => { setTimeout(next, 0); });
  return {
    one, sent, settle, choose: (next) => { choice = next; },
    type(key, next) { one.changeField(one.fieldAt(key).field, next); const now = drawn[key]; now.sfFormValue = () => String(next ?? ''); now.judge(judge[key](next)); one.askedErrors.has(key) && one.askedErrors.ask(one.fieldAt(key).field); },
    half(key, wrong = {badInput: 'No such date'}) { drawn[key].sfFormValue = () => null; drawn[key].judge(wrong); },
    control: (key) => drawn[key],
    words: () => Object.fromEntries(one.lostWords ?? []),
    // The card's render: what is off the page is gone, what is shown again is made anew
    // and draws itself after the card has said it is rendered.
    async draw() {
      if (!shown()) { Object.values(drawn).forEach((each) => { each.isConnected = false; }); make(); }
      after.splice(0).forEach((done) => done());
      if (shown()) Object.values(drawn).forEach((each) => each.isRendered || each.judge());
      await settle();
    },
    async save() { const said = mode === 'group' ? one.saveGroup() : one.saveAll(); await settle(); return sent.length ? 'sent' : (await said)?.answer; },
    said: () => Object.fromEntries(one.errorList.map(({key, message}) => [key, message])),
  };
}

const WAYS = {
  'another tab': ['tabs', (one) => one.selectSection('s2'), (one) => one.selectSection('s1')],
  'the rail': ['rail', (one) => one.selectSection('s2'), (one) => one.selectSection('s1')],
  'the list of sections': ['level', (one) => one.closePhoneSection(), (one) => one.openPhoneSection('s1')],
  'the history': ['tabs', (one) => one.openHistory(), (one) => one.closeHistory()],
  'the rare fields hidden': ['tabs', (one) => one.toggleShowRare(), (one) => one.toggleShowRare()],
};

for (const [name, [layout, away, back]] of Object.entries(WAYS)) {
  for (const mode of ['edit', 'create', 'group']) {
    test(`${name} and back, ${mode}: a value past its limit and one of a wrong form say why until they are right`, async () => {
      for (const saved of [true, false]) {
        const it = card(mode, layout);
        it.type('amount', 500);
        it.type('mail', 'nobody');
        away(it.one);
        await it.draw();
        if (saved) assert.equal(await it.save(), 'refused');
        back(it.one);
        await it.draw();
        assert.deepEqual(it.said(), {amount: 'At most 100', mail: 'Not an address'}, saved ? 'after a save' : 'without one');
        away(it.one);
        await it.draw();
        back(it.one);
        await it.draw();
        assert.deepEqual(it.said(), {amount: 'At most 100', mail: 'Not an address'}, 'and again');
        assert.equal(await it.save(), 'refused');
        it.type('amount', 50);
        assert.deepEqual(it.said(), {mail: 'Not an address'});
        it.type('mail', 'n@b');
        assert.deepEqual([it.said(), await it.save()], [{}, 'sent']);
      }
    });

    test(`${name} and back, ${mode}: required, half typed, reported by the control, refused by the host; an untouched field says nothing`, async () => {
      const it = card(mode, layout);
      away(it.one);
      await it.draw();
      back(it.one);
      await it.draw();
      assert.deepEqual([it.said(), it.words()], [{}, {}], 'nothing touched');
      it.one.changeField(it.one.fieldAt('name').field, '');
      assert.equal(await it.save(), 'refused');
      it.half('from');
      it.one.reportFieldError({key: 'mail'}, 'Not whole');
      it.one.errors.set('amount', 'Taken');
      const required = it.said().name;
      assert.ok(required);
      away(it.one);
      await it.draw();
      assert.equal(it.said().from, 'No such date', 'out of sight it holds the save');
      back(it.one);
      await it.draw();
      assert.deepEqual(it.said(), {amount: 'Taken', mail: 'Not whole', name: required}, 'the half-typed text is gone, the field has the day it holds');
      assert.deepEqual(it.words(), {from: 'No such date'}, 'and says why, as no mistake');
    });
  }
}

for (const [name, way] of [['the feed left for one section', (one) => one.setSectionsView('single')], ['another width', (one) => one._widthChanged(false)]]) {
  test(`${name}: the value past its limit says why when its section is opened`, async () => {
    const it = card('edit', 'tabs', 'feed');
    it.type('amount', 500);
    it.one.selectedSection = 's2';
    way(it.one);
    it.choose('single');
    await it.draw();
    it.one.selectSection('s1');
    await it.draw();
    assert.deepEqual([it.said(), await it.save()], [{amount: 'At most 100'}, 'refused']);
  });
}

// A date the field did not take goes with its control: the field has the day before it
// again, and the words stay under it, so the date is not lost in silence. They hold no
// save and are not counted (sf-view-properties 1.47.29).
const REFUSED = {'past its limit': {rangeOverflow: 'Not after 31.12.2026'}, 'half typed': {badInput: 'As DD.MM.YYYY'}};
for (const [what, wrong] of Object.entries(REFUSED)) for (const [name, [layout, away, back]] of Object.entries(WAYS)) for (const mode of ['edit', 'create', 'group']) {
  test(`a date ${what}, ${name} and back, ${mode}: its words stay till the field is changed or the entries go`, async () => {
    const words = {from: Object.values(wrong)[0]};
    const come = async (saves = true) => {
      const it = card(mode, layout);
      it.one.changeField(it.one.fieldAt('name').field, 'y');
      it.half('from', wrong);
      away(it.one);
      await it.draw();
      if (saves) assert.deepEqual([await it.save(), it.one.conflict, it.sent], ['refused', `From: ${words.from}`, []], 'before the return it is held and named');
      back(it.one);
      await it.draw();
      return it;
    };
    for (const saves of [true, false]) {
      const it = await come(saves);
      assert.deepEqual([it.words(), it.said(), it.one.conflict, it.one.unsavedFields], [words, {}, null, 1], 'said at the field, nothing at the button');
      away(it.one);
      await it.draw();
      back(it.one);
      await it.draw();
      assert.deepEqual(it.words(), words, 'and again');
      it.type('amount', 6);
      assert.deepEqual(it.words(), words, 'another field changed');
      assert.equal(await it.save(), 'sent');
      assert.deepEqual(it.sent, [{name: 'y', amount: 6}], 'what the field shows is what goes');
    }
    const picked = await come();
    picked.one.changeField(picked.one.fieldAt('from').field, '2026-10-20');
    assert.deepEqual(picked.words(), {}, 'picked');
    const same = await come();
    same.control('from').change();
    assert.deepEqual(same.words(), {}, 'the same day typed, or another wrong text: no change is said, the control speaks');
    const cancelled = await come();
    cancelled.one._dropEntries();
    assert.deepEqual(cancelled.words(), {}, 'cancelled, or another record');
    const saved = await come();
    saved.one._keepEntries(new Map());
    assert.deepEqual(saved.words(), {}, 'saved');
  });
}

test('a group sf-form draws: the words are put on the control once the form has drawn it, and taken off by a change', async () => {
  const it = card('group', 'tabs');
  it.half('from', REFUSED['past its limit']);
  it.one.selectSection('s2');
  await it.draw();
  it.one.formEdit = {section: 's1', group: 'a', fields: [], value: {}};
  let formDrawn = null;
  const form = {isRendered: false, whenRendered: (done) => { formDrawn = done; }};
  it.one._formOf = () => form;
  const root = it.one._fieldRoot;
  it.one._fieldRoot = (key) => (form.isRendered ? root(key) : null);
  it.one.selectSection('s1');
  await it.draw();
  form.isRendered = true;
  formDrawn();
  await it.settle();
  const date = it.control('from');
  assert.deepEqual([it.said(), date.getAttribute('error-message'), date.hasAttribute('invalid')], [{}, 'Not after 31.12.2026', true]);
  date.change();
  assert.deepEqual([it.words(), [...date.attributes.keys()]], [{}, []]);
});

test('the words are drawn where a field says its mistake, a mistake of now before them', () => {
  for (const name of ['renderField', 'renderEditRow']) {
    const calls = [];
    const draw = fromSource('src/smart/view-properties/js/templates/default.js', name, {fieldError: (...given) => { calls.push(given[0] ?? null); return ''; }, renderFieldValue: () => '', keyed: (_key, one) => one,
      conditionedField: (field) => field, fieldDisabled: () => false});
    const say = (errors, lost) => { draw({errors: new Map(errors), lostWords: new Map(lost), controlErrors: new Set(), mayEdit: true, editing: true, values: new Map(), changed: new Map(), component: {shownValue: () => null}}, {key: 'from'}, true); return calls.at(-1); };
    assert.deepEqual([say([], []), say([], [['from', 'Not after']]), say([['from', 'Fill it in']], [['from', 'Not after']])], [null, 'Not after', 'Fill it in'], name);
  }
});
