#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The saved filter a list opens with can stop being that (sf-view 1.56.0,
// simai.dataview-port 1.19.0). Real presses of «Фильтр», of the filter's «⋯» and
// of its entries, a menu on a desktop and a sheet on a phone:
// - host 1.19.0: the default filter says «Не открывать по умолчанию», the other
//   «Сделать по умолчанию»; the press sends filter.default {id, default: false},
//   the pin goes from the list and the entry is «Сделать по умолчанию» again; that
//   one sends {id} alone and the pin is back;
// - hosts 1.18.0 and 1.15.0: the default filter says «По умолчанию», which cannot
//   be pressed, the new words are nowhere, no payload carries `default`, and
//   another filter made the default takes the pin, as before;
// - the entry is whole on screen: inside the window, not cut, no sideways scroll.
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

const HOSTS = {
  'v1.19.0': {version: '1.19.0', clears: true},
  'v1.18.0': {version: '1.18.0'},
  'v1.15.0': {version: '1.15.0'},
};
const OFF = 'Не открывать по умолчанию';
const MAKE = 'Сделать по умолчанию';
const IS = 'По умолчанию';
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
  var NEW={status:{operator:'in',values:['new']}},WORK={status:{operator:'in',values:['work']}};
  var SAVED=[{id:'f-new',name:'Новые',kind:'own',revision:'r1',fields:['status'],filters:NEW,default:true},
    {id:'f-team',name:'Отдел',kind:'shared',owner_name:'Анна',fields:['status'],filters:WORK}];
  // The host as the edition it declares describes it: before 1.19.0 the payload
  // of filter.default is closed, so a key it does not know is refused.
  var port={version:HOST.version,capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
      if(intent==='filter.default'){
        if('default' in p&&!HOST.clears)return Promise.resolve({answer:'refused',reason:'payload_invalid',message:'Неизвестный ключ default'});
        SAVED=SAVED.map(function(one){return Object.assign({},one,{default:one.id===String(p.id)?p.default!==false:p.default===false?one.default===true:false})})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:SAVED}});
      var q=p.query||{};
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:4,saved_filters:SAVED,
        echo:{filters_chosen:q.filters_chosen||[],filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:1,per_page:8}}})}};
  customElements.whenDefined('sf-view').then(function(){table.setFilterFields&&table.setFilterFields(FIELDS);view.setHostPort(port)});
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
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const phone = width < 600;
    const filterButton = page.locator(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first();
    const panel = page.locator('.sf-view-head-panel[data-kind="filter"]').filter({visible: true});
    const layers = page.locator('.sf-view-head-panel, [role="menuitem"]').filter({visible: true});
    const close = async () => { for (let at = 0; at < 4 && await layers.count(); at += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(350); } };
    const openWindow = async () => {
      if (!await panel.count()) await filterButton.click();
      await panel.first().waitFor();
      await page.waitForTimeout(400);
      if (await panel.getByRole('tab').count()) await panel.getByRole('tab').first().click();
      await page.waitForTimeout(200);
    };
    // The filters that carry the pin in the window's list.
    const pinned = async () => {
      await openWindow();
      return page.evaluate(() => [...document.querySelectorAll('.sf-view-head-saved')].filter((row) => row.getClientRects().length && row.querySelector('sf-icon[icon="push_pin"]'))
        .map((row) => row.querySelector('[data-saved]').getAttribute('data-saved')));
    };
    // «⋯» of a filter, and its entry about the default.
    const openMenu = async (id) => {
      await openWindow();
      await page.locator(`button[data-saved-menu="${id}"], [data-saved-menu="${id}"] button`).filter({visible: true}).first().click();
      const item = page.getByRole(phone ? 'button' : 'menuitem', {name: /по умолчанию/iu}).filter({visible: true}).last();
      await item.waitFor();
      await page.waitForTimeout(500);
      const words = (await item.innerText()).split('\n').map((one) => one.trim()).filter((one) => /умолчанию/u.test(one)).join(' ');
      const box = await item.evaluate((node) => {
        const at = node.getBoundingClientRect();
        const text = [...node.querySelectorAll('*')].filter((one) => !one.children.length && /умолчанию/u.test(one.textContent)).pop() ?? node;
        return {inside: at.left >= 0 && at.right <= innerWidth && at.top >= 0 && at.bottom <= innerHeight,
          whole: text.scrollWidth <= text.clientWidth || getComputedStyle(text).display === 'inline',
          sideways: document.documentElement.scrollWidth > innerWidth};
      });
      if (!box.inside || !box.whole || box.sideways) fail(`«${words}» is whole on screen`, box);
      if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `default-filter-${name}-${id}-${width}-${theme}.png`)});
      const enabled = await item.isEnabled() && await item.getAttribute('aria-disabled') !== 'true';
      return {item, words, enabled};
    };
    const sent = () => page.evaluate(() => window.__intents.filter((one) => one.intent === 'filter.default').map((one) => one.payload));
    const say = async (what, menu, words, enabled = true) => { if (menu.words !== words || menu.enabled !== enabled) fail(what, {words: menu.words, enabled: menu.enabled}); };
    const pins = async (what, want) => { const got = await pinned(); if (JSON.stringify(got) !== JSON.stringify(want)) fail(what, got); };
    const payloads = async (want) => { const got = await sent(); if (JSON.stringify(got) !== JSON.stringify(want)) fail('what is sent', got); };
    const press = async (menu) => { await menu.item.click(); await page.waitForTimeout(600); await close(); };
    try {
      await page.goto('http://probe.test/');
      await filterButton.waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const got = await drawnTheme(page);
      if (got.theme !== theme || !got.classes.includes(`theme-${theme}`)) fail(`the page is drawn ${theme}`, got);
      await pins('the default filter carries the pin', ['f-new']);
      if (host.clears) {
        let menu = await openMenu('f-team');
        await say('another filter offers to become the default', menu, MAKE);
        await close();
        menu = await openMenu('f-new');
        await say('the default one offers to stop it', menu, OFF);
        await press(menu);
        await payloads([{id: 'f-new', default: false}]);
        await pins('no filter carries the pin', []);
        menu = await openMenu('f-new');
        await say('it offers to become the default again', menu, MAKE);
        await press(menu);
        await payloads([{id: 'f-new', default: false}, {id: 'f-new'}]);
        await pins('the pin is back', ['f-new']);
      } else {
        let menu = await openMenu('f-new');
        await say('the default one says what it is and is not pressed', menu, IS, false);
        if (await page.getByText(OFF).filter({visible: true}).count()) fail('the new words on an earlier edition');
        await menu.item.click({force: true});
        await page.waitForTimeout(400);
        await close();
        await payloads([]);
        menu = await openMenu('f-team');
        await say('another filter offers to become the default', menu, MAKE);
        await press(menu);
        await payloads([{id: 'f-team'}]);
        await pins('the pin goes to it', ['f-team']);
      }
      if (await page.locator('.sf-notifications .sf-toast').count()) fail('nothing is said', await page.locator('.sf-notifications .sf-toast').allInnerTexts());
    } catch (error) { fail(`probe error: ${String(error.message).split('\n')[0]}`); }
    if (errors.length) fail('the console is clean', errors);
    results.push({scene});
    await context.close();
  }
} finally {
  await browser.close();
}
const report = {probe: 'view-default-filter-off', result: failures.length ? 'VIEW_DEFAULT_FILTER_OFF_FAIL' : 'VIEW_DEFAULT_FILTER_OFF_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
