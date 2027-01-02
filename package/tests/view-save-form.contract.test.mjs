import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {handlers, tableClass} from './fixtures/class-harness.mjs';
import {connect, DataView, tick} from './fixtures/view-harness.mjs';

// The window «Сохранить» of the table, a name typed that a view there has. It sent no
// revision, so a view another person had changed meanwhile was written over without a
// word (2026-12-30); and it closed with the press, so a refusal took the name and the
// ticks with it. The real table saves by its form, its events go to the real sf-view.
const Table = tableClass();
const WORDS = JSON.parse(readFileSync(new URL('../src/smart/view/lang/en.json', import.meta.url), 'utf8'));
const pageText = (key) => WORDS.runtime[key.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)];
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const drawn = (template) => JSON.stringify(template, (_key, value) => (typeof value === 'function' ? undefined : value));
const settle = async (turns = 10) => { for (let turn = 0; turn < turns; turn += 1) await tick(); };
const view = (key, label, revision = 'r1') => ({key, label, level: 'personal', ...(revision ? {revision} : {}), query: {sort: [], per_page: 25}, layout: {columns: [{key: 'title'}]}, settings: {filter_fields: ['status']}});

// A host that compares the revision it is given, and takes a write without one.
async function page(list, {conflict = () => ({}), lists = true, applied = () => ({}), shares = null} = {}) {
  const stored = new Map(list.map((one) => [one.key, one]));
  const sent = [];
  const intents = [];
  const reads = [];
  const said = [];
  const opens = [];
  let hold = null;
  let given = 0;
  const host = new DataView();
  connect(host);
  const port = (name) => ({version: '1.19.0', capabilities: ['saved-views', ...(shares ? ['shared-saved-views'] : [])], name, ...(shares ? {describe: async () => ({permissions: shares})} : {}), raise: async (intent, payload) => {
    if (intent === 'query.change') {
      reads.push(payload.reason);
      return {answer: 'applied', sequence: payload.sequence, data: {records: [], columns: [{key: 'title'}], total: 0,
        ...(lists || !given++ ? {saved_views: copy([...stored.values()])} : {}), echo: {sort: [], per_page: 25}}};
    }
    if (!intent.startsWith('view.save')) { if (intent === 'view.open') opens.push(payload.key); return {answer: 'applied'}; }
    sent.push(copy(payload));
    intents.push(intent);
    if (hold) await hold.promise;
    const held = stored.get(payload.key);
    if (held?.revision && payload.revision !== undefined && payload.revision !== held.revision) return {answer: 'conflict', reason: 'stale-revision', ...conflict(held, stored)};
    stored.set(payload.key, {...held, ...copy(payload), ...(held?.revision ? {revision: `${held.revision}+`} : {})});
    return {answer: 'applied', ...applied(stored.get(payload.key))};
  }});
  host.notify = (text) => { if (text) said.push(text); return host; };
  host.setHostPort(port('one'));
  await settle();
  const table = new Table();
  Object.assign(table, {getPortalContainer: () => ({}), hidePortal() {}, stopContextMenuPositions() {}, unbindContextEvent() {}, unbindContextViewport() {},
    setDataState() {}, setColumns() {}, setRows() {}, setSort() {}, matches: () => false, closest: () => host});
  table.setAttribute('filter-templates', 'true');
  table.setFilterFields([{key: 'status', label: 'Status'}]);
  table.setTemplates(Object.fromEntries(list.map((item) => [item.key, copy(item)])));
  Object.defineProperty(host, 'table', {configurable: true, value: table});
  host.table._setSharesViews?.(host._tableSharesViews?.());
  await settle();
  table.onEmit = (verb, detail) => host._onEvent({type: `sf-view-table-${verb}`, detail, target: table, currentTarget: null});
  const draw = () => table.renderFilterFavoritesContextMenu({x: 0, y: 0});
  const one = {host, table, stored, sent, intents, reads, said, opens, port, draw,
    shown: () => [host._givenView, table.state.filter.selectedTemplateKey],
    isOpen: () => table.state.contextMenu?.open === true && table._saveForm !== null,
    open(name) { table.closeContextMenu(false); table.set({contextMenu: {open: true, menu: 'filter-favorites'}}); draw(); if (name) one.type(name); },
    // Typed in the field as drawn; without it the name is the one the window opened with.
    type(name, event = 'input') { handlers(draw(), event, '').find((handler) => /saveInputValue/u.test(String(handler)))({target: {value: name}}); },
    tick(checked) { handlers(draw(), 'change', '').find((handler) => /form\.template_save_for_all/u.test(String(handler)))({target: {checked}}); },
    // The tick «Сохранить для всех» as drawn, whatever the template nests.
    offered: (name = 'template_save_for_all') => drawn(draw()).includes(name),
    // «Сохранить» itself, over what the list brought last.
    async save(key) { table.setTemplates(Object.fromEntries(host.savedViews.map((item) => [item.key, item]))); table.dispatchFilterTemplateSave(key); await settle(); },
    press() {
      const real = globalThis.FormData;
      globalThis.FormData = class { * [Symbol.iterator]() { yield ['template_name', table.state.saveInputValue]; if (table._saveForm?.template_default) yield ['template_default', '1']; if (one.offered() && table._saveForm?.template_save_for_all) yield ['template_save_for_all', '1']; } };
      try { table.refs.templateForm = {value: {}}; return table.saveFilterTemplate(); } finally { globalThis.FormData = real; }
    },
    hold() { hold = {}; hold.promise = new Promise((done) => { hold.done = done; }); },
    async release() { hold?.done(); hold = null; await settle(); }};
  return one;
}
const theirs = (one, key, over = {}) => one.stored.set(key, {...one.stored.get(key), revision: 'r2', settings: {filter_fields: ['theirs']}, ...over});
const NEW_NAME = '{"key":"NEW","label":"Next","query":{"sort":[],"per_page":25},"roles":{},"layout":{"columns":[{"key":"title"}]},"settings":{"filter_fields":[]}}';
const NO_REVISION = '{"key":"b","label":"Mine","query":{"sort":[],"per_page":25},"roles":{},"layout":{"columns":[{"key":"title"}]},"settings":{"filter_fields":[]}}';
const LIST = () => [view('a', 'All'), view('b', 'Mine')];
const TEAM = () => LIST().map((one) => ({...one, level: 'shared'}));

