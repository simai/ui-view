#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output [/absolute/prefix/of/pictures]
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The kind a list opens in, while its default view is kept as cards or as a
// board (acceptance of 1.30.1, results/first-press/default-kind.mjs; the page
// and its «server» are those of view-last-view-returns). Chromium, 1440 light
// and 390 dark, three loads each, the port 300 ms after a printed answer:
// - asked, unnamed: nothing printed; the host names the view, or does not;
// - printed: the first answer printed as a table, the port answers the same;
// - changed: the same, one row has changed since;
// - noview: the page prints its query too, with no view in it;
// - named: that query names the kind «table»: it stays a table;
// - kept, keptchanged: the person opened another view last: it opens, and
//   the kind kept for the default one is never on screen.
// Every frame is looked at: after the list is drawn its kind changes once at
// most, and never back. The layout shifts are written down for each load (the
// printed table gives way to another kind, so no bound is set on them here).
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const PICTURES = process.argv[3] ?? null;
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
  const L = JSON.parse(JSON.stringify(LISTS)); L.a.views[0].settings.layout = q.get('kind');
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
        ...(q.get('query') ? {query: {...(q.get('query') === 'named' ? {view: {id: 'all', type: 'table'}} : {}), page: 1, per_page: per}} : {}),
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
  const cfg = {anon: q.get('anon') === '1', ids, caps, ver, layer, who, uh, named, by, pd: Number(q.get('pd') || 60), cd: Number(q.get('cd') || 0), per, pre: q.get('pre') === '1', deny: q.get('deny'), fail: q.get('fail')};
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
            echo:{filters:qy.filters||{},search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,view:CFG.anon?undefined:{id:OPEN||asked,type:(qy.view&&qy.view.type)||'table'}}};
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
    const kinds = [];
    for (const one of drawn) { const k = one.said.split('|')[4]; if (k !== '-' && kinds.at(-1) !== k) kinds.push(k); }
    const labels = [];
    for (const one of drawn) { const l = one.said.split('|')[2]; if (l && labels.at(-1) !== l) labels.push(l); }
    return {
      label: view.querySelector('.sf-view-head-views')?.textContent.replace(/\s+/gu, ' ').trim() ?? null,
      id: view.query?.view?.id ?? null,
      display: view.layoutKind,
      rows: view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id]').length,
      cards: [...view.querySelectorAll('.sf-view-cards__card')].filter((x) => x.getClientRects().length).length, records: (view.records || []).length,
      lanes: view.querySelectorAll('.sf-view-board__lanes > *').length,
      opens: window.__intents.filter((one) => one.list === id && one.intent === 'view.open').map((one) => one.key),
      asked: window.__intents.filter((one) => one.list === id && one.intent === 'query.change').map((one) => one.view),
      saves: window.__intents.filter((one) => one.list === id && one.intent === 'preferences.save').map((one) => one.prefs),
      state: view.getAttribute('data-state'),
      awaiting: view.getAttribute('data-sf-awaiting') !== null,
      drawnSeq: seq, kinds, labels, frames: frames.map((one) => `${one.t}:${one.said}`),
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
    && view.querySelectorAll('sf-view-table :is(tbody tr, li)[data-row-id], .sf-view-board__lanes > *, .sf-view-cards__card').length > 0), null, {timeout});
  await page.waitForTimeout(wait);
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
  const entry = {name, ...conf, steps: {}};
  const want = (cond, text) => { if (!cond) failures.push({name, ...conf, said: text}); };
  const srv = {};
  const opened = [];
  const open = async () => { const one = await profile(srv, conf); opened.push(one); return one; };
  try {
    await body({open, want, entry});
    const errors = opened.flatMap((one) => one.errors);
    entry.errors = errors;
    want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
  } catch (error) {
    failures.push({name, ...conf, said: `probe error: ${error.message.split('\n')[0]}`});
  }
  results.push(entry);
  for (const one of opened) await one.context.close();
};
const SIZES = [{width: 1440, theme: 'light'}, {width: 390, theme: 'dark'}];

const PRINTED = '&fa=1&declare=1&cd=300';
const SCENES = {
  asked: {ask: ''}, unnamed: {ask: '&anon=1'},
  printed: {ask: PRINTED, kinds: 2}, changed: {ask: `${PRINTED}&fadiff=1`, kinds: 2},
  noview: {ask: `${PRINTED}&query=plain`, kinds: 2}, named: {ask: `${PRINTED}&query=named`, opens: 'table'},
  kept: {ask: PRINTED, opens: 'table', kept: 'urgent'}, keptchanged: {ask: `${PRINTED}&fadiff=1`, opens: 'table', kept: 'urgent'},
};

try {
  for (const conf of SIZES) for (const kind of ['cards', 'board']) for (const [how, scene] of Object.entries(SCENES))
    await run(`${kind}:${how}`, conf, async ({open, want, entry}) => {
      for (let load = 1; load <= LOADS; load += 1) {
        const {page} = await open();
        // What the browser keeps of the person's last view.
        if (scene.kept) await page.addInitScript(([key, view]) => { localStorage.setItem(key, JSON.stringify({v: 1, lastView: view})); }, [`sf-pref:sf-table/${LISTS.a.key}`, scene.kept]);
        await page.goto(U(`lists=a&theme=${conf.theme}&kind=${kind}${scene.ask}`));
        await settled(page, {timeout: 8000}).catch(() => {});
        const all = await look(page);
        const a = all.lists.a;
        const opens = scene.opens ?? kind;
        const drawn = {table: a.rows, cards: a.cards, board: a.lanes}[opens];
        entry.steps[`load${load}`] = {kinds: a.kinds, drawn: a.drawnSeq, id: a.id, label: a.label, asked: a.asked, cls: all.cls, shifts: all.shifts, frames: a.frames};
        want(a.display === opens && a.state === 'populated' && drawn > 0 && !a.awaiting, `load ${load}: drawn as ${opens}: ${a.display} ${a.state} ${drawn}`);
        want(JSON.stringify(a.kinds) === JSON.stringify(scene.kinds === 2 ? ['table', opens] : [opens]), `load ${load}: the kinds on screen one after another: ${a.kinds.join(' > ')}`);
        if (scene.kept) want(a.id === scene.kept && a.rows === 5, `load ${load}: the view opened last: ${a.id}, ${a.rows} rows`);
        want(all.overflow <= 0, `load ${load}: the page is wider than the window by ${all.overflow}`);
        if (PICTURES && load === 1) await page.screenshot({path: `${PICTURES}-${kind}-${how}-${conf.width}.png`});
      }
    });
} finally {
  await browser.close();
}
const expected = SIZES.length * 2 * Object.keys(SCENES).length;
if (results.length !== expected) failures.push({said: `${results.length} scenes of ${expected}`});
console.log(JSON.stringify({probe: 'view-opening-kind', result: failures.length ? 'VIEW_OPENING_KIND_FAIL' : 'VIEW_OPENING_KIND_OK', scenes: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
