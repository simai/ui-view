#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// 2026-12-23, found beside Larena's report: after a saved filter was refused,
// «Сохранить» stood beside it and a press wrote an empty set over the filter.
// A saved filter is written over only when the host gave its contents and the
// person changed them. By real presses, in the list head (head="list"):
// - forbidden, invalid, away, broken: the filter does not open (refused for
//   access, refused for the query, unavailable, a broken call): no
//   «Сохранить»; where «Фильтр» is not off, «Обновить» of its menu is off,
//   and after «Поля» was changed there is still nothing to write it with;
// - late: the next filter's answer is still on the way: no «Сохранить»;
// - other: «Обновить» of a filter that is not the open one is off;
// - hidden: a filter opened with a condition on a field the list does not
//   describe, changed: «Сохранить» keeps that condition;
// - new: saved as a new set, and another filter opened before the answer:
//   the new set is not chosen over it;
// - plain: opened and changed: «Сохранить» writes it, as before.
// 1440, 768 and 390 light, three loads each; 1440 and 390 dark; the console
// clean in every load.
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
  forbidden: {open: 'Оклад', answer: {answer: 'refused', reason: 'storage_property_access_denied', message: 'Нет права на поле «Оклад»'}, off: true},
  invalid: {open: 'Оклад', answer: {answer: 'refused', reason: 'filter_field_invalid', message: 'Поле «Оклад» недоступно в фильтре'}},
  away: {open: 'Оклад', answer: {answer: 'unavailable'}},
  broken: {open: 'Оклад', answer: null},
  late: {open: 'Новые', then: 'Оклад', hold: true},
  other: {open: 'Новые', other: true},
  hidden: {open: 'Новые с окладом', keeps: true},
  new: {open: 'Новые', then: 'Новые с окладом', fresh: true},
  plain: {open: 'Новые'},
};
const PAGE = (theme, name) => `<!doctype html>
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
</sf-view></main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[name])};
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'},{key:'day',label:'День',property_type:'date'}];
  var ROWS=[1,2,3,4].map(function(i){return {id:'p'+i,revision:'1',actions:['view'],title:'Сотрудник '+i,status:ST[i%2].value,city:'Город '+i,day:new Date().toISOString().slice(0,10)}});
  window.__intents=[];
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  var PAY={salary:{operator:'gt',value:'100'}},NEW={status:{operator:'in',values:['new']}};
  var SAVED=[{id:'f-pay',name:'Оклад',kind:'own',revision:'r1',fields:['salary'],filters:PAY},
    {id:'f-new',name:'Новые',kind:'own',revision:'r1',fields:['status','city'],filters:NEW},
    {id:'f-mix',name:'Новые с окладом',kind:'own',revision:'r1',fields:['status','city','salary'],filters:Object.assign({},NEW,PAY)}];
  var port={version:'1.18.0',capabilities:['row-actions','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
      if(intent==='filter.save'&&HOST.fresh){var made=Object.assign({id:'f-made',kind:'own',revision:'r1'},p.filter);
        return new Promise(function(done){setTimeout(function(){SAVED=SAVED.concat([made]);window.__made=true;done({answer:'applied',data:{saved_filters:SAVED}})},4000)})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied',data:{saved_filters:SAVED}});
      var q=p.query||{},pay=q.filters&&q.filters.salary&&!q.filters.status;
      if(pay&&HOST.answer===null)return Promise.reject(new Error('timeout'));
      if(pay&&HOST.answer)return Promise.resolve(Object.assign({sequence:p.sequence},HOST.answer));
      var answer={answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:4,saved_filters:SAVED,
        echo:{filters_chosen:q.filters_chosen||[],filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:1,per_page:8}}};
      return new Promise(function(done){setTimeout(function(){done(answer)},pay&&HOST.hold?2500:0)})}};
  customElements.whenDefined('sf-view').then(function(){table.setFilterFields&&table.setFilterFields(FIELDS);view.setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [
  {width: 1440, theme: 'light', loads: 3},
  {width: 1440, theme: 'dark', loads: 1},
  {width: 768, theme: 'light', loads: 3},
  {width: 390, theme: 'light', loads: 3},
  {width: 390, theme: 'dark', loads: 1},
];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const name of Object.keys(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= scene.loads; load += 1) {
    const host = HOSTS[name];
    const fail = (check, got = null) => failures.push({scene: `${name} ${scene.width} ${scene.theme} load ${load}`, check, got});
    const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, name)});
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
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(message.text()))) errors.push(`${message.type()}: ${message.text().slice(0, 300)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const shot = async (what) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `write-${name}-${scene.width}-${scene.theme}-${what}.png`)}); };
    const head = page.locator('#v .sf-view-head');
    const save = head.getByRole('button', {name: 'Сохранить', exact: true});
    const phone = scene.width < 600;
    const filterButton = page.locator(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button').first();
    const panel = page.locator('.sf-view-head-panel[data-kind="filter"]').filter({visible: true});
    const updates = () => page.evaluate(() => window.__intents.filter((one) => one.intent === 'filter.update').map((one) => one.payload));
    const close = async () => { for (let at = 0; at < 3 && await panel.count(); at += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); } };
    const openWindow = async () => { if (!await panel.count()) await filterButton.click(); await panel.first().waitFor(); await page.waitForTimeout(400); };
    const pick = async (label, wait = 700) => { await openWindow(); await panel.getByText(label, {exact: true}).first().click(); await page.waitForTimeout(wait); await close(); };
    // «⋯» of a filter, then «Обновить»: a menu on a desktop, a sheet on a phone.
    const update = async (id) => {
      await openWindow();
      if (await panel.getByRole('tab').count()) await panel.getByRole('tab').first().click();
      await page.locator(`button[data-saved-menu="${id}"], [data-saved-menu="${id}"] button`).filter({visible: true}).first().click();
      await page.waitForTimeout(600);
      const item = page.getByRole(phone ? 'button' : 'menuitem', {name: 'Обновить'}).filter({visible: true}).last();
      const on = await item.isEnabled();
      await shot('menu');
      if (on) { await item.click(); await page.waitForTimeout(400); }
      for (let at = 0; at < 4 && await page.locator('.sf-view-head-panel, [role="menuitem"]').filter({visible: true}).count(); at += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(350); }
      return on;
    };
    // A field of the open filter taken off by its cross.
    const drop = async (key) => { await page.locator(`#v .sf-view-head-fields [data-unchoose="${key}"] button, #v .sf-view-head-fields button[data-unchoose="${key}"]`).first().click(); await page.waitForTimeout(600); };
    const pressSave = async () => { if (await save.count() && await save.first().isEnabled()) { await save.first().click(); await page.waitForTimeout(400); return true; } return false; };
    const got = {};
    try {
      await page.goto('http://probe.test/');
      await filterButton.waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      await pick(host.open);
      if (host.answer !== undefined) {
        await shot('refused');
        // The notice lies over the phone's sheet and its «Применить»: closed first.
        for (const one of await page.locator('.sf-toast .sf-button-close').all()) await one.click().catch(() => {});
        got.save = await save.count();
        if (got.save) fail('«Сохранить» beside a filter that did not open');
        await pressSave();
        if (!host.off) {
          got.menu = await update('f-pay');
          if (got.menu) fail('«Обновить» of a filter that did not open');
          await openWindow();
          await panel.getByRole('tab', {name: 'Поля'}).click();
          await panel.getByText('Состояние', {exact: true}).first().click();
          await panel.getByRole('button', {name: 'Применить'}).click();
          await page.waitForTimeout(700);
          await shot('changed');
          got.changed = await save.count();
          if (await pressSave()) fail('«Сохранить» after the fields were changed');
        } else if (!await filterButton.isDisabled()) fail('«Фильтр» is off under a refusal of access');
        const sent = await updates();
        if (sent.length) fail('a filter that did not open was written over', sent);
      } else {
        if (await save.count()) fail('«Сохранить» with nothing changed');
        await drop('city');
        if (!await save.count()) fail('«Сохранить» of an opened and changed filter');
        await shot('changed');
        if (host.hold) {
          await pick(host.then, 200);
          got.save = await save.count();
          if (await pressSave()) fail('«Сохранить» while the next filter is on its way');
          if ((await updates()).length) fail('a write while the next filter is on its way', await updates());
        } else if (host.fresh) {
          await openWindow();
          if (await panel.getByRole('tab').count()) await panel.getByRole('tab').first().click();
          await page.getByRole('button', {name: 'Сохранить текущий как новый'}).filter({visible: true}).first().click();
          await page.waitForTimeout(500);
          await page.locator('.sf-view-head-foot button').filter({visible: true, hasText: 'Сохранить'}).first().click();
          await page.waitForTimeout(500);
          await pick(host.then, 200);
          if (await page.evaluate(() => window.__made)) fail('the answer came before the other filter was opened');
          await page.waitForFunction(() => window.__made);
          await page.waitForTimeout(700);
          const open = await page.evaluate(() => document.getElementById('v').query.saved_filter);
          if (open !== 'f-mix') fail('a late answer chose the new set over the open filter', open);
          await shot('late');
        } else if (host.other) {
          got.menu = await update('f-pay');
          if (got.menu) fail('«Обновить» of a filter that is not the open one');
          if ((await updates()).length) fail('another filter was written over', await updates());
        } else {
          await pressSave();
          const sent = await updates();
          const want = host.keeps ? {id: 'f-mix', fields: ['status', 'salary'], filters: ['salary', 'status']} : {id: 'f-new', fields: ['status'], filters: ['status']};
          const read = sent.map((one) => ({id: one.id, fields: one.fields, filters: Object.keys(one.filters).sort()}));
          if (JSON.stringify(read) !== JSON.stringify([want])) fail('what «Сохранить» wrote', read);
        }
      }
      results.push({scene: `${name} ${scene.width} ${scene.theme} load ${load}`, ...got});
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
    if (errors.length) fail('console', errors);
    await context.close();
  }
} finally {
  await browser.close();
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-saved-filter-overwrite', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
