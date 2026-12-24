import assert from 'node:assert/strict';
import test from 'node:test';
import {DataView, FakeChild, connect, json, tick} from './fixtures/view-harness.mjs';

// «Показать ещё» of the table, the cards and one lane of the board (the round
// after 1.28.4). When the next part does not come, what is on screen stays, the
// failure is said, and the next press asks for the same part and adds it. A
// refusal of access takes the records away. By real presses:
// tests/browser/view-load-more.browser.mjs.
const plain = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const some = (from, to, status = 'new') => Array.from({length: to - from + 1}, (_, at) => ({id: `r${from + at}`, status}));
const ids = (list) => (list ?? []).map((record) => record.id).join(' ');
const SIZE = 2;
const TOTAL = 6;
const away = (more = {}) => (payload) => ({answer: 'unavailable', reason: 'down', sequence: payload.sequence, ...more});
const thrown = () => { throw new Error('No connection'); };
const refusal = (reason, more = {}) => (payload) => ({answer: 'refused', reason, sequence: payload.sequence, ...more});
const FAILURES = {
  'the host is unavailable': [away(), 'The data could not be fetched. Try again.'],
  'the host says why': [away({message: 'The list is being built'}), 'The list is being built'],
  'the call breaks': [thrown, 'The data could not be loaded.'],
  'the host refuses the query': [refusal('query_invalid'), 'The action was refused.'],
};

function pageOf(payload, {lanes = false} = {}) {
  const page = payload.query?.page ?? 1;
  return {answer: 'applied', sequence: payload.sequence, data: {
    records: some((page - 1) * SIZE + 1, page * SIZE), columns: [{key: 'title'}, {key: 'status', type: 'choice'}],
    ...(lanes ? {lanes: [{value: 'new', total: TOTAL, records: some(1, 2), cursor: 'after-r2'}, {value: 'done', total: 4, records: some(21, 22, 'done'), cursor: 'after-r22'}],
      layouts: {board: {lane_field: 'status'}}} : {}),
    total: TOTAL, echo: {filters: {}, search: payload.query?.search ?? '', sort: [], page, per_page: SIZE},
  }};
}

async function viewOf(kind) {
  const view = new DataView();
  const said = [];
  view.notify = (text) => { if (text) said.push(text); };
  let element = null;
  if (kind !== 'table') {
    element = new FakeChild(`sf-view-${kind}`);
    element.setAttribute('slot', 'content');
    // As sf-view-board does it.
    element.appendLane = (value, {records = [], cursor = null} = {}) => {
      element.given = {value, records: plain(records), cursor};
      const lane = element.lanes.find((one) => one.value === value);
      if (!lane) return;
      const known = new Set(lane.records.map((record) => record.id));
      lane.records = [...lane.records, ...records.filter((record) => !known.has(record.id))];
      lane.cursor = cursor;
    };
    view.append(element);
    view.setAttribute('layout', kind);
  }
  connect(view);
  let answer = (payload) => pageOf(payload, {lanes: kind === 'board'});
  const asked = [];
  view.setHostPort({version: '1.18.0', capabilities: ['row-actions'], raise: async (intent, payload) => {
    asked.push(plain(payload));
    return answer(payload, intent);
  }});
  await tick(); await tick();
  said.length = 0;
  const settle = async (going) => { await going; await tick(); await tick(); };
  return {
    view, element, said, asked, answers: (next) => { answer = next; }, settle,
    more: () => settle(view._showMore()),
    lane: (value) => {
      const lane = element.lanes.find((one) => one.value === value);
      return view._onBoardEvent({type: 'sf-view-board-more', target: {closest: () => element}, detail: {lane: value, cursor: lane?.cursor ?? null, offset: lane?.records.length ?? 0}});
    },
    records: (value) => ids(element.lanes.find((one) => one.value === value)?.records),
  };
}

