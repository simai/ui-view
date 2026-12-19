#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena's order Z-032 (the «Сайты» table): on a host with nowhere to keep
// filters, «Сохранить фильтр» of the list head (head="list") ended in «Хост не
// поддерживает это действие». sf-view 1.52.0 offers saved filters only where
// the host keeps them: it announces saved-filters, or (the transition until the
// port edition names the capability) it sends data.saved_filters, an empty list
// too. The page loads the set through the SIMAI Framework loader, as a site
// does; the host's first answer carries one condition (Состояние: Новый), so
// the head would offer to save it. Three hosts:
// - none: no saved-filters, no list -- no «Сохранить фильтр» (desktop row, the
//   phone strip), the filter window opened by a real press shows the filter
//   fields at once, without the «Сохранённые / Поля» bar; no filter.* reaches
//   the host and «Хост не поддерживает это действие» is never shown;
// - listed: the list is sent (empty), no capability -- as before: the button is
//   there, the window has its bar, and a real press on «Сохранить фильтр», then
//   on «Сохранить» in its window, sends filter.save to the host;
// - announced: saved-filters announced, no list -- the same as listed.
// Scenes: 1440 light (three loads), 1440 dark, 768 light, 390 light (the phone
// head); console clean (errors and warnings) in every load.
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

const HOSTS = {
  none: {capabilities: ['row-actions', 'saved-views', 'create-record'], list: false},
  listed: {capabilities: ['row-actions', 'saved-views', 'create-record'], list: true},
  announced: {capabilities: ['row-actions', 'saved-views', 'create-record', 'saved-filters'], list: false},
};

