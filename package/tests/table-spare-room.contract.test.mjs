import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';

// Every shown column has a width the person kept and together they are narrower
// than the box: the last data column takes the room left, its kept width is not
// written over, and every other one stands exactly on its own. Shared between
// all of them, as a table of fixed layout does, the room moved the columns
// beside the one being dragged. By a real drag:
// tests/browser/table-spare-room.browser.mjs.
const columnStyle = fromSource('src/smart/view-table/js/templates/default.js', 'columnStyle', {Directive: class {}, AsyncDirective: class {}});
const Table = tableClass({columnStyle});
globalThis.HTMLTableElement ??= class {};
globalThis.document ??= {documentElement: {hasAttribute: () => false, classList: {add() {}, remove() {}}}};
globalThis.CSS ??= {escape: String};
const LEAST = '--sf-table--content-inline-size';
const SYSTEM = 48;
const ACTIONS = 80;
const BOX = 1200;
const KEYS = ['title', 'owner', 'state', 'plan'];
const KEPT = {title: 217, owner: 128, state: 130, plan: 150};
const kept = (widths = KEPT) => Object.fromEntries(Object.entries(widths).map(([key, width]) => [key, {width: `${width}px`}]));
const pixels = (value) => Number.parseFloat(value) || 0;
const sum = (values) => values.reduce((all, value) => all + value, 0);

