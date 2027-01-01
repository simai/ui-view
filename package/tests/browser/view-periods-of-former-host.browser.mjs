#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-30: «Последние 7 дней» and «Сегодня» of a date showed every
// record with the field in colour and nothing said. The host here answers as
// Larena's StorageWorkbenchDataviewPort: it takes eq, in, gt, gte, lt, lte,
// between, today, week and month, leaves any other condition out, names it in
// echo.filters_rejected and sends it back as chosen. By real presses (the
// field, the condition's list, the condition, «Применить»), for every period
// the window offers:
// - «Сегодня», «Эта неделя», «Этот месяц»: the rows of those days, the field in
//   colour, nothing said;
// - any other: either not offered (a pair whose window lists only what the host
//   names) or every row, the field not in colour, a message that names it.
// - with a view kept from the last visit: a reload over an entry that holds a
//   condition the host leaves out. The list reads itself again for that view;
//   one message stands after it, every row is there, the field is not in
//   colour, and «Сегодня» chosen next takes the message away (1440 and 390).
// 1440, 768 and 390 light, 1440 dark; the console clean. In Chromium, WebKit and
// Firefox (ENGINES=chromium narrows them).
// - the message stands while the field's window is open: it lies on no part of
//   «Применить», and the button is what a press there meets.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {chromium, firefox, webkit} from 'playwright';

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

