#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 33, the acceptance returns R1-R5 (ui-control
// control/evidence/2026-12-08-view-r33-accept; owner decision C464). The page
// and its «server» are the acceptance desk's own (its tools/lib.mjs): what the
// host keeps for a person (the layer of port 1.16.0, an SF.Preferences host
// store) lives in the probe process and is printed into each load. Real
// presses (taps at 390), Loader-served, core.css linked, UTF-8, three loads.
// - look (R1): pick a view, change the table's look in «Вид», «Сохранить»,
//   reload: the kept view (lastView) and the look (view, an object) live side
//   by side under the list's key, and the view reopens;
// - layer-printed (R2): a host with the person's layer prints its first answer
//   with the layer in it and connects its port 800 ms later: the kept view
//   opens when the port answers, the same rows or a changed one, and the list
//   never stands in its error state;
// - printed (R3): the same page without the layer in the printed answer (the
//   browser's copy, or the layer in the port's answer): the kept view opens
//   on every load, also when the port answers the printed rows; one switch;
// - named (R4, C464): the page names another view in its first query (the
//   declared port's, the printed answer's, a query before the first answer):
//   the person's last view opens over it, with a layer and without;
// - deny, fail (R5): the host lists the kept view and refuses view.open (or
//   the call fails): the default view, named as such, nothing said, and the
//   next loads do not ask again; the person then picks another view;
// - people (C464): without a host store the view is kept per browser: another
//   browser profile starts on the default view, the same profile shares it;
//   a host store (SF.Preferences.useHost) wins and follows the person.
// The console is clean on every load.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const ONLY = process.env.R33_ONLY ? process.env.R33_ONLY.split(',') : null;
const LOADS = 3;
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.html': 'text/html', '.png': 'image/png'};
const mounts = [['/distr/core/', join(out, 'core', 'core')], ['/distr/rule/', join(out, 'core', 'rule')],
  ['/distr/component/', join(out, 'component', 'component')], ['/distr/utility/', join(out, 'utility', 'utility')],
  ['/distr/smart/', join(out, 'smart', 'smart')]];
const fileOf = (path) => {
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
    {key: 'urgent', label: 'Срочные', level: 'personal', revision: '1', settings: {layout: 'table'}},
    {key: 'paid', label: 'Оплаченные', level: 'shared', revision: '1', settings: {layout: 'table'}}]},
  b: {label: 'Клиенты', key: 'r33-clients', views: [
    {key: 'all', label: 'Все клиенты', level: 'system', revision: '1', settings: {layout: 'table'}},
    {key: 'by-status', label: 'По состоянию', level: 'shared', revision: '1', settings: {layout: 'board'}}]},
  // Another page's list: its own key (c) and, for the shared-key case, the first list's key (d).
  c: {label: 'Счета', key: 'r33-bills', views: [
    {key: 'all', label: 'Все счета', level: 'system', revision: '1', settings: {layout: 'table'}},
    {key: 'urgent', label: 'Срочные счета', level: 'personal', revision: '1', settings: {layout: 'table'}}]},
};
const ST = [{value: 'new', label: 'Новый'}, {value: 'paid', label: 'Оплачен'}, {value: 'sent', label: 'Отправлен'}];
const COLS = [{key: 'title', label: 'Название', role: 'title', list: 'title'}, {key: 'status', label: 'Состояние', property_type: 'choice', options: ST, list: 'status'}, {key: 'client', label: 'Клиент', list: 'supporting'}];
const rowsOf = (id, key) => {
  const all = Array.from({length: 24}, (_, i) => ({id: `${id}${i}`, revision: '1', title: `${LISTS[id].label} №${2001 + i}`, status: ST[i % 3].value, client: `ООО «Ромашка» ${i}`}));
  if (key === 'urgent') return all.slice(0, 5);
  if (key === 'paid') return all.filter((row) => row.status === 'paid');
  return all;
};

