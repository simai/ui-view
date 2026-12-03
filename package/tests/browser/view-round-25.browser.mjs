#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 25: «Сохранить» only where the host declares the write it would
// make (DEV msg-49f34c84: on the default polygon a changed shared view
// «Заказы по состоянию» offered «Сохранить», and the press said «Хост не
// поддерживает это действие»; the polygon gives the right shared_settings and
// no shared-saved-views). The open view is the shared one; its display kind is
// changed by real clicks, at 1440 light, 768 light and 390 dark, on three
// hosts, each with the right to change shared views:
// - none (no saved-views, no shared-saved-views): no «Сохранить» anywhere,
//   «Сбросить изменения» stays, no view.save*, no refusal said;
// - personal (saved-views only): «Сохранить» is shown; a real press raises
//   view.save at the person's level (the person's own version, as for a
//   shared view without the right), nothing refused;
// - shared (saved-views and shared-saved-views): a real press raises
//   view.save_shared, nothing refused.
// Console clean on every page. R25_LOADS=3 runs each page three times.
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

const newContext = async (theme, width, pages) => {
  const context = await browser.newContext({viewport: {width, height: width < 768 ? 844 : 900}, colorScheme: theme, hasTouch: width < 768});
  await context.route('http://probe.test/**', (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (pages[path]) return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: pages[path]});
    const target = file(path);
    if (!target) return route.fulfill({status: 404, body: ''});
    const type = TYPES[extname(target)] ?? 'application/octet-stream';
    return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
  });
  return context;
};
const open = async (context, path = '/') => {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(text))) errors.push(`${message.type()}: ${text.slice(0, 200)}`);
  });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`http://probe.test${path}`);
  return {page, errors};
};

const HEAD = (theme) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r25', pluginListVersion: 'r25', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">`;

const CAPS = {none: ['row-actions', 'personal-column-settings'], personal: ['row-actions', 'saved-views', 'personal-column-settings'],
  shared: ['row-actions', 'saved-views', 'shared-saved-views', 'personal-column-settings']};

// The polygon's views: a system one and the shared «Заказы по состоянию», open
// (the default).
const LIST = (theme, host) => `${HEAD(theme)}
<sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" preferences-key="r25-${host}">
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="10"></sf-pagination>
</sf-view>
</main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}];
  var COLS=[{key:'title',label:'Заказ',role:'title',list:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST,list:'status'},{key:'client',label:'Клиент',list:'supporting'}];
  var ROWS=[];for(var i=0;i<24;i++)ROWS.push({id:'o'+i,revision:'1',title:'Заказ №'+(2001+i),status:ST[i%3].value,client:'ООО «Ромашка» '+i});
  var VIEWS=[{key:'all',label:'Все заказы',level:'system',revision:'1',settings:{layout:'table'}},
    {key:'by-status',label:'Заказы по состоянию',level:'shared',default:true,revision:'1',settings:{layout:'table'}}];
  window.__intents=[];
  var view=document.getElementById('v');
  var port={version:'1.15.0',capabilities:${JSON.stringify(CAPS[host])},
    describe:function(){return {fields:[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}}],layouts:['table','cards','board'],permissions:{shared_settings:true}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,level:p.level||null});
      if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||10,page=+qy.page||1;
        if(qy.window&&qy.window.per_page){per=+qy.window.per_page;page=+qy.window.page||1}
        var lanes=view.getAttribute('data-display')==='board'&&ST.map(function(s){var r=ROWS.filter(function(x){return x.status===s.value}).slice(0,6);return {value:s.value,label:s.label,records:r,total:8}});
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS.slice((page-1)*per,page*per),total:ROWS.length,
          lanes:lanes||undefined,board:lanes?{order_field:''}:undefined,saved_views:VIEWS,
          view_config:{layouts:{cards:{card_fields:['status','client']},board:{lane_field:'status',card_fields:['client']}}},
          echo:{filters:qy.filters||{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:qy.view||{id:'by-status',type:'table'}}}})}
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){view.setHostPort(port)});
})();
</script></body></html>`;

