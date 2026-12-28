import assert from 'node:assert/strict';
import test from 'node:test';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import * as decimals from '../src/smart/view-properties/js/decimal.js';
import * as money from '../src/smart/view-properties/js/money.js';
import * as requisites from '../src/smart/view-properties/js/requisites.js';
import * as rows from '../src/smart/view-properties/js/rows.js';
import {cardClass, fromSource, handlers} from './fixtures/class-harness.mjs';

// What is half typed is held by the control alone, so a control kept for its place and
// given to another field, or to another row, shows it there (sf-view-properties 1.47.19).
// Each control here is the list of places and keys it is drawn under.
const keyed = (key, one) => ({strings: ['', ''], values: [one], key});
function controls(one, under = [], found = []) {
  if (Array.isArray(one)) one.forEach((each, at) => controls(each, [...under, `at ${at}`], found));
  else if (one?.control) found.push([one.control, under.join('/')]);
  else if (one?.strings) one.values.forEach((each) => controls(each, one.key === undefined || typeof one.key === 'object' ? under : [...under, `key ${one.key}`], found));
  return found;
}
const nothing = Symbol('nothing');

test('a field keeps its control when the one above it goes or comes, and gives it to no other', () => {
  const renderGroup = fromSource('src/smart/view-properties/js/templates/default.js', 'renderGroup',
    {keyed, nothing, renderFieldValue: (_context, field) => ({control: field.key}), renderEntryName: () => '', fieldError: () => ''});
  const entriesKey = {};
  for (const way of [{openAll: true}, {editing: {section: 's', group: 'g'}}, {}]) {
    const draw = (keys, hidden = '') => Object.fromEntries(controls(renderGroup({component: {}, entriesKey, configuring: false, mayEdit: true, ...way,
      visible: (list) => (list ?? []).filter((one) => one.key !== hidden), errors: new Map(), entryError: () => null, layerDenied: () => '', word: (key) => key,
      fieldChoices: () => [], groupAt: () => 0, groupCount: 1, canChangeVisibility: () => true},
    {key: 's'}, {key: 'g', fields: keys.map((key) => ({key}))})));
    const before = draw(['reason', 'from', 'till']);
    const after = draw(['reason', 'from', 'till'], 'reason');
    assert.deepEqual(Object.keys(after), ['from', 'till']);
    assert.deepEqual([after.from, after.till], [before.from, before.till], 'they stay');
    assert.notEqual(draw(['paid']).paid, before.reason, 'another section');
  }
});

test('a row taken out or moved leaves no control to the next one; a row added touches none', () => {
  const renderSetField = fromSource('src/smart/view-properties/js/set-fields.js', 'renderSetField',
    {keyed, ...decimals, ...money, ...requisites, ...rows, pageLocale: () => 'en', pageText: (_table, key) => key, renderViewField: () => null, renderEditField: (field) => ({control: field.key})});
  const node = {entriesKey: {}, requestComponentUpdate() {}};
  const field = {key: 'plan', propertyType: 'items', columns: [{key: 'day', type: 'date'}], value: [{day: '2026-01-01'}, {day: '2026-01-02'}, {day: '2026-01-03'}]};
  const draw = () => renderSetField(field, field.value, true, {setFieldValue: (_field, value) => { field.value = value; }, setFieldError() {}}, {node, size: '1'});
  const under = () => Object.fromEntries(controls(draw()))['plan[1].day'];
  const press = (at) => handlers(draw(), 'click', '')[at]();
  assert.equal(handlers(draw(), 'click', '').length, 10, 'three for a row, and the row added');
  const first = under();
  press(9);
  assert.equal(field.value.length, 4);
  assert.equal(under(), first, 'a row added');
  press(2);
  const removed = under();
  assert.notEqual(removed, first, 'a row taken out');
  press(1);
  assert.notEqual(under(), removed, 'a row moved');
});

// sf-view-properties 1.47.19: a refused text goes with the control it was typed in.
test('the mistake of a half-typed date goes with its control, and holds the save while its section is shut', () => {
  const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
  const Card = cardClass({SaveKeys, FieldAsking, document: page, CSS: {escape: String}, versionAtLeast: () => true, fieldRefusal: () => null,
    fieldConditions: (field, values) => ({visible: field.key !== 'from' || !values.get('kind'), enabled: true})});
  const make = () => {
    const one = new Card();
    let drawnThen = null;
    Object.assign(one, {sections: [{key: 's1', groups: [{key: 'a', fields: [{key: 'kind', value: ''}, {key: 'from', value: '2026-10-14'}]}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'paid'}]}]}],
      selectedSection: 's1', record: {}, wide: true, hostPort: {version: '1.24.0'}, _readShownGroups() {}, _sectionChanged() {}, whenRendered: (done) => { drawnThen = done; }});
    Object.defineProperties(one, {openAll: {value: true}, sectionsFeed: {value: false}});
    one._fieldRoot = (key) => (one._fieldsOnScreen().here.some((field) => field.key === key) ? {} : null);
    const control = {isConnected: true, addEventListener() {}};
    one.askedErrors.hold('from', {control, message: 'no such date'});
    one.askedErrors.askAll = () => {};
    return {one, control, draw: () => { const done = drawnThen; drawnThen = null; done?.(); }, held: () => [...one.inputErrors.keys()]};
  };
  const turned = make();
  assert.deepEqual(turned.held(), ['from']);
  turned.one.selectSection('s2');
  turned.control.isConnected = false;
  turned.draw();
  assert.deepEqual(turned.held(), ['from'], 'its section is shut');
  turned.one.selectSection('s1');
  turned.draw();
  assert.deepEqual(turned.held(), [], 'drawn anew with the value it holds');
  const hidden = make();
  hidden.one.changeField({key: 'kind', value: ''}, 'x');
  hidden.control.isConnected = false;
  hidden.draw();
  assert.deepEqual(hidden.held(), [], 'hidden by its condition');
  const kept = make();
  kept.one.changeField({key: 'paid'}, '2026-01-01');
  kept.draw();
  assert.deepEqual(kept.held(), ['from'], 'still on screen');
});