// cfg (from the URL): lists=a,b | caps=open|query | layer=1 | ver | named + by=declared|printed|early |
// fa=1 (printed first answer) | declare=1 | nokey=1 | uh=<person> (SF.Preferences.useHost) | pre=1 (host values printed) |
// dir=rtl | theme | pd (port answer delay, ms) | cd (delay before the port is connected, ms) | who=<person> (the layer's owner)
function pageHtml(url, srv) {
  const q = url.searchParams;
  const L = JSON.parse(JSON.stringify(LISTS));
  if (q.get('ren') === '1') L.a.views[1].label = 'Горящие';
  const ids = (q.get('lists') || 'a,b').split(',');
  const layer = q.get('layer') === '1';
  const ver = q.get('ver') || (layer ? '1.16.0' : '1.15.0');
  const caps = ['row-actions', 'personal-column-settings', ...(q.get('caps') === 'query' ? [] : ['saved-views']), ...(layer ? ['personal-preferences'] : [])];
  const named = q.get('named'); const by = q.get('by') || 'declared';
  const theme = q.get('theme') || 'light'; const dir = q.get('dir') || 'ltr';
  const who = q.get('who') || 'ann';
  const uh = q.get('uh');
  const gone = srv.gone ?? [];
  const viewsOf = (id) => L[id].views.filter((view) => !gone.includes(`${id}:${view.key}`));
  const per = 10;
  const answerOf = (id, viewId) => {
    const views = viewsOf(id);
    const shown = viewId || views[0].key;
    const rows = rowsOf(id, shown);
    return {columns: COLS, records: rows.slice(0, per), total: rows.length, saved_views: views,
      view_config: {layouts: {cards: {card_fields: ['status', 'client']}, board: {lane_field: 'status', card_fields: ['client']}}},
      echo: {filters: {}, search: '', sort: [], page: 1, per_page: per, view: {id: shown, type: 'table'}}};
  };
  const island = (id) => {
    const parts = [];
    const first = named && by === 'declared' && id === ids[0] ? {first: {intent: 'query.change', payload: {query: {view: {id: named, type: 'table'}}}}} : {};
    if (q.get('declare') === '1' || first.first) parts.push(`<script type="application/json" data-sf-port>${JSON.stringify({port: 'simai.dataview-port', version: ver, capabilities: caps, ...first})}</script>`);
    if (q.get('fa') === '1') {
      const printedView = named && by === 'printed' && id === ids[0] ? named : null;
      const fresh = answerOf(id, printedView);
      // fadiff=1: the page was printed a moment ago and one row has changed since (the port's answer differs).
      if (q.get('fadiff') === '1') fresh.records = fresh.records.map((row, i) => (i === 0 ? {...row, revision: '0', title: `${row.title} (было)`} : row));
      const data = {...fresh, capabilities: caps, version: ver,
        ...(printedView ? {query: {view: {id: printedView, type: 'table'}, page: 1, per_page: per}} : {}),
        ...(layer && q.get('falayer') === '1' ? {preferences: srv.layer?.[who]?.[id] ?? {revision: 'r0'}} : {})};
      parts.push(`<script type="application/json" data-sf-settings>${JSON.stringify({'first-answer': data})}</script>`);
    }
    return parts.join('\n');
  };
  const list = (id) => `<section class="page-section" style="margin-block-end:32px">
<sf-view id="${id}" aria-label="${L[id].label}" heading="${L[id].label}" head="list" collection="${L[id].key}"${q.get('nokey') === '1' ? '' : ` preferences-key="${q.get('samekey') === '1' ? L.a.key : L[id].key}"`} size="1/2">
  ${island(id)}
  <sf-view-table slot="content" aria-label="${L[id].label}"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="${per}"></sf-pagination>
</sf-view></section>`;
  const cfg = {ids, caps, ver, layer, who, uh, named, by, pd: Number(q.get('pd') || 60), cd: Number(q.get('cd') || 0), per, pre: q.get('pre') === '1', deny: q.get('deny'), fail: q.get('fail')};
  const preload = uh && cfg.pre ? `<script type="application/json" data-sf-preferences>${JSON.stringify(srv.prefs?.[uh] ?? {})}</script>` : '';
  return `<!doctype html>
<html lang="${dir === 'rtl' ? 'ar' : 'ru'}" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r33', pluginListVersion: 'r33', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
${preload}
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main>
${ids.map(list).join('\n')}
</main>
<script>
(function(){
  var ST=${JSON.stringify(ST)}, COLS=${JSON.stringify(COLS)}, L=${JSON.stringify(L)}, CFG=${JSON.stringify(cfg)};
  var SRV=${JSON.stringify({layer: srv.layer ?? {}, gone, prefs: srv.prefs ?? {}})};
  var post=function(what){try{fetch('/srv',{method:'POST',body:JSON.stringify(what),keepalive:true}).catch(function(){})}catch(e){}};
  window.__intents=[]; window.__hostSaves=[];
  // A host's own per-person store of preferences (SF.Preferences.useHost), as Larena plugs one in.
  if(CFG.uh){
    var plug=function(){
      if(!(window.SF&&SF.Preferences)) return false;
      SF.Preferences.useHost({
        save:function(key,value){window.__hostSaves.push({op:'save',key:key,value:value});post({op:'pref',who:CFG.uh,key:key,value:value});return Promise.resolve()},
        remove:function(key){window.__hostSaves.push({op:'remove',key:key});post({op:'pref',who:CFG.uh,key:key,value:null});return Promise.resolve()},
        load:function(keys){var out={};keys.forEach(function(k){out[k]=(SRV.prefs[CFG.uh]||{})[k]===undefined?null:SRV.prefs[CFG.uh][k]});return Promise.resolve(out)}});
      if(!CFG.pre) SF.Preferences.preload(SRV.prefs[CFG.uh]||{});
      return true;
    };
    plug();
  }
  CFG.ids.forEach(function(id){
    var view=document.getElementById(id);
    var ROWS=[];for(var i=0;i<24;i++)ROWS.push({id:id+i,revision:'1',title:L[id].label+' №'+(2001+i),status:ST[i%3].value,client:'ООО «Ромашка» '+i});
    var VIEWS=L[id].views.filter(function(v){return SRV.gone.indexOf(id+':'+v.key)===-1});
    var DEFAULT=VIEWS[0].key;
    var OPEN=null;
    var rowsOf=function(key){return key==='urgent'?ROWS.slice(0,5):key==='paid'?ROWS.filter(function(r){return r.status==='paid'}):ROWS};
    var layerOf=function(){SRV.layer[CFG.who]=SRV.layer[CFG.who]||{};SRV.layer[CFG.who][id]=SRV.layer[CFG.who][id]||{revision:'r0'};return SRV.layer[CFG.who][id]};
    var firstAnswered=false;
    var port={version:CFG.ver,capabilities:CFG.caps,
      describe:function(){return {fields:[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}}],layouts:['table','cards','board'],permissions:{shared_settings:true}}},
      raise:function(intent,p){p=p||{};
        window.__intents.push({list:id,intent:intent,key:p.key||null,view:p.query&&p.query.view?p.query.view.id:null,prefs:p.preferences||null,t:Math.round(performance.now())});
        if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||CFG.per,page=+qy.page||1;
          if(qy.window&&qy.window.per_page){per=+qy.window.per_page;page=+qy.window.page||1}
          var asked=(qy.view&&qy.view.id)||DEFAULT;
          if(CFG.deny===id+':'+asked)return new Promise(function(done){setTimeout(function(){done({answer:'refused',reason:'forbidden',message:'Нет доступа к представлению',sequence:p.sequence})},CFG.pd)});
          if(!VIEWS.some(function(v){return v.key===asked}))return Promise.resolve({answer:'refused',reason:'view-missing',sequence:p.sequence});
          var shown=OPEN||asked;
          var rows=rowsOf(shown);
          var lanes=view.getAttribute('data-display')==='board'&&ST.map(function(s){var r=rows.filter(function(x){return x.status===s.value}).slice(0,6);return {value:s.value,label:s.label,records:r,total:8}});
          var data={columns:COLS,records:rows.slice((page-1)*per,page*per),total:rows.length,
            lanes:lanes||undefined,board:lanes?{order_field:''}:undefined,saved_views:VIEWS,
            view_config:{layouts:{cards:{card_fields:['status','client']},board:{lane_field:'status',card_fields:['client']}}},
            echo:{filters:qy.filters||{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:{id:OPEN||asked,type:(qy.view&&qy.view.type)||'table'}}};
          if(CFG.layer&&!firstAnswered){data.preferences=JSON.parse(JSON.stringify(layerOf()))}
          firstAnswered=true;
          return new Promise(function(done){setTimeout(function(){done({answer:'applied',sequence:p.sequence,data:data})},CFG.pd)})}
        if(intent==='view.open'){
          if(CFG.deny===id+':'+p.key)return new Promise(function(done){setTimeout(function(){done({answer:'refused',reason:'forbidden',message:'Нет доступа к представлению'})},CFG.pd)});
          if(CFG.fail===id+':'+p.key)return new Promise(function(done,no){setTimeout(function(){no(new Error('network'))},CFG.pd)});
          if(!VIEWS.some(function(v){return v.key===p.key}))return Promise.resolve({answer:'refused',reason:'view-missing'});
          OPEN=p.key;
          return new Promise(function(done){setTimeout(function(){done({answer:'applied',data:{saved_views:VIEWS}})},CFG.pd)})}
        if(intent==='preferences.save'&&CFG.layer){
          var l=layerOf();
          if(p.base_revision!==l.revision)return Promise.resolve({answer:'conflict',current_revision:l.revision});
          Object.assign(l,p.preferences||{});l.revision='r'+(parseInt(String(l.revision).slice(1),10)+1);
          post({op:'layer',who:CFG.who,list:id,value:l});
          return Promise.resolve({answer:'applied',data:{preferences:JSON.parse(JSON.stringify(l))}})}
        return Promise.resolve({answer:'applied'})}};
    window.__ports=window.__ports||{};window.__ports[id]=port;
    customElements.whenDefined('sf-view').then(function(){
      if(CFG.named&&CFG.by==='early'&&id===CFG.ids[0]){try{view.changeQuery({view:{id:CFG.named,type:'table'}},'page')}catch(e){window.__earlyError=String(e)}}
      setTimeout(function(){view.setHostPort(port);window.__connected=window.__connected||{};window.__connected[id]=Math.round(performance.now())},CFG.cd)});
  });
})();
</script></body></html>`;
}

