import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// Larena, 2026-12-23: under a refusal that said why stood «Попробуйте ещё раз»
// and «Повторить», though the same question brings the same refusal. By real
// presses: tests/browser/view-refusal-no-retry.browser.mjs.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const method = (source, head) => { const at = source.indexOf(head); assert.ok(at >= 0, head); return source.slice(at, source.indexOf('\n    }\n', at) + 6); };
const view = read('src/smart/view/index.js');
const table = read('src/smart/view-table/index.js');

const errorContext = (self) => new Function('hasValue', 'pageText', 'DATA_VIEW_TEXT', `return ({${method(view, '    _errorContext() {')}})`)(
  (value) => Object.keys(value ?? {}).length > 0, (_words, key) => key, {})._errorContext.call(self);
const brick = (context) => new Function(`return ({${method(table, '    emptyBrick(dataState) {')}})`)().emptyBrick.call(
  {_emptyContext: context, size: '1/2', getAttribute: () => null, text: (key) => key, createPlace: () => 'none'}, 'error');

test('a refused query says what can help, a failure says nothing of it', () => {
  assert.deepEqual(errorContext({_queryMessage: 'Too long', _queryDeclined: true, query: {search: 'x'}}),
    {message: 'Too long', refused: true, hint: 'stateRefusedChange'});
  assert.equal(errorContext({_queryMessage: 'No', _queryDeclined: true, query: {filters: {a: 1}}}).hint, 'stateRefusedChange');
  assert.equal(errorContext({_queryMessage: 'No', _queryDeclined: true, query: {saved_filter: 'f-1'}}).hint, 'stateRefusedChange');
  assert.equal(errorContext({_queryMessage: 'No', _queryDeclined: true, query: {}}).hint, 'stateRefusedAsk');
  assert.deepEqual(errorContext({_queryMessage: 'Later', _queryDeclined: false, query: {search: 'x'}}), {message: 'Later'});
});

test('the table\'s brick: no retry under a refusal, the retry under a failure', () => {
  const refused = brick({message: 'Too long', refused: true, hint: 'Change it'});
  assert.deepEqual([refused.kind, refused.title, refused.text, refused.actions], ['error', 'Too long', 'Change it', []]);
  assert.deepEqual(brick({message: 'Later'}).actions.map(({id}) => id), ['retry']);
  assert.deepEqual(brick(null).actions.map(({id}) => id), ['retry']);
});

test('only the answer «refused» declines; the cards read the same context', () => {
  // Not a «Показать ещё» (sf-view 1.54.1): what is on screen answers the query still.
  assert.match(view, /_queryDeclined = answer\.answer === "refused" && !noAccess && !more;/u);
  assert.equal(view.match(/_queryDeclined = false;/gu).length, 2, 'no port and a broken call are failures');
  assert.match(read('src/smart/view/js/cards.js'), /\{kind: "error", \.\.\.view\._errorContext\(\)\}/u);
  for (const language of ['en', 'ru']) {
    const words = JSON.parse(read(`src/smart/view/lang/${language}.json`)).runtime;
    for (const key of ['state-refused-change', 'state-refused-ask']) assert.ok(words[key], `${language} ${key}`);
  }
});

test('the versions: sf-view 1.53.5, sf-view-table 1.45.8, sf-view-cards 1.7.2 (patch), journalled', () => {
  for (const [folder, version, from] of [['view', '1.53.5', '1.53.4'], ['view-table', '1.45.8', '1.45.7'], ['view-cards', '1.7.2', '1.7.1']]) {
    const component = JSON.parse(read(`src/smart/${folder}/component.json`));
    const manifest = JSON.parse(read(`src/smart/${folder}/smart.manifest.json`));
    assert.equal(component.version, manifest.version);
    assert.equal(component['x-history'].find((one) => one.version === version)?.kind, 'patch');
    for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
      assert.ok(migrations.some((one) => one.from === from && one.to === version));
    }
  }
});
