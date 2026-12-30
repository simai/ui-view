// Larena's orders Z-031 and Z-032, over view 1.28.0.
//
// Z-031: the quick editor of one value -- the window the pencil at a value
// opens in sf-view-properties (edit group+quick, C305 (1)) -- had no inner
// padding. sf-popover gives its content only the focus-ring room (in sf.base)
// and leaves the rest to the content, and the card's own rule for the window
// set none, so the label, the field and the buttons stood at the window's
// edge. Written in view round 36 (round/view-r36 4b9c24c5, 1.37.1) and never
// released; ported here as sf-view-properties 1.40.1. The look is held in a
// browser by tests/browser/property-view-quick-padding.browser.mjs.
//
// Z-032: «Сохранить» of a filter in the list head, on a host with nowhere to
// keep filters, ended in «Хост не поддерживает это действие». The head now
// offers saved filters only where the host keeps them: it announces
// saved-filters, or (the transition until the port edition names the
// capability) it sends data.saved_filters. sf-view 1.52.0. The two states are
// held in a browser by tests/browser/view-saved-filters-capability.browser.mjs.
//
// Evidence: ui-control control/evidence/2026-12-19-view-z031-z032.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const css = read('src/smart/view-properties/js/templates/default.css');
const template = read('src/smart/view-properties/js/templates/default.js');
const view = read('src/smart/view/index.js');
const head = read('src/smart/view/js/head.js');
const rule = (selector) => {
  const at = css.indexOf(`\n  ${selector} {`);
  assert.notEqual(at, -1, `no rule ${selector}`);
  return css.slice(at, css.indexOf('}', at));
};

test('Z-031 1: the quick editor takes --sf-space-1 on every side', () => {
  const editor = rule('.sf-property-view-quick-editor');
  assert.match(editor, /\n\s+padding: var\(--sf-space-1\);/u);
  // One shorthand for both directions: no physical side, no value of its own.
  assert.doesNotMatch(editor, /padding-(?:left|right|top|bottom|inline|block)/u);
  assert.doesNotMatch(editor, /padding:[^;]*\d(?:px|rem|em)/u);
  // The only rule of the class, so nothing takes the padding back.
  assert.equal(css.split('.sf-property-view-quick-editor').length - 1, 1);
});

