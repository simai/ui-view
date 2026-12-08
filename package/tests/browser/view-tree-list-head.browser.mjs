#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 35 (Larena's list step): a tree (capabilities tree and
// tree-move, port 1.8.0) together with the list head (head="list") and
// no-heading. By reading the code nothing in the head touches the tree; no
// test held the two together. The page is the one Larena writes:
// sf-header-page above sf-view head="list" no-heading, the host answering
// in levels. Real presses and keys, at 1440, 768 and 390, ltr and rtl, light
// and dark (three loads at ltr light, one elsewhere), the console clean.
//
// - the roots come as a tree: level 1, the nodes with children closed; the
//   table is a treegrid (the compact list a list); the head is the list
//   head without its title row; the page row is hidden;
// - a press on a node's arrow asks the host once (tree.expand) and nests
//   its children one level deeper, indented from the start edge; a second
//   level nests deeper still;
// - a press closes a branch; opening it again asks nothing and brings back
//   what was open inside it;
// - by keyboard: the arrow towards the end opens the row in focus, the
//   arrow towards the start closes it (mirrored right to left);
// - move: the row menu's «Переместить» asks the host for the places
//   (node.targets), the window lists them, the choice goes as node.move
//   {id, parent, index}; the list is read again, the open branches stay
//   open and the node stands under its new parent; the top level is drawn
//   among the places, chosen by default, and a node can be moved to it
//   (it was the value "", which sf-input-choice does not draw: fixed in
//   this round);
// - «Добавить вложенную» of a row asks view.create_record with the parent;
// - the head keeps working over the tree: the search asks the host, the
//   head's «Создать» asks view.create_record with no parent;
// - nothing scrolls sideways.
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
const ONLY = process.env.VIEW_PROBE_ONLY || '';
const PAGE = (theme, dir, key) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r35', pluginListVersion: 'r35', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-header-page heading="Разделы"></sf-header-page>
<sf-view id="v" aria-label="Разделы" head="list" no-heading collection="sections" size="1/2" preferences-key="r35-tree-${key}">
  <sf-view-table slot="content" aria-label="Разделы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Раздел',role:'title'},{key:'code',label:'Код'}];
  var N={site:{title:'Сайт',parent:null},blog:{title:'Блог',parent:null},about:{title:'О компании',parent:null},
    catalog:{title:'Каталог',parent:'site'},contacts:{title:'Контакты',parent:'site'},shoes:{title:'Обувь',parent:'catalog'},bags:{title:'Сумки',parent:'catalog'},
    post1:{title:'Запись 1',parent:'blog'},post2:{title:'Запись 2',parent:'blog'}};
  function kids(parent){return Object.keys(N).filter(function(id){return N[id].parent===parent}).map(function(id){
    return {id:id,revision:'1',actions:['view','move','create'],title:N[id].title,code:id,parent:N[id].parent,has_children:Object.keys(N).some(function(k){return N[k].parent===id})}})}
  var view=document.getElementById('v');
  window.asked=[];
  var port={version:'1.15.0',capabilities:['row-actions','tree','tree-move','create-record','personal-column-settings'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};
      window.asked.push({intent:intent,id:p.id===undefined?null:p.id,parent:p.parent===undefined?'(none)':p.parent,index:p.index===undefined?'(none)':p.index,
        item:p.item===undefined?'(none)':p.item,search:p.query?p.query.search||'':null});
      if(intent==='query.change'){var qy=p.query||{};
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:kids(null),total:kids(null).length,tree:{mode:'tree',has_next:false},
          echo:{filters_chosen:[],filters:{},search:qy.search||'',sort:[],page:1,per_page:20,view:{id:'all',type:'table'}}}})}
      if(intent==='tree.expand')return Promise.resolve({answer:'applied',data:{records:kids(p.id),tree:{mode:'tree',parent:p.id,has_next:false}}});
      if(intent==='node.targets')return Promise.resolve({answer:'applied',data:{move_targets:{root:true,reorder:true,parents:[{id:'blog',label:'Блог',path:[]},{id:'catalog',label:'Каталог',path:['Сайт']}]}}});
      if(intent==='node.move'){N[p.id].parent=p.parent;return Promise.resolve({answer:'applied'})}
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){view.setHostPort(port)});
})();
</script></body></html>`;

const failures = [];
const results = [];
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const ROW = (id) => `#v sf-view-table [data-row-id="${id}"]`;
// The rows drawn, in order: id, level, open or not, and how far the tree
// cell's arrow stands from the row's start edge.
const rows = (page) => page.evaluate(() => {
  const table = document.querySelector('#v sf-view-table');
  const rtl = getComputedStyle(table).direction === 'rtl';
  return [...table.querySelectorAll('[data-row-id]')].filter((row) => row.getClientRects().length).map((row) => {
    const box = row.getBoundingClientRect();
    const toggle = row.querySelector('.sf-table-tree-toggle')?.getBoundingClientRect();
    return {id: row.getAttribute('data-row-id'), level: Number(row.getAttribute('aria-level')), open: row.getAttribute('aria-expanded'),
      inset: toggle ? Math.round((rtl ? box.right - toggle.right : toggle.left - box.left) * 10) / 10 : null};
  });
});
const shape = (list) => list.map((row) => `${row.id}:${row.level}`).join(' ');
const asked = (page, intent) => page.evaluate((name) => window.asked.filter((one) => one.intent === name), intent);
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 250)))));
const until = (page, wanted, timeout = 10000) => page.waitForFunction((text) => [...document.querySelectorAll('#v sf-view-table [data-row-id]')]
  .filter((row) => row.getClientRects().length).map((row) => `${row.getAttribute('data-row-id')}:${row.getAttribute('aria-level')}`).join(' ') === text, wanted, {timeout}).then(() => true, () => false);