test('under the name of a view there the form sends its revision; saved, the window closes', async () => {
  const one = await page(LIST());
  one.open('Mine');
  one.press();
  await settle();
  assert.deepEqual([one.sent[0].key, one.sent[0].revision], ['b', 'r1']);
  assert.equal(one.isOpen(), false);
  assert.deepEqual(one.said, []);
});

test('a view changed elsewhere is not written over: the form stays as filled in, and the next press goes over the new revision', async () => {
  for (const [name, conflict, lists] of [['said bare', () => ({}), true], ['with its revision', (held) => ({current_revision: held.revision}), true],
    ['with the list', (_held, stored) => ({data: {saved_views: copy([...stored.values()])}}), true], ['with its revision, no list read', (held) => ({current_revision: held.revision}), false]]) {
    for (const key of ['a', 'b']) {
      const one = await page(TEAM(), {conflict, lists, shares: {share_views: true}});
      const label = one.stored.get(key).label;
      theirs(one, key);
      const held = copy(one.stored.get(key));
      one.open(label);
      one.tick(true);
      one.press();
      await settle();
      const why = `${name}, ${key}`;
      assert.deepEqual(one.stored.get(key), held, why);
      assert.equal(one.said.length, 1, why);
      assert.equal(one.isOpen(), true, why);
      assert.deepEqual([one.table.state.saveInputValue, one.table._saveForm.template_save_for_all, one.table._saveForm.saving], [label, true, false], why);
      if (lists) assert.deepEqual(copy(one.host.savedViews.find((item) => item.key === key).settings), {filter_fields: ['theirs']}, 'what it holds now is on the page');
      one.press();
      await settle();
      assert.deepEqual(one.sent.map((payload) => payload.revision), ['r1', 'r2'], why);
      assert.equal(one.isOpen(), false, why);
    }
  }
});

test('changed once more before the next press: told again, not written over', async () => {
  const one = await page(LIST(), {lists: false, conflict: (held) => ({current_revision: held.revision})});
  theirs(one, 'b');
  one.open('Mine');
  one.press();
  await settle();
  theirs(one, 'b', {revision: 'r3'});
  one.press();
  await settle();
  assert.equal(one.stored.get('b').revision, 'r3');
  assert.equal(one.said.length, 2);
  one.press();
  await settle();
  assert.deepEqual(one.sent.map((payload) => payload.revision), ['r1', 'r2', 'r3']);
});

