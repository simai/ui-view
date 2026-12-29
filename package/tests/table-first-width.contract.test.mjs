import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fromSource, tableClass} from './fixtures/class-harness.mjs';

// The widths a person kept are drawn the same whatever comes first when the
// page opens: the rows, the host's layer of columns (column_settings) or the
// font (Larena, 2026-12-27: the right edge of «Название» at 670, 681, 872 px on
// the same data). By a real page: tests/browser/table-first-width.browser.mjs.
const columnStyle = fromSource('src/smart/view-table/js/templates/default.js', 'columnStyle', {Directive: class {}, AsyncDirective: class {}});
const Table = tableClass({columnStyle});
globalThis.HTMLTableElement ??= class {};
globalThis.document ??= {documentElement: {hasAttribute: () => false}};
globalThis.CSS ??= {escape: String};
globalThis.getComputedStyle ??= () => ({tableLayout: 'auto', fontSize: '16px', getPropertyValue: () => ''});
const LEAST = '--sf-table--content-inline-size';
const SYSTEM = 48;

// A page being opened. The layout goes by the rules of a table of fixed layout:
// as wide as its box, its least width or its columns together, whichever is
// most; a column without a width takes what is left, and where every column has
// one they all share it, the system one too. Before the least width is known
// the layout is automatic. As lit does, a render writes a <col> style only when
// it is another than the one it drew before.
function opening({content, layer, box, font = {}, columns = null, page = null, stiff = false, cap = 320, narrow = false}) {
  const keys = Object.keys(content);
  const answered = columns ?? keys.map((key) => ({key}));
  let told = page ?? answered;
  let natural = {...content};
  const one = new Table();
  one.state = {...one.state, columnSettings: {}};
  if (narrow) one._responsiveWidth = box;
  one.getTableData = () => ({columns: told, rows: told === answered ? [{id: 1}] : []});
  one.getSystemColumns = () => [{key: 'settings', system: true, width: SYSTEM}];
  Object.assign(one, {columnWidthCap: () => cap, toggleAttribute() {}, remeasureWhenDrawn() {}, fitCellValues() {}, measurePinnedColumns() {},
    longTextFloor: () => 40, leastContentWidths: () => new Map(keys.map((key) => [key, stiff ? content[key] : 40])), getColumnResizeLimits: () => ({minWidth: 24, maxWidth: Infinity})});
  const [cols, drawn, vars, cells] = [new Map(), new Map(), new Map(), new Map()];
  let measuring = false;
  let writes = 0;
  const shown = () => one.getColumns().map(({key}) => key);
  const sum = (values) => Object.values(values).reduce((all, value) => all + value, 0);
  const layout = () => {
    const all = shown();
    if (measuring) return Object.fromEntries(all.map((key) => [key, natural[key] ?? SYSTEM]));
    const automatic = !vars.has(LEAST);
    const given = Object.fromEntries(all.map((key) => {
      const text = /(?:^|; )width: ([^;]+)/u.exec(cols.get(key) ?? '')?.[1] ?? '';
      const width = (Number.parseFloat(text) || 0) * (text.endsWith('em') ? 16 : 1);
      return [key, automatic ? Math.max(width, natural[key] ?? SYSTEM) : width];
    }));
    const least = vars.has('min-inline-size') ? 0 : Math.max(box, Number.parseFloat(vars.get(LEAST)) || 0);
    const left = Math.max(least, sum(given)) - sum(given);
    const open = automatic ? [one.spareRoomColumnKey() ?? all.at(-1)] : all.filter((key) => !given[key]);
    return Object.fromEntries(all.map((key) => [key, open.length
      ? given[key] + (open.includes(key) ? left / open.length : 0) : given[key] * (1 + left / sum(given))]));
  };
  const cell = (key) => cells.get(key) ?? cells.set(key, {dataset: {key}, getBoundingClientRect: () => ({width: layout()[key]})}).get(key);
  const col = (key) => ({dataset: {key}, getAttribute: () => cols.get(key) ?? null, setAttribute: (_name, text) => { writes += 1; cols.set(key, text); }, removeAttribute: () => cols.delete(key)});
  one.refs.table.value = Object.setPrototypeOf({
    isConnected: true, parentElement: {clientWidth: box},
    classList: {add: () => { measuring = true; }, remove: () => { measuring = false; }, toggle() {}},
    style: {getPropertyValue: (name) => vars.get(name) ?? '', setProperty: (name, value) => { if (name === LEAST) writes += 1; vars.set(name, value); }, removeProperty: (name) => vars.delete(name)},
    getBoundingClientRect: () => ({height: 100, width: sum(layout())}),
    querySelector: (selector) => (selector === 'tbody tr td' && told === answered ? {} : null),
    querySelectorAll: (selector) => (selector.startsWith('thead') ? shown().map(cell) : selector.includes('colgroup') ? shown().map(col) : []),
  }, HTMLTableElement.prototype);
  one.refs.scroll.value = {clientWidth: box};
  one.querySelectorAll = (selector) => (selector.startsWith('thead') ? shown().map(cell) : []);
  const render = () => {
    one._fitCache = null;
    for (const column of one.getColumns()) {
      const text = columnStyle(one, column);
      if (drawn.get(column.key) === text) continue;
      drawn.set(column.key, text);
      if (text) cols.set(column.key, text); else cols.delete(column.key);
    }
  };
  const measure = () => {
    one._fitCache = null;
    const changed = one.measureContentWidths();
    if (changed) one.applyColumnWidths();
    one._fitCache = null;
    return changed;
  };
  let rows = false;
  const come = {
    layer: (to = layer) => { one.state = {...one.state, columnSettings: structuredClone(to)}; if (rows) { render(); measure(); } },
    // The head the page is printed with: its columns, no rows yet.
    page: () => { render(); measure(); },
    rows: () => { rows = true; told = answered; render(); measure(); },
    // The table is drawn anew at another width: the window, a panel docked beside it.
    room: (to) => { box = one.refs.table.value.parentElement.clientWidth = one.refs.scroll.value.clientWidth = to; render(); measure(); },
    font: () => { natural = {...natural, ...font}; if (rows) measure(); },
  };
  return {
    come: (what, to) => { come[what](to); return Object.fromEntries(Object.entries(layout()).map(([key, width]) => [key, Math.round(width * 100) / 100])); },
    least: () => vars.get(LEAST),
    // Whether one more measuring finds anything new, and what was written so far.
    again: measure,
    writes: () => writes,
  };
}