// Recorded in every page before anything else: frames of each list (skeleton or drawn, the views
// button's name, the query's view, the kind, the rows drawn) and the layout shifts.
const INIT = () => {
  window.__frames = [];
  window.__cls = 0; window.__shifts = [];
  try {
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) { if (!entry.hadRecentInput) { window.__cls += entry.value; window.__shifts.push({v: Math.round(entry.value * 10000) / 10000, t: Math.round(entry.startTime)}); } } }).observe({type: 'layout-shift', buffered: true});
  } catch (error) { window.__clsError = String(error); }
  const last = {};
  const frame = () => {
    for (const view of document.querySelectorAll('sf-view')) {
      const id = view.id;
      if (!view.hasAttribute('data-state') && !view.hasAttribute('data-sf-awaiting')) continue;
      const node = view.querySelector('.sf-view-head-views');
      const label = node ? node.textContent.replace(/\s+/gu, ' ').trim() : '';
      const rows = view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id]').length;
      const lanes = view.querySelectorAll('.sf-view-board__lanes > *').length;
      const first = view.querySelector('sf-view-table :is(tbody tr, li)[data-row-id]');
      const said = [view.getAttribute('data-sf-awaiting') !== null ? 'skeleton' : 'drawn', view.getAttribute('data-state') || '-', label, view.query?.view?.id ?? '-', view.layoutKind ?? '-', `${rows}r${lanes}l`, Math.round(view.getBoundingClientRect().height)].join('|');
      if (last[id] !== said) { last[id] = said; window.__frames.push({list: id, t: Math.round(performance.now()), said}); }
      void first;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

const look = (page) => page.evaluate(() => {
  const of = (view) => {
    const id = view.id;
    const frames = window.__frames.filter((one) => one.list === id);
    const drawn = frames.filter((one) => one.said.startsWith('drawn'));
    // What a person could see change after the skeleton went: the rows count / kind sequence, and the views named.
    const seq = [];
    for (const one of drawn) { const p = one.said.split('|'); const key = `${p[4]}:${p[5]}`; if (p[1] === 'populated' && seq.at(-1) !== key) seq.push(key); }
    const labels = [];
    for (const one of drawn) { const l = one.said.split('|')[2]; if (l && labels.at(-1) !== l) labels.push(l); }
    return {
      label: view.querySelector('.sf-view-head-views')?.textContent.replace(/\s+/gu, ' ').trim() ?? null,
      id: view.query?.view?.id ?? null,
      display: view.layoutKind,
      rows: view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id]').length,
      lanes: view.querySelectorAll('.sf-view-board__lanes > *').length,
      opens: window.__intents.filter((one) => one.list === id && one.intent === 'view.open').map((one) => one.key),
      asked: window.__intents.filter((one) => one.list === id && one.intent === 'query.change').map((one) => one.view),
      saves: window.__intents.filter((one) => one.list === id && one.intent === 'preferences.save').map((one) => one.prefs),
      state: view.getAttribute('data-state'),
      awaiting: view.getAttribute('data-sf-awaiting') !== null,
      drawnSeq: seq, labels, frames: frames.map((one) => `${one.t}:${one.said}`),
      connected: window.__connected?.[id] ?? null,
    };
  };
  const out = {lists: {}, kept: {}, toasts: document.querySelectorAll('sf-toast, .sf-toast').length, cls: Math.round(window.__cls * 10000) / 10000, shifts: window.__shifts,
    hostSaves: window.__hostSaves, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth};
  for (const view of document.querySelectorAll('sf-view')) out.lists[view.id] = of(view);
  try { for (let i = 0; i < localStorage.length; i += 1) { const key = localStorage.key(i); if (key.startsWith('sf-pref:')) out.kept[key.slice(8)] = JSON.parse(localStorage.getItem(key)); } } catch (error) { out.keptError = String(error).slice(0, 120); }
  return out;
});

