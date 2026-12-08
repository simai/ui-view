#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 34 (Larena's list step, 20 admin screens): a page whose name is
// drawn by sf-header-page showed it twice, because the list head
// (head="list") always drew its title row. sf-view 1.49.0 takes the row away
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
// C, the page scrolled (return D1 of the acceptance; owner remark R13,
// register row VL-112): 60 records, a real wheel down and back up, with and
// without the attribute, on the bare page and under a fixed bar of the page
// (--sf-admin-shell-stick, as the Admin set's shell writes it); at 1440 also
// in compact density:
// - stuck, the head row stands one row gap of the head under the line (the
//   bar's bottom, or the window's top), with the attribute as without it;
// - with the attribute that gap is the view's own surface (the strip in the
//   head's cell), not a record showing through, in the head's colour;
// - at rest nothing is added: the head starts at the view's top and is as
//   tall as on page B; on the way the head never jumps (it stands at
//   max(line + gap, its place in the page)); the table's head sticks right
//   under the list head; scrolled back, the head is where it was;
// - a view with heading and no aria-label (the bare page with the
//   attribute) is named by heading: its region and the search field.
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
// o (page C): rows, per, bar (a fixed bar of the page, px), density, unnamed
// (heading without aria-label), key.
const PAGE = (theme, dir, bare, o = {}) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"${o.density ? ` data-sf-density="${o.density}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r34', pluginListVersion: 'r34', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}
#bar{position:fixed;inset-block-start:0;inset-inline:0;z-index:50;background:var(--sf-surface-container)}</style>
</head><body${o.bar ? ` style="--sf-admin-shell-stick:${o.bar}px;padding-block-start:${o.bar + 16}px"` : ''}>${o.bar ? `<div id="bar" style="block-size:${o.bar}px"></div>` : ''}<main id="root">
<sf-header-page heading="${NAME}" count="${o.rows ?? 16}"></sf-header-page>
<sf-view id="v"${o.unnamed ? '' : ` aria-label="${NAME}"`} heading="${NAME}" head="list"${bare ? ' no-heading' : ''} collection="orders" size="1/2" preferences-key="r34-no-heading-${o.key ?? (bare ? 'b' : 'a')}">
  <sf-view-table slot="content" aria-label="${NAME}"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="${o.per ?? 8}" page-sizes="8,16,50"></sf-pagination>
