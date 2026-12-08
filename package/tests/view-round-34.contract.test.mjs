// View round 34 (Larena's list step, 20 admin screens): a page whose name is
// drawn by sf-header-page showed it twice, because the list head (head="list")
// always drew its title row. no-heading on sf-view takes the row away.
// - a boolean attribute, not a chrome word (a word would take the title off
//   every page whose chrome already names parts);
// - the row's node leaves the head and comes back: nothing is hidden, so no
//   heading stays for a screen reader and no gap stays for the eye;
// - the head's template is not touched: without the attribute the head is
//   what it was;
// - declared in component.json and in the generated manifest, with the
//   version journalled.
// The behaviour is held in a browser by tests/browser/view-no-heading.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-08-view-r34-list-title.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const view = read('src/smart/view/index.js');
const head = read('src/smart/view/js/head.js');

// A head as render() sees it: the nodes directly under the root.
function fakeHead({bare, withTitle = true}) {
  const title = {name: 'title', remove() { root.children = root.children.filter((one) => one !== title); }};
  const row = {name: 'row'};
  const root = {
    children: withTitle ? [title, row] : [row],
    querySelector: (selector) => (selector === ':scope > [data-title]' ? root.children.find((one) => one.name === 'title') ?? null : null),
    prepend(node) { root.children = [node, ...root.children]; },
  };
  return {root, view: {noHeading: bare}, _titleRow: null, title, row};
}
const block = head.slice(head.indexOf('const titleRow = root.querySelector(":scope > [data-title]");'), head.indexOf('const name = this.view.getAttribute("heading")'));
const sync = new Function('root', block);

test('1: no-heading is a boolean attribute of sf-view, observed, "false" as absent', () => {
  assert.match(view, /"head", "heading", "no-heading", "paging"/u, 'a change draws the head again');
  const getter = view.split('    get noHeading() { return ')[1].split('; }')[0];
  const read = (value) => new Function(`return ${getter}`).call({hasAttribute: () => value !== null, getAttribute: () => value});
  assert.equal(read(null), false);
  assert.equal(read(''), true);
  assert.equal(read('no-heading'), true);
  assert.equal(read('false'), false);
  // Not a chrome word: the parts of chrome are what they were.
  const parts = new Function(`return ${view.split('const CHROME_PARTS = ')[1].split(';\n')[0]};`)();
  assert.ok(!parts.includes('title') && !parts.includes('heading') && !parts.includes('no-heading'));
});

test('2: the title row leaves the head and the same node comes back first', () => {
  assert.ok(block.length > 100, 'render() holds the title row block');
  const one = fakeHead({bare: true});
  sync.call(one, one.root);
  assert.deepEqual(one.root.children.map((node) => node.name), ['row'], 'the row is out of the tree, not hidden');
  assert.equal(one._titleRow, one.title, 'kept');
  sync.call(one, one.root);
  assert.deepEqual(one.root.children.map((node) => node.name), ['row'], 'a second render changes nothing');
  one.view.noHeading = false;
  sync.call(one, one.root);
  assert.deepEqual(one.root.children, [one.title, one.row], 'the same node, first');
  assert.equal(one._titleRow, null);
  // A head rebuilt (a phone turned) while the attribute stands: the new row goes too.
  const rebuilt = fakeHead({bare: true});
  rebuilt._titleRow = {name: 'title', stale: true};
  sync.call(rebuilt, rebuilt.root);
  assert.equal(rebuilt._titleRow, rebuilt.title, 'the head\'s own row is the one kept');
});

test('3: without the attribute nothing is touched', () => {
  const one = fakeHead({bare: false});
  sync.call(one, one.root);
  assert.deepEqual(one.root.children, [one.title, one.row]);
  // The template of the head still writes the row in both modes, as before.
  assert.equal(head.split('<div class="sf-view-head-title" data-title>\n                 <h2 class="sf-view-head-name"><span data-name></span></h2>\n               </div>').length - 1, 2);
  assert.doesNotMatch(head, /titleRow\.hidden|data-title hidden/u, 'the row is never hidden');
  assert.doesNotMatch(read('src/smart/view/js/head.css'), /sf-view-head-title\[hidden\]/u);
});

test('4: the first paint holds no title row with it', () => {
  assert.match(view, /\$\{this\.noHeading \? "" : `<div>\$\{bar\}<\/div>`\}\$\{headRow \?/u);
});

test('5: sf-view 1.49.0 declared, journalled, described and probed', () => {
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.deepEqual({type: component.settings['no-heading'].type, default: component.settings['no-heading'].default}, {type: 'boolean', default: false});
  // The manifest does not deny the attribute the code ships.
  assert.equal(manifest.inputs.properties['no-heading']?.type, 'boolean');
  assert.equal(manifest.inputs.properties['no-heading'].default, false);
  assert.ok(manifest.composition.declarative.props.includes('no-heading'));
  const entry = component['x-history'].find((one) => one.version === '1.49.0');
  assert.equal(entry?.kind, 'minor');
  assert.match(entry.evidence, /2026-12-08-view-r34-list-title/u);
  assert.ok(component['x-registry'].compatibility.migrations.some((one) => one.to === '1.49.0'));
  assert.ok(manifest.compatibility.migrations.some((one) => one.to === '1.49.0'));
  // The name of the list is still the view's aria-label alone.
  assert.deepEqual(component.accessibility.name.from, ['aria-label']);
  assert.match(read('src/smart/view/docs.md'), /\*\*Без строки заголовка\*\* \(с версии 1\.49\.0\): `no-heading`/u);
  assert.ok(existsSync(resolve(root, 'tests/browser/view-no-heading.browser.mjs')));
});
