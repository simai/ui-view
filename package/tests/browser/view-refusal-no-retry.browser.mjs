#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-23: under a refusal that said why stood «Попробуйте ещё раз»
// and «Повторить», though the same question brings the same refusal. A refused
// query offers no retry and says what can help; a real failure keeps it.
// The person types a search the stub host answers its own way:
// - reason: refused for the query with a sentence; silent: without one;
// - denied: refused for access («Нет доступа», no retry, as before);
// - away: unavailable; broken: the call throws -- both keep «Повторить», and a
//   real press asks the host again;
// - closed: the first answer is a refusal with no search and no filter set.
// Table, cards, board and calendar; a kind that draws no brick is only held to
// no retry under a refusal. 1440, 768 and 390 light, three loads (the board and
// the calendar one), 1440 and 390 dark; the console clean in every load.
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

const HOSTS = Object.fromEntries(['table', 'cards', 'board', 'calendar'].map((kind) => [kind, {kind}]));
const CASES = {
  reason: {title: 'Строка поиска длиннее 40 символов', text: 'Измените поиск или фильтры', retry: false},
  silent: {title: 'Запрос не выполнен', text: 'Измените поиск или фильтры', retry: false},
  away: {retry: true},
  broken: {retry: true},
  denied: {title: 'Нет доступа', text: 'Обратитесь к администратору', retry: false},
  closed: {title: 'Список закрыт на сверку', text: 'Обратитесь к администратору', retry: false},
};
const PAGE = (theme, name) => `<!doctype html>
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
<sf-view id="v" aria-label="Сотрудники" heading="Сотрудники" head="list" collection="people" size="1/2" layout="${HOSTS[name].kind}">
  ${HOSTS[name].kind === 'table' ? '<sf-view-table slot="content" aria-label="Сотрудники"></sf-view-table>' : ''}
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'},{key:'day',label:'День',property_type:'date'}];
  var ROWS=[1,2,3,4].map(function(i){return {id:'p'+i,revision:'1',actions:['view'],title:'Сотрудник '+i,status:ST[i%2].value,city:'Город '+i,day:new Date().toISOString().slice(0,10)}});
  window.__intents=[];
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  var closed=location.hash==='#closed';
  var port={version:'1.18.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table','cards','board','calendar'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent});
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query||{},no=function(more){return Promise.resolve(Object.assign({answer:'refused',sequence:p.sequence},more))};
      if(closed)return no({reason:'list_closed',message:'Список закрыт на сверку'});
      if(q.search==='reason')return no({reason:'query_invalid',message:'Строка поиска длиннее 40 символов'});
      if(q.search==='silent')return no({reason:'query_invalid'});
      if(q.search==='denied')return no({reason:'access_denied'});
      if(q.search==='away')return Promise.resolve({answer:'unavailable',sequence:p.sequence,message:'Список готовится'});
      if(q.search==='broken')return Promise.reject(new Error('timeout'));
      var data={columns:COLS,records:ROWS,total:4,echo:{filters_chosen:[],filters:{},search:q.search||'',sort:[],page:1,per_page:8},
        layouts:{board:{lane_field:'status'},calendar:{date_field:'day'}}};
      if('${HOSTS[name].kind}'==='board')data.lanes=ST.map(function(s){var own=ROWS.filter(function(r){return r.status===s.value});return {value:s.value,key:s.value,label:s.label,records:own,total:own.length}});
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:data})}};
  customElements.whenDefined('sf-view').then(function(){table&&table.setFilterFields&&table.setFilterFields(FIELDS);view.setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [
  {width: 1440, theme: 'light', loads: 3},
  {width: 1440, theme: 'dark', loads: 1},
  {width: 768, theme: 'light', loads: 3},
  {width: 390, theme: 'light', loads: 3},
  {width: 390, theme: 'dark', loads: 1},
];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const name of Object.keys(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= (['table', 'cards'].includes(name) ? scene.loads : 1); load += 1) for (const first of ['search', 'closed']) {
    const bricks = ['table', 'cards'].includes(name);
    let what = first;
    const fail = (check, got = null) => failures.push({scene: `${name} ${what} ${scene.width} ${scene.theme} load ${load}`, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, name)});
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
    const shot = async (step) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `retry-${name}-${scene.width}-${scene.theme}-${step}.png`)}); };
    const retry = page.locator('#v').getByRole('button', {name: 'Повторить', exact: true});
    try {
      await page.goto(`http://probe.test/${what === 'closed' ? '#closed' : ''}`);
      const input = page.locator('#v .sf-view-head [data-search] input, #v .sf-view-head input[type="search"]').first();
      await input.waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => window.__intents.some((one) => one.intent === 'query.change'));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(700);
      // One load walks its answers one after another in the same search field;
      // the refusals come before the failures, for the cards keep the cards on
      // screen under a failure and a refusal takes them away; refused for
      // access is last, it takes the field away.
      for (const [one, want] of Object.entries(CASES)) {
        if ((one === 'closed') !== (first === 'closed')) continue;
        what = one;
        if (what !== 'closed') { await input.click(); await input.press('ControlOrMeta+a'); await page.keyboard.type(what); await page.waitForTimeout(1200); }
        await shot(what);
        const got = await page.evaluate(() => {
          const brick = [...document.querySelectorAll('#v sf-empty-state')].find((node) => node.querySelector('.sf-empty-state-title')?.getClientRects().length);
          return {state: document.getElementById('v').getAttribute('data-state'), title: brick?.querySelector('.sf-empty-state-title')?.textContent.trim() ?? null,
            text: brick?.querySelector('.sf-empty-state-text')?.textContent.trim() ?? null, again: document.getElementById('v').innerText.includes('Попробуйте ещё раз')};
        });
        got.retry = await retry.count();
        results.push({scene: `${name} ${what} ${scene.width} ${scene.theme} load ${load}`, ...got});
        if (!want.retry && (got.retry || got.again)) fail('a refusal offers to try again', got);
        if (bricks && !want.retry && (got.title !== want.title || got.text !== want.text)) fail('the words of the refusal', got);
        if (bricks && want.retry) {
          if (got.retry !== 1) fail('a real failure keeps «Повторить»', got);
          else {
            const asked = await page.evaluate(() => window.__intents.filter((one) => one.intent === 'query.change').length);
            await retry.click();
            await page.waitForTimeout(500);
            if (await page.evaluate(() => window.__intents.filter((one) => one.intent === 'query.change').length) <= asked) fail('«Повторить» asks the host again');
          }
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
console.log(JSON.stringify({probe: 'view-refusal-no-retry', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
