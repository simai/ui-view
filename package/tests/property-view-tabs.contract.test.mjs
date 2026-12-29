import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// The record card's tabs (Larena, the update-server cabinet, 2026-12-14):
// sf-view-properties 1.39.0 and sf-view 1.51.1; the follow-ups (the feed lands
// on its section, a named list's history per group) 1.39.1 and 1.51.2. The behaviour is measured on
// the built bytes by tests/browser/property-view-tabs-related (real clicks,
// a model host, Back); this holds the declarations and the places each fix
// lives, so a fix taken away is named here too.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const properties = read('src/smart/view-properties/index.js');
const template = read('src/smart/view-properties/js/templates/default.js');
const list = read('src/smart/view/index.js');
const body = (source, start) => {
  const at = source.indexOf(start);
  assert.ok(at >= 0, start);
  return source.slice(at, source.indexOf('\n    }\n', at));
};

test('a related group is one sf-view per record and group (keyed)', () => {
  assert.match(read('src/smart/view-common/lit-directives.js'), /export \{keyed\} from 'lit\/directives\/keyed\.js';/u);
  assert.match(template, /import \{guard, keyed, ownIds\} from '\.\.\/\.\.\/\.\.\/view-common\/lit-directives\.js';/u);
  const at = template.indexOf('function renderRelatedList(context, group, groupKey) {');
  assert.ok(at >= 0);
  const related = template.slice(at, template.indexOf('\n}\n', at));
  assert.match(related, /return keyed\(`\$\{context\.collection \|\| ''\}:\$\{context\.recordId \|\| ''\}:\$\{groupKey\}`, html`/u);
  assert.match(related, /port-group=\$\{groupKey\}/u);
});

test('sf-view asks for its port again when its owner, record or group is written again', () => {
  assert.match(list, /const PORT_CONTEXT = \["port-owner", "port-record", "port-group"\];/u);
  assert.match(body(list, '    static get observedAttributes() {'), /\.\.\.PORT_CONTEXT/u);
  assert.match(body(list, '    attributeChangedCallback(name, previous, next) {'),
    /if \(PORT_CONTEXT\.includes\(name\) && this\._controller\) this\._askPortAgain\(\);/u);
  const again = body(list, '    _askPortAgain() {');
  for (const step of [/this\.epoch \+= 1;/u, /this\.hostPort = null;/u, /this\._portRequested = false;/u,
    /\.\.\.copy\(HISTORY_EMPTY\)/u, /this\._historyQuery = this\._readHistoryQuery\(\);/u, /this\._requestHostPort\(\);/u]) {
    assert.match(again, step);
  }
  const key = body(list, '    get historyKey() {');
  assert.match(key, /const port = this\.portGroup \? `port:\$\{this\.portOwner \?\? ""\}:\$\{this\.portRecord \?\? ""\}:\$\{this\.portGroup\}` : "";/u);
  // 1.51.2 (desk R2): the group joins the list's own name, so a named list
  // given another group does not open it on the old group's page.
  assert.match(key, /if \(own\) return port \? `\$\{own\}\|\$\{port\}` : own;/u);
  // 1.51.3 (desk R2-a): also while the person's focus is in the box.
  assert.match(again, /this\._syncSearchBoxes\(this\.query\.search \?\? "", \{focused: true\}\);/u);
  assert.match(body(list, '    _syncSearchBoxes(value, {focused = false} = {}) {'),
    /\(focused \|\| !table\.contains\(document\.activeElement\)\)/u);
});

test('the feed lands on the section it opens on; no scroll before the person acts is a turn (1.39.1)', () => {
  const spy = body(properties, '    _spyFeed() {');
  assert.match(spy, /if \(this\._feedLanding\) \{\n\s+this\._holdFeedLanding\(\);\n\s+return;/u);
  assert.ok(spy.indexOf('this._feedLanding') < spy.indexOf('this._sectionChanged(previous)'));
  const land = body(properties, '    _landFeed(key) {');
  assert.match(land, /new ResizeObserver\(\(\) => this\._holdFeedLanding\(\)\)/u);
  // WebKit has no scroll anchoring: the quiet end waits for the related lists' answers.
  const hold = body(properties, '    _holdFeedLanding() {');
  assert.match(hold, /\|\| !this\._feedListsAnswered\(\)\) \{/u);
  // 1.39.2 (desk R1-a): with no section asked for, every hold (a scroll, the
  // feed growing, the page's load) and the quiet end read the spy again.
  assert.match(hold, /\} else \{\n\s+this\._takeFeedSpyQuietly\(\);\n\s+\}/u);
  assert.match(hold, /if \(!landing\.key\) this\._takeFeedSpyQuietly\(\);\n\s+this\._endFeedLanding\(\);/u);
  const quietly = body(properties, '    _takeFeedSpyQuietly() {');
  assert.doesNotMatch(quietly, /_sectionChanged|sfEmit/u);
  assert.match(body(properties, '    _feedListsAnswered() {'), /state !== "loading"/u);
  assert.match(land, /for \(const type of LANDING_ACTS\) globalThis\.addEventListener\?\.\(type, end, options\);/u);
  assert.match(properties, /const LANDING_ACTS = \["wheel", "touchstart", "keydown", "pointerdown", "mousedown"\];/u);
  assert.match(hold, /\(page \? globalThis : scroller\)\.scrollTo\?\.\(\{top, behavior: "instant"\}\)/u);
  const load = body(properties, '    async load(reason = "requested") {');
  assert.match(load, /this\._feedLanding = \{key: shown \? String\(shown\) : null\};/u);
  assert.match(load, /requestAnimationFrame\(\(\) => this\._landFeed\(shown\)\)/u);
  assert.match(body(properties, '    selectSection(key, {quiet = false} = {}) {'), /if \(quiet\) this\.whenRendered\?\.\(\(\) => this\._landFeed\(key\), \{next: true\}\);/u);
});

test('the card raises sf-view-properties-section when the person turns to another section', () => {
  const declared = json('src/smart/view-properties/component.json').events.section;
  assert.deepEqual(Object.keys(declared.carries), ['section', 'record_id']);
  assert.equal(declared['own-verb'], true);
  const manifest = json('src/smart/view-properties/smart.manifest.json');
  assert.ok(manifest.events['sf-view-properties-section']);
  assert.ok(manifest.composition.declarative.events.includes('sf-view-properties-section'));
  assert.match(body(properties, '    _sectionChanged(previous) {'),
    /this\.sfEmit\("section", \{section: this\.selectedSection, record_id: this\.recordId \|\| null\}\);/u);
  assert.match(body(properties, '    selectSection(key, {quiet = false} = {}) {'), /if \(!quiet\) this\._sectionChanged\(previous\);/u);
  assert.match(body(properties, '    _spyFeed() {'), /this\._sectionChanged\(previous\);/u);
});

test('the attribute section opens the card on that section, before the answered one and the address', () => {
  const component = json('src/smart/view-properties/component.json');
  assert.equal(component.settings.section.type, 'string');
  const manifest = json('src/smart/view-properties/smart.manifest.json');
  assert.ok(manifest.inputs.properties.section);
  assert.ok(manifest.composition.declarative.props.includes('section'));
  assert.match(body(properties, '    static get observedAttributes() {'), /"section"\]/u);
  const load = body(properties, '    async load(reason = "requested") {');
  assert.match(load, /const requested = known \? null : this\.requestedSection;/u);
  assert.match(load, /this\.selectedSection = requested \?\? \(answered \?/u);
  assert.match(load, /answer\.section !== undefined && answer\.section !== null/u);
  assert.match(body(properties, '    attributeChangedCallback(name, previous, next) {'),
    /name === "section"[\s\S]*?this\.selectSection\(next, \{quiet: true\}\)/u);
});

test('the versions say it', () => {
  // sf-view-properties moved on to 1.40.0 (the client key of a save, and the feed's follow-ups
  // of fix/view-feed-landing-r1a, written there as 1.39.2); sf-view to 1.51.3 (a focused search box
  // follows the group). 1.39.1 and 1.51.2 stay journalled. The Z-031/Z-032 round moved them on
  // (sf-view-properties 1.40.1, the quick editor's padding; sf-view 1.52.0, saved filters only
  // where the host keeps them); 1.40.0 and 1.51.3 stay journalled. Port 1.18.0 moved sf-view
  // to 1.53.0; 1.52.0 stays journalled. Desk note N3 (a conflict whose list no longer holds the
  // open set) moved it to 1.53.1, the toolbar's two rows to 1.53.2, the column window's reset to 1.53.3, «Очистить» after a refused filter to 1.53.4, no retry under a refusal to 1.53.5, no write over a filter that did not open to 1.53.6, nor over a view to 1.53.7, the set as opened to 1.53.8; 1.53.0 stays journalled. One error at a field: sf-view-properties 1.40.2.
  assert.ok(json('src/smart/view/component.json')['x-history'].some((one) => one.version === '1.52.0'));
  assert.ok(json('src/smart/view/component.json')['x-history'].some((one) => one.version === '1.53.0'));
  for (const [folder, version] of [['view-properties', '1.47.39'], ['view', '1.57.15']]) {
    assert.equal(json(`src/smart/${folder}/component.json`).version, version);
    assert.equal(json(`src/smart/${folder}/smart.manifest.json`).version, version);
  }
  assert.ok(json('src/smart/view-properties/component.json')['x-history'].some((one) => one.version === '1.40.0'));
  for (const [folder, version] of [['view-properties', '1.39.1'], ['view', '1.51.2'], ['view', '1.51.3']]) {
    const component = json(`src/smart/${folder}/component.json`);
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, 'patch');
    assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.to === version));
  }
});
