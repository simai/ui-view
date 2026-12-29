// What a View component draws is named in its relations and in composition.uses, the shared
// code counted: the field controls come from the Framework's renderer set through view-common,
// and a check that read a component's own files alone never saw them (2026-12-29: sf-input-quantity
// in the table and the card, sf-input-choice in the table). A part nobody named is learned of when
// its tag is already drawn, and a host that copies the files composition.uses names has no file for it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

import {drawnParts} from './fixtures/drawn-parts.mjs';

const home = fileURLToPath(new URL('../src/smart/', import.meta.url));
const text = (path) => readFile(new URL(`../src/smart/${path}`, import.meta.url), 'utf8');

// Read in the shared code, never drawn: each with what keeps it out, checked below.
const NOT_DRAWN = {
  // A cell is edited in place for the short types alone (C296); a list of options is a menu.
  'view-table': ['sf-input-image', 'sf-input-lookup', 'sf-input-rich', 'sf-input-textarea', 'sf-switch'],
};
// Gaps known and not closed yet: sf-view takes nothing more in this release.
const OWED = {
  view: ['sf-confirm', 'sf-empty-state', 'sf-input-choice', 'sf-input-date', 'sf-input-quantity', 'sf-input-textarea',
    'sf-list-item', 'sf-modal', 'sf-slider-range'],
};

for (const folder of ['view', 'view-table', 'view-properties', 'view-flow', 'view-board', 'view-cards', 'view-calendar']) {
  test(`sf-${folder}: every Framework element it draws is a relation and a use`, async () => {
    const component = JSON.parse(await text(`${folder}/component.json`));
    const {composition} = JSON.parse(await text(`${folder}/smart.manifest.json`));
    const rule = await text(`${folder}/rule.js`);
    const drawn = drawnParts(`${home}${folder}`);
    const parts = [...drawn.keys()].filter((tag) => tag !== `sf-${folder}` && existsSync(`${home}${tag.slice(3)}/component.json`));
    assert.ok(parts.length > 5, `the drawn parts were read: ${parts}`);
    const excused = [...NOT_DRAWN[folder] ?? [], ...OWED[folder] ?? []];
    const missing = (named) => parts.filter((tag) => !named(tag.slice(3)) && !excused.includes(tag)).map((tag) => `${tag}: ${drawn.get(tag)}`);
    const relations = new Set(component.relations.map(({name}) => name));
    assert.deepEqual(missing((name) => relations.has(`cl-${name}`)), [], 'named in component.json relations');
    assert.deepEqual(missing((name) => rule.includes(`'cl-${name}'`)), [], 'named in rule.js');
    assert.deepEqual(missing((name) => composition.uses.includes(`smart.${name}`)), [], 'named in composition.uses');
    assert.deepEqual(excused.filter((tag) => !drawn.has(tag) || relations.has(`cl-${tag.slice(3)}`)), [], 'an excuse no longer needed is removed');
  });
}

test('the shared code is counted by what a component takes from it', () => {
  assert.match(drawnParts(`${home}view-properties`).get('sf-input-quantity') ?? '', /^field-renderers\//u);
  const cards = drawnParts(`${home}view-cards`);
  assert.match(cards.get('sf-input-color') ?? '', /renderColorCell/u);
  assert.equal(cards.has('sf-input-date'), false, 'a card shows fields and edits none');
});

test('the table edits the short types alone in a cell', async () => {
  const [, types] = (await text('view-table/index.js')).match(/SHORT_EDIT_TYPES = new Set\(\[([^\]]*)\]\)/u);
  assert.deepEqual(types.replace(/["\s]/gu, '').split(','), ['choice', 'enum', 'select', 'user', 'date', 'datetime', 'number', 'integer', 'money']);
});
