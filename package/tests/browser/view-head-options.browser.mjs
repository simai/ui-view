#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-30: a filter field whose options are at an address opened its
// window empty in the list's head, and the button said the value's number. The
// host here answers as Larena's filter-options address: 50 a page, no search.
// EXPECT=empty checks that on a build before the change (View 1.29.1) and ends.
// By real presses, in Chromium, WebKit and Firefox (ENGINES=chromium narrows
// them), at 1440 and 390, light; the dark theme in Chromium:
// - nothing chosen and no window open: no request at all;
// - a kept condition: the count alone while the address is silent, then the name;
// - the window: the chosen row ticked, the next page by the scroll or «Показать
//   ещё», a refusal of a page said with «Повторить», no search row;
// - a row of the second page applied is named with no request of its own;
// - a host that searches: the row comes with the first answer, and «пчелка»
//   shows «Пчёлка»;
// - the field renderers held back and a kept «равно»: the field pressed, the
//   window says «Загрузка данных» and fills by itself, the row ticked; «Применить»
//   leaves the condition as it was and asks for nothing, there and in the window
//   opened next, once the renderers are here; the rows scrolled down and the next
//   page come, «Применить» stands where it was and takes the press, and a row
//   reached by the keyboard is not under the buttons;
// - a field whose options are written in it: its rows, its name, no request;
// - the table's own filter over the same address: its rows, the pages, «пчелка».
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