test('the view on screen goes over the revision it was opened at, not one the list brought since', async () => {
  const one = await page(LIST());
  theirs(one, 'a');
  await one.host.refresh('refresh');
  await settle();
  assert.equal(one.host.savedViews[0].revision, 'r2');
  one.open('All');
  one.press();
  await settle();
  assert.equal(one.sent[0].revision, 'r1');
  assert.equal(one.said.length, 1);
});

test('while the answer is on its way a second press sends nothing, and the button says so', async () => {
  const one = await page(LIST());
  const busy = () => { const {strings, values} = one.draw(); return values[strings.findIndex((text) => /\?loading=$/u.test(text))]; };
  one.open('Mine');
  assert.equal(busy(), false);
  one.hold();
  one.press();
  assert.equal(busy(), true);
  one.press();
  one.table.set({saveInputValue: 'Other'});
  one.press();
  await settle();
  assert.equal(one.sent.length, 1);
  // Closed and opened again: the same name is still on its way, and the answer
  // closes nothing that was opened since.
  one.open('Mine');
  one.press();
  assert.equal(one.sent.length, 1);
  assert.equal(busy(), true);
  await one.release();
  assert.equal(one.isOpen(), true);
  assert.equal(busy(), false);
});

test('closed while it waits, refused after that: said, and nothing opens or closes', async () => {
  const one = await page(LIST());
  theirs(one, 'b');
  one.open('Mine');
  one.hold();
  one.press();
  await settle();
  one.table.closeContextMenu(false);
  await one.release();
  assert.equal(one.isOpen(), false);
  assert.equal(one.said.length, 1);
  assert.equal(one.stored.get('b').revision, 'r2');
});

test('the list is left while it waits: the window goes with it, the answer touches nothing of the new list', async () => {
  const one = await page(LIST());
  theirs(one, 'b');
  one.open('Mine');
  one.hold();
  one.press();
  await settle();
  one.host.setHostPort(one.port('two'));
  await settle();
  assert.equal(one.isOpen(), false);
  one.open('Mine');
  const form = one.table._saveForm;
  await one.release();
  assert.equal(one.table._saveForm, form);
  assert.equal(one.said.length, 0);
  one.press();
  await settle();
  assert.equal(one.sent.length, 2, 'a save of the new list is not held by the old one');
});

test('refused or unavailable: the form stays; a list read meanwhile does not take the name typed', async () => {
  for (const answer of [{answer: 'refused', message: 'No.'}, {answer: 'unavailable'}, new Error('gone')]) {
    const one = await page(LIST(), {shares: {share_views: true}});
    const {raise} = one.host.hostPort;
    one.host.hostPort.raise = (intent, payload) => { if (!intent.startsWith('view.save')) return raise(intent, payload); if (answer instanceof Error) throw answer; return answer; };
    one.open('Next');
    one.tick(true);
    one.press();
    await settle();
    one.table.setTemplates({a: view('a', 'All', 'r9')});
    one.table.selectFilterTemplate('b');
    assert.equal(one.isOpen(), true);
    assert.deepEqual([one.table.state.saveInputValue, one.table._saveForm.template_save_for_all, one.table._saveForm.saving], ['Next', true, false]);
  }
});

test('a press on the message or on a question of the host leaves the form; a press on the page closes it', async () => {
  const one = await page(LIST());
  one.open('Mine');
  one.table.isContextMenuEvent = () => false;
  const press = (found) => one.table.contextEvent({composedPath: () => [{matches: (selector) => selector.includes(found)}, {}]});
  press('.sf-notifications');
  press('[role="dialog"]');
  assert.equal(one.isOpen(), true);
  press('nothing of these');
  assert.equal(one.isOpen(), false);
});

