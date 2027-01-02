#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 26 (DEV notes of the r25 acceptance, the history study H-2,
// Larena C97-2 / C97-3 / 9b), by real clicks and keys:
// - pick: a host that lists its views without saved-views; «Заказы по
//   состоянию» picked from the views menu opens it (its name in the head,
//   its board), by one query naming it and no view.open (O1);
// - board: a list whose default view is a board does not move on a cold
//   load (CLS under 0.01, O2);
// - hover: a table with a «Действия» column; the pointer over the rows draws
//   the two rows' actions cells and asks no update of the table (item 4);
// - attrs: bulk-actions as a JSON attribute on sf-view (boxes, the page row's
//   actions, changed and removed; a broken value is said and not taken) and
//   page-sizes on sf-view (written on the page row; a row's own stays);
// - enter: Enter in the table's own search says the search at once, not
//   after the half-second pause (9b);
// - history: the record's history failing on its first page (error,
//   «Повторить» pressed, the events come), refused for access (said, no
//   retry), not offered (the column goes) and failing on a later page (the
//   pages read stay, the line and «Повторить» in place of «Показать ещё»);
// - keys (DEV r26 acceptance R1): Enter in the list head's search says it at
//   once; «Повторить» and a failed «Показать ещё» keep the keyboard in the
//   history (the first new event, the inline «Повторить»);
// - edit tags: a card that may edit has the controls of its fields defined
//   before «Изменить» is pressed (O3).
// Console clean on every page (a warning expected by the step is named).
// R26_LOADS=3 runs each page three times.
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

const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const newContext = async (theme, width, pages) => {
  const phone = width < 768;
  const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
  await context.route('http://probe.test/**', (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (pages[path]) return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: pages[path]});
    const target = file(path);
    if (!target) return route.fulfill({status: 404, body: ''});
    const type = TYPES[extname(target)] ?? 'application/octet-stream';
    return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
  });
  return context;
};
const open = async (context, path = '/', {expect = null} = {}) => {
  const page = await context.newPage();
  const errors = [];
  const expected = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    const text = message.text();
    if (expect && expect.test(text)) { expected.push(text.slice(0, 200)); return; }
    if (message.type() === 'error' || message.type() === 'warning') errors.push(`${message.type()}: ${text.slice(0, 200)}`);
  });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value; }).observe({type: 'layout-shift', buffered: true});
  });
  await page.goto(`http://probe.test${path}`);
  return {page, errors, expected};
};

const HEAD = (theme) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r26', pluginListVersion: 'r26', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">`;

// A list: caps, the views (the default first-marked), extra columns, the
// view's own attributes, the table's attributes.
const LIST = (theme, {caps, views, actionsColumn = false, viewAttrs = '', head = 'list', rowsActions = false, pageRow = 'page-size="10"'}) => `${HEAD(theme)}
<sf-view id="v" aria-label="Заказы" heading="Заказы"${head ? ` head="${head}"` : ''} collection="orders" size="1/2"${viewAttrs}>
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" ${pageRow}></sf-pagination>
</sf-view>
</main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}];
  var COLS=[{key:'title',label:'Заказ',role:'title',list:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST,list:'status'},{key:'client',label:'Клиент',list:'supporting'}${actionsColumn ? ",{key:'actions',label:'Действия'}" : ''}];
  var ROWS=[];for(var i=0;i<24;i++)ROWS.push({id:'o'+i,revision:'1',title:'Заказ №'+(2001+i),status:ST[i%3].value,client:'ООО «Ромашка» '+i${rowsActions ? ",actions:['view']" : ''}});
  var VIEWS=${JSON.stringify(views)};
  var DEFAULT=(VIEWS.filter(function(v){return v.default})[0]||VIEWS[0]||{key:null}).key;
  window.__intents=[];
  var view=document.getElementById('v');
  var port={version:'1.15.0',capabilities:${JSON.stringify(caps)},
    describe:function(){return {fields:[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}}],layouts:['table','cards','board'],permissions:{shared_settings:true}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,at:performance.now(),view:p.query&&p.query.view?p.query.view.id:null,search:p.query?p.query.search:null});
      if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||10,page=+qy.page||1;
        if(qy.window&&qy.window.per_page){per=+qy.window.per_page;page=+qy.window.page||1}
        var lanes=view.getAttribute('data-display')==='board'&&ST.map(function(s){var r=ROWS.filter(function(x){return x.status===s.value}).slice(0,6);return {value:s.value,label:s.label,records:r,total:8}});
        var shown=(qy.view&&qy.view.id)||DEFAULT;
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS.slice((page-1)*per,page*per),total:ROWS.length,
          lanes:lanes||undefined,board:lanes?{order_field:''}:undefined,saved_views:VIEWS,
          view_config:{layouts:{cards:{card_fields:['status','client']},board:{lane_field:'status',card_fields:['client']}}},
          echo:{filters:qy.filters||{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:{id:shown,type:(qy.view&&qy.view.type)||'table'}}}})}
      if(intent==='view.open')return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}});
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){view.setHostPort(port)});
})();
</script></body></html>`;

