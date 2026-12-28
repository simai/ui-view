import assert from 'node:assert/strict';
import test from 'node:test';
import * as answer from '../src/smart/view-flow/js/answer.js';
import {fromSource} from './fixtures/class-harness.mjs';

// Another block-id is another question (sf-view-flow 1.5.1, 2026-12-28): what was
// typed for the one before was sent as the answer to it.
class Surface {
  constructor() { this.attributes = new Map(); this.said = []; this._pressed = null; this.asks = []; }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  setAttribute(name, value) {
    const before = this.getAttribute(name);
    this.attributes.set(name, value);
    this.attributeChangedCallback?.(name, before, value);
  }
  getProp() { return undefined; }
  sfWord(key) { return key; }
  requestComponentUpdate() {}
  whenRendered() {}
  querySelector() { return null; }
  contains() { return false; }
  get ownerDocument() { return {}; }
  get state() { return this.getAttribute('state') ?? 'open'; }
  get shownState() { return this.state; }
  get questionKey() { return this.getAttribute('block-id'); }
  readAnswer(params) { return params.accepted ?? null; }
  settleAsks(said) { this.asks.push(said); }
  sfEmit(verb, detail) { this.said.push([verb, detail]); return true; }
  answer({accepted}) {
    this._pressed = accepted;
    this.setAttribute('state', 'pending');
    this.sfEmit('answer', {id: this.questionKey, accepted});
  }
  static define() {}
}
const Flow = fromSource('src/smart/view-flow/index.js', 'SfViewFlow', {...answer,
  elementFromManifest: () => class {}, confirmSurface: () => Surface, applied: () => 'applied', refused: (reason) => reason,
  FieldAsking: class { askAll() {} has() { return false; } }});
const TRIP = (value, more = {}) => [{key: 'city', value, propertyType: 'string', ...more}];
function block() {
  const one = new Flow();
  one.setAttribute('mode', 'edit');
  one.setAttribute('block-id', 'trip-1');
  one.fields = TRIP('Moscow');
  one.changeField(one.fields[0], 'Kazan');
  return one;
}

test('what was typed for one block is not the answer to the next', () => {
  const one = block();
  one.setAttribute('block-id', 'trip-2');
  one.fields = TRIP('Sochi');
  assert.deepEqual({...one.values}, {city: 'Sochi'});
  one.answer({accepted: true});
  assert.deepEqual(JSON.parse(JSON.stringify(one.said)), [['answer', {id: 'trip-2', accepted: true, values: {city: 'Sochi'}}]]);
});

test('the answer that comes late to the block before is not the answer to this one', () => {
  const one = block();
  one.answer({accepted: true});
  one.setAttribute('block-id', 'trip-2');
  one.fields = TRIP('Sochi');
  one.changeField(one.fields[0], 'Adler');
  assert.equal(one.settle({answer: 'applied', values: {city: 'Kazan'}}), 'unknown-answer');
  assert.deepEqual([one.state, {...one.values}], ['open', {city: 'Adler'}]);
  // Its own Send is answered as any.
  one.answer({accepted: true});
  assert.equal(one.settle({answer: 'applied'}), 'applied');
  assert.deepEqual([one.state, one.shownValue(one.fields[0])], ['accepted', 'Adler']);
});

test('its errors, its sentence, its answer and its controls go too', () => {
  const one = block();
  one.reportFieldError({key: 'city'}, 'Not a town');
  one._message = 'Fill in';
  one._toggled.set('more', true);
  const controls = one.entriesKey;
  one.setAttribute('block-id', 'trip-2');
  assert.deepEqual([one._inputErrors.size, one._controlErrors.size, one._errors.size, one._toggled.size, one._message], [0, 0, 0, 0, '']);
  assert.notEqual(one.entriesKey, controls);
  assert.equal(one.asks.length, 1, 'who waits for the answer to the block before is told');
});

test('a Send on the way holds back the block it was for, not the next', () => {
  const one = block();
  one.answer({accepted: true});
  assert.equal(one.state, 'pending');
  one.setAttribute('block-id', 'trip-2');
  assert.deepEqual([one.state, one.shownValue(TRIP('Sochi')[0])], ['open', 'Sochi']);
  // Pending set by the host itself is the host's word on the new block.
  const own = block();
  own.setAttribute('state', 'pending');
  own.setAttribute('block-id', 'trip-2');
  assert.equal(own.state, 'pending');
});

test('the same block keeps what is typed: its id again, its first id, its fields given anew', () => {
  const one = block();
  const controls = one.entriesKey;
  one.setAttribute('block-id', 'trip-1');
  one.fields = TRIP('Moscow', {label: 'Town'});
  assert.deepEqual([{...one.values}, one.entriesKey], [{city: 'Kazan'}, controls]);
  const unnamed = new Flow();
  unnamed.setAttribute('mode', 'edit');
  unnamed.fields = TRIP('Moscow');
  unnamed.changeField(unnamed.fields[0], 'Kazan');
  unnamed.setAttribute('block-id', 'trip-1');
  assert.deepEqual({...unnamed.values}, {city: 'Kazan'});
});
