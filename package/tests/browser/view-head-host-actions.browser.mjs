#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 35 (Larena's list step, 20 admin screens moving to
// sf-header-page + sf-view head="list" no-heading). Real presses and keys on
// the page Larena writes, the set loaded through the SIMAI Framework loader,
// at 1440, 768 and 390, ltr and rtl, light and dark (three loads at ltr
// light, one elsewhere), the console clean.
//
// 1. The page's own actions in the list head's «⋯» (sf-view 1.50.0). The
//    host gives them to its table (setToolbarActions); under head="list" the
//    table draws no toolbar, so before this round they were kept and never
//    drawn. Page A (every permission):
//    - without host actions «⋯» holds the list's three, no divider;
//    - given after the first paint, they show at once: the host's first, one
//      divider, then the three; a row with an href is a link;
//    - a press raises sf-view-table-toolbar-action {action, href},
//      cancelable, once, and nothing else;
//    - by keyboard: Enter on «⋯», the arrows to the link row, Enter; the
//      host refuses the event and the page stays;
//    - Ctrl/Cmd + press and the middle button open the link in a new tab,
//      raise nothing, the page stays;
//    - a host action named as one of the list's three is still the host's;
//    - not refused, a plain press on the link row goes to the href, after
//      the event.
//    Page B (no permission): no «⋯»; one host action draws it, with no
//    divider; none takes it away again.
// 2. sf-view-settings-open {id: "record-fields"} is raised always and first,
//    cancelable. Page A (no record card): raised once, cancelable. Page C (a
//    record card beside the list): refused, the card does not open and does
//    not enter its arranging mode; not refused, the event comes before the
//    card opens and the card enters the mode.
// 4. «Создать». The list head creates the first create item and lists the
//    rest (C119, VL-05); on a phone «+» lists them all. Page D, the table's
//    own toolbar (no head), does the same since sf-view-table 1.44.0 (it sent
//    item null and listed them all): none -- null, no arrow; one -- that
//    item, no arrow; two -- the first, the arrow lists the second; the
//    compact list's «+» sends the only item or lists them all.
//    Pages E (an empty list, 0 records, under the list head and on a bare
//    table): the «Создать» of the table's empty state asks for the same: no
//    items -- null; one -- that item; two -- the first (acceptance return R1:
//    it sent item null whatever the host gave). It has no arrow.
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
const ORIGIN = 'http://probe.test';
const HREF = '/removed?from=menu';
const OWN = ['Настройки полей записи', 'Права доступа', 'Экспорт'];
const HOST = [{id: 'import', label: 'Загрузить из файла', icon: 'upload'}, {id: 'removed', label: 'Удалённые', icon: 'delete', href: HREF}, {id: 'export', label: 'Выгрузка хоста'}];
const KINDS = [{id: 'order', name: 'Создать заказ'}, {id: 'section', name: 'Создать раздел'}];
const PAGE = ({theme, dir, perms, card, head, key, rows = 16}) => `<!doctype html>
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
<sf-header-page heading="Заказы" count="16"></sf-header-page>
<sf-view id="v" aria-label="Заказы"${head ? ' head="list" no-heading' : ''} collection="orders" size="1/2"${card ? ' record-card="c"' : ''} preferences-key="r35-host-${key}">
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view>
${card ? '<sf-view-properties id="c" aria-label="Заказ" size="1/2" mode="auto" panel panel-size="2" hidden></sf-view-properties>' : ''}
</main>
<script>
(function(){
  var COLS=[{key:'title',label:'Заказ',role:'title'},{key:'client',label:'Клиент'},{key:'amount',label:'Сумма'}];
  var ROWS=[];for(var i=0;i<${rows};i++)ROWS.push({id:'h'+i,revision:'1',actions:['view'],title:'Заказ №'+(3001+i),client:['ООО «Ромашка»','ИП Сидоров','АО «Вектор»'][i%3],amount:(1000+i*70)+' ₽'});
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table'),card=document.getElementById('c');
  // What the page heard, kept across a navigation; what the host refuses.
  window.heard=JSON.parse(sessionStorage.getItem('heard')||'[]');window.refuse={};window.raised=[];
  ['sf-view-table-toolbar-action','sf-view-settings-open'].forEach(function(name){
    document.addEventListener(name,function(event){
      window.heard.push({name:name,detail:event.detail,cancelable:event.cancelable,onTable:event.target===table,onView:event.target===view,
        cardOpen:card?card.getAttribute('open')==='true':null,configuring:card?card.configuring===true:null});
      sessionStorage.setItem('heard',JSON.stringify(window.heard));
      if(window.refuse[name])event.preventDefault();
    });
  });
  var port={version:'1.15.0',capabilities:['row-actions','saved-views','personal-column-settings','create-record'],
    describe:function(){return {fields:[],layouts:['table'],permissions:${JSON.stringify(perms)}}},
    raise:function(intent,p){p=p||{};
      if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||8,page=+qy.page||1;
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS.slice((page-1)*per,page*per),total:ROWS.length,
          echo:{filters_chosen:[],filters:{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:qy.view||{id:'all',type:'table'}}}})}
      window.raised.push({intent:intent,item:p.item===undefined?'(none)':p.item});
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){view.setHostPort(port)});
  if(card){
    customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.17.0',capabilities:['record-open','view-settings'],
      raise:function(intent,p){var id=(p&&(p.record_id||p.id))||'h0';var r=ROWS.find(function(x){return x.id===id})||ROWS[0];
        return Promise.resolve(intent==='record.load'?{answer:'applied',record:{record_id:r.id,collection:'orders',revision:'1',label:r.title,title:r.title,actions:[],permissions:{},
          sections:[{key:'s',label:'Заказ',groups:[{key:'g',label:'Основное',fields:[{key:'client',label:'Клиент',propertyType:'string',value:r.client},{key:'amount',label:'Сумма',propertyType:'string',value:r.amount}]}]}],
          view:{target:'personal',editable:['personal'],layers:{personal:{revision:'p1',view:{schema_version:1,sections:{},groups:{},fields:{}}}}}}}:{answer:'applied'})}})});
  }
})();
</script></body></html>`;