for (const kind of ['table', 'cards']) {
  for (const [name, [fail, words]] of Object.entries(FAILURES)) {
    test(`${kind}: «Показать ещё» fails (${name}): the records stay, it is said once, the same page is asked again and added`, async () => {
      const {view, element, said, asked, answers, more} = await viewOf(kind);
      assert.equal(ids(view.records), 'r1 r2');
      for (let time = 1; time <= 2; time += 1) {
        said.length = 0;
        answers(fail);
        await more();
        assert.equal(asked.at(-1).query.page, 2, `failure ${time} asked for page 2`);
        assert.equal(ids(view.records), 'r1 r2');
        assert.equal(view.getAttribute('data-state'), 'populated', 'no error stands over the records');
        if (element) assert.equal(element.getAttribute('data-state'), 'populated');
        assert.deepEqual(said, [words]);
        assert.equal(view.pending, null, 'the button can be pressed again');
        assert.equal(view.query.page, 1, 'the page on screen is the one the list is at');
      }
      answers((payload) => pageOf(payload));
      await more();
      assert.equal(asked.at(-1).query.page, 2);
      assert.equal(ids(view.records), 'r1 r2 r3 r4', 'added, none twice');
      await more();
      assert.equal(ids(view.records), 'r1 r2 r3 r4 r5 r6');
    });
  }

  test(`${kind}: access refused on «Показать ещё» takes the records away`, async () => {
    const {view, answers, more} = await viewOf(kind);
    answers(refusal('access_denied'));
    await more();
    assert.deepEqual(plain(view.records), []);
    assert.equal(view._queryRefused, true);
    assert.equal(view.getAttribute('data-state'), 'empty');
    assert.equal(view.query.page, 1, 'asked again, the list starts where it stood');
  });

  test(`${kind}: a first load and an ordinary reload that fail stand in place of the records, as before`, async () => {
    const {view, answers, settle, said} = await viewOf(kind);
    for (const [fail, words] of [FAILURES['the host is unavailable'], FAILURES['the call breaks']]) {
      said.length = 0;
      answers(fail);
      await settle(view.refresh('refresh'));
      assert.equal(view.getAttribute('data-state'), 'error');
      assert.ok(said.includes(words));
    }
    answers(refusal('query_invalid'));
    await settle(view.refresh('refresh'));
    assert.deepEqual(plain(view.records), []);
    assert.equal(view.getAttribute('data-state'), 'error');
  });
}

test('a «Показать ещё» that breaks after another query went says nothing of that one', async () => {
  const {view, answers, settle, said} = await viewOf('table');
  let fail;
  answers(() => new Promise((_done, broken) => { fail = () => broken(new Error('No connection')); }));
  const going = view._showMore();
  await tick();
  assert.equal(going, undefined);
  answers((payload) => pageOf(payload));
  const search = view.changeQuery({search: 'x'}, 'search');
  fail();
  await settle(search);
  assert.deepEqual(said, []);
  assert.equal(view.getAttribute('data-state'), 'populated');
  assert.equal(view.query.page, 1);
});

test('«Бесконечно»: after a failure the scroll does not ask by itself, a press does', async () => {
  const {view, answers, more, asked} = await viewOf('table');
  assert.equal(view._moreWaits, false);
  answers(away());
  await more();
  assert.equal(view._moreWaits, true);
  assert.match(String(view._watchEndless), /if \(this\._moreWaits\) return;/u);
  const before = asked.length;
  answers((payload) => pageOf(payload));
  await more();
  assert.equal(asked.length, before + 1);
  assert.equal(view._moreWaits, false);
});

// The two ways a host pages a lane.
const PORTS = {
  cursor: (window) => {
    const from = window.cursor === null ? 1 : Number(String(window.cursor).replace('after-r', '')) + 1;
    return {records: some(from, from + 1), cursor: from + 1 < TOTAL ? `after-r${from + 1}` : null};
  },
  offset: (window) => ({records: some(window.offset + 1, window.offset + 2)}),
};
const laneAnswer = (port) => (payload) => ({answer: 'applied', sequence: payload.sequence,
  data: {lanes: [{value: payload.query.window.lane, total: TOTAL, ...PORTS[port](payload.query.window)}]}});

for (const port of Object.keys(PORTS)) {
  for (const [name, [fail, words]] of Object.entries(FAILURES)) {
    test(`board, a port that pages by ${port}: a lane's «Показать ещё» fails (${name}): said, and the next press goes on from the same place`, async () => {
      const {view, element, said, answers, lane, records, settle, asked} = await viewOf('board');
      for (let time = 1; time <= 2; time += 1) {
        said.length = 0;
        answers(fail);
        await settle(lane('new'));
        assert.equal(records('new'), 'r1 r2');
        assert.equal(records('done'), 'r21 r22', 'the other lane stands');
        assert.equal(element.emptyContext, null);
        assert.equal(element.given.value, 'new', 'the lane gives its button back');
        assert.deepEqual(said, [words]);
        assert.equal(view.getAttribute('data-state'), 'populated');
      }
      answers(laneAnswer(port));
      await settle(lane('new'));
      assert.deepEqual({cursor: asked.at(-1).query.window.cursor, offset: asked.at(-1).query.window.offset}, {cursor: 'after-r2', offset: 2});
      assert.equal(records('new'), 'r1 r2 r3 r4');
      await settle(lane('new'));
      assert.equal(records('new'), 'r1 r2 r3 r4 r5 r6');
      assert.equal(records('done'), 'r21 r22');
      assert.equal(ids(view.records), 'r1 r2 r3 r4 r5 r6 r21 r22', 'the view holds each once');
    });
  }
}

