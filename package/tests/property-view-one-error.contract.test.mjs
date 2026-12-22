// A field's error is said once in sf-view-properties (C153 (3), C55, C182 (6);
// Larena, 2026-12: «Заполните поле» twice under a cleared required field). The
// look is held in a browser: tests/browser/property-view-one-error.browser.mjs.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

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

test('a refusal no field can say stands beside Save', () => {
  const card = read(`${CARD}/index.js`);
  assert.equal(card.match(/this\._takeRefusal\(answer\);/gu)?.length, 2, 'a group save and a record save');
  assert.match(card, /this\.conflict = rest\.join\(" "\) \|\| \(!this\.errors\.size && answer\.message\) \|\| null;/u);
});

test('the version: sf-view-properties 1.40.2 (patch), journalled', () => {
  const component = json(`${CARD}/component.json`);
  const manifest = json(`${CARD}/smart.manifest.json`);
  assert.equal(component.version, '1.40.2');
  assert.equal(manifest.version, '1.40.2');
  const entry = component['x-history'].find((one) => one.version === '1.40.2');
  assert.equal(entry?.kind, 'patch');
  assert.match(entry.evidence, /2026-12-22-view-properties-one-error/u);
  for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(list.some((one) => one.from === '1.40.1' && one.to === '1.40.2'));
  }
});
