import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {coreNames, realRenderers} from './fixtures/real-renderers.mjs';
import {sfPaths} from './fixtures/sf-names.mjs';

// The table asked SF.fieldRenderers.dateFilter for isEmptyFilterEntry,
// buildFilterRequest and dateFilterChipText for six weeks. They were never there,
// every call stood behind «if it is a function», and the tests ran a stand-in with
// the same wrong names (2026-12-30). Each name of the page's SF that the set calls
// is one the Framework publishes: by core's list, and the renderers by the module.
const renderers = await realRenderers();
const known = coreNames();
const SMART = new URL('../src/smart/', import.meta.url);
const {components} = JSON.parse(readFileSync(process.env.SET_ROOT ? `${process.env.SET_ROOT}/set.json` : new URL('../set.json', import.meta.url), 'utf8'));
const folders = [...components.map(({folder}) => folder), 'view-common'];

const wrong = (path) => {
  const [, first, ...rest] = path.split('.');
  const name = `SF.${first}`;
  if (!known.has(name)) return `${path}: core names no ${name}`;
  if (name === 'SF.fieldRenderers') {
    let held = renderers;
    for (const part of rest) {
      if (held == null || !(part in Object(held))) return `${path}: the renderers have no ${part}`;
      held = held[part];
    }
    return null;
  }
  const members = known.get(name);
  return rest.length && members && !members.has(rest[0]) ? `${path}: ${name} has no ${rest[0]}` : null;
};

test('every name of SF the set calls is one the Framework publishes', () => {
  const found = new Set();
  const faults = [];
  for (const folder of folders) {
    for (const file of readdirSync(new URL(`${folder}/`, SMART), {recursive: true}).filter((one) => /\.m?js$/u.test(one))) {
      for (const path of sfPaths(readFileSync(new URL(`${folder}/${file}`, SMART), 'utf8'))) {
        found.add(path);
        const fault = wrong(path);
        if (fault) faults.push(`${folder}/${file} ${fault}`);
      }
    }
  }
  assert.deepEqual(faults, []);
  // The reader itself sees what it is for.
  for (const path of ['SF.fieldRenderers.dateFilter.isEmptyEntry', 'SF.fieldRenderers.filterWindow.open', 'SF.Position.anchor', 'SF.menu.open']) assert.ok(found.has(path), path);
});

test('a wrong name is seen however it is written', () => {
  const source = `
class A {
    dateFilterApi() {
        const api = globalThis.SF?.fieldRenderers?.dateFilter;
        return api && typeof api.isEmptyFilterEntry === "function" ? api : null;
    }

    chip() {
        const api = this.dateFilterApi();
        return api.dateFilterChipText();
    }

    other() {
        const api = this.rest();
        return api.notOfSF();
    }
}
const place = () => globalThis.SF?.Position || Own;
place().anchorTo();
globalThis.SF?.menus?.open?.();
`;
  assert.deepEqual(sfPaths(source).map(wrong).filter(Boolean).map((one) => one.split(':')[0]), ['SF.Position.anchorTo',
    'SF.fieldRenderers.dateFilter.dateFilterChipText', 'SF.fieldRenderers.dateFilter.isEmptyFilterEntry', 'SF.menus.open']);
});
