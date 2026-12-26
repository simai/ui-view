// View round 32: two Larena orders and a right-to-left check.
// - sf-view-properties modal="false" (msg-f515673090f542239edd): a panel with no scrim that blocks
//   nothing beside it; the whole screen stays a window.
// - sf-view-table creatable="empty" (F6, msg-6e0c60b93f794a5cb975): the create action in the empty
//   list alone.
// - the right-to-left phone panel (DEV study 2026-12-05 §7) was fixed by round 28 already.
// - another group's «Изменить» over unsaved entries asks first (Larena save-placement study §3).
// The behaviour is held by real presses in tests/browser/property-view-modeless.browser.mjs,
// table-create-empty-only.browser.mjs, property-view-rtl-phone.browser.mjs and
// property-view-switch-dirty.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-07-view-r32-larena.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));

test('1: modal takes auto, true and false; false is modeless where the panel is not the whole screen', () => {
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /modal: \{default: "auto", values: \["auto", "true", "false"\]\}/u);
  assert.match(card, /get modeless\(\) \{\n\s+return Boolean\(this\.panel && this\.getAttribute\("modal"\) === "false" && this\.wide && this\.drawerStep !== "full"\);/u);
  assert.match(card, /modeless: this\.modeless,/u);
  // The drawer hands a modeless panel no focus: its title takes it, as a docked column's does.
  assert.match(card, /if \(!\(drawer\?\.dockColumn \|\| drawer\?\.modal === false\) \|\|/u);
  // The title-focus watch starts on every render, so a panel opened after the first one is watched too.
  assert.match(card, /if \(open && !this\._panelWasOpen\) this\._startTitleFocus\(\);[\s\S]{0,700}?\}, \{once: false\}\);/u);
  const template = read('src/smart/view-properties/js/templates/default.js');
  assert.match(template, /modal=\$\{context\.modeless \? 'false' : 'true'\}/u);
  for (const path of ['src/smart/view-properties/component.json']) {
    assert.deepEqual(json(path).settings.modal.values, ['auto', 'true', 'false']);
  }
  assert.deepEqual(json('src/smart/view-properties/smart.manifest.json').inputs.properties.modal.enum, ['auto', 'true', 'false']);
  assert.match(read('src/smart/view-properties/docs.md'), /\*\*No scrim\*\* \(`modal="false"`, since 1\.37\.0\)/u);
});

test('2: creatable="empty" keeps the empty list\'s create button and drops the toolbar\'s', () => {
  const table = read('src/smart/view-table/index.js');
  assert.match(table, /createPlace\(\) \{[\s\S]{0,400}?=== "empty"\) return "empty";[\s\S]{0,120}?\? "both" : "none";/u);
  assert.match(table, /creatable: this\.createPlace\(\) === "both",/u);
  assert.match(table, /const creatable = this\.createPlace\(\) !== "none";/u);
  const component = json('src/smart/view-table/component.json');
  assert.deepEqual(component.settings.creatable.values, ['true', 'false', 'empty']);
  assert.equal(component.settings.creatable.default, 'true');
  assert.deepEqual(json('src/smart/view-table/smart.manifest.json').inputs.properties.creatable.enum, ['true', 'false', 'empty']);
  assert.match(read('src/smart/view-table/docs/docs.md'), /## Кнопка создания только в пустом списке \(с версии 1\.43\.0\)/u);
});

test('2b: a field value with no break in it wraps inside its field (acceptance D1)', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /a bare string and an element must align the same way\. \*\/\n\s+display: flex;[\s\S]{0,700}?overflow-wrap: anywhere;\n  \}/u);
  assert.match(css, /\.sf-property-view-field-value > \* \{\n\s+min-inline-size: 0;\n  \}/u);
});

