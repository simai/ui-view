import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {list, settle} from './fixtures/marked-list.mjs';
import {DataView, FakeChild} from './fixtures/view-harness.mjs';

// The host answers an action over several records with a question (confirm_required). A
// record taken off while that answer is on its way, or under the question, is not in what
// the host described: nothing is asked and nothing goes (one rule with Pro 381ba5f9b).
const CANCELLED = JSON.parse(readFileSync(new URL('../src/smart/view/lang/en.json', import.meta.url), 'utf8')).runtime['notice-not-confirmed'];
const REASON = {offered: true, required: false, max_length: 200};
const CHOOSE = {
  'all N': async (one) => { await marked(one, one.page); one.host._setBulkForAll(true); await settle(); assert.equal(one.host._forAll, true, 'the scene: all are chosen'); return 'all'; },
  'the marked ones': async (one) => { await marked(one, ['1', '2', '3']); return 'selection'; },
};
async function marked(one, ids) { for (const id of ids) one.table.applyRowSelection(id, true); await settle(); }
const off = async (one) => { one.table.applyRowSelection('1', false); await settle(); };

// The windows of SIMAI Framework over the page the view's code runs in.
const page = DataView.prototype.setHostPort.constructor('return globalThis')();
class Part extends FakeChild {
  constructor(tag) { super(tag); this.localName = tag; this.dataset = {}; this.style = {}; }
  prepend() {}
  remove() {}
}
class Modal extends Part {
  open() { this.shown = true; return new Promise((next) => { this.finish = next; }); }
  close() { this.shown = false; this.finish?.({outcome: 'cancelled'}); this.dispatchEvent({type: 'sf-modal-closed', target: this}); }
}

async function play(choose, reason, {meanwhile = () => {}, open = () => {}} = {}) {
  const held = {document: page.document, customElements: page.customElements, requestAnimationFrame: page.requestAnimationFrame};
  const one = await list({total: 60});
  const scope = await CHOOSE[choose](one);
  let land;
  const gate = new Promise((done) => { land = done; });
  one.store.act = (payload) => (payload.confirm ? null : gate.then(() => ({answer: 'refused', reason: 'confirm_required', data: {confirm: {digest: 'd', summary: 'Archive?', ...(reason ? {reason: REASON} : {})}}})));
  let questions = 0;
  const said = [];
  one.host.notify = (text) => { if (text) said.push(text); };
  one.host._ensureElements = async () => {};
  one.host._dialog = async () => { questions += 1; await open(one); return true; };
  const made = [];
  page.document = {createElement: (tag) => { const node = new (tag === 'sf-modal' ? Modal : Part)(tag); made.push(node); return node; }};
  page.customElements = {get: () => Part, whenDefined: () => Promise.resolve()};
  page.requestAnimationFrame = (run) => queueMicrotask(run);
  try {
    const done = one.press(scope);
    await settle();
    await meanwhile(one);
    land();
    await settle();
    if (reason) {
      const ask = made.find((node) => node.localName === 'sf-confirm');
      if (ask) {
        questions += 1;
        await open(one);
        ask.dispatchEvent({type: 'sf-confirm-answer', target: ask, detail: {accepted: true}, preventDefault() {}});
      }
    }
    await done;
  } finally { Object.assign(page, held); }
  const asked = one.store.asked.filter(([intent]) => intent.startsWith('bulk.')).map(([, payload]) => payload);
  return {one, questions, said, pressed: asked.filter((payload) => !payload.confirm).length, went: asked.filter((payload) => payload.confirm), window: made.find((node) => node.localName === 'sf-modal')?.shown ?? false};
}

for (const choose of Object.keys(CHOOSE)) for (const reason of [false, true]) {
  const what = `${choose}${reason ? ', with the reason asked' : ''}`;
  test(`${what}: nothing taken off, the confirmed action goes`, async () => {
    const done = await play(choose, reason);
    assert.deepEqual([done.pressed, done.questions, done.went.length, done.went[0].confirm], [1, 1, 1, 'd']);
    assert.equal(done.said.includes(CANCELLED), false);
  });
  test(`${what}: a record taken off before the question comes: nothing is asked and nothing goes`, async () => {
    const done = await play(choose, reason, {meanwhile: off});
    assert.deepEqual([done.pressed, done.questions, done.went], [1, 0, []]);
    assert.deepEqual(done.said, [CANCELLED], 'said once');
  });
  test(`${what}: a record taken off under the question: confirmed, nothing goes`, async () => {
    const done = await play(choose, reason, {open: off});
    assert.deepEqual([done.pressed, done.questions, done.went, done.window], [1, 1, [], false]);
    assert.deepEqual(done.said, [CANCELLED], 'said once');
  });
}

test('all N: a record taken off and all chosen anew under the question: it was of the choice before', async () => {
  const done = await play('all N', false, {open: async (one) => { await off(one); one.host._setBulkForAll(true); await settle(); }});
  assert.equal(done.one.host._forAll, true, 'the scene: all are chosen anew');
  assert.deepEqual([done.questions, done.went], [1, []]);
});

test('the marked ones: another record marked meanwhile: the action goes to those it was pressed for', async () => {
  const done = await play('the marked ones', false, {open: (one) => marked(one, ['7'])});
  assert.deepEqual([...done.went[0].record_ids].sort(), ['1', '2', '3']);
});
