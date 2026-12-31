import assert from 'node:assert/strict';
import test from 'node:test';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';
import {DATES, drawnDate} from './fixtures/drawn-date.mjs';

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

function card(mode, layout, choice = 'single', {date = null, rules} = {}) {
  const Card = cardClass({SaveKeys, FieldAsking, document: {activeElement: null, querySelectorAll: () => [], addEventListener() {}}, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: (field, values) => ({visible: field.key !== 'from' || values.get('note') !== 'off', enabled: true})});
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
    {key: 'from', label: 'From', value: date ? DATES[date].held : '2026-10-14', rare: true, when: {}}, {key: 'name', label: 'Name', value: 'x', required: true, rare: true}];
  Object.assign(one, {sections: [{key: 's1', groups: [{key: 'a', fields}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'note', label: 'Note', value: ''}]}]}],
    selectedSection: 's1', phoneSection: layout === 'level' ? 's1' : null, record: {record_id: 'r1', revision: '1', actions: ['record.edit']}});
  // One group edited in its place in the record.
  if (mode === 'group') one.editing = {section: 's1', group: 'a'};
  const sent = [];
  one.hostPort = {version: '1.24.0', capabilities: [], raise: (_intent, payload) => { sent.push(payload.values); return new Promise((done) => { answer = done; }); }};
  let answer = null;
  const hidden = (key) => key === 'from' && one.changed.get('note') === 'off';
  const shown = () => !one.historyOpen && one.showRare && (choice === 'feed' || (layout === 'level' ? one.phoneSection : one.selectedSection) === 's1');
  const value = (key) => (one.changed.has(key) ? one.changed.get(key) : one.standingValue(one.fieldAt(key)?.field ?? {}));
  let drawn = {};
  const fresh = (key) => (date && key === 'from' ? drawnDate(date, value(key), {rules, changed: (next) => one.changeField({...one.fieldAt(key).field, entrySeat: one.entrySeat}, next)}) : control(key, value(key)));
  const make = () => { drawn = Object.fromEntries(Object.keys(judge).map((key) => [key, fresh(key)])); };
  make();
  Object.values(drawn).forEach((each) => each.judge());
  one._fieldRoot = (key) => (shown() ? drawn[key] ?? null : null);
  let gone = false;
  let anew = false;
  const settle = () => new Promise((next) => { setTimeout(next, 0); });
  return {
    one, sent, settle, answer: async (said) => { answer(said); await settle(); }, choose: (next) => { choice = next; },
    type(key, next) { one.changeField(one.fieldAt(key).field, next); const now = drawn[key]; now.sfFormValue = () => String(next ?? ''); now.judge(judge[key](next)); one.askedErrors.has(key) && one.askedErrors.ask(one.fieldAt(key).field); },
    half(key, wrong = {badInput: 'No such date'}) { drawn[key].sfFormValue = () => null; drawn[key].judge(wrong); },
    control: (key) => drawn[key],
    // Every field is drawn anew at once.
    redrawn() {
      const before = drawn;
      make();
      anew = true;
      Object.values(before).forEach((each) => { each.isConnected = false; });
    },
    // The record has the field no more.
    leave: (key) => { drawn[key].isConnected = false; delete drawn[key]; },
    words: () => Object.fromEntries(one.lostWords ?? []),
    // The card's render: what is off the page is gone, what is shown again is made anew
    // and draws itself after the card has said it is rendered.
    async draw({stuck = false} = {}) {
      if (hidden('from')) { drawn.from.isConnected = false; delete drawn.from; gone = true; } else if (gone) { gone = false; drawn.from = fresh('from'); }
      if (!shown()) { Object.values(drawn).forEach((each) => { each.isConnected = false; }); make(); }
      // Drawn in this very render, it has its value; at the next one it is given the value of then.
      if (!anew) drawn.from?.give?.(value('from'));
      anew = false;
      after.splice(0).forEach((done) => done());
      if (shown() && !stuck) Object.values(drawn).forEach((each) => each.isRendered || each.judge());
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
    assert.equal(await saved.save(), 'sent');
    await saved.answer({answer: 'applied', revision: '2', record_id: 'r1', record: {...saved.one.record, record_id: 'r1'}});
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

// sf-view-properties 1.47.30, after 1.42.26 of simai/ui-pro.
test('a field that does not finish drawing itself keeps its mistake; it is typed right, left or let go of all the same', async () => {
  for (const mode of ['edit', 'create', 'group']) {
    const it = card(mode, 'tabs');
    const typed = (value) => {
      const now = it.control('amount');
      // A Framework field judges what is typed at once, drawn or not.
      const wrong = judge.amount(value);
      Object.assign(now, {validity: {valid: !wrong, ...wrong}, validationMessage: wrong ? wrong.rangeOverflow : '', sfFormValue: () => String(value)});
      it.one.changeField({...it.one.fieldAt('amount').field, entrySeat: it.one.entrySeat}, value);
    };
    it.type('amount', 500);
    it.one.selectSection('s2');
    await it.draw();
    it.one.selectSection('s1');
    await it.draw({stuck: true});
    assert.deepEqual([it.said(), await it.save()], [{amount: 'At most 100'}, 'refused'], mode);
    it.one.selectSection('s2');
    await it.draw({stuck: true});
    assert.equal(it.one.selectedSection, 's2', 'left');
    it.one.selectSection('s1');
    await it.draw({stuck: true});
    typed(700);
    assert.deepEqual(it.said(), {amount: 'At most 100'}, 'typed wrong again');
    typed(50);
    assert.deepEqual(it.said(), {}, 'typed right');
    assert.equal(await it.save(), 'sent');
    assert.deepEqual(it.sent, [{amount: 50}]);
    const left = card(mode, 'tabs');
    left.type('amount', 500);
    left.one.selectSection('s2');
    await left.draw();
    left.one.selectSection('s1');
    await left.draw({stuck: true});
    left.one._dropEntries();
    assert.deepEqual(left.said(), {}, 'let go of');
  }
});

test('the page puts the value right while the section is closed: the mistake goes; the same value, or one a control sends as it goes, lets nothing go', async () => {
  for (const mode of ['edit', 'create', 'group']) for (const own of [false, true]) {
    const it = card(mode, 'tabs');
    const field = () => it.one.fieldAt('amount').field;
    it.type('amount', 500);
    if (own) it.one.reportFieldError({key: 'amount'}, 'At most 100');
    it.one.selectSection('s2');
    await it.draw();
    assert.equal(await it.save(), 'refused');
    it.one.changeField(field(), 500);
    assert.deepEqual(it.said(), {amount: 'At most 100'}, 'the same');
    it.one.changeField({...field(), entrySeat: it.one.entrySeat}, 501);
    assert.deepEqual(it.said(), {amount: 'At most 100'}, 'sent late by a control');
    it.one.changeField(field(), 50);
    assert.deepEqual([it.said(), await it.save(), it.sent], [{}, 'sent', [{amount: 50}]], `${mode} ${own}`);
  }
});

test('a save that does not go through keeps the words; an answer does not take the ones said after the save was sent', async () => {
  for (const mode of ['edit', 'create', 'group']) {
    const lose = async (it) => {
      it.half('from');
      it.one.selectSection('s2');
      await it.draw();
      it.one.selectSection('s1');
      await it.draw();
    };
    for (const refusal of [{answer: 'refused', message: 'No'}, {answer: 'error', reason: 'host-threw'}]) {
      const it = card(mode, 'tabs');
      it.one.changeField(it.one.fieldAt('name').field, 'y');
      await lose(it);
      assert.equal(await it.save(), 'sent');
      await it.answer(refusal);
      assert.deepEqual(it.words(), {from: 'No such date'}, `${mode} ${refusal.answer}`);
    }
    const it = card(mode, 'tabs');
    it.one.changeField(it.one.fieldAt('name').field, 'y');
    assert.equal(await it.save(), 'sent');
    await lose(it);
    assert.deepEqual(it.words(), {from: 'No such date'});
    await it.answer({answer: 'applied', revision: '2', record_id: 'r1', record: {...it.one.record, record_id: 'r1', sections: it.one.sections}});
    assert.deepEqual([it.words(), Boolean(it.one.openAll || it.one.editing)], [{from: 'No such date'}, true], `${mode}: said after the save was sent, over fields still edited`);
  }
});

test('a date not taken, hidden by its condition and shown again: its words are under it, and hold nothing while it is hidden', async () => {
  for (const mode of ['edit', 'create']) for (const asked of [true, false]) {
    const it = card(mode, 'tabs');
    const note = (value) => it.one.changeField({...it.one.fieldAt('note').field, entrySeat: it.one.entrySeat}, value);
    it.half('from');
    if (asked) assert.equal(await it.save(), 'refused');
    note('off');
    await it.draw();
    assert.deepEqual([it.said(), it.one.inputErrors.size], [{}, 0], 'hidden');
    note('on');
    await it.draw();
    assert.deepEqual([it.words(), it.said()], [{from: 'No such date'}, {}], `${mode}, shown again, ${asked ? 'after a save' : 'without one'}`);
    it.control('from').change();
    assert.deepEqual(it.words(), {});
    const untouched = card(mode, 'tabs');
    untouched.one.changeField(untouched.one.fieldAt('note').field, 'off');
    await untouched.draw();
    untouched.one.changeField(untouched.one.fieldAt('note').field, 'on');
    await untouched.draw();
    assert.deepEqual([untouched.words(), untouched.said()], [{}, {}], 'untouched');
  }
});

// sf-view-properties 1.47.31. What is refused is no value: with the value the field had
// before the answer it became a change, and the next save wrote it over the host's own.
const ANSWERS = {'the same day': (field) => field, 'another day': (field) => ({...field, value: '2026-12-29'}), 'the field left out': () => null};
for (const mode of ['edit', 'group', 'create']) for (const [said, day] of Object.entries(ANSWERS)) for (const place of ['come back to', 'left', 'not left']) {
  test(`${mode}: a date refused while the save is on its way, the section ${place}, the answer brings ${said}: it is no change`, async () => {
    for (const real of [false, true]) {
      const it = card(mode, 'tabs');
      const type = (key, value) => it.one.changeField({...it.one.fieldAt(key).field, entrySeat: it.one.entrySeat}, value);
      type('name', 'y');
      assert.equal(await it.save(), 'sent');
      it.half('from');
      if (real) type('amount', 7);
      if (place !== 'not left') { it.one.selectSection('s2'); await it.draw(); }
      if (place === 'come back to') { it.one.selectSection('s1'); await it.draw(); }
      const sections = it.one.sections.map((section) => ({...section, groups: section.groups.map((group) => ({...group,
        fields: group.fields.map((field) => (field.key === 'from' ? day(field) : field.key === 'name' ? {...field, value: 'y'} : field)).filter(Boolean)}))}));
      await it.answer({answer: 'applied', revision: '2', record_id: 'r1', record: {record_id: 'r1', revision: '2', actions: ['record.edit'], sections}});
      const holds = it.one.fieldAt('from')?.field?.value;
      assert.equal(holds, {'the same day': '2026-10-14', 'another day': '2026-12-29'}[said]);
      assert.deepEqual([...it.one.changed], real ? [['amount', 7]] : [], 'the changes');
      if (said === 'the field left out') {
        // Nowhere to say it: only a change keeps the edit open, and nothing of the date holds its save.
        if (mode === 'group') assert.equal(Boolean(it.one.editing), real);
        it.leave('from');
        await it.draw();
        assert.deepEqual([it.said(), it.one.unsavedFields], [{}, real ? 1 : 0]);
        if (!real) continue;
        it.sent.length = 0;
        assert.equal(await it.save(), 'sent');
        assert.deepEqual(it.sent, [{amount: 7}]);
        continue;
      }
      assert.ok(it.one.openAll || it.one.editing, 'the edit stays open');
      // Refused text still in its control, or gone with it, is told; the words alone count for nothing.
      if (place === 'come back to') assert.deepEqual([it.words(), it.said(), it.one.unsavedFields], [{from: 'No such date'}, {}, real ? 1 : 0]);
      else {
        assert.deepEqual([it.said(), it.one.unsavedFields], [{from: 'No such date'}, real ? 2 : 1], 'held and named: closing asks');
        it.sent.length = 0;
        assert.equal(await it.save(), 'refused', 'and the save is held');
      }
      if (place === 'left') { it.one.selectSection('s1'); await it.draw(); assert.deepEqual([it.words(), it.said()], [{from: 'No such date'}, {}]); }
      if (place === 'not left') { it.control('from').validity = {valid: true}; it.control('from').sfFormValue = () => holds; }
      assert.equal(it.one.fieldValues().get('from'), holds, 'the field has what the record holds');
      type('amount', 8);
      it.sent.length = 0;
      assert.equal(await it.save(), 'sent');
      assert.deepEqual(it.sent, [{amount: 8}], 'the next save');
    }
  });
}

for (const mode of ['edit', 'group']) for (const wrong of [true, false]) {
  test(`${mode}: «Сохранить» of the question before leaving, ${wrong ? 'a date refused during that save: the card stays with the words' : 'nothing since: the card goes'}`, async () => {
    const it = card(mode, 'tabs');
    const gone = [];
    it.one.changeField(it.one.fieldAt('name').field, 'y');
    it.one._askLeave({kind: 'record', go: () => gone.push('gone')});
    const left = it.one.answerLeave('save');
    await it.settle();
    assert.equal(it.sent.length, 1);
    if (wrong) {
      it.half('from');
      it.one.selectSection('s2');
      await it.draw();
      it.one.selectSection('s1');
      await it.draw();
    }
    await it.answer({answer: 'applied', revision: '2', record_id: 'r1'});
    await left;
    assert.deepEqual([gone, it.words(), [...it.one.changed]], wrong ? [[], {from: 'No such date'}, []] : [['gone'], {}, []]);
  });
}

test('a value the page gives to a field on screen is asked about once the control has it', async () => {
  for (const mode of ['edit', 'create', 'group']) for (const right of [true, false]) {
    const it = card(mode, 'tabs');
    it.type('amount', 500);
    assert.equal(await it.save(), 'refused');
    assert.deepEqual(it.said(), {amount: 'At most 100'});
    // The control still holds what it held: it draws the given value itself, after the card.
    const now = it.control('amount');
    let next = null;
    now.whenRendered = (_done, {next: later} = {}) => (later ? new Promise((done) => { next = done; }) : Promise.resolve());
    const given = right ? 50 : 700;
    it.one.changeField(it.one.fieldAt('amount').field, given);
    assert.deepEqual(it.said(), {amount: 'At most 100'}, 'not judged yet');
    now.sfFormValue = () => String(given);
    now.judge();
    now.judge(judge.amount(given));
    next?.();
    await it.settle();
    assert.deepEqual([it.said(), await it.save()], right ? [{}, 'sent'] : [{amount: 'At most 100'}, 'refused'], `${mode}, ${given}`);
  }
});

// The text itself comes back where the field can take it again: a date, one with a time and
// a time. The field judges it as if it had been typed, so it holds the save once more.
const settled = async (it) => { for (let turn = 0; turn < 4; turn += 1) await it.settle(); };
for (const [kind, {held, refused}] of Object.entries(DATES)) for (const [text, [, said]] of Object.entries(refused)) for (const [name, [layout, away, back]] of Object.entries(WAYS)) {
  test(`${kind} ${text}, ${name} and back: the typed text is in the field again, with its own words`, async () => {
    for (const mode of ['edit', 'create', 'group']) for (const saves of [true, false]) {
      const it = card(mode, layout, 'single', {date: kind});
      await settled(it);
      it.one.changeField(it.one.fieldAt('name').field, 'y');
      it.control('from').type(text);
      await settled(it);
      for (let turn = 0; turn < 2; turn += 1) {
        away(it.one);
        await it.draw();
        await settled(it);
        if (saves) assert.equal(await it.save(), 'refused');
        back(it.one);
        await it.draw();
        assert.notEqual(it.said().from, undefined, 'held all the while the field draws itself');
        await settled(it);
        const date = it.control('from');
        assert.deepEqual([date.box.value, date.value, it.said(), it.words(), it.one.conflict], [text, held, {from: said}, {}, null], `${mode}, turn ${turn}`);
        assert.deepEqual([...date.attributes.keys()], [], 'the field says its own words');
      }
      assert.deepEqual([await it.save(), it.sent, [...it.one.changed]], ['refused', [], [['name', 'y']]]);
      const [typed, value] = DATES[kind].right;
      it.control('from').type(typed);
      await settled(it);
      assert.deepEqual([it.said(), await it.save(), it.sent], [{}, 'sent', [{name: 'y', from: value}]]);
    }
  });
}

test('the panel turns to another width: the typed date is in the field drawn anew', async () => {
  for (const mode of ['edit', 'create', 'group']) {
    const it = card(mode, 'tabs', 'single', {date: 'date'});
    await settled(it);
    it.control('from').type('31.12');
    it.one._widthChanged(false);
    it.redrawn();
    await it.draw();
    await settled(it);
    assert.deepEqual([it.control('from').box.value, it.said(), it.words()], ['31.12', {from: 'As DD.MM.YYYY'}, {}], mode);
  }
});

test('the record moved under the text, and the fields are drawn anew at once: the text stays over what follows', async () => {
  for (const mode of ['edit', 'create', 'group']) {
    const it = card(mode, 'tabs', 'single', {date: 'date'});
    await settled(it);
    it.control('from').type('31.12');
    it.one._askFields();
    it.one._keepStanding();
    it.one.sections[0].groups[0].fields.find(({key}) => key === 'from').value = '2026-12-12';
    it.one._widthChanged(false);
    it.redrawn();
    for (let turn = 0; turn < 3; turn += 1) {
      await it.draw();
      await settled(it);
    }
    assert.deepEqual([it.control('from').box.value, it.said(), it.words()], ['31.12', {from: 'As DD.MM.YYYY'}, {}], mode);
  }
});

test('the limits moved meanwhile and the date fits: the field takes it, one change', async () => {
  const rules = {...DATES.date, refused: {'15.10.2026': ['rangeOverflow', 'Not after 14.10.2026']}};
  const it = card('edit', 'tabs', 'single', {date: 'date', rules});
  await settled(it);
  it.control('from').type('15.10.2026');
  it.one.selectSection('s2');
  await it.draw();
  rules.refused = {};
  it.one.selectSection('s1');
  await it.draw();
  await settled(it);
  assert.deepEqual([it.said(), it.words(), [...it.one.changed], await it.save()], [{}, {}, [['from', '2026-10-15']], 'sent']);
});

test('nothing refused, or the field closed by now: no text is put in it', async () => {
  const it = card('edit', 'tabs', 'single', {date: 'date'});
  await settled(it);
  it.one.selectSection('s2');
  await it.draw();
  it.one.selectSection('s1');
  await it.draw();
  await settled(it);
  assert.deepEqual([it.control('from').box.value, it.said(), it.words()], ['14.10.2026', {}, {}]);
  it.control('from').type('31.12');
  it.one.selectSection('s2');
  await it.draw();
  it.one.fieldAt('from').field.readonly = true;
  it.one.selectSection('s1');
  await it.draw();
  await settled(it);
  assert.equal(it.control('from').box.value, '14.10.2026');
  assert.deepEqual(it.said(), {});
});
