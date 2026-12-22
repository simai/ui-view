#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The table's own toolbar (a list without head="list") has two states only
// (owner decision C404, register VL-09), read from the width the list has and
// not from the window: «Фильтр», the search, the layout switch and «Создать»
// on one row while the search keeps its text measure 44; else the search on a
// row of its own with the switch and «Создать» at its end, «Фильтр» and its
// chips below. Larena, 2026-12-22: with a record card docked at 1440 the list
// was 610 px wide, «Создать» fell under the search inside the end group and
// «Фильтр» stood centred between the two lines.
//
// The page loads the set through the SIMAI Framework loader. The list's box is
// swept from 360 to 1100 px at the windows 1440, 1024, 768 and 390 (as far as
// each window has room), with short, usual and long create words, with and
// without the switch, the create kinds and the actions menu, with chips, in
// both densities and right to left; then a real record card opens and closes
// beside the list. The first paint (the skeleton) holds the same rows.
//
// Below the least room (a 12rem search, the head's own floor, beside the
// other controls) the end group may still wrap: reported as "tight", and only
// allowed there.
//
// Environment: ENGINE=firefox|webkit, PROBE_JSON=<file> (every measure),
// PROBE_SHOTS=<folder>, PROBE_STEP=<px> (default 50).
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import * as playwright from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const engine = process.env.ENGINE ?? 'chromium';
const SHOTS = process.env.PROBE_SHOTS;
const STEP = Number(process.env.PROBE_STEP) || 50;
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
const WORDS = {short: 'Создать', usual: 'Новый клиент', long: 'Добавить организацию-партнёра'};
const PAGE = ({density = 'normal', dir = 'ltr', word = 'usual', layoutSwitch = false, extras = false, chips = 0, theme = 'light', card = false, table = false}) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}" data-sf-density="${density}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 't2', pluginListVersion: 't2', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}.page-main{${card ? 'margin-inline-start:312px' : ''}}#box{${card ? 'margin-inline:35px' : ''}}</style>
</head><body><main class="page-main"${card ? ' data-sf-drawer-dock-host' : ''}><div id="box">
<sf-view id="v" aria-label="Клиенты" row-open="row"${layoutSwitch ? ' layout-switch' : ''}${table ? ' layout="table"' : ''}>
  <script type="application/json" data-sf-port>{"port":"simai.dataview-port","version":"1.15.0","url":"/port","capabilities":["row-actions","create-record"]}</script>
  <sf-view-table slot="content" aria-label="Клиенты" create-text="${WORDS[word]}"></sf-view-table>
  <sf-pagination slot="pagination" page-size="20" current="1" total="0"></sf-pagination>
