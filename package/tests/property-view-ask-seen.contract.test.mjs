import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass} from './fixtures/class-harness.mjs';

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

function card({layout = 'tabs', feed = false, mode = 'auto'} = {}) {
  const one = new Card();
  Object.assign(one, {waiting: [], sent: [], entered: 0});
  Object.defineProperties(one, {sectionsLayout: {get: () => layout}, sectionsFeed: {get: () => feed}, canConfigureView: {get: () => true},
    viewProfiles: {get: () => []}});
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
