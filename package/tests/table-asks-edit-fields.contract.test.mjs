// What a cell is edited with is fetched before the press: the field of a date or of a number
// with steps came once its window was open, and the window moved under the hand (2026-12-29).
import {test} from 'node:test';
import assert from 'node:assert/strict';

import {tableClass} from './fixtures/class-harness.mjs';

const EDITS = {date: ['sf-input-date'], number: ['sf-input'], money: ['sf-input', 'sf-dropdown'], text: ['sf-input-textarea']};
const COLUMNS = [
  {key: 'name', type: 'string'}, {key: 'state', type: 'choice', options: [{value: 'new'}]}, {key: 'due', type: 'date'},
  {key: 'count', type: 'number', variant: 'stepper'}, {key: 'sum', type: 'money'}, {key: 'note', type: 'text'},
];
const all = COLUMNS.map(({key}) => key);

function table({inline = true, editable = all, columns = COLUMNS, defined = ['sf-input', 'sf-dropdown'], rows} = {}) {
  const asked = [];
  const frames = [];
  const idle = [];
  const drawn = [];
  globalThis.requestIdleCallback = (call) => idle.push(call);
  globalThis.SF = {Loader: {ensure: (tags) => { asked.push([...tags]); return Promise.resolve({}); }}};
  const Table = tableClass({
    requestAnimationFrame: (call) => frames.push(call),
    customElements: {get: (tag) => (defined.includes(tag) ? class {} : undefined)},
    renderEditField: (field, _value, host) => {
      assert.equal(typeof host.setFieldValue, 'function', 'a control is drawn only for a host that takes its value');
      drawn.push(field.key);
      const tags = field.variant === 'stepper' ? ['sf-input-quantity'] : EDITS[field.propertyType];
      return {strings: ['<div>', '</div>'], values: [tags.map((tag) => ({strings: [`<${tag} size=`, `></${tag}>`], values: ['1']}))]};
    },
  });
  const one = new Table();
  if (inline) one.setAttribute('inline-edit', 'true');
  one.state = {data: {columns, rows: rows ?? [{id: 1}, {id: 2, editable}]}};
  one.getColumns = () => one.state.data.columns.filter((column) => column.visible !== false);
  const run = (queue) => queue.splice(0).forEach((call) => call());
  return {one, asked, frames, idle, drawn, ask: () => one._askForEditTags(), settle: () => { run(frames); run(idle); }};
}

test('asked once the rows are painted and the page is idle, the missing fields of the shown columns alone', () => {
  const at = table();
  at.ask();
  at.ask();
  assert.deepEqual([at.asked, at.frames.length, at.idle.length], [[], 1, 0], 'nothing with the drawing');
  at.frames.shift()();
  assert.deepEqual([at.asked, at.idle.length], [[], 1], 'nor in its frame');
  at.idle.shift()();
  assert.deepEqual(at.asked, [['sf-input-date', 'sf-input-quantity']], 'what is defined is not asked for');
  assert.deepEqual(at.drawn, ['due', 'count', 'sum'], 'a list of options is a menu, a long text is the card\'s');
  assert.deepEqual(at.one.events, [], 'nothing is said');
  at.ask();
  at.settle();
  assert.deepEqual([at.asked.length, at.drawn.length], [1, 3], 'a column is asked for once');
});

test('nothing is asked for where nothing is edited', () => {
  const cases = {
    'inline-edit off': {inline: false}, 'no row to be changed': {editable: []}, 'no rows yet': {rows: []}, 'only what is not shown': {columns: [{key: 'due', type: 'date', visible: false}]},
    'only other kinds': {columns: COLUMNS.filter(({type}) => !['date', 'number', 'money'].includes(type))}, 'everything defined': {defined: ['sf-input', 'sf-dropdown', 'sf-input-date', 'sf-input-quantity']},
  };
  for (const [name, given] of Object.entries(cases)) {
    const at = table(given);
    at.ask();
    if (['inline-edit off', 'no rows yet'].includes(name)) assert.equal(at.frames.length, 0, `${name}: nothing waits`);
    at.settle();
    assert.deepEqual(at.asked, [], name);
  }
});

test('a column shown later and a right that comes later are asked for then; a table gone asks nothing', () => {
  const at = table({columns: [{key: 'due', type: 'date', visible: false}, {key: 'count', type: 'number', variant: 'stepper'}], editable: ['due']});
  at.ask();
  at.settle();
  assert.deepEqual(at.asked, []);
  at.one.state.data.columns[0].visible = true;
  at.ask();
  at.settle();
  assert.deepEqual(at.asked, [['sf-input-date']]);
  at.one.state.data.rows = [{id: 3, editable: ['count']}];
  at.ask();
  at.settle();
  assert.deepEqual(at.asked, [['sf-input-date'], ['sf-input-quantity']]);
  const gone = table();
  gone.ask();
  gone.one.isConnected = false;
  gone.settle();
  assert.deepEqual(gone.asked, []);
});

test('every full drawing asks, and one that only moved the window or changed an entry does not', () => {
  const Table = tableClass({});
  for (const [mark, times] of [[null, 1], ['_windowOnly', 0], ['_entryOnly', 0]]) {
    const one = new Table();
    let asked = 0;
    one._askForEditTags = () => { asked += 1; };
    for (const name of ['noteContainerSettings', 'preloadSelectionGlyphs', '_observeResponsiveBox', 'bindRowActionsEvents', 'bindToolbarKeyboard', 'syncGrid', 'bindRowMenu', 'syncListStops', 'fitCellValues',
      'measurePinnedColumns', 'syncWindow', 'markClippedTitles', 'syncRail']) one[name] = () => {};
    one.toggleAttribute = () => {};
    Object.defineProperty(one, 'isKeyedNarrow', {value: false});
    one._layoutUnchanged = !mark;
    if (mark) one[mark] = true;
    one.afterDraw();
    assert.equal(asked, times, mark ?? 'a drawing');
  }
});
