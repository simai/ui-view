// A page over the built package for a browser probe: the free output with the
// set laid into smart/smart, served to http://probe.test/, each scene opened
// anew, its console held clean. A probe gives the page's markup and its steps.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {chromium, firefox, webkit} from 'playwright';

const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.html': 'text/html', '.png': 'image/png'};

const ENGINES = {chromium, firefox, webkit};

/** 1440, 768 and 390 light, three loads each; 1440 and 390 dark. */
export const SCENES = [
  {width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 3},
  {width: 390, theme: 'light', loads: 3}, {width: 390, theme: 'dark', loads: 1},
];

const document_ = (theme, body) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body>${body}</body></html>`;

/**
 * Runs `steps({page, scene, phone, want, press})` over `body` in every scene and
 * exits 1 with what was not as wanted, or prints `ok`. `body` is the markup, or
 * a function of the scene. `delay(path, scene)` holds a file back by that many ms.
 * `engines` are the browsers the scenes run in, Chromium alone when not given; a
 * scene's `engines` narrows them. Firefox has no phone of its own: its narrow scene
 * is a narrow window with touch. `scene.engine` names the browser of this run.
 * PROBE_WIDTH=<number> plays the scenes of that width alone; none of them is a failure.
 * `known` is one error of the page that is already known: `words` its message, `code` what
 * stands in the served file at the place it was thrown from, `now()` whether its moment is
 * on. All three must hold: it is printed as KNOWN then; any other error stays a failure.
 */
export async function probe({ok, body, steps, scenes: given = SCENES, delay = () => 0, engines = ['chromium'], known = null}) {
  if (!process.argv[2]) throw new Error('Build output root is required');
  const out = resolve(process.argv[2]);
  const mounts = [['/distr/core/', join(out, 'core', 'core')], ['/distr/rule/', join(out, 'core', 'rule')],
    ['/distr/component/', join(out, 'component', 'component')], ['/distr/utility/', join(out, 'utility', 'utility')],
    ['/distr/smart/', join(out, 'smart', 'smart')]];
  const file = (path) => {
    for (const [prefix, root] of mounts) {
      if (!path.startsWith(prefix)) continue;
      const target = resolve(root, path.slice(prefix.length));
      if (target.startsWith(root + sep) && existsSync(target) && statSync(target).isFile()) return target;
    }
    return null;
  };
  // The place the error was thrown from, by the first frame of its stack, and the code around it.
  const isKnown = (error) => {
    if (!known || !known.now() || !known.words.test(error.message)) return false;
    const [, at, line, column] = /(http:\/\/[^\s()]+?):(\d+):(\d+)/u.exec(error.stack ?? '') ?? [];
    const thrown = at && file(decodeURIComponent(new URL(at).pathname));
    if (!thrown) return false;
    const text = readFileSync(thrown, 'utf8').split('\n')[line - 1] ?? '';
    return known.code.test(text.slice(Math.max(0, column - 20), Number(column) + 60));
  };
  const failures = [];
  for (const engine of engines) {
  const scenes = given.filter((scene) => (!scene.engines || scene.engines.includes(engine)) && (!process.env.PROBE_WIDTH || scene.width === Number(process.env.PROBE_WIDTH))).map((scene) => ({...scene, engine}));
  if (!scenes.length) { failures.push({scene: engine, check: 'no scene to play'}); continue; }
  const browser = await ENGINES[engine].launch(engine !== 'chromium' ? {headless: true} : {headless: true, ignoreDefaultArgs: ['--hide-scrollbars'],
    ...(process.env.PROBE_CHANNEL ? {channel: process.env.PROBE_CHANNEL} : {})});
  try {
    for (const scene of scenes) for (let load = 1; load <= scene.loads; load += 1) {
      const phone = scene.width < 600;
      const want = (good, check, got = null) => { if (!good) failures.push({scene: `${engine === 'chromium' ? '' : engine} ${scene.name ?? ''} ${scene.width} ${scene.theme} load ${load}`.trim(), check, got}); };
      const context = await browser.newContext({viewport: {width: scene.width, height: phone ? 844 : 900}, colorScheme: scene.theme, hasTouch: phone, ...(engine === 'firefox' ? {} : {isMobile: phone})});
      await context.route('http://probe.test/**', async (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        const wait = delay(path, scene);
        if (wait) await new Promise((done) => { setTimeout(done, wait); });
        if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: document_(scene.theme, typeof body === 'function' ? body(scene) : body)});
        const target = file(path);
        if (!target) return route.fulfill({status: 404, body: ''});
        const type = TYPES[extname(target)] ?? 'application/octet-stream';
        return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
      });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', (error) => {
        if (isKnown(error)) console.log(`KNOWN ${engine} ${scene.name ?? ''} ${scene.width}: ${known.what}: ${error.message}`);
        else errors.push(`pageerror: ${error.message}`);
      });
      page.on('console', (message) => {
        // The Framework's own dated note on sf-tab-change (sf-menu-context's) is not the set's.
        if (message.type() === 'error' || (engine === 'chromium' && message.type() === 'warning' && !/preload|event sf-tab-change was due to leave/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
      });
      page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
      try {
        await page.goto('http://probe.test/');
        await steps({page, scene, phone, want, press: (locator) => (phone ? locator.first().tap() : locator.first().click())});
        want(errors.length === 0, 'the console is not clean', errors);
      } catch (error) {
        want(false, `probe error: ${error.message.split('\n')[0]}`, errors);
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  }
  if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
  console.log(ok);
}
