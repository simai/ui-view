import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {list, settle as ticks} from './fixtures/marked-list.mjs';

// The owner's remarks went red on 6226679b: the first press on a kind in the list head
// names the view on screen in the query, that was taken for another view, and
// switchLayout() broke off half way: no cards, no board, no request. The real head
// presses here; a bare switchLayout() names nothing and did not show it.
const source = readFileSync(new URL('../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, 'const menuOpen = null;');
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const KINDS = ['table', 'cards', 'board', 'calendar'];
const VIEWS = [{key: 'all', label: 'Все', default: true}, {key: 'mine', label: 'Мои'}];

// The rows are seated over a frame: what the kind had is back after it.
const settle = async () => { await ticks(); await new Promise((done) => { setTimeout(done, 40); }); await ticks(); };

async function opened({views = VIEWS, ...options} = {}) {
  // The real cards stand by; the list opens as a table.
  const one = await list({kind: 'cards', ...options});
  const {host} = one;
  host.removeAttribute('layout');
  host._kindChosen = false;
  host.canDrawLayout = (kind) => KINDS.includes(kind);
  host.savedViews = views;
  const head = new ListHead(host, {text: (key) => key, raise: (intent, payload) => host._raise(intent, payload)});
  head.render = () => {};
  head.description = {fields: [], layouts: KINDS};
  host._head = head;
  const asked = [];
  const raise = host.hostPort.raise;
  host.hostPort.raise = (intent, payload) => { if (intent === 'query.change') asked.push(payload.query); return raise(intent, payload); };
  await settle();
  assert.equal(host.layoutKind, 'table', 'the scene: a table');
  const press = async (kind) => {
    asked.length = 0;
    head._setKind(kind);
    // The view makes its table anew for each switch: it holds no rows of before.
    one.table._sfViewGiven = undefined;
    await settle();
  };
  const shows = (kind) => {
    assert.deepEqual([host.layoutKind, asked.at(-1)?.view?.type], [kind, kind], `${kind} is on screen and asked for`);
    if (kind === 'cards') assert.equal(one.cards.records.length, host.records.length, 'the cards have the records');
  };
  return {...one, head, asked, press, shows, bulk: () => one.store.asked.filter(([intent]) => intent.startsWith('bulk.'))};
}
const marked = (host) => [...host.markedIds].map(String);

for (const [named, views] of [['the head names the view', VIEWS], ['no view has a name', []]]) for (const marks of [[], ['1', '2']]) for (const kind of ['cards', 'board', 'calendar']) {
  test(`first switch to ${kind}, ${marks.length} marked, ${named}: it is drawn, and back on the table its marks stand`, async () => {
    const one = await opened({views});
    if (marks.length) await one.mark(marks);
    await one.press(kind);
    one.shows(kind);
    assert.equal(one.host.query.view.id, views.length ? 'all' : null);
    assert.deepEqual(marked(one.host), []);
    await one.press('table');
    one.shows('table');
    assert.deepEqual(marked(one.host), marks);
  });
}
test('VL-35: two rows, the first switch, a card marked there: each kind has its own marks again, over and back', async () => {
  const one = await opened();
  await one.mark(['1', '2']);
  await one.press('cards');
  one.cards._setSelected('3', true);
  await settle();
  for (const [kind, own] of [['table', ['1', '2']], ['cards', ['3']], ['table', ['1', '2']]]) {
    await one.press(kind);
    one.shows(kind);
    assert.deepEqual([marked(one.host), one.host._bulkBar.getAttribute('count')], [own, String(own.length)]);
  }
  assert.deepEqual([...one.table.getSelectedRecordIds()].map(String), ['1', '2'], 'the boxes of the table');
});
test('no head at all: the page switches the kind, and the marks come back', async () => {
  const one = await opened();
  one.host._head = null;
  await one.mark(['1', '2']);
  one.host.switchLayout('cards');
  await settle();
  assert.deepEqual([one.host.layoutKind, marked(one.host)], ['cards', []]);
  one.host.switchLayout('table');
  await settle();
  assert.deepEqual(marked(one.host), ['1', '2']);
});
for (const kind of ['cards', 'board']) test(`a list whose default view is kept as ${kind} opens in it`, async () => {
  const one = await opened();
  one.host.savedViews = [{...VIEWS[0], settings: {layout: kind}}];
  Object.assign(one.host, {_storedLayoutDone: false, _pageLayout: null});
  one.asked.length = 0;
  one.host._openStoredLayout();
  await settle();
  one.shows(kind);
  assert.equal(one.host.query.view.id, 'all');
});
test('«for all» of the table and the first switch: not the cards\' own, back with the table and sent with its number', async () => {
  const one = await opened({total: 60});
  await one.mark(one.page);
  one.host._setBulkForAll(true);
  await settle();
  await one.press('cards');
  one.shows('cards');
  assert.equal(one.pagination.actionForAll, false);
  await one.press('table');
  one.shows('table');
  assert.equal(one.pagination.actionForAll, true);
  await one.host._onBulkBarAction({detail: {id: 'archive', scope: 'all'}});
  await settle();
  assert.deepEqual(one.bulk().map(([intent, payload]) => [intent, payload.confirmed_total ?? payload.total]), [['bulk.apply_under_filter', 60]]);
});
for (const [what, act] of [
  ['another filter', (one) => one.read({filters: {status: ['b']}}, 'filter')],
  ['another saved view', async (one) => { one.head._openSavedView('mine'); await settle(); }],
]) test(`the first switch, then ${what}: nothing is marked in any kind, every kind is drawn`, async () => {
  const one = await opened({total: 60});
  await one.mark(['1', '2']);
  await one.press('cards');
  one.cards._setSelected('3', true);
  await settle();
  assert.deepEqual(marked(one.host), ['3'], 'the scene: a card is marked');
  await act(one);
  assert.deepEqual([one.host.layoutKind, marked(one.host), [...one.cards.selected]], ['cards', [], []]);
  for (const kind of ['table', 'board', 'cards']) {
    await one.press(kind);
    one.shows(kind);
    assert.deepEqual(marked(one.host), []);
  }
});
test('another query written with no question, then the kind pressed: the choice ends and the kind is drawn', async () => {
  const one = await opened();
  await one.mark(['1', '2']);
  one.host.query = {...one.host.query, filters: {status: ['b']}};
  await one.press('cards');
  one.shows('cards');
  await one.press('table');
  assert.deepEqual(marked(one.host), []);
});
for (const [what, echo] of [['the view', {view: {id: 'all', type: 'table'}}], ['the saved filter', {saved_filter: 'f-1'}], ['both', {view: {id: 'all', type: 'table'}, saved_filter: 'f-1'}]]) {
  test(`the host's answer names ${what}, or leaves the name out: the marks and «for all» stay`, async () => {
    const one = await opened({total: 60});
    const {host} = one;
    await one.mark(one.page);
    host._setBulkForAll(true);
    await settle();
    const answer = (more) => { host.applyProjection({records: host.records, total: 60, echo: {filters: {}, search: '', sort: [], page: 1, per_page: 20, ...more}}); return settle(); };
    await answer(echo);
    assert.deepEqual([marked(host).length, one.pagination.actionForAll], [20, true]);
    await answer({view: {type: 'table'}, saved_filter: null});
    assert.deepEqual([marked(host).length, one.pagination.actionForAll], [20, true]);
  });
}
test('the host\'s answer is of another view, or of another filter: nothing marked goes over to it', async () => {
  for (const more of [{view: {id: 'mine', type: 'table'}}, {filters: {status: ['b']}}]) {
    const one = await opened();
    one.host.changeQuery({view: {id: 'all', type: 'table'}}, 'view-switch');
    await settle();
    await one.mark(['1', '2']);
    one.host.applyProjection({records: one.host.records, total: 22, echo: {filters: {}, search: '', sort: [], page: 1, per_page: 20, ...more}});
    await settle();
    assert.deepEqual(marked(one.host), []);
  }
});
test('an order, the fields and the page size of the host\'s settings leave the marks', async () => {
  const one = await opened();
  await one.mark(['1', '2']);
  one.host.applyProjection({records: one.host.records, total: 22, echo: {filters: {}, filters_chosen: ['status'], search: '', sort: [{key: 'title', direction: 'desc'}], page: 1, per_page: 50}});
  await settle();
  assert.deepEqual(marked(one.host), ['1', '2']);
});

// The desk on 47f68016 (N1): rows marked while view.open is on its way. The view on screen
// has no name yet; the one in the answer of view.open is another view's.
const PAGE = {filters: {}, search: '', sort: [], page: 1, per_page: 20};
for (const [who, open] of [['the page', (one) => one.host.openView('mine')], ['the head', (one) => one.head._openSavedView('mine')]]) {
  for (const answer of ['its rows and its name', 'its rows without a name', 'nothing, the list is read after it']) for (const all of [false, true]) {
    test(`N1: ${who} opens a view, ${all ? '«for all» chosen' : 'two rows marked'} before the answer brings ${answer}: nothing goes over to it`, async () => {
      const one = await opened({total: 60});
      const {host} = one;
      host.hostPort.capabilities = [...host.hostPort.capabilities, 'saved-views'];
      const offers = host.hostOffers.bind(host);
      host.hostOffers = (name) => name === 'saved-views' || offers(name);
      let go;
      const gate = new Promise((done) => { go = done; });
      const raise = host.hostPort.raise;
      let mine = false;
      host.hostPort.raise = async (intent, payload) => {
        if (intent === 'view.open') {
          await gate;
          mine = true;
          const rows = {records: one.host.records, total: 60, total_exact: true};
          return {answer: 'applied', ...(answer.startsWith('nothing') ? {} : {data: {...rows, ...(answer.endsWith('its name') ? {echo: {...PAGE, view: {id: 'mine', type: 'table'}}} : {})}})};
        }
        const said = await raise(intent, payload);
        // The host names the view it shows with every list from here on.
        return mine && intent === 'query.change' ? {...said, data: {...said.data, echo: {...PAGE, view: {id: 'mine', type: 'table'}}}} : said;
      };
      open(one);
      await settle();
      // The head has named the view asked for: the first mark ends at once with the old
      // name. Marked again, it stands until the answer.
      if (who === 'the head') { await one.mark(['3']); await settle(); }
      await one.mark(all ? one.page : ['3', '4']);
      if (all) host._setBulkForAll(true);
      await settle();
      assert.deepEqual([marked(host).length, one.pagination.actionForAll], [all ? 20 : 2, all], 'the scene: marked before the answer');
      go();
      await settle();
      assert.deepEqual([host.query.view?.id, marked(host), one.pagination.actionForAll, [...one.table.getSelectedRecordIds()]], ['mine', [], false, []]);
      assert.equal(host._bulkBar.getAttribute('count'), '0');
      await host._onBulkBarAction({detail: {id: 'archive', scope: one.pagination.actionForAll ? 'all' : 'selection'}});
      await settle();
      assert.deepEqual(one.bulk(), []);
      // The view is open: what is marked in it stays over the change of the kind.
      await one.mark(['1', '2']);
      await one.press('cards');
      await one.press('table');
      assert.deepEqual(marked(host), ['1', '2']);
    });
  }
}
// N2: older than this round, in 1.30.0 too.
for (const kind of ['cards', 'board', 'calendar']) test(`N2: the default view is second in the list: the first switch to ${kind} asks for it, not for the first one`, async () => {
  const one = await opened({views: [{key: 'mine', label: 'Мои'}, VIEWS[0]]});
  await one.mark(['1', '2']);
  await one.press(kind);
  one.shows(kind);
  assert.deepEqual([one.asked.at(-1).view.id, one.host.query.view.id], ['all', 'all']);
  await one.press('table');
  assert.deepEqual([one.asked.at(-1).view.id, marked(one.host)], ['all', ['1', '2']]);
});
test('N2: the view opened by the person is the one asked for, wherever it stands; with no default, the first', async () => {
  const one = await opened({views: [{key: 'mine', label: 'Мои'}, VIEWS[0]]});
  one.host.changeQuery({view: {id: 'mine', type: 'table'}}, 'view-switch');
  await settle();
  await one.press('cards');
  assert.equal(one.asked.at(-1).view.id, 'mine');
  const other = await opened({views: [{key: 'mine', label: 'Мои'}, {key: 'all', label: 'Все'}]});
  await other.press('cards');
  assert.equal(other.asked.at(-1).view.id, 'mine');
});
