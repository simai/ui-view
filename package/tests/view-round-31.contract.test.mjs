// View round 31: owner decisions C460 and C461 (2026-12-07, via the release train).
// C460, the reason of a change, variant R-B of the study control/studies/2026-12-04-reason-and-history
// in ui-control: a quiet «Указать причину» in the edit bar opens the field; the field is open and
// required when the record requires a reason; a delete is asked in the C39 question window with the
// field; the history draws the reason as the event's note. Ports simai.property-view-port 1.23.0 and
// simai.dataview-port 1.17.0 are accepted ahead of the pair that carries them (ui-source
// feat/ports-reason): the declared contracts stay the pair's editions.
// C461 (amends C205 (2)): the head's icon buttons are on step 1/2.
// The behaviour is held by real presses in tests/browser/property-view-reason.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-07-view-r31.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const card = read('src/smart/view-properties/index.js');
const template = read('src/smart/view-properties/js/templates/default.js');
const body = (source, start) => {
  const at = source.indexOf(start);
  assert.ok(at >= 0, start);
  const next = source.indexOf('\n    }\n', at);
  return source.slice(at, next);
};

test('1: the reason is offered only with change-reason, and required by the record', () => {
  assert.match(body(card, '    get reasonOffered() {'), /capabilities\?\.includes\?\.\("change-reason"\)/u);
  assert.match(body(card, '    get reasonRequired() {'), /this\._reasonRule\?\.required === true/u);
  assert.match(body(card, '    _takeChangeReason(answer) {'), /answer\?\.change_reason/u);
  // Quick edit at the value cannot hold the reason: a record that requires one is edited by group.
  assert.match(body(card, '    get quickEdit() {'), /!this\.reasonRequired/u);
});

test('2: group.save and record.save carry the reason, held and refused as the port says', () => {
  const group = body(card, '    async saveGroup(');
  // Since 1.40.0 the request is built and held back while the same save is on
  // its way between the reason and the confirmation (port 1.24.0, client key).
  assert.match(group, /if \(!this\._checkReason\(\)\) return null;\n\s+const reasonPayload = this\._reasonPayload\(\);\n\s+const request = \{[\s\S]*?\};\n[\s\S]*?this\.confirmation = null;/u);
  assert.match(group, /\.\.\.reasonPayload,\n\s+\.\.\.\(confirm \? \{confirm\} : \{\}\),/u);
  assert.match(group, /if \(this\._refusedForReason\(answer\)\) return answer;/u);
  const all = card.slice(card.indexOf('    async saveAll('), card.indexOf('    _askedToConfirm('));
  assert.match(all, /\.\.\.reasonPayload,/u);
  assert.match(all, /!creating && this\._refusedForReason\(answer\)/u);
  assert.match(body(card, '    _refusedForReason(answer) {'), /\["reason_required", "reason_invalid"\]/u);
  // Trimmed, no control characters but a line feed, only when written.
  assert.match(card, /const REASON_CONTROLS = \/\[\\u0000-\\u0009\\u000B-\\u001F\\u007F\]\/gu;/u);
  assert.match(body(card, '    _reasonPayload() {'), /return reason \? \{reason\} : \{\};/u);
});