const settled = async (page, {timeout = 30000, wait = 1200} = {}) => {
  await page.waitForFunction(() => [...document.querySelectorAll('sf-view')].every((view) => view.getAttribute('data-sf-awaiting') === null
    && view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id], .sf-view-board__lanes > *').length > 0), null, {timeout});
  await page.waitForTimeout(wait);
};
const press = async (page, locator, phone) => {
  await locator.scrollIntoViewIfNeeded({timeout: 8000});
  const box = await locator.boundingBox();
  if (!box) throw new Error('nothing to press');
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
};
const pick = async (page, id, text, phone) => {
  const zone = await page.evaluate((list) => { const node = document.querySelector(`#${list} .sf-view-head-zone`); return Boolean(node && !node.hidden && node.getClientRects().length); }, id);
  if (!zone) await press(page, page.locator(`#${id} sf-button-icon.sf-view-head-zone-toggle button`).filter({visible: true}).first(), phone);
  await press(page, page.locator(`#${id} .sf-view-head-views button`).filter({visible: true}).first(), phone);
  await press(page, page.locator('[role^=menuitem]', {hasText: text}).filter({visible: true}).first(), phone);
  await page.waitForTimeout(800);
};


const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];
const U = (query = '') => `http://probe.test/${query ? `?${query}` : ''}`;

