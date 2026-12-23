#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// 2026-12-23, the pair of view-saved-filter-overwrite: a view the host did
// not open stood as the open one, and «Сохранить» after any change wrote the
// columns of the view before over it. By real presses, in the list head:
// - forbidden, away, broken: view.open is refused, unavailable, a broken
//   call, and the list keeps the columns of the view before; a filter field
//   is taken off; no «Сохранить», nothing written;
// - filter: a saved filter that did not open does not change the view;
// - plain: the view opens, a field is taken off, «Сохранить» writes it with
//   its own columns and its field the list does not describe.
// 1440, 768 and 390 light, three loads each; 1440 and 390 dark; the console
// clean in every load.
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
  forbidden: {open: {answer: 'refused', reason: 'forbidden', message: 'Нет права на представление «Зарплаты»'}},
  away: {open: {answer: 'unavailable'}},
  broken: {open: null},
  filter: {filter: true},
  plain: {plain: true},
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
  var PAY={salary:{operator:'gt',value:'100'}},NEW={status:{operator:'in',values:['new']}};
  var SAVED=[{id:'f-pay',name:'Оклад',kind:'own',revision:'r1',fields:['salary'],filters:PAY},
    {id:'f-new',name:'Новые',kind:'own',revision:'r1',fields:['status','city'],filters:NEW},
    {id:'f-mix',name:'Новые с окладом',kind:'own',revision:'r1',fields:['status','city','salary'],filters:Object.assign({},NEW,PAY)}];
  var VIEWS=[{key:'all',label:'Все',level:'shared',revision:'1',settings:{},layout:{columns:COLS}},
    {key:'pay',label:'Зарплаты',level:'shared',revision:'1',settings:{filter_fields:['status','city','salary']},layout:{columns:COLS.slice(0,2)}}];
  var port={version:'1.18.0',capabilities:['row-actions','saved-filters','saved-views','shared-saved-views'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{share_views:true}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
      if(intent==='view.open'){if(HOST.open===null)return Promise.reject(new Error('timeout'));window.__opened=!HOST.open;return Promise.resolve(HOST.open||{answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:SAVED}});
      var q=p.query||{},pay=q.filters&&q.filters.salary&&!q.filters.status;
      if(pay&&HOST.filter)return Promise.resolve({answer:'refused',sequence:p.sequence,reason:'filter_field_invalid',message:'Поле «Оклад» недоступно в фильтре'});
      var answer={answer:'applied',sequence:p.sequence,data:{saved_views:VIEWS,columns:window.__opened&&q.view&&q.view.id==='pay'?COLS.slice(0,2):COLS,records:ROWS,total:4,saved_filters:SAVED,
        echo:{filters_chosen:q.filters_chosen||[],filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:1,per_page:8}}};
      return new Promise(function(done){setTimeout(function(){done(answer)},0)})}};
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
    const shot = async (what) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `view-${name}-${scene.width}-${scene.theme}-${what}.png`)}); };
    const head = page.locator('#v .sf-view-head');
    const phone = scene.width < 600;
    const save = page.locator('#v .sf-view-head-changed button').filter({visible: true});
    const panel = page.locator('.sf-view-head-panel').filter({visible: true});
    const writes = () => page.evaluate(() => window.__intents.filter((one) => /^(view\.save|view\.save_shared|settings\.save)$/.test(one.intent)));
    const toggle = page.locator('#v button[data-zone-toggle], #v [data-zone-toggle] button').filter({visible: true}).first();
    const zone = async () => { if (!await page.locator('#v [data-zone]').filter({visible: true}).count()) { await toggle.click(); await page.waitForTimeout(500); } };
    const got = {};
    try {
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0, null, {timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      await zone();
      if (await save.count()) fail('«Сохранить» with nothing changed');
      await page.locator('#v .sf-view-head-views button').filter({visible: true}).first().click();
      await page.waitForTimeout(500);
      await page.getByRole('menuitem', {name: 'Зарплаты'}).or(page.getByRole('menuitemradio', {name: 'Зарплаты'})).filter({visible: true}).first().click();
      await page.waitForTimeout(800);
      if (host.filter) {
        await page.locator(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first().click();
        await panel.getByText('Оклад', {exact: true}).first().click();
        await page.waitForTimeout(700);
        for (let at = 0; at < 3 && await panel.count(); at += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
      } else {
        await head.locator('[data-unchoose="city"] button, button[data-unchoose="city"]').first().click();
        await page.waitForTimeout(700);
      }
      await zone();
      await shot('changed');
      got.save = await save.count();
      if (Boolean(got.save) !== Boolean(host.plain)) fail(host.plain ? '«Сохранить» of an opened and changed view' : '«Сохранить» of a view that did not open or change');
      if (got.save) { await save.first().click(); await page.waitForTimeout(500); }
      const sent = (await writes()).map((one) => ({intent: one.intent, key: one.payload.key, columns: one.payload.layout?.columns?.length, fields: one.payload.settings?.filter_fields}));
      const want = host.plain ? [{intent: 'view.save_shared', key: 'pay', columns: 2, fields: ['status', 'salary']}] : [];
      if (JSON.stringify(sent) !== JSON.stringify(want)) fail('what was written', sent);
      results.push({scene: `${name} ${scene.width} ${scene.theme} load ${load}`, ...got});
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-saved-view-overwrite', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