const ORDERS = [['layer', 'rows', 'font'], ['layer', 'font', 'rows'], ['font', 'layer', 'rows'], ['font', 'rows', 'layer'], ['rows', 'layer', 'font'], ['rows', 'font', 'layer']];
const kept = (widths) => Object.fromEntries(Object.entries(widths).map(([key, width]) => [key, {width}]));
const ends = (page) => ORDERS.map((order) => { const one = opening(page); const widths = order.map((what) => one.come(what)).at(-1); return {widths, least: one.least()}; });

const CONTENT = {title: 320, code: 160, status: 150, kind: 220, date: 160, owner: 240, pages: 320};
const FONT = {title: 319, code: 163};
const WIDTHS = {title: '217px', code: '128px', status: '130px', kind: '150px', date: '120px', owner: '140px', pages: '160px'};
const {pages: _last, ...BUT_LAST} = WIDTHS;

for (const [what, layer] of [['every column', kept(WIDTHS)], ['every column but the last', kept(BUT_LAST)], ['two columns', kept({title: '217px', code: '128px'})]]) {
  test(`${what} kept: the rows, the host's layer and the font in any order end at the same widths`, () => {
    const [first, ...others] = ends({content: CONTENT, layer, box: 1136, font: FONT});
    for (const [at, other] of others.entries()) assert.deepEqual(other, first, `${ORDERS[at + 1]} against ${ORDERS[0]}`);
  });
}

