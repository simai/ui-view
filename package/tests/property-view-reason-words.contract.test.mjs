import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// An empty required reason is said in one sentence, «Укажите причину изменения»
// (owner decision C460), whoever draws the edit. A group sf-form draws said the
// form's own «Заполните поле «Причина изменения»» (Larena). By real presses:
// tests/browser/property-view-reason.browser.mjs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, 'src/smart/view-properties', path), 'utf8');
const source = read('index.js');
const KEY = '__sf_change_reason';
const WORDS = 'Say why the record is changed';
const head = '\n    formRefused(event) {\n';

// The form as sf-form 's set-errors works: a check of every field, which says
// «invalid» again, the host's words over its own.
function stand({required = true, reason = '', errors = []} = {}) {
  const at = source.indexOf(head);
  const Card = at < 0 ? class { formRefused() {} } : new Function('pageText', 'PROPERTY_VIEW_TEXT', 'REASON_KEY',
    `return class { ${source.slice(at + 1, source.indexOf('\n    }\n', at) + 6)} }`)((_pack, key) => (key === 'reasonRequiredText' ? WORDS : key), {}, KEY);
  const fields = ['title', KEY];
  const form = {
    host: {}, said: {}, checks: 0,
    submit() { this.check(); },
    check() {
      this.checks += 1;
      if (this.checks > 5) throw new Error('the check goes round and round');
      this.said = {};
      for (const key of fields) {
        const empty = key === KEY && required && !reason;
        const words = this.host[key] ?? (empty ? 'Fill in the field' : '');
        if (words) this.said[key] = words;
      }
      if (Object.keys(this.said).length) card.formRefused({detail: {fields: Object.keys(this.said)}});
    },
    setErrors({errors: given}) { this.host = {...given}; this.check(); },
  };
  const card = Object.assign(new Card(), {formEdit: {group: 'g'}, reasonRequired: required, errors: new Map(errors), _reasonValue: () => reason, _formOf: () => form});
  for (const [key, words] of errors) form.host[key] = words;
  return form;
}

test('an empty required reason in sf-form is said in the card\'s words', () => {
  const form = stand();
  form.submit();
  assert.deepEqual(form.said, {[KEY]: WORDS});
  assert.equal(form.checks, 2, 'the form is asked again once');
});

test('what the host said of another field stays', () => {
  const form = stand({errors: [['title', 'Taken']]});
  form.submit();
  assert.deepEqual(form.said, {title: 'Taken', [KEY]: WORDS});
});

test('a form wrong for another reason is left alone', () => {
  for (const more of [{reason: 'why'}, {required: false}]) {
    const form = stand({...more, errors: [['title', 'Taken']]});
    form.submit();
    assert.deepEqual(form.said, {title: 'Taken'});
    assert.equal(form.checks, 1);
  }
});

test('the template hears the form; the version is journalled', () => {
  assert.match(read('js/templates/default.js'), /@sf-form-invalid=\$\{\(event\) => context\.component\.formRefused\(event\)\}/u);
  const component = JSON.parse(read('component.json'));
  assert.equal(component['x-history'].find((one) => one.version === '1.45.3')?.kind, 'patch');
});
