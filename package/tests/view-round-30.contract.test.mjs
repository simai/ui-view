// View round 30: owner decision C459 (2026-12-06; study control/studies/2026-12-05-view-tabs-action
// in ui-control, the prototype's variant «В»). A record's own action -- «Добавить язык» of a site
// page whose languages are sections of its card -- stands in the card's head through the slot
// actions, not in the row of section tabs. Nothing new in the runtime: the docs say how, a browser
// probe holds the place by real presses (tabs, a column on the left, a phone, a card in place; ltr
// and rtl; light and dark), and sf-view-properties 1.35.4 journals it. Evidence: ui-control
// control/evidence/2026-12-06-view-r30.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('1: the docs say where a record action stands and at which step', () => {
  const docs = read('src/smart/view-properties/docs.md');
  const at = docs.indexOf('## An action of the record in the head (C459');
  assert.ok(at > 0, 'the section');
  const section = docs.slice(at, docs.indexOf('\n## ', at + 4));
  assert.match(section, /slot="actions"/u);
  // The head's step moved to 1/2 with owner decision C461 (view round 31).
  assert.match(section, /size="1\/2"/u);
  assert.match(section, /C205 \(2\)/u);
  assert.match(section, /sf-menu-context/u);
  assert.match(section, /in place \(no\s+panel\) the card's own `size`/u);
});

test('2: the head still draws the host actions before the star, the «⋯» and the close', () => {
  const template = read('src/smart/view-properties/js/templates/default.js');
  const head = template.slice(template.indexOf('function renderPanelHead('), template.indexOf('function renderHeadLine('));
  const slot = head.indexOf("context.hostSlot('actions')");
  assert.ok(slot > 0, 'the slot in the title row');
  assert.ok(slot < head.indexOf('data-action="favourite"'), 'before the star');
  assert.ok(slot < head.indexOf('renderMenuControl(context)'), 'before the «⋯»');
  assert.ok(slot < head.indexOf('data-action="close"'), 'before the close');
});

test('3: the browser probe of the head action is in the suite', () => {
  const probe = 'tests/browser/property-view-head-action.browser.mjs';
  assert.ok(existsSync(resolve(root, probe)));
  const text = read(probe);
  for (const scene of ["name: 'tabs'", "name: 'column'", "name: 'phone'", "name: 'in-place'"]) assert.ok(text.includes(scene), scene);
  assert.match(text, /for \(const dir of \['ltr', 'rtl'\]\)/u);
  assert.match(text, /PROPERTY_VIEW_HEAD_ACTION_OK/u);
});

test('4: sf-view-properties 1.35.4 is journalled, docs only', () => {
  const component = JSON.parse(read('src/smart/view-properties/component.json'));
  const manifest = JSON.parse(read('src/smart/view-properties/smart.manifest.json'));
  // The current version moved on in view round 31 (1.36.0, C460 and C461); 1.35.4 stays journalled.
  assert.ok(component['x-history'].some((one) => one.version === '1.35.4'));
  assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === '1.35.3' && one.to === '1.35.4'));
  assert.ok(manifest.compatibility.migrations.some((one) => one.from === '1.35.3' && one.to === '1.35.4'));
});

test('5: in place the host actions and the «⋯» stand on the group gap (round 30b, C105 H5)', () => {
  const template = read('src/smart/view-properties/js/templates/default.js');
  assert.match(template, /class="sf-property-view-head-line-end flex items-cross-center gap-1\/3"/u);
  assert.match(template, /class="sf-property-view-host-actions flex flex-wrap items-cross-center content-main-end gap-1\/3"/u);
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /\.sf-property-view-head-line-end,\s*\.sf-property-view-host-actions \{\s*gap: var\(--sf-space-1\\\/3\);\s*\}/u);
});
