// View round 29: a sideways touch swipe turns sections on a record page at 390
// (DEV's r28 acceptance, finding 3), the 12 px wording (finding 4) and the
// sf-view-properties version for rounds 28 and 29. The browser proof (real
// touch swipes, record page and drawer, ltr and rtl) is in ui-control
// control/evidence/2026-12-06-view-r29.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('1: the fields carry their own swipe mark, with or without a panel', () => {
  const template = read('src/smart/view-properties/js/templates/default.js');
  assert.match(template, /@pointerdown=\$\{\(event\) => context\.component\.sectionSwipeStart\(event\)\}\n\s+data-section-swipe=\$\{context\.sectionsLayout === 'phone' \? 'true' : nothing\}/u);
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /\.sf-property-view-layout\[data-section-swipe\] \{\s*touch-action: pan-y;\s*\}/u);
  // The panel alone carries data-sections-layout: a rule read through it
  // missed the record page, where the browser took the move as its pan.
  assert.doesNotMatch(css, /\[data-sections-layout="phone"\] \.sf-property-view-layout/u);
});

test('1b: the record card contains only the sideways rest of a gesture (29b)', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  const rule = css.match(/:is\(sf-view-properties, sf-property-view\)\[full\] \{([^}]*)\}/u);
  assert.ok(rule, 'the record card rule');
  assert.match(rule[1], /overflow: auto;/u);
  assert.match(rule[1], /overscroll-behavior-x: contain;/u);
  assert.doesNotMatch(rule[1], /overscroll-behavior(-y|-block)?: contain/u);
});

test('2: the tabs bar comment names the 12 px measured', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /scroller 12 px wider than its view/u);
  assert.doesNotMatch(css, /24 px wider/u);
});

test('3: sf-view-properties 1.35.3 is journalled', () => {
  const component = JSON.parse(read('src/smart/view-properties/component.json'));
  const manifest = JSON.parse(read('src/smart/view-properties/smart.manifest.json'));
  // The current version moved on in view round 30 (1.35.4, docs only); 1.35.3 stays journalled.
  assert.ok(component['x-history'].some((one) => one.version === '1.35.3'));
  assert.ok(manifest.compatibility.migrations.some((one) => one.from === '1.35.2' && one.to === '1.35.3'));
  assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === '1.35.2' && one.to === '1.35.3'));
});