const LATE = "{client:{operator:'eq',value:'42'},status:{operator:'in',values:['old']}}";
// The set's own core (view-common) brings the field renderers before sf-view is defined,
// so in a built page they are always here. The scene «late» hides them from the page until
// it lets the Framework's own file of them, asked for in their place, come.
const HIDDEN = `<script>
(function(){var value,hidden=true;window.__renderersCome=function(){hidden=false};
Object.defineProperty(window.SF,'fieldRenderers',{configurable:true,get:function(){return hidden?undefined:value},set:function(next){value=next}});
})();
</script>`;
const PAGE = (theme, none = false, late = false) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'p', pluginListVersion: 'p', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>${late ? HIDDEN : ''}
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Заявки" heading="Заявки" head="list" collection="orders" preferences-key="orders" size="1/2">
  <sf-view-table slot="content" aria-label="Заявки"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20" page-sizes="20,50"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var FIELDS=[{key:'client',label:'Клиент',type:'record',filter:{control:'entity-multi-select',operators:['eq','in'],defaultOperator:'in',optionsSource:{type:'endpoint',url:'/options?field_key=client'}}}];
  FIELDS.push({key:'status',label:'Статус',type:'choice',filter:{control:'multi-select',operators:['in'],defaultOperator:'in',options:[{value:'new',label:'Новый'},{value:'old',label:'Старый'}]}});
  var kept=${none ? '{}' : late ? LATE : "{client:{operator:'in',values:['42']},status:{operator:'in',values:['old']}}"};
  window.__asked=[];
  var port={version:'1.19.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:[]}});
      var q=p.query||{},first=!window.__asked.length,filters=first?kept:q.filters||{};window.__asked.push(q);
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Заявка',role:'title'}],records:[{id:'r1',revision:'1',actions:['view'],title:'Заявка 1'}],total:1,saved_filters:[],
        echo:{filters_chosen:['client','status'],filters:filters,search:'',sort:[],page:1,per_page:20,saved_filter:null}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

// The table by itself, with the same address in its own filter.
const TABLE = PAGE('light', true).replace(/<sf-view id[\s\S]*?<\/sf-view>/u, '<sf-view-table id="t" layout="table" size="1/2" aria-label="Заявки"></sf-view-table>')
  .replace(/<script>\n\(function[\s\S]*?<\/script>/u, `<script>
customElements.whenDefined('sf-view-table').then(function(){
  var table=document.getElementById('t');
  table.setColumns([{key:'title',label:'Заявка'}]);table.setRows([{id:'one',title:'Заявка 1'}]);
  table.setFilterFields([{key:'client',label:'Клиент',filter:{enabled:true,control:'entity-multi-select',searchable:true,defaultOperator:'in',operators:['in'],optionsSource:{type:'endpoint',url:'/options?field_key=client'}}}]);
  table.setTemplates([{key:'test',label:'Набор',selected:true,data:{tags:{client:{label:'Клиент',active:true}},values:{client:{values:['42'],operator:'in'}}}}]);
  document.documentElement.dataset.ready='true';
});
</script>`);

const CLIENTS = Array.from({length: 120}, (_, at) => ({value: String(at + 1), label: at === 41 ? 'Ромашка' : at === 76 ? 'Пчёлка' : `Клиент № ${at + 1}`}));
const EMPTY = process.env.EXPECT === 'empty';
const KINDS = {chromium, webkit, firefox};
const ENGINES = (process.env.ENGINES ?? 'chromium,webkit,firefox').split(',');
const SCENES = ENGINES.flatMap((engine) => [[1440, 'light'], [390, 'light'], ...(engine === 'chromium' ? [[1440, 'dark'], [390, 'dark']] : [])]
  .flatMap(([width, theme]) => (EMPTY ? ['pages'] : ['none', 'pages', 'search', 'late', 'table']).map((kind) => ({engine, width, theme, kind, searchable: kind !== 'none' && kind !== 'pages'}))));
const SHOTS = process.env.PROBE_SHOTS;
// The table's own filter: the chip opens it.
async function tableFilter({page, host, fail, shot}) {
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {timeout: 20000});
  await page.waitForTimeout(700);
  if (host.asked.length) fail('the table asks for nothing before its filter is opened', host.asked);
  await page.locator('#t .sf-table-tags sf-tag .sf-tag').first().click({position: {x: 12, y: 8}});
  const menu = page.locator('sf-menu-context[aria-label^="Настройка фильтра"]');
  await menu.getByText('Клиент № 1', {exact: true}).waitFor();
  if (!await menu.getByText('Ромашка', {exact: true}).count()) fail('the table names the chosen client');
  await menu.locator('sf-button').filter({hasText: 'Загрузить ещё'}).locator('button').click();
  await menu.getByText('Клиент № 51', {exact: true}).waitFor();
  await menu.locator('sf-input input').first().fill('пчелка');
  await menu.getByText('Пчёлка', {exact: true}).waitFor();
  await page.waitForTimeout(300);
  if (await menu.getByText('Клиент № 1', {exact: true}).count()) fail('the table shows what the host has found alone');
  host.refuse = true;
  await menu.locator('sf-input input').first().fill('ромашка');
  await menu.locator('sf-empty-state').waitFor();
  if (await menu.getByText('Пчёлка', {exact: true}).count()) fail('a refusal stands in place of the rows');
  results.push({scene: 'table', requests: host.asked.length});
  await shot('refused');
}

// The Framework's filter window of a field: a popover, on a phone a bottom sheet, which
// draws its panel at the end of the page and not in its own element.
const WINDOW = (field) => `[data-sf-filter-window="${field}"], [data-sf-drawer-panel]:not([inert]):has(.sf-filter-window)`;
const inWindow = (field, css) => WINDOW(field).split(', ').map((one) => `${one} ${css}`).join(', ');

// A field pressed before the code of the field renderers is here, on a kept «равно».
async function early({page, code, name, fail, button, said, shot}) {
  const here = () => page.evaluate(() => Boolean(globalThis.SF?.fieldRenderers?.renderFilterField || globalThis.SF?.fieldRenderers?.filterWindow));
  const asked = () => page.evaluate(() => window.__asked.map((one) => one.filters ?? null));
  for (let wait = 0; wait < 100 && !code.held; wait += 1) await page.waitForTimeout(100);
  // Without these two the scene proves nothing.
  if (!code.held) fail('the code of the field renderers is asked for and held');
  if (await here()) fail('the field renderers are not here at the press');
  await page.waitForTimeout(700);
  const before = await asked();
  const kept = await said();
  await button.click();
  const panel = page.locator('.sf-view-head-panel[data-kind="value:client"]').filter({visible: true}).first();
  await panel.waitFor();
  const meanwhile = (await panel.innerText()).trim();
  if (!/^Загрузка данных/u.test(meanwhile)) fail('the window says that the data are loading', meanwhile);
  if (await panel.getByRole('button', {name: /^Применить/u}).count()) fail('nothing to apply while the window is loading');
  if (await here()) fail('the field renderers are still not here while the window says so');
  await shot('loading');
  await page.evaluate(() => window.__renderersCome());
  code.come();
  // The rows alone scroll: the buttons stand where they were when the next page comes.
  const scrolled = async (place) => {
    const at = () => page.evaluate(() => {
      // A sheet that was shut keeps its boxes, under the screen and hidden: not this window's.
      const seen = (node) => node.getClientRects().length > 0 && getComputedStyle(node).visibility === 'visible';
      const button = [...document.querySelectorAll('button')].find((node) => seen(node) && /^Применить/u.test(node.textContent.trim()));
      const rows = [...document.querySelectorAll('.sf-choice-scroll')].find(seen);
      if (!button || !rows) return null;
      const [own, list] = [button.getBoundingClientRect(), rows.getBoundingClientRect()];
      const held = rows.contains(document.activeElement) ? document.activeElement.closest('.sf-choice-row')?.getBoundingClientRect() : null;
      return {top: Math.round(own.top), listEnd: Math.round(list.bottom), x: list.left + list.width / 2, y: list.top + list.height / 2,
        hit: button.contains(document.elementFromPoint(own.left + own.width / 2, own.top + own.height / 2)),
        held: held ? [Math.round(held.top - list.top), Math.round(list.bottom - held.bottom)] : null};
    });
    // On a phone the window slides in: measured where it has come to stand.
    let before = await at();
    for (let turn = 0, last = null; turn < 30 && JSON.stringify(before) !== last; turn += 1) { last = JSON.stringify(before); await page.waitForTimeout(150); before = await at(); }
    if (!before) return fail(`${place}: the list scrolls inside itself, over the buttons`);
    const later = page.getByText('Клиент № 51', {exact: true}).filter({visible: true});
    await page.mouse.move(before.x, before.y);
    for (let turn = 0; turn < 60 && !await later.count(); turn += 1) { await page.mouse.wheel(0, 600); await page.waitForTimeout(100); }
    if (!await later.count()) fail(`${place}: the next page comes by the scroll`);
    await page.waitForTimeout(300);
    const after = await at();
    if (!after?.hit || Math.abs(after.top - before.top) > 1 || after.listEnd > after.top) fail(`${place}: «Применить» stays under the rows and takes the press`, {before, after});
    await later.first().click();
    await later.first().click();
    for (let turn = 0; turn < 8; turn += 1) await page.keyboard.press(name.startsWith('webkit') ? 'Alt+Tab' : 'Tab');
    await page.waitForTimeout(200);
    const keyed = await at();
    if (!keyed?.held || keyed.held.some((room) => room < 0)) fail(`${place}: the row reached by the keyboard is seen whole`, keyed);
    await shot(`${place}-scrolled`);
  };
  const unchanged = async (place, window) => {
    await window.getByText('Клиент № 1', {exact: true}).filter({visible: true}).first().waitFor();
    await window.locator('input[type="search"]').first().waitFor();
    const ticked = await window.locator('.sf-choice-input').evaluateAll((all) => all.filter((one) => one.checked || one.getAttribute('aria-checked') === 'true')
      .map((one) => (one.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim()));
    if (ticked.length !== 1 || !/Ромашка/u.test(ticked[0])) fail(`${place}: the row of the kept «равно» is ticked, and it alone`, ticked);
    await shot(place);
    await scrolled(place);
    await page.getByRole('button', {name: /^Применить/u}).filter({visible: true}).first().click();
    await window.waitFor({state: 'hidden'});
    await page.waitForTimeout(700);
    const after = await asked();
    if (after.length !== before.length) fail(`${place}: «Применить» with nothing changed asks for nothing`, after.slice(before.length));
    const now = await page.evaluate(() => document.getElementById('v').query?.filters?.client ?? null);
    if (now?.operator !== 'eq' || String(now?.value) !== '42') fail(`${place}: the condition stays «равно» 42`, now);
    const title = await said();
    if (title.text !== 'Клиент 1' || !/Ромашка$/u.test(title.title ?? '')) fail(`${place}: the button still says the condition`, title);
    return {ticked, now, title};
  };
  const first = await unchanged('early', panel);
  if (!await here()) fail('the field renderers have come');
  await button.click();
  const second = await unchanged('next', page.locator(inWindow('client', '.sf-filter-window')).filter({visible: true}).first());
  results.push({scene: name, held: code.held, meanwhile, kept, first, second});
}

const failures = [];
const results = [];
const running = {};
const browserOf = async (engine) => (running[engine] ??= await KINDS[engine].launch(engine === 'chromium' && process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {headless: true}));
try {
  for (const scene of SCENES) {
    const name = `${scene.engine} ${scene.width} ${scene.theme} ${scene.kind}`;
    const browser = await browserOf(scene.engine);
    const fail = (check, got = null) => failures.push({scene: name, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    const host = {asked: [], refuse: false, open: null};
    host.ready = new Promise((done) => { host.open = done; });
    // The code of the field renderers, held back in the scene «late» alone.
    const code = {held: 0, come: null};
    code.ready = new Promise((done) => { code.come = done; });
    if (scene.kind !== 'late') code.come();
    await context.route('http://probe.test/**', async (route) => {
      const url = new URL(route.request().url());
      const path = decodeURIComponent(url.pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: scene.kind === 'table' ? TABLE : PAGE(scene.theme, scene.kind === 'none', scene.kind === 'late')});
      if (path === '/options') {
        const get = (key) => url.searchParams.get(key);
        const request = {selected: url.searchParams.getAll('selected_values[]'), cursor: get('cursor'), search: get('search')};
        host.asked.push(request);
        await host.ready;
        const answer = (status, body) => route.fulfill({status, contentType: 'application/json; charset=utf-8', body: JSON.stringify(body)}).catch(() => {});
        if (host.refuse) return answer(503, {status: 'unavailable', items: [], selected: []});
        if (request.search !== null && !scene.searchable) return answer(422, {status: 'rejected', items: [], selected: []});
        const plain = (text) => text.toLowerCase().replaceAll('ё', 'е');
        const found = CLIENTS.filter((one) => !request.search || plain(one.label).includes(plain(request.search)));
        const from = Number(request.cursor ?? 0);
        return answer(200, {status: 'ok', sequence: Number(get('sequence')), searchable: scene.searchable, items: found.slice(from, from + 50),
          selected: CLIENTS.filter((one) => request.selected.includes(one.value)), next_cursor: from + 50 < found.length ? String(from + 50) : null});
      }
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      if (scene.kind === 'late' && /\/field-renderers\/js\/field-renderers(?:\.min)?\.js$/u.test(path)) {
        code.held += 1;
        await code.ready;
      }
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      // The refusal of a page is the scene's own.
      if (/503/u.test(message.text())) return;
      if (message.type() === 'error' || (scene.engine === 'chromium' && message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    const button = page.locator('#v .sf-view-head-fields [data-field="client"]').first();
    const said = () => page.evaluate(() => {
      const node = document.querySelector('#v .sf-view-head-fields [data-field="client"]');
      const own = node?.closest('sf-button') ?? node;
      return {text: own?.getAttribute('text'), title: own?.getAttribute('title')};
    });
    const list = page.locator(inWindow('client', 'sf-input-choice'));
    const row = (label) => list.getByText(label, {exact: true}).filter({visible: true}).first();
    const apply = () => page.getByRole('button', {name: /^Применить/u}).filter({visible: true}).first().click();
    const shot = (what) => (SHOTS ? page.screenshot({path: join(SHOTS, `head-options-${name.replaceAll(' ', '-')}-${what}.png`)}) : null);
    try {
      await page.goto('http://probe.test/');
      if (scene.kind === 'table') {
        host.open();
        await tableFilter({page, host, fail, shot});
        continue;
      }
      await button.waitFor({state: 'visible', timeout: 20000});
      if (scene.kind === 'late') {
        host.open();
        await early({page, code, name, fail, button, said, shot});
        continue;
      }
      await page.evaluate(() => globalThis.SF.whenFieldRenderers());
      if (EMPTY) {
        await button.click();
        await list.waitFor({state: 'attached'});
        await page.waitForTimeout(1000);
        const old = {...await said(), rows: await list.locator('.sf-choice-input').count(), requests: host.asked.length};
        results.push({scene: name, old});
        if (old.rows !== 0 || old.requests !== 0 || !/42$/u.test(old.title ?? '')) fail('the build before the change opens it empty and says the number', old);
        await shot('empty');
        continue;
      }
      if (scene.kind === 'none') {
        await page.waitForTimeout(1500);
        results.push({scene: name, requests: host.asked.length});
        if (host.asked.length) fail('no request while nothing is chosen and no window is open', host.asked);
        continue;
      }
      for (let wait = 0; wait < 100 && !host.asked.length; wait += 1) await page.waitForTimeout(100);
      const silent = await said();
      if (silent.text !== 'Клиент 1' || silent.title) fail('the count alone while the address is silent', silent);
      host.open();
      await page.waitForTimeout(700);
      const known = await said();
      results.push({scene: name, silent, known, before: host.asked.length});
      if (known.text !== 'Клиент 1' || !/Ромашка$/u.test(known.title ?? '')) fail('the name once it has come', known);
      if (host.asked.length !== 1) fail('one request for a kept condition', host.asked);

      await button.click();
      await row('Клиент № 1').waitFor();
      if (!await list.locator('input:checked, [aria-checked="true"]').count()) fail('the chosen row is ticked');
      await page.waitForTimeout(400);
      const searchRow = await list.locator('input[type="search"]').count();
      if (Boolean(searchRow) !== scene.searchable) fail('the search row only where the host searches', searchRow);
      await shot('window');

      if (scene.searchable) {
        await list.locator('input[type="search"]').fill('пчелка');
        await row('Пчёлка').waitFor();
        await row('Пчёлка').click();
      } else {
        host.refuse = true;
        await row('Клиент № 50').scrollIntoViewIfNeeded();
        const more = list.locator('.sf-choice-more');
        const retry = list.getByRole('button', {name: 'Повторить'});
        await page.waitForTimeout(500);
        if (!await retry.count()) await more.first().click();
        await retry.first().waitFor();
        if (!await row('Клиент № 50').count()) fail('the rows before stay under the refusal');
        host.refuse = false;
        await retry.first().click();
        await row('Пчёлка').waitFor();
        await row('Пчёлка').scrollIntoViewIfNeeded();
        await row('Пчёлка').click();
      }
      const before = host.asked.length;
      await apply();
      await page.waitForTimeout(700);
      const chosen = await said();
      Object.assign(results.at(-1), {chosen, requests: host.asked.length});
      if (chosen.text !== 'Клиент 2' || !/Ромашка/u.test(chosen.title ?? '') || !/Пчёлка/u.test(chosen.title ?? '')) fail('both are named', chosen);
      if (host.asked.length !== before) fail('no request for a name seen in the window', host.asked.slice(before));

      // The field with its own options, as before.
      const own = page.locator('#v .sf-view-head-fields [data-field="status"]').first();
      const title = await own.evaluate((node) => (node.closest('sf-button') ?? node).getAttribute('title'));
      if (!/Старый$/u.test(title ?? '')) fail('a field with its own options says their names', title);
      await own.click();
      const rows = page.locator(inWindow('status', '.sf-choice-input'));
      await rows.first().waitFor({state: 'attached'});
      if (await rows.count() !== 2) fail('its two options', await rows.count());
      if (host.asked.length !== before) fail('it asks for nothing', host.asked.slice(before));
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    finally {
      if (errors.length) fail('console', errors);
      host.open();
      code.come();
      await context.close();
    }
  }
} finally {
  for (const browser of Object.values(running)) await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-head-options', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
