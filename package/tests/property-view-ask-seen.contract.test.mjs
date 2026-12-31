import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, drawn, fromSource, handlers} from './fixtures/class-harness.mjs';

// «Сохранить изменения?» of the record card is asked where it is seen, and
// before the view is arranged (sf-view-properties 1.47.1). The real card's
// source; the host answers when the test lets it. By real presses:
// tests/browser/property-view-ask-seen.browser.mjs.
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  viewLayers: () => ({}), CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((done) => { setTimeout(done, 0); }); };
const record = (values = {}, revision = '1') => ({revision, actions: ['record.edit'], sections: [
  {key: 's', groups: [{key: 'g', fields: [{key: 'name', value: values.name ?? ''}]}]},
  {key: 't', groups: [{key: 'h', fields: [{key: 'city', value: ''}]}]}]});
const applied = {answer: 'applied', record_id: 'r1', revision: '2', record: record({name: 'A'}, '2')};

function card({layout = 'tabs', feed = false, mode = 'auto', profiles = [], arranges = true} = {}) {
  const one = new Card();
  Object.assign(one, {waiting: [], sent: [], entered: 0});
  Object.defineProperties(one, {sectionsLayout: {get: () => layout}, sectionsFeed: {get: () => feed}, canConfigureView: {get: () => arranges},
    viewProfiles: {get: () => profiles}});
  one._layerRevision = () => '1';
  one._layerCopy = () => ({});
  one._focusAfterRender = () => {};
  one._readShownGroups = () => {};
  one._bringTabIntoView = () => {};
  one._bindSectionDropTarget = () => {};
  one.setAttribute('mode', mode);
  if (mode !== 'create') one.setAttribute('record-id', 'r1');
  one.record = record();
  one.sections = record().sections;
  one.selectedSection = 's';
  one.phoneSection = layout === 'level' ? 's' : null;
  one.hostPort = {version: '1.25.0', capabilities: [], raise(intent, payload) {
    if (intent === 'record.load') return new Promise(() => {});
    one.sent.push({intent, ...payload});
    return new Promise((answer) => { one.waiting.push(answer); });
  }};
  if (mode === 'auto') one.editGroup('s', 'g');
  return one;
}
const type = (one, value = 'A') => one.changeField(one.sections[0].groups[0].fields[0], value);
// The person turns to the other section, the entries stay, and presses «Изменить» there.
const away = (one, layout) => { if (layout === 'level') { one.closePhoneSection(); one.openPhoneSection('t'); } else one.selectSection('t'); };
const shown = (one, layout) => (layout === 'level' ? one.phoneSection : one.selectedSection);

for (const layout of ['tabs', 'rail', 'column', 'phone', 'level']) {
  test(`${layout}: the question of a group in another section opens that section, and the answer the one asked for`, async () => {
    for (const answer of ['save', 'discard', 'cancel']) {
      const one = card({layout});
      type(one);
      away(one, layout);
      one.editGroup('t', 'h');
      assert.ok(one.switchAsk, 'asked');
      assert.equal(shown(one, layout), 's', 'the group that asks is on screen');
      one.answerSwitch(answer);
      if (answer === 'save') { await settle(); one.waiting[0](applied); }
      await settle();
      const stays = answer === 'cancel';
      assert.equal(shown(one, layout), stays ? 's' : 't', answer);
      assert.equal(one.editing.group, stays ? 'g' : 'h', answer);
      assert.deepEqual(Object.fromEntries(one.changed), stays ? {name: 'A'} : {}, answer);
      assert.equal(one.sent.length, answer === 'save' ? 1 : 0, answer);
    }
  });
}

test('a save asked from the question that does not apply leaves its section on screen', async () => {
  const one = card();
  type(one);
  away(one);
  one.editGroup('t', 'h');
  one.answerSwitch('save');
  await settle();
  one.waiting[0]({answer: 'refused', errors: {name: 'Taken'}});
  await settle();
  assert.deepEqual([one.selectedSection, one.editing.group, one.changed.get('name')], ['s', 'g', 'A']);
});