</sf-view></div></main>
${card ? '<sf-view-properties id="c" aria-label="Клиент" mode="auto" panel panel-label="Новый клиент" hidden></sf-view-properties>' : ''}
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'}];
  var FIELDS=['Состояние','Менеджер','Город','Канал','Оплата','Срочность'].map(function(n,i){return {key:'f'+i,label:n,propertyType:'choice',filter:{options:ST}}});
  var COLS=[{key:'title',label:'Название',role:'title'},{key:'mail',label:'Почта'},{key:'sites',label:'Сайтов'}];
  var ROWS=['Бета','Вега','Ромашка'].map(function(n,i){return {id:'c'+i,revision:'1',actions:['open'],title:n,mail:'office@example.test',sites:i}});
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  ${extras ? "table.createItems=[{id:'a',name:'Клиент'},{id:'b',name:'Папка'}];table.toolbarActions=[{id:'export',label:'Выгрузить'}];" : ''}
  window.connect=function(){return customElements.whenDefined('sf-view').then(function(){
    table.setFilterFields&&table.setFilterFields(FIELDS);
    view.setHostPort({version:'1.15.0',capabilities:['row-actions','create-record'],
      describe:function(){return {fields:FIELDS}},
      raise:function(intent,p){return Promise.resolve({answer:'applied',sequence:p&&p.sequence,data:{columns:COLS,records:ROWS,total:3,row_actions:[{id:'open',label:'Открыть'}],
        echo:{filters:{},search:'',sort:[],page:1,per_page:20}}})}});
  })};
  // The filter's chips, as the page's saved filter holds them.
  window.chips=function(){var tags={},values={};FIELDS.slice(0,${chips}).forEach(function(f){tags[f.key]={label:f.label,active:true,count:1};values[f.key]={operator:'in',values:['new']}});
    table.setTemplates({current:{key:'current',label:'Мои',selected:true,data:{tags:tags,values:values}}})};
  var card=document.getElementById('c');
  if(card){
    var rec={record_id:'r1',collection:'clients',revision:'1',label:'Новый клиент',title:'Новый клиент',address:'#/r1',actions:['record.edit'],sections:[{key:'s',label:'Клиент',groups:[{key:'g',label:'Клиент',fields:[{key:'n',label:'Название',propertyType:'string',value:'Ромашка'}]}]}]};
    card.setAttribute('record-id','r1');
    window.openCard=function(on){if(on){card.removeAttribute('hidden');card.setAttribute('open','true')}else card.setAttribute('open','false')};
    customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.17.0',capabilities:['record-open'],raise:function(i){return Promise.resolve(i==='record.load'?{answer:'applied',record:rec}:{answer:'applied'})}})});
  }
})();
</script></body></html>`;

const browser = await playwright[engine].launch(engine === 'chromium' ? {ignoreDefaultArgs: ['--hide-scrollbars']} : {});
const failures = [];
const measures = [];
const open = async (width, options) => {
  const context = await browser.newContext({viewport: {width, height: 900}, colorScheme: options.theme ?? 'light'});
  const body = PAGE(options);
  await context.route('http://probe.test/**', (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body});
    // The declared port never answers: the first paint stays until connect().
    if (path === '/port') return undefined;
    const target = file(path);
    if (!target) return route.fulfill({status: 404, body: ''});
    const type = TYPES[extname(target)] ?? 'application/octet-stream';
    return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
  await page.goto('http://probe.test/');
  return {context, page, errors};
};
const connect = async (page) => {
  await page.evaluate(() => window.connect());
  await page.waitForFunction(() => { const bar = document.querySelector('#v .sf-table-toolbar'); return bar && bar.querySelector('input') && document.querySelector('#v sf-view-table')?.textContent.includes('Ромашка'); }, null, {timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
};
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 40)))));
// Every part of the toolbar by its drawn box, start and end as the page reads.
const read = (page, skeleton = false) => page.evaluate((skeleton) => {
  const bar = document.querySelector(skeleton ? '#v .sf-data-view-skeleton-toolbar' : '#v .sf-table-toolbar');
  if (!bar) return null;
  const rtl = getComputedStyle(bar).direction === 'rtl';
  const outer = bar.getBoundingClientRect();
  const round = (n) => Math.round(n * 100) / 100;
  const box = (node) => {
    const r = node?.getBoundingClientRect();
    if (!r || !(r.width > 0)) return null;
    return {s: round(rtl ? outer.right - r.right : r.left - outer.left), e: round(rtl ? outer.right - r.left : r.right - outer.left), t: round(r.top - outer.top), b: round(r.bottom - outer.top)};
  };
  const parts = {};
  if (skeleton) {
    for (const kind of ['filter', 'field', 'switch', 'create', 'split', 'actions']) { const node = bar.querySelector(`[data-control="${kind}"]`); parts[kind] = node && getComputedStyle(node).display !== 'none' ? box(node) : null; }
  } else {
    const start = bar.querySelector('.sf-table-toolbar-start'), end = bar.querySelector('.sf-table-toolbar-end');
    const button = (node) => box(node?.querySelector('button') ?? node);
    parts.filter = button(start?.querySelector('sf-button'));
    parts.field = box(end?.querySelector('.sf-search-input') ?? bar.querySelector('.sf-search-input'));
    parts.switch = box(end?.querySelector('sf-segmented')?.firstElementChild);
    parts.create = button(end?.querySelector('sf-button'));
    parts.split = button(end?.querySelector('sf-button-icon[icon="keyboard_arrow_down"]'));
    parts.actions = button(end?.querySelector('sf-button-icon[icon="more_horiz"]'));
    parts.chips = [...(start?.querySelectorAll('.sf-tag') ?? [])].map(box);
  }
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;inline-size:var(--sf-measure-44, calc(44 * var(--sf-text--size-1) / 2));block-size:var(--sf-space-1\\/3)';
  bar.append(probe);
  const system = {measure: probe.offsetWidth, gap: round(probe.getBoundingClientRect().height), rowGap: parseFloat(getComputedStyle(bar).rowGap), rem: parseFloat(getComputedStyle(document.documentElement).fontSize)};
  probe.remove();
  return {width: round(outer.width), height: round(outer.height), list: bar.classList.contains('sf-table-toolbar--list'), parts, system,
    past: bar.scrollWidth > bar.clientWidth + 1};
}, skeleton);
const mid = (part) => (part.t + part.b) / 2;
const near = (a, b, by = 1) => Math.abs(a - b) <= by;
// One row, two rows (the search's row on top), tight (the least room is not there), or none of them.
const judge = (m) => {
  if (m.list) return {state: 'compact', faults: []};
  const {filter, field} = m.parts;
  const end = ['field', 'switch', 'create', 'split', 'actions'].map((kind) => m.parts[kind]).filter(Boolean);
  const others = end.slice(1);
  const ends = end.every((part) => near(mid(part), mid(field)));
  // What the search's row needs with the search at 12rem: the other controls and the gaps as they stand.
  const joined = m.parts.split && m.parts.create ? 1 : 0;
  const least = 12 * m.system.rem + others.reduce((sum, part) => sum + part.e - part.s, 0) + (others.length - joined) * m.system.gap;
  const faults = [];
  if (m.past) faults.push('the toolbar runs past its box');
  if (!ends) {
    if (least > m.width + 0.5) return {state: 'tight', faults};
    return {state: 'broken', faults: [...faults, `the search's row is not one line: search at ${mid(field)}, ${others.map(mid)}; «Фильтр» at ${filter ? mid(filter) : '-'}`]};
  }
  if (!near(Math.max(...end.map((part) => part.e)), m.width)) faults.push(`the search's row ends at ${Math.max(...end.map((part) => part.e))} of ${m.width}`);
  if (field.e - field.s < 12 * m.system.rem - 0.5) faults.push(`the search is ${field.e - field.s} wide`);
  if (!filter) return {state: near(field.s, 0) ? 'one' : 'broken', faults};
  if (near(mid(filter), mid(field))) {
    if (field.e - field.s < m.system.measure - 1) faults.push(`one row with the search ${field.e - field.s}, under its measure ${m.system.measure}`);
    return {state: 'one', faults};
  }
  if (!near(field.s, 0)) faults.push(`the search's row starts at ${field.s}`);
  if (!near(filter.s, 0)) faults.push(`«Фильтр» starts at ${filter.s}`);
  const bottom = Math.max(...end.map((part) => part.b));
  if (!near(filter.t - bottom, m.system.rowGap)) faults.push(`«Фильтр» is ${filter.t - bottom} under the search's row, the gap is ${m.system.rowGap}`);
  return {state: 'two', faults};
};
const note = (where, width, m, extra = {}) => {
  const verdict = judge(m);
  measures.push({where, window: width, ...m, ...verdict, ...extra});
  for (const fault of verdict.faults) failures.push(`${where} window ${width} list ${m.width}: ${fault}`);
  return verdict.state;
};
const name = (options) => Object.entries(options).map(([key, value]) => (value === true ? key : `${key}=${value}`)).join(' ') || 'plain';

