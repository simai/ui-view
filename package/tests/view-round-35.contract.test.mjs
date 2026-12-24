// View round 35 (Larena's list step: 20 admin lists moving to sf-admin-shell
// + sf-header-page + sf-view head="list" no-heading).
// 1. The page's own actions (table.setToolbarActions) show in the list head's
//    «⋯»: the host's first, a divider, then the list's three; a choice is the
//    table's own cancelable request; a link row pressed with a modifier is the
//    browser's; the head follows actions given after it was drawn.
// 2. sf-view-settings-open {id: "record-fields"} is raised always and first,
//    cancelable; refused, the card does not enter its arranging mode.
// 3. The tree under the list head: probed in a browser; the probe found the
//    move window's top level undrawn (fixed here).
// 4. «Создать»: the button creates the first create item and the arrow lists
//    the rest (owner decision C119, register VL-05), in the list head and,
//    since sf-view-table 1.44.0, in the table's own toolbar and in the
//    table's empty state (acceptance return R1: one rule, _createFirst).
// The behaviour is held in a browser by
// tests/browser/view-head-host-actions.browser.mjs; the tree under the list
// head (item 3) by tests/browser/view-tree-list-head.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-08-view-r35-list-head-host.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const view = read('src/smart/view/index.js');
const head = read('src/smart/view/js/head.js');
const table = read('src/smart/view-table/index.js');
const template = read('src/smart/view-table/js/templates/default.js');

const AsyncFunction = (async () => {}).constructor;
const HOST_ACTION = new Function(`return ${head.split('const HOST_ACTION = ')[1].split(';')[0]}`)();
// A member of a class as written, by its first line: its body, to run on a stand-in.
const body = (text, signature) => {
  const from = text.indexOf(`    ${signature} {\n`);
  assert.ok(from >= 0, `${signature} is in the source`);
  const start = from + `    ${signature} {\n`.length;
  return text.slice(start, text.indexOf('\n    }\n', start));
};
const getter = (name) => new Function('HOST_ACTION', body(head, `get ${name}()`));
const hostActions = getter('hostActions');
const listEntries = getter('listEntries');
const OWN = [{id: 'record-fields', text: 'Поля', icon: 'list_alt'}, {id: 'rights', text: 'Права', icon: 'lock'}, {id: 'export', text: 'Экспорт', icon: 'download'}];
const entriesOf = (actions, own = OWN) => {
  const self = {table: actions === null ? null : {toolbarActions: actions}, listMenu: own};
  Object.defineProperty(self, 'hostActions', {get() { return hostActions.call(self, HOST_ACTION); }});
  return listEntries.call(self, HOST_ACTION);
};

test('1a: the host\'s actions first, a divider, then the list\'s three', () => {
  const entries = entriesOf([{id: 'import', label: 'Загрузить', icon: 'upload'}, {id: 'removed', label: 'Удалённые', href: '/removed'}]);
  assert.deepEqual(entries, [
    {id: 'host:import', text: 'Загрузить', icon: 'upload'},
    {id: 'host:removed', text: 'Удалённые', href: '/removed'},
    {type: 'separator'},
    ...OWN,
  ]);
  // Without host actions the menu is the list's own, entry for entry.
  assert.deepEqual(entriesOf([]), OWN);
  assert.deepEqual(entriesOf(null), OWN, 'no table (a board with no page table)');
  // Host actions alone: no divider. Neither: nothing, so no «⋯».
  assert.deepEqual(entriesOf([{id: 'import', label: 'Загрузить'}], []), [{id: 'host:import', text: 'Загрузить'}]);
  assert.deepEqual(entriesOf([], []), []);
  // A host action named as one of the three stays the host's.
  const clash = entriesOf([{id: 'export', label: 'Выгрузка хоста'}]);
  assert.deepEqual(clash.map((one) => one.id ?? one.type), ['host:export', 'separator', 'record-fields', 'rights', 'export']);
  // A table that is not upgraded yet, or throws, gives none.
  const throwing = {get table() { return {get toolbarActions() { throw new Error('not yet'); }}; }};
  assert.deepEqual(hostActions.call(throwing, HOST_ACTION), []);
});