const PAGE = (theme, host) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'z032', pluginListVersion: 'z032', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Сайты" heading="Сайты" head="list" collection="sites" size="1/2" preferences-key="z032-${host}">
  <sf-view-table slot="content" aria-label="Сайты"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[host])};
  var ST=[{value:'new',label:'Новый'},{value:'live',label:'Работает'},{value:'off',label:'Выключен'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'domain',label:'Домен',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'domain',label:'Домен'}];
  var ROWS=[];for(var i=0;i<12;i++)ROWS.push({id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+(i+1),status:ST[i%3].value,domain:'site'+(i+1)+'.test'});
  var VIEWS=[{key:'all',label:'Все сайты',level:'system',revision:'1',query:{filters:{}}}];
  var START={status:{operator:'in',values:['new']}};
  var first=true;
  window.__intents=[];
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  var port={version:'1.15.0',capabilities:HOST.capabilities,
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
      if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||8,page=+qy.page||1;
        var filters=first&&!(qy.filters&&Object.keys(qy.filters).length)?START:(qy.filters||{});first=false;
        var data={columns:COLS,records:ROWS.slice((page-1)*per,page*per),total:ROWS.length,saved_views:VIEWS,
          echo:{filters_chosen:qy.filters_chosen||['status'],filters:filters,search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:qy.view||{id:'all',type:'table'}}};
        if(HOST.list)data.saved_filters=[];
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:data})}
      if(intent==='view.open')return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}});
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){table.setFilterFields&&table.setFilterFields(FIELDS);view.setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [
  {width: 1440, theme: 'light', loads: 3},
  {width: 1440, theme: 'dark', loads: 1},
  {width: 768, theme: 'light', loads: 1},
  {width: 390, theme: 'light', loads: 1},
];

const visible = (page, selector) => page.evaluate((css) => [...document.querySelectorAll(css)]
  .some((node) => !node.closest('[hidden]') && node.getClientRects().length && node.getBoundingClientRect().width > 0), selector);

const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const host of Object.keys(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= scene.loads; load += 1) {
    const keeps = host !== 'none';
    const tag = `${host} ${scene.width} ${scene.theme} load ${load}`;
    const fail = (check, got) => failures.push({scene: tag, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, host)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      const text = message.text();
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(text))) errors.push(`${message.type()}: ${text.slice(0, 200)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto('http://probe.test/');
    const came = await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0
      && [...document.querySelectorAll('#v .sf-view-head-fields [data-field="status"]')].some((node) => node.getClientRects().length || node.querySelector('button')?.getClientRects().length),
    null, {timeout: 20000}).then(() => true, () => false);
    if (!came) { fail('the list, its head and the condition did not come', null); await context.close(); continue; }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const phone = await page.evaluate(() => document.querySelector('#v .sf-view-head')?.hasAttribute('data-phone') ?? false);
    if (phone !== (scene.width < 600)) fail('the head is not the expected (phone or desktop) head', {phone});

    // 1. The save button: the desktop row's «Сохранить фильтр», or the phone strip's.
    // sf-button hands its data-* attributes to its own <button> (the host is display: contents).
    const saveSelector = phone ? '#v .sf-view-head-fields button[data-head-open="save"]' : '#v .sf-view-head-save button';
    const saveShown = await visible(page, saveSelector);
    const saveText = saveShown ? await page.locator(saveSelector).first().innerText() : null;
    if (saveShown !== keeps) fail(keeps ? '«Сохранить фильтр» is missing on a host that keeps filters' : '«Сохранить фильтр» is offered on a host with nowhere to keep it', {saveShown, saveText});

    // 2. A real press on «Фильтр»: the window's bar is there only where filters are kept.
    const filterSelector = phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button';
    await page.locator(filterSelector).first().click({timeout: 5000}).catch((error) => fail('«Фильтр» could not be pressed', String(error.message).slice(0, 160)));
    const opened = await page.waitForFunction(() => [...document.querySelectorAll('.sf-view-head-panel[data-kind="filter"]')]
      .some((node) => node.getClientRects().length && node.getBoundingClientRect().height > 0), null, {timeout: 5000}).then(() => true, () => false);
    let windowGot = null;
    if (!opened) fail('the filter window did not open', null);
    else {
      await page.waitForTimeout(400);
      windowGot = await page.evaluate(() => {
        const panel = [...document.querySelectorAll('.sf-view-head-panel[data-kind="filter"]')].find((node) => node.getClientRects().length && node.getBoundingClientRect().height > 0);
        const shown = (node) => Boolean(node && node.getClientRects().length && node.getBoundingClientRect().height > 0);
        return {
          bar: shown(panel.querySelector('[data-tabs-bar]')),
          tabs: Boolean(panel.querySelector('[data-tabs-bar] sf-tabs')),
          // sf-checkbox is display: contents: its own <label> is what is drawn.
          fields: new Set([...panel.querySelectorAll('[data-choose]')].filter((node) => shown(node) || shown(node.querySelector('label'))).map((node) => node.getAttribute('data-choose'))).size,
          saveNew: shown(panel.querySelector('[data-act="filter-new"]')),
        };
      });
      if (keeps) {
        if (!windowGot.bar || !windowGot.tabs) fail('the «Сохранённые / Поля» bar is missing on a host that keeps filters', windowGot);
        if (!windowGot.saveNew) fail('«+ Сохранить текущий как новый» is missing on a host that keeps filters', windowGot);
      } else {
        if (windowGot.bar || windowGot.tabs) fail('the «Сохранённые / Поля» bar is drawn on a host with nowhere to keep filters', windowGot);
        if (windowGot.saveNew) fail('«+ Сохранить текущий как новый» is offered on a host with nowhere to keep filters', windowGot);
        if (windowGot.fields !== 2) fail('the filter fields are not drawn at once', windowGot);
      }
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    // The window closed by Escape; where it did not, a press outside it.
    const still = await visible(page, '.sf-view-head-panel[data-kind="filter"]');
    if (still) { await page.mouse.click(scene.width - 8, (scene.width < 768 ? 844 : 900) - 8); await page.waitForTimeout(400); }

    // 3. Where filters are kept, the save goes through: a real press on «Сохранить
    //    фильтр», then on «Сохранить» in its window, reaches the host.
    if (keeps && saveShown) {
      await page.locator(saveSelector).first().click({timeout: 5000}).catch((error) => fail('«Сохранить фильтр» could not be pressed', String(error.message).slice(0, 160)));
      const named = await page.waitForFunction(() => [...document.querySelectorAll('.sf-view-head-panel[data-kind="save"] button[data-act="filter-save"]')]
        .some((node) => node.getClientRects().length && node.getBoundingClientRect().width > 0), null, {timeout: 5000}).then(() => true, () => false);
      if (!named) fail('the save window did not open', null);
      else {
        await page.waitForTimeout(300);
        await page.locator('.sf-view-head-panel[data-kind="save"] button[data-act="filter-save"]').filter({visible: true}).first().click({timeout: 5000})
          .catch((error) => fail('«Сохранить» in the save window could not be pressed', String(error.message).slice(0, 160)));
        const sent = await page.waitForFunction(() => window.__intents.some((one) => one.intent === 'filter.save' && one.payload?.filter?.name), null, {timeout: 5000})
          .then(() => true, () => false);
        if (!sent) fail('filter.save did not reach the host', await page.evaluate(() => window.__intents.map((one) => one.intent)));
      }
    }
    await page.waitForTimeout(300);
    const intents = await page.evaluate(() => window.__intents.map((one) => one.intent));
    const filterIntents = intents.filter((name) => name.startsWith('filter.'));
    if (!keeps && filterIntents.length) fail('a filter.* intent reached a host that keeps no filters', filterIntents);
    const refusal = await page.evaluate(() => document.body.innerText.includes('Хост не поддерживает это действие'));
    if (refusal) fail('«Хост не поддерживает это действие» was shown', null);
    if (errors.length) fail('console', errors);
    if (load === 1) results.push({host, width: scene.width, theme: scene.theme, phone, saveShown, saveText, window: windowGot, filterIntents});
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({probe: 'view-saved-filters-capability', scenes: results.length, failures: failures.length, results, failed: failures}, null, 1));
if (failures.length) {
  console.error(`view-saved-filters-capability: ${failures.length} failure(s); first: ${JSON.stringify(failures[0])}`);
  process.exit(1);
}