const PERIODS = ['Сегодня', 'Вчера', 'Эта неделя', 'Прошлая неделя', 'Последние 7 дней', 'Этот месяц', 'Прошлый месяц', 'Этот год', 'Последние N дней'];
const TAKEN = {'Сегодня': 'today', 'Эта неделя': 'week', 'Этот месяц': 'month'};
const KEPT = 'вид с прошлого раза';
const PAGE = (theme) => `<!doctype html>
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
<sf-view id="v" aria-label="Заявки" heading="Заявки" head="list" collection="orders" preferences-key="orders" size="1/2">
  <sf-view-table slot="content" aria-label="Заявки"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20" page-sizes="20,50"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var OPS=['eq','in','gt','gte','lt','lte','between','today','week','month'];
  var FIELDS=[{key:'due',label:'Срок',type:'date',propertyType:'date',filter:{control:'date',operators:OPS,defaultOperator:'between'}}];
  var COLS=[{key:'title',label:'Заявка',role:'title'},{key:'due',label:'Срок',property_type:'date'}];
  var two=function(n){return String(n).padStart(2,'0')};
  var text=function(d){return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
  var now=new Date(),day=function(n){return text(new Date(now.getFullYear(),now.getMonth(),now.getDate()+n))};
  var monday=-((now.getDay()+6)%7);
  var SPAN={today:[day(0),day(0)],week:[day(monday),day(monday+6)],month:[text(new Date(now.getFullYear(),now.getMonth(),1)),text(new Date(now.getFullYear(),now.getMonth()+1,0))]};
  // Two of today, three of a year ago: every span takes some rows and never all.
  var ROWS=[day(0),day(0),day(-400),day(-401),day(-402)].map(function(due,i){return {id:'r'+i,revision:'1',actions:['view'],title:'Заявка '+i,due:due}});
  window.__all=ROWS.length;window.__in={};
  Object.keys(SPAN).forEach(function(key){window.__in[key]=ROWS.filter(function(row){return row.due>=SPAN[key][0]&&row.due<=SPAN[key][1]}).length});
  window.__asked=[];
  var KEPT=location.search==='?kept',VIEWS=KEPT?{saved_views:[{key:'all',label:'Все',default:true},{key:'v2',label:'Мои'}]}:{};
  var port={version:'1.19.0',capabilities:['row-actions','saved-filters'].concat(KEPT?['saved-views']:[]),
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent==='view.open'){window.__opened=(window.__opened||0)+1;return Promise.resolve({answer:'applied',data:{}});}
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:[]}});
      var q=p.query||{},chosen=q.filters||{},due=chosen.due,rows=ROWS,bad=[];window.__asked.push(q);
      if(due){if(SPAN[due.operator])rows=ROWS.filter(function(row){return row.due>=SPAN[due.operator][0]&&row.due<=SPAN[due.operator][1]});else bad=['due'];}
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:Object.assign({columns:COLS,records:rows,total:rows.length,saved_filters:[],
        echo:Object.assign({filters_chosen:q.filters_chosen||['due'],filters:chosen,filters_rejected:bad,search:q.search||'',sort:q.sort||[],page:1,per_page:20,saved_filter:null},q.view?{view:q.view}:{})},VIEWS)})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [{width: 1440, theme: 'light'}, {width: 1440, theme: 'dark'}, {width: 768, theme: 'light'}, {width: 390, theme: 'light'}];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
// The field's window with the conditions' list open; the period's line of it.
async function openPeriods(page, button, period) {
  await button.click();
  await page.locator('.sf-filter-window-condition .sf-dropdown-field').filter({visible: true}).first().click();
  await page.locator('[role="listbox"] [role="option"]').filter({visible: true}).first().waitFor();
  return page.locator('[role="listbox"] [role="option"]').filter({hasText: new RegExp(`^\\s*${period}\\s*$`, 'u')}).first();
}

async function apply(page) {
  const before = await page.evaluate(() => window.__asked.length);
  await page.getByRole('button', {name: /^Применить/u}).filter({visible: true}).first().click();
  await page.waitForFunction((from) => window.__asked.length > from, before);
  await page.waitForTimeout(700);
}

// The drawn sf-button hands data-field to its inner button; the scheme stays on the
// element. No button found is an error, never «not in colour».
const colour = (page) => page.evaluate(() => {
  const scheme = document.querySelector('#v .sf-view-head-fields [data-field="due"]')?.closest('sf-button')?.getAttribute('scheme');
  if (!scheme) throw new Error('the scene: no button of the field with a scheme');
  return scheme === 'primary';
});

// The person opened «Мои» last; the entry holds a condition the host leaves out.
async function keptView({page, button, rows, said, fail, name, scene}) {
  await page.evaluate(() => document.getElementById('v').openView('v2'));
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    const view = document.getElementById('v');
    history.replaceState({...history.state, sfView: {[view.historyKey]: {page: 1, search: '', filters: {due: {operator: 'period', value: 'last-7-days'}}, filters_chosen: ['due'], saved_filter: null}}}, '');
  });
  await page.reload();
  await button.waitFor({state: 'visible', timeout: 20000});
  await page.waitForFunction(() => window.__opened > 0 && window.__asked.length > 1);
  await page.waitForTimeout(1500);
  const read = async () => ({rows: await rows(), colour: await colour(page), said: await said(),
    notices: await page.evaluate(() => [...document.querySelectorAll('sf-toast, .sf-toast')].filter((node) => !node.parentElement?.closest('sf-toast, .sf-toast') && /Срок/u.test(node.textContent)).length),
    asked: await page.evaluate(() => window.__asked.length), view: await page.evaluate(() => document.getElementById('v').query.view?.id ?? null)});
  const after = await read();
  results.push({scene: name, ...after});
  if (SHOTS) await page.screenshot({path: join(SHOTS, `period-kept-${scene.engine}-${scene.width}-${scene.theme}.png`)});
  const all = await page.evaluate(() => window.__all);
  if (after.view !== 'v2') fail('the kept view is open', after);
  if (after.rows !== all) fail('every row', after);
  if (after.colour) fail('a condition left out does not look applied', after);
  if (after.notices !== 1 || !/Срок/u.test(after.said)) fail('one message names the condition after the list read itself again', after);
  const option = await openPeriods(page, button, 'Сегодня');
  await option.scrollIntoViewIfNeeded();
  await option.click();
  await page.waitForTimeout(500);
  const met = await page.evaluate(() => {
    const shown = (node) => node.getClientRects().length > 0;
    const button = [...document.querySelectorAll('button')].find((node) => shown(node) && /^\s*Применить/u.test(node.textContent));
    const box = (node) => { const {left, top, right, bottom} = node.getBoundingClientRect(); return {left, top, right, bottom}; };
    if (!button) return {button: null};
    const own = box(button);
    // The message's own drawn card: the element around it may have no box.
    const cards = [...document.querySelectorAll('sf-toast, sf-toast *, .sf-toast')].filter((node) => shown(node) && /Срок/u.test(node.textContent)).map(box);
    const over = cards.map((card) => Math.max(0, Math.min(own.right, card.right) - Math.max(own.left, card.left)) * Math.max(0, Math.min(own.bottom, card.bottom) - Math.max(own.top, card.top)));
    const points = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]].map(([x, y]) => {
      const node = document.elementFromPoint(own.left + (own.right - own.left) * x, own.top + (own.bottom - own.top) * y);
      return Boolean(node && (button.contains(node) || node.contains(button) && !node.closest('sf-toast, .sf-toast')));
    });
    return {button: own, message: cards[0] ?? null, covered: Math.round(Math.max(0, ...over)), points};
  });
  results.push({scene: `${name}, the window over the message`, ...met});
  if (SHOTS) await page.screenshot({path: join(SHOTS, `period-kept-window-${scene.engine}-${scene.width}.png`)});
  if (!met.button || !met.message) fail('the scene: the message stands beside «Применить»', met);
  else if (met.covered > 0 || met.points.includes(false)) fail('the message covers «Применить»', met);
  await apply(page);
  const chosen = await read();
  if (chosen.notices !== 0 || /Срок/u.test(chosen.said)) fail('a filter the host applied takes the message away', chosen);
  if (!chosen.colour) fail('the field is in colour', chosen);
}

const KINDS = {chromium, webkit, firefox};
for (const engine of (process.env.ENGINES ?? 'chromium,webkit,firefox').split(',')) {
const browser = await KINDS[engine].launch(engine === 'chromium' && process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']}
  : engine === 'chromium' ? {headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const scene of SCENES.map((one) => ({...one, engine}))) for (const period of [...PERIODS, ...(scene.width !== 768 && scene.theme === 'light' ? [KEPT] : [])]) {
    const name = `${engine} ${period} ${scene.width} ${scene.theme}`;
    const fail = (check, got = null) => failures.push({scene: name, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error' || (engine === 'chromium' && message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const rows = () => page.evaluate(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length);
    const said = () => page.evaluate(() => [...document.querySelectorAll('sf-toast, .sf-toast')].map((node) => `${node.getAttribute('heading') ?? ''} ${node.textContent}`).join(' ')
      + (document.getElementById('v').shadowRoot?.querySelector('[part="status"]')?.textContent ?? ''));
    try {
      await page.goto(`http://probe.test/${period === KEPT ? '?kept' : ''}`);
      const button = page.locator('#v .sf-view-head-fields [data-field="due"]').first();
      await button.waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length === window.__all);
      await page.evaluate(() => globalThis.SF.whenFieldRenderers());
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      if (period === KEPT) await keptView({page, button, scene, rows, said, fail, name});
      else {
      const option = await openPeriods(page, button, period);
      const offered = await option.count() > 0;
      results.push({scene: name, offered});
      if (!offered) {
        if (TAKEN[period]) fail('a period the host takes is not offered');
      } else {
        await option.scrollIntoViewIfNeeded();
        await option.click();
        await apply(page);
        const {all, taken, sent} = await page.evaluate(() => ({all: window.__all, taken: window.__in, sent: window.__asked.at(-1).filters?.due}));
        const state = {rows: await rows(), colour: await colour(page), said: await said(), sent};
        Object.assign(results.at(-1), state);
        if (SHOTS) await page.screenshot({path: join(SHOTS, `period-${PERIODS.indexOf(period)}-${scene.engine}-${scene.width}-${scene.theme}.png`)});
        if (TAKEN[period]) {
          if (state.rows !== taken[TAKEN[period]]) fail('the rows of the period', state);
          if (!state.colour) fail('the field is in colour', state);
          if (/Срок/u.test(state.said)) fail('nothing is said', state);
        } else {
          if (state.rows !== all) fail('every row', state);
          if (state.colour) fail('a condition left out does not look applied', state);
          if (!/Срок/u.test(state.said)) fail('the message names the condition', state);
        }
      }
      }
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-periods-of-former-host', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
