#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 33 (owner 2026-12-04, msg-7af31fe006de40a08ed4 item 1; register
// VL-128): after a reload a list opens the view the person worked with last,
// not the default one; per person and per list. By real presses, served
// through the Loader, 1440 and 390, light and dark. The host keeps no layer
// of the person (port 1.15.0, no personal-preferences): the list keeps the
// view under its preferences-key (SF.Preferences, the field lastView), where
// it keeps the sort.
// Two lists stand on one page, each with its own key and its own views.
// - open: a host with saved-views (view.open). «Срочные» picked in the first
//   list and «По состоянию» (a board) in the second; three reloads, each
//   shows both again: the head names the view, the query names it, the
//   second list is a board, one view.open per list per load, and no frame
//   shows the default view once the skeleton has gone;
// - gone: the host no longer lists «Срочные» (deleted, or no longer
//   permitted); the reload shows the default view, nothing is said and
//   nothing asked for the view gone; the second list keeps its own;
// - named: the page names a view itself (the declared port's first query);
//   the person's last view opens over it (owner decision C464, as since
//   1.27.0 with a layer), with no frame of the page's view;
// - query: a host that lists its views without saved-views (no view.open):
//   the view picked is kept as well and opens by the query alone.
// The console is clean on every load. R33_LOADS=3 runs each look three times.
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