test('1b: «⋯» is drawn by what it would show, and the head follows the table', () => {
  assert.match(head, /set\(listMenu, "hidden", this\.listEntries\.length \? null : ""\);/u);
  // The template still writes the button hidden, as before: the default head is what it was.
  assert.match(head, /<sf-button-icon class="sf-view-head-more" data-list-menu size="\$\{size\}" appearance="outline" scheme="on-surface" icon="more_horiz" aria-haspopup="menu" hidden><\/sf-button-icon>/u);
  // _watchTable gives the table the head's render, once, and a stale head does nothing.
  const watch = new Function(body(head, '_watchTable()'));
  let renders = 0;
  const one = {table: {}, root: {}, render() { renders += 1; }};
  watch.call(one);
  const hook = one.table._listHeadChanged;
  assert.equal(typeof hook, 'function');
  watch.call(one);
  assert.equal(one.table._listHeadChanged, hook, 'given once');
  hook();
  assert.equal(renders, 1);
  one.root = null;
  hook();
  assert.equal(renders, 1, 'a detached head is not drawn');
  one.root = {};
  const moved = one.table;
  one.table = {};
  moved._listHeadChanged();
  assert.equal(renders, 1, 'a table the head no longer reads does not draw it');
  // The table says when its actions or create items change.
  for (const [signature, next] of [['setToolbarActions(items = [])', 'getToolbarActions('], ['setCreateItems(items = [])', 'requestCreateIntent(']]) {
    const method = new Function('items', table.split(`    ${signature} {`)[1].split(`\n    ${next}`)[0].trim().replace(/\}\s*$/u, ''));
    let told = 0;
    const owner = {state: {}, set(patch) { Object.assign(this.state, patch); return this; }, isSameSiteHref: () => true, _listHeadChanged() { told += 1; }};
    assert.equal(method.call(owner, []), owner, 'still answers what set() answers');
    assert.equal(told, 1, signature);
    delete owner._listHeadChanged;
    assert.equal(method.call(owner, []), owner, 'a table outside a list head tells no one');
  }
});

// _listMenu on a stand-in: the menu answers `choice` after the presses given.
async function choose({choice, press = null, entries = [{id: 'host:import'}]}) {
  const run = new AsyncFunction('anchor', 'HOST_ACTION', body(head, 'async _listMenu(anchor)'));
  const listeners = new Set();
  const before = globalThis.document;
  globalThis.document = {addEventListener: (name, fn, capture) => { assert.deepEqual([name, capture], ['click', true]); listeners.add(fn); },
    removeEventListener: (name, fn) => listeners.delete(fn)};
  const calls = [];
  const self = {
    listEntries: entries,
    hostActions: [{id: 'import'}, {id: 'removed'}, {id: 'export'}],
    text: (key) => key,
    table: {requestToolbarAction(id) { calls.push(['toolbar', id]); return this; }},
    view: {openRecordSettings() { calls.push(['record-settings']); }, sfEmit(verb, detail) { calls.push([verb, detail]); }},
    async _menu(anchor, label, given) {
      assert.equal(given, entries);
      assert.equal(listeners.size, 1, 'the press is watched while the menu is open');
      if (press) for (const listen of listeners) listen(press);
      return choice;
    },
  };
  try {
    await run.call(self, {}, HOST_ACTION);
  } finally {
    globalThis.document = before;
  }
  assert.equal(listeners.size, 0, 'the watch ends with the menu');
  return calls;
}
const linkPress = (keys = {}) => {
  const event = {button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, prevented: 0, ...keys,
    composedPath: () => [{localName: 'span'}, {localName: 'a', hasAttribute: (name) => name === 'href'}, {localName: 'div'}, {localName: 'sf-menu-context'}],
    preventDefault() { event.prevented += 1; }};
  return event;
};

