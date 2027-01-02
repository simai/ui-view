#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// 2026-12-23, the desk's return of the save guard (sf-view 1.53.8): the open
// saved filter is kept as it was opened -- fields, conditions, revision --
// «Сохранить» compares with it and sends its revision; a view is written only
// when it is the one the host gave. The host keeps filters and views with
// revisions, over a reload too, and answers a conflict. By real presses in
// the list head; the page's own query and the other tab are the page's code.
// - tab: another tab changed the open filter, here only a search was typed;
// - tab-own: the same, then the person's change: a conflict, and a press after
//   it writes at the revision the host named;
// - blank: listed empty for lack of a right, opened after the right came: it
//   opens with its contents;
// - denied: listed empty and refused when opened, as Larena does: said, no write;
// - empty, fields: a filter with no conditions, with fields alone, and a
//   condition added to it by its owner: written;
// - norev-own: a host without revisions: the conflict is said by the view, the
//   next press writes;
// - view-over: a view that hides a field of the open filter;
// - gone, gone-kind, gone-refused: the open view was deleted elsewhere, then a
//   search, a change of the kind, a view that would not open;
// - view-tab, view-tab-own, view-tab-density: another tab changed the open view;
// - pages, pages-view: two real pages on one host, both by presses;
// - page, scope: a condition the page, the host added;
// - reload, undo: changed, then a reload or «Вернуть» with one failed answer;
// - own, shared, menu, cards, twice, moved: a filter opened well is written;
// - view-own, view-shared, view-cards: and a view.
// 1440 and 390 light, three loads; 768 light and 1440, 390 dark, one; the
// console clean in every load. ONLY=a,b runs the named scenes.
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

const PAGE = (theme, mode) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Сотрудники" heading="Сотрудники" head="list" collection="people" size="1/2">
  <sf-view-table slot="content" aria-label="Сотрудники"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main><div id="other"></div>