test('saved twice in a row, the list not read after the first: over the revision the answer names, else over the last one known, never without one', async () => {
  for (const key of ['a', 'b']) {
    const one = await page(LIST(), {lists: false, applied: (held) => ({revision: held.revision})});
    for (let time = 0; time < 2; time += 1) { one.open(one.stored.get(key).label); one.press(); await settle(); }
    await one.save(key);
    assert.deepEqual([one.sent.map((payload) => payload.revision), one.said, one.isOpen()], [['r1', 'r1+', 'r1++'], [], false], `named, ${key}`);
    for (const press of ['form', 'save']) {
      const bare = await page(LIST(), {lists: false, conflict: (held) => ({current_revision: held.revision})});
      await bare.save(key);
      theirs(bare, key);
      const held = copy(bare.stored.get(key));
      if (press === 'form') { bare.open(held.label); bare.press(); await settle(); } else await bare.save(key);
      assert.deepEqual([bare.sent.map((payload) => payload.revision), bare.said.length], [['r1', 'r1'], 1], `not named, ${key}, ${press}`);
      assert.deepEqual(bare.stored.get(key), held, `${key}, ${press}: another person's change is there`);
    }
  }
});

test('a host that gives neither the views nor the revision: told once, then saved', async () => {
  const one = await page(LIST(), {lists: false});
  theirs(one, 'b');
  one.open('Mine');
  one.press();
  await settle();
  assert.deepEqual([one.said.length, one.stored.get('b').settings], [1, {filter_fields: ['theirs']}]);
  one.press();
  await settle();
  assert.deepEqual([one.sent.map((payload) => payload.revision), one.isOpen()], [['r1', undefined], false]);
});

test('what the host keeps in the settings of the view and the form does not know goes back', async () => {
  const kept = {filter_fields: ['status'], x_host: {a: 1}, widths: {title: 200}};
  const one = await page([view('a', 'All'), {...view('b', 'Mine'), settings: kept}]);
  one.open('Mine');
  one.press();
  await settle();
  assert.deepEqual(one.sent[0].settings, {...kept, filter_fields: []}, 'the fields of the filter are those on screen');
  one.open('Next');
  one.press();
  await settle();
  assert.deepEqual(one.sent[1].settings, {filter_fields: []}, 'a new one takes nothing from another');
});

test('the refusal names the view and the next press, by the words of the button; only of another person\'s change', async () => {
  const words = pageText('noticeViewChanged').replace('{name}', 'Mine').replace('{apply}', 'Apply');
  const plain = [pageText('noticeConflict'), pageText('noticeStaleRevision')];
  const all = (_held, stored) => ({data: {saved_views: copy([...stored.values()])}});
  const cases = [['stale', () => ({}), true], ['a revision', (held) => ({reason: '', current_revision: held.revision}), true], ['the list', all, true],
    ['no reason and no revision', () => ({reason: ''}), false], ['the same revision', () => ({current_revision: 'r1'}), false],
    ['another reason', (held) => ({reason: 'name-taken', current_revision: held.revision}), false],
    ['gone', (_held, stored) => ({data: {saved_views: copy([...stored.values()].filter((item) => item.key !== 'b'))}}), false]];
  for (const [name, conflict, theirsIs] of cases) {
    const one = await page(LIST(), {conflict});
    one.table.text = (key) => (key === 'applyText' ? 'Apply' : key);
    theirs(one, 'b');
    one.open('Mine');
    one.press();
    await settle();
    assert.equal(one.said.length, 1, name);
    if (theirsIs) assert.equal(one.said[0], words, name);
    else assert.ok(plain.includes(one.said[0]), `${name}: ${one.said[0]}`);
  }
  // The host's own sentence wins; a window closed meanwhile has no next press.
  const own = await page(LIST(), {conflict: () => ({message: 'Занято'})});
  theirs(own, 'b');
  own.open('Mine');
  own.press();
  await settle();
  assert.deepEqual(own.said, ['Занято']);
  const closed = await page(LIST());
  theirs(closed, 'b');
  closed.open('Mine');
  closed.hold();
  closed.press();
  closed.table.closeContextMenu(false);
  await closed.release();
  assert.ok(plain.includes(closed.said[0]));
});

test('«Сохранить» goes over the revision the view was opened at: refused, told in the words as before, then saved', async () => {
  for (const [name, options] of [['the list is read', {}], ['its revision named', {conflict: (held) => ({current_revision: held.revision})}]]) {
    const one = await page(LIST(), options);
    theirs(one, 'a');
    const held = copy(one.stored.get('a'));
    await one.host.refresh('refresh');
    await settle();
    assert.equal(one.host.savedViews[0].revision, 'r2');
    await one.save('a');
    assert.deepEqual([one.sent[0].revision, one.stored.get('a')], ['r1', held], name);
    assert.deepEqual(one.said, [pageText('noticeStaleRevision')], name);
    await one.save('a');
    assert.deepEqual([one.sent[1].revision, one.said.length, one.stored.get('a').revision], ['r2', 1, 'r2+'], name);
  }
});

