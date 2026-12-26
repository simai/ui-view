#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A link in a cell of sf-view opens its record through the host (sf-view 1.54.2;
// Larena, a file deleted in another window). Real clicks, the stub host answering
// its own way:
// - refused, with the host's words and without: the words are on screen, the list
//   and the address stay; a click on the title of the same row says the same;
// - unavailable, a rejected call: the page goes to the link's address;
// - applied: the page stays, nothing is said;
// - Ctrl or Cmd with the click, the middle button: the browser's own, a new tab,
//   and the host is not asked;
// - Enter on the link: as the click.
// The host is told the record, the field and the address. 1440 and 1024, where the
// rows are a table, and 390, where they are a list (sf-view-table 1.46.2; Larena, a
// file's preview on a phone; the page names no layout, layout="table" would keep the
// table there); three loads; the console clean.
// A new-tab scene writes down, green or red, the tab's address at once and after the
// wait, whether it loaded, what it asked, and the press: was it cancelled.
// PROBE_ONLY="middle 1440 load 1" runs the scenes whose name holds that text.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync, writeFileSync} from 'node:fs';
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



const HREF = '/files/7';
const ONLY = process.env.PROBE_ONLY ?? '';
const REFUSED = 'Файл не найден: его удалили. Обновите список.';
const CASES = [
  {type: 'refused', said: REFUSED}, {type: 'silent', said: 'Действие отклонено.'},
  {type: 'unavailable', leaves: true}, {type: 'broken', leaves: true}, {type: 'applied'},
  {type: 'modifier', tab: true}, {type: 'middle', tab: true},
  {type: 'applied', enter: true}, {type: 'refused', said: REFUSED, enter: true}, {type: 'unavailable', leaves: true, enter: true},
];
const PAGE = `<!doctype html>
<html lang="ru" class="theme-light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Файлы" heading="Файлы" head="list" collection="files" size="1/2">
  <sf-view-table slot="content" aria-label="Файлы"></sf-view-table>
</sf-view></main>
<script>
(function(){
  window.__asked=[];window.__told=[];window.__mode='applied';
  var port={version:'1.18.0',capabilities:['row-actions'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};
      if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:{
        columns:[{key:'title',label:'Название',role:'title'},{key:'file',label:'Файл',renderer:'link'}],total:1,
        records:[{id:'7',revision:'1',actions:['view'],title:'Договор',file:{text:'Открыть файл',href:'${HREF}'}}],
        echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:20}}});
      window.__asked.push(intent);window.__told.push(p);
      var m=window.__mode;
      if(m==='refused')return Promise.resolve({answer:'refused',reason:'record-missing',message:'${REFUSED}'});
      if(m==='silent')return Promise.resolve({answer:'refused',reason:'record-missing'});
      if(m==='unavailable')return Promise.resolve({answer:'unavailable',reason:'down'});
      if(m==='broken')return Promise.reject(new Error('No connection'));
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
// The new-tab scenes always run in Playwright's own headless shell. In Chrome
// (PROBE_CHANNEL) the first request of a tab the page opens passes context.route
// by, probe.test does not exist, and the tab ends on chrome-error:// with the
// link and the press right (run of 2026-12-26: 18 scenes, served 0).
const tabs = process.env.PROBE_CHANNEL ? await chromium.launch() : browser;
try {
  for (const width of [1440, 1024, 390]) for (let load = 1; load <= 3; load += 1) for (const want of CASES) {
    const scene = `${want.type}${want.enter ? ' by Enter' : ''} ${width} load ${load}`;
    if (!scene.includes(ONLY)) continue;
    const result = {scene};
    // Below 44rem the rows are a list: a value, not a cell.
    const place = (key) => (width < 704 ? (key === 'title' ? '#v .sf-table-list-title' : `#v .sf-table-list-value[data-key="${key}"]`) : `#v td[data-key="${key}"]`);
    const fail = (check, got = null) => failures.push({scene, check, got});
    const context = await (want.tab ? tabs : browser).newContext({viewport: {width, height: 900}});
    const served = [];
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === HREF) served.push(path);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE});
      if (path === HREF) return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><link rel="icon" href="data:,"><p id="file">file</p>'});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const path = () => new URL(page.url()).pathname;
    const link = page.locator(`${place('file')} a[href="${HREF}"]`).first();
    const press = async () => {
      if (!want.enter) return link.click();
      await link.focus();
      await page.keyboard.press('Enter');
    };
    const words = () => page.getByText(want.said, {exact: true}).filter({visible: true});
    try {
      await page.goto('http://probe.test/');
      await link.waitFor({state: 'visible', timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await page.evaluate((mode) => { window.__mode = mode; }, want.type);
      if (want.tab) {
        // Read after every listener has had the press.
        await page.evaluate(() => {
          window.__press = [];
          for (const type of ['click', 'auxclick']) window.addEventListener(type, (event) => {
            const on = event.composedPath()[0]?.closest?.('a[href]')?.getAttribute('href') ?? null;
            setTimeout(() => window.__press.push({type, button: event.button, ctrl: event.ctrlKey, meta: event.metaKey, cancelled: event.defaultPrevented, on}));
          }, true);
        });
        const requests = [];
        context.on('request', (request) => { if (new URL(request.url()).pathname === HREF) requests.push(request.url()); });
        context.on('requestfailed', (request) => { if (new URL(request.url()).pathname === HREF) requests.push(`failed: ${request.failure()?.errorText}`); });
        const opened = context.waitForEvent('page');
        await link.click(want.type === 'middle' ? {button: 'middle'} : {modifiers: ['ControlOrMeta']});
        const tab = await opened;
        const record = result.tab = {at_once: tab.url()};
        try { await tab.waitForURL(`**${HREF}`); } finally {
          const soon = (promise) => Promise.race([promise.catch((error) => `error: ${String(error.message).split('\n')[0]}`),
            new Promise((done) => setTimeout(done, 3000, 'no answer in 3 s'))]);
          Object.assign(record, {after: tab.url(), state: await soon(tab.evaluate(() => `${document.readyState}, ${document.visibilityState}`)),
            requests, served: served.length, press: await soon(page.evaluate(() => window.__press))});
        }
        if ((await page.evaluate(() => window.__asked)).length) fail('the host is not asked');
        if (path() !== '/') fail('the list stays', page.url());
      } else if (want.leaves) {
        await press();
        await page.waitForURL(`**${HREF}`);
        await page.locator('#file').waitFor();
      } else {
        await press();
        if (want.said) await words().first().waitFor();
        await page.waitForTimeout(600);
        if (path() !== '/') fail('the list stays', page.url());
        if (!await link.isVisible()) fail('the row is on screen');
        const asked = await page.evaluate(() => window.__asked);
        if (JSON.stringify(asked) !== '["record.open"]') fail('the host is asked once', asked);
        const told = await page.evaluate(() => window.__told[0]);
        if (String(told?.record_id) !== '7' || told?.field !== 'file' || told?.href !== HREF) fail('the host is told the record, the field and the address', told);
        if (want.said) {
          // The title of the same row says the same.
          await page.reload();
          await link.waitFor({state: 'visible', timeout: 20000});
          await page.waitForTimeout(400);
          await page.evaluate((mode) => { window.__mode = mode; }, want.type);
          await page.locator(place('title')).getByText('Договор', {exact: true}).click();
          await words().first().waitFor();
          if (path() !== '/') fail('the list stays after the title', page.url());
        } else if (await page.locator('#v [role="alert"]').filter({visible: true}).count()) fail('nothing is said');
      }
    } catch (error) { fail(`probe error: ${String(error.message).split('\n')[0]}`); }
    if (errors.length) fail('the console is clean', errors);
    results.push(result);
    await context.close();
  }
} finally {
  await browser.close();
  if (tabs !== browser) await tabs.close();
}
const report = {probe: 'view-reference-refused', result: failures.length ? 'VIEW_REFERENCE_REFUSED_FAIL' : 'VIEW_REFERENCE_REFUSED_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