try {
  const CASES = [];
  for (const word of ['short', 'usual', 'long']) for (const layoutSwitch of [true, false]) CASES.push({word, layoutSwitch});
  CASES.push({word: 'usual', layoutSwitch: true, density: 'compact'}, {word: 'usual', layoutSwitch: false, density: 'compact'},
    {word: 'usual', layoutSwitch: true, extras: true}, {word: 'usual', layoutSwitch: true, chips: 2}, {word: 'usual', layoutSwitch: true, chips: 6},
    // A table at every width keeps this toolbar below 600 px as well.
    {word: 'usual', table: true}, {word: 'long', table: true}, {word: 'usual', table: true, extras: true},
    {word: 'usual', layoutSwitch: true, dir: 'rtl'}, {word: 'usual', layoutSwitch: true, theme: 'dark', density: 'compact'});
  for (const options of CASES) {
    const windows = options.dir || options.theme || options.chips || options.extras ? [1440] : [1440, 1024, 768, 390];
    for (const window of windows) {
      const {context, page, errors} = await open(window, options);
      await connect(page);
      if (options.chips) {
        await page.evaluate(() => window.chips());
        await page.waitForFunction((count) => document.querySelectorAll('#v .sf-table-toolbar .sf-table-chips .sf-tag').length === count, options.chips, {timeout: 5000});
      }
      const states = [];
      for (let width = 360; width <= Math.min(1100, window); width += STEP) {
        await page.evaluate((width) => { document.getElementById('box').style.inlineSize = `${width}px`; }, width);
        await settle(page);
        const m = await read(page);
        states.push([width, note(name(options), window, m)]);
        if (SHOTS && window === 1440 && options.word === 'usual' && [610, 760].includes(width)) await page.locator('#box').screenshot({path: join(SHOTS, `${engine}-${name(options).replace(/[^a-z0-9]+/giu, '-')}-${width}.png`)});
      }
      // Wider never goes back to two rows (chips wrap by themselves in the second).
      const seen = states.map(([, state]) => state).filter((state) => state !== 'compact');
      if (seen.join(' ').includes('one two')) failures.push(`${name(options)} window ${window}: one row, then two again as the list grows`);
      if (errors.length) failures.push(`${name(options)} window ${window}: ${errors.slice(0, 2).join(' | ')}`);
      await context.close();
    }
  }
  // The first paint holds the rows the table then draws.
  for (const options of [{layoutSwitch: true}, {}, {layoutSwitch: true, extras: true}, {layoutSwitch: true, density: 'compact'}]) {
    // 360 and 560: the compact toolbar, whose field has no width of its own (with one, the skeleton ran 90 px past a phone).
    for (const width of [360, 560, 610, 700, 760, 1000]) {
      const {context, page, errors} = await open(1440, options);
      await page.evaluate((width) => { document.getElementById('box').style.inlineSize = `${width}px`; }, width);
      await page.waitForFunction(() => document.querySelector('#v .sf-data-view-skeleton-toolbar')?.getBoundingClientRect().height > 0, null, {timeout: 20000});
      await page.waitForTimeout(500);
      const held = await read(page, true);
      await connect(page);
      const drawn = await read(page);
      held.list = drawn.list;
      if (!near(held.width, drawn.width)) failures.push(`first paint ${name(options)} list ${width}: the skeleton's toolbar is ${held.width} wide, the table's ${drawn.width}`);
      const where = `first paint ${name(options)}`;
      const was = note(`${where} skeleton`, 1440, held);
      const is = note(`${where} drawn`, 1440, drawn);
      if (was !== is) failures.push(`${where} list ${width}: the skeleton holds "${was}", the table draws "${is}"`);
      for (const kind of drawn.list ? ['field'] : ['filter', 'field', 'switch', 'create', 'split', 'actions']) {
        const a = held.parts[kind], b = drawn.parts[kind];
        if (Boolean(a) !== Boolean(b) || (a && !(near(a.s, b.s) && near(a.t, b.t) && near(a.e, b.e)))) failures.push(`${where} list ${width}: ${kind} held ${JSON.stringify(a)}, drawn ${JSON.stringify(b)}`);
      }
      if (errors.length) failures.push(`${where} ${width}: ${errors.slice(0, 2).join(' | ')}`);
      await context.close();
    }
  }
  // A real record card, opened and closed: docked beside the list, and over it
  // in a window too narrow to dock (the list keeps its width there).
  for (const window of [1440, 1600, 1280, 1024]) for (const density of ['compact', 'normal']) {
    const docks = window >= 1440;
    const options = {card: true, layoutSwitch: true, density};
    const {context, page, errors} = await open(window, options);
    await connect(page);
    const wide = await read(page);
    note(`card closed ${density}`, window, wide);
    await page.evaluate(() => window.openCard(true));
    if (docks) await page.waitForFunction((was) => (document.querySelector('#v .sf-table-toolbar')?.getBoundingClientRect().width ?? was) < was - 50, wide.width, {timeout: 10000}).catch(() => {});
    await page.waitForTimeout(700);
    const beside = await read(page);
    if (docks !== beside.width < wide.width - 50) failures.push(`card ${density} window ${window}: the list went ${wide.width} -> ${beside.width} with the card ${docks ? 'docked beside' : 'over'} it`);
    note(`card open ${density}`, window, beside);
    if (SHOTS) await page.screenshot({path: join(SHOTS, `${engine}-card-${window}-${density}.png`)});
    await page.evaluate(() => window.openCard(false));
    await page.waitForTimeout(700);
    const back = await read(page);
    if (JSON.stringify(back.parts) !== JSON.stringify(wide.parts)) failures.push(`card ${density} window ${window}: the toolbar is not as before the card once it closes`);
    if (errors.length) failures.push(`card ${density} window ${window}: ${errors.slice(0, 2).join(' | ')}`);
    await context.close();
  }
} finally { await browser.close(); }

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify(measures)}\n`);
const count = {};
for (const {state} of measures) count[state] = (count[state] ?? 0) + 1;
console.log(JSON.stringify({engine, measures: measures.length, states: count, failures: failures.length}));
if (failures.length) { console.error(failures.slice(0, 12).join('\n')); process.exit(1); }
console.log('TABLE_TOOLBAR_TWO_ROWS_OK');
