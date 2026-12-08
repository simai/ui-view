#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 34 (Larena's list step, 20 admin screens): a page whose name is
// drawn by sf-header-page showed it twice, because the list head
// (head="list") always drew its title row. sf-view 1.48.0 takes the row away
// with the boolean attribute no-heading. The page is the one Larena writes,
// without a shell: sf-header-page with the heading, sf-view with the same
// name. The set is loaded through the SIMAI Framework loader, as a site does.
//
// At 1440, 768 and 390, ltr and rtl, light and dark (three loads at ltr
// light, one elsewhere), two pages each:
// A, written without the attribute, then switched at runtime:
// - as before: the title row is the head's first child, an h2 with the name
//   (the page then holds the name in two headings: the defect);
// - no-heading set: no title row and no heading inside the view, one heading
//   with the name on the page; the head row starts at the head's top (no
//   gap) and the head is shorter by exactly the title row and the head's row
//   gap; every control of the head row is the one it was, where it was; the
//   sticky offset is 0; the view's region keeps its name (aria-label);
// - no-heading removed: the head's own nodes and the title row are byte for
//   byte what they were.
// B, written with the attribute:
// - the first paint holds one head row less than A's, and the head drawn is
//   as tall as A's switched head;
// - real presses: «Фильтр» opens its window, the search asks the host, the
//   list menu opens;
// - no-heading="false" reads as absent.
// The console stays clean.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
// Optional: a folder for two pictures (A and B at 1440, ltr, light).
const shots = process.env.VIEW_NO_HEADING_SHOTS ? resolve(process.env.VIEW_NO_HEADING_SHOTS) : null;
if (shots) mkdirSync(shots, {recursive: true});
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
const NAME = 'Заказы';
const PAGE = (theme, dir, bare) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r34', pluginListVersion: 'r34', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-header-page heading="${NAME}" count="16"></sf-header-page>
<sf-view id="v" aria-label="${NAME}" heading="${NAME}" head="list"${bare ? ' no-heading' : ''} collection="orders" size="1/2" preferences-key="r34-no-heading-${bare ? 'b' : 'a'}">
  <sf-view-table slot="content" aria-label="${NAME}"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}}];
  var COLS=[{key:'title',label:'Заказ',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'client',label:'Клиент'},{key:'amount',label:'Сумма'}];
  var ROWS=[];for(var i=0;i<16;i++)ROWS.push({id:'h'+i,revision:'1',actions:['view'],title:'Заказ №'+(3001+i),status:ST[i%3].value,client:['ООО «Ромашка»','ИП Сидоров','АО «Вектор»'][i%3],amount:(1000+i*70)+' ₽'});
  var VIEWS=[{key:'all',label:'Все заказы',level:'system',revision:'1',query:{filters:{}}},{key:'paid',label:'Оплаченные',level:'system',revision:'1',query:{filters:{}}}];
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  window.asked=[];
  var port={version:'1.15.0',capabilities:['row-actions','saved-views','personal-column-settings','create-record'],
    describe:function(){return {fields:FIELDS,layouts:['table','cards'],permissions:{record_fields:true,export:true}}},
    raise:function(intent,p){p=p||{};
      if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||8,page=+qy.page||1;window.asked.push(qy.search||'');
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS.slice((page-1)*per,page*per),total:ROWS.length,saved_views:VIEWS,
          echo:{filters_chosen:qy.filters_chosen||['status'],filters:qy.filters||{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:qy.view||{id:'all',type:'table'}}}})}
      if(intent==='view.open')return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}});
      return Promise.resolve({answer:'applied'})}};
  // The host answers when the probe says so: the first paint is read first.
  window.go=function(){return customElements.whenDefined('sf-view').then(function(){table.setFilterFields&&table.setFilterFields(FIELDS);view.setHostPort(port)})};
})();
</script></body></html>`;

const failures = [];
const results = [];
const browser = await chromium.launch();

const snap = (page) => page.evaluate((name) => {
  const view = document.getElementById('v');
  const head = view.querySelector(':scope > .sf-view-head');
  const row = head?.querySelector(':scope > .sf-view-head-row');
  if (!head || !row) return null;
  const shown = (node) => node.getClientRects().length > 0 && node.getBoundingClientRect().width > 0;
  // Every heading of the page, through the shadow roots.
  const headings = [];
  const walk = (root) => {
    for (const node of root.querySelectorAll('*')) {
      if (/^H[1-6]$/u.test(node.tagName) || node.getAttribute('role') === 'heading') headings.push(node);
      if (node.shadowRoot) walk(node.shadowRoot);
    }
  };
  walk(document);
  const box = head.getBoundingClientRect();
  const title = head.querySelector(':scope > .sf-view-head-title');
  const rtl = getComputedStyle(head).direction === 'rtl';
  const controls = [...row.querySelectorAll('button, input')].filter(shown).map((node) => {
    const rect = node.getBoundingClientRect();
    const host = node.closest('[class*="sf-view-head-"]');
    return {part: [...(host?.classList ?? [])].filter((one) => one.startsWith('sf-view-head-')).join('.'), tag: node.tagName,
      start: Math.round((rtl ? box.right - rect.right : rect.left - box.left) * 10) / 10, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10};
  });
  const layout = view.shadowRoot.querySelector('[part="layout"]');
  return {
    phone: head.hasAttribute('data-phone'),
    titleRows: view.querySelectorAll('.sf-view-head-title').length,
    titleFirst: head.firstElementChild === title,
    titleText: title?.querySelector('h2')?.textContent ?? null,
    titleHeight: title ? title.getBoundingClientRect().height : 0,
    headingsInView: headings.filter((node) => view.contains(node) && node.closest('.sf-view-head')).length,
    named: headings.filter((node) => shown(node) && node.textContent.trim() === name).length,
    hiddenNamed: headings.filter((node) => !shown(node) && node.textContent.trim() === name).length,
    rowTop: Math.round((row.getBoundingClientRect().top - box.top) * 10) / 10,
    headHeight: Math.round(box.height * 10) / 10,
    gap: parseFloat(getComputedStyle(head).rowGap) || 0,
    controls,
    label: layout.getAttribute('aria-label'),
    offset: layout.style.getPropertyValue('--sf-view--head-offset'),
    // The head's own markup: its child nodes in order (the white space
    // between them too) and the title row whole. Not innerHTML: the controls
    // below keep settling (an icon's face arriving writes on its element).
    shape: JSON.stringify([...head.childNodes].map((node) => (node.nodeType === 1
      ? [node.tagName, node.className, node.getAttributeNames().filter((one) => one.startsWith('data-') && !one.startsWith('data-sf-')).sort().join(' ')]
      : [node.nodeType, node.nodeValue]))),
    title: title?.outerHTML ?? null,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
}, NAME);
// Two frames and the head's resize observer.
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 150)))));
const skeletonRows = (page) => page.evaluate(() => {
  const node = document.querySelector('#v .sf-view-head-skeleton');
  return node ? node.children.length : null;
});
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Two loads of a page: the same parts in the same order and height, each
// within a pixel or two of where it stood (a word's width differs by a
// fraction between loads; on one page the comparison is exact).
const alike = (a, b) => a.length === b.length && a.every((one, index) => one.part === b[index].part && one.tag === b[index].tag
  && one.height === b[index].height && Math.abs(one.start - b[index].start) <= 2 && Math.abs(one.width - b[index].width) <= 2);

try {
  for (const width of [1440, 768, 390]) for (const dir of ['ltr', 'rtl']) for (const theme of ['light', 'dark']) {
    const loads = dir === 'ltr' && theme === 'light' ? 3 : 1;
    for (let load = 1; load <= loads; load += 1) {
      const label = {width, dir, theme, load};
      const context = await browser.newContext({viewport: {width, height: 900}, colorScheme: theme});
      const errors = [];
      const open = async (bare) => {
        const page = await context.newPage();
        await page.route('http://probe.test/**', (route) => {
          const path = decodeURIComponent(new URL(route.request().url()).pathname);
          if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, bare)});
          const target = file(path);
          if (!target) return route.fulfill({status: 404, body: ''});
          const type = TYPES[extname(target)] ?? 'application/octet-stream';
          return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
        });
        page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(`error: ${message.text()}`); });
        page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
        await page.goto('http://probe.test/');
        await page.waitForSelector('#v .sf-view-head-skeleton', {state: 'attached', timeout: 30000}).catch(() => errors.push('no first paint of the head'));
        const held = await skeletonRows(page);
        await page.evaluate(() => window.go());
        await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id], #v sf-view-table [data-record-id]').length > 0
          && document.querySelector('#v .sf-view-head-more button')?.getClientRects().length
          && document.querySelector('sf-header-page h1, sf-header-page h2')?.getClientRects().length, null, {timeout: 30000}).catch(() => errors.push('the list, its head and the page head did not come'));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        await settle(page);
        return {page, held};
      };

      // A: written without the attribute, switched at runtime both ways.
      const a = await open(false);
      const before = await snap(a.page);
      if (shots && width === 1440 && dir === 'ltr' && theme === 'light' && load === 1) await a.page.screenshot({path: join(shots, 'a-without-attribute-1440.png'), clip: {x: 0, y: 0, width: 1440, height: 320}});
      await a.page.evaluate(() => document.getElementById('v').setAttribute('no-heading', ''));
      await settle(a.page);
      const on = await snap(a.page);
      await a.page.evaluate(() => document.getElementById('v').removeAttribute('no-heading'));
      await settle(a.page);
      const off = await snap(a.page);
      if (!before || !on || !off) { failures.push({...label, got: 'no list head'}); await context.close(); continue; }
      if (before.titleRows !== 1 || !before.titleFirst || before.titleText !== NAME || before.named !== 2) {
        failures.push({...label, page: 'A', got: 'the default head is not the title row first, with the name', titleRows: before.titleRows, titleFirst: before.titleFirst, titleText: before.titleText, named: before.named});
      }
      if (on.titleRows !== 0 || on.headingsInView !== 0 || on.named !== 1 || on.hiddenNamed !== 0) {
        failures.push({...label, page: 'A', got: 'no-heading left a title row or a heading', titleRows: on.titleRows, headingsInView: on.headingsInView, named: on.named, hiddenNamed: on.hiddenNamed});
      }
      if (on.rowTop !== 0) failures.push({...label, page: 'A', got: 'a gap above the head row', rowTop: on.rowTop});
      const cut = Math.round((before.headHeight - on.headHeight) * 10) / 10;
      const row = Math.round((before.titleHeight + before.gap) * 10) / 10;
      if (cut !== row) failures.push({...label, page: 'A', got: 'the head is not shorter by the title row and one row gap', cut, row});
      if (!same(before.controls, on.controls)) failures.push({...label, page: 'A', got: 'the head row changed', before: before.controls, on: on.controls});
      if (on.label !== NAME) failures.push({...label, page: 'A', got: 'the region lost its name', label: on.label});
      if (on.offset !== '0px') failures.push({...label, page: 'A', got: 'the sticky offset still counts a title row', offset: on.offset});
      if (off.shape !== before.shape || off.title !== before.title) failures.push({...label, page: 'A', got: 'the head is not what it was after the attribute went', titleRows: off.titleRows, title: off.title});
      if (off.headHeight !== before.headHeight || !same(off.controls, before.controls)) failures.push({...label, page: 'A', got: 'the head is laid out differently after the attribute went', before: before.headHeight, off: off.headHeight});
      if (before.sideways || on.sideways) failures.push({...label, page: 'A', got: 'the page scrolls sideways'});

      // B: written with the attribute.
      const b = await open(true);
      const bare = await snap(b.page);
      if (shots && width === 1440 && dir === 'ltr' && theme === 'light' && load === 1) await b.page.screenshot({path: join(shots, 'b-no-heading-1440.png'), clip: {x: 0, y: 0, width: 1440, height: 320}});
      if (!bare) { failures.push({...label, page: 'B', got: 'no list head'}); await context.close(); continue; }
      if (a.held === null || b.held !== a.held - 1) failures.push({...label, page: 'B', got: 'the first paint does not hold one head row less', a: a.held, b: b.held});
      if (bare.titleRows !== 0 || bare.headingsInView !== 0 || bare.named !== 1 || bare.hiddenNamed !== 0 || bare.rowTop !== 0) {
        failures.push({...label, page: 'B', got: 'a title row, a heading or a gap', titleRows: bare.titleRows, headingsInView: bare.headingsInView, named: bare.named, hiddenNamed: bare.hiddenNamed, rowTop: bare.rowTop});
      }
      if (bare.headHeight !== on.headHeight || !alike(bare.controls, on.controls)) failures.push({...label, page: 'B', got: 'not the head A has when switched', bare: bare.headHeight, on: on.headHeight, controls: bare.controls, switched: on.controls});
      if (bare.label !== NAME || bare.offset !== '0px') failures.push({...label, page: 'B', got: 'the name or the sticky offset', name: bare.label, offset: bare.offset});
      // Real presses on the parts of the head.
      const filter = b.page.locator(bare.phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first();
      await filter.click().catch(() => errors.push('no «Фильтр» to press'));
      await b.page.waitForTimeout(500);
      const filterOpen = await b.page.evaluate(() => [...document.querySelectorAll('[data-body]')].some((body) => body.children.length > 0 && body.getClientRects().length > 0));
      if (!filterOpen) failures.push({...label, page: 'B', got: '«Фильтр» opened nothing'});
      await b.page.keyboard.press('Escape');
      await b.page.waitForTimeout(400);
      const search = b.page.locator('#v .sf-view-head-search input').first();
      await search.click().catch(() => errors.push('no search to press'));
      await b.page.keyboard.type('ромашка');
      await b.page.waitForFunction(() => window.asked.includes('ромашка'), null, {timeout: 8000}).catch(() => failures.push({...label, page: 'B', got: 'the search did not ask the host'}));
      await b.page.locator('#v .sf-view-head-more button').first().click().catch(() => errors.push('no list menu to press'));
      await b.page.waitForTimeout(500);
      const menuOpen = await b.page.evaluate(() => {
        const walk = (root) => [...root.querySelectorAll('*')].some((node) => (node.getAttribute('role') === 'menu' && node.getClientRects().length > 0) || (node.shadowRoot && walk(node.shadowRoot)));
        return walk(document);
      });
      if (!menuOpen) failures.push({...label, page: 'B', got: 'the list menu did not open'});
      await b.page.keyboard.press('Escape');
      // "false" reads as absent.
      await b.page.evaluate(() => document.getElementById('v').setAttribute('no-heading', 'false'));
      await settle(b.page);
      const said = await snap(b.page);
      if (said?.titleRows !== 1 || !said.titleFirst || said.titleText !== NAME) failures.push({...label, page: 'B', got: 'no-heading="false" did not bring the title row back', titleRows: said?.titleRows, titleText: said?.titleText});

      if (errors.length) failures.push({...label, errors});
      if (load === 1) results.push({...label, phone: before.phone, named: [before.named, on.named, bare.named], head: [before.headHeight, on.headHeight, bare.headHeight],
        titleRow: before.titleHeight, gap: before.gap, rowTop: [before.rowTop, on.rowTop, bare.rowTop], firstPaintRows: [a.held, b.held], controls: on.controls.length});
      await context.close();
    }
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_NO_HEADING_OK');