test('3: the bars draw «Указать причину» at the far end and the field above them', () => {
  const button = template.slice(template.indexOf('function renderReasonButton('), template.indexOf('function renderGroupEditBar('));
  assert.match(button, /if \(!context\.reasonOffered \|\| context\.reasonShown\) return nothing;/u);
  assert.match(button, /<span class="sf-property-view-reason-add"><sf-button\s+appearance="ghost"\s+scheme="on-surface"/u);
  assert.match(read('src/smart/view-properties/js/templates/default.css'), /\.sf-property-view-reason-add \{\n\s+display: flex;\n\s+margin-inline-start: auto;/u);
  assert.match(button, /icon-start="edit_note"/u);
  const field = template.slice(template.indexOf('function renderReasonField('), template.indexOf('function renderReasonButton('));
  assert.match(field, /<div class="sf-property-view-reason"><sf-input-textarea/u);
  assert.match(field, /maxlength=\$\{String\(context\.reasonLimit\)\}/u);
  assert.match(field, /\?required=\$\{context\.reasonRequired\}/u);
  for (const name of ['renderGroupEditBar', 'renderOpenAllBar']) {
    const bar = template.slice(template.indexOf(`function ${name}(`), template.indexOf('\n}\n', template.indexOf(`function ${name}(`)));
    assert.ok(bar.indexOf('renderReasonField(context)') < bar.indexOf('<div class="sf-property-view-actions'), `${name}: the field above the bar`);
    assert.match(bar, /\$\{renderReasonButton\(context\)\}\n\s+<\/div>/u, `${name}: the button last in the bar`);
  }
});

test('4: a delete is asked in the C39 window with the reason in its options', () => {
  const ask = card.slice(card.indexOf('    async _askDelete('), card.indexOf('    get sectionsAs() {'));
  assert.match(ask, /modal\.setAttribute\("size", "question"\);/u);
  assert.match(ask, /ask\.setAttribute\("appearance", "window"\);/u);
  assert.match(ask, /ask\.setAttribute\("status", "danger"\);/u);
  assert.match(ask, /options\.slot = "options";/u);
  assert.match(ask, /this\._raiseDelete\(\{reason: input \? text : "", confirm: current\}\)/u);
  assert.match(body(card, '    async deleteRecord() {'), /if \(this\.reasonRequired\) return this\._askDelete/u);
});

test('5: the history draws the reason as its note, a sealed one is said', () => {
  const history = read('src/smart/view-properties/js/history.js');
  assert.match(history, /event\.reason_sealed === true && words\.historyReasonSealed \? \{note: words\.historyReasonSealed\}/u);
  assert.match(history, /typeof event\.reason === 'string' && event\.reason\.trim\(\) \? \{note: event\.reason\.trim\(\)\}/u);
});

test('6: a confirmation of the data view may ask the reason (port 1.17.0)', () => {
  const view = read('src/smart/view/index.js');
  assert.match(view, /const rule = confirmReason\(answer\.data\.confirm\.reason\);/u);
  assert.match(view, /const REASON_REFUSALS = new Set\(\["reason_required", "reason_invalid", "approval_reason_invalid"\]\);/u);
  // r31b: the C39 question window, not the view's plain window (C460).
  assert.match(view, /if \(rule\) return this\._askConfirm\(intent, payload, answer\.data\.confirm, rule, \{still, ended\}\);/u);
  const ask = view.slice(view.indexOf('    async _askConfirm('), view.indexOf('    async _dialog('));
  assert.match(ask, /modal\.setAttribute\("size", "question"\);/u);
  assert.match(ask, /ask\.setAttribute\("appearance", "window"\);/u);
  assert.match(ask, /options\.slot = "options";/u);
  assert.match(ask, /input\.setAttribute\("readonly", ""\);/u);
  assert.match(ask, /event\.preventDefault\(\);/u);
  const dialog = view.slice(view.indexOf('    async _dialog('), view.indexOf('    _renderTreeRows('));
  assert.doesNotMatch(dialog, /sf-input-textarea|reasonField|confirmReason/u, 'the plain window has no reason field');
});

test('7: the words, ru and en', () => {
  const keys = {
    'view-properties': ['reason-text', 'reason-add-text', 'reason-hint-text', 'reason-required-text', 'reason-delete-required-text',
      'reason-too-long-text', 'reason-invalid-text', 'history-reason-sealed-text', 'delete-question-text'],
    view: ['reason-text', 'reason-hint-text', 'reason-required-text', 'reason-too-long-text', 'reason-invalid-text'],
  };
  for (const [folder, list] of Object.entries(keys)) for (const language of ['ru', 'en']) {
    const words = json(`src/smart/${folder}/lang/${language}.json`).runtime;
    for (const key of list) assert.ok(words[key], `${folder} ${language} ${key}`);
  }
  assert.equal(json('src/smart/view-properties/lang/ru.json').runtime['reason-add-text'], 'Указать причину');
});

test('8: the head\'s icon buttons are on step 1/2 (C461, amending C205 (2))', () => {
  const head = template.slice(template.indexOf('function renderPanelHead('), template.indexOf('function renderHeadLine('));
  for (const action of ['phone-back', 'favourite', 'close']) {
    const at = head.indexOf(`data-action="${action}"`);
    assert.ok(at > 0, action);
    const tag = head.slice(head.lastIndexOf('<sf-button', at), at);
    assert.match(tag, /size="1\/2"/u, action);
  }
  assert.doesNotMatch(head.replace(/<sf-button\b(?:(?!<sf-button)[\s\S])*?icon-start="arrow_back"[\s\S]*?<\/sf-button>/gu, ''), /size="1\/3"/u);
  const menu = template.slice(template.indexOf('function renderMenuControl('), template.indexOf('function renderMenuControl(') + 2400);
  assert.match(menu, /size=\$\{context\.panel \? '1\/2' : \(context\.controlSize \?\? nothing\)\}/u);
  const docs = read('src/smart/view-properties/docs.md');
  assert.match(docs, /C461, amending C205 \(2\)/u);
});

test('9: versions journalled; ports 1.23.0 and 1.17.0 accepted', () => {
  const properties = json('src/smart/view-properties/component.json');
  const view = json('src/smart/view/component.json');
  // The card moved on in view round 32 (1.37.0, modal="false"); 1.36.0 stays journalled.
  assert.ok(properties['x-history'].some((one) => one.version === '1.36.0'));
  // sf-view moved on in view round 34 (1.49.0, no-heading); 1.47.0 stays journalled.
  assert.ok(view['x-history'].some((one) => one.version === '1.47.0'));
  // r31b: accepted, as 1.19.0 was: in the code, x-port.supports and the
  // manifest's host_port.supported_versions (a 1.23.0 / 1.17.0 host was refused).
  const propertiesCode = read('src/smart/view-properties/index.js');
  const viewCode = read('src/smart/view/index.js');
  // 1.24.0 joined after it (the client key of a save, Larena T-039).
  assert.match(propertiesCode, /const SUPPORTED_PORT_VERSIONS = \[[^\]]*"1\.22\.1", "1\.23\.0"(, "1\.24\.0")?(, "1\.25\.0")?\];/u);
  // 1.18.0 joined after it (saved filters named, view 1.28.2).
  assert.match(viewCode, /const SUPPORTED_PORT_VERSIONS = \[[^\]]*"1\.16\.0", "1\.17\.0"(, "1\.18\.0")?(, "1\.19\.0")?(, "1\.20\.0")?\];/u);
  assert.ok(properties['x-port'].supports.includes('1.23.0'));
  assert.ok(view['x-port'].supports.includes('1.17.0'));
  assert.ok(json('src/smart/view-properties/smart.manifest.json').composition.declarative.host_port.supported_versions.includes('1.23.0'));
  assert.ok(json('src/smart/view/smart.manifest.json').composition.declarative.host_port.supported_versions.includes('1.17.0'));
  assert.ok(existsSync(resolve(root, 'tests/browser/property-view-reason.browser.mjs')));
});