test('sections read as one feed are not turned by the question', () => {
  const one = card({feed: true});
  type(one);
  one.selectedSection = 't';
  one.editGroup('t', 'h');
  assert.ok(one.switchAsk);
  assert.equal(one.selectedSection, 't');
});

for (const mode of ['auto', 'edit', 'create']) {
  test(`${mode}: arranging the view asks about unsaved entries first`, async () => {
    for (const answer of ['save', 'discard', 'stay']) {
      const one = card({mode});
      type(one);
      one.chooseMenuItem('configure');
      assert.equal(one.configuring, false, 'not entered yet');
      assert.equal(one.leaveAsk?.kind, 'configure', 'asked, with the question of closing');
      assert.deepEqual(Object.fromEntries(one.changed), {name: 'A'});
      one.answerLeave(answer);
      if (answer === 'save') {
        await settle();
        assert.equal(one.configuring, false, 'the save is waited for');
        one.waiting[0](applied);
      }
      await settle();
      assert.equal(one.configuring, answer !== 'stay', answer);
      assert.deepEqual(Object.fromEntries(one.changed), answer === 'stay' ? {name: 'A'} : {}, answer);
      assert.equal(one.sent.length, answer === 'save' ? 1 : 0, answer);
      assert.ok(!one.events.some(([name]) => /close$/u.test(name)), 'the page is not asked to close');
    }
  });
}

test('a save that does not apply does not arrange, and keeps the entries', async () => {
  const one = card();
  type(one);
  one.startConfiguringView();
  one.answerLeave('save');
  await settle();
  one.waiting[0]({answer: 'conflict', message: 'Moved'});
  await settle();
  assert.equal(one.configuring, false);
  assert.equal(one.changed.get('name'), 'A');
});

test('a save already on its way is waited for without a question', async () => {
  const one = card();
  type(one);
  one.saveGroup();
  assert.equal(one.startConfiguringView(), false);
  assert.equal(one.leaveAsk ?? null, null);
  one.waiting[0](applied);
  await settle();
  assert.equal(one.configuring, true);
  assert.equal(one.sent.length, 1);
});

for (const mode of ['auto', 'edit', 'create']) {
  for (const end of ['refused', 'unavailable', 'broken', 'applied', 'never']) {
    test(`${mode}: «Настроить вид» pressed again over a long save waits for its answer (${end})`, async () => {
      const one = card({mode});
      const clock = Date.now;
      let now = clock();
      Date.now = () => now;
      try {
        type(one);
        if (one.openAll) one.saveAll(); else one.saveGroup();
        for (let press = 0; press < 3; press += 1) {
          assert.equal(one.chooseMenuItem('configure'), false);
          now += 60000;
        }
        assert.equal(one.configuring, false, 'not entered over a save without an answer');
        assert.deepEqual(Object.fromEntries(one.changed), {name: 'A'}, 'what is entered stays');
        if (end === 'never') {
          await settle();
          assert.equal(one.configuring, false);
          // The person's own way out: «Отмена» of the edit, then arranging.
          if (mode !== 'auto') return;
          one.cancelEdit();
          assert.equal(one.chooseMenuItem('configure'), true);
          assert.equal(one.configuring, true);
          return;
        }
        one.waiting[0](end === 'applied' ? applied : end === 'broken' ? Promise.reject(new TypeError('Failed to fetch')) : {answer: end, message: 'No'});
        await settle();
        assert.equal(one.configuring, end === 'applied');
        assert.equal(one.sent.length, 1, 'sent once');
        assert.deepEqual(Object.fromEntries(one.changed), end === 'applied' ? {} : {name: 'A'});
        if (end === 'applied') return;
        // Pressed after the refusal it asks, as over any unsaved entry.
        one.chooseMenuItem('configure');
        assert.equal(one.leaveAsk?.kind, 'configure');
        assert.equal(one.configuring, false);
      } finally {
        Date.now = clock;
      }
    });
  }
}