const ONLY = process.env.VIEW_PROBE_ONLY || '';
const failures = [];
const results = [];
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const MENU = 'sf-menu-context[data-sf-menu-shared]';
const MORE = '#v .sf-view-head-more button';
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 200)))));
// The open menu's rows in order: a row's words, whether it is a link, or a divider.
const menuRows = (page) => page.evaluate((selector) => {
  const panel = document.querySelector(`${selector} .sf-context-menu--open`);
  if (!panel || !panel.getClientRects().length) return null;
  const box = panel.getBoundingClientRect();
  const rows = [...panel.querySelectorAll('.sf-context-menu-content > *')].map((node) => (node.classList.contains('sf-context-menu-item')
    ? {label: node.querySelector('.sf-context-menu-item-label')?.textContent.trim() ?? node.textContent.trim(), tag: node.tagName, href: node.getAttribute('href'),
      icon: node.querySelector('.sf-context-menu-item-icon')?.textContent.trim() ?? null}
    : {divider: true, role: node.getAttribute('role'), tag: node.tagName}));
  return {rows, inside: box.left >= -0.5 && box.right <= document.documentElement.clientWidth + 0.5 && box.top >= -0.5};
}, MENU);
const menuClosed = (page) => page.waitForFunction((selector) => !document.querySelector(`${selector} .sf-context-menu--open`)?.getClientRects().length, MENU, {timeout: 5000}).then(() => true, () => false);
const row = (page, label) => page.locator(`${MENU} .sf-context-menu--open .sf-context-menu-item`).filter({hasText: label}).first();
const labels = (menu) => (menu?.rows ?? []).map((one) => (one.divider ? '—' : one.label));
const heard = (page) => page.evaluate(() => window.heard.map((one) => ({...one})));
const raised = (page) => page.evaluate(() => window.raised.splice(0));
const kindsOpenOn = (page) => page.evaluate(() => [...document.querySelectorAll('sf-menu-context .sf-context-menu--open .sf-context-menu-item-label')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()));
const shown = (page, selector) => page.evaluate((query) => {
  const node = document.querySelector(query);
  return Boolean(node && node.getClientRects().length && node.getBoundingClientRect().width > 0);
}, selector);