test('one\'s own save moves the revision on; another change after it is a conflict again', async () => {
  for (const options of [{}, {applied: (held) => ({revision: held.revision})}, {applied: (held) => ({data: {revision: held.revision}})}]) {
    const one = await page(LIST(), options);
    await one.save('a');
    await one.save('a');
    assert.deepEqual([one.sent.map((payload) => payload.revision), one.said], [['r1', 'r1+'], []]);
    theirs(one, 'a', {revision: 'r9'});
    await one.host.refresh('refresh');
    await settle();
    await one.save('a');
    assert.deepEqual([one.sent[2].revision, one.said.length, one.stored.get('a').revision], ['r1++', 1, 'r9'], JSON.stringify(options));
  }
});

test('a conflict that names nothing, and the list read after it: the next «Сохранить» goes over what it brought', async () => {
  const one = await page(LIST());
  theirs(one, 'a');
  await one.save('a');
  await one.save('a');
  assert.deepEqual([one.sent.map((payload) => payload.revision), one.said.length], [['r1', 'r2'], 1]);
  const bare = await page(LIST(), {lists: false});
  theirs(bare, 'a');
  await bare.save('a');
  await bare.save('a');
  assert.deepEqual([bare.sent.map((payload) => payload.revision), bare.said.length], [['r1', undefined], 1]);
});

test('«Сохранить для всех»: offered by the right and the capability, and then it is a view for everyone', async () => {
  for (const [shares, offered] of [[null, false], [{}, false], [{shared_settings: true}, true], [{share_views: true}, true]]) {
    const one = await page(LIST(), {shares});
    one.open('Next');
    assert.equal(one.offered(), offered, JSON.stringify(shares));
    assert.equal(one.offered('template_default'), false, 'the port has no word for the view a list opens with');
  }
  const one = await page(LIST(), {shares: {shared_settings: true}});
  one.open('Next');
  one.tick(true);
  one.press();
  await settle();
  assert.deepEqual([one.intents, one.sent[0].target], [['view.save_shared'], 'shared']);
  // Opened again on a view for everyone the tick is not set: a new name stays one's own.
  one.table.getSelectedFilterTemplate = () => ({key: 'a', label: 'All', data: {template_save_for_all: '1'}});
  one.open('Third');
  delete one.table.getSelectedFilterTemplate;
  assert.equal(one.table._saveForm.template_save_for_all, false);
  one.press();
  await settle();
  assert.deepEqual([one.intents[1], Object.hasOwn(one.sent[1], 'target')], ['view.save', false]);
  assert.equal(JSON.stringify({...one.sent[1], key: 'NEW', label: 'Next'}), NEW_NAME, 'the bytes of one\'s own');
  // Under the name of a view for everyone there: over its revision too.
  one.stored.get('b').level = 'shared';
  await one.host.refresh('refresh');
  await settle();
  one.table.setTemplates(Object.fromEntries(one.host.savedViews.map((item) => [item.key, item])));
  theirs(one, 'b');
  one.open('Mine');
  one.tick(true);
  one.press();
  await settle();
  assert.deepEqual([one.intents[2], one.sent[2].revision, one.isOpen(), one.table._saveForm.template_save_for_all], ['view.save_shared', 'r1', true, true]);
});