<script>
(function(){
  var copy=function(v){return v===undefined?undefined:JSON.parse(JSON.stringify(v))};
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'},{key:'owner',label:'Владелец',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'},{key:'day',label:'День',property_type:'date'}];
  var ROWS=[1,2,3,4,5,6].map(function(i){return {id:'p'+i,revision:'1',actions:['view'],title:'Сотрудник '+i,status:ST[i%2].value,city:'Город '+i,day:new Date().toISOString().slice(0,10)}});
  var NEW={operator:'in',values:['new']},UFA={operator:'contains',value:'Уфа'},PAY={operator:'gt',value:'100'};
  var MODE=${JSON.stringify(mode)},store=MODE.pages?localStorage:sessionStorage;
  var kept=JSON.parse(store.getItem('host')||'null');
  if(kept&&MODE.pages){kept.log=[];kept.opened='all'}
  var S=window.S=kept||{mode:MODE,log:[],opened:'all',filters:[
    {id:'f-new',name:'Новые',kind:'own',mine:true,revision:1,fields:['status','city'],filters:{status:NEW}},
    {id:'f-ufa',name:'Новые из Уфы',kind:'own',mine:true,revision:1,fields:['status','city'],filters:{status:NEW,city:UFA}},
    {id:'f-empty',name:'Пустой',kind:'own',mine:true,revision:1,fields:[],filters:{}},
    {id:'f-fields',name:'Только поля',kind:'own',mine:true,revision:1,fields:['city'],filters:{}},
    {id:'f-mix',name:'Новые с окладом',kind:'shared',shared:true,mine:true,revision:1,fields:['status','city','salary'],filters:{status:NEW,salary:PAY}}],
   views:[{key:'all',label:'Все',level:'shared',revision:1,settings:{filter_fields:['status','city']},layout:{columns:COLS}},
    {key:'team',label:'Команда',level:'shared',revision:1,settings:{filter_fields:['status','owner']},layout:{columns:COLS.slice(0,3)}},
    {key:'mine',label:'Мой вид',level:'personal',revision:1,settings:{filter_fields:['status']},layout:{columns:COLS.slice(0,2)}}]};
  var keep=window.keep=function(){store.setItem('host',JSON.stringify(S))};
  // Two pages, one host: what the other page wrote is there at every call.
  var meet=function(){if(!MODE.pages)return;var now=JSON.parse(store.getItem('host')||'null');if(now){S.filters=now.filters;S.views=now.views}};
  var say=function(a){keep();return Promise.resolve(copy(a))};
  var listed=function(){return copy(S.filters).map(function(f){if(f.id===S.mode.blank){f.fields=[];f.filters={}}if(S.mode.norev)delete f.revision;return f})};
  var port={version:'1.18.0',capabilities:['row-actions','saved-filters','saved-views','shared-saved-views'],
    describe:function(){return {fields:FIELDS,layouts:['table','cards'],permissions:{share_views:true,share_filters:true}}},
    raise:function(intent,p){meet();p=copy(p||{});S.log.push({intent:intent,payload:p});
      if(intent==='query.change'){var q=p.query||{};
        if(S.mode.down>0){S.mode.down-=1;return say({answer:'unavailable'})}
        if(S.mode.blank&&q.saved_filter===S.mode.blank)return say({answer:'refused',reason:'filter_denied',message:'Фильтр использует поля, которые вам недоступны',sequence:p.sequence});
        var view=S.views.find(function(v){return v.key===((q.view&&q.view.id)||S.opened)});
        var filters=Object.assign({},q.filters||{},S.mode.scope||{});
        return say({answer:'applied',sequence:p.sequence,data:{columns:view?view.layout.columns:COLS,records:ROWS,total:6,saved_filters:listed(),saved_views:S.views,
          echo:{filters_chosen:q.filters_chosen||(view&&view.settings.filter_fields)||[],filters:filters,saved_filter:q.saved_filter===undefined?null:q.saved_filter,search:q.search||'',sort:q.sort||[],page:1,per_page:8}}})}
      if(intent==='view.open'){if(!S.views.some(function(v){return v.key===p.key}))return say({answer:'refused',reason:'view-missing',message:'Вида больше нет'});S.opened=p.key;return say({answer:'applied'})}
      if(/^view\\.save/.test(intent)){var v=S.views.find(function(x){return x.key===p.key});if(v&&String(p.revision)!==String(v.revision))return say({answer:'conflict',reason:'revision',current_revision:v.revision});if(v){v.settings=p.settings;v.layout=p.layout;v.revision+=1}return say({answer:'applied',data:{saved_views:S.views}})}
      if(intent==='filter.update'){var f=S.filters.find(function(x){return x.id===p.id});
        if(!S.mode.norev&&String(p.revision)!==String(f.revision))return say({answer:'conflict',reason:'revision',current_revision:f.revision});
        f.fields=p.fields;f.filters=p.filters;f.revision+=1;return say({answer:'applied',data:{saved_filters:listed()}})}
      return say({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){var v=document.getElementById('v'),t=v.querySelector('sf-view-table');t.setFilterFields&&t.setFilterFields(FIELDS);v.setHostPort(port)});
})();
</script></body></html>`;

const NEW = {operator: 'in', values: ['new']}, UFA = {operator: 'contains', value: 'Уфа'}, PAY = {operator: 'gt', value: '100'};
const text = (value) => JSON.stringify(value, (key, item) => (item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1))) : item));
const otherTab = (id) => { const one = window.S.filters.find((item) => item.id === id); one.filters = {status: {operator: 'in', values: ['work']}, city: {operator: 'contains', value: 'Казань'}}; one.revision = 7; window.keep(); };
const otherView = (key) => { const one = window.S.views.find((item) => item.key === key); one.settings = {...one.settings, filter_fields: ['city']}; one.layout = {columns: one.layout.columns.slice(0, 1)}; one.revision = 7; window.keep(); };
const gone = (key) => { window.S.views = window.S.views.filter((item) => item.key !== key); window.S.opened = 'all'; window.keep(); };
const set = (id, fields, filters, revision = 1) => ({id, fields, filters, revision});
// Each scene: the walk, then the writes the host must have got.
const SCENES = {
  tab: {walk: async (u) => { await u.pick('Новые'); await u.page.evaluate(otherTab, 'f-new'); await u.search(); await u.noSave('only another tab changed it'); }},
  'tab-own': {walk: async (u) => { await u.pick('Новые'); await u.page.evaluate(otherTab, 'f-new'); await u.drop('city'); await u.save('its own change'); await u.toasts(); await u.save('again, after the conflict'); },
    updates: [set('f-new', ['status'], {status: NEW}, 1), set('f-new', ['status'], {status: NEW}, 7)]},
  blank: {mode: {blank: 'f-ufa'}, walk: async (u) => { await u.mode({blank: null}); await u.pick('Новые из Уфы'); await u.noSave('nothing changed'); await u.drop('city'); await u.save('opened with its contents'); },
    updates: [set('f-ufa', ['status'], {status: NEW})]},
  denied: {mode: {blank: 'f-ufa'}, walk: async (u) => { await u.pick('Новые из Уфы'); await u.said('Фильтр использует поля, которые вам недоступны'); await u.toasts(); await u.noSave('the filter was refused'); }},
  empty: {walk: async (u) => { await u.pick('Пустой'); await u.noSave('nothing changed'); await u.add('Город'); await u.condition('city', 'Уфа'); await u.save('a condition added to an empty filter'); },
    updates: [set('f-empty', ['city'], {city: UFA})]},
  fields: {walk: async (u) => { await u.pick('Только поля'); await u.condition('city', 'Уфа'); await u.save('a condition added to a filter of fields alone'); },
    updates: [set('f-fields', ['city'], {city: UFA})]},
  'norev-own': {mode: {norev: true}, walk: async (u) => { await u.pick('Новые'); await u.page.evaluate(otherTab, 'f-new'); await u.search(); await u.noSave('only another tab changed it'); await u.drop('city'); await u.save('its own change'); await u.said(null); await u.toasts(); check0(await u.writes(), u); await u.save('again, after it was said'); },
    updates: [{id: 'f-new', fields: ['status'], filters: {status: NEW}}]},
  'view-tab': {walk: async (u) => { await u.view('Команда'); await u.page.evaluate(otherView, 'team'); await u.search(); await u.noViewSave('only another tab changed the view'); }},
  'view-tab-own': {walk: async (u) => { await u.view('Команда'); await u.page.evaluate(otherView, 'team'); await u.drop('owner'); await u.viewSave('its own change'); await u.said(null); await u.toasts(); await u.viewSave('again, after the conflict'); },
    views: [['view.save_shared', 'team', ['title'], ['status'], 1], ['view.save_shared', 'team', ['title'], ['status'], 7]]},
  'view-tab-density': {walk: async (u) => { await u.view('Команда'); await u.page.evaluate(otherView, 'team'); await u.density(); await u.viewSave('denser rows'); await u.said(null); await u.toasts(); await u.viewSave('again, after the conflict'); },
    views: [['view.save_shared', 'team', ['title', 'status', 'city'], ['status', 'owner'], 1], ['view.save_shared', 'team', ['title', 'status', 'city'], ['status', 'owner'], 7]]},
  pages: {mode: {pages: true}, walk: async (u) => { await u.pick('Новые из Уфы'); const b = await u.second(); await b.pick('Новые из Уфы'); await b.drop('city'); await b.save('in the second page');
    u.check('the second page wrote it', text(await b.writes()) === text([set('f-ufa', ['status'], {status: NEW})]), await b.writes());
    await u.front(); await u.search(); await u.noSave('only the second page changed it'); await u.add('Владелец'); await u.save('its own change'); await u.said(null); await u.toasts(); await u.save('again, after the conflict'); },
    updates: [1, 2].map((revision) => set('f-ufa', ['status', 'city', 'owner'], {status: NEW, city: UFA}, revision))},
  'pages-view': {mode: {pages: true}, walk: async (u) => { await u.view('Команда'); const b = await u.second(); await b.view('Команда'); await b.drop('owner'); await b.viewSave('in the second page');
    await u.front(); await u.search(); await u.noViewSave('only the second page changed the view'); await u.drop('status'); await u.viewSave('its own change'); await u.said(null); await u.toasts(); await u.viewSave('again, after the conflict'); },
    views: [1, 2].map((revision) => ['view.save_shared', 'team', ['title', 'status', 'city'], ['owner'], revision])},
  'view-over': {walk: async (u) => { await u.pick('Новые из Уфы'); await u.view('Команда'); await u.save('under another view', false); },
    updates: [set('f-ufa', ['status', 'owner', 'city'], {status: NEW, city: UFA})], optional: true},
  gone: {walk: async (u) => { await u.view('Команда'); await u.page.evaluate(gone, 'team'); await u.search(); await u.noViewSave('the view is gone'); }},
  'gone-kind': {walk: async (u) => { await u.view('Команда'); await u.page.evaluate(gone, 'team'); await u.cards(); await u.noViewSave('the view is gone, another kind'); }},
  'gone-refused': {walk: async (u) => { await u.view('Команда'); await u.page.evaluate(gone, 'mine'); await u.view('Мой вид'); await u.toasts(); await u.noViewSave('a view that is gone did not open'); }},
  page: {walk: async (u) => { await u.pick('Новые'); await u.page.evaluate(() => { const v = document.getElementById('v'); v.changeQuery({filters: {...v.query.filters, site_id: {operator: 'eq', value: '5'}}}, 'page'); }); await u.wait(600); await u.noSave('only the page added a condition'); await u.drop('city'); await u.save('with a condition of the page'); },
    updates: [set('f-new', ['status'], {status: NEW})]},
  scope: {mode: {scope: {site_id: {operator: 'eq', value: '5'}}}, walk: async (u) => { await u.pick('Новые'); await u.noSave('only the host added a condition'); await u.drop('city'); await u.save('with a condition of the host'); },
    updates: [set('f-new', ['status'], {status: NEW})]},
  reload: {walk: async (u) => { await u.pick('Новые из Уфы'); await u.drop('city'); await u.mode({down: 1}); await u.page.reload(); await u.retry(); await u.save('after a reload and one failed answer'); },
    updates: [set('f-ufa', ['status'], {status: NEW})]},
  undo: {walk: async (u) => { await u.pick('Новые из Уфы'); await u.drop('city'); await u.pick('Новые'); await u.mode({down: 1}); await u.press('#v [data-filter-undo] button, #v button[data-filter-undo]'); await u.retry(); await u.save('after «Вернуть» and one failed answer'); },
    updates: [set('f-ufa', ['status'], {status: NEW})]},
  own: {walk: async (u) => { await u.pick('Новые'); await u.noSave('nothing changed'); await u.drop('city'); await u.save('an own filter'); await u.noSave('just written'); }, updates: [set('f-new', ['status'], {status: NEW})]},
  shared: {walk: async (u) => { await u.pick('Новые с окладом'); await u.drop('city'); await u.save('a shared filter'); }, updates: [set('f-mix', ['status', 'salary'], {status: NEW, salary: PAY})]},
  menu: {walk: async (u) => { await u.pick('Новые'); await u.drop('city'); await u.menuSave('f-new'); }, updates: [set('f-new', ['status'], {status: NEW})]},
  cards: {walk: async (u) => { await u.cards(); await u.pick('Новые'); await u.drop('city'); await u.save('in the cards'); }, updates: [set('f-new', ['status'], {status: NEW})]},
  twice: {walk: async (u) => { await u.pick('Новые из Уфы'); await u.drop('city'); await u.save('first'); await u.add('Владелец'); await u.save('second'); },
    updates: [set('f-ufa', ['status'], {status: NEW}, 1), set('f-ufa', ['status', 'owner'], {status: NEW}, 2)]},
  moved: {walk: async (u) => { await u.pick('Новые из Уфы'); await u.drop('city'); await u.page.evaluate(() => document.getElementById('other').append(document.getElementById('v'))); await u.wait(900); await u.save('the element moved in the page'); }, updates: [set('f-ufa', ['status'], {status: NEW})]},
  'view-own': {walk: async (u) => { await u.view('Мой вид'); await u.density(); await u.viewSave('an own view, denser rows'); }, views: [['view.save', 'mine', ['title', 'status'], ['status'], 1]]},
  'view-shared': {walk: async (u) => { await u.view('Команда'); await u.drop('owner'); await u.viewSave('a shared view'); await u.noViewSave('just written'); await u.density(); await u.viewSave('a second time'); }, views: [['view.save_shared', 'team', ['title', 'status', 'city'], ['status'], 1], ['view.save_shared', 'team', ['title', 'status', 'city'], ['status'], 2]]},
  'view-cards': {walk: async (u) => { await u.view('Команда'); await u.cards(); await u.viewSave('a shared view in the cards'); }, views: [['view.save_shared', 'team', ['title', 'status', 'city'], ['status', 'owner'], 1]]},
};
const check0 = (writes, u) => u.check('nothing is written before the conflict is said', writes.length === 0, writes);
const STANDS = [
  {width: 1440, theme: 'light', loads: 3},
  {width: 390, theme: 'light', loads: 3},
  {width: 768, theme: 'light', loads: 1},
  {width: 1440, theme: 'dark', loads: 1},
  {width: 390, theme: 'dark', loads: 1},
];
const SHOTS = process.env.PROBE_SHOTS;
const FORMER = ['select', 'change', 'changed'].map((name) => `[SIMAI Framework] sf-menu-context: event sf-context-menu-${name} was due to leave after 2027-01-01; write sf-menu-context-${name}. See contracts/changes/journal.json.`);
const said = new Map();
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const failures = [];
const results = [];
let checks = 0;
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const [name, scene] of Object.entries(SCENES)) for (const stand of STANDS) for (let load = 1; load <= stand.loads; load += 1) {
    if (only && !only.includes(name)) continue;
    if (process.env.STAND && process.env.STAND !== `${stand.width}-${stand.theme}-${load}`) continue;
    const at = `${name} ${stand.width} ${stand.theme} load ${load}`;
    const check = (what, ok, got = null) => { checks += 1; if (!ok) failures.push({scene: at, check: what, got}); };
    const phone = stand.width < 600;
    const context = await browser.newContext({viewport: {width: stand.width, height: stand.width < 768 ? 844 : 900}, colorScheme: stand.theme, hasTouch: stand.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(stand.theme, scene.mode ?? {})});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const errors = [];
    const uiOf = async (name) => {
    // The Framework's fault since 2 January 2027: sf-settings listens to the former names of its own menu, and the page is
    // warned of each. These three lines word for word, and only when the listener's code is that of sf-settings, are said
    // apart; any other line, or the same from anybody else, is a red.
    await context.addInitScript((lines) => {
      const warn = console.warn.bind(console);
      console.warn = (...words) => {
        const known = words.length === 1 && lines.includes(words[0]) && /\/smart\/settings\/js\/settings(\.min)?\.js/u.test(new Error().stack ?? '');
        if (known) console.info(`sf-settings: ${words[0]}`); else warn(...words);
      };
    }, FORMER);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'info' && message.text().startsWith('sf-settings: ') && FORMER.includes(message.text().slice(13))) { said.set(message.text(), (said.get(message.text()) ?? 0) + 1); return; }
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const shot = async (what) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `opened-${name}-${stand.width}-${stand.theme}-${what}.png`)}); };
    const wait = (ms) => page.waitForTimeout(ms);
    const seen = (css) => page.locator(css).filter({visible: true});
    const panel = seen('.sf-view-head-panel[data-kind="filter"]');
    const filterButton = page.locator(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first();
    const saveButton = seen('#v .sf-view-head-filter-update button, #v .sf-view-head-fields [data-filter-update] button, #v .sf-view-head-fields button[data-filter-update]');
    const viewButton = seen('#v .sf-view-head-changed button');
    const close = async () => { for (let n = 0; n < 4 && await seen('.sf-view-head-panel, [role="menuitem"]').count(); n += 1) { await page.keyboard.press('Escape'); await wait(350); } };
    const openWindow = async (tab) => { if (!await panel.count()) await filterButton.click(); await panel.first().waitFor(); await wait(400); if (tab) await panel.getByRole('tab', {name: tab}).click(); else if (await panel.getByRole('tab').count()) await panel.getByRole('tab').first().click(); await wait(200); };
    const zone = async () => { if (!await seen('#v [data-zone]').count()) { await seen('#v button[data-zone-toggle], #v [data-zone-toggle] button').first().click(); await wait(500); } };
    const ready = async () => { await filterButton.waitFor({state: 'visible', timeout: 20000}); await page.waitForFunction(() => document.querySelectorAll('#v [data-row-id]').length > 0); await page.evaluate(() => document.fonts.ready); await wait(500); };
    const press = async (css) => { await seen(css).first().click(); await wait(600); };
    const pressed = async (button, what, must) => { const on = await button.count() > 0 && await button.first().isEnabled(); if (must !== false) check(`«Сохранить»: ${what}`, on); if (on) { await button.first().click(); await wait(500); } };
    const ui = {page, wait, press, check,
      writes: () => page.evaluate(() => window.S.log.filter((one) => one.intent === 'filter.update').map((one) => one.payload)),
      front: () => page.bringToFront(), shot, ready,
      second: async () => { const other = await uiOf(`${name}-second`); await other.page.goto('http://probe.test/'); await other.ready(); return other; },
      said: async (words) => { const toast = seen('.sf-toast'); check(`it is said: ${words ?? 'a conflict'}`, words ? (await page.locator('body').innerText()).includes(words) : await toast.count() > 0, await toast.allInnerTexts()); await shot('said'); },
      condition: async (key, value) => { await press(`#v .sf-view-head-fields [data-field="${key}"] button, #v .sf-view-head-fields button[data-field="${key}"]`); await seen('.sf-view-head-panel input, .sf-filter-window input, [data-sf-filter-window] input').last().fill(value); await page.getByRole('button', {name: 'Применить'}).filter({visible: true}).last().click(); await wait(700); await close(); },
      mode: (patch) => page.evaluate((next) => { Object.assign(window.S.mode, next); window.keep(); }, patch),
      toasts: async () => { for (const one of await page.locator('.sf-toast .sf-button-close').all()) await one.click({timeout: 1000}).catch(() => {}); await wait(200); },
      pick: async (label) => { await openWindow(); await panel.getByText(label, {exact: true}).first().click(); await wait(700); await close(); },
      add: async (label) => { await openWindow('Поля'); await panel.getByText(label, {exact: true}).first().click(); await panel.getByRole('button', {name: 'Применить'}).click(); await wait(700); await close(); },
      drop: (key) => press(`#v .sf-view-head-fields [data-unchoose="${key}"] button, #v .sf-view-head-fields button[data-unchoose="${key}"]`),
      search: async () => { await seen('#v .sf-view-head input[type="search"], #v .sf-view-head-search input').first().fill('Со'); await wait(900); },
      retry: async () => { await page.getByRole('button', {name: 'Повторить'}).filter({visible: true}).first().waitFor({timeout: 20000}); await ui.toasts(); await page.getByRole('button', {name: 'Повторить'}).filter({visible: true}).first().click(); await wait(900); },
      view: async (label) => { await zone(); await seen('#v .sf-view-head-views button').first().click(); await wait(500); await page.getByRole('menuitem', {name: label, exact: true}).or(page.getByRole('menuitemradio', {name: label, exact: true})).filter({visible: true}).first().click(); await wait(900); },
      // The kind by its own control: the segment on a desktop, a menu on a phone or in a narrow strip.
      cards: async () => { await zone();
        const segment = seen('#v [data-zone] button[data-value="cards"], #v [data-zone] sf-segmented button:has-text("Карточки")');
        if (await segment.count()) await segment.first().click();
        else { await seen('#v [data-zone] [data-kind-menu] button, #v [data-zone] button[data-kind-menu]').first().click(); await wait(500); await page.getByRole('menuitemradio', {name: 'Карточки'}).or(page.getByRole('menuitem', {name: 'Карточки'})).filter({visible: true}).first().click(); }
        await wait(1100); check('the cards are on screen', await page.evaluate(() => document.getElementById('v').layoutKind) === 'cards'); },
      density: async () => { await zone(); await press('#v .sf-view-head-look button, #v button.sf-view-head-look');
        await page.getByText('Строки', {exact: true}).filter({visible: true}).first().click(); await wait(500);
        await page.getByText('Компактные', {exact: true}).filter({visible: true}).last().click(); await wait(500);
        for (let n = 0; n < 3; n += 1) { await page.keyboard.press('Escape'); await wait(300); } },
      save: (what, must) => pressed(saveButton, what, must),
      noSave: async (what) => { check(`no «Сохранить»: ${what}`, await saveButton.count() === 0); await shot('no-save'); await pressed(saveButton, what, false); },
      viewSave: async (what, must) => { await zone(); await pressed(viewButton, what, must); },
      noViewSave: async (what) => { await zone(); check(`no «Сохранить» of a view: ${what}`, await viewButton.count() === 0); await shot('no-save'); await pressed(viewButton, what, false); },
      menuSave: async (id) => { await openWindow(); await press(`button[data-saved-menu="${id}"], [data-saved-menu="${id}"] button`); const item = page.getByRole(phone ? 'button' : 'menuitem', {name: 'Обновить'}).filter({visible: true}).last(); const on = await item.isEnabled(); check('«Обновить» of the open filter', on); await shot('menu'); if (on) { await item.click(); await wait(500); } await close(); },
    };
    return ui;
    };
    const ui = await uiOf(name);
    const {page, shot} = ui;
    try {
      await page.goto('http://probe.test/');
      await ui.ready();
      await scene.walk(ui);
      await shot('end');
      const log = await page.evaluate(() => window.S.log);
      const updates = log.filter((one) => one.intent === 'filter.update').map((one) => one.payload);
      const views = log.filter((one) => /^view\.save/u.test(one.intent)).map(({intent, payload}) => [intent, payload.key, (payload.layout?.columns ?? []).map((column) => column.key), payload.settings?.filter_fields, payload.revision]);
      const right = (got, want) => text(got) === text(want ?? []) || (scene.optional && got.length === 0);
      check('what was written into filters', right(updates, scene.updates), updates);
      check('what was written into views', right(views, scene.views), views);
      results.push({scene: at, updates, views});
    } catch (error) { check('the walk stopped', false, String(error.message).split('\n').slice(0, 4).join(' ')); await shot('stopped'); }
    check('the console is clean', errors.length === 0, errors);
    await context.close();
  }
} finally {
  await browser.close();
}
if (!checks) failures.push({check: 'nothing was checked'});

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({checks, results, failures}, null, 1)}\n`);
for (const [line, times] of said) console.log(`KNOWN, a fault of the Framework since 2 January 2027, ${times} times: ${line}`);
console.log(JSON.stringify({probe: 'view-set-as-opened', scenes: results.length, checks, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