try {
  for (const width of [1440, 768, 390]) for (const dir of ['ltr', 'rtl']) for (const theme of ['light', 'dark']) {
    // VIEW_PROBE_ONLY=1440:ltr:light narrows a run to one configuration (one load).
    if (ONLY && ONLY !== `${width}:${dir}:${theme}`) continue;
    const loads = !ONLY && dir === 'ltr' && theme === 'light' ? 3 : 1;
    for (let load = 1; load <= loads; load += 1) {
      const label = {width, dir, theme, load};
      const fail = (page, got, more = {}) => failures.push({...label, page, got, ...more});
      const context = await browser.newContext({viewport: {width, height: 900}, colorScheme: theme});
      const errors = [];
      let current = '';
      const open = async (name, options) => {
        // Routed for the whole context: a tab the browser opens itself is served too.
        current = PAGE({theme, dir, key: `${name}-${width}-${dir}-${theme}-${load}`, ...options});
        const page = await context.newPage();
        await context.unroute(`${ORIGIN}/**`);
        await context.route(`${ORIGIN}/**`, (route) => {
          const url = new URL(route.request().url());
          const path = decodeURIComponent(url.pathname);
          if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: current});
          if (path === '/removed') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Удалённые</title></head><body>Удалённые</body></html>'});
          const target = file(path);
          if (!target) return route.fulfill({status: 404, body: ''});
          const type = TYPES[extname(target)] ?? 'application/octet-stream';
          return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
        });
        page.on('pageerror', (error) => errors.push(`${name} pageerror: ${error.message}`));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(`${name} error: ${message.text()}`); });
        page.on('response', (response) => { if (response.status() >= 400) errors.push(`${name} ${response.status()} ${response.url()}`); });
        await page.goto(`${ORIGIN}/`);
        await page.waitForFunction(([bare, empty]) => (empty ? document.querySelector('#v sf-view-table [class*="sf-placeholder__actions"] button')?.getClientRects().length > 0
          : document.querySelectorAll('#v sf-view-table :is(tr, li)[data-row-id], #v sf-view-table [data-record-id]').length > 0)
          && (bare || document.querySelector('#v .sf-view-head-search input')?.getClientRects().length), [options.head === false, options.rows === 0], {timeout: 45000}).catch(() => errors.push(`${name}: the list did not come`));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        await settle(page);
        return page;
      };
      const openMenu = async (page, name) => {
        await page.locator(MORE).first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
        const came = await page.waitForFunction((selector) => document.querySelector(`${selector} .sf-context-menu--open .sf-context-menu-item`)?.getClientRects().length, MENU, {timeout: 8000}).then(() => true, () => false);
        if (!came) fail(name, '«⋯» opened no menu');
        await page.waitForTimeout(150);
        return came ? menuRows(page) : null;
      };
      // A press on a row of the open menu: bounded, so a row that is not there is a finding.
      const choose = (page, text, how = {}) => row(page, text).click({timeout: 8000, ...how}).then(() => true, () => { fail('menu', 'no row to press', {text}); return false; });
      const summary = {...label};

      // ---------- A: every permission, no record card ----------
      const a = await open('A', {perms: {record_fields: true, rights: true, export: true}, head: true});
      const isPhone = await a.evaluate(() => document.querySelector('#v > .sf-view-head')?.hasAttribute('data-phone') === true);
      summary.phoneHead = isPhone;
      let menu = await openMenu(a, 'A');
      if (JSON.stringify(labels(menu)) !== JSON.stringify(OWN)) fail('A', 'without host actions «⋯» is not the list\'s three', {rows: labels(menu)});
      await a.keyboard.press('Escape');
      await menuClosed(a);
      // Given after the first paint.
      await a.evaluate((items) => document.querySelector('#v sf-view-table').setToolbarActions(items), HOST);
      await settle(a);
      menu = await openMenu(a, 'A');
      const wanted = [...HOST.map((one) => one.label), '—', ...OWN];
      summary.rows = labels(menu);
      if (JSON.stringify(labels(menu)) !== JSON.stringify(wanted)) fail('A', 'host actions are not first, a divider, then the list\'s three', {rows: labels(menu), wanted});
      const link = menu?.rows?.[1];
      if (!(link && link.tag === 'A' && link.href === HREF)) fail('A', 'the row with an href is not a link', {row: link});
      if (menu && menu.rows.filter((one) => !one.divider && one.tag === 'A').length !== 1) fail('A', 'a row without an href is a link', {rows: menu.rows});
      if (menu && !(menu.rows[0].icon === 'upload' && menu.rows[1].icon === 'delete')) fail('A', 'the host icons are not drawn', {icons: menu.rows.map((one) => one.icon)});
      if (menu && !menu.inside) fail('A', 'the menu leaves the window');
      const hasHost = labels(menu).includes(HOST[0].label);
      if (!hasHost) {
        await a.keyboard.press('Escape');
        await menuClosed(a);
      }
      if (hasHost) {
        // A press on a host row.
        await choose(a, HOST[0].label);
        if (!await menuClosed(a)) fail('A', 'the menu stayed open after a choice');
        let said = await heard(a);
        if (!(said.length === 1 && said[0].name === 'sf-view-table-toolbar-action' && said[0].detail?.action === 'import' && said[0].detail?.href === null
          && said[0].cancelable === true && said[0].onTable)) fail('A', 'a host row did not raise sf-view-table-toolbar-action {action: import, href: null} once on the table', {said});
        // By keyboard: Enter on «⋯», the arrows to the link row, Enter; the host refuses.
        await a.evaluate(() => { window.refuse['sf-view-table-toolbar-action'] = true; });
        await a.locator(MORE).first().focus();
        await a.keyboard.press('Enter');
        await a.waitForFunction((selector) => document.querySelector(`${selector} .sf-context-menu--open .sf-context-menu-item`)?.getClientRects().length, MENU, {timeout: 8000}).catch(() => fail('A', 'Enter on «⋯» opened no menu'));
        await a.waitForTimeout(250);
        let on = '';
        for (let step = 0; step < 8; step += 1) {
          on = await a.evaluate(() => document.activeElement?.querySelector?.('.sf-context-menu-item-label')?.textContent.trim() ?? '');
          if (on === HOST[1].label) break;
          await a.keyboard.press('ArrowDown');
          await a.waitForTimeout(80);
        }
        if (on !== HOST[1].label) fail('A', 'the arrows did not reach the link row', {on});
        else {
          await a.keyboard.press('Enter');
          await menuClosed(a);
          await a.waitForTimeout(500);
          said = await heard(a);
          const last = said[said.length - 1];
          if (!(said.length === 2 && last.detail?.action === 'removed' && last.detail?.href === HREF && last.cancelable === true)) fail('A', 'Enter on the link row did not raise the event with its href', {said});
          if (a.url() !== `${ORIGIN}/`) fail('A', 'the host refused the event and the page still left', {url: a.url()});
        }
        await a.evaluate(() => { window.refuse = {}; });
        // Ctrl/Cmd + press, then the middle button: a new tab, nothing raised.
        for (const how of [{modifiers: ['ControlOrMeta']}, {button: 'middle'}]) {
          const before = (await heard(a)).length;
          await openMenu(a, 'A');
          const tab = context.waitForEvent('page', {timeout: 8000}).catch(() => null);
          await choose(a, HOST[1].label, how);
          const other = await tab;
          if (!other) fail('A', 'no new tab', {how});
          else {
            await other.waitForLoadState('domcontentloaded').catch(() => {});
            if (other.url() !== `${ORIGIN}${HREF}`) fail('A', 'the new tab is not the href', {how, url: other.url()});
            await other.close();
          }
          await a.waitForTimeout(300);
          if ((await heard(a)).length !== before) fail('A', 'a press the browser took raised an event', {how, said: await heard(a)});
          if (a.url() !== `${ORIGIN}/`) fail('A', 'the page left on a new-tab press', {how, url: a.url()});
          await a.keyboard.press('Escape');
          await menuClosed(a);
        }
        // A host action named as one of the list's three is the host's.
        let count = (await heard(a)).length;
        await openMenu(a, 'A');
        await choose(a, HOST[2].label);
        await menuClosed(a);
        said = (await heard(a)).slice(count);
        if (!(said.length === 1 && said[0].name === 'sf-view-table-toolbar-action' && said[0].detail?.action === 'export')) fail('A', 'the host\'s own «export» is not the host\'s', {said});
        count += said.length;
        await openMenu(a, 'A');
        await choose(a, OWN[2]);
        await menuClosed(a);
        said = (await heard(a)).slice(count);
        if (!(said.length === 1 && said[0].name === 'sf-view-settings-open' && said[0].detail?.id === 'export' && said[0].onView)) fail('A', 'the list\'s «Экспорт» did not raise settings-open {id: export}', {said});
      }
      // 2, no record card: record-fields raised once, cancelable.
      let count = (await heard(a)).length;
      await openMenu(a, 'A');
      await choose(a, OWN[0]);
      await menuClosed(a);
      await a.waitForTimeout(400);
      let said = (await heard(a)).slice(count);
      summary.recordFieldsNoCard = said.map((one) => ({id: one.detail?.id, cancelable: one.cancelable}));
      if (!(said.length === 1 && said[0].name === 'sf-view-settings-open' && said[0].detail?.id === 'record-fields' && said[0].cancelable === true)) {
        fail('A', 'record-fields without a card: not one cancelable settings-open', {said});
      }
      // 4, the list head's «Создать», items given after the first paint.
      await a.evaluate((items) => document.querySelector('#v sf-view-table').setCreateItems(items), KINDS);
      await settle(a);
      await raised(a);
      if (isPhone) {
        await a.locator('#v .sf-view-head-create button').first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
        await a.waitForFunction((selector) => document.querySelector(`${selector} .sf-context-menu--open .sf-context-menu-item`)?.getClientRects().length, MENU, {timeout: 8000}).catch(() => fail('A', 'the phone «+» opened no menu with two kinds'));
        const kinds = labels(await menuRows(a));
        if (JSON.stringify(kinds) !== JSON.stringify(KINDS.map((one) => one.name))) fail('A', 'the phone «+» does not list every kind', {kinds});
        else {
          await choose(a, KINDS[1].name);
          await menuClosed(a);
          await a.waitForTimeout(200);
          const asked = await raised(a);
          if (!(asked.length === 1 && asked[0].intent === 'view.create_record' && asked[0].item === 'section')) fail('A', 'the phone «+» menu did not ask for the kind', {asked});
        }
      } else {
        // The split button's two parts (its own menu rows are buttons too, not drawn until it opens).
        const buttons = a.locator('#v .sf-view-head-create :is(button.sf-button, button.sf-icon-button)');
        if (await buttons.count() !== 2) fail('A', 'the head\'s «Создать» is not a split button after late create items', {buttons: await buttons.count()});
        else {
          await buttons.first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
          await a.waitForTimeout(200);
          let asked = await raised(a);
          if (!(asked.length === 1 && asked[0].intent === 'view.create_record' && asked[0].item === 'order')) fail('A', 'the head\'s «Создать» did not create the first kind', {asked});
          await buttons.last().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
          await a.waitForTimeout(500);
          const kinds = await a.evaluate(() => [...document.querySelectorAll('sf-menu-context .sf-context-menu--open .sf-context-menu-item-label')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()));
          if (JSON.stringify(kinds) !== JSON.stringify([KINDS[1].name])) fail('A', 'the head\'s arrow does not list the rest alone', {kinds});
          else {
            await a.locator('sf-menu-context .sf-context-menu--open .sf-context-menu-item').filter({hasText: KINDS[1].name}).first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
            await a.waitForTimeout(300);
            asked = await raised(a);
            if (!(asked.length === 1 && asked[0].item === 'section')) fail('A', 'the head\'s arrow did not ask for the kind', {asked});
          }
          await a.keyboard.press('Escape');
        }
      }
      // Last on A: a plain press on the link row, not refused, goes there after the event.
      if (hasHost) {
        count = (await heard(a)).length;
        await openMenu(a, 'A');
        await Promise.all([a.waitForURL(`${ORIGIN}${HREF}`, {timeout: 10000}).catch(() => fail('A', 'a plain press on the link row did not go to its href', {url: a.url()})), choose(a, HOST[1].label)]);
        const kept = await a.evaluate(() => JSON.parse(sessionStorage.getItem('heard') || '[]'));
        const last = kept[kept.length - 1];
        if (!(kept.length === count + 1 && last?.detail?.action === 'removed' && last.detail.href === HREF)) fail('A', 'the event did not come before the page left', {kept: kept.slice(count)});
      }
      await a.close();

      // ---------- B: no permission ----------
      const b = await open('B', {perms: {}, head: true});
      if (await shown(b, MORE)) fail('B', '«⋯» is drawn with nothing to show');
      await b.evaluate((items) => document.querySelector('#v sf-view-table').setToolbarActions(items), HOST.slice(0, 1));
      await settle(b);
      if (!await shown(b, MORE)) fail('B', 'one host action did not draw «⋯»');
      else {
        const only = await openMenu(b, 'B');
        summary.hostOnly = labels(only);
        if (JSON.stringify(labels(only)) !== JSON.stringify([HOST[0].label])) fail('B', 'host actions alone: not the one row without a divider', {rows: labels(only)});
        await choose(b, HOST[0].label);
        await menuClosed(b);
        const one = await heard(b);
        if (!(one.length === 1 && one[0].detail?.action === 'import')) fail('B', 'the only host row raised nothing', {one});
      }
      await b.evaluate(() => document.querySelector('#v sf-view-table').setToolbarActions([]));
      await settle(b);
      if (await shown(b, MORE)) fail('B', '«⋯» stayed after the host took its actions away');
      if (await b.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) fail('B', 'the page scrolls sideways');
      await b.close();

      // ---------- C: a record card beside the list ----------
      const c = await open('C', {perms: {record_fields: true}, head: true, card: true});
      await c.evaluate(() => { window.refuse['sf-view-settings-open'] = true; });
      await openMenu(c, 'C');
      await choose(c, OWN[0]);
      await menuClosed(c);
      await c.waitForTimeout(1500);
      said = await heard(c);
      const state = await c.evaluate(() => { const card = document.getElementById('c'); return {open: card.getAttribute('open') === 'true', configuring: card.configuring === true}; });
      summary.refused = {events: said.length, ...state};
      if (!(said.length === 1 && said[0].detail?.id === 'record-fields' && said[0].cancelable === true)) fail('C', 'record-fields with a card: no cancelable settings-open', {said});
      if (state.open || state.configuring) fail('C', 'the host refused and the card still opened', state);
      // Not refused (on a page of its own when the refusal above was not heard).
      if (!state.open) {
        await c.evaluate(() => { window.refuse = {}; });
        await openMenu(c, 'C');
        await choose(c, OWN[0]);
        const entered = await c.waitForFunction(() => document.getElementById('c').configuring === true, null, {timeout: 20000}).then(() => true, () => false);
        said = await heard(c);
        summary.notRefused = {events: said.length, entered, first: said[1] ? {cardOpen: said[1].cardOpen, configuring: said[1].configuring} : null};
        if (!entered) fail('C', 'not refused, the card did not enter its arranging mode');
        if (!(said.length === 2 && said[1].detail?.id === 'record-fields' && said[1].cardOpen === false && said[1].configuring === false)) fail('C', 'the event is not raised first, once', {said});
      }
      await c.close();

      // ---------- D: the table's own toolbar (no list head) ----------
      const d = await open('D', {perms: {}, head: false});
      const compact = await d.evaluate(() => !document.querySelector('#v sf-view-table table')?.getClientRects().length);
      summary.bareCompact = compact;
      const main = compact ? d.locator('#v sf-view-table sf-button-icon[icon="add"] button').first() : d.locator('#v sf-view-table .sf-table-toolbar-end sf-button').filter({hasText: 'Создать'}).locator('button').first();
      const arrow = d.locator('#v sf-view-table [aria-label="Дополнительные действия создания"] button, #v sf-view-table button[aria-label="Дополнительные действия создания"]');
      const kindsOpen = () => d.evaluate(() => [...document.querySelectorAll('sf-menu-context .sf-context-menu--open .sf-context-menu-item-label')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()));
      const bare = {};
      await raised(d);
      // No kinds: null, no arrow.
      await main.click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
      await d.waitForTimeout(250);
      bare.none = await raised(d);
      if (!(bare.none.length === 1 && bare.none[0].intent === 'view.create_record' && bare.none[0].item === null)) fail('D', 'without kinds «Создать» does not send item null', {asked: bare.none});
      if (await arrow.count()) fail('D', 'an arrow without kinds');
      // One kind: that kind, no arrow, no menu.
      await d.evaluate((items) => document.querySelector('#v sf-view-table').setCreateItems(items), KINDS.slice(0, 1));
      await settle(d);
      await main.click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
      await d.waitForTimeout(400);
      bare.one = await raised(d);
      if (!(bare.one.length === 1 && bare.one[0].item === 'order')) fail('D', 'with one kind «Создать» does not send it', {asked: bare.one, menu: await kindsOpen()});
      if (await arrow.count()) fail('D', 'an arrow with one kind');
      await d.keyboard.press('Escape');
      // Two kinds: the first from the button, the second from the arrow; the compact «+» lists both.
      await d.evaluate((items) => document.querySelector('#v sf-view-table').setCreateItems(items), KINDS);
      await settle(d);
      await raised(d);
      if (compact) {
        await main.click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
        await d.waitForTimeout(500);
        bare.listed = await kindsOpen();
        if (JSON.stringify(bare.listed) !== JSON.stringify(KINDS.map((one) => one.name))) fail('D', 'the compact «+» does not list every kind', {kinds: bare.listed});
        else {
          await d.locator('sf-menu-context .sf-context-menu--open .sf-context-menu-item').filter({hasText: KINDS[0].name}).first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
          await d.waitForTimeout(300);
          bare.two = await raised(d);
          if (!(bare.two.length === 1 && bare.two[0].item === 'order')) fail('D', 'the compact «+» menu did not ask for the kind', {asked: bare.two});
        }
      } else {
        await main.click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
        await d.waitForTimeout(250);
        bare.two = await raised(d);
        if (!(bare.two.length === 1 && bare.two[0].item === 'order')) fail('D', 'with two kinds «Создать» does not create the first', {asked: bare.two});
        if (await arrow.count() !== 1) fail('D', 'no arrow with two kinds', {arrows: await arrow.count()});
        else {
          await arrow.first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
          await d.waitForTimeout(500);
          bare.listed = await kindsOpen();
          if (JSON.stringify(bare.listed) !== JSON.stringify([KINDS[1].name])) fail('D', 'the arrow does not list the rest alone', {kinds: bare.listed});
          else {
            await d.locator('sf-menu-context .sf-context-menu--open .sf-context-menu-item').filter({hasText: KINDS[1].name}).first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
            await d.waitForTimeout(300);
            const asked = await raised(d);
            if (!(asked.length === 1 && asked[0].item === 'section')) fail('D', 'the arrow did not ask for the kind', {asked});
          }
        }
        // The table's own toolbar still draws the host actions itself.
        await d.evaluate((items) => document.querySelector('#v sf-view-table').setToolbarActions(items), HOST);
        await settle(d);
        if (!await shown(d, '#v sf-view-table [aria-label="Действия с представлением"] button')) fail('D', 'the table\'s own «⋯» is gone from its toolbar');
      }
      summary.bare = {none: bare.none?.[0]?.item, one: bare.one?.[0]?.item, two: bare.two?.[0]?.item, listed: bare.listed};
      await d.keyboard.press('Escape');
      await d.close();

      // ---------- E: the empty state's «Создать» (0 records), under the list head and on a bare table ----------
      summary.empty = {};
      for (const withHead of [true, false]) {
        const e = await open(withHead ? 'E-head' : 'E-bare', {perms: {}, head: withHead, rows: 0});
        const own = e.locator('#v sf-view-table [class*="sf-placeholder__actions"] button');
        const sent = [];
        for (const count of [0, 1, 2]) {
          await e.evaluate((items) => document.querySelector('#v sf-view-table').setCreateItems(items), KINDS.slice(0, count));
          await settle(e);
          await raised(e);
          if (await own.count() !== 1) { fail('E', 'the empty state does not hold one «Создать»', {head: withHead, count, buttons: await own.count()}); sent.push('(no button)'); continue; }
          await own.first().click({timeout: 8000}).catch(() => fail('press', 'a control could not be pressed'));
          await e.waitForTimeout(300);
          const asked = await raised(e);
          const wanted = count ? KINDS[0].id : null;
          sent.push(asked.length === 1 ? asked[0].item : asked);
          if (!(asked.length === 1 && asked[0].intent === 'view.create_record' && asked[0].item === wanted)) fail('E', 'the empty state\'s «Создать» does not ask for the first create item', {head: withHead, count, wanted, asked});
          if ((await kindsOpenOn(e)).length) fail('E', 'the empty state\'s «Создать» opened a menu', {head: withHead, count});
          await e.keyboard.press('Escape');
        }
        summary.empty[withHead ? 'head' : 'bare'] = sent;
        await e.close();
      }

      if (errors.length) failures.push({...label, errors});
      if (load === 1) results.push(summary);
      await context.close();
    }
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_HEAD_HOST_ACTIONS_OK');
