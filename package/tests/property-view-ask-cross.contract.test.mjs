import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {cardClass, drawn, fromSource} from './fixtures/class-harness.mjs';

// The question over unsaved entries is left by Esc or a cross (owner decision
// C464); there was no cross, so on a phone a person could not stay. By real
// presses: tests/browser/property-view-leave-dirty and -switch-dirty.
const path = 'src/smart/view-properties/js/templates/default.js';
const said = [];
const context = {
  switchQuestion: 'Save?', saveText: 'Save', cancelText: 'Cancel', closeLabel: 'The page\'s own', word: (key) => ({closeLabel: 'Close', switchUnsavedPlainText: 'Save?'})[key],
  component: {answerSwitch: (answer) => said.push(['switch', answer]), answerLeave: (answer) => said.push(['leave', answer])},
};
const find = (one) => (Array.isArray(one) ? one.map(find).find(Boolean)
  : !one?.strings ? null : one.strings.some((text) => text.includes('<sf-button-close')) ? one : find(one.values));

for (const [name, action, answer] of [['renderSwitchAsk', 'switch-stay', ['switch', 'cancel']], ['renderLeaveAsk', 'leave-stay', ['leave', 'stay']]]) {
  test(`${name}: two answers and a cross that stays`, () => {
    const ask = fromSource(path, name, {groupBarSticky: () => false})(context);
    const text = drawn(ask);
    assert.equal(text.match(/<sf-button\s/gu).length, 2, 'never a third answer (C462)');
    assert.equal(text.match(/<sf-button-close/gu).length, 1);
    const line = find(ask);
    assert.match(drawn(line), new RegExp(`aria-label=Close\\s+data-action=${action}`, 'u'), 'named by the word, not by the card\'s close-label');
    said.length = 0;
    line.values.find((value) => typeof value === 'function')();
    assert.deepEqual(said, [answer]);
  });
}

test('staying gives the focus back to the Save of what is edited', async () => {
  const {answerLeave} = cardClass().prototype;
  for (const [editing, openAll, save] of [[{section: 's', group: 'g'}, false, 'g'], [null, true, null]]) {
    const one = {leaveAsk: {kind: 'close'}, editing, openAll, requestComponentUpdate() {}};
    assert.equal(await answerLeave.call(one, 'stay'), null);
    assert.equal(one.leaveAsk, null);
    assert.deepEqual(one._focusSwitchAfterRender, {save});
  }
});

test('the cross is a part the card asks for, its word is in every language', () => {
  const read = (file) => readFileSync(new URL(`../src/smart/view-properties/${file}`, import.meta.url), 'utf8');
  assert.match(read('index.js'), /"sf-button-close"/u);
  for (const lang of ['en', 'ru']) assert.ok(JSON.parse(read(`lang/${lang}.json`)).runtime['close-label'], lang);
});

test('the version: sf-view-properties 1.47.2 (patch), journalled', () => {
  const read = (file) => JSON.parse(readFileSync(new URL(`../src/smart/view-properties/${file}`, import.meta.url), 'utf8'));
  const component = read('component.json');
  assert.equal(component['x-history'].find((one) => one.version === '1.47.2')?.kind, 'patch');
  for (const {migrations} of [component['x-registry'].compatibility, read('smart.manifest.json').compatibility]) assert.ok(migrations.some((one) => one.from === '1.47.1' && one.to === '1.47.2'));
});