test('nothing entered: arranging opens at once', () => {
  const one = card();
  assert.equal(one.startConfiguringView(), true);
  assert.equal(one.configuring, true);
});

test('the view chooser of the menu is opened after the answer', async () => {
  const one = card();
  const waited = [];
  one.whenRendered = (run, options) => { if (options?.next) waited.push(run); };
  type(one);
  one.chooseMenuItem('view-profile-picker');
  assert.equal(waited.length, 0);
  one.answerLeave('discard');
  await settle();
  assert.deepEqual([one.configuring, waited.length], [true, 1]);
});

test('the version: sf-view-properties 1.47.1 (patch), journalled', () => {
  const component = JSON.parse(readFileSync(new URL('../src/smart/view-properties/component.json', import.meta.url), 'utf8'));
  assert.equal(component['x-history'].find((one) => one.version === '1.47.1')?.kind, 'patch');
  assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === '1.47.0' && one.to === '1.47.1'));
});

// A card open all at once (sf-view-properties 1.47.5): its own foot stood before the foot of the
// arranging, which then had neither of its two ways out, and the menu is hidden meanwhile.
const TEMPLATE = 'src/smart/view-properties/js/templates/default.js';
const [renderGroup, renderActions] = ['renderGroup', 'renderActions'].map((name) => fromSource(TEMPLATE, name));
const look = (one, mode) => {
  const context = {configuring: one.configuring, leaveAsk: one.leaveAsk, canConfigureView: true, openAll: one.openAll, mode, mayEdit: true, editing: one.editing, changed: one.changed, errors: new Map(),
    hasHostSlot: () => false, visible: (list) => list ?? [], entryError: () => null, canChangeVisibility: () => true, fieldChoices: () => [], groupAt: () => 0, groupCount: 1,
    word: (key) => key, saveText: 'save', createText: 'create', component: one};
  const section = {key: 's', groups: [{key: 'g', fields: []}]};
  return {foot: Array.from(drawn(renderActions(context)).matchAll(/data-action="?([a-z-]+)/gu), ([, name]) => name),
    typing: /sf-property-view-group--editing/u.test(drawn(renderGroup(context, section, section.groups[0]))),
    menu: one.panelMenuItems.some(({id}) => id === 'configure')};
};
const ARRANGED = {foot: ['done-configuring', 'cancel-configuring'], typing: false, menu: false};
for (const mode of ['edit', 'create']) for (const leave of ['commitConfiguringView', 'cancelConfiguringView']) {
  const open = {foot: [mode === 'create' ? 'create' : 'save', 'cancel'], typing: true, menu: true};
  test(`${mode}: open all at once, arranged and left by ${leave}, the entry saved, dropped or none`, async () => {
    for (const answer of [null, 'save', 'discard']) {
      const one = card({mode});
      if (answer) type(one);
      assert.deepEqual(look(one, mode), open, 'before');
      assert.equal(one.startConfiguringView(), !answer);
      if (answer) {
        assert.deepEqual(look(one, mode).foot, ['leave-stay', 'leave-save', 'leave-cancel'], 'the question alone');
        assert.deepEqual(Object.fromEntries(one.changed), {name: 'A'});
        one.answerLeave(answer);
        await settle();
        if (answer === 'save') { one.waiting[0](applied); await settle(); }
      }
      // A record just made is read: its groups are open one at a time.
      const made = mode === 'create' && answer === 'save';
      assert.deepEqual(look(one, one.mode), ARRANGED, `${answer}: arranged`);
      await one[leave]();
      assert.deepEqual([one.configuring, one.openAll, one.changed.size, one.sent.length], [false, !made, 0, answer === 'save' ? 1 : 0], `${answer}`);
      assert.deepEqual(look(one, one.mode), made ? {foot: [], typing: false, menu: true} : open, `${answer}: after`);
    }
  });

  test(`${mode}: a reason typed alone and a file that arrives while arranged are kept, ${leave}`, async () => {
    const one = card({mode, profiles: [{id: 'a'}, {id: 'b'}]});
    Object.assign(one, {reasonOpen: true, reasonText: 'Asked by the client'});
    assert.equal(one.startConfiguringView(), true);
    type(one, 'late');
    const chosen = one.selectViewProfile('b');
    one.waiting[0]({answer: 'applied', record: record()});
    await chosen;
    await one[leave]();
    assert.deepEqual([one.reasonOpen, one.reasonText, Object.fromEntries(one.changed)], [true, 'Asked by the client', {name: 'late'}]);
    // Dropped by the person, the reason goes with the entries.
    one.startConfiguringView();
    await one.answerLeave('discard');
    assert.deepEqual([one.configuring, one.reasonText, one.changed.size], [true, '', 0]);
  });
}

// A reason typed with no field changed (1.47.8): nothing to save and nothing asked; it stands in the next edit of
// this record, until that is saved or cancelled.
const WHY = 'Asked by the client';
const reasoned = (form) => {
  const one = card();
  one.hostPort.capabilities = ['change-reason'];
  one.formDraws = () => true;
  if (form === 'all') { one.cancelEdit(); one.chooseMenuItem('edit-all'); } else one.editGroup('s', 'g');
  one.openReason();
  one.setReason(WHY);
  return one;
};
const reopen = (one, form) => { if (form === 'all') one.chooseMenuItem('edit-all'); else one.editGroup(form === 'other' ? 't' : 's', form === 'other' ? 'h' : 'g'); };
const reasonOf = (one) => [one.reasonOpen, one.reasonText, ...(one.formEdit ? [Object.entries(one.formEdit.value).find(([, value]) => value === WHY) ? 'in the form' : 'not in the form'] : [])];
for (const form of ['group', 'all']) for (const next of ['group', 'other', 'all']) {
  const there = next === 'all' ? [true, WHY] : [true, WHY, 'in the form'];
  test(`${form}, then ${next}: a reason typed alone is not asked about and stands in the next edit`, async () => {
    const one = reasoned(form);
    assert.equal(one.chooseMenuItem('configure'), true, 'arranged at once');
    assert.deepEqual([one.leaveAsk ?? null, one.sent.length, one.conflict ?? null], [null, 0, null]);
    await one.commitConfiguringView();
    reopen(one, next);
    assert.deepEqual(reasonOf(one), there);
    // Sent with a change, once.
    type(one);
    if (next === 'all') one.saveAll(); else one.saveGroup();
    assert.equal(one.sent[0].reason, WHY);
    one.waiting[0](applied);
    await settle();
    reopen(one, next);
    assert.equal(one.reasonText, '', 'gone with the save');
  });
}

test('a reason typed alone goes on to another group, and through «Сохранить» with nothing changed', () => {
  const one = reasoned('group');
  one.editGroup('t', 'h');
  assert.deepEqual([one.switchAsk ?? null, one.editing.group, ...reasonOf(one)], [null, 'h', true, WHY, 'in the form']);
  one.saveGroup();
  assert.deepEqual([one.editing, one.sent.length, one.reasonText], [null, 0, '']);
  // A value edited in its own window has no place for the reason, and does not send it.
  Object.defineProperty(one, 'quickEdit', {get: () => true});
  one.startQuick('s', 'g', 'name');
  type(one);
  one.saveGroup();
  assert.equal('reason' in one.sent[0], false);
  one.endQuick();
  one.editGroup('s', 'g');
  assert.equal(one.reasonText, WHY);
});

test('a reason typed alone is gone after «Отменить», for another record and once the card is closed', async () => {
  for (const [name, leave] of Object.entries({
    cancel: (one) => { one.startConfiguringView(); one.stopConfiguringView(); one.editGroup('s', 'g'); one.cancelEdit(); },
    dropped: async (one) => { type(one); one.startConfiguringView(); await one.answerLeave('discard'); one.stopConfiguringView(); },
    record: (one) => { one.startConfiguringView(); one.stopConfiguringView(); one.load('record-id-changed'); one.record = record(); },
    closed: (one) => {
      one.startConfiguringView(); one.stopConfiguringView();
      Object.defineProperties(one, {panel: {get: () => true}, panelOpen: {get: () => false}});
      one.syncPanelOpen();
    },
  })) {
    const one = reasoned('group');
    await leave(one);
    one.editGroup('s', 'g');
    assert.deepEqual(reasonOf(one), [false, '', 'not in the form'], name);
  }
});

// Another view chosen by a person who may choose among the views and not arrange them (1.47.7): the picker above the
// fields. The answer ended the edit, and what was entered went without a word.
const VIEWS = [{id: 'a', label: 'A'}, {id: 'b', label: 'B'}, {id: 'c', label: 'C'}];
const viewed = (id) => ({answer: 'applied', record: {...record(), view: {profiles: VIEWS, profile: id}}});
const renderViewChooser = fromSource(TEMPLATE, 'renderViewChooser');
const chooser = (form) => {
  const one = card({mode: ['edit', 'create'].includes(form) ? form : 'auto', profiles: VIEWS, arranges: false});
  one.view = {profiles: VIEWS, profile: 'a'};
  one.focused = [];
  one._focusAfterRender = (selector) => one.focused.push(selector);
  // As in the page: the id of a record just made is read at once.
  one.setAttribute = (name, value) => { const before = one.getAttribute(name); one.attributes.set(name, String(value)); one.attributeChangedCallback(name, before, String(value)); };
  if (form === 'all') { one.cancelEdit(); one.chooseMenuItem('edit-all'); }
  return one;
};
const choose = (one, id) => {
  const [press] = handlers(renderViewChooser({canConfigureView: false, viewProfiles: one.viewProfiles, viewProfile: one.viewProfile, component: one}), 'sf-profile-picker-select', '');
  return press({detail: {id}});
};
const intents = (one) => one.sent.map(({intent, profile}) => (intent === 'view.profile' ? `view ${profile}` : intent));
const WRITE = {group: 'group.save', all: 'record.save', edit: 'record.save', create: 'record.create'};
for (const form of ['group', 'all', 'edit', 'create']) {
  test(`${form}: another view chosen over unsaved entries asks first`, async () => {
    for (const answer of ['stay', 'discard', 'save']) {
      const one = chooser(form);
      type(one);
      choose(one, 'b');
      assert.deepEqual([one.leaveAsk?.kind, Object.fromEntries(one.changed), intents(one)], ['view', {name: 'A'}, []], 'asked, kept, nothing sent');
      one.answerLeave(answer);
      await settle();
      if (answer === 'stay') {
        assert.deepEqual([one.leaveAsk, Object.fromEntries(one.changed), intents(one), one.viewProfile], [null, {name: 'A'}, [], 'a']);
        continue;
      }
      if (answer === 'save') {
        assert.deepEqual(intents(one), [WRITE[form]], 'the save is waited for');
        one.waiting[0]({...applied, record: {...applied.record, view: {profiles: VIEWS, profile: 'a'}}});
        await settle();
      }
      assert.deepEqual(intents(one), [...(answer === 'save' ? [WRITE[form]] : []), 'view b'], answer);
      one.waiting.at(-1)(viewed('b'));
      await settle();
      assert.deepEqual([one.viewProfile, one.changed.size, one.focused], ['b', 0, ['[data-action="view-profile"]']], answer);
    }
  });

  test(`${form}: a save that does not apply keeps the view and the entries`, async () => {
    for (const end of [{answer: 'refused', message: 'No'}, {answer: 'conflict', message: 'Moved'}, {answer: 'unavailable'}, null,
      ...(form === 'create' ? [] : [{answer: 'refused', reason: 'confirm_required', confirm: {digest: 'd', summary: 'Sure?'}}])]) {
      const one = chooser(form);
      type(one);
      choose(one, 'b');
      one.answerLeave('save');
      await settle();
      one.waiting[0](end ?? Promise.reject(new TypeError('Failed to fetch')));
      await settle();
      assert.deepEqual([Object.fromEntries(one.changed), intents(one), one.viewProfile], [{name: 'A'}, [WRITE[form]], 'a']);
      assert.ok(one.conflict || one.confirmation, 'and said');
    }
  });

  test(`${form}: another view over a save on its way waits for it, the last one chosen`, async () => {
    for (const end of ['applied', 'refused']) {
      const one = chooser(form);
      const clock = Date.now;
      let now = clock();
      Date.now = () => now;
      try {
        type(one);
        if (one.openAll) one.saveAll(); else one.saveGroup();
        for (const id of ['b', 'b', 'c']) { choose(one, id); now += 60000; }
        assert.deepEqual([one.leaveAsk ?? null, intents(one)], [null, [WRITE[form]]], 'not asked, waited for');
        one.waiting[0](end === 'applied' ? applied : {answer: end, message: 'No'});
        await settle();
        assert.deepEqual([intents(one).slice(1), Object.fromEntries(one.changed)], end === 'applied' ? [['view c'], {}] : [[], {name: 'A'}], end);
      } finally { Date.now = clock; }
    }
  });

  test(`${form}: nothing entered, another view at once; what is entered before it comes stays`, async () => {
    const one = chooser(form);
    choose(one, 'a');
    choose(one, 'none');
    assert.deepEqual(intents(one), [], 'the same view, a view that is not there');
    choose(one, 'b');
    assert.deepEqual([one.leaveAsk ?? null, intents(one)], [null, ['view b']]);
    type(one, 'later');
    one.waiting[0](viewed('b'));
    await settle();
    assert.deepEqual([one.viewProfile, Object.fromEntries(one.changed), Boolean(one.editing || one.openAll)], ['b', {name: 'later'}, true]);
  });

  test(`${form}: a view the host does not open leaves the one on screen, what is entered meanwhile too`, async () => {
    for (const answer of ['refused', 'unavailable']) {
      const one = chooser(form);
      choose(one, 'b');
      type(one, 'later');
      one.waiting[0]({answer, message: 'No'});
      await settle();
      assert.deepEqual([one.viewProfile, Object.fromEntries(one.changed)], ['a', {name: 'later'}], answer);
    }
  });
}

test('a reason typed alone stands in the next edit after another view too', async () => {
  for (const form of ['group', 'all']) {
    const one = chooser(form);
    one.hostPort.capabilities = ['change-reason'];
    one.openReason();
    one.setReason(WHY);
    choose(one, 'b');
    assert.deepEqual([one.leaveAsk ?? null, intents(one)], [null, ['view b']], form);
    one.waiting[0](viewed('b'));
    await settle();
    if (form === 'group') { assert.equal(one.editing, null); one.editGroup('s', 'g'); }
    assert.deepEqual([one.viewProfile, one.reasonText], ['b', WHY], form);
  }
});

test('the view changed by the page, not by the person: as it was, nothing is asked', async () => {
  // By its script: the edit of the group ends, the entries with it.
  const script = chooser('group');
  script.setReason(WHY);
  type(script);
  script.selectViewProfile('b');
  script.waiting[0](viewed('b'));
  await settle();
  assert.deepEqual([script.leaveAsk ?? null, script.viewProfile, script.changed.size, script.editing], [null, 'b', 0, null]);
  script.editGroup('s', 'g');
  assert.equal(script.reasonText, '');
  // By the answer of a read: the entries and the edit stay.
  const reading = chooser('group');
  type(reading);
  reading.hostPort.raise = async () => ({...viewed('b')});
  await reading.load('requested');
  assert.deepEqual([reading.leaveAsk ?? null, reading.viewProfile, Object.fromEntries(reading.changed), reading.editing?.group], [null, 'b', {name: 'A'}, 'g']);
});

test('sf-view-properties 1.47.5 to 1.47.45 are patches, journalled', () => {
  const of = (name) => JSON.parse(readFileSync(new URL(`../src/smart/view-properties/${name}`, import.meta.url), 'utf8'));
  const [component, manifest] = [of('component.json'), of('smart.manifest.json')];
  assert.equal(component.version, manifest.version);
  for (const [from, to] of [['1.47.4', '1.47.5'], ['1.47.5', '1.47.6'], ['1.47.6', '1.47.7'], ['1.47.7', '1.47.8'], ['1.47.8', '1.47.9'], ['1.47.9', '1.47.10'], ['1.47.10', '1.47.11'], ['1.47.11', '1.47.12'], ['1.47.12', '1.47.13'], ['1.47.13', '1.47.14'], ['1.47.14', '1.47.15'], ['1.47.15', '1.47.16'], ['1.47.16', '1.47.17'], ['1.47.17', '1.47.18'], ['1.47.18', '1.47.19'], ['1.47.19', '1.47.20'], ['1.47.20', '1.47.21'], ['1.47.21', '1.47.22'], ['1.47.22', '1.47.23'], ['1.47.23', '1.47.24'], ['1.47.24', '1.47.25'], ['1.47.25', '1.47.26'], ['1.47.26', '1.47.27'], ['1.47.27', '1.47.28'], ['1.47.28', '1.47.29'], ['1.47.29', '1.47.30'], ['1.47.30', '1.47.31'], ['1.47.31', '1.47.32'], ['1.47.32', '1.47.33'], ['1.47.33', '1.47.34'], ['1.47.34', '1.47.35'], ['1.47.35', '1.47.36'], ['1.47.36', '1.47.37'], ['1.47.37', '1.47.38'], ['1.47.38', '1.47.39'], ['1.47.39', '1.47.40'], ['1.47.40', '1.47.41'], ['1.47.41', '1.47.42'], ['1.47.42', '1.47.43'], ['1.47.43', '1.47.44'], ['1.47.44', '1.47.45']]) {
    assert.equal(component['x-history'].find((one) => one.version === to)?.kind, 'patch');
    for (const {migrations} of [component['x-registry'].compatibility, manifest.compatibility]) assert.ok(migrations.some((one) => one.from === from && one.to === to));
  }
});

// The wish outlived the confirmation, and the group opened after a later save.
for (const [name, instead] of Object.entries({
  'types on': (one) => type(one, 'AB'),
  'asks for another and stays': (one) => { type(one, 'AB'); one.editGroup('t', 'h'); return one.answerSwitch('cancel'); },
  cancels: (one) => { one.cancelConfirmation(); type(one, 'AB'); },
})) test(`a confirmation not given, the person ${name}: the group asked for does not open after a later save`, async () => {
  const one = card();
  type(one);
  one.editGroup('t', 'h');
  one.answerSwitch('save');
  await settle();
  one.waiting[0]({answer: 'refused', reason: 'confirm_required', confirm: {summary: 'Sure?', digest: 'd'}});
  await settle();
  assert.ok(one.confirmation);
  await instead(one);
  one.saveGroup();
  await settle();
  one.waiting[1]({answer: 'refused', reason: 'confirm_required', confirm: {summary: 'Sure?', digest: 'd2'}});
  await settle();
  one.confirmSave();
  await settle();
  one.waiting[2]({...applied, record: record({name: 'AB'}, '2')});
  await settle();
  assert.deepEqual([one.sent.length, one.editing, one.selectedSection], [3, null, 's']);
});

test('a confirmation given at once opens the group asked for', async () => {
  const one = card();
  type(one);
  one.editGroup('t', 'h');
  one.answerSwitch('save');
  await settle();
  one.waiting[0]({answer: 'refused', reason: 'confirm_required', confirm: {summary: 'Sure?', digest: 'd'}});
  await settle();
  one.confirmSave();
  await settle();
  one.waiting[1](applied);
  await settle();
  assert.equal(one.editing?.group, 'h');
});