// A record card in a wide box (the history in its column from 80rem):
// ?hist= fail | denied | off | more, as the scratch polygon's variants.
const CARD = (theme, hist) => `${HEAD(theme)}
<div id="box" style="max-inline-size:1400px"><sf-view-properties id="c" aria-label="Заказ" size="1/2" mode="auto"></sf-view-properties></div>
</main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}];
  var rec={record_id:'r1',collection:'orders',revision:'1',label:'Заказ №3002',title:'Заказ №3002',address:'#/orders/r1',actions:['record.edit','record.delete'],
    sections:[{key:'order',label:'Заказ',groups:[{key:'g',label:'Основное',columns:2,fields:[
      {key:'status',label:'Состояние',propertyType:'choice',value:'sent',options:ST},
      {key:'client',label:'Клиент',propertyType:'string',value:'ООО «Ромашка»'},
      {key:'due',label:'Доставка',propertyType:'date',value:'2026-12-10'}]}]},
      {key:'client',label:'Клиент',groups:[{key:'c',label:'Компания',fields:[{key:'inn',label:'ИНН',propertyType:'string',value:'7701000000'}]}]},
      {key:'pay',label:'Оплата',groups:[{key:'p',label:'Оплата',fields:[{key:'paid',label:'Оплачен',propertyType:'boolean',value:false}]}]}]};
  var events=[{id:'e2',kind:'update',time:'2026-12-04T11:00:00+03:00',actor:{name:'Анна Белова'},changes:[{field:'status',before:'new',after:'sent'}]},
    {id:'e1',kind:'create',time:'2026-12-01T09:00:00+03:00',actor:{name:'Мария Котова'}}];
  var HIST=${JSON.stringify(hist)};
  window.__asked=0;
  var card=document.getElementById('c');
  card.setAttribute('record-id','r1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.17.0',capabilities:['record-history','view-settings','record-open'],
    raise:function(intent,p){p=p||{};
      if(intent==='record.load')return Promise.resolve({answer:'applied',record:rec});
      if(intent!=='record.history')return Promise.resolve({answer:'applied'});
      window.__asked+=1;var asked=window.__asked;
      if(HIST==='denied')return Promise.resolve({answer:'refused',reason:'access_denied',message:'Нет доступа.'});
      if(HIST==='off')return Promise.resolve({answer:'unavailable',reason:'not-offered'});
      if(HIST==='fail'&&asked===1)return Promise.resolve({answer:'unavailable',reason:'history_unavailable'});
      if(HIST==='more'){if(!p.cursor)return Promise.resolve({answer:'applied',events:events.slice(0,1),has_more:true,cursor:'p2'});
        if(asked===2)return Promise.resolve({answer:'unavailable',reason:'history_unavailable'});
        return Promise.resolve({answer:'applied',events:events.slice(1),has_more:false})}
      return Promise.resolve({answer:'applied',events:events,has_more:false})}})});
})();
</script></body></html>`;

