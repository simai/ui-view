// The words a page may give the card by attribute are named once, by the settings and the
// words of the pack, and read by the element, its props and its template from there.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {SaveKeys} from '../src/smart/view-properties/js/client-key.js';
import {FieldAsking} from '../src/smart/view-common/field-validity.js';
import {cardClass} from './fixtures/class-harness.mjs';

const json = (path) => JSON.parse(readFileSync(new URL(`../src/smart/view-properties/${path}`, import.meta.url), 'utf8'));
const {settings} = json('component.json');
const [en, ru] = ['en', 'ru'].map((lang) => json(`lang/${lang}.json`).runtime);
const Card = cardClass({SaveKeys, FieldAsking});
const camel = (key) => key.replace(/-([a-z0-9])/gu, (_, letter) => letter.toUpperCase());
const words = Object.keys(en).filter((key) => settings[key]);
// These two are given together with the width they are read at.
const GIVEN = ['configure-hint-text', 'configure-hint-narrow-text'];
// Declared before their words were changed.
const DECLARED = {'done-configuring-text': 'Done', 'reset-view-text': 'Reset', 'unplaced-title': 'Not placed',
  'unplaced-hint-text': 'Fields this view does not show. Drag one into a group to place it, or drag a field here to take it out.'};

test('every word a page may give: its attribute first, then the word of the language', () => {
  assert.equal(words.length, 62);
  for (const key of words) {
    const one = new Card();
    assert.equal(one[camel(key)], ru[key], key);
    one.setAttribute(key, 'given');
    assert.equal(one[camel(key)], 'given', key);
  }
});

test('and it is a declared prop, with the default it had', () => {
  const {props} = Card;
  for (const key of words) assert.deepEqual(props[camel(key)], {attribute: key, default: DECLARED[key] ?? en[key]}, key);
});

test('the template is given them all', () => {
  const one = new Card();
  one.setAttribute('save-text', 'Keep');
  const context = {};
  one.createTemplateContext = (given) => Object.assign(context, given);
  one.templateContext();
  for (const key of words.filter((name) => !GIVEN.includes(name))) assert.equal(context[camel(key)], one[camel(key)], key);
  assert.equal(context.saveText, 'Keep');
});
