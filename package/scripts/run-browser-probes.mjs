#!/usr/bin/env node
// Usage: node scripts/run-browser-probes.mjs <free build output | ui distr> <package build output> [--overlay <directory>] [--logs <directory>]
//
// Runs every package browser probe (tests/browser/*.browser.mjs of this
// repository) against the package bytes laid into the free Framework they were
// built against: the free output is the directory holding core/, component/,
// utility/ and smart/ (wave-1/output of ui-builder's
// verify-product-reproducibility.cjs for the pinned ui-source revision), the
// package output the one holding smart/ (wave-1/output/package/view of
// verify-package-reproducibility.cjs). The two are combined into one output root
// with the package folders and the package rule file in smart/smart, and each
// probe gets the roots it asks for, read from the sentence it throws when it is
// not given them (as ui-source's scripts/run-browser-probes.mjs does).
//
// Everything a failed probe said is in <logs>/<probe>.log (default .probe-logs/
// of this package), named beside the tail the report keeps
// (scripts/probe-run.mjs). live_icons names the probes whose pages ask
// https://icons.simai.io: they go red when that service does not answer.
//
// The probes run from the overlay (scripts/overlay.mjs; default .overlay/,
// made by scripts/test.mjs or here when absent), so their fixtures and imports
// resolve as they did in ui-source.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {PACKAGE_COMPONENTS, PACKAGE_ROOT, materializeOverlay} from './overlay.mjs';
import {layProbeOutput} from './probe-layout.mjs';
import {asksLiveIcons, runProbe} from './probe-run.mjs';

const args = process.argv.slice(2);
// --set <id>=<output>: a released set this set requires (set.json requires_sets),
// its output holding smart/<folder> and smart/rule.js, laid under
// smart/smart/set-<id>/ (tests/browser/package-manifest-probes.browser.mjs
// declares it with that base).
const required = [];
for (let index = args.indexOf('--set'); index !== -1; index = args.indexOf('--set', index)) {
  const [id, path] = String(args[index + 1] ?? '').split('=');
  if (!/^[a-z][a-z0-9-]*$/u.test(id ?? '') || !path) throw new Error('--set takes <id>=<output of that set>');
  required.push({id, output: resolve(path)});
  args.splice(index, 2);
}
const logsAt = args.indexOf('--logs');
if (logsAt !== -1 && !args[logsAt + 1]) throw new Error('--logs takes a directory');
const logs = resolve(logsAt === -1 ? join(PACKAGE_ROOT, '.probe-logs') : args.splice(logsAt, 2)[1]);
const at = args.indexOf('--overlay');
const overlay = resolve(at === -1 ? join(PACKAGE_ROOT, '.overlay') : args[at + 1]);
const [freeInput, packageInput] = args.filter((value, index) => !value.startsWith('--') && (at === -1 || index !== at + 1));
if (!freeInput || !packageInput) throw new Error('usage: run-browser-probes.mjs <free build output> <package build output> [--overlay <directory>] [--logs <directory>]');
const built = resolve(packageInput);
if (!existsSync(overlay)) materializeOverlay(overlay);
for (const path of [...PACKAGE_COMPONENTS.map((name) => `smart/${name}`), 'smart/rule.js']) {
  if (!existsSync(join(built, path))) throw new Error(`the package output has no ${path}: ${built}`);
}
// One output root, laid out like the free one, with the package inside
// smart/smart (scripts/probe-layout.mjs): the free output, a product root or a
// ui distr, is read and never written.
const roots = layProbeOutput({free: freeInput, built, required, target: join(overlay, '.probe-output')});

// Probes that drive a served lab and take URLs; not part of a build's evidence.
const needsLab = new Set(['admin-menu-position', 'composition-routing', 'loader-hidden-tab', 'table-intents', 'table-search-caret']);
const WANTS = [
  [/Smart output root and distr root/u, () => [roots.smart, roots.core]],
  [/Core and Smart output roots/u, () => [roots.core, roots.smartParent]],
  [/Smart output root is required/u, () => [roots.smart]],
  [/Build output root is required/u, () => [roots.output]],
];

const own = readdirSync(join(PACKAGE_ROOT, 'tests', 'browser')).sort();
const results = {liveIcons: [], passed: [], failed: [], skipped: [], unknown: [], cli: own.filter((name) => name.endsWith('.cli.js'))};
for (const file of own.filter((name) => name.endsWith('.browser.mjs'))) {
  const name = file.replace('.browser.mjs', '');
  if (needsLab.has(name)) { results.skipped.push(name); continue; }
  const path = join(overlay, 'tests', 'browser', file);
  const source = readFileSync(path, 'utf8');
  const wanted = WANTS.find(([pattern]) => pattern.test(source));
  if (!wanted) { results.unknown.push(name); continue; }
  if (asksLiveIcons(source)) results.liveIcons.push(name);
  const {passed, said, log} = runProbe({name, path, args: wanted[1](), cwd: overlay, logs});
  if (passed) results.passed.push(name);
  else results.failed.push({name, said, log});
}

console.log(JSON.stringify({
  passed: results.passed.length,
  failed: results.failed,
  live_icons: {count: results.liveIcons.length, why: 'their pages ask https://icons.simai.io', names: results.liveIcons},
  skipped: {count: results.skipped.length, why: 'these drive a served lab and take URLs', names: results.skipped},
  unknown: {count: results.unknown.length, names: results.unknown},
  cli: {count: results.cli.length, why: 'page functions against a fixture server and a published runtime; not run here'},
  unaccounted: own.filter((name) => !name.endsWith('.browser.mjs') && !name.endsWith('.cli.js')),
}, null, 1));
if (results.failed.length || results.unknown.length) process.exit(1);
