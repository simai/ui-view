#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-23: a person opened a saved filter the host refused (no right
// to its field) and could not leave it: the list head (head="list") draws
// «Очистить» for the conditions it has a field for, and the filter's only
// condition was on a field the list does not describe. «Очистить» is there
// while a saved filter is open and while a condition stands on such a field;
// it leaves the filter (C440, VL-119) and takes those conditions too.
// By real presses («Фильтр», the saved filter, «Очистить»):
// - forbidden: refused with an access reason -- «Нет доступа», «Очистить»;
// - invalid: refused for the query -- the error brick, «Очистить»;
// - bare: the host opens the list with a saved filter without conditions;
// - stray: a condition on an undescribed field, no saved filter;
// - known: a condition on a described field -- «Очистить» as before, and the
//   field stays in the row;
// - plain: nothing set -- no «Очистить».
// 1440, 768 and 390 (the phone head) light, three loads each; 1440 and 390
// dark; the console clean in every load.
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

const HOSTS = {
  forbidden: {press: true, reason: 'storage_property_access_denied', message: 'Нет права на поле «Оклад»'},
  invalid: {press: true, reason: 'filter_field_invalid', message: 'Поле «Оклад» недоступно в фильтре'},
  bare: {echo: {saved_filter: 'f-bare', filters_chosen: ['status'], filters: {}}},
  stray: {echo: {filters_chosen: ['salary'], filters: {salary: {operator: 'gt', value: '100'}}}},
  known: {echo: {filters_chosen: ['status'], filters: {status: {operator: 'in', values: ['new']}}}, keeps: ['status']},
  plain: {echo: {}, none: true},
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
<sf-view id="v" aria-label="Сотрудники" heading="Сотрудники" head="list" collection="people" size="1/2">
  <sf-view-table slot="content" aria-label="Сотрудники"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[name])};
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'},{key:'day',label:'День',property_type:'date'}];
  var ROWS=[1,2,3,4].map(function(i){return {id:'p'+i,revision:'1',actions:['view'],title:'Сотрудник '+i,status:ST[i%2].value,city:'Город '+i,day:new Date().toISOString().slice(0,10)}});
  window.__intents=[];
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  var SAVED=[{id:'f-pay',name:'Оклад выше 100',kind:'shared',shared:true,owner_name:'Анна',fields:['salary'],filters:{salary:{operator:'gt',value:'100'}}},
    {id:'f-bare',name:'Без условий',kind:'own',fields:['status'],filters:{}}];
  var first=true;
  var port={version:'1.18.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:SAVED}});
      var q=p.query||{};
      if(HOST.press&&(q.filters&&q.filters.salary||(q.filters_chosen||[]).indexOf('salary')>=0))return Promise.resolve({answer:'refused',reason:HOST.reason,message:HOST.message,sequence:p.sequence});
      var echo=Object.assign({filters_chosen:q.filters_chosen||[],filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:1,per_page:8},first&&HOST.echo||{});first=false;
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:4,saved_filters:SAVED,echo:echo}})}};
  customElements.whenDefined('sf-view').then(function(){table.setFilterFields&&table.setFilterFields(FIELDS);view.setHostPort(port)});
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
  for (const name of Object.keys(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= scene.loads; load += 1) {
    const host = HOSTS[name];
    const fail = (check, got = null) => failures.push({scene: `${name} ${scene.width} ${scene.theme} load ${load}`, check, got});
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
    const shot = async (what) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `clear-${name}-${scene.width}-${scene.theme}-${what}.png`)}); };
    const clear = page.locator('#v .sf-view-head').getByRole('button', {name: 'Очистить', exact: true});
    const rows = () => page.evaluate(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length);
    try {
      await page.goto('http://probe.test/');
      const phone = scene.width < 600;
      await page.locator(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first().waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      if (host.press) {
        if (await clear.count()) fail('«Очистить» with nothing set');
        await page.locator(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first().click();
        await page.getByText('Оклад выше 100', {exact: true}).filter({visible: true}).first().click();
        await page.waitForFunction(() => /error|no-access|empty/u.test(document.getElementById('v').getAttribute('data-state') ?? ''));
        await page.waitForTimeout(300);
        if (await page.locator('.sf-view-head-panel[data-kind="filter"]').filter({visible: true}).count()) await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        if (await rows()) fail('rows under a refusal');
      }
      await shot('before');
      const offered = await clear.count();
      results.push({scene: `${name} ${scene.width} ${scene.theme} load ${load}`, offered});
      if (host.none) { if (offered) fail('«Очистить» with nothing set'); }
      else if (!offered) fail('no «Очистить»');
      else {
        const asked = await page.evaluate(() => window.__intents.length);
        await clear.click();
        await page.waitForTimeout(700);
        const sent = await page.evaluate((from) => window.__intents.slice(from).filter((one) => one.intent === 'query.change').map((one) => one.payload.query), asked);
        const query = sent.at(-1);
        if (sent.length !== 1) fail('one query for one press', sent.length);
        if (query?.saved_filter != null || Object.keys(query?.filters ?? {}).length) fail('the filter and its conditions left the query', query);
        if ((query?.filters_chosen ?? []).includes('salary')) fail('the undescribed field left the chosen fields', query.filters_chosen);
        if (host.keeps && JSON.stringify(query?.filters_chosen ?? host.keeps) !== JSON.stringify(host.keeps)) fail('the chosen fields stay', query.filters_chosen);
        if (host.keeps && !await page.locator('#v .sf-view-head-fields button[data-field="status"]').count()) fail('the field stays in the row');
        if (await rows() !== 4) fail('the list came back', await rows());
        if (await clear.count()) fail('«Очистить» stays after the press');
        await shot('after');
      }
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-head-clear-refused-filter', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
