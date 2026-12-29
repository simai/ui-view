// What core publishes is read there and not carried in the card's own bundle: the list
// of glyphs a section may have (SF.icons.choices) and the clipboard (SF.copyText).
import assert from 'node:assert/strict';
import {afterEach, beforeEach, test} from 'node:test';
import {readFileSync} from 'node:fs';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass} from './fixtures/class-harness.mjs';

const source = readFileSync(new URL('../src/smart/view-properties/index.js', import.meta.url), 'utf8');
const Card = cardClass({SaveKeys, FieldAsking, CustomEvent: class { constructor(type, init) { this.type = type; Object.assign(this, init); } }, setTimeout: () => 0, clearTimeout: () => undefined});
const published = globalThis.SF;
let written;
beforeEach(() => {
  written = [];
  globalThis.SF = {icons: {choices: ['folder', 'home']}, copyText: async (text) => { written.push(text); return 'native'; }};
});
afterEach(() => { globalThis.SF = published; });

const card = () => { const one = new Card(); Object.defineProperty(one, 'address', {value: '/orders/7'}); return one; };

test('the glyphs offered are the ones core publishes, and the page\'s own list goes before them', () => {
  const one = card();
  assert.deepEqual(one.sectionIconChoices, ['folder', 'home']);
  one.setAttribute('section-icons', 'mail, call');
  assert.deepEqual(one.sectionIconChoices, ['mail', 'call']);
});

test('the address is copied by core\'s clipboard, and a refusal is told as not copied', async () => {
  const one = card();
  assert.equal(await one.copyAddress(), true);
  assert.deepEqual(written, ['/orders/7']);
  assert.deepEqual(one.events.at(-1), ['sf-view-properties-address-copy', {address: '/orders/7', url: '/orders/7', copied: true, record_id: one.recordId || null}]);
  globalThis.SF.copyText = async () => { throw new Error('copy_unsupported'); };
  assert.equal(await one.copyAddress(), false);
});

test('neither is imported: an import would put a second copy in the bundle', () => {
  assert.doesNotMatch(source, /^import .*(icon-choices|clipboard)/mu);
});
