#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-30: «Последние 7 дней» and «Сегодня» of a date showed every
// record with the field in colour and nothing said. The host here answers as
// Larena's StorageWorkbenchDataviewPort: it takes eq, in, gt, gte, lt, lte,
// between, today, week and month, leaves any other condition out, names it in
// echo.filters_rejected and sends it back as chosen. By real presses (the
// field, the condition's list, the condition, «Применить»), for every period
// the window offers:
// - «Сегодня», «Эта неделя», «Этот месяц»: the rows of those days, the field in
//   colour, nothing said;
// - any other: either not offered (a pair whose window lists only what the host
//   names) or every row, the field not in colour, a message that names it.
// 1440, 768 and 390 light, 1440 dark; the console clean.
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

const PERIODS = ['Сегодня', 'Вчера', 'Эта неделя', 'Прошлая неделя', 'Последние 7 дней', 'Этот месяц', 'Прошлый месяц', 'Этот год', 'Последние N дней'];
const TAKEN = {'Сегодня': 'today', 'Эта неделя': 'week', 'Этот месяц': 'month'};
const PAGE = (theme) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Заявки" heading="Заявки" head="list" collection="orders" size="1/2">
  <sf-view-table slot="content" aria-label="Заявки"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20" page-sizes="20,50"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var OPS=['eq','in','gt','gte','lt','lte','between','today','week','month'];
  var FIELDS=[{key:'due',label:'Срок',type:'date',propertyType:'date',filter:{control:'date',operators:OPS,defaultOperator:'between'}}];
  var COLS=[{key:'title',label:'Заявка',role:'title'},{key:'due',label:'Срок',property_type:'date'}];
  var two=function(n){return String(n).padStart(2,'0')};
  var text=function(d){return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
  var now=new Date(),day=function(n){return text(new Date(now.getFullYear(),now.getMonth(),now.getDate()+n))};
  var monday=-((now.getDay()+6)%7);
  var SPAN={today:[day(0),day(0)],week:[day(monday),day(monday+6)],month:[text(new Date(now.getFullYear(),now.getMonth(),1)),text(new Date(now.getFullYear(),now.getMonth()+1,0))]};
  // Two of today, three of a year ago: every span takes some rows and never all.
  var ROWS=[day(0),day(0),day(-400),day(-401),day(-402)].map(function(due,i){return {id:'r'+i,revision:'1',actions:['view'],title:'Заявка '+i,due:due}});
  window.__all=ROWS.length;window.__in={};
  Object.keys(SPAN).forEach(function(key){window.__in[key]=ROWS.filter(function(row){return row.due>=SPAN[key][0]&&row.due<=SPAN[key][1]}).length});
  window.__asked=[];
  var port={version:'1.19.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:[]}});
      var q=p.query||{},chosen=q.filters||{},due=chosen.due,rows=ROWS,bad=[];window.__asked.push(q);
      if(due){if(SPAN[due.operator])rows=ROWS.filter(function(row){return row.due>=SPAN[due.operator][0]&&row.due<=SPAN[due.operator][1]});else bad=['due'];}
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:rows,total:rows.length,saved_filters:[],
        echo:{filters_chosen:q.filters_chosen||['due'],filters:chosen,filters_rejected:bad,search:q.search||'',sort:q.sort||[],page:1,per_page:20,saved_filter:null}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [{width: 1440, theme: 'light'}, {width: 1440, theme: 'dark'}, {width: 768, theme: 'light'}, {width: 390, theme: 'light'}];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const scene of SCENES) for (const period of PERIODS) {
    const name = `${period} ${scene.width} ${scene.theme}`;
    const fail = (check, got = null) => failures.push({scene: name, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme)});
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
    const rows = () => page.evaluate(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length);
    const said = () => page.evaluate(() => [...document.querySelectorAll('sf-toast')].map((node) => `${node.getAttribute('heading') ?? ''} ${node.textContent}`).join(' ')
      + (document.getElementById('v').shadowRoot?.querySelector('[part="status"]')?.textContent ?? ''));
    try {
      await page.goto('http://probe.test/');
      const button = page.locator('#v .sf-view-head-fields [data-field="due"]').first();
      await button.waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length === window.__all);
      await page.evaluate(() => globalThis.SF.whenFieldRenderers());
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await button.click();
      await page.locator('.sf-filter-window-condition .sf-dropdown-field').filter({visible: true}).first().click();
      await page.locator('[role="listbox"] [role="option"]').filter({visible: true}).first().waitFor();
      const option = page.locator('[role="listbox"] [role="option"]').filter({hasText: new RegExp(`^\\s*${period}\\s*$`, 'u')}).first();
      const offered = await option.count() > 0;
      results.push({scene: name, offered});
      if (!offered) {
        if (TAKEN[period]) fail('a period the host takes is not offered');
      } else {
        await option.scrollIntoViewIfNeeded();
        await option.click();
        const before = await page.evaluate(() => window.__asked.length);
        await page.getByRole('button', {name: /^Применить/u}).filter({visible: true}).first().click();
        await page.waitForFunction((from) => window.__asked.length > from, before);
        await page.waitForTimeout(700);
        const {all, taken, sent} = await page.evaluate(() => ({all: window.__all, taken: window.__in, sent: window.__asked.at(-1).filters?.due}));
        const state = {rows: await rows(), colour: await page.evaluate(() => document.querySelector('#v .sf-view-head-fields sf-button[data-field="due"]')?.getAttribute('scheme') === 'primary'), said: await said(), sent};
        Object.assign(results.at(-1), state);
        if (SHOTS) await page.screenshot({path: join(SHOTS, `period-${PERIODS.indexOf(period)}-${scene.width}-${scene.theme}.png`)});
        if (TAKEN[period]) {
          if (state.rows !== taken[TAKEN[period]]) fail('the rows of the period', state);
          if (!state.colour) fail('the field is in colour', state);
          if (/Срок/u.test(state.said)) fail('nothing is said', state);
        } else {
          if (state.rows !== all) fail('every row', state);
          if (state.colour) fail('a condition left out does not look applied', state);
          if (!/Срок/u.test(state.said)) fail('the message names the condition', state);
        }
      }
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-periods-of-former-host', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
