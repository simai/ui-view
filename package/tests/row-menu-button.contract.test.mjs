import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import test from 'node:test';
import {DataView, connect, json, root, tick} from './fixtures/view-harness.mjs';

// The row's «≡» stands wherever the row offers at least one action of any kind,
// and not where it offers none (reported on sf-view 1.53.1: a list without
// settings whose rows had the host's own action alone, no view, edit or delete,
// drew no «≡»; the action opened by the right button and Shift+F10 only).
// By real presses: tests/browser/row-menu-button.browser.mjs.
const source = readFileSync(resolve(root, 'src/smart/view-table/index.js'), 'utf8');
const method = (head) => { const at = source.indexOf(`    ${head} {`); assert.ok(at >= 0, head); return source.slice(at, source.indexOf('\n    }\n', at) + 6); };
const parts = new Function(`return ({${['rowMenuHasUse(props = this.getPropsContext(), row = null)', 'rowOffersActions(row)',
  'settingsColumnHasUse(props = this.getPropsContext())', 'getSystemColumns()', 'get hasRowMenus()'].map(method).join(',\n')}})`)();

const TABLE_OWN = [{id: 'edit'}, {id: 'view'}, {id: 'delete'}];
async function drawn({actions, settings = null, rowActions = null, capabilities = ['row-actions']}) {
  const view = new DataView();
  const {table} = view.shadowRoot;
  table.ACTIONS_SETTINGS_ROW = TABLE_OWN.map((action) => ({...action, name: action.id}));
  if (settings !== null) table.setAttribute('settings', settings);
  if (rowActions !== null) table.setAttribute('row-actions', rowActions);
  connect(view);
  view.setHostPort({version: '1.18.0', capabilities, raise: async (_intent, payload) => ({answer: 'applied', sequence: payload.sequence, data: {
    records: actions.map((ids, index) => ({id: `r${index}`, actions: ids})), columns: [{key: 'title'}], total: actions.length,
    row_actions: [{id: 'publish', label: 'Publish'}, {id: 'to-ru', label: 'ru', group: 'langs', group_label: 'Languages'}],
    echo: {filters: {}, search: '', sort: [], page: 1, per_page: 25}}})});
  await tick(); await tick();
  // The table as it reads what the view gave it.
  const read = (name, fallback) => { const value = table.getAttribute(name); return value === null ? fallback : value !== 'false'; };
  const props = {actions: true, selectable: false, settings: read('settings', true), settingsMenu: read('settings-menu', true),
    rowActions: read('row-actions', true), rowReorder: table.getAttribute('row-reorder') === 'true'};
  const self = Object.create(parts, {});
  Object.assign(self, {ACTIONS_SETTINGS_ROW: table.ACTIONS_SETTINGS_ROW, state: {actionActive: true}, TABLE_SETTINGS_COLUMN: {key: 'settings'},
    getPropsContext: () => props, hasAttribute: (name) => table.hasAttribute(name)});
  return {column: self.getSystemColumns().length === 1, rows: actions.map((ids, index) => self.rowMenuHasUse(props, {id: `r${index}`, actions: ids})), right: self.hasRowMenus};
}

test('a list without settings: the host\'s own action alone has its «≡», as view, edit and delete have', async () => {
  for (const actions of [[['publish']], [['view']], [['view', 'publish']], [['to-ru']]]) {
    assert.deepEqual(await drawn({actions, settings: 'false'}), {column: true, rows: [true], right: true}, JSON.stringify(actions));
  }
});

test('no action at all: no column and no «≡», the right button opens nothing either', async () => {
  assert.deepEqual(await drawn({actions: [[], []], settings: 'false'}), {column: false, rows: [false, false], right: false});
});

test('row by row: a row that offers nothing has no «≡» beside one that does', async () => {
  for (const settings of [null, 'false']) {
    assert.deepEqual((await drawn({actions: [['publish'], [], ['to-ru'], ['view']], settings})).rows, [true, false, true, true]);
  }
});

test('what the host turned off stays off', async () => {
  assert.equal((await drawn({actions: [['publish']], settings: 'false', rowActions: 'false'})).column, false);
  assert.deepEqual((await drawn({actions: [['publish']], capabilities: []})).rows, [false], 'no capability row-actions');
});

test('the table asks it of the row it draws; the phone list, the resource list and the cards of their own', () => {
  assert.match(method('rowMarkupCell(row, column)'), /!this\.rowMenuHasUse\(undefined, row\)\) return \{kind: "empty"\}/u);
  const template = readFileSync(resolve(root, 'src/smart/view-table/js/templates/default.js'), 'utf8');
  assert.match(template, /if \(!component\.listRowActions\(row\)\.rest\.length && !component\.listRowActions\(row\)\.quick\.length\) return nothing;/u);
  assert.match(template, /if \(!quick\.length && !rest\.length\) return nothing;/u);
  // A card always offers «Открыть», so its «⋯» is always there.
  assert.match(readFileSync(resolve(root, 'src/smart/view-cards/index.js'), 'utf8'), /const entries = \[\{id: "open"/u);
});

test('the versions: sf-view 1.53.10, sf-view-table 1.45.9 (patch), journalled', () => {
  for (const [folder, version, from] of [['view', '1.53.10', '1.53.9'], ['view-table', '1.45.9', '1.45.8']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, 'patch');
    for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === version));
    }
  }
});
