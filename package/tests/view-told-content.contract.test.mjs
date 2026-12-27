import assert from 'node:assert/strict';
import test from 'node:test';
import {OLD, copy, site} from './fixtures/saved-site.mjs';
import {json} from './fixtures/view-harness.mjs';

// The person is told that a saved view or filter was changed elsewhere, and the
// next «Сохранить» writes over it. Over that, and not over what was changed once
// more after the notice: it is told of again. Where the host names a revision it
// tells the two apart itself; where it keeps none, or its conflict names none,
// the list does by the contents. All on one page; a reload is the matter of
// view-save-in-history.
const HOSTS = {
  'names its revision': {},
  'names none in the conflict': {mute: true},
  'keeps no revisions': {revision: null},
  'gives a changed one the same revision': {still: true},
};

/** A page with the person's own change, not saved, and another who changes the same. */
async function scene(kind, {mute = false, still = false, revision = 1} = {}) {
  const host = site({mute});
  const item = kind === 'view' ? host.views[0] : host.filters[0];
  item.revision = revision;
  const page = await host.page();
  if (kind === 'filter') await page.do(() => page.head._useSaved('f'));
  await page.do(() => page.head._query(kind === 'view' ? {filters_chosen: ['status']} : {filters: copy(OLD)}));
  const said = [];
  const show = page.view._showAnswer.bind(page.view);
  page.view._showAnswer = (intent, answer, more) => { if (answer.answer === 'conflict') said.push(intent); return show(intent, answer, more); };
  return {host, item, page, said,
    other: (word) => Object.assign(item, kind === 'view' ? {settings: {layout: 'table', filter_fields: [word]}} : {filters: {status: {operator: 'in', values: [word]}}},
      still || revision === null ? {} : {revision: item.revision + 1}),
    asked: () => page.do(() => page.view.refresh()),
    press: () => page.do(() => (kind === 'view' ? page.head._saveOpenView() : page.head._writeFilter('f'))),
    holds: () => (kind === 'view' ? item.settings.filter_fields : item.filters.status.values).join(),
    // A field the page does not know stays beside the person's own.
    mine: () => (kind === 'view' ? item.settings.filter_fields : item.filters.status.values).includes(kind === 'view' ? 'status' : 'old')};
}

for (const kind of ['view', 'filter']) for (const [name, how] of Object.entries(HOSTS)) {
  const blind = how.still || how.revision === null;
  test(`${kind}, the host ${name}: changed again after the notice, it is told of again`, async () => {
    const it = await scene(kind, how);
    it.other('second');
    if (blind) await it.asked();
    await it.press();
    assert.equal(it.holds(), 'second');
    assert.equal(it.said.length, 1);
    for (const word of ['third', 'fourth']) {
      const before = it.said.length;
      it.other(word);
      await it.asked();
      await it.press();
      assert.equal(it.holds(), word, 'not written over unsaid');
      assert.equal(it.said.length, before + 1);
    }
    let presses = 0;
    while (!it.mine() && presses < 5) { await it.press(); presses += 1; }
    assert.ok(presses <= 2, `then it is saved: ${presses}`);
  });

  test(`${kind}, the host ${name}: not changed again, the notice is enough, the list asked anew or not`, async () => {
    for (const again of [false, true]) {
      const it = await scene(kind, how);
      it.other('second');
      if (blind) await it.asked();
      await it.press();
      assert.equal(it.holds(), 'second');
      if (again) await it.asked();
      await it.press();
      // The conflict that named nothing: what the list brought after it is told of.
      if (how.mute) { assert.equal(it.holds(), 'second'); await it.press(); }
      assert.ok(it.mine());
      assert.equal(it.said.length, how.mute ? 2 : 1);
    }
  });
}

for (const kind of ['view', 'filter']) {
  test(`${kind}: a conflict that names nothing asks for the lists alone: the rows and «Показать ещё» stay`, async () => {
    const it = await scene(kind, {mute: true});
    const {view} = it.page;
    await it.page.do(() => view.changeQuery({page: 2}, 'show-more'));
    const {sequence, query, records, _dataState: state} = view;
    const asked = it.host.sent.filter((one) => one.intent === 'query.change').length;
    it.other('second');
    await it.press();
    assert.equal(it.host.sent.filter((one) => one.intent === 'query.change').length, asked + 1);
    assert.deepEqual([view.sequence, view.pending, view.continuing, view._dataState], [sequence, null, true, state]);
    assert.equal(view.query, query);
    assert.equal(view.records, records);
  });

  test(`${kind}: changed between that conflict and the lists: told of too`, async () => {
    const it = await scene(kind, {mute: true});
    let open;
    const gate = new Promise((done) => { open = done; });
    it.other('second');
    it.host.wait = (intent) => (intent === 'query.change' ? gate : null);
    await it.press();
    it.other('third');
    open();
    await it.press();
    assert.equal(it.holds(), 'third');
    assert.equal(it.said.length, 2);
    await it.press();
    assert.ok(it.mine());
  });

  test(`${kind}: the lists not given: the conflict is said again, nothing is written, and the next press asks once more`, async () => {
    const it = await scene(kind, {mute: true});
    it.other('second');
    it.host.wait = (intent) => { if (intent === 'query.change') throw new Error('offline'); };
    await it.press();
    await it.press();
    assert.equal(it.holds(), 'second');
    assert.equal(it.said.length, 2);
    it.host.wait = null;
    for (let press = 0; press < 3; press += 1) await it.press();
    assert.ok(it.mine());
  });
}

test('a filter deleted meanwhile, by the lists asked for: the head is drawn again, without «Сохранить» beside it', async () => {
  const it = await scene('filter', {mute: true});
  it.other('second');
  let drawn = 0;
  it.host.wait = (intent) => { if (intent === 'query.change') it.host.filters.length = 0; };
  it.page.head.render = () => { drawn += 1; };
  await it.press();
  assert.equal(drawn, 1);
  assert.equal(it.page.head.savable(it.page.head.savedFilter('f')), false);
});

test('the version: sf-view 1.56.7 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  assert.equal(component['x-history'].find((entry) => entry.version === '1.56.7')?.kind, 'patch');
  for (const {migrations} of [component['x-registry'].compatibility, json('src/smart/view/smart.manifest.json').compatibility]) {
    assert.ok(migrations.some((entry) => entry.from === '1.56.5' && entry.to === '1.56.7'));
  }
});