// With table-spare-room (sf-view-table 1.46.12): where every column has a width
// the same page, whatever came first, has the others exactly on theirs, the
// room in the last one and the system column at its own.
test('every column kept: in any order, at any room, the last takes the room and the others stand on theirs', () => {
  const own = Object.fromEntries(Object.entries(WIDTHS).map(([key, width]) => [key, Number.parseFloat(width)]));
  const all = Object.values(own).reduce((sum, width) => sum + width, SYSTEM);
  for (const box of [900, 1136, 1500]) for (const order of ORDERS) {
    const page = opening({content: CONTENT, layer: kept(WIDTHS), box: 1300, font: FONT});
    for (const what of order) page.come(what);
    assert.deepEqual(page.come('room', box), {settings: SYSTEM, ...own, pages: own.pages + Math.max(0, box - all)}, `${box} ${order}`);
    assert.equal(page.least(), `${all}px`);
    assert.equal(page.again(), false);
  }
});

// Larena's page, 1.7.143: the seven columns shown all have a width, and it comes
// with the list answer alone, in the columns and in the person's layer. The page
// itself is printed either without the widths, with other columns shown, or with them.
test('the page prints the columns without the widths kept, with them, or not at all: the same widths', () => {
  const content = {title: 320, code: 190, section: 160, version: 170, status: 130, modules: 260, author: 210};
  const widths = {title: '217px', code: '128px', version: '166px', status: '116px', modules: '140px', author: '140px'};
  const layer = {...kept(widths), section: {visible: false}};
  const columns = Object.keys(content).map((key) => ({key, visible: key !== 'section', ...(widths[key] ? {width: widths[key]} : {})}));
  const plain = Object.keys(content).map((key) => ({key, visible: !['modules', 'author'].includes(key)}));
  for (const box of [900, 1112, 1400]) {
    const all = [null, plain, columns].flatMap((page) => ORDERS.map((order) => {
      const one = opening({content, layer, box, font: {title: 318, code: 194}, columns, page});
      return {widths: ['page', ...order].map((what) => one.come(what)).at(-1), least: one.least()};
    }));
    for (const one of all) assert.deepEqual(one, all[0], `${box}`);
    assert.deepEqual(Object.keys(all[0].widths), ['settings', 'title', 'code', 'version', 'status', 'modules', 'author']);
  }
});

test('a kept width is the one drawn, and the font that comes later moves nothing', () => {
  const page = opening({content: CONTENT, layer: kept(BUT_LAST), box: 1136, font: FONT});
  page.come('layer');
  const before = page.come('rows');
  for (const [key, width] of Object.entries(BUT_LAST)) assert.equal(before[key], Number.parseFloat(width), key);
  assert.deepEqual(page.come('font'), before);
});

test('any columns, widths and box: the order of events does not matter', () => {
  let seed = 3;
  const next = (below) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % below; };
  for (let round = 0; round < 400; round += 1) {
    const keys = ['a', 'b', 'c', 'd', 'e'].slice(0, 2 + next(4));
    const content = Object.fromEntries(keys.map((key) => [key, 60 + next(260)]));
    const font = Object.fromEntries(keys.filter(() => next(2)).map((key) => [key, Math.max(60, content[key] + next(9) - 4)]));
    const every = next(3) === 0;
    const layer = kept(Object.fromEntries(keys.filter(() => every || next(2)).map((key) => [key, `${next(4) ? 60 + next(300) : content[key]}px`])));
    const page = {content, layer, box: 500 + next(900), font};
    const [first, ...others] = ends(page);
    for (const [at, other] of others.entries()) assert.deepEqual(other, first, `${ORDERS[at + 1]}: ${JSON.stringify(page)}`);
  }
});

