#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The group actions bar over all under the filter (sf-view 1.56.6; Larena at
// 390): 22 records by 20, the host's count word «Отмечено:», the bar as a row
// under the head. By real presses:
// - the page marked: «Отмечено: 20» and the offer «Выбрать все 22»; all:
//   «Выбраны все 22» and «Снять выбор», the host's word nowhere;
// - the bar at rest is not drawn again: the button «В архив» on screen is the
//   same node through a second of frames, in both states;
// - one press of it goes to the host with 22, and the emptied list has no bar,
//   no button and no «Отмечено: 0», watched from the answer on;
// - two marked rows archived: no mark is left of them.
// Widths 1440, 390 and each from 380 to 400: the redrawing came where the row
// was a few pixels short. That part is the Framework's own bar
// (sf-bulk-actions 1.4.3): with an older pair it may be red here.
// 1440 and 390 light and dark, three loads; the other widths once; the console clean.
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

const PAGE = (theme) => `<!doctype html>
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
<sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages" size="1/2">
  <sf-view-table slot="content" aria-label="Страницы"></sf-view-table>
  <sf-pagination slot="pagination" page-size="20" selected-label="Отмечено:"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var ids=[];for(var i=1;i<=22;i+=1)ids.push(String(i));
  window.__writes=[];window.__said=[];window.__watch=false;
  var port={version:'1.18.0',capabilities:['row-actions','bulk-under-filter'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){
      if(intent!=='query.change'){
        window.__writes.push({intent:intent,total:p.confirmed_total});
        ids=intent==='bulk.apply_under_filter'?[]:ids.filter(function(id){return p.record_ids.map(String).indexOf(id)<0});
        return new Promise(function(done){setTimeout(function(){window.__watch=true;done({answer:'applied'})},150)})}
      var from=((Number(p.query.page)||1)-1)*20;
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],total:ids.length,total_exact:true,
        records:ids.slice(from,from+20).map(function(id){return {id:id,revision:'1',actions:[],title:'Страница '+id}}),
        echo:{filters_chosen:[],filters:{},search:'',sort:[],page:Number(p.query.page)||1,per_page:20}}})}};
  // Every count line drawn after the answer, however short.
  (function look(){
    var line=document.querySelector('#v .sf-bulk-actions__count');
    var words=line&&line.getClientRects().length?line.textContent.trim():'';
    if(window.__watch&&words&&window.__said.at(-1)!==words)window.__said.push(words);
    requestAnimationFrame(look)})();
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script></body></html>`;

