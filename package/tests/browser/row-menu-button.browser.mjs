#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Reported on sf-view 1.53.1: a list without settings whose rows had the host's
// own action alone (row_actions; no view, edit, delete) drew no «≡»; the action
// opened by the right button and Shift+F10 only. The «≡» stands where a row
// offers at least one action of any kind and not where it offers none.
// Lists: own (the host's action alone), mixed (own, none, a group, view),
// bare (no action in any row), each with and without the table's settings, as
// a table, as a phone list and as cards (whose «⋯» always holds «Открыть»).
// A real press on every «≡» opens the menu, and the host's action chosen in it
// reaches the host. 1440, 768 and 390 light, three loads; 1440 and 390 dark.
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

const ACTIONS = {own: [['publish'], ['publish']], mixed: [['publish'], [], ['to-ru'], ['view']], bare: [[], []]};
const HOSTS = Object.fromEntries(['table', 'cards'].flatMap((kind) => Object.keys(ACTIONS).flatMap((list) => (kind === 'table' ? [true, false] : [true])
  .map((settings) => [`${kind}-${list}${settings ? '' : '-no-settings'}`, {kind, list, settings}]))));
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
  ${HOSTS[name].kind === 'table' ? '<sf-view-table slot="content" aria-label="Сотрудники"' + (HOSTS[name].settings ? '' : ' settings="false"') + '></sf-view-table>' : ''}
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'},{key:'day',label:'День',property_type:'date'}];
  var ROWS=${JSON.stringify(ACTIONS[HOSTS[name].list])}.map(function(actions,i){return {id:'p'+i,revision:'1',actions:actions,title:'Сотрудник '+i,status:ST[i%2].value,city:'Город '+i}});
  var CATALOG=[{id:'publish',label:'Опубликовать'},{id:'to-ru',label:'Русский',group:'langs',group_label:'Языки'}];
  window.__intents=[];
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  var port={version:'1.18.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table','cards','board','calendar'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,action:p.action_id,ids:p.record_ids});
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query||{};
      var data={columns:COLS,records:ROWS,row_actions:CATALOG,total:ROWS.length,echo:{filters_chosen:[],filters:{},search:q.search||'',sort:[],page:1,per_page:8}};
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
  for (const name of Object.keys(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= scene.loads; load += 1) {
    let what = 'start';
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
    const shot = async (step) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `row-menu-${name}-${scene.width}-${scene.theme}-${step}.png`)}); };
    try {
      await page.goto(`http://probe.test/`);
      await page.waitForFunction(() => window.__intents.some((one) => one.intent === 'query.change'));
      await page.evaluate(() => document.fonts.ready);
      const {kind, list} = HOSTS[name];
      const record = (index) => page.locator(kind === 'cards' ? `#v .sf-view-cards__card[data-id="p${index}"]` : `#v [data-row-id="p${index}"]`).first();
      await record(0).waitFor({state: 'visible', timeout: 20000});
      await page.waitForTimeout(700);
      await shot('list');
      for (const [index, actions] of ACTIONS[list].entries()) {
        what = `row ${index} [${actions}]`;
        const button = record(index).locator(kind === 'cards' ? '.sf-view-cards__menu button' : '[data-sf-row-menu]');
        const count = await button.count();
        const got = {buttons: count, visible: count ? await button.first().isVisible() : false};
        results.push({scene: `${name} ${what} ${scene.width} ${scene.theme} load ${load}`, ...got});
        const want = kind === 'cards' || actions.length > 0;
        if (want !== got.visible) { fail(want ? 'a row with an action has its button' : 'a row with none has no button', got); continue; }
        if (!want) continue;
        await button.first().click();
        const item = page.getByRole('menuitem').filter({visible: true});
        await item.first().waitFor({state: 'visible'});
        await shot(`menu-${index}`);
        if (kind === 'table' && actions[0] === 'publish') {
          await item.filter({hasText: 'Опубликовать'}).first().click();
          await page.waitForTimeout(300);
          const sent = await page.evaluate(() => window.__intents.findLast((one) => one.action));
          if (sent?.action !== 'publish' || String(sent.ids) !== `p${index}`) fail('the chosen action reaches the host', sent ?? null);
        } else await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
      }
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'row-menu-button', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