test('board: access refused on a lane\'s «Показать ещё» takes the records of the whole board away', async () => {
  const {view, element, answers, lane, settle, said} = await viewOf('board');
  answers(refusal('access_denied', {message: 'Closed'}));
  await settle(lane('new'));
  assert.deepEqual(plain(element.lanes), []);
  assert.deepEqual(plain(view.records), []);
  assert.deepEqual(plain(element.emptyContext), {kind: 'no-access', message: 'Closed'});
  assert.deepEqual(said, ['Closed']);
  // The next answer brings the board back.
  answers((payload) => pageOf(payload, {lanes: true}));
  await settle(view.refresh('refresh'));
  assert.equal(element.emptyContext, null);
  assert.equal(element.lanes.length, 2);
});

test('board: two lanes asked at once each get their own part, also when one fails', async () => {
  for (const first of ['new', 'done']) {
    const {view, answers, lane, records, settle} = await viewOf('board');
    const give = {};
    answers((payload) => new Promise((done) => { give[payload.query.window.lane] = (failed) => done(failed ? away()(payload)
      : {answer: 'applied', sequence: payload.sequence, data: {lanes: [{value: payload.query.window.lane, total: TOTAL,
        records: payload.query.window.lane === 'new' ? some(3, 4) : some(23, 24, 'done'), cursor: null}]}}); }));
    const going = [lane('new'), lane('done')];
    await tick();
    const second = first === 'new' ? 'done' : 'new';
    give[first](false); await tick();
    give[second](false);
    await settle(Promise.all(going));
    assert.equal(records('new'), 'r1 r2 r3 r4');
    assert.equal(records('done'), 'r21 r22 r23 r24');
    assert.equal(ids(view.records), 'r1 r2 r3 r4 r21 r22 r23 r24');

    const again = await viewOf('board');
    again.answers((payload) => new Promise((done) => { give[payload.query.window.lane] = (failed) => done(failed ? away()(payload)
      : {answer: 'applied', sequence: payload.sequence, data: {lanes: [{value: payload.query.window.lane, total: TOTAL, records: some(3, 4), cursor: null}]}}); }));
    const both = [again.lane('new'), again.lane('done')];
    await tick();
    give.done(true); await tick();
    give.new(false);
    await again.settle(Promise.all(both));
    assert.equal(again.records('new'), 'r1 r2 r3 r4');
    assert.equal(again.records('done'), 'r21 r22', 'the board is not replaced by one lane');
  }
});

test('board: a part that comes after another query went is not mixed into its lanes', async () => {
  const {answers, view, element, lane, records, settle} = await viewOf('board');
  let give;
  answers((payload) => new Promise((done) => { give = () => done(laneAnswer('cursor')(payload)); }));
  const going = lane('new');
  await tick();
  answers((payload) => pageOf(payload, {lanes: true}));
  await settle(view.changeQuery({search: 'x'}, 'search'));
  give();
  await settle(going);
  assert.equal(records('new'), 'r1 r2');
  assert.deepEqual(element.given, {value: 'new', records: [], cursor: 'after-r2'}, 'the button comes back with the place of the new lanes');
});

test('a branch of the tree whose next part failed takes a later first part as the first', async () => {
  const {view, answers, settle} = await viewOf('table');
  view.hostPort = {...view.hostPort, capabilities: ['tree']};
  answers(away());
  await settle(view.loadMoreNodes('r1', 'c1'));
  assert.equal(view._treeAppend.size, 0);
});

test('the version: sf-view 1.54.1 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.equal(component.version, manifest.version);
  assert.equal(component['x-history'].find((one) => one.version === '1.54.1')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.54.0' && one.to === '1.54.1'));
  }
});
