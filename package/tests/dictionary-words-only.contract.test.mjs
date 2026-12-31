// What is bundled of the dictionaries of sf-view and sf-view-table is their words
// (`runtime`), all of them: the labels of the events are for the catalogue.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const json = (path) => JSON.parse(read(path));

test('the package core hands out the words of the table, every one, and nothing else', () => {
  const source = read('src/smart/view-common/table-words.js');
  for (const locale of ['en', 'ru']) {
    assert.match(source, new RegExp(`import ${locale}File from '\\.\\./view-table/lang/${locale}\\.json';`, 'u'));
    const [, given] = source.match(new RegExp(`export const ${locale} = (\\{.*\\});`, 'u'));
    const file = json(`src/smart/view-table/lang/${locale}.json`);
    assert.deepEqual(new Function(`${locale}File`, `return ${given}`)(file), {runtime: file.runtime});
  }
});

test('sf-view gives its element the words of both languages, every one, and nothing else', () => {
  const [, given] = read('src/smart/view/index.js').match(/elementFromManifest\(manifest, \{base: PlainElement, lang: (\{.*?\}\}), source/u);
  const [en, ru] = ['en', 'ru'].map((locale) => json(`src/smart/view/lang/${locale}.json`));
  assert.deepEqual(new Function('en', 'ru', `return ${given}`)(en, ru), {en: {runtime: en.runtime}, ru: {runtime: ru.runtime}});
});
