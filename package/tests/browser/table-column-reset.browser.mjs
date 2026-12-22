#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-22 (msg-e2cef5ce): «Сбросить» of the column window went
// back to the state the window opened with, so columns a person had switched on
// before a reload stayed and were saved again. It brings back the defaults
// (C106, question 4 of its study): the columns as the host gives them without
// the person's layer, now, after a reload, and in SF.Preferences.
// By real presses at 1440 and 390 (1024 with the list head): two columns switched on, a reload (they
// stay), «Сбросить», a reload; then «Сбросить» with nothing changed; then a
// change and «Сбросить» in one opening. Hosts:
// - folded: port layers, the save answers with the new columns (Larena's);
// - bare: the save answers «applied» alone (the port's reference host);
// - shared: a shared layer hides a column: the reset keeps what it says;
// - session: no personal-column-settings, the list head's «Колонки»;
// - alone: a table without a view, preferences-key; the events it raises.
// «Телефон» of the same window (C457): a field off, a reload, «Сбросить».
// Two tabs of one browser: a reset in one reaches the other.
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
  folded: {personal: true, answers: true},
  bare: {personal: true, answers: false},
  shared: {personal: true, answers: true, shared: {domain: {visible: false}, owner: {visible: true}}},
  session: {personal: false, head: true},
  alone: {alone: true},
};
const PAGE = (theme, name) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'fs', pluginListVersion: 'fs', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main>
${HOSTS[name].alone ? '<sf-view-table id="t" aria-label="Сайты" toolbar="true" preferences-key="reset-probe"></sf-view-table>' : `<sf-view id="v" aria-label="Сайты" preferences-key="reset-probe"${HOSTS[name].head ? ' head="list"' : ''}>
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
  <sf-pagination slot="pagination" page-size="8"></sf-pagination>
</sf-view>`}</main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[name])};
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'domain',label:'Домен'},{key:'state',label:'Состояние'},{key:'owner',label:'Владелец',visible:false},{key:'plan',label:'Тариф',visible:false}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,domain:'d'+i,state:'ок',owner:'о'+i,plan:'п'+i}});
  // The host's own store lives past a reload.
  var layer=function(){return JSON.parse(localStorage.getItem('probe-host')||'{"revision":0,"columns":{}}')};
  var data=function(){var own=layer();return {columns:COLS.map(function(c){return Object.assign({},c,{visible:c.visible!==false},(HOST.shared||{})[c.key]||{},own.columns[c.key]||{})}),
    column_settings:{layers:{shared:{revision:0,columns:HOST.shared||{}},personal:{revision:own.revision,columns:own.columns}},target:{kind:'personal',revision:own.revision,key:null}}}};
  window.__saves=[];window.__events=[];
  var view=document.getElementById('v'),table=document.getElementById('t');
  ['sf-view-table-save','sf-view-table-column-settings-reset'].forEach(function(n){table.addEventListener(n,function(e){window.__events.push({name:n,detail:JSON.parse(JSON.stringify(e.detail))})})});
  customElements.whenDefined('sf-view-table').then(function(){
    if(!view){table.setColumns(COLS);table.setRows(ROWS);return}
    customElements.whenDefined('sf-view').then(function(){view.setHostPort({version:'1.18.0',capabilities:['row-actions'].concat(HOST.personal?['personal-column-settings']:[]),
      describe:function(){return {fields:COLS}},
      raise:function(intent,p){
        if(intent==='settings.save_personal'){var own=layer();window.__saves.push(JSON.parse(JSON.stringify(p)));
          if(p.base_revision!==own.revision)return Promise.resolve({answer:'conflict',current_revision:own.revision});
          localStorage.setItem('probe-host',JSON.stringify({revision:own.revision+1,columns:p.columnSettings}));
          return Promise.resolve(HOST.answers?{answer:'applied',data:data()}:{answer:'applied'})}
        if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:Object.assign({records:ROWS,total:3},HOST.personal?data():{columns:COLS})});
        return Promise.resolve({answer:'applied'})}})})});
})();
</script></body></html>`;

const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const browser = await chromium.launch({ignoreDefaultArgs: ['--hide-scrollbars'], ...(process.env.PROBE_CHANNEL ? {channel: process.env.PROBE_CHANNEL} : {})});
const PANEL = 'sf-settings[data-table-settings] .sf-settings-panel:not([hidden])';
const shown = (page) => page.evaluate(() => document.getElementById('t').getColumns().filter((column) => !column.system && !['select', 'settings', 'actions'].includes(column.key) && column.visible !== false).map((column) => column.key).join());
const phoneKeys = (page) => page.evaluate(() => document.getElementById('t').phoneShownKeys().join());
const kept = (page) => page.evaluate(() => { const table = document.getElementById('t'); const value = window.SF.Preferences.read(table.viewPreferenceKey) ?? {}; return {columns: value.columnSettings ?? null, widths: value.widths ?? null, phone: value.view?.phoneFields ?? null}; });
const wait = async (page, read, want) => { let got; for (let at = 0; at < 30; at += 1) { got = await read(page); if (got === want) break; await page.waitForTimeout(50); } return got; };
const ready = async (page) => {
  await page.locator('#t').getByText('Сайт 1').first().waitFor({state: 'visible', timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
};
const open = async (page) => {
  if (!await page.locator(PANEL).count()) {
    const gear = page.locator('#t sf-button-icon[icon="settings"] button, #v .sf-view-head-columns button, #t .sf-table-list-settings button').filter({visible: true}).first();
    await gear.click();
  }
  await page.locator(PANEL).waitFor({state: 'visible'});
  await page.waitForTimeout(300);
};
const tab = async (page, text) => { const one = page.locator(`${PANEL} [role="tab"]`, {hasText: text}); if (await one.count()) { await one.first().click(); await page.waitForTimeout(200); } };
const press = async (page, key) => { await page.locator(`${PANEL} .sf-settings-row-main[data-sf-option="${key}"]`).filter({visible: true}).first().click(); await page.waitForTimeout(350); };
const reset = async (page) => { await page.locator(`${PANEL} button[data-sf-reset], ${PANEL} [data-sf-reset] button`).filter({visible: true}).first().click(); };
const close = async (page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); };
const SCENES = [{width: 1440, theme: 'light', loads: 2}, {width: 390, theme: 'dark', loads: 1}];
try {
  // The list head keeps «Колонки» inside a sheet on a phone: 1024 there.
  for (const name of Object.keys(HOSTS)) for (const scene of SCENES.map((one) => (HOSTS[name].head && one.width < 600 ? {...one, width: 1024} : one))) for (let load = 1; load <= scene.loads; load += 1) {
    const host = HOSTS[name];
    const DEFAULT = host.shared ? 'title,state,owner' : 'title,domain,state';
    const MORE = host.shared ? ['domain', 'plan'] : ['owner', 'plan'];
    const ALL = 'title,domain,state,owner,plan';
    const tag = `${name} ${scene.width} ${scene.theme} load ${load}`;
    const fail = (check, got) => failures.push(`${tag}: ${check}: ${JSON.stringify(got)}`);
    const same = (check, got, want) => { if (got !== want) fail(check, {got, want}); };
    const context = await browser.newContext({viewport: {width: scene.width, height: 900}, colorScheme: scene.theme});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, name)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const errors = [];
    const fresh = async () => {
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.setDefaultNavigationTimeout(30000);
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => { if (message.type() === 'error' || (message.type() === 'warning' && !/preload|event sf-tab-change was due to leave|icon subset/u.test(message.text()))) errors.push(message.text().slice(0, 200)); });
      await page.goto('http://probe.test/');
      await ready(page);
      return page;
    };
    let step = 'load';
    try {
      const page = await fresh();
      const reload = async () => { await page.reload(); await ready(page); };
      const cleared = async (when) => {
        same(`${when}: the columns`, await wait(page, shown, DEFAULT), DEFAULT);
        const pref = await kept(page);
        if (pref.columns || pref.widths) fail(`${when}: SF.Preferences still holds the columns`, pref);
        if (host.personal) {
          await page.waitForTimeout(200);
          const layer = await page.evaluate(() => JSON.parse(localStorage.getItem('probe-host')));
          if (Object.keys(layer.columns).length) fail(`${when}: the host still holds the layer`, layer);
        }
        const said = await page.evaluate(() => [...document.querySelectorAll('.sf-notify, sf-notification, [data-sf-notify], .sf-alert')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()).filter(Boolean));
        if (said.length) fail(`${when}: a notice`, said);
      };
      same('the first columns', await wait(page, shown, DEFAULT), DEFAULT);
      step = 'two columns on';
      await open(page); await tab(page, 'Компьютер');
      for (const key of MORE) await press(page, key);
      same('two columns on', await wait(page, shown, ALL), ALL);
      await close(page);
      step = 'reload'; await reload();
      same('they stay after a reload', await wait(page, shown, ALL), ALL);
      step = 'reset';
      const other = await fresh();
      same('another tab', await wait(other, shown, ALL), ALL);
      await open(page); await tab(page, 'Компьютер');
      if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `reset-${name}-${scene.width}-before.png`)});
      await page.evaluate(() => { window.__events.length = 0; window.__saves.length = 0; });
      await reset(page);
      await cleared('reset');
      const ticks = await page.evaluate(([panel, keys]) => keys.map((key) => [...document.querySelectorAll(`${panel} .sf-settings-row-main[data-sf-option="${key}"]`)].find((node) => node.getClientRects().length)?.getAttribute('aria-checked')).join(), [PANEL, MORE]);
      same('the window after the reset', ticks, 'false,false');
      if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `reset-${name}-${scene.width}-after.png`)});
      const events = await page.evaluate(() => window.__events);
      const saves = await page.evaluate(() => window.__saves);
      const names = events.map((one) => one.name.replace('sf-view-table-', '')).join();
      same('the table says', names, host.alone ? 'column-settings-reset,save' : 'column-settings-reset');
      if (host.alone && JSON.stringify(events.at(-1)?.detail.columnSettings) !== '{}') fail('the save of a table alone', events.at(-1));
      if (host.personal && (!saves.length || saves.some((one) => Object.keys(one.columnSettings).length))) fail('the port got', saves);
      if (!host.personal) {
        // Nothing on a host: the other tab follows the browser's store alone.
        same('the other tab follows', await wait(other, shown, DEFAULT), DEFAULT);
      }
      await other.close();
      await close(page);
      step = 'reload after the reset'; await reload(); await cleared('reload after the reset');
      step = 'nothing changed';
      await open(page); await tab(page, 'Компьютер'); await reset(page); await cleared('reset with nothing changed');
      step = 'a change and a reset in one opening';
      await press(page, MORE[0]); await reset(page); await cleared('a change and a reset in one opening');
      await close(page); await reload(); await cleared('and after a reload');
      step = 'phone tab';
      const phone = await phoneKeys(page);
      await open(page);
      if (await page.locator(`${PANEL} [role="tab"]`, {hasText: 'Телефон'}).count()) {
        await tab(page, 'Телефон');
        const off = phone.split(',')[0];
        await press(page, off);
        const less = await phoneKeys(page);
        if (less === phone) fail('«Телефон»: the field stays', less);
        await close(page); await reload();
        same('«Телефон»: kept after a reload', await phoneKeys(page), less);
        await open(page); await tab(page, 'Телефон'); await reset(page);
        same('«Телефон»: reset', await wait(page, phoneKeys, phone), phone);
        await close(page); await reload();
        same('«Телефон»: after a reload', await phoneKeys(page), phone);
      } else fail('no «Телефон» tab', await page.locator(`${PANEL} [role="tab"]`).allTextContents());
      results.push({tag});
    } catch (error) { fail(`the walk stopped at ${step}`, String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors.slice(0, 2));
    await context.close();
  }
} finally { await browser.close(); }
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({scenes: results.length, failures: failures.length}));
if (failures.length) { console.error(failures.slice(0, 60).join('\n')); process.exit(1); }
console.log('TABLE_COLUMN_RESET_OK');
