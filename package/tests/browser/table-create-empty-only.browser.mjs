#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 32 (Larena «Файлы», UX acceptance F6, msg-6e0c60b93f794a5cb975):
// sf-view-table creatable="empty" draws the create action in the empty list
// alone -- the screen's head already carries it, and with the toolbar's
// button as well the screen showed «Загрузить» three times. By real presses,
// served through the Loader, 1440 and 390, light and dark:
// - creatable="empty", no rows: the toolbar has no create button; the empty
//   list has one, with the table's create-text; a press on it raises the
//   table's create intent (sf-table-create-intent), as the toolbar's does;
// - creatable="empty" with rows: no create button anywhere;
// - unchanged: no attribute -- the toolbar's button and the empty list's;
//   creatable="false" -- neither;
// - the console is clean.
// R32_LOADS=3 runs each look three times.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const mounts = [['/distr/core/', join(out, 'core', 'core')], ['/distr/rule/', join(out, 'core', 'rule')],
  ['/distr/component/', join(out, 'component', 'component')], ['/distr/utility/', join(out, 'utility', 'utility')],
  ['/distr/smart/', join(out, 'smart', 'smart')]];
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.html': 'text/html', '.png': 'image/png'};
const file = (path) => {
  for (const [prefix, root] of mounts) {
    if (!path.startsWith(prefix)) continue;
    const target = resolve(root, path.slice(prefix.length));
    if (target.startsWith(root + sep) && existsSync(target) && statSync(target).isFile()) return target;
  }
  return null;
};

const table = (id, creatable) => `<section style="margin-block-end:24px"><sf-view-table id="${id}" aria-label="Файлы" create-text="Загрузить"`
  + ` empty-text="Здесь пока нет файлов"${creatable === null ? '' : ` creatable="${creatable}"`}></sf-view-table></section>`;
const PAGE = (theme) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r32', pluginListVersion: 'r32', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main>
${table('empty-only', 'empty')}
${table('empty-only-rows', 'empty')}
${table('default', null)}
${table('off', 'false')}
</main>
<script>
(function(){
  window.__created=[];
  var columns=[{key:'name',label:'Название',role:'title'},{key:'size',label:'Размер'}];
  customElements.whenDefined('sf-view-table').then(function(){
    document.querySelectorAll('sf-view-table').forEach(function(t){
      t.addEventListener('sf-table-create-intent',function(){window.__created.push(t.id)});
      var rows=t.id==='empty-only-rows'?[{id:'f1',name:'Договор.pdf',size:'120 КБ'}]:[];
      t.setTableData({columns:columns,rows:rows});
    });
  });
})();
</script></body></html>`;

const LOADS = Number(process.env.R32_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

const look = (page) => page.evaluate(() => {
  // The Framework's button hosts are display: contents (no box of their own):
  // a control is shown when its inner button is.
  const shown = (node) => Boolean(node && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
  const of = (id) => {
    const host = document.getElementById(id);
    const empty = host.querySelector('sf-empty-state');
    const emptyButtons = [...(empty?.querySelectorAll('button') ?? [])].filter(shown)
      .map((node) => (node.textContent || '').trim()).filter(Boolean);
    // Every create control outside the empty list: the toolbar's button (text
    // or the compact list's «+» icon).
    const toolbar = [...host.querySelectorAll('button')].filter((node) => !node.closest('sf-empty-state') && shown(node))
      .filter((node) => node.closest('sf-button-icon')?.getAttribute('icon') === 'add' || (node.textContent || '').trim() === 'Загрузить');
    return {empty: Boolean(empty && [empty, ...empty.querySelectorAll('*')].some(shown)), emptyButtons: [...new Set(emptyButtons)], toolbarCreate: toolbar.length};
  };
  return {emptyOnly: of('empty-only'), emptyOnlyRows: of('empty-only-rows'), byDefault: of('default'), off: of('off'), created: [...window.__created]};
});

try {
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const width of [1440, 390]) {
    const phone = width < 768;
    const entry = {width, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    try {
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => document.querySelector('#default sf-empty-state') && document.querySelector('#empty-only-rows [data-row-id]'), null, {timeout: 15000});
      await page.waitForTimeout(1000);
      entry.seen = await look(page);
      const s = entry.seen;
      want(s.emptyOnly.empty && s.emptyOnly.emptyButtons.includes('Загрузить'), `creatable="empty": the empty list's button: ${JSON.stringify(s.emptyOnly)}`);
      want(s.emptyOnly.toolbarCreate === 0, `creatable="empty": no create button in the toolbar: ${JSON.stringify(s.emptyOnly)}`);
      want(!s.emptyOnlyRows.empty && s.emptyOnlyRows.toolbarCreate === 0, `creatable="empty" with rows: no create anywhere: ${JSON.stringify(s.emptyOnlyRows)}`);
      want(s.byDefault.empty && s.byDefault.emptyButtons.includes('Загрузить') && s.byDefault.toolbarCreate === 1,
        `no attribute: the toolbar's button and the empty list's (unchanged): ${JSON.stringify(s.byDefault)}`);
      want(s.off.empty && s.off.emptyButtons.length === 0 && s.off.toolbarCreate === 0, `creatable="false": neither (unchanged): ${JSON.stringify(s.off)}`);
      // A real press on the empty list's button raises the create intent.
      const button = page.locator('#empty-only sf-empty-state button').filter({hasText: 'Загрузить'}).first();
      await button.waitFor({state: 'visible', timeout: 8000});
      await button.scrollIntoViewIfNeeded();
      if (phone) await button.tap(); else await button.click();
      await page.waitForTimeout(400);
      entry.created = await page.evaluate(() => [...window.__created]);
      want(entry.created.length === 1 && entry.created[0] === 'empty-only', `the press raises the create intent: ${JSON.stringify(entry.created)}`);
      if (process.env.R32_SHOTS) await page.screenshot({path: join(process.env.R32_SHOTS, `table-create-empty-${width}-${theme}.png`), fullPage: true});
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'table-create-empty-only', result: failures.length ? 'TABLE_CREATE_EMPTY_ONLY_FAIL' : 'TABLE_CREATE_EMPTY_ONLY_OK',
  runs: results.length, failures, results: results.map(({width, theme, load, seen, created}) => ({width, theme, load, seen, created}))}, null, 1));
if (failures.length) process.exit(1);