const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  const scenes = [];
  for (const width of [1440, 390]) for (const theme of ['light', 'dark']) for (let load = 1; load <= 3; load += 1) scenes.push([width, theme, load]);
  for (let width = 380; width <= 400; width += 1) if (width !== 390) scenes.push([width, 'light', 1]);
  for (const [width, theme, load] of scenes) {
    const scene = `${width} ${theme} load ${load}`;
    const fail = (check, got = null) => failures.push({scene, check, got});
    const context = await browser.newContext({viewport: {width, height: 844}, colorScheme: theme, hasTouch: width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme)});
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
    const bar = page.locator('#v sf-bulk-actions');
    const row = (index) => page.locator('#v sf-view-table :is(tbody tr, li)[data-row-id]').nth(index).locator(':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox').first();
    // The words on screen, the button of the action (or «⋯» that holds it) and the count.
    const state = () => page.evaluate(() => {
      const seen = (node) => Boolean(node?.getClientRects().length);
      const node = document.querySelector('#v sf-bulk-actions');
      return {count: Number(node?.getAttribute('count') ?? 0), words: [...node?.querySelectorAll('.sf-bulk-actions__count') ?? []].filter(seen).map((one) => one.textContent.trim()).join(' '),
        buttons: [...node?.querySelectorAll('button') ?? []].filter(seen).map((one) => one.getAttribute('aria-label') || one.textContent.trim())};
    });
    // Nothing is asked of the page for a second: the bar's buttons stay the same nodes.
    const still = async (what) => {
      await page.waitForTimeout(700);
      const drawn = await page.evaluate(() => new Promise((done) => {
        const node = document.querySelector('#v sf-bulk-actions');
        let changes = 0;
        const watch = new MutationObserver((list) => { changes += list.filter((one) => one.addedNodes.length || one.removedNodes.length).length; });
        watch.observe(node, {childList: true, subtree: true});
        const before = [...node.querySelectorAll('button')];
        setTimeout(() => { watch.disconnect(); done({changes, same: before.length > 0 && before.every((one) => one.isConnected)}); }, 1000);
      }));
      if (drawn.changes || !drawn.same) fail(`${what}: the bar at rest is not drawn again`, drawn);
    };
    // A button of the bar, or its line in «⋯».
    const press = async (words) => {
      const own = bar.locator('button:visible').filter({hasText: words});
      const icon = bar.locator(`button[aria-label^="${words}"]:visible`);
      if (await own.count()) await own.first().click({timeout: 4000});
      else if (await icon.count()) await icon.first().click({timeout: 4000});
      else {
        await bar.locator('.sf-bulk-actions__more button:visible').first().click({timeout: 4000});
        await page.getByRole('menuitem').filter({visible: true, hasText: words}).first().click({timeout: 4000});
      }
    };
    const archive = async (what) => {
      const before = await page.evaluate(() => { window.__said = []; window.__watch = false; return window.__writes.length; });
      await press('В архив');
      await page.waitForFunction((count) => window.__writes.length === count + 1, before);
      await page.waitForTimeout(1200);
      const said = await page.evaluate(() => window.__said);
      if (said.some((words) => /(^|\D)0(\D|$)/u.test(words))) fail(`${what}: no line with zero, not for a frame`, said);
      return page.evaluate(() => window.__writes.at(-1));
    };
    try {
      await page.goto('http://probe.test/');
      await row(0).waitFor({timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      await page.locator(width < 768 ? '#v .sf-table-list-head label.sf-checkbox' : '#v thead th[data-key="select"] label.sf-checkbox').first().click();
      await still('the page');
      const some = await state();
      if (some.words !== 'Отмечено: 20') fail('the page: the host\'s word with the marked rows', some);
      await press('Выбрать все 22');
      await still('all');
      const all = await state();
      if (all.words !== 'Выбраны все 22') fail('all: «Выбраны все 22»', all);
      if (process.env.PROBE_SHOTS && load === 1) await page.screenshot({path: join(process.env.PROBE_SHOTS, `bulk-bar-all-${width}-${theme}.png`)});
      const sent = await archive('all');
      if (sent.intent !== 'bulk.apply_under_filter' || sent.total !== 22) fail('all: asked under the filter with 22', sent);
      const empty = await state();
      if (empty.count || empty.words || empty.buttons.length) fail('all archived: no bar over an empty list', empty);
      if (process.env.PROBE_SHOTS && load === 1) await page.screenshot({path: join(process.env.PROBE_SHOTS, `bulk-bar-empty-${width}-${theme}.png`)});
      await page.reload();
      await row(0).waitFor({timeout: 20000});
      await page.waitForTimeout(600);
      for (const index of [0, 1]) await row(index).click();
      await page.waitForTimeout(500);
      const two = await archive('two');
      if (two.intent !== 'bulk.apply_selected') fail('two: asked for the marked rows', two);
      const left = await state();
      if (left.count || left.words) fail('two archived: nothing marked is left', left);
    } catch (error) { fail(`probe error: ${String(error.message).split('\n')[0]}`); }
    if (errors.length) fail('the console is clean', errors);
    results.push({scene});
    await context.close();
  }
} finally {
  await browser.close();
}
const report = {probe: 'view-bulk-bar-390', result: failures.length ? 'VIEW_BULK_BAR_390_FAIL' : 'VIEW_BULK_BAR_390_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