// The table laid out by the rules of a fixed one: as wide as its box, its least
// width or its columns together, whichever is most; a column without a width
// takes what is left, and where every one has a width they share it. A render
// writes a <col> style only when it is another than the one drawn before.
function list({settings = kept(), box = BOX, columns = KEYS.map((key) => ({key})), content = {}, direction = 'ltr'} = {}) {
  const natural = {title: 90, owner: 80, state: 70, plan: 75, ...content};
  const one = new Table();
  const saves = [];
  one.state = {...one.state, columnSettings: structuredClone(settings)};
  one.getTableData = () => ({columns, rows: [{id: 1}]});
  one.getSystemColumns = () => [{key: 'settings', system: true, width: SYSTEM}];
  Object.assign(one, {columnWidthCap: () => 320, showColumnResizeGuide() {}, hideColumnResizeGuide() {}, toggleAttribute() {}, remeasureWhenDrawn() {}, longTextFloor: () => 40,
    leastContentWidths: () => new Map(KEYS.map((key) => [key, 40])), suppressNextHeaderClick() {}});
  one.onEmit = (verb, detail) => { if (verb === 'save') saves.push(structuredClone(detail.columnSettings)); };
  const [cols, drawn, vars, cells] = [new Map(), new Map(), new Map(), new Map()];
  let measuring = false;
  const shown = () => one.getColumns().map(({key}) => key);
  const layout = () => {
    const keys = shown();
    if (measuring) return Object.fromEntries(keys.map((key) => [key, natural[key] ?? SYSTEM]));
    const given = Object.fromEntries(keys.map((key) => { const text = /(?:^|; )width: ([^;]+)/u.exec(cols.get(key) ?? '')?.[1] ?? ''; return [key, /^(?:var|calc)\(/u.test(text) ? ACTIONS : pixels(text)]; }));
    const sized = sum(Object.values(given));
    const left = Math.max(box, pixels(vars.get(LEAST)), sized) - sized;
    const open = keys.filter((key) => !given[key]);
    return Object.fromEntries(keys.map((key) => [key, open.length ? given[key] || left / open.length : given[key] * (1 + left / sized)]));
  };
  const col = (key) => ({dataset: {key}, getAttribute: () => cols.get(key) ?? null, setAttribute: (_name, text) => cols.set(key, text), removeAttribute: () => cols.delete(key),
    style: {get width() { return ''; }, set width(value) { cols.set(key, value ? `width: ${value}` : ''); }}});
  // What a drag reads back of a column it wrote.
  const readable = (key) => Object.defineProperty(col(key), 'style', {value: {get width() { return /(?:^|; )width: ([^;]+)/u.exec(cols.get(key) ?? '')?.[1] ?? ''; }, set width(value) { cols.set(key, value ? `width: ${value}` : ''); }}});
  const cell = (key) => cells.get(key) ?? cells.set(key, {dataset: {key}, style: {}, getBoundingClientRect: () => ({width: layout()[key]}), closest() { return this; }}).get(key);
  one.refs.table.value = Object.setPrototypeOf({
    isConnected: true, get parentElement() { return {clientWidth: box}; },
    classList: {add: () => { measuring = true; }, remove: () => { measuring = false; }, toggle() {}},
    style: {getPropertyValue: (name) => vars.get(name) ?? '', setProperty: (name, value) => vars.set(name, value), removeProperty: (name) => vars.delete(name)},
    getBoundingClientRect: () => ({height: 100, width: sum(Object.values(layout()))}),
    querySelector: (selector) => {
      const [, tag, key] = /(th|col)\[data-key="(.+)"\]$/u.exec(selector) ?? [];
      if (tag) return shown().includes(key) ? (tag === 'col' ? readable(key) : cell(key)) : null;
      return selector === 'tbody tr td' ? {} : null;
    },
    querySelectorAll: (selector) => (selector.startsWith('thead') ? shown().map(cell) : selector.includes('colgroup') ? shown().map(col) : []),
  }, HTMLTableElement.prototype);
  one.refs.scroll.value = {get clientWidth() { return box; }};
  one.querySelectorAll = (selector) => (selector.startsWith('thead') ? shown().map(cell) : []);
  const quietly = (act) => {
    const style = globalThis.getComputedStyle;
    globalThis.getComputedStyle = () => ({tableLayout: 'auto', direction, getPropertyValue: (name) => (name === '--sf-c4' ? '24px' : name === '--sf-space-1' ? '16px' : '')});
    try { return act(); } finally { globalThis.getComputedStyle = style; }
  };
  const draw = () => quietly(() => {
    one._fitCache = null;
    for (const column of one.getColumns()) {
      const text = columnStyle(one, column);
      if (drawn.get(column.key) === text) continue;
      drawn.set(column.key, text);
      cols.set(column.key, text);
    }
    one._fitCache = null;
    if (one.measureContentWidths()) one.applyColumnWidths();
    one._fitCache = null;
  });
  draw();
  const page = {
    one, saves, draw,
    widths: () => { const {settings: _system, ...rest} = layout(); return Object.fromEntries(Object.entries(rest).map(([key, width]) => [key, Math.round(width * 100) / 100])); },
    system: () => layout().settings,
    over: () => Math.round(sum(Object.values(layout())) - box),
    // A host's own column of actions is kept at its buttons' width, as before.
    own: () => Object.fromEntries(Object.entries(one.state.columnSettings ?? {}).filter(([key, value]) => value.width && key !== 'actions').map(([key, value]) => [key, pixels(value.width)])),
    // The box alone changes: nothing of the table is told.
    room: (to) => { box = to; },
    drag: (key, ...steps) => quietly(() => {
      const session = one.columnResizeSession(cell(key));
      const from = session.measure();
      session.start();
      const seen = steps.map((by) => { session.apply(from + by); return page.widths(); });
      session.commit(from + steps.at(-1));
      session.end();
      draw();
      return seen;
    }),
    // A key press: no start and no end of a drag.
    press: (key, by) => quietly(() => { const session = one.columnResizeSession(cell(key)); const width = session.measure() + by; session.apply(width); session.commit(width); draw(); }),
    session: (key) => quietly(() => { const session = one.columnResizeSession(cell(key)); return {direction: session.direction(), step: session.step}; }),
    fit: (key) => { quietly(() => one.fitColumnToContent(key)); draw(); },
  };
  return page;
}
const LEFT = BOX - SYSTEM - 217 - 128 - 130;

test('opened with every width kept: the last column takes the room, the others stand on theirs, nothing is written', () => {
  const page = list();
  assert.deepEqual(page.widths(), {title: 217, owner: 128, state: 130, plan: LEFT});
  assert.equal(page.system(), SYSTEM);
  assert.equal(page.over(), 0);
  assert.deepEqual(page.one.state.columnSettings, kept());
  assert.equal(page.saves.length, 0);
});

test('another column dragged: it follows the edge, nothing beside it moves, and the last one keeps its width', () => {
  const page = list();
  const seen = page.drag('owner', 10, -40, 60);
  for (const [at, by] of [10, -40, 60].entries()) assert.deepEqual(seen[at], {title: 217, owner: 128 + by, state: 130, plan: LEFT - by}, String(by));
  assert.deepEqual(page.widths(), seen.at(-1), 'let go, nothing moves');
  assert.deepEqual(page.own(), {...KEPT, owner: 188});
  assert.deepEqual(page.saves.at(-1), kept({...KEPT, owner: 188}));
  assert.equal(page.saves.length, 1);
});

test('the room used up while dragging: the last column stops at its own width and the table scrolls', () => {
  const page = list();
  const by = LEFT - 150;
  const [before, after] = page.drag('owner', by, by + 100);
  assert.equal(before.plan, 150);
  assert.deepEqual(after, {title: 217, owner: 128 + by + 100, state: 130, plan: 150});
  assert.equal(page.over(), 100);
  page.drag('owner', -300);
  assert.equal(page.over(), 0);
  assert.equal(page.widths().plan, 350);
  assert.equal(page.own().plan, 150);
});

test('the last column dragged itself, before a host\'s actions: the one before it takes the room, and holds it from then on', () => {
  const columns = [...KEYS, 'actions'].map((key) => ({key}));
  const page = list({columns});
  const {actions} = page.widths();
  const plan = LEFT - actions;
  assert.equal(page.widths().plan, plan);
  const seen = page.drag('plan', -10, -200);
  assert.deepEqual(seen, [-10, -200].map((by) => ({title: 217, owner: 128, state: 130 - by, plan: plan + by, actions})));
  assert.deepEqual(page.widths(), seen.at(-1), 'let go, nothing moves');
  assert.deepEqual(page.own(), {...KEPT, plan: plan - 200}, 'the width of the one before is not written over');
  page.drag('title', 50);
  assert.deepEqual(page.widths(), {title: 267, owner: 128, state: 280, plan: plan - 200, actions});
  // Dragged in its turn, the one that holds the room now gives it to the next.
  page.drag('state', -100);
  assert.deepEqual(page.widths(), {title: 267, owner: 228, state: 180, plan: plan - 200, actions});
  // Its width gone or another one come, the last column is the last again.
  page.one.patchColumnSettingsBatch({plan: {width: '160px'}});
  page.draw();
  assert.deepEqual(page.widths(), {title: 267, owner: 128, state: 180, plan: BOX - SYSTEM - actions - 267 - 128 - 180, actions});
});

test('each column dragged in turn while it holds the room: never the one just let go moves', () => {
  const page = list({columns: [...KEYS, 'actions'].map((key) => ({key}))});
  for (let round = 0; round < 9; round += 1) {
    const holds = page.one.spareRoomColumnKey();
    const [seen] = page.drag(holds, -5);
    assert.deepEqual(page.widths(), seen, `${round} ${holds}`);
    assert.notEqual(page.one.spareRoomColumnKey(), holds);
    assert.equal(page.over(), 0);
  }
});

test('a last column nobody sized, dragged: the one before it is left without a width and takes the room', () => {
  const page = list({settings: {}, columns: [...KEYS, 'actions'].map((key) => ({key}))});
  const before = page.widths();
  const [seen] = page.drag('plan', -200);
  assert.deepEqual(seen, {...before, state: before.state + 200, plan: before.plan - 200});
  assert.deepEqual(page.widths(), seen);
  assert.deepEqual(Object.keys(page.own()).sort(), ['owner', 'plan', 'title']);
  const again = list({settings: page.one.state.columnSettings, columns: [...KEYS, 'actions'].map((key) => ({key}))});
  assert.deepEqual(again.widths(), page.widths(), 'the same after a reload');
});

test('the window narrower and wider: only the last column moves, down to its own width, then the table scrolls', () => {
  const page = list();
  for (const [box, plan, over] of [[1000, LEFT - 200, 0], [673, 150, 0], [600, 150, 73], [1500, LEFT + 300, 0]]) {
    page.room(box);
    for (const drawn of [false, true]) {
      if (drawn) page.draw();
      assert.deepEqual(page.widths(), {title: 217, owner: 128, state: 130, plan}, `${box}, drawn anew: ${drawn}`);
      assert.equal(page.over(), over);
    }
  }
});

test('kept widths wider than the box: each on its own, the table scrolls, and a drag moves its column alone', () => {
  const page = list({box: 500});
  assert.deepEqual(page.widths(), KEPT);
  assert.equal(page.over(), 173);
  const seen = page.drag('title', -60, 40);
  assert.deepEqual(seen, [{...KEPT, title: 157}, {...KEPT, title: 257}]);
  assert.deepEqual(page.widths(), {...KEPT, title: 257});
});

test('the last column hidden: the one before it takes the room; shown again, the last one does', () => {
  const page = list();
  page.one.patchColumnSettingsBatch({plan: {visible: false}});
  page.draw();
  assert.deepEqual(page.widths(), {title: 217, owner: 128, state: LEFT + 130});
  page.drag('owner', 30);
  assert.deepEqual(page.widths(), {title: 217, owner: 158, state: LEFT + 100});
  assert.equal(page.own().plan, 150);
  page.one.patchColumnSettingsBatch({plan: {visible: true}});
  page.draw();
  assert.deepEqual(page.widths(), {title: 217, owner: 158, state: 130, plan: LEFT - 30});
});

test('pinned columns: they stand on theirs, the last loose one takes the room; moved, it is the one that is last now', () => {
  const page = list({settings: {...kept(), plan: {width: '150px', pinned: true}}});
  assert.deepEqual(page.widths(), {plan: 150, title: 217, owner: 128, state: BOX - SYSTEM - 150 - 217 - 128});
  const [seen] = page.drag('plan', 40);
  assert.deepEqual(seen, {plan: 190, title: 217, owner: 128, state: BOX - SYSTEM - 190 - 217 - 128});
  const all = list({settings: Object.fromEntries(Object.entries(kept()).map(([key, value]) => [key, {...value, pinned: true}]))});
  assert.deepEqual(all.widths(), {title: 217, owner: 128, state: 130, plan: LEFT}, 'every one pinned');
  const moved = list();
  moved.one.patchColumnSettingsBatch({plan: {order: -1}});
  moved.draw();
  assert.deepEqual(moved.widths(), {plan: 150, title: 217, owner: 128, state: BOX - SYSTEM - 150 - 217 - 128});
});

test('a last column with a most width does not take the room; where each has one, the room is shared as before', () => {
  const capped = (keys) => KEYS.map((key) => ({key, ...(keys.includes(key) ? {maxWidth: 260} : {})}));
  const page = list({columns: capped(['plan'])});
  assert.deepEqual(page.widths(), {title: 217, owner: 128, state: LEFT - 20, plan: 150});
  const [seen] = page.drag('owner', 40);
  assert.deepEqual(seen, {title: 217, owner: 168, state: LEFT - 60, plan: 150});
  assert.deepEqual(page.own(), {...KEPT, owner: 168});
  const all = list({columns: capped(KEYS)});
  assert.equal(all.one.spareRoomColumnKey(), null);
  assert.equal(all.over(), 0);
});

test('by the keyboard and by «По содержимому»: the same rule', () => {
  const page = list();
  for (const by of [16, 16, -16]) page.press('state', by);
  assert.deepEqual(page.widths(), {title: 217, owner: 128, state: 146, plan: LEFT - 16});
  page.fit('title');
  assert.deepEqual(page.widths(), {title: 90, owner: 128, state: 146, plan: LEFT - 16 + 127});
  assert.equal(page.own().plan, 150);
  const last = list({columns: [...KEYS, 'actions'].map((key) => ({key}))});
  const {plan, actions} = last.widths();
  last.press('plan', -16);
  last.press('plan', -16);
  assert.deepEqual(last.widths(), {title: 217, owner: 128, state: 162, plan: plan - 32, actions});
});

test('right to left: the pointer goes the other way, the widths by the same rule', () => {
  const page = list({direction: 'rtl'});
  assert.deepEqual(page.session('owner'), {direction: -1, step: 16});
  assert.deepEqual(page.drag('owner', 60), [{title: 217, owner: 188, state: 130, plan: LEFT - 60}]);
});

test('the fit of the columns before their widths were kept is not the least width after', () => {
  const content = {title: 300, owner: 300, state: 300, plan: 300};
  const page = list({settings: {}, box: 1000, content});
  assert.equal(page.over(), 0);
  page.one.patchColumnSettingsBatch(kept({title: 300, owner: 300, state: 300, plan: 310}));
  page.draw();
  assert.deepEqual(page.widths(), {title: 300, owner: 300, state: 300, plan: 310});
  assert.equal(page.over(), 258);
});

test('a width in other units or one of the host among them: shared as before; the only column fills the box', () => {
  assert.equal(list({settings: {...kept(), owner: {width: '20%'}}}).one.spareRoomColumnKey(), null);
  const {state: _none, ...three} = kept();
  assert.equal(list({settings: three, columns: KEYS.map((key) => ({key, ...(key === 'state' ? {width: '130px'} : {})}))}).one.spareRoomColumnKey(), null);
  const single = list({settings: {title: {width: '200px'}}, columns: [{key: 'title'}]});
  assert.deepEqual(single.widths(), {title: BOX - SYSTEM});
  single.drag('title', -300);
  assert.equal(single.over(), 0);
});

test('any widths and box: only the column that holds the room is off its own width, and never narrower', () => {
  let seed = 5;
  const next = (below) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % below; };
  for (let round = 0; round < 400; round += 1) {
    const widths = Object.fromEntries(KEYS.map((key) => [key, 60 + next(300)]));
    const page = list({settings: kept(widths), box: 400 + next(1200)});
    for (let step = 0; step < 4; step += 1) {
      const key = KEYS[next(3)];
      const own = page.own();
      const [seen] = page.drag(key, next(200) - Math.min(100, Math.round(page.widths()[key]) - 30));
      assert.deepEqual(page.widths(), seen, `${round}: let go, nothing moves`);
      const holds = page.one.spareRoomColumnKey();
      for (const one of KEYS) {
        if (one !== key) assert.equal(page.own()[one], own[one], `${round}: ${one} is written over`);
        if (one === holds) assert.ok(seen[one] >= page.own()[one], `${round}: ${one} is narrower than kept`);
        else assert.equal(seen[one], page.own()[one], `${round}: ${one}`);
      }
      page.room(400 + next(1200));
      page.draw();
    }
  }
});

test('the version: sf-view-table 1.46.12 (patch), journalled', () => {
  const json = (name) => JSON.parse(readFileSync(new URL(`../src/smart/view-table/${name}`, import.meta.url), 'utf8'));
  assert.equal(json('component.json')['x-history'].find((entry) => entry.version === '1.46.12')?.kind, 'patch');
  for (const {migrations} of [json('component.json')['x-registry'].compatibility, json('smart.manifest.json').compatibility]) {
    assert.ok(migrations.some((entry) => entry.from === '1.46.11' && entry.to === '1.46.12'));
  }
});
