#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View 1.26.1 (Larena order msg-1334f95e, test.stand.larena.dev 1.7.66, a
// table of 450 rows): the list's page, search, sort and filters come back
// with the browser's Back. By real presses, served through the Loader, the
// pages sent no-store (no back/forward cache, as an admin screen is), 1440
// and 390, light and dark, three loads of each look.
// - a: page 2, a record opened (the address gets ?record_id=..&record_mode=view,
//   a new document), Back: page 2 again, its rows, the page field says 2;
// - b: «Биллинг» searched, a record opened, Back: the search and its rows;
// - c: page 2, another address, Back: the page field and the rows agree (2);
// - sort: a column sorted, a record opened, Back: the same order;
// - spa: the host opens the record by pushState and draws its screen again
//   on popstate (a new sf-view): Back brings page 2 back;
// - fresh: the list opened anew from a link (no history entry): page 1, no
//   search (what is kept is the entry's, not the browser's).
// The console is clean on every load.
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

const LIST = (head) => `<sf-view id="a" aria-label="Решения" heading="Решения" ${head ? 'head="list"' : ''} collection="demo_solutions" preferences-key="h1261-solutions">
  <sf-view-table slot="content" aria-label="Решения"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20"></sf-pagination>
</sf-view>`;
const PAGE = (theme) => (url) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'h1261', pluginListVersion: 'h1261', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="screen">
${url.pathname === '/other' ? '<p id="other">Другая страница</p>' : LIST(url.searchParams.get('head') === 'list')}
${url.searchParams.get('record_id') ? `<p id="record">Запись ${url.searchParams.get('record_id')}</p>` : ''}
</main>
<script>
(function(){
  if (!document.getElementById('a')) return;
  var MODE=${JSON.stringify(url.searchParams.get('mode') || 'navigate')};
  var HEAD=${JSON.stringify(url.searchParams.get('head') || '')};
  var KINDS=[{value:'module',label:'Модуль'},{value:'service',label:'Сервис'},{value:'report',label:'Отчёт'}];
  var COLS=[{key:'title',label:'Название',role:'title',list:'title',sortable:true},{key:'kind',label:'Вид',list:'supporting',sortable:true,property_type:'choice',options:KINDS}];
  var ALL=[];for(var i=0;i<450;i++)ALL.push({id:'r'+(i+1),revision:'1',actions:['view'],title:(i%9===4?'Биллинг ':'Решение ')+'№'+(1001+i),kind:['module','service','report'][i%3]});
  window.__asked=[];
  var port={version:'1.15.0',capabilities:['row-actions'],
    describe:function(){return {fields:[{key:'kind',label:'Вид',propertyType:'choice',filter:{enabled:true,control:'multi-select',operators:['in'],defaultOperator:'in',options:KINDS}}],layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};
      if(intent==='query.change'){var q=p.query||{},per=+q.per_page||20,page=+q.page||1,s=String(q.search||'').trim().toLowerCase();
        window.__asked.push({page:page,search:q.search||'',sort:q.sort||[],filters:q.filters||{}});
        var kinds=null;var f=(q.filters||{}).kind;if(f){kinds=Array.isArray(f)?f:Array.isArray(f.values)?f.values:f.value!=null?[].concat(f.value):null}
        var rows=ALL.filter(function(r){return (!s||r.title.toLowerCase().indexOf(s)!==-1)&&(!kinds||!kinds.length||kinds.indexOf(r.kind)!==-1)});
        var sort=(q.sort||[])[0];
        if(sort){rows=rows.slice().sort(function(x,y){var a=x[sort.key]||x[sort.field]||'',b=y[sort.key]||y[sort.field]||'';return (a<b?-1:a>b?1:0)*(sort.direction==='desc'?-1:1)})}
        return new Promise(function(done){setTimeout(function(){done({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:rows.slice((page-1)*per,page*per),total:rows.length,
          echo:{filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:page,per_page:per}}})},40)})}
      if(intent==='record.open'){var id=p.record_id||(p.record_ids||[])[0];
        var next='/?'+(HEAD?'head='+HEAD+'&':'')+(MODE==='spa'?'mode=spa&':'')+'record_id='+encodeURIComponent(id)+'&record_mode=view';
        if(MODE==='spa'){history.pushState(history.state,'',next);document.getElementById('record')||document.getElementById('screen').insertAdjacentHTML('beforeend','<p id="record">Запись '+id+'</p>')}
        else location.assign(next);
        return Promise.resolve({answer:'applied'})}
      return Promise.resolve({answer:'applied'})}};
  // The table's filter fields, as the data standard adapter gives them (setFilterFields).
  var FILTERS=[{key:'kind',label:'Вид',filter:{enabled:true,control:'multi-select',operators:['in'],defaultOperator:'in',options:KINDS}}];
  var connect=function(view){customElements.whenDefined('sf-view').then(function(){view.setHostPort(port)});
    customElements.whenDefined('sf-view-table').then(function(){var t=view.querySelector('sf-view-table');if(t&&t.setFilterFields)t.setFilterFields(FILTERS)})};
  connect(document.getElementById('a'));
  // An SPA host draws its screen again on Back: a new list element.
  if(MODE==='spa')addEventListener('popstate',function(){
    var old=document.getElementById('a');var box=document.createElement('div');box.innerHTML=${JSON.stringify(LIST(url.searchParams.get('head') === 'list'))};
    var fresh=box.firstElementChild;old.replaceWith(fresh);var rec=document.getElementById('record');if(rec&&!new URLSearchParams(location.search).get('record_id'))rec.remove();connect(fresh)});
})();
</script></body></html>`;

const LOADS = Number(process.env.H1261_LOADS) || 3;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

const look = (page) => page.evaluate(() => {
  const view = document.getElementById('a');
  if (!view) return null;
  const rows = [...view.querySelectorAll('sf-view-table tbody tr[data-row-id], sf-view-table li[data-row-id]')].map((row) => row.getAttribute('data-row-id'));
  const pager = view.querySelector('sf-pagination[slot="pagination"]');
  const field = pager?.querySelector('input') ?? pager?.shadowRoot?.querySelector('input');
  const search = [...document.querySelectorAll('#a input[type="search"], #a sf-input-search input, #a input')].find((one) => one.closest('sf-pagination') === null);
  return {rows: rows.length, first: rows[0] ?? null, last: rows.at(-1) ?? null, page: view.query?.page ?? null, search: view.query?.search ?? '',
    sort: JSON.stringify(view.query?.sort ?? []), filters: JSON.stringify(view.query?.filters ?? {}),
    // The kinds of the rows drawn, by their ids (the host's kind is the id's
    // place modulo 3): a phone draws the rows as cards without the column.
    kinds: [...new Set(rows.map((id) => ['Модуль', 'Сервис', 'Отчёт'][(Number(id.slice(1)) - 1) % 3]))].sort(), field: field ? field.value : null, current: pager?.current ?? null, box: search ? search.value : null,
    asked: window.__asked.slice(), state: view.getAttribute('data-state'), url: location.pathname + location.search};
});
const settled = async (page) => {
  await page.waitForFunction(() => {
    const view = document.getElementById('a');
    return !view || (view.getAttribute('data-state') === 'populated' && view.getAttribute('data-sf-awaiting') === null);
  }, null, {timeout: 20000});
  await page.waitForTimeout(900);
};
const press = async (page, locator, phone) => {
  // A node a lit host draws again keeps failing Playwright's stability wait:
  // brought into view by the page, then pressed where it stands.
  const handle = await locator.elementHandle({timeout: 5000});
  // Centred: a row brought to the top edge stands under the sticky list and
  // table heads, and the press lands on them.
  // At once: the core scrolls the page smoothly, and a box read on the way is
  // not where the node stands when the press comes. After the pager was pressed
  // the page came up to the first row under a press meant for its title: it must have
  // landed on the sticky head («Название» sorted, no record opened; 1
  // of 84 cases, 2026-12-23).
  await handle.evaluate((node) => node.scrollIntoView({block: 'center', behavior: 'instant'}));
  const box = await handle.boundingBox();
  if (!box) throw new Error('nothing to press');
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
};
// The same press on the last drawn match of a selector, found by the page:
// the filter tag and its menu are drawn again while they open, and a
// Playwright locator waiting for them to be stable timed out there.
// `text`: the words of the node itself, else of the row (div) it stands in.
const pressCss = async (page, css, phone, text = null) => {
  const handle = await page.evaluateHandle(([selector, words]) => {
    const said = (node) => node.textContent.replace(/\s+/gu, ' ').trim();
    const own = (node) => said(node) === words || node.closest('sf-button')?.getAttribute('text') === words;
    const all = [...document.querySelectorAll(selector)].filter((node) => node.getClientRects().length
      && (!words || own(node) || (!said(node) && node.closest('div.content-main-between') && said(node.closest('div.content-main-between')) === words)));
    return all.at(-1) ?? null;
  }, [css, text]);
  const node = handle.asElement();
  if (!node) throw new Error(`nothing to press: ${css} ${text ?? ''}`);
  await node.evaluate((one) => one.scrollIntoView({block: 'nearest', behavior: 'instant'}));
  const box = await node.boundingBox();
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
};
// A press the page did not take yet (the machine under load, the list still
// starting) is pressed again, at most three times, real presses each time:
// the probe asks what Back keeps, not how soon the first press lands.
const nextPage = async (page, phone) => {
  const from = (await look(page))?.page ?? 1;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await press(page, page.locator('#a sf-pagination[slot="pagination"] :is(button[aria-label*="Следующ"], [data-action="next"] button, button[data-page="next"])').filter({visible: true}).first(), phone);
    await settled(page);
    if (((await look(page))?.page ?? 1) !== from) return;
  }
};
const openRecord = async (page, phone) => {
  const row = page.locator('#a sf-view-table :is(tbody tr, li)[data-row-id]').filter({visible: true}).first();
  const link = row.locator('.sf-table-title-link').filter({visible: true}).first();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await press(page, (await link.count()) ? link : row, phone);
    try {
      await page.waitForURL(/record_id=/u, {timeout: attempt < 2 ? 4000 : 10000});
      break;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
  await page.waitForTimeout(600);
};
const search = async (page, text, phone) => {
  const box = page.locator('#a :is(input[type="search"], sf-input-search input, input[role="searchbox"])').filter({visible: true}).first();
  await press(page, box, phone);
  await page.keyboard.type(text, {delay: 30});
  await page.waitForTimeout(900);
  await settled(page);
};
const back = async (page) => {
  await page.goBack();
  await settled(page);
};

const run = async (name, width, theme, body) => {
  for (let load = 1; load <= LOADS; load += 1) {
    const phone = width < 768;
    const entry = {name, width, theme, load, steps: {}};
    const want = (cond, text) => { if (!cond) failures.push({name, width, theme, load, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    const html = PAGE(theme);
    await context.route('http://probe.test/**', (route) => {
      const url = new URL(route.request().url());
      const path = decodeURIComponent(url.pathname);
      if (path === '/' || path === '/other') return route.fulfill({status: 200, headers: {'cache-control': 'no-store'}, contentType: 'text/html; charset=utf-8', body: html(url)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    // The pair's own sf-tabs (in the table's filter window) still says its
    // dated alias sf-tab-change is past its date on every tab change: SIMAI
    // Framework's, not this set's (ui-1528362d8563); kept apart, not hidden.
    page.on('console', (message) => {
      if (!['error', 'warning'].includes(message.type())) return;
      const text = message.text().slice(0, 200);
      if (/sf-tabs: event sf-tab-change was due to leave/u.test(text)) entry.framework = [...(entry.framework ?? []), text];
      else errors.push(`${message.type()}: ${text}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    try {
      await body(page, entry, want, phone);
      entry.errors = errors;
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({name, width, theme, load, said: `probe error at ${entry.at ?? 'start'}: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
};
const page2 = (seen) => seen && seen.page === 2 && seen.first === 'r21' && seen.rows === 20;
const agree = (seen) => seen && String(seen.field ?? seen.current) === String(seen.page) && (seen.first === `r${(seen.page - 1) * 20 + 1}`);

const ONLY = process.env.H1261_ONLY ? process.env.H1261_ONLY.split(',') : null;
const LOOKS = process.env.H1261_LOOKS === 'quick' ? [['light', 1440]] : process.env.H1261_LOOKS === 'phone' ? [['light', 390]] : [['light', 1440], ['dark', 1440], ['light', 390], ['dark', 390]];
const HEAD = process.env.H1261_HEAD === 'list' ? 'head=list&' : '';
try {
  for (const [theme, width] of LOOKS) {
    const want = (name) => !ONLY || ONLY.includes(name);
    if (want('a')) await run('a', width, theme, async (page, entry, want, phone) => {
      await page.goto(`http://probe.test/?${HEAD}`);
      await settled(page);
      await nextPage(page, phone);
      const before = entry.steps.page2 = await look(page);
      want(page2(before), `page 2 by the arrow: ${JSON.stringify(before)}`);
      await openRecord(page, phone);
      await back(page);
      const seen = entry.steps.back = await look(page);
      want(page2(seen), `Back from a record: page 2 again: page ${seen?.page}, first ${seen?.first}`);
      want(agree(seen), `Back from a record: the page field and the rows agree: field ${seen?.field}, page ${seen?.page}, first ${seen?.first}`);
      await page.reload();
      await settled(page);
      const reload = entry.steps.reload = await look(page);
      want(page2(reload) && agree(reload), `a reload of the entry keeps page 2: page ${reload?.page}, field ${reload?.field}, first ${reload?.first}`);
    });
    if (want('b')) await run('b', width, theme, async (page, entry, want, phone) => {
      await page.goto(`http://probe.test/?${HEAD}`);
      await settled(page);
      await search(page, 'Биллинг', phone);
      const found = entry.steps.found = await look(page);
      want(found.search === 'Биллинг' && found.first === 'r5', `the search found «Биллинг»: ${found.search}, first ${found.first}`);
      await openRecord(page, phone);
      await back(page);
      const seen = entry.steps.back = await look(page);
      want(seen?.search === 'Биллинг' && seen.first === 'r5' && seen.rows === 20, `Back from a record: the search and its rows: «${seen?.search}», first ${seen?.first}, ${seen?.rows} rows`);
      want(seen?.box === 'Биллинг', `Back from a record: the search box says «Биллинг»: «${seen?.box}»`);
    });
    if (want('c')) await run('c', width, theme, async (page, entry, want, phone) => {
      await page.goto(`http://probe.test/?${HEAD}`);
      await settled(page);
      await nextPage(page, phone);
      await page.goto('http://probe.test/other');
      await page.waitForSelector('#other');
      await back(page);
      const seen = entry.steps.back = await look(page);
      want(page2(seen), `Back from another address: page 2: page ${seen?.page}, first ${seen?.first}`);
      want(agree(seen), `Back from another address: the page field and the rows agree: field ${seen?.field}, page ${seen?.page}, first ${seen?.first}`);
    });
    if (want('sort')) await run('sort', width, theme, async (page, entry, want, phone) => {
      if (phone) return;
      await page.goto(`http://probe.test/?${HEAD}`);
      await settled(page);
      await press(page, page.locator('#a sf-view-table thead th').filter({hasText: 'Вид'}).locator('button').filter({visible: true}).first(), phone);
      await settled(page);
      const sorted = entry.steps.sorted = await look(page);
      want(sorted.sort !== '[]', `a column sorted: ${sorted.sort}`);
      await nextPage(page, phone);
      const before = await look(page);
      await openRecord(page, phone);
      await back(page);
      const seen = entry.steps.back = await look(page);
      want(seen?.sort === sorted.sort && seen.page === 2 && seen.first === before.first, `Back from a record: the same order and page: ${seen?.sort} p${seen?.page} ${seen?.first} (was ${before.first})`);
    });
    // The multi-choice filter (data standard probe 2026-12-10): «Модуль» and
    // then «Сервис» ticked in the tag's menu send both, the rows hold both,
    // and Back from a record brings the filter back.
    if (want('filter')) await run('filter', width, theme, async (page, entry, want, phone) => {
      if (HEAD) return;
      await page.goto('http://probe.test/');
      await settled(page);
      entry.at = 'filter button';
      await press(page, page.locator('#a sf-view-table :is(sf-button[text="Фильтр"] button, button[aria-label="Фильтр"])').filter({visible: true}).first(), phone);
      // On a phone it is the bottom sheet, named by its head «Фильтр» (sf-view-table 1.46.14).
      const dialog = page.locator(phone ? '[role=dialog][data-sf-drawer-panel]' : '[role=dialog][aria-label="Настройки фильтра"]').filter({visible: true}).last();
      // This host keeps no saved views: the window is the fields alone, no
      // tabs (sf-view-table 1.45.6, table-filter-save-capability).
      entry.at = 'field box';
      await press(page, dialog.locator('sf-checkbox[label="Вид"] label').first(), phone);
      entry.at = 'apply fields';
      await press(page, dialog.locator('sf-button', {hasText: 'Применить'}).locator('button').first(), phone);
      entry.at = 'tag';
      await pressCss(page, '#a sf-tag[text="Вид"] button.sf-tag-action', phone);
      // On a phone the list's filter is the bottom sheet (sf-view-table 1.46.14).
      const box = phone ? '[data-sf-drawer-panel]' : '.sf-table-context-menu';
      const ticked = [];
      for (const label of ['Модуль', 'Сервис']) {
        entry.at = `tick ${label}`;
        await pressCss(page, `${box} div.content-main-between sf-checkbox input[type=checkbox], ${box} div.content-main-between sf-checkbox label`, phone, label);
        await page.waitForTimeout(350);
        ticked.push(await page.evaluate((from) => [...document.querySelectorAll(`${from} sf-checkbox input[type=checkbox]`)].filter((one) => one.getClientRects().length && one.checked).length, box));
      }
      entry.steps.ticked = ticked;
      want(ticked.join() === '1,2', `both ticks stay drawn in the menu: ${ticked.join()}`);
      entry.at = 'apply values';
      await pressCss(page, `${box} sf-button button`, phone, 'Применить');
      await settled(page);
      const seen = entry.steps.filtered = await look(page);
      const sent = seen.asked.at(-1)?.filters?.kind;
      const values = Array.isArray(sent) ? sent : sent?.values ?? [];
      want([...values].sort().join() === 'module,service', `the query sends both values: ${JSON.stringify(sent)}`);
      want(seen.kinds.join() === 'Модуль,Сервис', `the rows hold both kinds: ${seen.kinds.join()}`);
      await openRecord(page, phone);
      await back(page);
      const after = entry.steps.back = await look(page);
      want(after.filters === seen.filters && after.kinds.join() === 'Модуль,Сервис', `Back from a record: the filter and its rows: ${after.filters}, ${after.kinds.join()}`);
    });
    if (want('spa')) await run('spa', width, theme, async (page, entry, want, phone) => {
      await page.goto(`http://probe.test/?${HEAD}mode=spa`);
      await settled(page);
      await nextPage(page, phone);
      await openRecord(page, phone);
      await page.goBack();
      await page.waitForTimeout(300);
      await settled(page);
      const seen = entry.steps.back = await look(page);
      want(page2(seen) && agree(seen), `an SPA host's Back: page 2: page ${seen?.page}, field ${seen?.field}, first ${seen?.first}`);
    });
    if (want('fresh')) await run('fresh', width, theme, async (page, entry, want, phone) => {
      await page.goto(`http://probe.test/?${HEAD}`);
      await settled(page);
      await nextPage(page, phone);
      await page.goto('http://probe.test/other');
      await page.waitForSelector('#other');
      // A link from another page to the list: a new history entry.
      await page.evaluate((head) => { const link = document.createElement('a'); link.id = 'to-list'; link.href = `/?${head}`; link.textContent = 'Решения'; document.getElementById('screen').append(link); }, HEAD);
      await press(page, page.locator('#to-list'), phone);
      await settled(page);
      const seen = entry.steps.fresh = await look(page);
      want(seen.page === 1 && seen.first === 'r1' && seen.search === '', `a new visit by a link starts on page 1: page ${seen.page}, first ${seen.first}`);
    });
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'view-history-state', result: failures.length ? 'VIEW_HISTORY_STATE_FAIL' : 'VIEW_HISTORY_STATE_OK',
  runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