test('without the tick the name of a view for everyone, or of a system one, is a view of one\'s own beside it', async () => {
  for (const level of ['shared', 'all', 'system', 'package']) {
    const team = {...view('t', 'Team', 'r5'), level, settings: {filter_fields: ['status'], x_host: 1}};
    for (const lists of [true, false]) {
      const one = await page([view('a', 'All'), team], {lists, shares: {share_views: true}});
      one.open('Team');
      one.press();
      await settle();
      const why = `${level}, ${lists ? 'listed' : 'not listed'}`;
      const [mine] = one.sent;
      assert.match(mine.key, /^filter_template_\d+$/u, why);
      assert.deepEqual([one.intents[0], mine.revision, one.isOpen(), one.said], ['view.save', undefined, false, []], why);
      assert.deepEqual(one.stored.get('t'), team, `${why}: everyone\'s stays`);
      assert.equal(JSON.stringify({...mine, key: 'NEW', label: 'Next'}), NEW_NAME, `${why}: a new view of one\'s own`);
      // Once more: one's own, not a third one.
      one.stored.get(mine.key).level = 'personal';
      if (lists) { await one.host.refresh('refresh'); await settle(); one.table.setTemplates(Object.fromEntries(one.host.savedViews.map((item) => [item.key, item]))); }
      one.open('Team');
      one.press();
      await settle();
      assert.equal(one.sent[1].key, mine.key, why);
      assert.deepEqual([one.stored.size, one.said], [3, []], why);
      // With the tick, one's own of that name there too: for everyone beside it, and over no other view of everyone.
      one.open('Team');
      one.tick(true);
      one.press();
      await settle();
      assert.equal(one.intents[2], 'view.save_shared', why);
      // A host that does not list one's own: only everyone's is known here, and it is the one on screen.
      if (!lists && ['shared', 'all'].includes(level)) { assert.deepEqual([one.sent[2].key, one.sent[2].revision], ['t', 'r5'], why); continue; }
      assert.ok(!['t', mine.key].includes(one.sent[2].key), `${why}: a key of its own`);
      assert.deepEqual([one.sent[2].label, one.sent[2].revision, one.stored.get('t')], [['shared', 'all'].includes(level) ? 'Team 2' : 'Team', undefined, team], why);
    }
  }
});

test('one\'s own of the same name is the one written, wherever it stands; a view without a level as before', async () => {
  const one = await page([{...view('t', 'Team'), level: 'shared'}, view('m', 'Team', 'r7')]);
  one.open('Team');
  one.press();
  await settle();
  assert.deepEqual([one.sent[0].key, one.sent[0].revision], ['m', 'r7']);
  const plain = view('p', 'Plain');
  delete plain.level;
  const old = await page([plain]);
  old.open('Plain');
  old.press();
  await settle();
  assert.equal(old.sent[0].key, 'p');
});

test('the name left as the window brought it is a free one with a number; typed, be it the same, it is the view of that name', async () => {
  for (const level of ['shared', 'all', 'system', 'package']) {
    for (const [how, act, over] of [['left', () => {}, false], ['a change without another name', (one) => one.type('Team', 'change'), false],
      ['typed again', (one) => { one.type(''); one.type('Team'); }, true], ['changed', (one) => { one.type('m', 'change'); one.type('Team', 'change'); }, true]]) {
      const one = await page([{...view('t', 'Team', 'r5'), level}, view('m', 'team ', 'r7'), view('n', 'Other')], {shares: {share_views: true}});
      const was = copy([...one.stored.values()]);
      one.table.selectFilterTemplate('t');
      one.host.query = {...one.host.query, per_page: 50};
      one.open();
      assert.equal(one.table.state.saveInputValue, 'Team');
      act(one);
      one.press();
      await settle();
      const why = `${level}, ${how}`;
      assert.deepEqual([one.intents, one.sent[0].label, one.sent[0].revision, one.sent[0].key === 'm', one.isOpen(), one.said],
        [['view.save'], over ? 'Team' : 'Team 2', over ? 'r7' : undefined, over, false, []], why);
      if (!over) assert.deepEqual(copy([...one.stored.values()]).slice(0, 3), was, why);
    }
  }
});

test('the window over one\'s own view, its name left, writes that view; this very view there already is opened', async () => {
  const own = await page([view('m', 'Mine', 'r7'), {...view('t', 'Mine'), level: 'shared'}], {shares: {share_views: true}});
  own.table.selectFilterTemplate('m');
  own.open();
  own.press();
  await settle();
  assert.deepEqual([own.sent[0].key, own.sent[0].label, own.sent[0].revision], ['m', 'Mine', 'r7']);
  const same = await page([{...view('t', 'Team'), level: 'shared'}, {...view('m', 'Team', 'r7'), settings: {filter_fields: []}}], {shares: {share_views: true}});
  same.table.selectFilterTemplate('t');
  same.open();
  same.press();
  await settle();
  assert.deepEqual([same.sent, same.host._givenView, same.isOpen(), same.said], [[], 'm', false, []]);
});

