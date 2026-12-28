import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import * as decimals from '../src/smart/view-properties/js/decimal.js';
import * as money from '../src/smart/view-properties/js/money.js';
import * as requisites from '../src/smart/view-properties/js/requisites.js';
import * as rows from '../src/smart/view-properties/js/rows.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass, fromSource} from './fixtures/class-harness.mjs';

// What a control holds that is no entry yet, a question that stood nowhere, a menu
// that opened nothing (sf-view-properties 1.47.14, 2026-12-28).
const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
globalThis.document = page;
const Card = cardClass({SaveKeys, FieldAsking, CSS: {escape: String}, document: page, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true}),
  CustomEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
const settle = async () => { for (let turn = 0; turn < 10; turn += 1) await new Promise((next) => { setTimeout(next, 0); }); };
const group = (key) => ({key, fields: [{key: `${key}-name`, value: 'as it was'}]});
const record = (id) => ({record_id: id, revision: `${id}-1`, actions: ['record.edit'], view: {profiles: [{id: 'full', label: 'full'}, {id: 'short', label: 'short'}], profile: 'full', editable: []},
  sections: [{key: 's1', groups: [group('a'), group('b')]}, {key: 's2', groups: [group('c')]}]});
function card() {
  const one = new Card();
  one.sent = [];
  one.contains = () => true;
  one.whenRendered = () => {};
  one.setAttribute = (name, value) => { const before = one.getAttribute(name); one.attributes.set(name, String(value)); one.attributeChangedCallback(name, before, String(value)); };
  one.setAttribute('mode', 'auto');
  one.setAttribute('record-id', 'r1');
  Object.assign(one, {record: record('r1'), sections: record('r1').sections, view: record('r1').view});
  one.answers = [];
  one.hostPort = {version: '1.25.0', capabilities: [], raise(intent, payload) {
    one.sent.push([intent, payload.values]);
    return one.answers.shift() ?? Promise.resolve({answer: 'applied', record: record(payload.record_id)});
  }};
  one.editGroup('s1', 'a');
  return one;
}
const field = (one, section, at) => one.sections[section].groups[at].fields[0];

// ── half typed ──

const renderSetField = fromSource('src/smart/view-properties/js/set-fields.js', 'renderSetField',
  {keyed: (_key, one) => one, ...decimals, ...money, ...requisites, ...rows, pageLocale: () => 'en', pageText: (_table, key) => key, renderEditField: () => null, renderViewField: () => null});
// Every value of the template by the word before it: @input=, value= and so on.
function parts(one, name, found = []) {
  if (Array.isArray(one)) one.forEach((each) => parts(each, name, found));
  if (!one?.strings) return found;
  one.strings.forEach((text, at) => {
    if (at >= one.values.length) return;
    if (text.trimEnd().endsWith(name)) found.push(one.values[at]);
    parts(one.values[at], name, found);
  });
  return found;
}
const MONEY = {key: 'sum', propertyType: 'money', value: null};
const draw = (node, field_, said = {}) => renderSetField(field_, field_.value, true, {setFieldValue: (_field, value) => { said.value = value; }, setFieldError: (_field, error) => { said.error = error; }}, {node, size: '1'});

test('a currency without its amount, a comma, a wrong row: none is in the next set of entries', () => {
  const node = {entriesKey: {}, requestComponentUpdate() {}};
  parts(draw(node, MONEY), '@change=').at(-1)({detail: {value: 'EUR'}});
  assert.equal(parts(draw(node, MONEY), ' value=').at(-1), 'EUR', 'it waits for its amount');
  const PERCENT = {key: 'share', propertyType: 'percent', value: '12'};
  parts(draw(node, PERCENT), '@input=')[0]({target: {value: '12,0'}});
  const ITEMS = {key: 'rows', propertyType: 'items', columns: [{key: 'n', type: 'number'}, {key: 'm', type: 'number'}], value: [{n: '1', m: '2'}]};
  const said = {};
  parts(draw(node, ITEMS, said), '@input=')[0]({target: {value: 'x'}});
  assert.ok(said.error);
  // Another record: another object.
  node.entriesKey = {};
  assert.equal(parts(draw(node, MONEY), ' value=').at(-1), '');
  const later = {};
  parts(draw(node, ITEMS, later), '@input=')[1]({target: {value: '3'}});
  assert.equal(later.error, null, 'the mistake was of the rows before');
});

test('a control that speaks after it has gone writes to what it was drawn with', () => {
  const node = {entriesKey: {}, requestComponentUpdate() {}};
  const PERCENT = {key: 'share', propertyType: 'percent', value: '500', max: 100};
  const gone = draw(node, PERCENT);
  const cash = draw(node, MONEY);
  node.entriesKey = {};
  parts(gone, '@focusout=')[0]();
  parts(cash, '@change=').at(-1)({detail: {value: 'EUR'}});
  assert.deepEqual(parts(draw(node, PERCENT), '?invalid='), [false], 'not left here, so not said here');
  assert.equal(parts(draw(node, MONEY), ' value=').at(-1), '');
});

