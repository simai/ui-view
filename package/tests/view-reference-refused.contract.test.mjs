import assert from 'node:assert/strict';
import test from 'node:test';
import {DataView, connect, json, tick} from './fixtures/view-harness.mjs';

// A link in a cell opens its record through the host (record.open). A refusal is
// the host's answer: its words are said, as for the title, and the list stays
// (Larena, sf-view 1.54.2). A host that could not be asked leaves the address.
// By real clicks: tests/browser/view-reference-refused.browser.mjs.
const HREF = '/files/7';
// The global of the fake page the view runs in.
const page = Object.getPrototypeOf(DataView.prototype._openReference).constructor('return globalThis')();

async function viewOf(answer) {
  const view = new DataView();
  const said = [];
  view.notify = (text, more = {}) => { if (text) said.push([text, more.kind, more.code]); };
  connect(view);
  view.setHostPort({version: '1.18.0', capabilities: ['row-actions'], raise: async (intent, payload) => {
    if (intent === 'query.change') return {answer: 'applied', sequence: payload.sequence, data: {records: [{id: '7', actions: ['view']}], columns: [{key: 'title'}], total: 1}};
    return answer(payload);
  }});
  await tick(); await tick();
  said.length = 0;
  const went = [];
  page.location = {assign: (href) => went.push(href)};
  return {view, said, went,
    link: async () => {
      let taken = false;
      await view._openReference({preventDefault: () => { taken = true; }, detail: {recordId: '7', field: 'file', value: {href: HREF}, href: HREF}});
      await tick();
      assert.equal(taken, true);
    },
    title: async () => { await view._openRecord('7', {action_id: 'view', record_ids: ['7'], record_id: '7'}); await tick(); }};
}

for (const [name, answer, words] of [
  ['with the host\'s words', {answer: 'refused', reason: 'record-missing', message: 'The file was deleted. Reload the list.'}, 'The file was deleted. Reload the list.'],
  ['without words', {answer: 'refused', reason: 'record-missing'}, 'The action was refused.'],
  ['for access', {answer: 'refused', reason: 'forbidden'}, null],
]) {
  test(`refused ${name}: said as for the title, the address is not followed`, async () => {
    const {view, said, went, link, title} = await viewOf(() => answer);
    await link();
    assert.deepEqual(went, []);
    assert.equal(said.length, 1);
    if (words) assert.equal(said[0][0], words);
    assert.equal(view.getAttribute('data-state'), 'populated');
    assert.equal(view.records.length, 1, 'the list stays');
    const byLink = said.splice(0);
    await title();
    assert.deepEqual(said, byLink, 'the same words, kind and code');
    assert.deepEqual(went, []);
  });
}

for (const [name, answer] of [
  ['unavailable', () => ({answer: 'unavailable', reason: 'down'})],
  ['a rejected call', () => { throw new Error('No connection'); }],
  ['no answer', () => undefined],
  // No words of the port (record.open answers applied, refused or unavailable): no answer.
  ['accepted', () => ({answer: 'accepted'})],
  ['opened', () => ({answer: 'opened'})],
]) {
  test(`${name}: the address is followed, as before`, async () => {
    const {went, link} = await viewOf(answer);
    await link();
    assert.deepEqual(went, [HREF]);
  });
}

test('opened by the host: the page stays, nothing is said', async () => {
  const {said, went, link} = await viewOf(() => ({answer: 'applied'}));
  await link();
  assert.deepEqual([went, said], [[], []]);
});

test('the version: sf-view 1.54.2 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.equal(component.version, manifest.version);
  assert.equal(component['x-history'].find((one) => one.version === '1.54.2')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.54.1' && one.to === '1.54.2'));
  }
});
