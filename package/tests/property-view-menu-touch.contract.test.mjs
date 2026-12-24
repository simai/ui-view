// The touch area of the last button of a row at the card's edge lies inside the
// card (Larena, sf-view-properties 1.45.2): the Framework's 44 around an icon button
// made the card 4 px wider than its room. Seen in a browser by the probe
// property-view-menu-touch.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/smart/view-properties/js/templates/default.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].map(([, selector, body]) => ({selector: selector.trim(), body}))
  .filter((rule) => rule.selector.includes('.sf-icon-button') && rule.selector.includes('::after'));
const aside = rules.filter((rule) => rule.body.includes('inset-inline-end'));

test('every row the menu stands in at the card edge keeps the touch area inside', () => {
  assert.equal(aside.length, 1, 'one rule for them all');
  for (const row of ['head-line-end', 'host-actions', 'history-head']) {
    assert.match(aside[0].selector, new RegExp(`\\.sf-property-view-${row}\\b`, 'u'), row);
  }
  assert.match(aside[0].selector, /:has\(\+ \.sf-property-view-host-menu:last-child\)/u, 'the hidden box of the host menu after the button');
});

test('the area moves inside and is not made smaller', () => {
  assert.match(aside[0].body, /inset-inline-end: calc\(var\(--sf-px\) \* 0\)/u);
  assert.match(aside[0].body, /inset-inline-start: min\([^;]*100% - var\(--sf-hit--touch\)/u);
  const down = rules.filter((rule) => rule.body.includes('inset-block-end'));
  assert.equal(down.length, 1);
  assert.match(down[0].selector, /host-actions/u);
  assert.match(down[0].body, /inset-block-end: min\([^;]*100% - var\(--sf-hit--touch\)/u);
});

test('the loading layer of a button is left alone', () => {
  for (const rule of rules) {
    assert.equal(rule.selector.match(/::after/gu).length, rule.selector.match(/:not\(\.loading, \.sf-icon-button-state-loading\)::after/gu)?.length);
  }
});
