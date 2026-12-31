import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';

// The amount of a money cell edited in its window (inline-edit): an amount with
// its currency was compared as «[object Object]» and never sent (sf-view-table
// 1.24.0 to 1.46.0). The field is the pinned renderers' own code over a stand-in
// for lit that keeps the handlers. By real presses:
// tests/browser/save-asks-fields.browser.mjs.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, 'src/smart', path), 'utf8');
const load = (path) => import(pathToFileURL(resolve(root, 'src/smart', path)).href);
const decimal = await load('field-renderers/decimal.js');
const table = read('view-table/index.js');
const renderers = read('field-renderers/index.js');
const take = (source, head, end) => {
  const at = source.indexOf(head);
  assert.ok(at >= 0, head);
  return source.slice(at, source.indexOf(end, at) + end.length);
};

const html = (strings, ...values) => ({strings, values});
const {renderMoneyEdit} = new Function('html', 'nothing', 'decimal', 'pageLocale', 'scalarValue', 'setText', 'pageWord', `
const {${Object.keys(decimal).join(', ')}} = decimal;
const DECIMAL_DRAFTS = new WeakMap(), SET_TEXT = {}, SET_NAME = '', EDIT_ALIGN_END = false, EDIT_ERROR = null, EDIT_SIZE = '1';
let EDIT_WIDTH = '';
const fieldName = (field) => field.key, fieldWidthClass = () => '', fieldCurrencies = (field) => field.currencies ?? ['RUB', 'USD', 'EUR'];
const hasBound = (bound) => bound !== null && bound !== undefined && bound !== '' && readDecimal(bound).ok;
${['draftOf', 'keepDraft', 'decimalShown', 'decimalError', 'writeDecimal', 'decimalInput', 'isolatedSign', 'fixedCurrency', 'renderMoneyEdit']
    .map((name) => take(renderers, `\nfunction ${name}(`, '\n}\n')).join('')}
return {renderMoneyEdit};`)(html, null, decimal, () => 'ru', (value) => value, (_host, key) => key, (_text, key) => key);

const cellText = /const cellText = [\s\S]*?;\n/u.exec(table)?.[0] ?? '';
function open(value, column = {}) {
  const sent = [];
  let drawn = null;
  const input = {value: '', toggleAttribute() {}, removeAttribute() {}, setAttribute() {}, querySelector: () => null, focus() {}};
  const box = {setAttribute() {}, querySelector: () => input, querySelectorAll: () => []};
  const Table = new Function('sameMoment', 'html', 'nothing', 'render', 'renderEditField', 'fieldRefusal', 'document', 'positioning', 'openLayer', 'requestAnimationFrame', `${cellText}return class {
${take(table, '    openCellPopover(row, column, cell, value, label) {', '\n    }\n')}
}`)(() => false, html, null, (what) => { drawn = what; }, renderMoneyEdit, () => null, {createElement: () => box, body: {append() {}}}, () => ({anchor: () => null}), () => {}, () => {});
  const one = Object.assign(new Table(), {text: String, getPropsContext: () => ({}), closeCellPopover() {}, setCellValue: (_row, _column, next) => sent.push(next)});
  one.openCellPopover({}, {key: 'sum', type: 'money', ...column}, {closest: () => null}, value, 'Сумма');
  // The value of an attribute or a listener in what is drawn now, by the tag it stands in.
  const part = (tag, name) => {
    const walk = (node) => {
      if (!node?.strings) return undefined;
      let inside = '';
      for (const [index, text] of node.strings.entries()) {
        inside = /<([\w-]+)[^<]*$/u.exec(text)?.[1] ?? inside;
        const item = node.values[index];
        if (inside === tag && text.trimEnd().endsWith(`${name}=`)) return item;
        const deep = walk(item);
        if (deep !== undefined) return deep;
      }
      return undefined;
    };
    return walk(drawn);
  };
  const say = (event) => { part('sf-input', `@${event}`)({target: input, currentTarget: input}); };
  return {sent, currency: () => part('sf-dropdown', 'value'), amount: () => part('sf-input', ' value') ?? part('sf-input', 'value'),
    type(text) { input.value = text; say('input'); say('change'); },
    choose: (code) => part('sf-dropdown', '@change')({detail: {value: code}}),
    apply: () => part('sf-button', '@click')()};
}
const RUB = {amount: '100.00', currency: 'RUB'};

test('an edited amount is sent, with its currency', () => {
  for (const column of [{}, {currency: 'RUB'}]) {
    const cell = open(RUB, column);
    cell.type('250,50');
    cell.apply();
    assert.deepEqual(cell.sent, [{amount: '250.5', currency: 'RUB'}], JSON.stringify(column));
  }
});

test('the amount and the currency are one value, whichever is changed first', () => {
  const alone = open(RUB);
  alone.choose('USD');
  alone.apply();
  assert.deepEqual(alone.sent, [{amount: '100.00', currency: 'USD'}]);
  const after = open(RUB);
  after.type('250');
  after.choose('USD');
  after.apply();
  assert.deepEqual(after.sent, [{amount: '250', currency: 'USD'}], 'not the amount the window opened with');
  const before = open(RUB);
  before.choose('USD');
  assert.equal(before.currency(), 'USD');
  before.type('250');
  before.apply();
  assert.deepEqual(before.sent, [{amount: '250', currency: 'USD'}], 'not the currency it opened with');
});

test('an empty cell whose currency is chosen in it: in either order', () => {
  for (const order of [['type', 'choose'], ['choose', 'type']]) {
    const cell = open(null);
    for (const step of order) cell[step](step === 'type' ? '5' : 'USD');
    cell.apply();
    assert.deepEqual(cell.sent, [{amount: '5', currency: 'USD'}], order.join());
  }
});

test('an empty cell filled and a filled one cleared are sent; nothing changed is not', () => {
  const filled = open(null, {currency: 'RUB'});
  filled.type('5');
  filled.apply();
  assert.deepEqual(filled.sent, [{amount: '5', currency: 'RUB'}]);
  const cleared = open(RUB);
  cleared.type('');
  cleared.apply();
  assert.deepEqual(cleared.sent, [null]);
  const same = open(RUB);
  same.apply();
  const back = open({currency: 'RUB', amount: 100}, {currency: 'RUB'});
  back.type('7');
  back.type('100');
  back.apply();
  assert.deepEqual([same.sent, back.sent], [[], []]);
});

test('the versions, journalled', () => {
  for (const [folder, version, from, kind] of [['view-table', '1.46.1', '1.46.0', 'patch'], ['view-flow', '1.5.0', '1.4.2', 'minor'], ['view-properties', '1.43.1', '1.43.0', 'patch']]) {
    const [component, manifest] = ['component.json', 'smart.manifest.json'].map((name) => JSON.parse(read(`${folder}/${name}`)));
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, kind);
    for (const list of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(list.some((one) => one.from === from && one.to === version), folder);
    }
  }
});