// A browser profile: its own storage; srv is the «server», shared by the
// profiles of one scenario.
const profile = async (srv, {width = 1440, theme = 'light'} = {}) => {
  const phone = width < 768;
  const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
  srv.layer ??= {}; srv.prefs ??= {}; srv.gone ??= [];
  await context.route('http://probe.test/**', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = decodeURIComponent(url.pathname);
    if (path === '/srv') {
      try {
        const said = JSON.parse(request.postData() || '{}');
        if (said.op === 'layer') { srv.layer[said.who] ??= {}; srv.layer[said.who][said.list] = said.value; }
        if (said.op === 'pref') { srv.prefs[said.who] ??= {}; if (said.value === null) delete srv.prefs[said.who][said.key]; else srv.prefs[said.who][said.key] = said.value; }
      } catch { /* not JSON */ }
      return route.fulfill({status: 204, body: ''});
    }
    if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', headers: {'cache-control': 'no-store'}, body: pageHtml(url, srv)});
    const target = fileOf(path);
    if (!target) return route.fulfill({status: 404, body: ''});
    const type = TYPES[extname(target)] ?? 'application/octet-stream';
    return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
  });
  await context.addInitScript(INIT);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message.slice(0, 300)}`));
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  return {context, page, errors, phone};
};

const run = async (name, conf, body) => {
  if (ONLY && !ONLY.includes(name.split(':')[0])) return;
  const entry = {name, ...conf, steps: {}};
  const want = (cond, text) => { if (!cond) failures.push({name, ...conf, said: text}); };
  const srv = {};
  const opened = [];
  const open = async () => { const one = await profile(srv, conf); opened.push(one); return one; };
  const step = async (page, label, extra = {}) => {
    const seen = await look(page);
    entry.steps[label] = {...extra, kept: seen.kept, toasts: seen.toasts, cls: seen.cls, a: seen.lists.a};
    return {...seen.lists.a, toasts: seen.toasts, stored: seen.kept[`sf-table/${LISTS.a.key}`] ?? null};
  };
  try {
    await body({open, step, want, srv});
    const errors = opened.flatMap((one) => one.errors);
    entry.errors = errors;
    want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
  } catch (error) {
    failures.push({name, ...conf, said: `probe error: ${error.message.split('\n')[0]}`});
  }
  results.push(entry);
  for (const one of opened) await one.context.close();
};
const names = (seen, text) => new RegExp(text, 'u').test(seen.label ?? '');
const shown = (seen) => `${seen.label} (${seen.id}), ${seen.rows} rows, ${seen.state}, opens [${seen.opens}], drawn ${seen.drawnSeq.join('>')}, toasts ${seen.toasts}`;
const erred = (seen) => seen.frames.some((frame) => frame.includes('|error|'));
const SIZES = [{width: 1440, theme: 'light'}, {width: 390, theme: 'dark'}];

try {
  // R1: the kept view and the table's own look under one key.
  for (const item of ['Линии между столбцами', 'Текст в одну строку']) {
    await run(`look:${item}`, {width: 1440, theme: 'light'}, async ({open, step, want}) => {
      const {page, phone} = await open();
      const field = item === 'Линии между столбцами' ? 'lines' : 'singleLine';
      await page.goto(U('lists=a')); await settled(page);
      await pick(page, 'a', 'Срочные', phone);
      const picked = await step(page, 'picked');
      want(picked.stored?.lastView === 'urgent' && picked.stored?.view === undefined, `the view is kept in its own field: ${JSON.stringify(picked.stored)}`);
      await press(page, page.locator('#a .sf-view-head-zone button', {hasText: 'Вид'}).filter({visible: true}).first(), phone);
      await press(page, page.locator('[role=menuitemcheckbox]', {hasText: item}).filter({visible: true}).first(), phone);
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      const save = page.locator('#a .sf-view-head-zone button', {hasText: 'Сохранить'}).filter({visible: true}).first();
      want(await save.count() === 1, 'a changed look offers «Сохранить»');
      if (await save.count()) { await press(page, save, phone); await page.waitForTimeout(600); }
      const tableView = () => page.evaluate(() => document.querySelector('#a sf-view-table').tableView);
      const saved = await step(page, 'look-saved', {tableView: await tableView()});
      const sound = (stored, look) => stored?.lastView === 'urgent' && stored.view && typeof stored.view === 'object' && !Object.keys(stored.view).some((key) => /^\d+$/u.test(key))
        && look && look[field] === true && !Object.keys(look).some((key) => /^\d+$/u.test(key));
      want(sound(saved.stored, await tableView()), `after «Сохранить» the look and the kept view stand side by side: ${JSON.stringify(saved.stored)} / ${JSON.stringify(await tableView())}`);
      for (let load = 1; load <= LOADS; load += 1) {
        await page.reload(); await settled(page);
        const seen = await step(page, `reload-${load}`, {tableView: await tableView()});
        want(names(seen, 'Срочные') && seen.id === 'urgent' && seen.rows === 5, `reload ${load}: the kept view reopens after the look was saved: ${shown(seen)}`);
        want(sound(seen.stored, await tableView()), `reload ${load}: the look is kept too: ${JSON.stringify(seen.stored)} / ${JSON.stringify(await tableView())}`);
      }
    });
  }

  // R2, R3: a printed first answer, the port connected 800 ms later.
  for (const conf of SIZES) for (const kind of ['same', 'diff']) {
    for (const [name, base, printed] of [
      ['layer-printed', 'layer=1&lists=a', '&falayer=1'],
      ['printed:layer', 'layer=1&lists=a', ''],
      ['printed:browser', 'layer=0&lists=a', '']]) {
      await run(`${name}:${kind}`, conf, async ({open, step, want}) => {
        const {page, phone} = await open();
        const theme = `theme=${conf.theme}&`;
        await page.goto(U(theme + base)); await settled(page);
        await pick(page, 'a', 'Срочные', phone); await step(page, 'picked');
        for (let load = 1; load <= LOADS; load += 1) {
          await page.goto(U(`${theme}${base}&fa=1${printed}&declare=1&cd=800&pd=300${kind === 'diff' ? '&fadiff=1' : ''}`));
          await settled(page, {wait: 3000});
          const seen = await step(page, `load-${load}`);
          want(names(seen, 'Срочные') && seen.id === 'urgent' && seen.rows === 5, `load ${load}: the kept view opens after the port connects: ${shown(seen)}`);
          // The first load is a new history entry: the kept view opens by
          // view.open. Loads 2 and 3 go to the same address, which the
          // browser treats as a reload of that entry (view 1.26.1): the
          // entry's own state already names «Срочные», so the list asks it
          // in its query and no view.open is needed; never another view.
          want(load === 1 ? seen.opens.join() === 'urgent' : ['urgent', ''].includes(seen.opens.join()), `load ${load}: one view.open, or none on the same entry: [${seen.opens}]`);
          want(!erred(seen), `load ${load}: the list never stands in its error state: ${seen.frames.filter((frame) => frame.includes('|error|')).join(' ; ')}`);
          want(seen.drawnSeq.length <= 2, `load ${load}: at most one visible switch, from the printed view to the kept one: ${seen.drawnSeq.join('>')}`);
          want(seen.toasts === 0, `load ${load}: nothing is said: ${seen.toasts} toasts`);
        }
      });
    }
  }

  // R4 (C464): the person's last view wins over a view the page names.
  for (const layer of ['0', '1']) for (const by of ['declared', 'early', 'printed']) {
    await run(`named:${layer === '1' ? 'layer' : 'browser'}:${by}`, {width: 1440, theme: 'light'}, async ({open, step, want}) => {
      const {page, phone} = await open();
      const base = `lists=a&layer=${layer}`;
      const fa = by === 'printed' ? '&fa=1&declare=1' : '';
      await page.goto(U(base)); await settled(page);
      await pick(page, 'a', 'Срочные', phone); await step(page, 'picked');
      for (const named of ['all', 'paid']) {
        for (let load = 1; load <= (named === 'all' ? LOADS : 1); load += 1) {
          await page.goto(U(`${base}&named=${named}&by=${by}${fa}`)); await settled(page, {wait: 2000});
          const seen = await step(page, `page-names-${named}-${load}`);
          want(names(seen, 'Срочные') && seen.id === 'urgent' && seen.rows === 5, `the page names «${named}», load ${load}: the person's last view opens: ${shown(seen)}`);
          want(seen.toasts === 0, `the page names «${named}», load ${load}: nothing is said`);
        }
      }
      await page.goto(U(`${base}&named=urgent&by=${by}${fa}`)); await settled(page, {wait: 2000});
      const same = await step(page, 'page-names-urgent');
      want(names(same, 'Срочные') && same.rows === 5 && same.drawnSeq.length === 1, `the page names the kept view itself: shown at once, no switch: ${shown(same)}`);
    });
  }

  // R5: a kept view the host lists and will not open.
  for (const layer of ['0', '1']) for (const kind of ['deny', 'fail']) {
    await run(`${kind}:${layer === '1' ? 'layer' : 'browser'}`, {width: 1440, theme: 'light'}, async ({open, step, want, srv}) => {
      const {page, phone} = await open();
      const base = `lists=a&layer=${layer}`;
      await page.goto(U(base)); await settled(page);
      await pick(page, 'a', 'Срочные', phone); await step(page, 'picked');
      for (let load = 1; load <= LOADS; load += 1) {
        await page.goto(U(`${base}&${kind}=a:urgent`)); await settled(page, {wait: 2000});
        const seen = await step(page, `${kind}-load-${load}`, {layer: JSON.parse(JSON.stringify(srv.layer))});
        want(names(seen, 'Все заказы') && seen.rows === 10 && seen.state === 'populated', `load ${load}: the default view, named as such: ${shown(seen)}`);
        want(seen.toasts === 0, `load ${load}: nothing is said: ${seen.toasts} toasts`);
        want(seen.labels.every((label) => !/Срочные/u.test(label)), `load ${load}: the head never names the view refused: ${seen.labels.join('>')}`);
        want(seen.opens.join() === (load === 1 ? 'urgent' : ''), `load ${load}: asked once, not again on the next load: [${seen.opens}]`);
        want(seen.stored?.lastView !== 'urgent', `load ${load}: the browser no longer keeps it: ${JSON.stringify(seen.stored)}`);
        if (layer === '1') want((srv.layer.ann?.a?.view ?? null) === null, `load ${load}: the layer no longer names it: ${JSON.stringify(srv.layer.ann?.a)}`);
      }
      await pick(page, 'a', 'Оплаченные', phone);
      const paid = await step(page, 'then-picks-paid');
      want(names(paid, 'Оплаченные') && paid.rows === 8 && paid.toasts === 0, `the person picks another view after that: ${shown(paid)}`);
      await page.goto(U(base)); await settled(page);
      const again = await step(page, 'next-visit');
      want(names(again, 'Оплаченные') && again.rows === 8, `and it is the one kept: ${shown(again)}`);
    });
  }

  // C464: per browser where the host has no store; a host store wins.
  await run('people:no-store', {width: 1440, theme: 'light'}, async ({open, step, want}) => {
    const ann = await open();
    await ann.page.goto(U('lists=a&who=ann')); await settled(ann.page);
    await pick(ann.page, 'a', 'Срочные', ann.phone); await step(ann.page, 'ann-picked');
    const bob = await open();
    await bob.page.goto(U('lists=a&who=bob')); await settled(bob.page);
    const other = await step(bob.page, 'bob-own-browser');
    want(names(other, 'Все заказы') && other.opens.length === 0, `another browser profile starts on the default view: ${shown(other)}`);
    await pick(bob.page, 'a', 'Оплаченные', bob.phone);
    for (let load = 1; load <= LOADS; load += 1) {
      await ann.page.reload(); await settled(ann.page); await bob.page.reload(); await settled(bob.page);
      const hers = await step(ann.page, `ann-reload-${load}`); const his = await step(bob.page, `bob-reload-${load}`);
      want(names(hers, 'Срочные') && names(his, 'Оплаченные'), `reload ${load}: each browser keeps its own: ${hers.label} / ${his.label}`);
    }
    await ann.page.goto(U('lists=a&who=bob')); await settled(ann.page);
    const shared = await step(ann.page, 'bob-in-ann-browser');
    want(names(shared, 'Срочные'), `one browser profile, no host store: the view is the browser's, shared: ${shown(shared)}`);
  });
  await run('people:host-store', {width: 1440, theme: 'light'}, async ({open, step, want, srv}) => {
    const ann = await open();
    await ann.page.goto(U('lists=a&uh=ann&pre=1')); await settled(ann.page);
    await pick(ann.page, 'a', 'Срочные', ann.phone); await ann.page.waitForTimeout(900);
    await step(ann.page, 'ann-picked', {store: JSON.parse(JSON.stringify(srv.prefs))});
    want(srv.prefs.ann?.[`sf-table/${LISTS.a.key}`]?.lastView === 'urgent', `the host's store holds the person's view: ${JSON.stringify(srv.prefs.ann)}`);
    const clean = await open();
    await clean.page.goto(U('lists=a&uh=ann&pre=1')); await settled(clean.page);
    const hers = await step(clean.page, 'ann-other-browser');
    want(names(hers, 'Срочные') && hers.rows === 5, `the person's view follows them to another browser: ${shown(hers)}`);
    await clean.page.goto(U('lists=a&uh=bob&pre=1')); await settled(clean.page);
    await pick(clean.page, 'a', 'Оплаченные', clean.phone); await clean.page.waitForTimeout(900);
    await clean.page.goto(U('lists=a&uh=ann&pre=1')); await settled(clean.page);
    const back = await step(clean.page, 'ann-after-bob-in-that-browser');
    want(names(back, 'Срочные'), `the host store wins over the browser's copy: ${shown(back)}`);
  });
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'view-last-view-returns', result: failures.length ? 'VIEW_LAST_VIEW_RETURNS_FAIL' : 'VIEW_LAST_VIEW_RETURNS_OK',
  runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