const failures = [];
const results = [];
const LOADS = Number(process.env.R26_LOADS) || 1;
const ready = (page) => page.waitForFunction(() => document.querySelectorAll('#v sf-view-table :is(tbody tr, li)[data-row-id], #v .sf-view-board__lanes > *').length > 0, null, {timeout: 15000});
const LOOKS = [[1440, 'light'], [768, 'light'], [390, 'dark']];
const VIEWS = [{key: 'all', label: 'Все заказы', level: 'system', revision: '1', settings: {layout: 'table'}},
  {key: 'by-status', label: 'Заказы по состоянию', level: 'shared', revision: '1', settings: {layout: 'board'}}];
const CAPS_NONE = ['row-actions', 'personal-column-settings'];
const CAPS_PERSONAL = ['row-actions', 'saved-views', 'personal-column-settings'];
// A press as a person makes it: a tap on a touch screen, else a click.
const press = async (page, locator, phone) => {
  await locator.scrollIntoViewIfNeeded({timeout: 5000});
  const box = await locator.boundingBox();
  if (!box) throw new Error('nothing to press');
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
};
// The sizes the footer's «По N» offers, by a real press, «10,25,50»; the menu is
// closed again.
const sizesOffered = async (page) => {
  const shown = page.locator('.sf-context-menu-item .sf-context-menu-item-label').filter({visible: true, hasText: /^\s*По \d+\s*$/u});
  await page.locator('#v .sf-view-footer-size button').first().click();
  await shown.first().waitFor({timeout: 8000});
  const said = (await shown.allInnerTexts()).map((text) => /По (\d+)/u.exec(text)[1]).join(',');
  await page.keyboard.press('Escape');
  await shown.first().waitFor({state: 'hidden', timeout: 8000});
  return said;
};

