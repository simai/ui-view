#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// One message for a group action (sf-view 1.56.4; Larena): the host answers
// applied with its own words, which the page shows from sf-view-answer, or the
// view as a warning. Real presses of the boxes and of the bar, the bar as a row
// under the head and docked under a list without one:
// - the host's words are on screen once and nothing beside them, watched from the
//   press on: no «Готово», in the bar, in a notice or in the bar's live region;
// - the bar is not left running and can be pressed again: a second action goes;
// - the marks stay on the row and go in the dock, and after a delete;
// - all under the filter: the same;
// - without a message «Готово: 2» is said, as before.
// 1440 and 390, light and dark, three loads; the console clean.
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

const WORDS = 'Опубликована 1 из 2: у второй записи нет адреса.';
const PAGE = (theme, by) => `<!doctype html>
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
<sf-view id="v" aria-label="Страницы" ${by === 'row' ? 'heading="Страницы" head="list"' : ''} collection="pages" size="1/2">
  <sf-view-table slot="content" aria-label="Страницы"></sf-view-table>
  <sf-pagination slot="pagination" page-size="20"></sf-pagination>
</sf-view></main>
<script>
(function(){
  window.__answer={answer:'applied'};window.__writes=[];window.__seen=[];
  var port={version:'1.19.0',capabilities:['row-actions','bulk-under-filter'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){
      if(intent==='query.count')return Promise.resolve({answer:'applied',data:{total:40,total_exact:true}});
      if(intent!=='query.change'){window.__writes.push(intent);return new Promise(function(done){setTimeout(function(){done(window.__answer)},150)})}
      var records=[];for(var i=1;i<=20;i+=1)records.push({id:String(i),revision:'1',actions:[],title:'Страница '+i});
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],total:40,total_exact:true,
        records:records,echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:20}}})}};
  // The page's part: the host's words, unless the view says them itself.
  document.addEventListener('sf-view-answer',function(event){var one=event.detail;
    if(one.answer==='applied'&&one.message&&one.message_status!=='warning')SF.notify({status:'success',title:one.message,source:'page'})});
  // Every result the bar shows or says, however short.
  new MutationObserver(function(){
    var bar=document.querySelector('#v sf-bulk-actions');
    var said=[bar?bar.textContent:''].concat([].map.call(document.querySelectorAll('.sf-notifications .sf-toast'),function(node){return node.textContent})).join(' ');
    if(/Готово/.test(said)||(bar&&['result','done'].indexOf(bar.getAttribute('data-state'))>=0))window.__seen.push((bar?bar.getAttribute('data-state'):'')+' '+said.replace(/\\s+/g,' ').slice(0,200));
  }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-state']});
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'publish',label:'Опубликовать',icon:'publish'},{id:'delete',label:'Удалить',icon:'delete'}];view.setHostPort(port)});
})();
</script></body></html>`;