test('with the tick a view for everyone is written by its name where one\'s own has it not, or while it is on screen', async () => {
  const team = () => ({...view('t', 'Team', 'r5'), level: 'shared'});
  for (const [name, list, typed, shown] of [['no other', [view('a', 'All'), team()], ' team ', 'a'], ['on screen', [team(), view('m', 'Team')], 'Team', 't']]) {
    const one = await page(list, {shares: {share_views: true}});
    one.table.selectFilterTemplate(shown);
    one.open(typed);
    one.tick(true);
    one.press();
    await settle();
    assert.deepEqual([one.intents, one.sent[0].key, one.sent[0].revision], [['view.save_shared'], 't', 'r5'], name);
  }
});

test('with the tick the name of one\'s own view is a view for everyone beside it; one\'s own stays', async () => {
  const one = await page(LIST(), {shares: {shared_settings: true}});
  const own = copy(one.stored.get('b'));
  one.open('Mine');
  one.tick(true);
  one.press();
  await settle();
  assert.match(one.sent[0].key, /^filter_template_\d+$/u);
  assert.deepEqual([one.intents, one.sent[0].target, one.sent[0].revision, one.isOpen(), one.said], [['view.save_shared'], 'shared', undefined, false, []]);
  assert.deepEqual(one.stored.get('b'), own);
});

// «Сохранить» of the table itself. A system view: «Only personal and shared views can be written» was thrown, nothing said.
test('«Сохранить» on a system view, or on one for everyone without the right, saves one\'s own beside it', async () => {
  const kept = {filter_fields: ['status'], x_host: {a: 1}};
  for (const [level, shares] of [['system', {share_views: true}], ['package', null], ['shared', null], ['all', {}]]) {
    for (const lists of [true, false]) {
      const team = {...view('t', 'Team', 'r5'), level, roles: {editors: ['write']}, settings: kept, query: {sort: [], per_page: 25, dataview_id: 'board'}};
      const one = await page([team], {lists, shares});
      await one.save('t');
      const why = `${level}, ${lists ? 'listed' : 'not listed'}`;
      const [mine] = one.sent;
      assert.deepEqual([one.intents, one.said, one.stored.get('t')], [['view.save'], [], team], why);
      assert.match(mine.key, /^view-/u, why);
      assert.deepEqual([mine.label, mine.revision, mine.roles, mine.settings.x_host, mine.query.dataview_id], ['Team', undefined, team.roles, {a: 1}, 'board'], why);
      one.stored.get(mine.key).level = 'personal';
      if (lists) { await one.host.refresh('refresh'); await settle(); }
      await one.save('t');
      // Listed, it is this very view: opened, not written. Not known to be there, the same one again.
      assert.deepEqual([one.sent[1]?.key, one.stored.size, one.said], [lists ? undefined : mine.key, 2, []], why);
      if (!lists) continue;
      const was = copy(one.stored.get(mine.key));
      one.host.query = {...one.host.query, per_page: 50};
      await one.save('t');
      assert.deepEqual([one.sent[1].label, one.sent[1].revision, one.stored.get(mine.key)], ['Team 2', undefined, was], `${why}: changed, one more`);
    }
  }
});

test('«Сохранить» on a view for everyone with the right, or where the host does not say, is as it was', async () => {
  for (const shares of [{share_views: true}, undefined]) {
    const one = await page([{...view('t', 'Team', 'r5'), level: 'shared'}], {shares: shares ?? {share_views: true}});
    if (!shares) { delete one.host.hostPort.describe; one.host._rightsPort = null; }
    await one.save('t');
    assert.deepEqual([one.intents, one.sent[0].key, one.sent[0].revision], [['view.save_shared'], 't', 'r5'], JSON.stringify(shares));
  }
});

test('a new name of a system view is refused by the host in words, not thrown', async () => {
  const one = await page([{...view('t', 'Team', 'r5'), level: 'system'}]);
  const {raise} = one.host.hostPort;
  one.host.hostPort.raise = (intent, payload) => (intent === 'view.save' ? {answer: 'refused', reason: 'forbidden'} : raise(intent, payload));
  one.table.setTemplates({t: {...view('t', 'Team', 'r5'), level: 'system'}});
  one.table.saveFilterTemplatePatch('t', {label: 'Другое'});
  await settle();
  assert.equal(one.said.length, 1);
});