// Desk B1, 2026-12-27: the columns were fitted to a narrower room and the least
// width of the table was not, so the list scrolled sideways for nothing.
for (const [set, share] of [['none', () => false], ['some', (next) => next(2)], ['every', () => true]]) {
  test(`the room changes alone, ${set} kept: narrower, wider, a panel docked and closed, as if opened so`, () => {
    let seed = 17;
    const next = (below) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % below; };
    for (let round = 0; round < 300; round += 1) {
      const keys = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, 2 + next(5));
      const content = Object.fromEntries(keys.map((key) => [key, 60 + next(260)]));
      const layer = kept(Object.fromEntries(keys.filter(() => share(next)).map((key) => [key, `${60 + next(300)}px`])));
      const [narrow, wide] = [400 + next(1100), 400 + next(1100)].sort((a, b) => a - b);
      const fresh = (box) => { const page = opening({content, layer, box}); page.come('layer'); return {widths: page.come('rows'), least: page.least()}; };
      const page = opening({content, layer, box: wide});
      page.come('layer');
      page.come('rows');
      for (const box of [narrow, wide, narrow, wide - 360, wide].filter((one) => one >= 300)) {
        assert.deepEqual({widths: page.come('room', box), least: page.least()}, fresh(box), `${box}: ${JSON.stringify({content, layer, narrow, wide})}`);
        assert.equal(page.again(), false, 'measured once more it finds nothing new, so nothing goes round');
      }
    }
  });
}

test('a window dragged writes nothing while nothing changes, and settles', () => {
  const page = opening({content: {title: 200, code: 120, status: 100}, layer: {}, box: 1400});
  page.come('layer');
  page.come('rows');
  const before = page.writes();
  for (let box = 1399; box >= 700; box -= 1) page.come('room', box);
  assert.equal(page.writes(), before);
  // Where the columns have to give way every step has a width of its own.
  const tight = opening({content: {title: 320, code: 300, status: 280}, layer: {}, box: 900});
  tight.come('layer');
  tight.come('rows');
  tight.come('room', 800);
  const settled = tight.writes();
  tight.come('room', 800);
  assert.deepEqual([tight.writes(), tight.again()], [settled, false]);
});

test('the version: sf-view-table 1.46.11 (patch), journalled', () => {
  const json = (path) => JSON.parse(readFileSync(new URL(`../src/smart/view-table/${path}`, import.meta.url), 'utf8'));
  assert.equal(json('component.json')['x-history'].find((entry) => entry.version === '1.46.11')?.kind, 'patch');
  for (const {migrations} of [json('component.json')['x-registry'].compatibility, json('smart.manifest.json').compatibility]) assert.ok(migrations.some((entry) => entry.to === '1.46.11'));
});

// The probe column-readable-floor, 2026-12-29: «Теги» declared at 9rem over a content of
// 288 counted at its content's width, so the table was wider than its columns together and
// each of them took a share: the long text stood at 361 over its cap of 320.
const PROBE = {title: 90, code: 130, section: 100, status: 110, updated: 120, summary: 320, record: 170, tags: 288};
const declared = (content, widths) => Object.keys(content).map((key) => ({key, ...widths[key]}));
// Headings as long as the values (stiff): no column gives way, the table scrolls.
const drawn = ({content = PROBE, widths, layer = {}, box = 420, stiff = true}) => {
  const page = opening({content, layer, box, stiff, columns: declared(content, widths)});
  page.come('layer');
  const at = page.come('rows');
  assert.equal(page.again(), false, 'a second measuring finds nothing new');
  return {at, least: Number.parseFloat(page.least()), page};
};
const total = (at) => Object.values(at).reduce((sum, width) => sum + width, 0);

