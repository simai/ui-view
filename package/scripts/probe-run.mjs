// One browser probe run for scripts/run-browser-probes.mjs, and what its source
// says of the live icon service.
import {spawnSync} from 'node:child_process';
import {closeSync, mkdirSync, openSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';

// Runs a probe with everything it says in <logs>/<name>.log, stdout and stderr
// in the order they came. The report keeps a tail of it, and the tail of a probe
// that prints its results after its failures held no failure at all (view round
// 1.28.4); the file keeps the rest. A file, not a pipe: no limit on its size,
// and what was said before a crash is there. A probe that passes leaves no log.
export function runProbe({name, path, args = [], cwd, logs}) {
  mkdirSync(logs, {recursive: true});
  const log = join(logs, `${name}.log`);
  const out = openSync(log, 'w');
  let result;
  try {
    result = spawnSync(process.execPath, [path, ...args], {cwd, stdio: ['ignore', out, out]});
  } finally {
    closeSync(out);
  }
  if (result.status === 0) {
    rmSync(log, {force: true});
    return {passed: true};
  }
  const tail = readFileSync(log, 'utf8').trim().split('\n').slice(-3).join(' ').slice(-400);
  const ended = result.error?.message ?? (result.signal ? `ended by ${result.signal}` : '');
  return {passed: false, said: [ended, tail].filter(Boolean).join(': '), log};
}

// Whether a probe's page asks https://icons.simai.io for its glyphs: it starts
// the Framework's core and neither turns the icon subset off nor answers that
// host itself. Such a probe reads the network: a slow or failing service is a
// red probe with nothing wrong in the set.
export function asksLiveIcons(source) {
  if (!/core\.js\b|sfPath|component-probes?\b|package-manifest/u.test(source)) return false;
  return !/icons:\s*\{[^}]*(?:enabled:\s*false|subsetHost)|SF_ICON_SUBSET_(?:ENABLED\s*=\s*false|HOST)|route\([^)]*icons\.simai\.io/u.test(source);
}