test('Z-031 2: the rule stands in sf.components, above the popover\'s focus-ring room', () => {
  assert.match(css, /^@layer sf\.components \{/u);
  const at = css.indexOf('.sf-property-view-quick-editor {');
  assert.equal(css.lastIndexOf('@layer', at), 0);
});

test('Z-031 3: the same step as the field-settings popover; the buttons keep the group gap', () => {
  assert.match(template, /<div slot="content" class="flex flex-col gap-1 p-1">/u);
  assert.match(template, /<div slot="content" class="sf-property-view-quick-editor" data-quick-editor=\$\{key\}/u);
  assert.match(rule('.sf-property-view-quick-actions'), /gap: var\(--sf-space-1\\\/3\);/u);
});

// sf-view's offer, run on its own source: hostOffers and offersSavedFilters.
const offer = (() => {
  const rules = view.slice(view.indexOf('const BASELINE_UNTIL_1_10'), view.indexOf('\n', view.indexOf('const BASELINE_UNTIL_1_10')));
  const from = view.indexOf('    hostOffers(capability) {');
  const methods = view.slice(from, view.indexOf('    async _raise(', from));
  const context = vm.createContext({portAtLeast: () => true});
  vm.runInContext(`${rules}\nclass View { ${methods} }\nthis.View = View;`, context);
  return ({capabilities = [], listed = false}) => {
    const one = new context.View();
    one.hostPort = {version: '1.16.0', capabilities};
    one._savedFiltersListed = listed;
    return one.offersSavedFilters();
  };
})();

test('Z-032 1: saved filters are offered where the host keeps them, and only there', () => {
  assert.equal(offer({capabilities: ['saved-views', 'row-actions']}), false, 'no capability, no list');
  assert.equal(offer({capabilities: ['saved-filters']}), true, 'announced');
  assert.equal(offer({capabilities: [], listed: true}), true, 'the transition: the host sent its list');
  // The list marks the host as soon as it comes, an empty list too.
  assert.match(view, /if \(Array\.isArray\(data\.saved_filters\)\) \{\n\s+this\._takeSavedFilters\(data\.saved_filters\);\n\s+this\._savedFiltersListed = true;/u);
  assert.match(view, /this\._savedFiltersListed = false;/u);
});

test('Z-032 2: no filter.* reaches a host that keeps no saved filters', () => {
  const intents = view.match(/const SAVED_FILTER_INTENTS = new Set\((\[[^\]]+\])\);/u);
  assert.ok(intents);
  assert.deepEqual(JSON.parse(intents[1]).sort(), ['filter.default', 'filter.delete', 'filter.rename', 'filter.save', 'filter.share', 'filter.update']);
  // Every filter.* the head raises is in the set.
  const raised = [...new Set([...head.matchAll(/raise\("(filter\.[a-z_]+)"/gu)].map(([, name]) => name))].sort();
  assert.deepEqual(raised, JSON.parse(intents[1]).sort());
  assert.match(view, /if \(SAVED_FILTER_INTENTS\.has\(intent\) && !this\.offersSavedFilters\(\)\) \{\n\s+const answer = \{answer: "unavailable", reason: "capability-not-provided"\};\n\s+this\._showAnswer\(intent, answer\);\n\s+return answer;/u);
});

test('Z-032 3: the head offers no save and no saved tab without it', () => {
  assert.match(head, /get keepsFilters\(\) \{\n\s+return typeof this\.view\.offersSavedFilters === "function" \? this\.view\.offersSavedFilters\(\) : true;/u);
  assert.match(head, /const differs = keeps && Boolean\(open\) && this\.changed;\n\s+const fresh = keeps && !open && this\.anyCondition;/u);
  assert.match(head, /if \(phone && this\.keepsFilters && open && this\.changed\)/u);
  assert.match(head, /else if \(phone && this\.keepsFilters && !open && this\.anyCondition\)/u);
  assert.match(head, /if \(!this\.keepsFilters\) return `<div class="sf-view-head-panel" data-tab-body>\$\{this\._panel\("filter:fields"\)\}<\/div>`;/u);
});

test('the versions: sf-view-properties 1.40.1 (patch), sf-view 1.52.0 (minor), journalled', () => {
  // Port 1.18.0 moved sf-view on to 1.53.0 (view-dataview-1-18), desk note N3 to 1.53.1, the toolbar's two rows to 1.53.2, the column window's reset to 1.53.3, «Очистить» after a refused filter to 1.53.4, no retry under a refusal to 1.53.5, no write over a filter that did not open to 1.53.6, nor over a view to 1.53.7, the set as opened to 1.53.8
  // (view-conflict-n1-n3); 1.52.0 stays journalled. sf-view-properties 1.40.2: one error at a field.
  for (const [folder, version, from, kind, current] of [['view-properties', '1.40.1', '1.40.0', 'patch', '1.47.45'], ['view', '1.52.0', '1.51.3', 'minor', '1.57.21']]) {
    const component = json(`src/smart/${folder}/component.json`);
    const manifest = json(`src/smart/${folder}/smart.manifest.json`);
    assert.equal(component.version, current);
    assert.equal(manifest.version, current);
    const entry = component['x-history'].find((one) => one.version === version);
    assert.deepEqual([entry.version, entry.kind], [version, kind]);
    assert.match(entry.evidence, /2026-12-19-view-z031-z032/u);
    assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.from === from && one.to === version));
    assert.ok(manifest.compatibility.migrations.some((one) => one.from === from && one.to === version));
  }
});
