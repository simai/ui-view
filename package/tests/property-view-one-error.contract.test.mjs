// A field's error is said once in sf-view-properties (C153 (3), C55, C182 (6);
// Larena, 2026-12: «Заполните поле» twice under a cleared required field). The
// look is held in a browser: tests/browser/property-view-one-error.browser.mjs.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {drawn, fromSource} from './fixtures/class-harness.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const CARD = 'src/smart/view-properties';

test('the controls that say an error are the ones the pinned sf-form knows', (t) => {
  // The tests run in the overlay over the pinned ui-source (scripts/overlay.mjs).
  const form = join(root, 'src/smart/form/index.js');
  if (!existsSync(form)) return t.skip('no Framework sources beside the set');
  const list = (text, name) => {
    const found = text.match(new RegExp(`${name} = [^\\[]*\\[([^\\]]*)\\]`, 'u'));
    assert.ok(found, `${name} is a written list`);
    return [...found[1].matchAll(/'([^']+)'/gu)].map(([, tag]) => tag).sort();
  };
  assert.deepEqual(list(read(`${CARD}/js/field-error.js`), 'SPEAKING_TAGS'), list(readFileSync(form, 'utf8'), 'SPEAKING_TAGS'));
});

test('every edited field draws its error through the one directive', () => {
  const template = read(`${CARD}/js/templates/default.js`);
  assert.equal(template.match(/\$\{fieldError\(/gu)?.length, 3, 'the card, a row, the window of one value');
  // The card's plain lines left: a row shown for reading, a save's own refusal in the
  // window, and a field that is read or arranged.
  for (const [line] of template.matchAll(/[^\n]*class="sf-property-view-field-error[^\n]*/gu)) {
    assert.ok(/error && !current|\$\{conflict\}|!editing && error/u.test(line), line.trim());
  }
});

// A phone half typed, another section and back (sf-view-properties 1.47.23): the control
// that said it is gone, the text and the held save stay. After sf-view-properties 1.42.21
// of simai/ui-pro.
const HALF = 'Not whole';
const own = {own: true};
const node = (tag, more = {}) => {
  const attributes = new Map(Object.entries(more));
  return {localName: tag, closest: () => null, querySelector: () => null, attributes,
    hasAttribute: (name) => attributes.has(name), getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, String(value)), removeAttribute: (name) => attributes.delete(name)};
};
const at = (controls, composite = false) => ({type: 2, parentNode: {querySelector: () => ({
  querySelectorAll: (selector) => controls.filter((one) => selector.split(', ').includes(one.localName)),
  querySelector: (selector) => (composite && selector.includes('.sf-view-items') ? {} : null)})}});
const says = (input) => [input.getAttribute('error-message'), input.hasAttribute('invalid')];
// lit's part numbers and base class: the unit runs without lit.
const FieldError = fromSource(`${CARD}/js/field-error.js`, 'FieldErrorDirective', {Directive: class {}, PartType: {CHILD: 2}, directive: (one) => one, OWN_ERROR_CONTROLS: []});

test('a field drawn anew with a mistake its control reported says it, and lets go the moment it is right', () => {
  const input = node('sf-input');
  const part = at([input]);
  const one = new FieldError(part);
  one.update(part, [HALF, own]);
  assert.deepEqual(says(input), [HALF, true]);
  assert.ok(!input.hasAttribute('data-sf-form-invalid'), 'the control may take it off itself');
  one.update(part, [HALF, own]);
  assert.deepEqual(says(input), [HALF, true], 'typed on and not whole yet');
  one.update(part, [null, {own: false}]);
  assert.deepEqual([...input.attributes.keys()], [], 'right');
  one.update(part, [HALF, own]);
  assert.deepEqual(says(input), [null, false], 'typed wrong again in this control: its own to say');
});

test('the control a mistake is made in says it alone, and one that says it already is left as it is', () => {
  const typed = node('sf-input');
  const one = new FieldError(at([typed]));
  one.update(at([typed]), [undefined, {own: false}]);
  one.update(at([typed]), [HALF, own]);
  assert.deepEqual([...typed.attributes.keys()], []);
  const amount = node('sf-input', {invalid: '', 'error-message': 'At most 100'});
  const other = new FieldError(at([amount]));
  other.update(at([amount]), ['At most 100', own]);
  other.update(at([amount]), [null, {own: false}]);
  assert.deepEqual(says(amount), ['At most 100', true], 'drawn and taken off by its own template');
  const rows = at([node('sf-input')], true);
  assert.equal(drawn(new FieldError(rows).update(rows, ['Cells are wrong', own])), '', 'the rows say it in their cells');
});

test('the card, its row, its window and a block hand over the mistake a control reported', () => {
  const told = (path, name, ...more) => {
    const calls = [];
    const draw = fromSource(path, name, {fieldError: (...given) => { calls.push(given); return ''; }, renderFieldValue: () => '', keyed: (_key, one) => one,
      conditionedField: (field) => field, fieldDisabled: () => false});
    const say = (reported, editing) => { draw({errors: new Map([['name', HALF]]), controlErrors: new Set(reported), mayEdit: true, editing, values: new Map(), changed: new Map(), quick: {key: 'name'}, component: {shownValue: () => null}}, {key: 'name'}, ...(more.length ? more : [editing])); return calls.at(-1); };
    return [say(['name'], true), say([], true)].map(([words, given]) => [words, given.own]);
  };
  const both = [[HALF, true], [HALF, false]];
  assert.deepEqual(told(`${CARD}/js/templates/default.js`, 'renderField'), both);
  assert.deepEqual(told(`${CARD}/js/templates/default.js`, 'renderEditRow'), both);
  assert.deepEqual(told(`${CARD}/js/templates/default.js`, 'renderQuickValue', 's', 'g'), both);
  assert.deepEqual(told('src/smart/view-flow/js/templates/default.js', 'renderField'), both);
});

test('a refusal no field can say stands beside Save', () => {
  const card = read(`${CARD}/index.js`);
  assert.equal(card.match(/this\._takeRefusal\(answer\);/gu)?.length, 2, 'a group save and a record save');
  // What it says: tests/property-view-save-answer.contract.test.mjs.
});

test('the version: sf-view-properties 1.40.2 (patch), journalled', () => {
  const component = json(`${CARD}/component.json`);
  const manifest = json(`${CARD}/smart.manifest.json`);
  assert.equal(component.version, '1.47.39');
  assert.equal(manifest.version, '1.47.39');
  const entry = component['x-history'].find((one) => one.version === '1.40.2');
  assert.equal(entry?.kind, 'patch');
  assert.match(entry.evidence, /2026-12-22-view-properties-one-error/u);
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.40.1' && one.to === '1.40.2'));
  }
});