test('saved under another view, by the form or beside, the list goes over to it; refused, or left meanwhile, it does not', async () => {
  const system = () => [{...view('t', 'Team'), level: 'system'}, view('o', 'Other')];
  const form = (name, ticked) => async (one) => { one.open(name); if (ticked) one.tick(true); one.press(); await settle(); };
  for (const [name, list, act] of [['a system view', system, (one) => one.save('t')], ['the form, its name', system, form('Team')], ['the form, a new name', system, form('New')], ['the form, for everyone', system, form('Other', true)]]) {
    const start = async () => { const one = await page(list(), {shares: {share_views: true}}); one.table.selectFilterTemplate('t'); one.reads.length = 0; return one; };
    const one = await start();
    await act(one);
    const [{key}] = one.sent;
    assert.ok(!['t', 'o'].includes(key), name);
    assert.deepEqual([one.shown(), one.opens, one.reads, one.said], [[key, key], [key], ['refresh'], []], name);
    assert.equal(one.host._openedLook.key, key, name);

    const refused = await start();
    const port = refused.host.hostPort;
    const {raise} = port;
    port.raise = (intent, payload) => (intent.startsWith('view.save') ? {answer: 'refused', reason: 'forbidden'} : raise(intent, payload));
    await act(refused);
    assert.deepEqual([refused.shown(), refused.opens], [['t', 't'], []], `${name}: refused`);

    const left = await start();
    left.hold();
    await act(left);
    left.table.selectFilterTemplate('o');
    left.host._openTemplate({key: 'o'});
    await settle();
    await left.release();
    assert.deepEqual([left.shown()[1], left.opens], ['o', ['o']], `${name}: left meanwhile`);
  }
});

test('the rights are asked for once, of a host that shares views, and not for a list with its own head', async () => {
  let asked = 0;
  const one = await page(LIST());
  const port = (capabilities) => ({...one.port('two'), capabilities, describe: () => { asked += 1; return {permissions: {share_views: true}}; }});
  one.host.hostPort = port(['saved-views']);
  assert.equal(one.host._tableSharesViews(), false);
  assert.equal(asked, 0);
  one.host.hostPort = port(['saved-views', 'shared-saved-views']);
  one.host._tableSharesViews();
  await settle();
  assert.equal(one.host._tableSharesViews(), true);
  assert.equal(asked, 1);
  one.host.setAttribute('head', 'list');
  assert.equal(one.host._tableSharesViews(), false);
  // The table on its own keeps its tick.
  const table = new Table();
  assert.equal(table._sharesViews, undefined);
  const own = drawn(table.renderFilterFavoritesContextMenu({x: 0, y: 0}));
  assert.ok(own.includes('template_default') && own.includes('template_save_for_all'), 'the page reads both');
});

// The requests as 27d0496d sent them, to the byte.
test('a new name, and a host without revisions, are sent what they were', async () => {
  const bytes = (payload) => JSON.stringify(payload).replace(/filter_template_\d+/u, 'NEW');
  const fresh = await page(LIST());
  fresh.open('Next');
  fresh.press();
  await settle();
  assert.equal(bytes(fresh.sent[0]), NEW_NAME);
  const plain = await page([view('a', 'All', null), view('b', 'Mine', null)]);
  plain.open('Mine');
  plain.press();
  await settle();
  assert.equal(bytes(plain.sent[0]), NO_REVISION);
  assert.equal(plain.isOpen(), false);
});

test('a table on its own closes the window with the press, as before', () => {
  const table = new Table();
  Object.assign(table, {getPortalContainer: () => ({}), hidePortal() {}, stopContextMenuPositions() {}, unbindContextEvent() {}, unbindContextViewport() {}});
  table.set({contextMenu: {open: true, menu: 'filter-favorites'}, saveInputValue: 'X'});
  const real = globalThis.FormData;
  globalThis.FormData = class { * [Symbol.iterator]() { yield ['template_name', 'X']; } };
  try { table.refs.templateForm = {value: {}}; table.saveFilterTemplate(); } finally { globalThis.FormData = real; }
  assert.equal(table.state.contextMenu.open, false);
});