const run = async (name, width, theme, pages, body, options = {}) => {
  for (let load = 1; load <= LOADS; load += 1) {
    const entry = {name, width, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await newContext(theme, width, pages);
    const {page, errors, expected} = await open(context, '/', options);
    try {
      await body(page, entry, want, {phone: width < 768, expected});
      entry.errors = errors;
      want(errors.length === 0, 'console not clean');
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
};

try {
  for (const [width, theme] of LOOKS) {
    // O1: a listed view opens by the query on a host without saved-views.
    await run('pick', width, theme, {'/': LIST(theme, {caps: CAPS_NONE, views: VIEWS})}, async (page, entry, want, {phone}) => {
      await ready(page);
      await page.waitForTimeout(500);
      // The views control stands in the view zone: opened by its toggle where it is closed.
      const zone = await page.evaluate(() => { const node = document.querySelector('#v .sf-view-head-zone'); return Boolean(node && !node.hidden && node.getClientRects().length); });
      if (!zone) await press(page, page.locator('#v sf-button-icon.sf-view-head-zone-toggle button').filter({visible: true}).first(), phone);
      await press(page, page.locator('#v .sf-view-head-views button').filter({visible: true}).first(), phone);
      await press(page, page.locator('[role^=menuitem]', {hasText: 'Заказы по состоянию'}).filter({visible: true}).first(), phone);
      await page.waitForTimeout(800);
      Object.assign(entry, await page.evaluate(() => ({
        label: document.querySelector('#v .sf-view-head-views')?.textContent.replace(/\s+/gu, ' ').trim(),
        display: document.getElementById('v').layoutKind,
        lanes: document.querySelectorAll('#v .sf-view-board__lanes > *').length,
        opens: window.__intents.filter((one) => one.intent === 'view.open').length,
        lastView: window.__intents.filter((one) => one.intent === 'query.change').at(-1)?.view,
      })));
      want(/Заказы по состоянию/u.test(entry.label ?? ''), `the head still names «${entry.label}»`);
      want(entry.display === 'board' && entry.lanes > 0, `the picked view's board is not drawn (${entry.display}, ${entry.lanes} lanes)`);
      want(entry.opens === 0, 'view.open raised on a host that declares no saved-views');
      want(entry.lastView === 'by-status', `the last query names ${entry.lastView}`);
    });
    // O2: a board as the default view does not move on a cold load.
    await run('board', width, theme, {'/': LIST(theme, {caps: CAPS_PERSONAL, views: [VIEWS[0], {...VIEWS[1], default: true}]})}, async (page, entry, want) => {
      await page.waitForFunction(() => document.querySelectorAll('#v .sf-view-board__lanes > *').length > 0, null, {timeout: 15000});
      await page.waitForTimeout(2000);
      entry.cls = await page.evaluate(() => Number(window.__cls.toFixed(4)));
      want(entry.cls < 0.01, `the list moved on a cold load: CLS ${entry.cls}`);
    });
    // C97-3, C97-2: bulk-actions and page-sizes as attributes of sf-view.
    await run('attrs', width, theme, {'/': LIST(theme, {caps: CAPS_PERSONAL, views: [VIEWS[0]], viewAttrs: ` bulk-actions='[{"id":"archive","label":"В архив","icon":"archive"},{"id":"delete","label":"Удалить"}]' page-sizes="30, 5,15"`})},
      async (page, entry, want, {expected}) => {
        await ready(page);
        await page.waitForTimeout(500);
        // Since sf-view 1.57.22 the list draws the bar and the sizes itself and
        // writes neither on its page row: both are read where a person has them. The
        // bar takes the actions as it is drawn, so each reading marks one row more.
        let marked = 0;
        const read = async () => {
          const sizes = await sizesOffered(page);
          const box = page.locator('#v sf-view-table :is(input[data-sf-row-box], li input[type=checkbox])').filter({visible: true}).nth(marked);
          if (await box.count()) { await press(page, box, width < 600); marked += 1; }
          return {sizes, marked, ...await page.evaluate(() => {
            const view = document.getElementById('v');
            return {boxes: view.querySelectorAll('sf-view-table [data-sf-row-box], sf-view-table li input[type=checkbox]').length,
              actions: (view.querySelector('sf-bulk-actions')?.actions ?? []).map((one) => `${one.id}:${one.text}`).join('|'),
              bulk: view.bulkActions.map((one) => one.id).join(',')};
          })};
        };
        entry.first = await read();
        want(entry.first.boxes > 0, 'no row boxes for actions given as an attribute');
        want(entry.first.actions === 'archive:В архив|delete:Удалить', `the page row's actions are ${entry.first.actions}`);
        want(entry.first.sizes === '5,10,15,30', `the page row's sizes are ${entry.first.sizes}`);
        await page.evaluate(() => document.getElementById('v').setAttribute('bulk-actions', '[{"id":"publish","label":"Опубликовать"}]'));
        await page.waitForTimeout(300);
        entry.changed = await read();
        want(entry.changed.actions === 'publish:Опубликовать', `a changed attribute gave ${entry.changed.actions}`);
        await page.evaluate(() => document.getElementById('v').setAttribute('bulk-actions', 'publish:Опубликовать'));
        await page.waitForTimeout(300);
        entry.broken = await read();
        want(entry.broken.bulk === 'publish', 'a value that is not JSON replaced the actions');
        want(expected.length === 1, `a value that is not JSON was not said once (${expected.length})`);
        await page.evaluate(() => document.getElementById('v').removeAttribute('bulk-actions'));
        await page.waitForTimeout(400);
        entry.removed = await read();
        want(!entry.removed.actions && entry.removed.boxes === 0, `the actions stayed after the attribute went: ${JSON.stringify(entry.removed)}`);
        await page.evaluate(() => document.getElementById('v').setAttribute('page-sizes', '25,50'));
        await page.waitForTimeout(300);
        entry.resized = (await read()).sizes;
        want(entry.resized === '10,25,50', `a changed page-sizes gave ${entry.resized}`);
      }, {expect: /bulk-actions is not a JSON list/u});
  }
  // A page row's own page-sizes wins over the view's.
  await run('own-sizes', 1440, 'light', {'/': LIST('light', {caps: CAPS_PERSONAL, views: [VIEWS[0]], viewAttrs: ' page-sizes="5,15"', pageRow: 'page-size="10" page-sizes="10,40"'})}, async (page, entry, want) => {
    await ready(page);
    await page.waitForTimeout(400);
    entry.sizes = await sizesOffered(page);
    want(entry.sizes === '10,40', `the page row's own sizes became ${entry.sizes}`);
  });
  // Item 4: the pointer over the rows of a table with a «Действия» column.
  for (const [width, theme] of [[1440, 'light'], [1440, 'dark'], [768, 'light']]) {
    await run('hover', width, theme, {'/': LIST(theme, {caps: CAPS_PERSONAL, views: [VIEWS[0]], actionsColumn: true, rowsActions: true})}, async (page, entry, want) => {
      await ready(page);
      await page.waitForTimeout(600);
      // The rows settle first: late class upgrades of the cells' own parts
      // (sf-badge, sf-icon) land while the page is idle, not under the
      // pointer (DEV r26 acceptance, idle / hover split); quiet for 400 ms.
      await page.evaluate(() => new Promise((done) => {
        let last = performance.now();
        const watch = new MutationObserver(() => { last = performance.now(); });
        watch.observe(document.querySelector('#v sf-view-table tbody'), {subtree: true, childList: true, attributes: true, characterData: true});
        const start = performance.now();
        const tick = () => { if (performance.now() - last > 400 || performance.now() - start > 5000) { watch.disconnect(); done(); } else setTimeout(tick, 50); };
        tick();
      }));
      await page.evaluate(() => {
        const table = document.querySelector('#v sf-view-table');
        window.__updates = [];
        const own = table.requestComponentUpdate.bind(table);
        table.requestComponentUpdate = (...args) => { window.__updates.push(String(args[0])); return own(...args); };
        window.__cells = {actions: 0, other: 0};
        new MutationObserver((list) => {
          for (const record of list) {
            const cell = (record.target.nodeType === 1 ? record.target : record.target.parentElement)?.closest('td');
            // A part's own class upgrade (sf-badge, sf-icon) is not a redraw.
            if (record.type === 'attributes' && record.attributeName === 'class' && /^SF-/u.test(record.target.tagName ?? '') && cell?.dataset.key !== 'actions') { window.__cells.upgrades = (window.__cells.upgrades ?? 0) + 1; continue; }
            if (cell?.dataset.key === 'actions') window.__cells.actions += 1; else window.__cells.other += 1;
          }
        }).observe(table.querySelector('tbody'), {subtree: true, childList: true, attributes: true, characterData: true});
      });
      entry.column = await page.evaluate(() => Boolean(document.querySelector('#v sf-view-table thead [data-key="actions"]')));
      want(entry.column, 'no «Действия» column drawn');
      const rows = await page.locator('#v sf-view-table tbody tr[data-row-id]').all();
      entry.rowsShown = [];
      for (const row of rows.slice(0, 8)) {
        const box = await row.boundingBox();
        await page.mouse.move(box.x + box.width / 3, box.y + box.height / 2, {steps: 3});
        await page.waitForTimeout(60);
        entry.rowsShown.push(await page.evaluate(() => [...document.querySelectorAll('#v sf-view-table tbody td[data-key="actions"]')].filter((cell) => cell.querySelector('sf-button, sf-button-icon, button')).length));
      }
      Object.assign(entry, await page.evaluate(() => ({updates: window.__updates, cells: window.__cells})));
      want(entry.updates.length === 0, `the table was asked to update on hover: ${entry.updates.join(',')}`);
      want(entry.cells.other === 0, `cells other than the actions changed on hover: ${entry.cells.other}`);
      want(entry.cells.actions > 0, 'the actions cells did not change under the pointer');
      want(entry.rowsShown.every((count) => count === 1), `buttons stood in ${entry.rowsShown.join('/')} rows`);
    });
  }
  // 9b: Enter says the table's own search at once.
  await run('enter', 1440, 'light', {'/': LIST('light', {caps: CAPS_PERSONAL, views: [VIEWS[0]], head: ''})}, async (page, entry, want) => {
    await ready(page);
    await page.waitForTimeout(500);
    const field = page.locator('#v sf-view-table input[type="search"], #v sf-view-table .sf-table-toolbar input').filter({visible: true}).first();
    await field.click();
    await page.keyboard.type('Ромашка 1', {delay: 20});
    const before = await page.evaluate(() => performance.now());
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    entry.asked = await page.evaluate((from) => window.__intents.filter((one) => one.intent === 'query.change' && one.at >= from && one.search === 'Ромашка 1').map((one) => Math.round(one.at - from)), before);
    want(entry.asked.length === 1, `Enter did not say the search within 250 ms (${JSON.stringify(entry.asked)})`);
    await page.waitForTimeout(700);
    entry.total = await page.evaluate(() => window.__intents.filter((one) => one.intent === 'query.change' && one.search === 'Ромашка 1').length);
    want(entry.total === 1, `the search was said ${entry.total} times`);
  });
  // R1 (DEV r26 acceptance): Enter in the list head's own search says it at once too.
  await run('enter-head', 1440, 'light', {'/': LIST('light', {caps: CAPS_PERSONAL, views: [VIEWS[0]]})}, async (page, entry, want) => {
    await ready(page);
    await page.waitForTimeout(500);
    const field = page.locator('#v [data-search] input').filter({visible: true}).first();
    await field.click();
    await page.keyboard.type('Ромашка 1', {delay: 20});
    const before = await page.evaluate(() => performance.now());
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    entry.asked = await page.evaluate((from) => window.__intents.filter((one) => one.intent === 'query.change' && one.at >= from && one.search === 'Ромашка 1').map((one) => Math.round(one.at - from)), before);
    want(entry.asked.length === 1, `Enter in the head search did not say it within 250 ms (${JSON.stringify(entry.asked)})`);
    await page.waitForTimeout(700);
    entry.total = await page.evaluate(() => window.__intents.filter((one) => one.intent === 'query.change' && one.search === 'Ромашка 1').length);
    want(entry.total === 1, `the head search was said ${entry.total} times`);
  });
  // R1 (DEV r26 acceptance): the keyboard stays in the history. «Повторить»
  // by Enter puts the focus on the first event; «Показать ещё» failing puts it
  // on the inline «Повторить», whose Enter puts it on the first new event.
  for (const theme of ['light', 'dark']) {
    for (const hist of ['fail', 'more']) {
      await run(`history-keys-${hist}`, 1440, theme, {'/': CARD(theme, hist)}, async (page, entry, want) => {
        await page.waitForFunction(() => document.querySelector('#c .sf-property-view-group'), null, {timeout: 15000});
        await page.waitForTimeout(1500);
        const where = () => page.evaluate(() => {
          const active = document.activeElement;
          const item = active?.closest?.('.sf-list-timeline-item');
          return {tag: active?.tagName ?? null, text: (active?.textContent ?? '').replace(/\s+/gu, ' ').trim().slice(0, 40),
            inTimeline: Boolean(active?.closest?.('sf-list-timeline')), inMore: Boolean(active?.closest?.('.sf-property-view-history-more')),
            item: item ? [...document.querySelectorAll('#c .sf-list-timeline-item')].indexOf(item) : -1};
        });
        const enter = async (locator) => { await locator.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(900); };
        const retry = page.locator('#c sf-empty-state button', {hasText: 'Повторить'}).filter({visible: true}).first();
        if (hist === 'fail') {
          await enter(retry);
          entry.afterRetry = await where();
          want(entry.afterRetry.inTimeline && entry.afterRetry.item === 0, `after «Повторить» the focus is not on the first event: ${JSON.stringify(entry.afterRetry)}`);
        } else {
          await enter(page.locator('#c sf-list-timeline button', {hasText: 'Показать ещё'}).filter({visible: true}).first());
          entry.afterMore = await where();
          want(entry.afterMore.inMore && entry.afterMore.tag === 'BUTTON' && /Повторить/u.test(entry.afterMore.text), `after a failed «Показать ещё» the focus is not on the inline «Повторить»: ${JSON.stringify(entry.afterMore)}`);
          await enter(retry);
          entry.afterRetry = await where();
          want(entry.afterRetry.inTimeline && entry.afterRetry.item === 1, `after the inline «Повторить» the focus is not on the first new event: ${JSON.stringify(entry.afterRetry)}`);
        }
      });
    }
  }
  // H-2: the history's failures, in its column (1440).
  for (const theme of ['light', 'dark']) {
    for (const hist of ['fail', 'denied', 'off', 'more']) {
      await run(`history-${hist}`, 1440, theme, {'/': CARD(theme, hist)}, async (page, entry, want) => {
        await page.waitForFunction(() => document.querySelector('#c .sf-property-view-group'), null, {timeout: 15000});
        await page.waitForTimeout(1500);
        const look = () => page.evaluate(() => {
          const card = document.getElementById('c');
          const box = (node) => { const rect = node.getBoundingClientRect(); return rect.width > 0 && rect.height > 0; };
          const vis = (node) => Boolean(node) && (box(node) || [...node.querySelectorAll('*')].some(box));
          const side = card.querySelector('.sf-property-view-side');
          const states = [...card.querySelectorAll('sf-empty-state')].filter(vis).map((node) => ({kind: node.getAttribute('kind'), layout: node.getAttribute('layout'),
            text: node.textContent.replace(/\s+/gu, ' ').trim(), buttons: [...node.querySelectorAll('button')].filter(vis).map((one) => one.textContent.trim())}));
          const timeline = card.querySelector('sf-list-timeline');
          return {side: vis(side), states, items: card.historyFeed?.items?.length ?? null,
            more: Boolean(timeline) && [...timeline.querySelectorAll('button')].filter(vis).some((one) => /Показать ещё/u.test(one.textContent))};
        });
        const retry = page.locator('#c sf-empty-state button', {hasText: 'Повторить'}).filter({visible: true}).first();
        entry.shown = await look();
        if (hist === 'fail') {
          want(entry.shown.states[0]?.kind === 'error' && entry.shown.states[0]?.buttons.includes('Повторить'), `first page failure: ${JSON.stringify(entry.shown.states)}`);
          await press(page, retry, false);
          entry.after = await look();
          want(entry.after.items === 2 && !entry.after.states.length, `«Повторить» did not bring the events: ${JSON.stringify(entry.after)}`);
        } else if (hist === 'denied') {
          want(entry.shown.states[0]?.kind === 'no-access' && /Нет доступа к истории записи/u.test(entry.shown.states[0]?.text ?? ''), `access refusal: ${JSON.stringify(entry.shown.states)}`);
          want(!entry.shown.states[0]?.buttons.length, 'a retry offered for a refusal of access');
        } else if (hist === 'off') {
          want(!entry.shown.side && !entry.shown.states.length, `the history column stayed for a host that keeps none: ${JSON.stringify(entry.shown)}`);
        } else {
          want(entry.shown.items === 1 && entry.shown.more, `first page: ${JSON.stringify(entry.shown)}`);
          await press(page, page.locator('#c sf-list-timeline button', {hasText: 'Показать ещё'}).filter({visible: true}).first(), false);
          entry.failed = await look();
          want(entry.failed.items === 1 && !entry.failed.more && entry.failed.states[0]?.layout === 'inline' && entry.failed.states[0]?.buttons.includes('Повторить'),
            `a failed later page: ${JSON.stringify(entry.failed)}`);
          await press(page, retry, false);
          entry.after = await look();
          want(entry.after.items === 2 && !entry.after.states.length && !entry.after.more, `the retried page: ${JSON.stringify(entry.after)}`);
        }
      });
    }
  }
  // O3: the controls of the fields are defined before «Изменить».
  await run('edit-tags', 1440, 'light', {'/': CARD('light', null)}, async (page, entry, want) => {
    await page.waitForFunction(() => document.querySelector('#c .sf-property-view-group'), null, {timeout: 15000});
    await page.waitForTimeout(2500);
    entry.defined = await page.evaluate(() => Object.fromEntries(['sf-input', 'sf-input-date', 'sf-input-choice', 'sf-dropdown'].map((tag) => [tag, Boolean(customElements.get(tag))])));
    entry.drawn = await page.evaluate(() => [...document.querySelectorAll('#c sf-input-date, #c sf-input-choice')].length);
    want(entry.drawn === 0, 'a control was drawn before «Изменить»');
    for (const [tag, on] of Object.entries(entry.defined)) want(on, `${tag} not defined before «Изменить»`);
  });
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'view-round-26', result: failures.length ? 'VIEW_ROUND_26_FAIL' : 'VIEW_ROUND_26_OK', runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
