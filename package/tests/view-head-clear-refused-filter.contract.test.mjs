import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {headImports} from './fixtures/head-imports.mjs';

// Larena, 2026-12-23: a saved filter the host refused (no right to its field)
// could not be left: «Очистить» was drawn only for conditions the list has a
// field for. By real presses:
// tests/browser/view-head-clear-refused-filter.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const source = read('src/smart/view/js/head.js').replace(/^import .*$/gmu, headImports);
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

const FIELDS = [{key: 'status', label: 'Status', propertyType: 'choice'}];
const PAY = {salary: {operator: 'gt', value: '100'}};
const NEW = {status: {operator: 'in', values: ['new']}};
const headOf = (query, fields = FIELDS) => {
  const head = new ListHead({query, savedViews: [], savedFilters: [], renders: () => true}, {text: (key) => key, raise() {}});
  head.description = {fields};
  head.render = () => {};
  return head;
};
const press = (head) => {
  let sent = null;
  head.view.changeQuery = (patch) => { sent = patch; };
  head._onClick({target: {closest: (selector) => (selector === '[data-clear]' ? {} : null)}});
  return sent;
};

test('«Очистить» is offered for an open saved filter and for a condition on an undescribed field', () => {
  assert.equal(headOf({filters: {}}).clearable, false);
  assert.equal(headOf({filters: NEW}).clearable, true);
  assert.equal(headOf({filters: {}, saved_filter: 'f-1'}).clearable, true);
  assert.equal(headOf({filters: PAY}).clearable, true);
  assert.equal(headOf({filters: {salary: {operator: 'gt', value: ''}}}).clearable, false, 'an empty condition is none');
  // Before the list has said its fields nothing reads as undescribed.
  assert.equal(headOf({filters: PAY}, []).clearable, false);
  assert.equal(headOf({filters: PAY, saved_filter: 'f-1'}, []).clearable, true);
});

test('the press leaves the filter and takes the undescribed conditions and fields', () => {
  assert.deepEqual(press(headOf({filters: {...PAY, ...NEW}, filters_chosen: ['salary', 'status'], saved_filter: 'f-1'})),
    {filters: {}, saved_filter: null, filters_chosen: ['status']});
  // With described fields only it is what it was: the chosen fields stay.
  assert.deepEqual(press(headOf({filters: NEW, filters_chosen: ['status']})), {filters: {}, saved_filter: null});
});

test('the version: sf-view 1.53.4 (patch), journalled', () => {
  const component = JSON.parse(read('src/smart/view/component.json'));
  const manifest = JSON.parse(read('src/smart/view/smart.manifest.json'));
  assert.equal(component.version, manifest.version);
  assert.equal(component['x-history'].find((one) => one.version === '1.53.4')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.53.3' && one.to === '1.53.4'));
  }
});