const ROOTS = 'site:1 blog:1 about:1';
const MOVE = 'Переместить…';
const CHILD = 'Добавить вложенную';
const TOP = 'На верхний уровень';
const DIALOG = '.sf-modal[role="dialog"]';
// The places the move window draws, and the one marked.
const drawnPlaces = (page) => page.evaluate((selector) => {
  const group = document.querySelector(`${selector} sf-input-choice`);
  const options = [...(group?.querySelectorAll('.sf-radio-button') ?? [])].filter((node) => node.getClientRects().length);
  return {drawn: options.map((node) => node.querySelector('.sf-radio-button-text')?.textContent.trim()),
    checked: options.filter((node) => node.querySelector('input')?.checked).map((node) => node.querySelector('.sf-radio-button-text')?.textContent.trim())};
}, DIALOG);
const SITE = 'site:1 catalog:2 contacts:2 blog:1 about:1';
const DEEP = 'site:1 catalog:2 shoes:3 bags:3 contacts:2 blog:1 about:1';

try {
  for (const width of [1440, 768, 390]) for (const dir of ['ltr', 'rtl']) for (const theme of ['light', 'dark']) {
    if (ONLY && ONLY !== `${width}:${dir}:${theme}`) continue;
    const loads = !ONLY && dir === 'ltr' && theme === 'light' ? 3 : 1;
    for (let load = 1; load <= loads; load += 1) {
      const label = {width, dir, theme, load};
      const fail = (got, more = {}) => failures.push({...label, got, ...more});
      const context = await browser.newContext({viewport: {width, height: 900}, colorScheme: theme});
      const errors = [];
      const page = await context.newPage();
      await page.route('http://probe.test/**', (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, `${width}-${dir}-${theme}-${load}`)});
        const target = file(path);
        if (!target) return route.fulfill({status: 404, body: ''});
        const type = TYPES[extname(target)] ?? 'application/octet-stream';
        return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
      });
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`error: ${message.text()}`); });
      page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
      const press = (locator, what) => locator.click({timeout: 8000}).then(() => true, () => { fail('nothing to press', {what}); return false; });
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0
        && document.querySelector('#v .sf-view-head-search input')?.getClientRects().length, null, {timeout: 45000}).catch(() => errors.push('the tree and its head did not come'));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await settle(page);

      // The roots, under the list head without its title row.
      const first = await rows(page);
      const frame = await page.evaluate(() => {
        const view = document.getElementById('v');
        const table = view.querySelector('sf-view-table');
        const head = view.querySelector(':scope > .sf-view-head');
        const pager = view.querySelector('sf-pagination');
        return {compact: !table.querySelector('table')?.getClientRects().length, role: table.querySelector('table')?.getAttribute('role') ?? table.querySelector('ul')?.getAttribute('role') ?? null,
          phoneHead: head?.hasAttribute('data-phone') === true, titleRows: view.querySelectorAll('.sf-view-head-title').length,
          ownToolbar: Boolean(table.querySelector('.sf-table-toolbar')?.getClientRects().length), pager: Boolean(pager?.getClientRects().length),
          headBottom: head?.getBoundingClientRect().bottom ?? null, tableTop: (table.querySelector('table') ?? table.querySelector('ul') ?? table).getBoundingClientRect().top};
      });
      if (shape(first) !== ROOTS) fail('the roots are not three rows of level 1', {rows: shape(first)});
      if (JSON.stringify(first.map((row) => row.open)) !== JSON.stringify(['false', 'false', null])) fail('the roots do not say which of them has children', {open: first.map((row) => row.open)});
      if (!frame.compact && frame.role !== 'treegrid') fail('the table is not a treegrid', {role: frame.role});
      if (frame.titleRows !== 0) fail('no-heading left a title row over the tree');
      if (frame.ownToolbar) fail('the table draws its own toolbar under the list head');
      if (frame.pager) fail('the page row is drawn under a tree');
      if (frame.headBottom === null || frame.headBottom > frame.tableTop + 0.5) fail('the head overlaps the tree', frame);

      // A press on the arrow: one question, the children one level deeper.
      await press(page.locator(`${ROW('site')} .sf-table-tree-toggle`).first(), 'the arrow of «Сайт»');
      if (!await until(page, SITE)) fail('«Сайт» did not open', {rows: shape(await rows(page))});
      let now = await rows(page);
      if ((await asked(page, 'tree.expand')).length !== 1) fail('opening a node did not ask the host once', {asked: await asked(page, 'tree.expand')});
      if (now[0]?.open !== 'true') fail('the open node does not say it is open', {open: now[0]?.open});
      await press(page.locator(`${ROW('catalog')} .sf-table-tree-toggle`).first(), 'the arrow of «Каталог»');
      if (!await until(page, DEEP)) fail('«Каталог» did not open', {rows: shape(await rows(page))});
      await settle(page);
      now = await rows(page);
      const inset = (id) => now.find((row) => row.id === id)?.inset ?? null;
      const insets = {site: inset('site'), catalog: inset('catalog'), shoes: inset('shoes'), contacts: inset('contacts')};
      if (!(insets.site < insets.catalog && insets.catalog < insets.shoes && insets.contacts === insets.catalog)) fail('the levels are not indented from the start edge', {insets});
      if (insets.catalog - insets.site !== insets.shoes - insets.catalog) fail('the levels are not indented by one step', {insets});
      const sideways = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (await sideways()) fail('the page scrolls sideways with three levels open');

      // Closing, and opening again without the host.
      await press(page.locator(`${ROW('site')} .sf-table-tree-toggle`).first(), 'the arrow of «Сайт», to close');
      if (!await until(page, ROOTS)) fail('«Сайт» did not close', {rows: shape(await rows(page))});
      const before = (await asked(page, 'tree.expand')).length;
      await press(page.locator(`${ROW('site')} .sf-table-tree-toggle`).first(), 'the arrow of «Сайт», to open again');
      if (!await until(page, DEEP)) fail('«Сайт» opened again without what was open inside it', {rows: shape(await rows(page))});
      if ((await asked(page, 'tree.expand')).length !== before) fail('opening a known branch asked the host again', {asked: (await asked(page, 'tree.expand')).length, before});

      // By keyboard: the arrow towards the end opens, towards the start closes.
      const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      await page.locator(ROW('blog')).first().focus();
      await page.keyboard.press(forward);
      const opened = await until(page, 'site:1 catalog:2 shoes:3 bags:3 contacts:2 blog:1 post1:2 post2:2 about:1');
      if (!opened) fail(`${forward} on a row did not open it`, {rows: shape(await rows(page))});
      await page.locator(ROW('blog')).first().focus();
      await page.keyboard.press(back);
      if (!await until(page, DEEP)) fail(`${back} on an open row did not close it`, {rows: shape(await rows(page))});

      // Move «Контакты» under «Блог».
      await press(page.locator(`${ROW('contacts')} [data-sf-row-menu]`).first(), 'the row menu of «Контакты»');
      await page.waitForFunction(() => document.querySelector('.sf-context-menu--open .sf-context-menu-item')?.getClientRects().length, null, {timeout: 8000}).catch(() => fail('the row menu did not open'));
      const actions = await page.evaluate(() => [...document.querySelectorAll('.sf-context-menu--open .sf-context-menu-item-label')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()));
      if (!(actions.includes(MOVE) && actions.includes(CHILD))) fail('the row menu of a tree row lacks move or create', {actions});
      await press(page.locator('.sf-context-menu--open .sf-context-menu-item').filter({hasText: MOVE}).first(), `«${MOVE}»`);
      const dialog = page.locator(DIALOG).first();
      await dialog.waitFor({state: 'visible', timeout: 10000}).catch(() => fail('the move window did not open'));
      await page.waitForTimeout(400);
      const places = await drawnPlaces(page);
      // Every place the host offers is drawn, the top level too, and the first is the one chosen.
      if (JSON.stringify(places.drawn) !== JSON.stringify([TOP, 'Блог', 'Каталог'])) fail('the move window does not draw the host\'s places, the top level first', {places});
      if (JSON.stringify(places.checked) !== JSON.stringify([TOP])) fail('the place chosen by default is not the first one drawn', {places});
      if ((await asked(page, 'node.targets')).length !== 1) fail('the places were not asked from the host once');
      await press(dialog.locator('.sf-radio-button').filter({hasText: 'Блог'}).first(), '«Блог» in the move window');
      await press(dialog.locator('button[data-apply]').first(), 'the move window\'s main button');
      await page.waitForFunction(() => window.asked.some((one) => one.intent === 'node.move'), null, {timeout: 8000}).catch(() => fail('the move was not sent'));
      const moves = await asked(page, 'node.move');
      if (!(moves.length === 1 && moves[0].id === 'contacts' && moves[0].parent === 'blog' && moves[0].index === null)) fail('node.move is not {id: contacts, parent: blog, index: null}', {moves});
      // Read again: the open branches stay open, «Контакты» is gone from «Сайт».
      const AFTER = 'site:1 catalog:2 shoes:3 bags:3 blog:1 about:1';
      if (!await until(page, AFTER, 15000)) fail('after the move the list is not read again with its branches open', {rows: shape(await rows(page))});
      if (await page.locator(DIALOG).count()) fail('the move window stayed open');
      await press(page.locator(`${ROW('blog')} .sf-table-tree-toggle`).first(), 'the arrow of «Блог»');
      const moved = await until(page, 'site:1 catalog:2 shoes:3 bags:3 blog:1 contacts:2 post1:2 post2:2 about:1');
      if (!moved) fail('the moved node is not under its new parent', {rows: shape(await rows(page))});

      // Move «Сумки» to the top level: the place is drawn and can be pressed.
      await press(page.locator(`${ROW('bags')} [data-sf-row-menu]`).first(), 'the row menu of «Сумки»');
      await page.waitForFunction(() => document.querySelector('.sf-context-menu--open .sf-context-menu-item')?.getClientRects().length, null, {timeout: 8000}).catch(() => {});
      await press(page.locator('.sf-context-menu--open .sf-context-menu-item').filter({hasText: MOVE}).first(), `«${MOVE}», second time`);
      await page.locator(DIALOG).first().waitFor({state: 'visible', timeout: 10000}).catch(() => fail('the move window did not open the second time'));
      await page.waitForTimeout(400);
      const top = page.locator(DIALOG).first().locator('.sf-radio-button').filter({hasText: TOP}).first();
      if (await top.count() && await press(top, `«${TOP}» in the move window`)) {
        await press(page.locator(DIALOG).first().locator('button[data-apply]').first(), 'the move window\'s main button, second time');
        await page.waitForFunction(() => window.asked.filter((one) => one.intent === 'node.move').length === 2, null, {timeout: 8000}).catch(() => fail('the move to the top level was not sent'));
        const second = (await asked(page, 'node.move'))[1];
        if (!(second && second.id === 'bags' && second.parent === null)) fail('node.move to the top level is not {id: bags, parent: null}', {second});
        if (!await until(page, 'site:1 catalog:2 shoes:3 blog:1 contacts:2 post1:2 post2:2 about:1 bags:1', 15000)) fail('the node moved to the top level is not a root', {rows: shape(await rows(page))});
      } else {
        fail('the move window does not draw the top level, so it cannot be chosen', {places: await drawnPlaces(page)});
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }

      // «Добавить вложенную» of a row.
      await page.evaluate(() => { window.asked.length = 0; });
      await press(page.locator(`${ROW('about')} [data-sf-row-menu]`).first(), 'the row menu of «О компании»');
      await page.waitForFunction(() => document.querySelector('.sf-context-menu--open .sf-context-menu-item')?.getClientRects().length, null, {timeout: 8000}).catch(() => {});
      await press(page.locator('.sf-context-menu--open .sf-context-menu-item').filter({hasText: CHILD}).first(), `«${CHILD}»`);
      await page.waitForTimeout(300);
      let creates = await asked(page, 'view.create_record');
      if (!(creates.length === 1 && creates[0].parent === 'about' && creates[0].item === null)) fail('the row\'s create did not name its parent', {creates});

      // The head over the tree: «Создать», then the search.
      await page.evaluate(() => { window.asked.length = 0; });
      await press(page.locator('#v .sf-view-head-create button').first(), 'the head\'s «Создать»');
      await page.waitForTimeout(300);
      creates = await asked(page, 'view.create_record');
      if (!(creates.length === 1 && creates[0].parent === '(none)' && creates[0].item === null)) fail('the head\'s «Создать» did not ask view.create_record {item: null}', {creates});
      await press(page.locator('#v .sf-view-head-search input').first(), 'the search');
      await page.keyboard.type('сайт');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.asked.some((one) => one.intent === 'query.change' && one.search === 'сайт'), null, {timeout: 8000}).catch(() => fail('the search did not ask the host'));
      await settle(page);
      const last = await rows(page);
      if (!last.length || last.some((row) => !(row.level >= 1))) fail('after a search the rows are not a tree', {rows: shape(last)});
      if (await sideways()) fail('the page scrolls sideways at the end');

      if (errors.length) failures.push({...label, errors});
      if (load === 1) results.push({...label, compact: frame.compact, role: frame.role, phoneHead: frame.phoneHead, insets, actions, places: places.drawn, expands: before});
      await context.close();
    }
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_TREE_LIST_HEAD_OK');