test('the card gives a new object with every new set of entries, the same one while they last', async () => {
  const one = card();
  const seen = [one.entriesKey];
  const fresh = (name) => { assert.ok(!seen.includes(one.entriesKey), name); seen.push(one.entriesKey); };
  one.changeField(field(one, 0, 0), 'typed');
  assert.equal(one.entriesKey, seen[0]);
  one.cancelEdit(); fresh('«Cancel» of a group');
  one.editGroup('s1', 'a'); fresh('a group opened');
  one.changeField(field(one, 0, 0), 'typed');
  await one.saveGroup(); fresh('a group saved');
  one.setAttribute('mode', 'edit');
  one.changeField(field(one, 0, 0), 'typed');
  const before = one.entriesKey;
  one.cancelEdit();
  assert.notEqual(one.entriesKey, before, '«Cancel» of a card open all at once');
});

test('the edited controls and the related list are drawn anew by these keys', () => {
  const template = readFileSync(new URL('../src/smart/view-properties/js/templates/default.js', import.meta.url), 'utf8');
  assert.equal(template.match(/keyed\(context\.entriesKey, renderFieldValue\(context, forEntries\(context, field\), true/gu)?.length, 3);
  assert.match(template, /keyed\(`\$\{context\.collection \|\| ''\}:\$\{context\.recordId \|\| ''\}:\$\{groupKey\}`/u);
});

// ── a question that stood nowhere ──

function asked(one, place) {
  one.changeField(field(one, 0, 0), 'typed');
  one.editGroup('s1', 'b');
  assert.ok(one.switchAsk);
  Object.defineProperty(one, 'sectionsFeed', {configurable: true, value: place.feed ?? false});
  Object.defineProperty(one, 'sectionsLayout', {configurable: true, value: place.layout ?? 'tabs'});
  one.phoneSection = place.phone ?? '';
  one.selectedSection = place.selected ?? 's1';
}
test('the question is asked at the foot where its group is not drawn, and at the group where it is', () => {
  for (const [place, foot] of [[{}, false], [{feed: true, selected: 's2'}, false], [{selected: 's2'}, true], [{layout: 'level'}, true], [{layout: 'level', phone: 's1'}, false]]) {
    const one = card();
    asked(one, place);
    assert.equal(one.switchAtFoot, foot, JSON.stringify(place));
  }
  const gone = card();
  asked(gone, {});
  gone.sections = [{key: 's1', groups: [group('b')]}, gone.sections[1]];
  assert.equal(gone.switchAtFoot, true, 'the view holds the group no more');
  assert.equal(card().switchAtFoot, false, 'nothing is asked');
});

test('the foot draws the question in place of its buttons', () => {
  const of = (context) => fromSource('src/smart/view-properties/js/templates/default.js', 'renderActions', {html: (strings, ...values) => ({strings, values})})(context);
  const component = {answerSwitch() {}};
  const text = JSON.stringify(of({switchAtFoot: true, component, word: (key) => key, errors: new Map(), switchAsk: {group: 'b'}, switchQuestion: 'Save the changes?', mode: 'view'}));
  assert.ok(text.includes('Save the changes?'), text);
});

test('«Save» at the foot shows the group first: a refusal has where to stand', async () => {
  const one = card();
  asked(one, {selected: 's2'});
  const shown = [];
  one._showSection = (key) => shown.push(key);
  one.answers.push(Promise.resolve({answer: 'refused', reason: 'validation', errors: {'a-name': 'no'}}));
  await one.answerSwitch('save');
  assert.equal(shown[0], 's1');
  const drawn = card();
  asked(drawn, {});
  const kept = [];
  drawn._showSection = (key) => kept.push(key);
  drawn.answers.push(Promise.resolve({answer: 'refused', reason: 'validation', errors: {'a-name': 'no'}}));
  await drawn.answerSwitch('save');
  assert.deepEqual(kept, []);
});

test('asked over an entry made during a save and taken back: once saved, the asked group opens', async () => {
  const one = card();
  let answer;
  one.answers.push(new Promise((next) => { answer = next; }));
  one.changeField(field(one, 0, 0), 'sent');
  const saving = one.saveGroup();
  one.changeField(field(one, 0, 0), 'sent and more');
  one.editGroup('s1', 'b');
  assert.ok(one.switchAsk);
  one.changeField(field(one, 0, 0), 'sent');
  const saved = record('r1');
  saved.sections[0].groups[0].fields[0].value = 'sent';
  answer({answer: 'applied', record: saved});
  await saving;
  await settle();
  assert.equal(one.switchAsk, null);
  assert.deepEqual(one.editing, {section: 's1', group: 'b'});
});

test('a view that ends the edit takes the question with it', async () => {
  const one = card();
  asked(one, {});
  one._readView('short');
  await settle();
  assert.deepEqual([one.editing, one.switchAsk], [null, null]);
});

// ── «⋯» ──

test('«⋯» stands for the views only where it can open them', () => {
  const renderMenuControl = fromSource('src/smart/view-properties/js/templates/default.js', 'renderMenuControl', {nothing: null, html: () => 'menu'});
  const of = (more) => renderMenuControl({panelMenuItems: [], hasHostSlot: () => false, viewProfiles: [{id: 'a'}, {id: 'b'}], component: {}, ...more});
  assert.equal(of({canConfigureView: false}), null);
  assert.equal(of({canConfigureView: true}), 'menu');
  assert.equal(of({canConfigureView: false, canDeleteRecord: true}), 'menu');
});