const LISTS = {
  a: {label: 'Заказы', key: 'r33-orders', views: [
    {key: 'all', label: 'Все заказы', level: 'system', revision: '1', settings: {layout: 'table'}},
    {key: 'urgent', label: 'Срочные', level: 'personal', revision: '1', settings: {layout: 'table'}}]},
  b: {label: 'Клиенты', key: 'r33-clients', views: [
    {key: 'all', label: 'Все клиенты', level: 'system', revision: '1', settings: {layout: 'table'}},
    {key: 'by-status', label: 'По состоянию', level: 'shared', revision: '1', settings: {layout: 'board'}}]},
};
const list = (id, {named = null, caps}) => `<section style="margin-block-end:32px">
<sf-view id="${id}" aria-label="${LISTS[id].label}" heading="${LISTS[id].label}" head="list" collection="${LISTS[id].key}" preferences-key="${LISTS[id].key}" size="1/2">
  ${named ? `<script type="application/json" data-sf-port>${JSON.stringify({port: 'simai.dataview-port', version: '1.15.0', capabilities: caps,
    first: {intent: 'query.change', payload: {query: {view: {id: named, type: 'table'}}}}})}</script>` : ''}
  <sf-view-table slot="content" aria-label="${LISTS[id].label}"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="10"></sf-pagination>
</sf-view></section>`;
// ?named=<view> names a view for the first list; the «server» (what the host
// lists) is the page's own storage key r33-gone, so it outlives a reload.
const PAGE = (theme, caps) => (url) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r33', pluginListVersion: 'r33', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main>
${list('a', {named: url.searchParams.get('named'), caps})}
${list('b', {caps})}
</main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}];
  var COLS=[{key:'title',label:'Название',role:'title',list:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST,list:'status'},{key:'client',label:'Клиент',list:'supporting'}];
  var LISTS=${JSON.stringify(LISTS)};
  var CAPS=${JSON.stringify(caps)};
  var gone=[];try{gone=JSON.parse(localStorage.getItem('r33-gone')||'[]')}catch(e){}
  window.__intents=[];
  Object.keys(LISTS).forEach(function(id){
    var view=document.getElementById(id);
    var ROWS=[];for(var i=0;i<24;i++)ROWS.push({id:id+i,revision:'1',title:LISTS[id].label+' №'+(2001+i),status:ST[i%3].value,client:'ООО «Ромашка» '+i});
    var VIEWS=LISTS[id].views.filter(function(v){return gone.indexOf(id+':'+v.key)===-1});
    var DEFAULT=VIEWS[0].key;
    // The view this host has open: view.open sets it, in the page's memory only (no layer of the person).
    var OPEN=null;
    var rowsOf=function(key){return key==='urgent'?ROWS.slice(0,5):ROWS};
    var port={version:'1.15.0',capabilities:CAPS,
      describe:function(){return {fields:[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}}],layouts:['table','cards','board'],permissions:{shared_settings:true}}},
      raise:function(intent,p){p=p||{};
        window.__intents.push({list:id,intent:intent,key:p.key||null,view:p.query&&p.query.view?p.query.view.id:null});
        if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||10,page=+qy.page||1;
          if(qy.window&&qy.window.per_page){per=+qy.window.per_page;page=+qy.window.page||1}
          var asked=(qy.view&&qy.view.id)||DEFAULT;
          if(!VIEWS.some(function(v){return v.key===asked}))return Promise.resolve({answer:'refused',reason:'view-missing',sequence:p.sequence});
          var shown=OPEN||asked;
          var rows=rowsOf(shown);
          var lanes=view.getAttribute('data-display')==='board'&&ST.map(function(s){var r=rows.filter(function(x){return x.status===s.value}).slice(0,6);return {value:s.value,label:s.label,records:r,total:8}});
          return new Promise(function(done){setTimeout(function(){done({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:rows.slice((page-1)*per,page*per),total:rows.length,
            lanes:lanes||undefined,board:lanes?{order_field:''}:undefined,saved_views:VIEWS,
            view_config:{layouts:{cards:{card_fields:['status','client']},board:{lane_field:'status',card_fields:['client']}}},
            echo:{filters:qy.filters||{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:{id:OPEN||asked,type:(qy.view&&qy.view.type)||'table'}}}})},60)})}
        if(intent==='view.open'){
          if(!VIEWS.some(function(v){return v.key===p.key}))return Promise.resolve({answer:'refused',reason:'view-missing'});
          OPEN=p.key;
          return new Promise(function(done){setTimeout(function(){done({answer:'applied',data:{saved_views:VIEWS}})},60)})}
        return Promise.resolve({answer:'applied'})}};
    customElements.whenDefined('sf-view').then(function(){view.setHostPort(port)});
  });
})();
</script></body></html>`;

const LOADS = Number(process.env.R33_LOADS) || 1;
const RELOADS = 3;
const CAPS_OPEN = ['row-actions', 'saved-views', 'personal-column-settings'];
const CAPS_QUERY = ['row-actions', 'personal-column-settings'];
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

// What each list shows now, and what was seen since the page began: every
// frame after a list's skeleton went, with the view its head named.
const look = (page) => page.evaluate(() => {
  const of = (id) => {
    const view = document.getElementById(id);
    return {
      label: view.querySelector('.sf-view-head-views')?.textContent.replace(/\s+/gu, ' ').trim() ?? null,
      id: view.query?.view?.id ?? null,
      display: view.layoutKind,
      rows: view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id]').length,
      lanes: view.querySelectorAll('.sf-view-board__lanes > *').length,
      opens: window.__intents.filter((one) => one.list === id && one.intent === 'view.open').map((one) => one.key),
      asked: window.__intents.filter((one) => one.list === id && one.intent === 'query.change').map((one) => one.view),
      state: view.getAttribute('data-state'),
      seen: [...new Set(window.__frames.filter((one) => one.list === id).map((one) => one.label))],
      toasts: document.querySelectorAll('sf-toast, .sf-toast').length,
    };
  };
  return {a: of('a'), b: of('b'), kept: {a: JSON.parse(localStorage.getItem('sf-pref:sf-table/r33-orders') || 'null')?.lastView ?? null,
    b: JSON.parse(localStorage.getItem('sf-pref:sf-table/r33-clients') || 'null')?.lastView ?? null}};
});
const settled = async (page) => {
  await page.waitForFunction(() => ['a', 'b'].every((id) => {
    const view = document.getElementById(id);
    return view.getAttribute('data-sf-awaiting') === null && view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id], .sf-view-board__lanes > *').length > 0;
  }), null, {timeout: 20000});
  await page.waitForTimeout(1200);
};
// A press as a person makes it: a tap on a touch screen, else a click.
const press = async (page, locator, phone) => {
  await locator.scrollIntoViewIfNeeded({timeout: 5000});
  const box = await locator.boundingBox();
  if (!box) throw new Error('nothing to press');
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
};
const pick = async (page, id, text, phone) => {
  // The views control stands in the view zone: opened by its toggle where it is closed.
  const zone = await page.evaluate((list) => { const node = document.querySelector(`#${list} .sf-view-head-zone`); return Boolean(node && !node.hidden && node.getClientRects().length); }, id);
  if (!zone) await press(page, page.locator(`#${id} sf-button-icon.sf-view-head-zone-toggle button`).filter({visible: true}).first(), phone);
  await press(page, page.locator(`#${id} .sf-view-head-views button`).filter({visible: true}).first(), phone);
  await press(page, page.locator('[role^=menuitem]', {hasText: text}).filter({visible: true}).first(), phone);
  await page.waitForTimeout(800);
};

