#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A saved view is written by «Сохранить» alone (sf-view 1.56.1, sf-view-table
// 1.46.5). Choosing another view in the table's own filter window wrote the
// order, the page size and the columns on screen over both views; so did the
// pin, and a new name over the view renamed. Real presses, a host that keeps
// what a save brings; the page size alone is asked by the view's changeQuery:
// - opens: the order is changed, another view is chosen: view.open alone goes to
//   the host, both views are as they were, the order of the chosen one is on
//   screen; its pin sends nothing; a new name goes with the view's own order,
//   page size, columns and settings;
// - refuses: the view does not open: nothing is written, the window names the
//   view on screen again;
// - page: a view opened by the page is the one the window names, and
//   «Сохранить» writes the screen into it and into no other (not at 390: the
//   phone's list has no «Сохранить»).
// 1440, 768 and 390, light and dark, three loads; the console clean.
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

const HOSTS = {opens: {}, refuses: {refuse: true}, page: {opened: 'b'}};
const PAGE = (theme, name) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', theme: false, preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Сайты">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
  <sf-pagination slot="pagination" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[name])};
  var copy=function(value){return JSON.parse(JSON.stringify(value))};
  var ST=[{value:'new',label:'Новый'},{value:'live',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'domain',label:'Домен',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сайт',role:'title',sortable:true},{key:'domain',label:'Домен',sortable:true}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,domain:'site'+i+'.test'}});
  var VIEWS={a:{key:'a',label:'Все сайты',level:'personal',revision:'1',query:{sort:[],per_page:8},layout:{columns:[{key:'title'},{key:'domain'}]},settings:{filter_fields:['status']}},
    b:{key:'b',label:'По домену',level:'shared',revision:'4',roles:{editors:['write']},query:{sort:[{key:'domain',direction:'desc'}],per_page:16},layout:{columns:[{key:'domain'}]},settings:{filter_fields:['domain']}}};
  window.__views=VIEWS;window.__sent=[];window.__query=null;
  var view=document.getElementById('v'),table=document.getElementById('t');
  var port={version:'1.18.0',capabilities:['row-actions','saved-views','shared-saved-views'],
    describe:function(){return {fields:FIELDS}},
    raise:function(intent,p){p=copy(p||{});
      if(intent==='query.change'){window.__query=p.query;return Promise.resolve({answer:'applied',sequence:p.sequence,
        data:{columns:COLS,records:ROWS,total:3,saved_views:copy([VIEWS.a,VIEWS.b]),echo:p.query}})}
      window.__sent.push({intent:intent,payload:p});
      if(intent==='view.open')return Promise.resolve(HOST.refuse?{answer:'refused',reason:'gone',message:'Представление удалено'}:{answer:'applied',data:{echo:copy(VIEWS[p.key].query)}});
      if(intent==='view.save'||intent==='view.save_shared')VIEWS[p.key]=Object.assign({},VIEWS[p.key],p,{revision:p.revision+'+'});
      return Promise.resolve({answer:'applied'})}};
  Promise.all([customElements.whenDefined('sf-view'),customElements.whenDefined('sf-view-table')]).then(function(){table.setFilterFields(FIELDS);view.setHostPort(port)});
})();
</script></body></html>`;

const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
// The page says whether its theme is the one drawn: by its class and its ink.
const drawnTheme = (page) => page.evaluate(() => {
  const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  canvas.fillStyle = getComputedStyle(document.body).color;
  canvas.fillRect(0, 0, 1, 1);
  const ink = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  return {classes: document.documentElement.className, ink, theme: ink[0] + ink[1] + ink[2] > 384 ? 'dark' : 'light'};
});
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const name of Object.keys(HOSTS)) for (const width of [1440, 768, 390]) for (const theme of ['light', 'dark']) for (let load = 1; load <= 3; load += 1) {
    const host = HOSTS[name];
    const scene = `${name} ${width} ${theme} load ${load}`;
    const fail = (check, got = null) => failures.push({scene, check, got});
    const context = await browser.newContext({viewport: {width, height: width < 768 ? 844 : 900}, colorScheme: theme, hasTouch: width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, name)});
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
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload|event sf-tab-change was due to leave/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const phone = width < 600;
    const opener = page.locator(phone ? '#t .sf-table-list-filter button' : '#t .sf-table-toolbar-start sf-button button').first();
    // On a phone the list's filter is the bottom sheet (sf-view-table 1.46.14).
    const box = phone ? '[data-sf-drawer-panel]' : '.sf-table-context-menu';
    const sheet = page.locator(box).filter({visible: true}).first();
    const row = (key) => sheet.locator(`[data-filter-template-key="${key}"]`);
    const apply = async () => { await sheet.getByRole('button', {name: /^Применить/u}).click(); await page.waitForTimeout(500); };
    // The window on its «Представления» tab, and the view it names.
    const openWindow = async () => {
      await opener.click();
      await sheet.waitFor();
      await page.waitForTimeout(300);
      await sheet.getByRole('tab').first().click();
      await row('a').waitFor();
      return page.evaluate((from) => [...document.querySelectorAll(`${from} [data-filter-template-key]`)].filter((one) => one.querySelector('input[type="radio"]:checked')).map((one) => one.dataset.filterTemplateKey).join(), box);
    };
    const closeWindow = async () => { for (let at = 0; at < 3 && await sheet.count(); at += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(350); } };
    const named = async (what, want) => { const got = await openWindow(); if (got !== want) fail(what, got); await closeWindow(); };
    const choose = async (key) => { await openWindow(); await row(key).locator('label').first().click(); await apply(); };
    const views = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__views)));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const sent = async (what, want) => { const got = await page.evaluate(() => window.__sent.map((one) => [one.intent, one.payload.key])); if (!same(got, want)) fail(what, got); };
    try {
      await page.goto('http://probe.test/');
      await opener.waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => document.querySelectorAll('#t [data-row-id]').length > 0);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const drawn = await drawnTheme(page);
      if (drawn.theme !== theme || !drawn.classes.includes(`theme-${theme}`)) fail(`the page is drawn ${theme}`, drawn);
      const before = await views();
      if (host.opened) {
        await page.evaluate((key) => document.getElementById('v').openView(key), host.opened);
        await page.waitForTimeout(500);
        await named('the window names the view the page opened', host.opened);
        if (!phone) {
          await openWindow();
          await sheet.getByRole('tab').nth(1).click();
          await sheet.getByText('Состояние', {exact: true}).first().click();
          await apply();
          await page.locator('#t thead th[data-key="title"] .sf-table-sort-button').click();
          await page.waitForTimeout(500);
          const order = await page.evaluate(() => window.__query.sort);
          const save = page.locator('#t .sf-table-toolbar').getByRole('button', {name: 'Сохранить', exact: true});
          if (!await save.count()) {
            // The mark of a change is a condition's, as before: one is set.
            await page.locator('#t .sf-tag').first().click();
            await page.locator(`${box} div`).filter({has: page.locator('sf-checkbox')}).filter({hasText: /^\s*Новый\s*$/u}).last().locator('.sf-checkbox-box').click();
            await apply();
          }
          await save.click();
          await page.waitForTimeout(500);
          await sent('the save goes to the view opened', [['view.open', 'b'], ['view.save_shared', 'b']]);
          const after = await views();
          if (!same(after.a, before.a)) fail('the other view is as it was', after.a);
          if (!order.length || !same(after.b.query.sort, order)) fail('the order on screen is saved', {order, saved: after.b.query.sort});
        }
      } else {
        if (!phone) { await page.locator('#t thead th[data-key="title"] .sf-table-sort-button').click(); await page.waitForTimeout(400); }
        await page.evaluate(() => document.getElementById('v').changeQuery({per_page: 16}, 'page-size-change'));
        await page.waitForTimeout(400);
        // What the window names before the choice: no view is open yet, so the
        // table's own template («default»), not the first view of the host.
        const stood = await openWindow();
        await closeWindow();
        await choose('b');
        if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `view-choice-${name}-${width}-${theme}.png`)});
        await sent('another view is asked for, nothing is written', [['view.open', 'b']]);
        if (!stood || stood === 'b') fail('the window names where the list stands', stood);
        await named('the window names the view on screen', host.refuse ? stood : 'b');
        if (!host.refuse) {
          const order = await page.evaluate(() => window.__query.sort);
          if (!same(order, before.b.query.sort)) fail('the order of the view chosen', order);
          await openWindow();
          await row('a').locator('[data-keep] button, button[data-keep]').first().click();
          await apply();
          await sent('a pin writes nothing', [['view.open', 'b']]);
        }
        if (!same(await views(), before)) fail('both views are as they were', await views());
        if (!host.refuse) {
          await openWindow();
          await row('a').locator('[data-settings] button, button[data-settings]').first().click();
          await page.getByRole('menuitem', {name: 'Переименовать'}).or(page.getByRole('button', {name: 'Переименовать'})).filter({visible: true}).first().click();
          await row('a').locator('input:not([type="radio"])').first().fill('Каталог');
          await row('a').locator('sf-button-icon[icon="check"] button').click();
          await page.waitForTimeout(500);
          const {a, b} = await views();
          if (a.label !== 'Каталог') fail('the new name is kept', a.label);
          for (const part of ['query', 'layout', 'settings']) if (!same(a[part], before.a[part])) fail(`a new name leaves the ${part}`, a[part]);
          if (!same(b, before.b)) fail('the other view after a rename', b);
        }
      }
      results.push({scene, ink: drawn.ink});
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('the console is clean', errors);
    await context.close();
  }
} finally {
  await browser.close();
}
const report = {probe: 'view-choice-writes-nothing', result: failures.length ? 'VIEW_CHOICE_WRITES_NOTHING_FAIL' : 'VIEW_CHOICE_WRITES_NOTHING_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
