#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The columns of a saved view are its own (Larena, 2026-12-27; sf-view 1.56.2,
// sf-view-table 1.46.8). The host keeps them as Larena's does: one layer for
// the list and one for each view, each with a revision; a save replaces the
// whole layer of the view open as it is sent, against that revision. By the mouse in the
// column window and on a column's edge:
// - own: a column hidden, one moved, one pinned and (1440) one sized in view A,
//   another hidden in «Все записи» and in B: each shows its own set, also after
//   a reload and in a new window, and so says each request;
// - whole: an empty browser record and a view with columns set: one change
//   sends and keeps the rest of them;
// - record, widths: a browser record collected before, of columns and widths and of widths alone:
//   not on screen, not in a request, nothing asked by itself, and still there;
// - late: saves answered after 2.5 s: two changes in a row and another view chosen meanwhile:
//   both are kept in the view they were made in, the other is as it was.
// 1440 and 390, light and dark, two loads; the console clean.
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

const RECORD = 'sf-pref:sf-table/columns-probe';
const LAYER_B = {domain: {width: '210px'}, state: {order: 40}, owner: {visible: false}};
const HOSTS = {
  own: {},
  whole: {layers: {B: LAYER_B}},
  record: {kept: {v: 1, columnSettings: {domain: {visible: false}, plan: {order: -5}}, widths: {state: '333px'}}},
  widths: {kept: {v: 1, widths: {state: '333px'}}},
  late: {slow: 2500, layers: {B: LAYER_B}},
};
const PAGE = (theme, name) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
if(!localStorage.getItem('probe-host')){
  localStorage.setItem('probe-host',${JSON.stringify(JSON.stringify(Object.fromEntries(['default', 'A', 'B'].map((key) => [key, {revision: 1, columns: HOSTS[name].layers?.[key] ?? {}}]))))});
  ${HOSTS[name].kept ? `localStorage.setItem('${RECORD}',${JSON.stringify(JSON.stringify(HOSTS[name].kept))});` : ''}
}
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', theme: false, preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Хранилища" preferences-key="columns-probe">
  <sf-view-table id="t" slot="content" aria-label="Хранилища"></sf-view-table>
  <sf-pagination slot="pagination" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var SLOW=${HOSTS[name].slow ?? 0};
  var copy=function(value){return JSON.parse(JSON.stringify(value))};
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'domain',label:'Домен'},{key:'state',label:'Состояние'},{key:'owner',label:'Владелец'},{key:'plan',label:'Тариф'}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,domain:'site'+i+'.test',state:'ок',owner:'Имя '+i,plan:'План '+i}});
  // The store lives past a reload and is one for every window.
  var read=function(){return JSON.parse(localStorage.getItem('probe-host'))};
  var data=function(key){var layers=read(),own=layers[key];return {
    columns:COLS.map(function(c){return Object.assign({},c,{visible:true},own.columns[c.key]||{})}),
    column_settings:{layers:{personal:copy(own)},target:{kind:key==='default'?'personal':'saved_view',key:key==='default'?null:key,revision:own.revision}},
    saved_views:['A','B'].map(function(k){return {key:k,label:'Вид '+k,level:'personal',revision:layers[k].revision,query:{sort:[],per_page:8},settings:{}}})}};
  window.__open='default';window.__saves=[];
  var later=function(answer,wait){return new Promise(function(done){setTimeout(function(){done(answer)},wait||0)})};
  var view=document.getElementById('v'),table=document.getElementById('t');
  var port={version:'1.18.0',capabilities:['row-actions','saved-views','personal-column-settings'],
    describe:function(){return {fields:COLS}},
    raise:function(intent,p){p=copy(p||{});var at=window.__open;
      if(intent==='query.change')return later({answer:'applied',sequence:p.sequence,data:Object.assign(data(at),{records:ROWS,total:3,echo:p.query})});
      if(intent==='view.open'){return later({answer:'applied',data:Object.assign(data(p.key),{echo:{sort:[],per_page:8}})}).then(function(answer){window.__open=p.key;return answer})}
      if(intent==='settings.save_personal'){
        var layers=read(),own=layers[at],answer;
        window.__saves.push({view:at,columns:p.columnSettings,revision:p.base_revision});
        if(p.base_revision!==own.revision)answer={answer:'conflict',current_revision:own.revision};
        else{layers[at]={revision:own.revision+1,columns:p.columnSettings};localStorage.setItem('probe-host',JSON.stringify(layers));answer={answer:'applied',data:data(at)}}
        return later(answer,SLOW)}
      return later({answer:'applied'})}};
  Promise.all([customElements.whenDefined('sf-view'),customElements.whenDefined('sf-view-table')]).then(function(){view.setHostPort(port)});
})();
</script></body></html>`;

const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const PANEL = 'sf-settings[data-table-settings] .sf-settings-panel:not([hidden])';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const name of Object.keys(HOSTS)) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) for (let load = 1; load <= 2; load += 1) {
    const host = HOSTS[name];
    const phone = width < 600;
    const scene = `${name} ${width} ${theme} load ${load}`;
    const fail = (check, got = null) => failures.push({scene, check, got});
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, name)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const errors = [];
    const ready = async (page) => {
      await page.locator('#t').getByText('Сайт 1').first().waitFor({state: 'visible', timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
    };
    const fresh = async () => {
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error' || (message.type() === 'warning' && !/preload|event sf-tab-change was due to leave/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
      });
      page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
      await page.goto('http://probe.test/');
      await ready(page);
      return page;
    };
    let page;
    let step = 'load';
    // The filter window on its «Представления» tab: the view is chosen there.
    // On a phone the list's filter is the bottom sheet (sf-view-table 1.46.14).
    const sheet = () => page.locator(phone ? '[data-sf-drawer-panel]' : '.sf-table-context-menu').filter({visible: true}).first();
    const choose = async (key) => {
      step = `choose ${key}`;
      await page.locator(phone ? '#t .sf-table-list-filter button' : '#t .sf-table-toolbar-start sf-button button').first().click();
      await sheet().waitFor();
      await page.waitForTimeout(300);
      await sheet().getByRole('tab').first().click();
      await sheet().locator(`[data-filter-template-key="${key}"] label`).first().click();
      await sheet().getByRole('button', {name: /^Применить/u}).click();
      await page.waitForFunction((want) => window.__open === want, key);
      await page.waitForTimeout(500);
    };
    const openColumns = async () => {
      await page.locator('#t sf-button-icon[icon="settings"] button, #t .sf-table-list-settings button').filter({visible: true}).first().click();
      await page.locator(PANEL).waitFor({state: 'visible'});
      await page.waitForTimeout(300);
      const tab = page.locator(`${PANEL} [role="tab"]`, {hasText: 'Компьютер'});
      if (await tab.count()) { await tab.first().click(); await page.waitForTimeout(200); }
    };
    const row = (key) => page.locator(`${PANEL} .sf-settings-row`).filter({has: page.locator(`.sf-settings-row-main[data-sf-option="${key}"]`)}).filter({visible: true}).first();
    const press = async (key, wait = 400) => { await row(key).locator('.sf-settings-row-main').click(); await page.waitForTimeout(wait); };
    const pin = async (key) => { await row(key).locator('.sf-settings-row-pin button').click(); await page.waitForTimeout(400); };
    const move = async (key, before) => {
      const from = await row(key).locator('.sf-settings-row-handle').boundingBox();
      const onto = await row(before).boundingBox();
      const x = from.x + from.width / 2;
      await page.mouse.move(x, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(x, from.y + from.height / 2 - 12, {steps: 4});
      await page.mouse.move(x, onto.y + onto.height * 0.25, {steps: 10});
      await page.mouse.up();
      await page.waitForTimeout(600);
    };
    const close = async () => { await page.keyboard.press('Escape'); await page.locator(PANEL).waitFor({state: 'hidden'}); await page.waitForTimeout(200); };
    const hide = async (key) => { step = `hide ${key}`; await openColumns(); await press(key); await close(); };
    const resize = async (key, by) => {
      step = `resize ${key}`;
      const edge = await page.locator(`#t thead th[data-key="${key}"] .sf-table-column-resizer`).boundingBox();
      const [x, y] = [edge.x + edge.width / 2, edge.y + edge.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + by, y, {steps: 6});
      await page.mouse.up();
      await page.waitForTimeout(500);
    };
    // The columns on screen: from the table, and at 1440 from its head as drawn.
    const screen = () => page.evaluate(() => {
      const table = document.getElementById('t');
      const drawn = [...table.querySelectorAll('thead th[data-key]')].map((cell) => cell.dataset.key).filter((key) => ['title', 'domain', 'state', 'owner', 'plan'].includes(key));
      const own = table.getColumns().filter((column) => !column.system && !['select', 'settings', 'actions'].includes(column.key) && column.visible !== false);
      return {keys: own.map((column) => column.key), pinned: own.filter((column) => column.pinned && column.pinned !== 'none').map((column) => column.key), drawn,
        widths: Object.fromEntries(own.filter((column) => column.colWidth).map((column) => [column.key, column.colWidth]))};
    });
    const layers = () => page.evaluate(() => JSON.parse(localStorage.getItem('probe-host')));
    const saves = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__saves)));
    const record = () => page.evaluate((key) => { const value = JSON.parse(localStorage.getItem(key) ?? 'null'); return {columnSettings: value?.columnSettings ?? null, widths: value?.widths ?? null}; }, RECORD);
    const hidden = async (what, want) => {
      const got = await screen();
      const off = ['title', 'domain', 'state', 'owner', 'plan'].filter((key) => !got.keys.includes(key));
      if (!same(off, want)) fail(`${what}: hidden`, {off, want});
      if (!phone && !same([...got.drawn].sort(), [...got.keys].sort())) fail(`${what}: the head as drawn`, got);
      return got;
    };
    const shot = async (what) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `view-columns-${name}-${what}-${width}-${theme}.png`)}); };
    try {
      page = await fresh();
      if (name === 'own') {
        await hide('plan');
        await choose('A');
        await hidden('A before a change', []);
        step = 'columns of A';
        await openColumns();
        await press('domain');
        await move('owner', 'state');
        await pin('owner');
        await close();
        if (!phone) await resize('state', 60);
        const a = await screen();
        if (!same(a.pinned.includes('owner'), true)) fail('A: pinned', a);
        if (!(a.keys.indexOf('owner') < a.keys.indexOf('state'))) fail('A: moved', a);
        if (!phone && !a.widths.state) fail('A: sized', a);
        await shot('A');
        await choose('B');
        const b = await hidden('B before a change', []);
        if (b.pinned.includes('owner') || Object.keys(b.widths).length) fail('B has nothing of A', b);
        await shot('B');
        await hide('state');
        const look = async (what) => {
          await choose('A');
          const got = await hidden(`${what}: A`, ['domain']);
          if (!same([got.keys, got.pinned, got.widths], [a.keys, a.pinned, a.widths])) fail(`${what}: A as it was set`, {got, a});
          await choose('B');
          const other = await hidden(`${what}: B`, ['state']);
          if (other.pinned.includes('owner')) fail(`${what}: B pins nothing of A`, other);
          await choose('default');
          await hidden(`${what}: «Все записи»`, ['plan']);
        };
        await look('back and forth');
        const sent = await saves();
        for (const one of sent.filter((entry) => entry.view === 'B')) if (one.columns.domain || one.columns.plan || one.columns.owner) fail('a request of B names a column of another view', one);
        for (const one of sent.filter((entry) => entry.view === 'default')) if (one.columns.domain || one.columns.state) fail('a request of «Все записи» names a column of a view', one);
        step = 'reload'; await page.reload(); await ready(page);
        await look('after a reload');
        const first = page;
        step = 'a new window'; page = await fresh();
        await look('in a new window');
        await hide('owner');
        const last = (await saves()).at(-1);
        if (last?.view !== 'default' || last.columns.plan?.visible !== false || last.columns.owner?.visible !== false) fail('a change in the new window sends the layer and itself', last);
        await first.close();
        if ((await saves()).some((one) => one.view !== 'default')) fail('opening a view saves nothing', await saves());
      } else if (name === 'whole') {
        await choose('B');
        await hidden('B as the host holds it', ['owner']);
        if ((await saves()).length) fail('opening a view saves nothing', await saves());
        await hide('plan');
        const [sent, kept] = [await saves(), (await layers()).B.columns];
        if (sent.length !== 1 || sent[0].view !== 'B') fail('one request, for B', sent);
        for (const [key, value] of Object.entries(LAYER_B)) for (const [field, want] of Object.entries(value)) if (kept[key]?.[field] !== want) fail(`B keeps ${key}.${field}`, kept);
        if (kept.plan?.visible !== false) fail('B has the change', kept);
        await page.reload(); await ready(page);
        await choose('B');
        await hidden('B after a reload', ['owner', 'plan']);
      } else if (host.kept) {
        const clean = async (what) => {
          const got = await hidden(what, []);
          if (got.keys[0] !== 'title' || got.widths.state === '333px') fail(`${what}: the record is not on screen`, got);
        };
        await clean('«Все записи»');
        await choose('B');
        await clean('B');
        if ((await saves()).length) fail('nothing is asked by itself', await saves());
        await hide('owner');
        const sent = await saves();
        if (sent.length !== 1 || !same(Object.keys(sent[0].columns), ['owner'])) fail('a change sends nothing of the record', sent);
        await page.reload(); await ready(page);
        await choose('B');
        await hidden('B after a reload', ['owner']);
        const left = await record();
        if (!same(left, {columnSettings: host.kept.columnSettings ?? null, widths: host.kept.widths ?? null})) fail('the record is as it was', left);
      } else {
        await choose('A');
        step = 'two changes in a row';
        await openColumns();
        await press('domain', 60);
        await press('state', 60);
        await close();
        await choose('B').catch(async () => { await page.waitForFunction(() => window.__open === 'B'); });
        await page.waitForTimeout(host.slow * 2);
        const now = await layers();
        await hidden('B after the late answers', ['owner']);
        if (!same(now.B, {revision: 1, columns: LAYER_B})) fail('B on the host is as it was', now.B);
        if (now.A.columns.domain?.visible !== false || now.A.columns.state?.visible !== false) fail('both changes are kept in A', now.A);
        if ((await saves()).some((one) => one.view !== 'A')) fail('the saves went to A', await saves());
        await hide('plan');
        await page.waitForTimeout(host.slow + 300);
        const after = (await layers()).B.columns;
        if (after.domain?.visible === false || after.state?.visible === false || after.plan?.visible !== false || after.domain?.width !== '210px') fail('the next change in B is of B', after);
        await choose('A');
        await hidden('A again', ['domain', 'state']);
      }
      await shot('end');
      const said = await page.evaluate(() => [...document.querySelectorAll('.sf-notify, sf-notification, [data-sf-notify], .sf-alert')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()).filter(Boolean));
      if (said.length) fail('no notice', said);
      results.push({scene});
    } catch (error) { fail(`the walk stopped at ${step}`, String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('the console is clean', errors);
    await context.close();
  }
} finally {
  await browser.close();
}
const report = {probe: 'view-columns-per-view', result: failures.length ? 'VIEW_COLUMNS_PER_VIEW_FAIL' : 'VIEW_COLUMNS_PER_VIEW_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
