import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';

// The gate runner kept the last three lines of a failed probe and nothing else.
const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// In the overlay the set's scripts are one level up; in the repository beside tests/.
const setRoot = [here, resolve(here, '..')].find((root) => existsSync(join(root, 'scripts', 'run-browser-probes.mjs')) && existsSync(join(root, 'set.json')));
const skip = setRoot ? false : 'the package scripts are not beside the overlay';
const {asksLiveIcons, runProbe} = setRoot ? await import(pathToFileURL(join(setRoot, 'scripts', 'probe-run.mjs')).href) : {};

const probe = (source) => {
  const root = mkdtempSync(join(tmpdir(), 'probe-run-'));
  const path = join(root, 'one.mjs');
  writeFileSync(path, source);
  return {root, run: () => runProbe({name: 'one', path, args: ['said'], cwd: root, logs: join(root, 'logs', 'deep')}), end: () => rmSync(root, {force: true, recursive: true})};
};

test('a failed probe leaves everything it said, however much, in the order it came', {skip}, () => {
  const one = probe(`import {writeSync} from 'node:fs';
writeSync(2, 'the failure ' + process.argv[2] + '\\n');
for (let at = 0; at < 40; at += 1) writeSync(1, 'x'.repeat(65535) + '\\n');
writeSync(1, 'the end\\n');
process.exit(1);`);
  try {
    const {passed, said, log} = one.run();
    assert.equal(passed, false);
    assert.ok(said.endsWith('the end') && said.length <= 400, 'the report keeps a tail');
    const full = readFileSync(log, 'utf8');
    assert.ok(full.startsWith('the failure said\n') && full.endsWith('the end\n'));
    assert.ok(full.length > 2 ** 21, 'past the 1 MB a pipe would hold');
  } finally { one.end(); }
});

test('a probe that crashes says how; one that passes leaves no log', {skip}, () => {
  const killed = probe("console.log('began'); process.kill(process.pid, 'SIGKILL'); setInterval(() => {}, 1000);");
  const passed = probe("console.log('fine');");
  try {
    const got = killed.run();
    assert.equal(got.passed, false);
    assert.match(got.said, /SIGKILL/u);
    assert.deepEqual(passed.run(), {passed: true});
    assert.equal(existsSync(join(passed.root, 'logs', 'deep', 'one.log')), false);
  } finally { killed.end(); passed.end(); }
});

test('the runner reports the log, and which probes ask the live icon service', {skip}, () => {
  const runner = readFileSync(join(setRoot, 'scripts', 'run-browser-probes.mjs'), 'utf8');
  assert.match(runner, /results\.failed\.push\(\{name, said, log\}\)/u);
  assert.match(readFileSync(join(setRoot, 'scripts', 'gates.sh'), 'utf8'), /run-browser-probes\.mjs" "\$free" "\$output" \$sets --logs "\$logs\/probes"/u);
  const read = (name) => readFileSync(join(setRoot, 'tests', 'browser', `${name}.browser.mjs`), 'utf8');
  for (const name of ['row-menu-button', 'property-view-one-error', 'property-view-rtl-phone']) assert.equal(asksLiveIcons(read(name)), true, name);
  for (const name of ['package-define-guard', 'host-port-request', 'data-view-double-registration']) assert.equal(asksLiveIcons(read(name)), false, name);
  assert.equal(asksLiveIcons("core.js SF_BOOT_CONFIG = {icons: {enabled: false}}"), false);
});
