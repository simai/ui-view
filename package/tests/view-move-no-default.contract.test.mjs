import assert from 'node:assert/strict';
import test from 'node:test';
import {DataView, FakeChild, connect, json, tick} from './fixtures/view-harness.mjs';

// The window «Переместить» chooses no place for the person (Larena, sf-view
// 1.54.3): the first place was chosen and the button was on, so a chance press
// moved the record there. By real clicks and keys:
// tests/browser/view-move-no-default.browser.mjs.
// The global object the view's code runs over: a method that is not async, for
// an async one's constructor makes a promise of it.
const page = DataView.prototype.setHostPort.constructor('return globalThis')();
const PARENTS = [{id: 'blog', label: 'Blog'}, {id: 'catalog', label: 'Catalog', path: ['Site']}];

// The parts of the window, with what the view uses of them.
class Part extends FakeChild {
  constructor(tag) { super(tag); this.localName = tag; this.dataset = {}; this.style = {}; }
}
// sf-input-choice: one value, "" while nothing is chosen; a value set from
// code says nothing, a person's choice says change.
class Choice extends Part {
  get value() { return this._value ?? ''; }
  set value(next) { this._value = String(next ?? ''); }
  choose(value) { this.value = value; this.dispatchEvent({type: 'change', detail: {value: this.value}}); }
}
// sf-modal: open() with a signal answers when the window closes.
class Modal extends Part {
  open() { return new Promise((resolve) => { this.finish = resolve; }); }
  confirm() { this.finish({outcome: 'applied', value: {accepted: true}}); }
  close() { this.finish({outcome: 'applied', value: {accepted: false}}); }
}
const KINDS = {'sf-input-choice': Choice, 'sf-modal': Modal};

async function windowOf(targets, {columns = [{key: 'title'}], record = {id: '7', title: 'Page'}} = {}) {
  const view = new DataView();
  view.notify = () => {};
  connect(view);
  const moves = [];
  view.setHostPort({version: '1.18.0', capabilities: ['row-actions', 'tree', 'tree-move'], raise: async (intent, payload) => {
    if (intent === 'query.change') return {answer: 'applied', sequence: payload.sequence, data: {records: [{id: '7', actions: ['move']}], columns, total: 1}};
    if (intent === 'node.targets') return {answer: 'applied', data: {move_targets: {id: payload.id, root: false, reorder: false, parents: PARENTS, ...targets}}};
    if (intent === 'node.move') moves.push({parent: payload.parent, index: payload.index});
    return {answer: 'applied'};
  }});
  await tick(); await tick();
  const open = async () => {
    const made = [];
    page.document = {createElement: (tag) => { const node = new (KINDS[tag] ?? Part)(tag); made.push(node); return node; }};
    page.customElements = {get: () => Part, whenDefined: () => Promise.resolve()};
    const answer = view.openMoveDialog(record);
    await tick(); await tick();
    const button = made.find((node) => 'apply' in node.dataset);
    const off = () => button.hasAttribute('disabled');
    const send = () => button.dispatchEvent({type: 'click'});
    return {
      answer, off, send,
      modal: made.find((node) => node.localName === 'sf-modal'),
      choice: made.filter((node) => node.localName === 'sf-input-choice')[0],
      place: made.filter((node) => node.localName === 'sf-input-choice')[1],
      // A person's press: a button that is off takes none.
      press: () => { if (!off()) send(); },
    };
  };
  return {moves, open};
}

test('1: nothing is chosen when the window opens, the top level neither', async () => {
  for (const targets of [{}, {root: true, reorder: true}]) {
    const {choice, modal} = await (await windowOf(targets)).open();
    assert.equal(choice.value, '');
    assert.equal(choice.items.length, targets.root ? 3 : 2, 'every place is offered');
    modal.close();
  }
});

test('2: the button is off until a place is chosen, then sends that place', async () => {
  const {moves, open} = await windowOf({root: true, reorder: true});
  const {choice, place, press, off, answer} = await open();
  assert.equal(off(), true);
  press();
  place.choose('first');
  assert.equal(off(), true, 'the place among the siblings is not the parent');
  press();
  await tick();
  assert.deepEqual(moves, []);
  choice.choose('0');
  assert.equal(off(), false);
  press();
  assert.equal((await answer).answer, 'applied');
  assert.deepEqual(moves, [{parent: null, index: 0}], 'the first place is sent when the person chose it');
});

test('3: without a choice nothing is sent, past the button too', async () => {
  const {moves, open} = await windowOf({});
  const {send, modal, choice, answer} = await open();
  send();
  await tick();
  assert.deepEqual(moves, []);
  choice.value = '9';
  send();
  await tick();
  assert.deepEqual(moves, [], 'a value that names no place is not the first place');
  choice.value = '';
  modal.confirm();
  assert.equal(await answer, null, 'the window accepted from outside moves nothing');
  assert.deepEqual(moves, []);
});

test('4: a choice that is gone turns the button off again; the window has no search to hide it', async () => {
  const {moves, open} = await windowOf({});
  const {choice, off, send, modal} = await open();
  assert.equal(choice.hasAttribute('searchable') || Boolean(choice.searchable), false);
  choice.choose('1');
  assert.equal(off(), false);
  choice.choose('');
  assert.equal(off(), true);
  send();
  await tick();
  assert.deepEqual(moves, []);
  modal.close();
});

test('5: opened again it is empty again, and the only place is not chosen', async () => {
  const {moves, open} = await windowOf({parents: PARENTS.slice(0, 1)});
  const first = await open();
  first.choice.choose('0');
  first.modal.close();
  assert.equal(await first.answer, null);
  const second = await open();
  assert.notEqual(second.choice, first.choice);
  assert.deepEqual([second.choice.items.length, second.choice.value, second.off()], [1, '', true]);
  second.press();
  second.send();
  await tick();
  assert.deepEqual(moves, []);
  second.choice.choose('0');
  second.press();
  await second.answer;
  assert.deepEqual(moves, [{parent: 'blog', index: null}]);
});

test('6: the window names the record by its title, label, name or id, and never by a password', async () => {
  const all = {id: '7', title: 'qwerty-1', label: 'qwerty-2', name: 'Server'};
  const {title: _, ...untitled} = all;
  for (const [record, secret, named] of [[all, [], 'qwerty-1'], [all, ['title'], 'qwerty-2'], [all, ['title', 'label'], 'Server'], [all, ['title', 'label', 'name'], '7'],
    [untitled, [], 'qwerty-2'], [untitled, ['label'], 'Server'], [{...all, title: null}, ['label', 'name'], '7']]) {
    for (const type of [{type: 'password'}, {propertyType: 'password'}, {type: 'string', variant: 'password'}]) {
      const columns = ['title', 'label', 'name'].map((key) => ({key, ...(secret.includes(key) ? type : {type: 'string'})}));
      const {modal, answer} = await (await windowOf({}, {columns, record})).open();
      const words = modal.getAttribute('heading');
      assert.ok(words.includes(named), `${secret}: ${words}`);
      assert.ok(secret.every((key) => !record[key] || !words.includes(record[key])), `${secret}: ${words}`);
      modal.close();
      await answer;
    }
  }
});

test('the version: sf-view 1.54.3 (patch), journalled', () => {
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.equal(component.version, manifest.version);
  assert.equal(component['x-history'].find((one) => one.version === '1.54.3')?.kind, 'patch');
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.54.2' && one.to === '1.54.3'));
  }
});
