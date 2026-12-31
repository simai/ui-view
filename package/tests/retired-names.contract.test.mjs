// The Framework removes a renamed variable on a date its change journal names. A sheet or
// a script that still reads the former name gets nothing from that day on, without a word on
// the console, so the sources are compared with the journal of the pinned revision.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

// The overlay: ui-source at the pin, its journal in it, and this repository's own folders
// (SET_ROOT: where they lie).
const root = fileURLToPath(new URL('../', import.meta.url));
const packageRoot = process.env.SET_ROOT ?? root;
const journal = JSON.parse(readFileSync(join(root, 'contracts/changes/journal.json'), 'utf8'));

const retired = new Map(journal.records.filter((record) => record.kind === 'token').flatMap((record) => record.items ?? [])
  .filter((item) => String(item.from).startsWith('--')).map((item) => [item.from, item.to]));

const files = (directory) => readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
  const path = join(directory, entry.name);
  if (entry.isDirectory()) return ['static', 'lang'].includes(entry.name) ? [] : files(path);
  return /\.(?:css|js)$/u.test(entry.name) ? [path] : [];
});

test('no component of the package reads a variable the Framework has retired', () => {
  assert.ok(retired.size > 100, 'the journal names the retired variables');
  const own = readdirSync(join(packageRoot, 'src/smart'));
  assert.ok(own.length >= 8, 'the package names its components');
  const found = own.flatMap((folder) => files(join(root, 'src/smart', folder))).flatMap((path) => (
    [...readFileSync(path, 'utf8').replaceAll('\\/', '/').matchAll(/--sf-[\w/-]+/gu)]
      .filter(([name]) => retired.has(name))
      .map(([name]) => `${relative(root, path)}: ${name}, now ${retired.get(name)}`)
  ));
  assert.deepEqual([...new Set(found)], []);
});

// The former names of classes, events, looks and options the set wrote until 2027-01, with the
// name each has now (the journal's records of kind class, event, value and property).
const FORMER = [
  [/["' ]justify-(?:start|end|center|between|around)["' ]/u, 'content-main-*'],
  [/class="[^"]*(?<![\w-])bold(?![\w-])/u, 'weight-bold'],
  [/sf-sortable-intent/u, 'sf-sortable-move'],
  [/["']sf-change["']/u, 'change'],
  [/optionBadgeProps/u, 'optionBadgeLook'],
  [/scheme="secondary"/u, 'scheme="on-surface-variant"'],
  [/setAttribute\??\.?\(["'](?:top|bottom|page-sizes|show-action-for-all)["']/u, 'the list draws its own bar and sizes'],
  [/<sf-button\b[^>]*status=(?:"error"|\$\{[^}]*"error")/u, 'status="danger"'],
];

test('no component of the package writes a former class, event, look or helper', () => {
  const found = readdirSync(join(packageRoot, 'src/smart')).flatMap((folder) => files(join(root, 'src/smart', folder))).flatMap((path) => {
    const source = readFileSync(path, 'utf8');
    return FORMER.filter(([former]) => former.test(source)).map(([former, now]) => `${relative(root, path)}: ${former}, now ${now}`);
  });
  assert.deepEqual(found, []);
});
