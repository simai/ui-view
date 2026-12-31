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

// Larena, 2026-12-31: a whole group shown above the one being typed in (a rare one, or one whose
// fields wait for a value) took its place, and what was typed there was lost without a word.
// Read through the whole card: a field, a group and a section, the cells of a list of rows too.
test('a field, a group or a section that comes above leaves every control below it', () => {
  const template = 'src/smart/view-properties/js/templates/default.js';
  const renderSetField = fromSource('src/smart/view-properties/js/set-fields.js', 'renderSetField',
    {keyed, ...decimals, ...money, ...requisites, ...rows, pageLocale: () => 'en', pageText: (_table, key) => key, renderViewField: () => null, renderEditField: (field) => ({control: field.key})});
  const node = {entriesKey: {}, requestComponentUpdate() {}};
  const renderBody = fromSource(template, 'renderBody', {keyed, nothing, renderEntryName: () => '', fieldError: () => '',
    renderFieldValue: (_context, field) => (field.propertyType === 'items' ? renderSetField(field, field.value, true, {setFieldValue() {}, setFieldError() {}}, {node, size: '1'}) : {control: field.key})});
  const field = (key) => (key === 'plan' ? {key, propertyType: 'items', columns: [{key: 'day', type: 'date'}], value: [{day: '2026-01-01'}, {day: '2026-01-02'}]} : {key});
  const sections = [{key: 'top', groups: [{key: 'one', fields: [{key: 'first'}]}]},
    {key: 's', groups: [{key: 'rare', fields: [{key: 'extra'}]}, {key: 'g', fields: ['reason', 'kind', 'plan', 'late', 'from'].map(field)}]}];
  for (const way of [{openAll: true, mode: 'edit'}, {openAll: true, mode: 'create'}, {openAll: false, mode: 'auto', editing: {section: 's', group: 'g'}}]) {
    for (const [wide, sectionsFeed] of [[true, false], [false, false], [true, true]]) {
      const entriesKey = {};
      const draw = (...hidden) => Object.fromEntries(controls(renderBody({panel: true, component: {entriesKey}, entriesKey, ...way, wide, sectionsFeed, sections, selectedSection: 's', mayEdit: true, configuring: false,
        visible: (list) => (list ?? []).filter((one) => !hidden.includes(one.key)), errors: new Map(), errorList: [], goneWords: new Map(), entryError: () => null, hasHostSlot: () => false, fieldChoices: () => [],
        layerDenied: () => '', word: (key) => key, groupAt: () => 0, groupCount: 1, canChangeVisibility: () => true}, false, false)));
      const words = JSON.stringify({...way, wide, sectionsFeed});
      const all = ['top', 'rare', 'reason', 'late'];
      const before = draw(...all);
      assert.ok(before.from && before['plan[1].day'], `${words}: drawn`);
      const same = (now, what) => { for (const key of Object.keys(before)) assert.equal(now[key], before[key], `${words}: ${what}, ${key}`); };
      same(draw('top', 'rare', 'late'), 'a field comes first');
      same(draw('top', 'rare', 'reason'), 'a field comes right above a date');
      const more = draw('top', 'reason', 'late');
      assert.ok(more.extra || !way.openAll, `${words}: the group is there`);
      same(more, 'a group comes above');
      same(draw('rare', 'reason', 'late'), 'a section comes above');
    }
  }
});

test('a row taken out or moved leaves no control to the next one; a row added touches none', () => {
  const renderSetField = fromSource('src/smart/view-properties/js/set-fields.js', 'renderSetField',
    {keyed, ...decimals, ...money, ...requisites, ...rows, pageLocale: () => 'en', pageText: (_table, key) => key, renderViewField: () => null, renderEditField: (field) => ({control: field.key})});
  const node = {entriesKey: {}, requestComponentUpdate() {}};
  const field = {key: 'plan', propertyType: 'items', columns: [{key: 'day', type: 'date'}], value: [{day: '2026-01-01'}, {day: '2026-01-02'}, {day: '2026-01-03'}]};
  const draw = () => renderSetField(field, field.value, true, {setFieldValue: (_field, value) => { field.value = value; }, setFieldError() {}}, {node, size: '1'});
  const all = () => { const found = Object.fromEntries(controls(draw())); return [0, 1, 2, 3].map((row) => found[`plan[${row}].day`]); };
  const under = () => all()[1];
  const same = (now, then) => now.map((one, at) => one !== undefined && one === then[at]);
  const press = (at) => handlers(draw(), 'click', '')[at]();
  assert.equal(handlers(draw(), 'click', '').length, 10, 'three for a row, and the row added');
  const first = under();
  press(9);
  assert.equal(field.value.length, 4);
  assert.equal(under(), first, 'a row added');
  const added = all();
  press(5);
  const removed = all();
  assert.deepEqual(same(removed, added), [true, false, false, false], 'the second row taken out: the first keeps its controls');
  press(1);
  const moved = all();
  assert.deepEqual(same(moved, removed), [false, false, true, false], 'the first two changed places: the third keeps its own');
  assert.equal(new Set(moved.slice(0, 3)).size, 3);
});