test('the last column declared narrower than its content: the others stand on their own widths', () => {
  for (const width of ['9rem', '144px', 144]) {
    const {at, least} = drawn({widths: {tags: {width}}});
    assert.deepEqual(at, {settings: SYSTEM, ...PROBE, tags: 144}, String(width));
    assert.equal(least, total(at));
  }
});
test('declared anywhere, by size, pinned, or for every column: the least width is what they are drawn at', () => {
  for (const widths of [{code: {width: '5rem'}}, {title: {size: '60px', pinned: 'left'}, tags: {width: '9rem', pinned: 'right'}}, {title: {width: '50px'}, code: {width: '6rem'}, summary: {width: '200px'}}]) {
    const {at, least} = drawn({widths});
    for (const [key, one] of Object.entries(widths)) { const own = one.width ?? one.size; assert.equal(at[key], Number.parseFloat(own) * (own.endsWith('rem') ? 16 : 1), key); }
    for (const key of Object.keys(PROBE)) if (!widths[key]) assert.equal(at[key], PROBE[key], key);
    assert.equal(least, total(at));
  }
  const every = Object.fromEntries(Object.keys(PROBE).map((key) => [key, {width: '80px'}]));
  assert.deepEqual(drawn({widths: every}).at, {settings: SYSTEM, ...Object.fromEntries(Object.keys(PROBE).map((key) => [key, 80]))});
});
// Not the last column alone: any column of many values, wherever it stands. What it holds
// folds into «+N», so how much that is changes nothing beside it.
test('a column of many values declared at 9rem, in the middle, last, or last before «Действия»: what it holds moves nothing', () => {
  const eight = {title: 240, code: 130, tags: 290, status: 110, summary: 399, owner: 150, updated: 120, sum: 90};
  const move = (keys, at) => keys.toSpliced(at, 0, 'tags');
  const rest = Object.keys(eight).filter((key) => key !== 'tags');
  const places = {middle: move(rest, 2), last: [...rest, 'tags'], 'before the actions': [...rest, 'tags', 'actions']};
  for (const [place, keys] of Object.entries(places)) for (const box of [1408, 1238, 1068, 788]) for (const stiff of [true, false]) for (const width of ['9rem', '144px']) {
    const list = (tags) => {
      const content = Object.fromEntries(keys.map((key) => [key, key === 'actions' ? SYSTEM : key === 'tags' ? tags : eight[key]]));
      const page = opening({content, layer: {}, box, stiff, cap: 400, columns: keys.map((key) => ({key,
        ...(key === 'tags' ? {width} : key === 'summary' ? {propertyType: 'text'} : key === 'actions' ? {system: true, width: SYSTEM} : {})}))});
      page.come('layer');
      return {at: page.come('rows'), least: Number.parseFloat(page.least())};
    };
    const [many, few] = [list(290), list(144)];
    const what = `${place}, ${box}, ${width}, ${stiff ? 'stiff' : 'giving way'}`;
    assert.deepEqual(many, few, what);
    // Wider than its box, the table is its columns together: the long text stands at its own.
    if (total(many.at) > box + 0.1) { assert.equal(many.at.summary, 399, what); assert.equal(many.at.tags, 144, what); assert.equal(many.least, total(many.at), what); }
  }
});
// Widths kept for every person arrive as the column's own `width`, not as the person's
// (Larena, DataviewListIntents.php): narrower than the content, one column or all of them.
test('widths kept for all: one column at 120, and every column, stand on them at any room', () => {
  const content = {title: 240, code: 130, tags: 290, status: 110, summary: 390, owner: 150, updated: 120, sum: 90};
  for (const box of [1408, 1068, 788]) for (const stiff of [true, false]) {
    const list = (tags, widths) => { const {at, least} = drawn({content: {...content, tags}, widths, box, stiff}); return {at, least}; };
    const one = list(290, {tags: {width: '120px'}});
    assert.deepEqual(one, list(120, {tags: {width: '120px'}}), `${box}`);
    if (total(one.at) > box + 0.1) assert.deepEqual([one.at.tags, one.least], [120, total(one.at)]);
    const sizes = {title: 217, code: 128, tags: 120, status: 100, summary: 300, owner: 140, updated: 115, sum: 88};
    const every = list(290, Object.fromEntries(Object.entries(sizes).map(([key, width]) => [key, {width: `${width}px`}])));
    const sum = total(sizes) + SYSTEM;
    assert.ok(Math.abs(total(every.at) - (sum > box && stiff ? sum : box)) < 0.1, `${box}: ${total(every.at)}`);
    if (sum > box && stiff) assert.deepEqual(every.at, {settings: SYSTEM, ...sizes});
  }
});
// The scene of table-values-fold: a narrow window has no room to spare.
test('short of room beside a column of 9rem: only the last column gives back what it held over its cap', () => {
  for (const [box, narrow] of [[358, true], [812, false], [868, false]]) {
    const one = opening({content: {title: 130, kinds: 300, small: 409, publication: 409}, columns: [{key: 'title'}, {key: 'kinds'}, {key: 'small', width: '9rem'}, {key: 'publication'}], box, narrow});
    const at = ['page', 'layer', 'rows'].map((what) => one.come(what)).at(-1);
    if (process.env.SEE) console.log('SEE', box, JSON.stringify(at), one.least());
    if (narrow) assert.deepEqual(at, {settings: SYSTEM, title: 130, kinds: 300, small: 144, publication: 320});
    // Fitted, the whole pixels left over are shared by all: under one here.
    assert.ok(Math.abs(at.small - 144) < 1, `${box}: ${at.small}`);
    assert.ok(at.publication < 321, `${box}: ${at.publication}`);
  }
});
test('declared wider than its content: in pixels it gives back what it holds over it, in rem it stands', () => {
  const content = {title: 200, tags: 100, code: 150};
  // 598 with the 300 declared, 48 more than the box: all of it from the one declared.
  const {at, least} = drawn({content, widths: {tags: {width: '100px'}, title: {width: '300px'}}, box: 550});
  assert.deepEqual([at.title + at.tags + at.code + at.settings, least], [550, 498], 'no wider than its box');
  const tight = drawn({content, widths: {title: {width: '300px'}}, box: 300});
  assert.deepEqual([tight.at, tight.least], [{settings: SYSTEM, ...content}, 498], 'down to its content, then it scrolls');
  const rem = drawn({content, widths: {title: {width: '20rem'}}, box: 300});
  assert.deepEqual([rem.at.title, rem.at.code, rem.least], [320, 150, SYSTEM + 320 + 100 + 150], 'and the column of the spare room keeps its content');
});
test('a declared width under the least the host allows, or in a unit nobody can count', () => {
  const content = {title: 100, code: 150, tags: 100};
  assert.equal(drawn({content, widths: {title: {width: '300px', minWidth: '180px'}}, box: 300}).at.title, 180);
  assert.equal(drawn({content, widths: {title: {width: '30%'}}, box: 300}).least, SYSTEM + 350, 'as its content, as before');
});
test('the person’s width over the declared one, and the declared one again after a reset', () => {
  const widths = {tags: {width: '9rem'}};
  const page = opening({content: PROBE, layer: kept({tags: '200px'}), box: 420, stiff: true, columns: declared(PROBE, widths)});
  page.come('layer');
  const own = page.come('rows');
  assert.deepEqual([own.tags, own.summary, Number.parseFloat(page.least())], [200, 320, total(own)]);
  const back = page.come('layer', {});
  assert.deepEqual([back.tags, back.summary, Number.parseFloat(page.least())], [144, 320, total(back)]);
});
test('declared widths, any columns and box: whatever comes first the widths are the same, and no table is wider than it need be', () => {
  let seed = 11;
  const next = (below) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % below; };
  for (let round = 0; round < 300; round += 1) {
    const keys = ['a', 'b', 'c', 'd', 'e'].slice(0, 2 + next(4));
    const content = Object.fromEntries(keys.map((key) => [key, 60 + next(260)]));
    const widths = Object.fromEntries(keys.filter(() => next(2)).map((key) => [key, {width: next(2) ? `${50 + next(300)}px` : `${4 + next(16)}rem`}]));
    const layer = kept(Object.fromEntries(keys.filter(() => next(4) === 0).map((key) => [key, `${60 + next(300)}px`])));
    const page = {content, layer, box: 300 + next(900), columns: declared(content, widths)};
    const [first, ...others] = ends(page);
    for (const other of others) assert.deepEqual(other, first, JSON.stringify(page));
    const one = drawn({content, widths, layer, box: page.box, stiff: next(2) === 0});
    if (one.least > page.box) for (const key of keys) {
      const own = layer[key]?.width ?? widths[key]?.width;
      const most = own ? Number.parseFloat(own) * (own.endsWith('rem') ? 16 : 1) : content[key];
      assert.ok(one.at[key] <= most + 0.01, `${key} ${one.at[key]} over ${most}: ${JSON.stringify(page)}`);
    }
  }
});