const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const width of [1440, 390]) for (const theme of ['light', 'dark']) for (let load = 1; load <= 3; load += 1) for (const by of ['row', 'dock']) {
    const scene = `${by} ${width} ${theme} load ${load}`;
    const fail = (check, got = null) => failures.push({scene, check, got});
    const context = await browser.newContext({viewport: {width, height: 844}, colorScheme: theme, hasTouch: width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, by)});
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
    const toasts = page.locator('.sf-notifications .sf-toast');
    const toast = (words) => toasts.filter({hasText: words});
    const bar = page.locator('#v sf-bulk-actions');
    const state = () => page.evaluate(() => {
      const node = document.querySelector('#v sf-bulk-actions');
      return {state: node?.getAttribute('data-state') ?? null, count: Number(node?.getAttribute('count') ?? 0), place: node?.getAttribute('place') ?? null,
        busy: Boolean(node?.querySelector('[aria-busy="true"], [data-sf-bulk-run]')), said: node?.querySelector('[role="status"]')?.textContent.trim() ?? ''};
    });
    const mark = async (count) => {
      for (let index = 0; index < count; index += 1) await page.locator('#v sf-view-table :is(tbody tr, li)[data-row-id]').nth(index).locator(':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox').first().click();
      await page.waitForFunction((want) => Number(document.querySelector('#v sf-bulk-actions')?.getAttribute('count')) === want, count);
      await page.waitForTimeout(500);
    };
    // A button of the bar, or its line in «⋯».
    const press = async (words) => {
      const own = bar.locator('button:visible').filter({hasText: words});
      const icon = bar.locator(`button[aria-label^="${words}"]:visible`);
      if (await own.count()) await own.first().click();
      else if (await icon.count()) await icon.first().click();
      else {
        await bar.locator('.sf-bulk-actions__more button:visible').first().click();
        await page.getByRole('menuitem').filter({visible: true, hasText: words}).first().click();
      }
    };
    const act = async (words, answer) => {
      const before = await page.evaluate((next) => { window.__answer = next; window.__seen = []; return window.__writes.length; }, answer);
      await press(words);
      await page.waitForFunction((count) => window.__writes.length === count + 1, before);
      // Past the bar's own delay before it speaks (300 ms).
      await page.waitForTimeout(1200);
      return page.evaluate(() => ({intent: window.__writes.at(-1), seen: window.__seen}));
    };
    const once = async (what, got) => {
      const texts = await toasts.allInnerTexts();
      if (texts.length !== 1 || await toast(WORDS).count() !== 1) fail(`${what}: the host's words, once and alone`, texts);
      if (got.seen.length) fail(`${what}: the bar says no result`, got.seen);
      const now = await state();
      if (now.busy || ['running', 'result', 'done'].includes(now.state)) fail(`${what}: the bar is not left running`, now);
      if (process.env.PROBE_SHOTS && load === 1) await page.screenshot({path: join(process.env.PROBE_SHOTS, `bulk-host-words-${by}-${what.replaceAll(' ', '-')}-${width}-${theme}.png`)});
      return now;
    };
    const close = async () => { while (await toasts.count()) { await toasts.first().getByRole('button').last().click(); await page.waitForTimeout(400); } };
    try {
      await page.goto('http://probe.test/');
      await page.locator('#v sf-view-table :is(tbody tr, li)[data-row-id]').first().waitFor({timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      for (const status of [null, 'warning']) {
        const what = status ?? 'words';
        const answer = {answer: 'applied', message: WORDS, ...(status ? {message_status: status} : {})};
        await mark(2);
        const placed = await state();
        if ((placed.place === 'row') !== (by === 'row')) fail('the bar stands where the scene means', placed);
        const now = await once(what, await act('Опубликовать', answer));
        if (now.count !== (by === 'row' ? 2 : 0)) fail(`${what}: the marks as before`, now);
        await close();
        if (by === 'dock') await mark(2);
        // Pressed again at once: the bar took the first answer.
        const after = await once(`${what} delete`, await act('Удалить', answer));
        if (after.count !== 0) fail(`${what}: a delete clears the marks`, after);
        if (after.said && !/Выбор снят/u.test(after.said)) fail(`${what}: the live region after a delete`, after);
        await close();
      }
      await page.locator(width < 768 ? '#v .sf-table-list-head label.sf-checkbox' : '#v thead th[data-key="select"] label.sf-checkbox').first().click();
      await page.waitForTimeout(500);
      await press('Выбрать все 40');
      await page.waitForTimeout(500);
      const all = await act('Опубликовать', {answer: 'applied', message: WORDS});
      if (all.intent !== 'bulk.apply_under_filter') fail('all under the filter is asked', all);
      await once('all', all);
      await close();
      await page.reload();
      await page.locator('#v sf-view-table :is(tbody tr, li)[data-row-id]').first().waitFor({timeout: 20000});
      await page.waitForTimeout(600);
      await mark(2);
      const plain = await act('Опубликовать', {answer: 'applied'});
      if (!plain.seen.some((one) => /Готово: 2/u.test(one))) fail('without a message «Готово: 2», as before', plain);
    } catch (error) { fail(`probe error: ${String(error.message).split('\n')[0]}`); }
    if (errors.length) fail('the console is clean', errors);
    results.push({scene});
    await context.close();
  }
} finally {
  await browser.close();
}
const report = {probe: 'view-bulk-host-words', result: failures.length ? 'VIEW_BULK_HOST_WORDS_FAIL' : 'VIEW_BULK_HOST_WORDS_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