// sf-view-properties 1.47.19: a refused text goes with the control it was typed in.
test('the mistake of a half-typed date goes with its control, and holds the save while its section is shut', () => {
  const page = {activeElement: null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}};
  const Card = cardClass({SaveKeys, FieldAsking, document: page, CSS: {escape: String}, versionAtLeast: () => true, fieldRefusal: () => null,
    fieldConditions: (field, values) => ({visible: field.key !== 'from' || !values.get('kind'), enabled: true})});
  const make = () => {
    const one = new Card();
    let drawnThen = null;
    Object.assign(one, {sections: [{key: 's1', groups: [{key: 'a', fields: [{key: 'kind', value: ''}, {key: 'from', value: '2026-10-14', when: {}}]}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'paid'}]}]}],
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

// sf-view-properties 1.47.20: the mistake of a cell belongs to its row.
// Said where a cell is drawn anew with it (js/field-error.js, property-view-one-error).
const ITEMS = {key: 'plan', propertyType: 'items', columns: [{key: 'share', type: 'percent'}, {key: 'phone', type: 'string'}]};
function positions(value) {
  const cells = {};
  const renderSetField = fromSource('src/smart/view-properties/js/set-fields.js', 'renderSetField',
    {keyed, nothing, ...decimals, ...money, ...requisites, ...rows, pageLocale: () => 'en', pageText: (_table, key) => key, renderViewField: () => null,
      fieldError: (error, {own = false} = {}) => ({control: `said ${error ?? ''}`, own}), renderEditField: (field, _value, host) => { cells[field.key] = host; return {control: field.key}; }});
  const node = {entriesKey: {}, requestComponentUpdate() {}};
  const one = {field: {...ITEMS, value}, error: null, cells};
  one.draw = () => renderSetField(one.field, one.field.value, true, {setFieldValue: (_field, next) => { one.field.value = next; }, setFieldError: (_field, error) => { one.error = error; }}, {node, size: '1'});
  one.press = (row, at) => handlers(one.draw(), 'click', '')[row * 3 + at]();
  one.add = () => handlers(one.draw(), 'click', '').at(-1)();
  let places = new Map();
  one.said = () => {
    const before = places;
    places = new Map(controls(one.draw()).filter(([name]) => name.startsWith('said')).map(([name, under]) => [under, name === 'said ' ? false : before.has(under) ? before.get(under) : name]));
    return [...places.values()].filter(Boolean);
  };
  one.leave = () => { places = new Map(); };
  one.type = (row, text) => { const [input, left] = [handlers(one.draw(), 'input', ''), handlers(one.draw(), 'focusout', '')]; input[row]({target: {value: text}}); left[row](); };
  one.invalid = () => {
    const found = [];
    const walk = (each) => { if (Array.isArray(each)) each.forEach(walk); else each?.strings?.forEach((text, at) => { if (/\?invalid="?$/u.test(text)) found.push(each.values[at]); walk(each.values[at]); }); };
    walk(one.draw());
    return found;
  };
  return one;
}

test('a wrong cell holds the save when another row is added, moved or taken out; it goes with its own row', () => {
  const one = positions([{share: '1'}, {share: '2'}, {share: '3'}]);
  one.type(1, '200');
  assert.ok(one.error);
  assert.deepEqual(one.invalid(), [false, true, false]);
  one.add();
  assert.ok(one.error, 'a row added');
  assert.deepEqual(one.invalid(), [false, true, false, false]);
  one.press(0, 1);
  assert.ok(one.error, 'moved up by the row above it');
  assert.deepEqual([one.field.value[0].share, one.invalid()], ['200', [true, false, false, false]]);
  one.press(2, 2);
  assert.ok(one.error, 'another row taken out');
  one.press(0, 2);
  assert.equal(one.error, null, 'its own row taken out');
  assert.ok(!one.invalid().includes(true));
});

test('a mistake its control does not say after the row moved is said beside it, until it is put right', () => {
  const one = positions([{phone: '+7'}, {phone: 'b'}]);
  one.said();
  one.cells['plan[0].phone'].setFieldError(null, 'not whole');
  assert.deepEqual(one.said(), [], 'the control says it');
  one.press(0, 1);
  assert.deepEqual([one.field.value[1].phone, one.said()], ['+7', ['said not whole']]);
  one.cells['plan[1].phone'].setFieldError(null, 'not whole');
  assert.deepEqual(one.said(), ['said not whole']);
  one.cells['plan[1].phone'].setFieldError(null, null);
  assert.deepEqual([one.error, one.said()], [null, []]);
});

// sf-view-properties 1.47.23
test('a cell and a part of a compound field drawn anew say their mistake, another section and back', () => {
  for (const [value, more, path] of [[[{phone: '+7'}, {phone: 'b'}], {}, 'plan[0].phone'],
    [{share: '1', phone: '+7'}, {propertyType: 'complex', parts: ITEMS.columns.map((one) => ({...one, propertyType: one.type}))}, 'plan.phone']]) {
    const one = positions(value);
    Object.assign(one.field, more);
    one.said();
    one.cells[path].setFieldError(null, 'not whole');
    assert.deepEqual(one.said(), [], `${path}: the control says it`);
    one.leave();
    assert.deepEqual(one.said(), ['said not whole'], path);
    one.cells[path].setFieldError(null, null);
    assert.deepEqual([one.error, one.said()], [null, []]);
  }
});

// sf-view-properties 1.47.24
test('a phone half typed holds no save while its condition hides it, and holds it shown again', async () => {
  const Card = cardClass({SaveKeys, FieldAsking, document: {activeElement: null, querySelectorAll: () => [], addEventListener() {}}, CSS: {escape: String}, versionAtLeast: () => true, fieldRefusal: () => null,
    fieldConditions: (field, values) => ({visible: field.key !== 'phone' || !values.get('kind'), enabled: true})});
  const one = new Card();
  one.contains = () => true;
  one.whenRendered = () => {};
  one.setAttribute('mode', 'edit');
  one.setAttribute('sections-as', 'tabs');
  const kind = {key: 'kind', label: 'Kind', value: ''};
  Object.assign(one, {sections: [{key: 's', groups: [{key: 'g', fields: [kind, {key: 'phone', label: 'Phone', value: '', when: {}}]}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'paid', label: 'Paid', value: ''}]}]}], selectedSection: 's', record: {record_id: 'r1', revision: '1', actions: ['record.edit']}});
  const sent = [];
  one.hostPort = {version: '1.24.0', capabilities: [], raise: (intent, payload) => { sent.push([intent, payload.values]); return new Promise(() => {}); }};
  one.changeField({key: 'phone', value: ''}, '+7 9');
  one.reportFieldError({key: 'phone'}, 'not whole');
  assert.equal((await one.saveAll())?.answer, 'refused');
  assert.deepEqual(one.errorList.map(({key}) => key), ['phone']);
  one.changeField(kind, 'x');
  assert.deepEqual(one.errorList, [], 'nothing is wrong on screen');
  one.changeField(kind, '');
  assert.equal((await one.saveAll())?.answer, 'refused', 'shown again');
  assert.deepEqual([one.changed.get('phone'), sent], ['+7 9', []]);
  // What the field is drawn with: its own mistake, said by a control drawn anew (property-view-one-error).
  assert.deepEqual([one.errorList, one.controlErrors.has('phone')], [[{key: 'phone', label: 'Phone', message: 'not whole'}], true]);
  assert.equal(one.conflict, null, 'said at the field, not beside Save');
  one.selectedSection = 's2';
  assert.equal((await one.saveAll())?.answer, 'refused', 'only in another section');
  assert.deepEqual([one.conflict, sent], ['Phone: not whole', []], 'and named');
  one.selectedSection = 's';
  one.changeField(kind, 'x');
  one.saveAll();
  await new Promise((next) => { setTimeout(next, 0); });
  assert.deepEqual(sent, [['record.save', {kind: 'x'}]]);
});

// sf-view-properties 1.47.25: a date half typed is in its control alone, so the card asks
// its fields before any way out takes the control off the page.
function halfTyped(layout, choice = 'single') {
  const Card = cardClass({SaveKeys, FieldAsking, document: {activeElement: null, querySelectorAll: () => [], addEventListener() {}}, CSS: {escape: String}, versionAtLeast: () => true, fieldConditions: () => ({visible: true, enabled: true})});
  const one = new Card();
  let after = [];
  one.contains = () => true;
  one.whenRendered = (done) => { after.push(done); };
  one.setAttribute('mode', 'edit');
  one.wide = true;
  Object.defineProperties(one, {sectionsLayout: {get: () => layout}, sectionsViewChoice: {get: () => choice}, historyOffered: {value: true}});
  one.loadHistory = () => {};
  one.toggleAttribute = (name, on) => (on ? one.setAttribute(name, '') : one.removeAttribute(name));
  one.setAttribute('show-rare', '');
  const kind = {key: 'kind', label: 'Kind', value: ''};
  Object.assign(one, {sections: [{key: 's1', groups: [{key: 'a', fields: [kind, {key: 'from', label: 'From', value: '2026-10-14', rare: true}]}]}, {key: 's2', groups: [{key: 'b', fields: [{key: 'paid', label: 'Paid', value: ''}]}]}],
    selectedSection: 's1', phoneSection: layout === 'level' ? 's1' : null, record: {record_id: 'r1', revision: '1', actions: ['record.edit']}});
  const sent = [];
  one.hostPort = {version: '1.24.0', capabilities: [], raise: (intent, payload) => { sent.push([intent, payload.values]); return new Promise(() => {}); }};
  const control = (text) => ({localName: 'sf-input-date', isConnected: true, willValidate: true, validity: {valid: !text}, validationMessage: text, sfFormValue: () => '', addEventListener() {}, querySelectorAll: () => []});
  let now = control('no such date');
  const shown = () => !one.historyOpen && one.showRare && (choice === 'feed' || (layout === 'level' ? one.phoneSection : one.selectedSection) === 's1');
  one._fieldRoot = (key) => (key === 'from' && shown() ? now : null);
  // The page as it stands after a turn: a control taken off is gone with its text.
  const draw = () => { if (!shown()) { now.isConnected = false; now = control(''); } const all = after; after = []; all.forEach((done) => done()); };
  one.changeField(kind, 'x');
  return {one, sent, draw, choose: (next) => { choice = next; }, save: async () => { const said = one.saveAll(); await new Promise((next) => { setTimeout(next, 0); }); return sent.length ? 'sent' : (await said)?.answer; }};
}

test('back to the list of sections with a date half typed: the save is held and names the field', async () => {
  const {one, sent, draw, save} = halfTyped('level');
  one.closePhoneSection();
  draw();
  assert.deepEqual([await save(), sent, one.unsavedFields], ['refused', [], 2]);
  assert.equal(one.conflict, 'From: no such date');
  one.openPhoneSection('s1');
  draw();
  assert.deepEqual([[...one.inputErrors], await save()], [[], 'sent'], 'drawn anew with the day it holds');
});

test('the history over the fields: the same', async () => {
  const history = halfTyped('tabs');
  history.one.openHistory();
  history.draw();
  assert.deepEqual([await history.save(), history.one.conflict], ['refused', 'From: no such date']);
  history.one.closeHistory();
  history.draw();
  assert.deepEqual([...history.one.inputErrors], []);
});

for (const [name, way] of [['the feed left for one section', (one) => one.setSectionsView('single')], ['another width', (one) => one._widthChanged(false)]]) {
  test(`${name}, with a date half typed in the other: the same`, async () => {
    const feed = halfTyped('tabs', 'feed');
    feed.one.selectedSection = 's2';
    way(feed.one);
    feed.choose('single');
    feed.draw();
    assert.deepEqual([await feed.save(), feed.one.conflict], ['refused', 'From: no such date']);
  });
}

test('a rare field hidden again with a date half typed: the save is held and names it, and goes with the field shown', async () => {
  const {one, draw, save} = halfTyped('tabs');
  one.toggleShowRare();
  draw();
  assert.equal(one.showRare, false);
  assert.deepEqual([await save(), one.conflict], ['refused', 'From: no such date']);
  one.toggleShowRare();
  draw();
  assert.deepEqual([[...one.inputErrors], await save()], [[], 'sent']);
});

test('one half-typed date goes with its row: another wrong one goes on holding the save', () => {
  const seen = [];
  const held = new Map([['plan', {isConnected: false}]]);
  const Card = cardClass({SaveKeys, FieldAsking, document: {activeElement: null, addEventListener() {}}});
  const of = (reported) => {
    const one = new Card();
    const field = {key: 'plan'};
    Object.assign(one, {whenRendered: (done) => done(), _editedFields: () => [field], _fieldRoot: () => ({}), fieldAt: () => ({field}), controlErrors: new Set(reported)});
    one.askedErrors.held = new Map(held);
    one.inputErrors.set('plan', 'wrong');
    one.askedErrors.ask = (each) => seen.push(each.key);
    one._forgetGoneEntries();
    return one;
  };
  of([]);
  assert.deepEqual(seen, ['plan'], 'the field is asked again');
  const one = of(['plan']);
  assert.deepEqual([one.inputErrors.get('plan'), one.askedErrors.has('plan')], ['wrong', false], 'what a cell reported stands');
});