const failures = [];
const results = [];
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const LOADS = Number(process.env.R25_LOADS) || 1;
const ready = (page) => page.waitForFunction(() => document.querySelectorAll('#v sf-view-table :is(tbody tr, li)[data-row-id]').length > 0, null, {timeout: 15000});
const openZone = async (page) => {
  const shown = await page.evaluate(() => { const node = document.querySelector('#v .sf-view-head-zone'); return Boolean(node && !node.hidden && node.getClientRects().length); });
  if (shown) return;
  await page.locator('#v sf-button-icon.sf-view-head-zone-toggle button').first().click({timeout: 5000});
  await page.waitForTimeout(300);
};
const pickBoard = async (page) => {
  await openZone(page);
  const phone = await page.evaluate(() => !document.querySelector('#v sf-segmented[data-kinds] button[data-sf-button-group-value]')?.getClientRects().length);
  if (phone) {
    await page.locator('#v .sf-view-head-kind-menu button').click({timeout: 5000});
    await page.getByRole('menuitemradio', {name: 'Канбан'}).first().click({timeout: 5000});
  } else {
    await page.locator('#v sf-segmented[data-kinds] button[data-sf-button-group-value="board"]').first().click({timeout: 5000});
  }
  await page.waitForTimeout(600);
};
// Every text on the page, shadow roots too: a refusal is said in a toast or
// the view's status line.
const said = (page) => page.evaluate(() => {
  const parts = [];
  const walk = (root) => { for (const node of root.querySelectorAll('*')) { if (node.shadowRoot) walk(node.shadowRoot); } parts.push(root.textContent ?? ''); };
  walk(document);
  return parts.join(' ').replace(/\s+/gu, ' ');
});
const shown = (page, selector) => page.evaluate((what) => [...document.querySelectorAll(what)]
  .filter((node) => !node.closest('[hidden]') && [...node.querySelectorAll('button')].some((button) => button.getClientRects().length)).length, selector);

try {
  for (const [width, theme] of [[1440, 'light'], [768, 'light'], [390, 'dark']]) {
    for (const host of ['none', 'personal', 'shared']) {
      for (let run = 1; run <= LOADS; run += 1) {
        const context = await newContext(theme, width, {'/': LIST(theme, host)});
        const {page, errors} = await open(context);
        const entry = {width, theme, host, run};
        const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
        try {
          await ready(page);
          await page.waitForTimeout(500);
          entry.saveBefore = await shown(page, '#v .sf-view-head-changed');
          await pickBoard(page);
          entry.display = await page.evaluate(() => document.getElementById('v').getAttribute('data-display'));
          entry.save = await shown(page, '#v .sf-view-head-changed');
          entry.reset = await shown(page, '#v .sf-view-head-reset');
          if (entry.save) {
            await page.locator('#v .sf-view-head-changed button:visible').first().click({timeout: 5000});
            await page.waitForTimeout(600);
          }
          entry.intents = await page.evaluate(() => window.__intents.filter((item) => item.intent.startsWith('view.save')));
          entry.refused = /не поддерживает/u.test(await said(page));
          entry.errors = errors;
          want(entry.display === 'board', 'the kind did not change by the click');
          want(entry.saveBefore === 0, '«Сохранить» before any change');
          want(entry.reset > 0, '«Сбросить изменения» is not shown for a changed view');
          want(!entry.refused, 'the page said the host does not support the action');
          want(errors.length === 0, 'console not clean');
          if (host === 'none') {
            want(entry.save === 0, '«Сохранить» shown on a host that declares no view write');
            want(entry.intents.length === 0, 'a view write raised on a host that declares none');
          } else {
            want(entry.save > 0, '«Сохранить» missing on a host that declares the write');
            const expected = host === 'shared' ? 'view.save_shared' : 'view.save';
            want(entry.intents.length === 1 && entry.intents[0].intent === expected, `the press raised ${JSON.stringify(entry.intents)}, not ${expected}`);
            if (host === 'personal') want(['personal', null].includes(entry.intents[0]?.level ?? null), 'the personal save raised at another level');
          }
        } catch (error) {
          failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors});
        }
        results.push(entry);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'view-round-25', result: failures.length ? 'VIEW_ROUND_25_FAIL' : 'VIEW_ROUND_25_OK', runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