test('1c: a choice is the table\'s own request; a link row with a modifier is the browser\'s', async () => {
  assert.deepEqual(await choose({choice: 'host:import'}), [['toolbar', 'import']]);
  // A plain press on a link row is held back, then asked of the table.
  const plain = linkPress();
  assert.deepEqual(await choose({choice: 'host:removed', press: plain}), [['toolbar', 'removed']]);
  assert.equal(plain.prevented, 1);
  // Ctrl, Cmd, Shift, Alt or another button: not held back, nothing asked.
  for (const keys of [{ctrlKey: true}, {metaKey: true}, {shiftKey: true}, {altKey: true}, {button: 1}]) {
    const press = linkPress(keys);
    assert.deepEqual(await choose({choice: 'host:removed', press}), [], JSON.stringify(keys));
    assert.equal(press.prevented, 0);
  }
  // A press that is not on a link of the menu is not the head's business.
  const elsewhere = {button: 0, composedPath: () => [{localName: 'a', hasAttribute: () => true}, {localName: 'main'}], preventDefault() { throw new Error('not the menu'); }};
  assert.deepEqual(await choose({choice: 'host:import', press: elsewhere}), [['toolbar', 'import']]);
  // The list's own three are what they were; a host «export» does not reach them.
  assert.deepEqual(await choose({choice: 'record-fields'}), [['record-settings']]);
  assert.deepEqual(await choose({choice: 'rights'}), [['settings-open', {id: 'rights'}]]);
  assert.deepEqual(await choose({choice: 'export'}), [['settings-open', {id: 'export'}]]);
  assert.deepEqual(await choose({choice: 'host:export'}), [['toolbar', 'export']]);
  assert.deepEqual(await choose({choice: null}), []);
  assert.deepEqual(await choose({choice: 'host:gone'}), [], 'an action the host took away while the menu stood open');
  // The request is the table's cancelable event, and an href is followed unless refused.
  assert.match(table, /const allowed = this\.emitTableEvent\('toolbar-action', Object\.freeze\(\{action: action\.id, href: action\.href \?\? null\}\), \{cancelable: true\}\);\n\s+if \(allowed && action\.href && this\.isSameSiteHref\(action\.href\)\) \{\n\s+window\.location\.assign\(action\.href\);/u);
});

test('2: settings-open {id: record-fields} always and first, cancelable', async () => {
  const run = new AsyncFunction(body(view, 'async openRecordSettings()'));
  const stand = ({refuse = false, card = null} = {}) => {
    const said = [];
    return {said, layoutKind: 'table', cappedRecords: [{id: 'r1'}], _cardOpen: null,
      get recordCard() { said.push('card read'); return card; },
      sfEmit(verb, detail, options) { said.push([verb, detail, options]); return !refuse; },
      _openRecord(id) { said.push(['open', id]); }};
  };
  // Refused: nothing after the event, the card is not even read.
  const refused = stand({refuse: true, card: {}});
  assert.equal(await run.call(refused), null);
  assert.deepEqual(refused.said, [['settings-open', {id: 'record-fields'}, {cancelable: true}]]);
  // Not refused, no card: one event (it was sent here, uncancelable, before), nothing opened.
  const bare = stand();
  assert.equal(await run.call(bare), null);
  assert.deepEqual(bare.said, [['settings-open', {id: 'record-fields'}, {cancelable: true}], 'card read']);
  // Not refused, a card with the record ready: the event first, then the arranging mode.
  const card = {configuring: false, record: {}, getAttribute: (name) => ({'record-id': 'r1', 'data-state': 'ready'})[name] ?? null,
    startConfiguringView() { ready.said.push('configure'); return true; }};
  const ready = stand({card});
  ready._cardOpen = 'r1';
  assert.equal(await run.call(ready), true);
  assert.deepEqual(ready.said, [['settings-open', {id: 'record-fields'}, {cancelable: true}], 'card read', 'configure']);
  assert.equal(view.split('this.sfEmit("settings-open"').length - 1, 1, 'raised in one place, once');
  // Declared: the id the code sends, and that the event can be refused.
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.deepEqual(component.events['settings-open'].carries.id.values, ['record-fields', 'rights', 'export', 'record-field-add']);
  assert.equal(component.events['settings-open'].cancelable, true);
  const declared = JSON.stringify(manifest.outputs ?? manifest.events ?? manifest);
  assert.match(declared, /"sf-view-settings-open"/u);
  assert.match(JSON.stringify(manifest), /"record-fields","rights","export","record-field-add"/u, 'the generated manifest names record-fields');
});

test('3: a tree\'s move window draws the top level (found by the tree probe)', () => {
  // The top level was the value "", which sf-input-choice does not draw: it
  // was the default and invisible. A place is its number in the list.
  assert.match(view, /parentChoice\.items = options\.map\(\(option, index\) => \(\{\n\s+value: String\(index\),/u);
  assert.match(view, /parentChoice\.value = "0";/u);
  assert.match(view, /const option = options\[Number\(chosenValue\(parentChoice, "0"\)\)\] \?\? options\[0\];/u);
  assert.doesNotMatch(view, /option\.id === null \? "" : String\(option\.id\)/u);
  // A branch open inside another is asked for again as its level arrives after a re-read.
  assert.match(view, /for \(const record of data\.records\) \{\n\s+const id = String\(record\?\.id\);\n\s+if \(this\.tree\.expanded\.has\(id\) && record\?\.has_children === true && !hasLevel\(this\.tree, id\)\) this\.expandNode\(id\);/u);
  // Right to left the arrows are mirrored.
  assert.match(table, /const forward = globalThis\.getComputedStyle\?\.\(this\)\?\.direction === "rtl" \? "ArrowLeft" : "ArrowRight";\n\s+if \(\(event\.key === forward\) !== open\) \{/u);
  // The answer is still the place's id, null for the top level.
  assert.match(view, /chosen = \{parent: option\.id, index: place === "first" \? 0 : null\};/u);
});

test('4: «Создать» creates the first item, the arrow lists the rest', () => {
  // The list head (as since 1.15.0).
  assert.match(head, /this\._create\(this\.createItems\[0\]\?\.id \?\? null\);/u);
  assert.match(head, /set\(create, "menu", menu\.length > 1 \? JSON\.stringify\(menu\.slice\(1\)\) : null\);/u);
  // The table's own toolbar, aligned in 1.44.0.
  assert.match(template, /segment=\$\{state\.createItems\?\.length > 1 \? 'start' : nothing\}\s+@click=\$\{\(\) => context\.component\._createFirst\(\)\}/u);
  assert.match(template, /\$\{state\.createItems\?\.length > 1 \? html`\s*<sf-button-icon/u);
  assert.doesNotMatch(template, /requestCreateIntent\(/u, 'no button of the template decides the item itself');
  // The compact list's «+»: the only item, or the menu of them all.
  assert.match(template, /state\.createItems\?\.length > 1\s+\? context\.component\.openContextMenu\(e, \{type: 'bottom', menu: 'create-all'\}\)\s+: context\.component\._createFirst\(\)/u);
  // One rule for every one-press «Создать» of the table, the empty state's
  // too (acceptance return R1: it sent item null whatever the host gave).
  const createFirst = new Function(body(table, '_createFirst()'));
  for (const [items, wanted] of [[[], null], [[{id: 'order'}], 'order'], [[{id: 'order'}, {id: 'section'}], 'order']]) {
    const sent = [];
    createFirst.call({state: {createItems: items}, requestCreateIntent(id) { sent.push(id); }});
    assert.deepEqual(sent, [wanted], `${items.length} create items`);
  }
  assert.match(table, /else if \(id === "create"\) \{ event\.stopPropagation\(\); this\._createFirst\(\); \}/u);
  assert.doesNotMatch(table, /this\.requestCreateIntent\(\);/u, 'no «Создать» sends null while the host gave kinds');
  const actionMenu = new Function('menu', table.split('    actionMenu(menu) {')[1].split('\n    // Opens one of the action menus')[0].trim().replace(/\}\s*$/u, ''));
  const asked = [];
  const owner = {state: {createItems: [{id: 'order', name: 'Заказ'}, {id: 'section', name: 'Раздел'}, {id: 'file', name: 'Из файла'}]},
    getToolbarActions: () => [], requestCreateIntent(id) { asked.push(id); }};
  const arrow = actionMenu.call(owner, 'create');
  assert.deepEqual(arrow.entries, [{id: 'section', text: 'Раздел'}, {id: 'file', text: 'Из файла'}], 'the main action is not repeated (C119)');
  const all = actionMenu.call(owner, 'create-all');
  assert.deepEqual(all.entries.map((one) => one.id), ['order', 'section', 'file']);
  arrow.choose('file');
  all.choose('order');
  assert.deepEqual(asked, ['file', 'order']);
  // The first paint holds the arrow only when there will be one.
  assert.match(view, /const createSplit = creatable && \(known\(\(\) => table\?\.createItems\?\.length\) \?\? 0\) > 1;/u);
});

test('5: sf-view 1.50.0 and sf-view-table 1.44.0 declared, journalled, described and probed', () => {
  // sf-view-table moved on: 1.45.0 is the one number above this round's 1.44.0 and
  // view round 32's 1.43.0, both cut from 1.42.1 and joined on
  // round/view-r32-r35-joined; 1.44.0 stays journalled with its migration.
  // view 1.26.1 moved both on: sf-view 1.51.0 (Back, the view opened last), sf-view-table 1.45.1 (the multi-choice filter);
  // the record card's tabs moved sf-view to 1.51.1 (port asked again), their follow-ups to 1.51.2,
  // the feed's follow-ups to 1.51.3 (a focused search box follows the group);
  // the forced-colour ring on a selected row's pinned cells moved sf-view-table to 1.45.4.
  // the Z-031/Z-032 round moved sf-view to 1.52.0 (saved filters only where the host keeps them),
  // port 1.18.0 to 1.53.0, desk note N3 (a conflict's list without the open set) to 1.53.1.
  // The toolbar's two rows moved them on to 1.53.2 and 1.45.5 (table-toolbar-two-rows),
  // «Сохранить» only where the host keeps views to 1.45.6,
  // «Сбросить» to the default columns to 1.53.3 and 1.45.7, «Очистить» after a refused filter to 1.53.4,
  // no retry under a refusal to 1.53.5 and 1.45.8, no write over
  // a filter that did not open to 1.53.6, nor over a view to 1.53.7, the set as opened to 1.53.8.
  for (const [folder, version, current] of [['view', '1.50.0', '1.53.12'], ['view-table', '1.44.0', '1.46.1']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    assert.equal(component.version, current);
    assert.equal(manifest.version, current);
    assert.equal(component['x-history'][0].version, current);
    const entry = component['x-history'].find((one) => one.version === version);
    assert.deepEqual([entry.version, entry.kind], [version, 'minor']);
    assert.match(entry.evidence, /2026-12-08-view-r35-list-head-host/u);
    assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.to === version));
    assert.ok(manifest.compatibility.migrations.some((one) => one.to === version));
    assert.equal(component['x-registry'].compatibility.migrations.at(-1).to, current);
    assert.equal(manifest.compatibility.migrations.at(-1).to, current);
  }
  // The joined number: above both round branches, the two entries under it in order.
  const table = json('src/smart/view-table/component.json');
  const joinedAt = table['x-history'].findIndex((one) => one.version === '1.45.0');
  assert.deepEqual(table['x-history'].slice(joinedAt, joinedAt + 4).map((one) => one.version), ['1.45.0', '1.44.0', '1.43.0', '1.42.1']);
  const joined = table['x-registry'].compatibility.migrations.find((one) => one.to === '1.45.0');
  assert.deepEqual([joined.from, joined.to], ['1.44.0', '1.45.0']);
  for (const branch of ['round/view-r32-larena', 'round/view-r35-rebased']) assert.ok(joined.changes.some((change) => change.includes(branch)), branch);
  const docs = read('src/smart/view/docs.md');
  assert.match(docs, /\*\*Действия страницы в «⋯»\*\* \(с версии 1\.50\.0\)/u);
  assert.match(docs, /отправляется\s+всегда и первым, и его можно отменить \(с версии 1\.50\.0\)/u);
  assert.match(read('src/smart/view-table/docs/smart-table-guide.md'), /кнопка создаёт первый пункт/u);
  assert.ok(existsSync(resolve(root, 'tests/browser/view-head-host-actions.browser.mjs')));
  assert.ok(existsSync(resolve(root, 'tests/browser/view-tree-list-head.browser.mjs')));
});