test('3: versions journalled; the three probes are in the suite', () => {
  const properties = json('src/smart/view-properties/component.json');
  const table = json('src/smart/view-table/component.json');
  // sf-view-properties moved on in view 1.26.1 (1.38.0, C462); 1.37.0 stays journalled.
  assert.ok(properties['x-history'].some((one) => one.version === '1.37.0'));
  assert.ok(json('src/smart/view-properties/smart.manifest.json').compatibility.migrations.some((one) => one.to === '1.37.0'));
  // sf-view-table moved on: 1.45.0 holds this round and view round 35 (1.44.0),
  // joined on round/view-r32-r35-joined; 1.43.0 stays journalled with its migration.
  const entry = table['x-history'].find((one) => one.version === '1.43.0');
  assert.deepEqual([entry.kind, entry.recorded_on], ['minor', '2026-12-07']);
  assert.match(entry.evidence, /2026-12-07-view-r32-larena/u);
  assert.ok(table['x-registry'].compatibility.migrations.some((one) => one.from === '1.42.1' && one.to === '1.43.0'));
  assert.ok(json('src/smart/view-table/smart.manifest.json').compatibility.migrations.some((one) => one.to === '1.43.0'));
  for (const name of ['property-view-modeless', 'table-create-empty-only', 'property-view-rtl-phone', 'property-view-switch-dirty']) {
    assert.ok(existsSync(resolve(root, `tests/browser/${name}.browser.mjs`)), name);
  }
});

// Since view 1.26.1 (owner decision C462) the question has two answers and no block name: test 4 reads that.
test('4: another group\'s Edit over unsaved entries asks Save or Cancel (C462)', () => {
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /editGroup\(section, group, \{focus = null\} = \{\}\) \{[\s\S]{0,1200}?this\._commitFocusedEntry\(\);\n\s+if \(this\._laterFields\(\)\) \{\n\s+this\.leaving = null;\n[^\n]*\n\s+this\._showSection\(this\.editing\.section\);\n\s+this\.switchAsk = target;/u);
  assert.match(card, /async answerSwitch\(answer\) \{[\s\S]{0,400}?if \(answer === "save"\)[\s\S]{0,300}?if \(answer === "discard"\) \{[\s\S]{0,300}?\n\s+this\.cancelEdit\(\);\n\s+this\._showSection\(ask\.section\);\n\s+this\.editGroup\(ask\.section, ask\.group/u);
  assert.match(card, /switchAsk: this\.switchAsk,/u);
  const template = read('src/smart/view-properties/js/templates/default.js');
  assert.match(template, /function renderGroupEditBar\(context\) \{\n\s+if \(context\.confirmation\) return[^\n]*\n\s+if \(context\.switchAsk\) return/u);
  assert.match(template, /<\/sf-form>\n\s+\$\{context\.switchAsk \? renderSwitchAsk\(context\) : nothing\}/u);
  for (const action of ['switch-save', 'switch-cancel']) assert.match(template, new RegExp(`data-action="${action}"`, 'u'));
  assert.doesNotMatch(template, /switch-discard/u);
  assert.match(template, /data-action="switch-cancel"\n\s+@click=\$\{\(\) => context\.component\.answerSwitch\('discard'\)\}/u);
  for (const lang of ['ru', 'en']) {
    const words = json(`src/smart/view-properties/lang/${lang}.json`).runtime;
    assert.ok(words['switch-unsaved-plain-text'], `${lang} switch-unsaved-plain-text`);
    for (const key of ['switch-unsaved-text', 'switch-discard-text']) assert.equal(words[key], undefined, `${lang} ${key} is gone (C462)`);
  }
  assert.match(read('src/smart/view-properties/docs.md'), /\*\*Another group's «Изменить» over unsaved entries\*\* \(since 1\.37\.0; since\n\s+1\.38\.0 owner decision C462/u);
});

test('4b: the question spans a group of the card\'s own form; a save that did not apply gives the focus to the group\'s Save (acceptance D2, D3)', () => {
  const css = read('src/smart/view-properties/js/templates/default.css');
  assert.match(css, /\.sf-property-view-group > \.sf-property-view-switch \{\n\s+grid-column: 1 \/ -1;\n  \}/u);
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /_openSwitchTarget\(\) \{[\s\S]{0,500}?if \(!this\.editing\) \{\n\s+this\._showSection\(target\.section\);\n\s+this\.editGroup\(target\.section, target\.group, \{focus: target\.focus\}\);\n\s+return;\n\s+\}\n\s+this\._focusSaveOfEdit\(\);/u);
  assert.match(card, /cancelConfirmation\(\) \{\n\s+const switching = Boolean\(this\._switchAfterSave\);[\s\S]{0,250}?if \(switching\) this\._focusSaveOfEdit\(\);/u);
  assert.match(card, /_focusSaveOfEdit\(\) \{\n\s+if \(!this\.editing \|\| this\.switchAsk\) return;\n\s+this\._focusSwitchAfterRender = \{save: this\.editing\.group\};/u);
  assert.match(card, /\.sf-property-view-actions--group \[data-action='save'\], \.sf-form-submit/u);
});
