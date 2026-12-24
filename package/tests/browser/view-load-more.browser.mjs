#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// «Показать ещё» that fails (sf-view 1.54.1). A person presses the button of the
// table, of the cards and of one lane of the board; the stub host answers its own
// way, one press after another in one load:
// - away: unavailable with the server's sentence; silent: unavailable without
//   one; broken: the call rejects; refused: refused, not for access. Each time
//   the records on screen are the same, no «Повторить» stands over them, the
//   words are on screen, and the button is there again and not loading;
// - given: the next press asks for the same page, or the same cursor and offset,
//   and its records are added, none twice; the other lane is as it was;
// - denied: refused for access: no record, «Нет доступа», no button.
// The board twice: a host that pages a lane by its cursor alone, and one that
// pages by the offset alone. «Бесконечно» in the table: after a failure a scroll
// asks nothing, a press does.
// 1440 light and 390 dark, three loads, by the mouse and by touch; 768 one load;
// the console clean. Every wait is for what the person sees; no request counts as
// a pass by itself.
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


const HOSTS = {
  table: {kind: 'table'}, cards: {kind: 'cards'}, endless: {kind: 'table', paging: 'endless'},
  'board-cursor': {kind: 'board', by: 'cursor'}, 'board-offset': {kind: 'board', by: 'offset'},
};
const FAILURES = [
  ['away', 'Список готовится'], ['silent', 'Не удалось получить данные. Повторите попытку.'],
  ['broken', 'Не удалось загрузить данные.'], ['refused', 'Действие отклонено.'],
];
const SIZE = 8;
const BUTTON = {table: '.sf-view-more-button button', cards: '.sf-view-more-button button', board: '.sf-view-board__more button[data-more="new"], .sf-view-board__more [data-more="new"] button'};
const RECORD = {table: 'sf-view-table [data-row-id]', cards: '.sf-view-cards__card[data-id]', board: '.sf-view-board__card[data-id]'};
const PAGE = (theme, host) => `<!doctype html>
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
<sf-view id="v" aria-label="Сотрудники" heading="Сотрудники" head="list" collection="people" size="1/2" layout="${host.kind}"${host.paging ? ` paging="${host.paging}"` : ''}>
  ${host.kind === 'table' ? '<sf-view-table slot="content" aria-label="Сотрудники"></sf-view-table>' : ''}
  ${host.kind === 'board' ? '' : `<sf-pagination slot="pagination" top="false" page-size="${SIZE}" page-sizes="${SIZE},16"></sf-pagination>`}
</sf-view></main>
<script>
(function(){
  var KIND='${host.kind}',BY='${host.by ?? ''}',SIZE=${SIZE},TOTAL=24;
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'Работает'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'}];
  function some(from,to,status){var list=[];for(var i=from;i<=Math.min(to,TOTAL);i++)list.push({id:status+i,revision:'1',actions:['view'],title:'Сотрудник '+status+i,status:status,city:'Город '+i});return list}
  window.__asked=[];window.__mode='';
  function fails(p){var m=window.__mode,seq=p.sequence;
    if(m==='away')return Promise.resolve({answer:'unavailable',reason:'down',sequence:seq,message:'Список готовится'});
    if(m==='silent')return Promise.resolve({answer:'unavailable',reason:'down',sequence:seq});
    if(m==='broken')return Promise.reject(new Error('No connection'));
    if(m==='refused')return Promise.resolve({answer:'refused',reason:'query_invalid',sequence:seq});
    if(m==='denied')return Promise.resolve({answer:'refused',reason:'access_denied',sequence:seq});
    return null}
  var port={version:'1.18.0',capabilities:['row-actions'],
    describe:function(){return {fields:[],layouts:[KIND],permissions:{}}},
    raise:function(intent,p){p=p||{};if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query||{},w=q.window||{};
      window.__asked.push({reason:p.reason,page:q.page,lane:w.lane,cursor:w.cursor,offset:w.offset});
      var failed=fails(p);if(failed)return failed;
      if(p.reason==='lane-more'){
        var from=BY==='cursor'?(w.cursor?Number(w.cursor.slice(1))+1:1):w.offset+1,to=from+SIZE-1;
        var lane={value:w.lane,label:w.lane,total:TOTAL,records:some(from,to,w.lane)};
        if(BY==='cursor')lane.cursor=to<TOTAL?'c'+to:null;
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:{lanes:[lane]}})}
      var page=q.page||1,data={columns:COLS,total:TOTAL,records:some((page-1)*SIZE+1,page*SIZE,'new'),
        echo:{filters_chosen:[],filters:{},search:q.search||'',sort:[],page:page,per_page:SIZE},layouts:{board:{lane_field:'status'},cards:{per_page:SIZE}}};
      if(KIND==='board'){data.lanes=ST.map(function(s){var one={value:s.value,label:s.label,total:TOTAL,records:some(1,SIZE,s.value)};if(BY==='cursor')one.cursor='c'+SIZE;return one});data.total=TOTAL*2;delete data.records}
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:data})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [
  {width: 1440, theme: 'light', loads: 3},
  {width: 768, theme: 'light', loads: 1},
  {width: 390, theme: 'dark', loads: 3},
];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const [name, host] of Object.entries(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= scene.loads; load += 1) {
    let what = 'start';
    const touch = scene.width < 768;
    const fail = (check, got = null) => failures.push({scene: `${name} ${what} ${scene.width} ${scene.theme} load ${load}`, check, got});
    const same = (check, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(check, {got, want}); };
    const context = await browser.newContext({viewport: {width: scene.width, height: touch ? 844 : 900}, colorScheme: scene.theme, hasTouch: touch, isMobile: touch});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, host)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const button = page.locator('#v').locator(BUTTON[host.kind]).filter({visible: true}).first();
    // The records drawn, in their order; of the board by lane.
    const seen = (status) => page.locator('#v').locator(RECORD[host.kind]).evaluateAll((nodes, lane) => [...new Set(nodes.filter((node) => node.getClientRects().length)
      .map((node) => node.dataset.rowId ?? node.dataset.id))].filter((id) => id.startsWith(lane)), status);
    const ids = (to, status = 'new') => Array.from({length: to}, (_, at) => `${status}${at + 1}`);
    const asked = () => page.evaluate(() => window.__asked);
    const mode = (value) => page.evaluate((next) => { window.__mode = next; }, value);
    const press = async () => { await button.scrollIntoViewIfNeeded(); await (touch ? button.tap() : button.click()); };
    const idle = () => button.evaluate((node) => { const owner = node.closest('sf-button') ?? node; return !owner.hasAttribute('loading') && !node.disabled; });
    const until = async (check, ask) => { for (let time = 0; time < 60; time += 1) { if (await ask()) return true; await page.waitForTimeout(100); } fail(check); return false; };
    const shot = async (step) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `load-more-${name}-${scene.width}-${step}.png`)}); };
    try {
      await page.goto('http://probe.test/');
      await button.waitFor({state: 'visible', timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      same('the first part', await seen('new'), ids(SIZE));
      const other = host.kind === 'board' && !touch;
      if (name === 'endless') {
        // A scroll asks by itself, here for a part that does not come.
        what = 'endless';
        await mode('away');
        const before = (await asked()).length;
        if (touch) await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); else { await page.mouse.move(600, 500); await page.mouse.wheel(0, 4000); }
        // A list that fits the window has nothing to scroll: the press asks then.
        await page.waitForTimeout(600);
        if ((await asked()).length === before) await press();
        await until('the words are on screen', async () => page.getByText('Список готовится', {exact: true}).filter({visible: true}).first().isVisible());
        await until('the button is given back', idle);
        const after = (await asked()).length;
        for (let time = 0; time < 5; time += 1) {
          await page.evaluate((up) => window.scrollBy(0, up ? -120 : 120), time % 2 === 0);
          await page.waitForTimeout(150);
        }
        same('a scroll after a failure asks nothing', (await asked()).length, after);
        same('the records stay', await seen('new'), ids(SIZE));
        await mode('');
        await press();
        await until('the press adds the next part', async () => (await seen('new')).length >= SIZE * 2);
        same('the press asked for the same page', (await asked())[after]?.page, 2);
        const drawn = await seen('new');
        same('in order, none lost', drawn, ids(drawn.length));
      } else {
        for (const [type, words] of FAILURES) {
          what = type;
          await mode(type);
          const count = (await asked()).length;
          await press();
          await until('the words are on screen', async () => page.getByText(words, {exact: true}).filter({visible: true}).first().isVisible());
          await until('the button is given back', idle);
          await shot(type);
          same('asked once', (await asked()).length, count + 1);
          same('the records stay', await seen('new'), ids(SIZE));
          if (other) same('the other lane stands', await seen('work'), ids(SIZE, 'work'));
          same('nothing stands over the records', await page.locator('#v sf-empty-state').filter({visible: true}).count(), 0);
          same('the state of the list', await page.locator('#v').getAttribute('data-state'), 'populated');
        }
        what = 'given';
        await mode('');
        for (const to of [SIZE * 2, SIZE * 3]) {
          await press();
          await until(`${to} records`, async () => (await seen('new')).length === to);
          same('added in order, none twice', await seen('new'), ids(to));
          if (to === SIZE * 2) {
            const last = (await asked()).at(-1);
            if (host.kind === 'board') same('the same place of the lane', {cursor: last.cursor ?? null, offset: last.offset}, {cursor: host.by === 'cursor' ? `c${SIZE}` : null, offset: SIZE});
            else same('the same page', last.page, 2);
            await shot('given');
          }
        }
        if (other) same('the other lane stands', await seen('work'), ids(SIZE, 'work'));
        // Access refused, over a list as first drawn.
        what = 'denied';
        await page.reload();
        await button.waitFor({state: 'visible', timeout: 20000});
        await page.waitForTimeout(500);
        await mode('denied');
        await press();
        await until('«Нет доступа» is on screen', async () => page.locator('#v sf-empty-state').getByText('Нет доступа', {exact: true}).filter({visible: true}).first().isVisible());
        same('no record', [...await seen('new'), ...await seen('work')], []);
        same('no button', await page.locator('#v').locator(BUTTON[host.kind]).filter({visible: true}).count(), 0);
        await shot('denied');
      }
    } catch (error) {
      fail(`probe error: ${error.message.split('\n')[0]}`);
    }
    if (errors.length) fail('the console is clean', errors);
    results.push({scene: `${name} ${scene.width} ${scene.theme} ${load}`});
    await context.close();
  }
} finally {
  await browser.close();
}
const report = {probe: 'view-load-more', result: failures.length ? 'VIEW_LOAD_MORE_FAIL' : 'VIEW_LOAD_MORE_OK', scenes: results.length, failures, results};
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (failures.length || !results.length) process.exitCode = 1;
