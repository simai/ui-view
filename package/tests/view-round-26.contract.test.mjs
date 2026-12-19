import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// View round 26 (round/view-r26): the notes of DEV's r25 acceptance, the
// history gaps H-2 and Larena C97-2 / C97-3 / 9b, over the pair
// ui-22467e65a6a9. Behaviour by tests/browser/view-round-26.browser.mjs.
// Evidence: ui-control control/evidence/2026-12-04-view-r26/.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));

test('a picked view opens on a host without saved-views: one query naming it', () => {
  const head = read('src/smart/view/js/head.js');
  assert.match(head, /const opens = this\.view\.hostOffers\("saved-views"\);/u);
  assert.match(head, /if \(opens\) this\.view\.openView\?\.\(key\);\n\s+else this\.view\.refresh\?\.\("view-switch"\);/u);
});

test('a stored board holds the first paint until it is laid', () => {
  const view = read('src/smart/view/index.js');
  assert.match(view, /_endFirstPaint\([^)]*\) \{[\s\S]{0,400}?if \(this\._storedLayoutWait\) return;/u);
  assert.match(view, /this\._storedLayoutWait = held;/u);
  assert.match(view, /_reshapeFirstPaint\(\) \{/u);
});

test('bulk-actions and page-sizes are attributes of sf-view (C97-3, C97-2)', () => {
  const view = read('src/smart/view/index.js');
  assert.match(view, /"bulk-actions", "page-sizes", (\.\.\.PORT_CONTEXT, )?\.\.\.LIST_ATTRIBUTES/u);
  assert.match(view, /if \(name === "bulk-actions"\) this\._readBulkActionsAttribute\(\);/u);
  assert.match(view, /get offeredPageSizes\(\) \{\n\s+const raw = this\.getAttribute\("page-sizes"\);/u);
  const component = json('src/smart/view/component.json');
  // 1.47.0 since view round 31 (a confirmation's reason, C460); 1.46.0 stays journalled.
  assert.ok(component['x-history'].some((one) => one.version === '1.46.0'));
  assert.match(JSON.stringify(component), /page-sizes/u);
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.ok(manifest.inputs.properties['page-sizes'], 'manifest declares page-sizes');
});

test('the card asks for its edit controls before «Изменить» (no unused preloads)', () => {
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /_askForEditTags\(\) \{/u);
  assert.match(card, /this\._askForArrangingTags\(\);[\s\S]{0,200}?this\._askForEditTags\(\);/u);
  assert.match(card, /renderEditField/u);
});

test('history failures are told apart (H-2)', () => {
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /function historyAccessRefused\(reason\) \{/u);
  assert.match(card, /&& this\.historyNotOffered !== this\.recordId;/u);
  assert.match(card, /moreFailed: true, moreRetry: retry/u);
  const tpl = read('src/smart/view-properties/js/templates/default.js');
  assert.match(tpl, /moreFailed/u);
  for (const lang of ['ru', 'en']) {
    const words = read(`src/smart/view-properties/lang/${lang}.json`);
    for (const key of ['history-denied-text', 'history-retry-text', 'history-more-failed-text']) assert.match(words, new RegExp(`"${key}"`, 'u'));
  }
});

test('Enter in the table search says the search at once (9b)', () => {
  const table = read('src/smart/view-table/index.js');
  assert.match(table, /if \(event\?\.key === "Enter" && !event\.isComposing && this\._searchPendingProps\) \{/u);
});

test('component versions of round 26', () => {
  // 1.35.3 since view round 29 (rounds 28 and 29 changed the card's code);
  // 1.35.4 since view round 30 (docs: the record's action in the head, C459);
  // 1.36.0 since view round 31 (the reason of a change C460, the head at 1/2 C461);
  // 1.37.0 since view round 32 (modal="false"); 1.38.0 since view 1.26.1 (C462);
  // 1.39.0 since the record card's tabs (Larena, 2026-12-14: keyed related groups, section);
  // 1.39.1 since their follow-ups (the feed lands on its section);
  // 1.40.0 since the client key of a save (port 1.24.0, Larena T-039), which also carries
  // the feed's follow-ups (no section kept: the section at the line; written as 1.39.2 on its branch).
  // the card moved on in the Z-031/Z-032 round (1.40.1, the quick editor's padding); 1.40.0 stays journalled.
  assert.ok(json('src/smart/view-properties/component.json')['x-history'].some((one) => one.version === '1.40.0'));
  // sf-view-table moved on in view round 32 (1.43.0, creatable="empty") and in view
  // round 35 (1.44.0, the create button), joined as 1.45.0; 1.42.1 stays journalled.
  assert.ok(json('src/smart/view-table/component.json')['x-history'].some((one) => one.version === '1.42.1'));
});

test('R1: the keyboard stays in the history, Enter says the head search at once', () => {
  const card = read('src/smart/view-properties/index.js');
  assert.match(card, /const focused = this\._historyHasFocus\(\);[\s\S]{0,300}?if \(focused && answer\) this\._placeHistoryFocus\(more \? before : 0\);/u);
  assert.match(card, /if \(feed\?\.moreFailed\) target = this\.querySelector\("\.sf-property-view-history-more button"\);/u);
  const head = read('src/smart/view/js/head.js');
  assert.match(head, /if \(search && event\.key === "Enter" && !event\.isComposing && this\._searchTimer\) \{/u);
});
