#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-30: a filter field whose options are at an address opened its
// window empty in the list's head, and the button said the value's number. The
// host here answers as Larena's filter-options address: 50 a page, no search.
// By real presses, at 1440 and 390, light and dark:
// - a kept condition: the count alone while the address is silent, then the name;
// - the window: the chosen row ticked, the next page by the scroll or «Показать
//   ещё», a refusal of a page said with «Повторить», no search row;
// - a row of the second page applied is named with no request of its own;
// - a host that searches: the row comes with the first answer, and «пчелка»
//   shows «Пчёлка».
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
  var FIELDS=[{key:'client',label:'Клиент',type:'record',filter:{control:'entity-multi-select',operators:['eq','in'],defaultOperator:'in',optionsSource:{type:'endpoint',url:'/options?field_key=client'}}}];
  var kept={client:{operator:'in',values:['42']}};
  window.__asked=[];
  var port={version:'1.19.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:[]}});
      var q=p.query||{},first=!window.__asked.length,filters=first?kept:q.filters||{};window.__asked.push(q);
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Заявка',role:'title'}],records:[{id:'r1',revision:'1',actions:['view'],title:'Заявка 1'}],total:1,saved_filters:[],
        echo:{filters_chosen:['client'],filters:filters,search:'',sort:[],page:1,per_page:20,saved_filter:null}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const CLIENTS = Array.from({length: 120}, (_, at) => ({value: String(at + 1), label: at === 41 ? 'Ромашка' : at === 76 ? 'Пчёлка' : `Клиент № ${at + 1}`}));
const SCENES = [[1440, 'light'], [1440, 'dark'], [390, 'light'], [390, 'dark']].flatMap(([width, theme]) => [false, true].map((searchable) => ({width, theme, searchable})));
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const scene of SCENES) {
    const name = `${scene.width} ${scene.theme}${scene.searchable ? ' search' : ''}`;
    const fail = (check, got = null) => failures.push({scene: name, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    const host = {asked: [], refuse: false, open: null};
    host.ready = new Promise((done) => { host.open = done; });
    await context.route('http://probe.test/**', async (route) => {
      const url = new URL(route.request().url());
      const path = decodeURIComponent(url.pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme)});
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
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    const button = page.locator('#v .sf-view-head-fields [data-field="client"]').first();
    const said = () => page.evaluate(() => {
      const node = document.querySelector('#v .sf-view-head-fields [data-field="client"]');
      const own = node?.closest('sf-button') ?? node;
      return {text: own?.getAttribute('text'), title: own?.getAttribute('title')};
    });
    const list = page.locator('[data-sf-filter-window="client"] sf-input-choice');
    const row = (label) => list.getByText(label, {exact: true}).filter({visible: true}).first();
    const apply = () => page.getByRole('button', {name: /^Применить/u}).filter({visible: true}).first().click();
    try {
      await page.goto('http://probe.test/');
      await button.waitFor({state: 'visible', timeout: 20000});
      await page.evaluate(() => globalThis.SF.whenFieldRenderers());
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
      if (SHOTS) await page.screenshot({path: join(SHOTS, `head-options-${scene.width}-${scene.theme}-${scene.searchable}.png`)});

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
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-head-options', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