</sf-view>${o.rows ? '<div style="block-size:900px"></div>' : ''}</main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}}];
  var COLS=[{key:'title',label:'Заказ',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'client',label:'Клиент'},{key:'amount',label:'Сумма'}];
  var ROWS=[];for(var i=0;i<${o.rows ?? 16};i++)ROWS.push({id:'h'+i,revision:'1',actions:['view'],title:'Заказ №'+(3001+i),status:ST[i%3].value,client:['ООО «Ромашка»','ИП Сидоров','АО «Вектор»'][i%3],amount:(1000+i*70)+' ₽'});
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
// Page C: where the head stands against the line it sticks at.
const place = (page) => page.evaluate(() => {
  const view = document.getElementById('v');
  const head = view.querySelector(':scope > .sf-view-head');
  const row = head.querySelector(':scope > .sf-view-head-row');
  const part = view.shadowRoot.querySelector('[part="head"]');
  const layout = view.shadowRoot.querySelector('[part="layout"]');
  const bar = document.getElementById('bar');
  const round = (value) => Math.round(value * 10) / 10;
  const line = bar ? bar.getBoundingClientRect().bottom : 0;
  const box = head.getBoundingClientRect();
  const rowBox = row.getBoundingClientRect();
  const gap = parseFloat(getComputedStyle(head).rowGap) || 0;
  // What is painted in the middle of the room above the head row.
  const above = document.elementFromPoint(box.left + box.width / 2, rowBox.top - Math.max(1, (rowBox.top - line) / 2));
  const column = [...view.querySelectorAll('sf-view-table thead th, sf-view-table [role="columnheader"]')].find((node) => node.getClientRects().length > 0);
  const strip = getComputedStyle(layout, '::before');
  return {y: Math.round(window.scrollY), line: round(line), gap, headTop: round(box.top), headBottom: round(box.bottom), headHeight: round(box.height),
    viewTop: round(view.getBoundingClientRect().top), rowTop: round(rowBox.top), inset: round(rowBox.top - line),
    above: !above ? 'nothing' : above === view ? 'view' : above.closest('.sf-view-head') ? 'head' : above.closest('#bar') ? 'bar' : above.closest('#v') ? 'record' : 'page',
    strip: strip.content === 'none' || strip.display === 'none' ? null : {height: round(parseFloat(strip.height) || 0), color: strip.backgroundColor},
    color: getComputedStyle(part).backgroundColor,
    columnTop: column ? round(column.getBoundingClientRect().top) : null,
    label: layout.getAttribute('aria-label'), search: head.querySelector('.sf-view-head-search input')?.getAttribute('aria-label') ?? null};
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
      const open = async (bare, o) => {
        const page = await context.newPage();
        await page.route('http://probe.test/**', (route) => {
          const path = decodeURIComponent(new URL(route.request().url()).pathname);
          if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, bare, o)});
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

      // C: the page scrolled by a real wheel. Every case at ltr light; one
      // (the attribute under the bar) elsewhere.
      const plain = dir === 'ltr' && theme === 'light';
      const cases = plain ? [{bare: true, bar: 36}, {bare: false, bar: 36}, {bare: true, bar: 0, unnamed: true}, {bare: false, bar: 0}] : [{bare: true, bar: 36}];
      if (plain && width === 1440) cases.push({bare: true, bar: 36, density: 'compact'}, {bare: false, bar: 36, density: 'compact'});
      const stuckAt = {};
      for (const one of cases) {
        const at = {...label, page: 'C', attribute: one.bare, bar: one.bar, density: one.density ?? 'default'};
        const c = await open(one.bare, {rows: 60, per: 50, bar: one.bar, density: one.density, unnamed: one.unnamed, key: `c-${one.bare ? 'b' : 'a'}-${one.bar}-${one.density ?? 'd'}`});
        const rest = await place(c.page);
        await c.page.mouse.move(width / 2, 500);
        const trail = [rest];
        for (let step = 0; step < 14; step += 1) { await c.page.mouse.wheel(0, 60); await c.page.waitForTimeout(120); trail.push(await place(c.page)); }
        const stuck = trail.at(-1);
        for (let step = 0; step < 16; step += 1) { await c.page.mouse.wheel(0, -60); await c.page.waitForTimeout(60); }
        await c.page.waitForTimeout(200);
        const back = await place(c.page);
        const gap = rest.gap;
        if (!(gap > 0) || stuck.y < 600) failures.push({...at, got: 'the page did not scroll or the head has no row gap', gap, y: stuck.y});
        if (Math.abs(stuck.inset - gap) > 0.5) failures.push({...at, got: 'stuck, the head row is not one row gap under the line', inset: stuck.inset, gap, line: stuck.line});
        if (stuck.above !== (one.bare ? 'view' : 'head')) failures.push({...at, got: 'the room above the stuck head row is not the head\'s own surface', above: stuck.above});
        if (one.bare) {
          if (!stuck.strip || Math.abs(stuck.strip.height - gap) > 0.5 || stuck.strip.color !== stuck.color) failures.push({...at, got: 'the strip is not one row gap of the head\'s colour', strip: stuck.strip, gap, color: stuck.color});
          if (rest.headTop !== rest.viewTop || rest.rowTop !== rest.headTop) failures.push({...at, got: 'something is added above the head at rest', viewTop: rest.viewTop, headTop: rest.headTop, rowTop: rest.rowTop});
          if (!one.density && rest.headHeight !== bare.headHeight) failures.push({...at, got: 'the head at rest is not as tall as on page B', rest: rest.headHeight, b: bare.headHeight});
        } else if (rest.strip) failures.push({...at, got: 'a strip without the attribute', strip: rest.strip});
        // No jump on the way: the head row stands at its place in the page until the line, then at the line.
        const start = rest.rowTop;
        const jumps = trail.filter((point) => Math.abs(point.rowTop - Math.max(point.line + gap, start - point.y)) > 1).map((point) => ({y: point.y, rowTop: point.rowTop}));
        if (jumps.length) failures.push({...at, got: 'the head row left its line on the way', jumps});
        if (stuck.columnTop !== null && Math.abs(stuck.columnTop - stuck.headBottom) > 1) failures.push({...at, got: 'the table\'s head is not right under the stuck list head', columnTop: stuck.columnTop, headBottom: stuck.headBottom});
        if (back.y !== 0 || back.rowTop !== rest.rowTop || back.headHeight !== rest.headHeight) failures.push({...at, got: 'scrolled back, the head is not where it was', rest: rest.rowTop, back: back.rowTop, y: back.y});
        if (one.unnamed && (rest.label !== NAME || rest.search !== `Поиск: ${NAME}`)) failures.push({...at, got: 'heading without aria-label does not name the list', label: rest.label, search: rest.search});
        stuckAt[`${one.bare ? 'attribute' : 'default'}-${one.bar ? 'bar' : 'bare'}-${one.density ?? 'default'}`] = {gap, rest: Math.round((rest.rowTop - rest.headTop) * 10) / 10, stuck: stuck.inset, restHead: rest.headHeight};
        await c.page.close();
      }
      // With the attribute as without it.
      for (const key of Object.keys(stuckAt).filter((name) => name.startsWith('attribute-'))) {
        const other = stuckAt[key.replace('attribute-', 'default-')];
        if (other && other.stuck !== stuckAt[key].stuck) failures.push({...label, page: 'C', got: 'the stuck inset differs with the attribute', case: key, attribute: stuckAt[key].stuck, default: other.stuck});
      }

      if (errors.length) failures.push({...label, errors});
      if (load === 1) results.push({...label, phone: before.phone, named: [before.named, on.named, bare.named], head: [before.headHeight, on.headHeight, bare.headHeight],
        titleRow: before.titleHeight, gap: before.gap, rowTop: [before.rowTop, on.rowTop, bare.rowTop], firstPaintRows: [a.held, b.held], controls: on.controls.length, scrolled: stuckAt});
      await context.close();
    }
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_NO_HEADING_OK');