const run = async (name, width, theme, caps, body) => {
  for (let load = 1; load <= LOADS; load += 1) {
    const phone = width < 768;
    const entry = {name, width, theme, load, steps: {}};
    const want = (cond, text) => { if (!cond) failures.push({name, width, theme, load, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    const html = PAGE(theme, caps);
    await context.route('http://probe.test/**', (route) => {
      const url = new URL(route.request().url());
      const path = decodeURIComponent(url.pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: html(url)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.addInitScript(() => {
      window.__frames = [];
      const frame = () => {
        for (const id of ['a', 'b']) {
          const view = document.getElementById(id);
          if (!view || !view.hasAttribute('data-state') || view.getAttribute('data-sf-awaiting') !== null) continue;
          const node = view.querySelector('.sf-view-head-views');
          if (!node || !node.getClientRects().length) continue;
          window.__frames.push({list: id, label: node.textContent.replace(/\s+/gu, ' ').trim()});
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    try {
      await body(page, entry, want, phone);
      entry.errors = errors;
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({name, width, theme, load, said: `probe error: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
};
const names = (seen, text) => new RegExp(text, 'u').test(seen.label ?? '');

try {
  for (const theme of ['light', 'dark']) for (const width of [1440, 390]) {
    await run('open', width, theme, CAPS_OPEN, async (page, entry, want, phone) => {
      await page.goto('http://probe.test/');
      await settled(page);
      const first = entry.steps.first = await look(page);
      want(names(first.a, 'Все заказы') && names(first.b, 'Все клиенты'), `a first visit shows the default views: ${first.a.label} / ${first.b.label}`);
      await pick(page, 'a', 'Срочные', phone);
      await pick(page, 'b', 'По состоянию', phone);
      const picked = entry.steps.picked = await look(page);
      want(names(picked.a, 'Срочные') && names(picked.b, 'По состоянию'), `the picked views are open: ${picked.a.label} / ${picked.b.label}`);
      want(picked.kept.a === 'urgent' && picked.kept.b === 'by-status', `each list keeps its own view under its key: ${JSON.stringify(picked.kept)}`);
      for (let reload = 1; reload <= RELOADS; reload += 1) {
        await page.reload();
        await settled(page);
        const seen = entry.steps[`reload-${reload}`] = await look(page);
        want(names(seen.a, 'Срочные') && seen.a.id === 'urgent', `reload ${reload}: the first list reopens «Срочные»: ${seen.a.label} (${seen.a.id})`);
        want(names(seen.b, 'По состоянию') && seen.b.id === 'by-status', `reload ${reload}: the second list reopens its own «По состоянию»: ${seen.b.label} (${seen.b.id})`);
        want(seen.b.display === 'board' && seen.b.lanes > 0, `reload ${reload}: the second list's view is its board: ${seen.b.display}, ${seen.b.lanes} lanes`);
        want(seen.a.display === 'table' && seen.a.rows > 0, `reload ${reload}: the first list is a table with rows: ${seen.a.display}, ${seen.a.rows}`);
        want(seen.a.opens.join() === 'urgent' && seen.b.opens.join() === 'by-status', `reload ${reload}: one view.open per list: ${seen.a.opens} / ${seen.b.opens}`);
        want(!seen.a.seen.some((label) => /Все заказы/u.test(label)) && !seen.b.seen.some((label) => /Все клиенты/u.test(label)),
          `reload ${reload}: no frame of the default view after the skeleton: ${JSON.stringify(seen.a.seen)} / ${JSON.stringify(seen.b.seen)}`);
        want(seen.a.toasts === 0, `reload ${reload}: nothing is said: ${seen.a.toasts} toasts`);
      }
      // The host no longer lists the first list's view.
      await page.evaluate(() => localStorage.setItem('r33-gone', JSON.stringify(['a:urgent'])));
      await page.reload();
      await settled(page);
      const gone = entry.steps.gone = await look(page);
      want(names(gone.a, 'Все заказы') && gone.a.rows > 0 && gone.a.state === 'populated', `a view gone: the default view, drawn: ${gone.a.label}, ${gone.a.rows} rows, ${gone.a.state}`);
      want(gone.a.opens.length === 0 && gone.a.asked.every((view) => view !== 'urgent'), `a view gone: nothing asked for it: ${gone.a.opens} / ${gone.a.asked}`);
      want(gone.a.toasts === 0, `a view gone: nothing is said: ${gone.a.toasts} toasts`);
      want(names(gone.b, 'По состоянию') && gone.b.display === 'board', `a view gone in one list: the other keeps its own: ${gone.b.label}`);
      // Listed again; the page names a view itself.
      await page.evaluate(() => localStorage.removeItem('r33-gone'));
      await page.goto('http://probe.test/?named=all');
      await settled(page);
      const named = entry.steps.named = await look(page);
      want(names(named.a, 'Срочные') && named.a.id === 'urgent' && named.a.opens.join() === 'urgent', `the person's last view opens over a view the page names (C464): ${named.a.label}, opens ${named.a.opens}`);
      want(!named.a.seen.some((label) => /Все заказы/u.test(label)), `no frame of the view the page named: ${JSON.stringify(named.a.seen)}`);
      want(named.kept.a === 'urgent', `the kept view stays kept: ${named.kept.a}`);
      want(names(named.b, 'По состоянию'), `the other list, which names none, reopens its own: ${named.b.label}`);
      await page.goto('http://probe.test/');
      await settled(page);
      const back = entry.steps.back = await look(page);
      want(names(back.a, 'Срочные'), `without the page's view the kept one opens again: ${back.a.label}`);
      if (process.env.R33_SHOTS) await page.screenshot({path: join(process.env.R33_SHOTS, `last-view-${width}-${theme}.png`), fullPage: true});
    });
    await run('query', width, theme, CAPS_QUERY, async (page, entry, want, phone) => {
      await page.goto('http://probe.test/');
      await settled(page);
      await pick(page, 'a', 'Срочные', phone);
      await pick(page, 'b', 'По состоянию', phone);
      const picked = entry.steps.picked = await look(page);
      want(picked.kept.a === 'urgent' && picked.kept.b === 'by-status', `kept without view.open: ${JSON.stringify(picked.kept)}`);
      for (let reload = 1; reload <= RELOADS; reload += 1) {
        await page.reload();
        await settled(page);
        const seen = entry.steps[`reload-${reload}`] = await look(page);
        want(names(seen.a, 'Срочные') && seen.a.asked.at(-1) === 'urgent' && seen.a.rows === 5, `reload ${reload}: «Срочные» by the query alone: ${seen.a.label}, asked ${seen.a.asked}, ${seen.a.rows} rows`);
        want(names(seen.b, 'По состоянию') && seen.b.display === 'board' && seen.b.lanes > 0, `reload ${reload}: the second list's board: ${seen.b.label}, ${seen.b.display}`);
        want(seen.a.opens.length === 0 && seen.b.opens.length === 0, `reload ${reload}: no view.open on a host without saved-views: ${seen.a.opens} / ${seen.b.opens}`);
        want(!seen.a.seen.some((label) => /Все заказы/u.test(label)) && !seen.b.seen.some((label) => /Все клиенты/u.test(label)),
          `reload ${reload}: no frame of the default view after the skeleton: ${JSON.stringify(seen.a.seen)} / ${JSON.stringify(seen.b.seen)}`);
      }
    });
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'view-last-view', result: failures.length ? 'VIEW_LAST_VIEW_FAIL' : 'VIEW_LAST_VIEW_OK',
  runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
