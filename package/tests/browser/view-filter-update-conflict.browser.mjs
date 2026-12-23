#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// sf-view 1.53.0, simai.dataview-port 1.18.0 (desk notes N4 and N5 of the
// edition's acceptance, ui-control 748cca49f).
//
// N5: a host that declares 1.18.0 is taken (sf-view 1.52.0 threw in
// setHostPort): the list and its head come.
// N4: a saved filter is open (echo.saved_filter f1) with other conditions on
// screen, so the head offers «Сохранить» beside the set. The host holds the
// filter at revision r2 while its list says r1 (someone wrote it meanwhile).
// A real press on «Сохранить» sends filter.update with r1 and is answered
// conflict (current_revision r2); «Сохранить» stays; a second real press must
// send r2 -- the revision of the host's latest answer -- and is applied, after
// which the button goes (the set holds what is on screen). Before 1.53.0 the
// second press sent r1 again and got the same conflict until a reload.
// Hosts:
// - revision: 1.18.0, the conflict carries current_revision alone;
// - list: 1.18.0, the conflict also carries data.saved_filters (r2);
// - v117: a 1.17.0 host announcing saved-filters (the same fix on the edition
//   hosts speak today).
// - gone: 1.18.0, the conflict carries current_revision and data.saved_filters
//   without f1 (the set was deleted meanwhile; desk note N3 of view 1.28.2);
// - gone-bare: the same list, no current_revision.
// Scenes: revision at 1440 light (three loads), 1440 dark, 768 light and 390
// light (the phone strip); list and v117 at 1440 light and 390 light; gone at
// 1440 light (three loads), 1440 dark, 768 light and 390 light; gone-bare at
// 1440 light and 390 light. Console clean (errors and warnings) in every load.
//
// sf-view 1.53.1 (desk notes N1 and N3, ui-control
// control/evidence/2026-12-21-view-conflict-n1-n3):
// N1: the conflict notice («Данные изменились…») must be on screen after the
// conflict; the probe recorded it before and now fails without it.
// N3: on the gone hosts the view takes the list as the host sent it (f1 gone,
// f2 kept), «Сохранить» beside the set goes (nothing is written into a set the
// host no longer lists, no stale revision is sent again), «Сохранить фильтр»
// offers the conditions as a new set, the conditions stay on screen, the
// notice stays. Before 1.53.1 «Сохранить» stayed and a press on it did nothing.
//
// Round 2 (desk RETURN B1, ui-control 22d2a256c): on every gone load (1440,
// 768 and 390 x3) a real press on «Сохранить фильтр», the name typed, and a
// real press on the sheet's «Сохранить» with the notice left as it is: the
// view closes its own conflict notice when «Сохранить фильтр» opens (at 390
// the warning, which stays until closed, stood over the sheet's foot and took
// the press), filter.save goes out as a create (no id, no revision) with the
// conditions on screen, and the head names the new set. Desk N1: the notice is
// waited for with a timeout, not read once.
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

const HOSTS = {
  revision: {version: '1.18.0', listInConflict: false},
  list: {version: '1.18.0', listInConflict: true},
  v117: {version: '1.17.0', listInConflict: false},
  gone: {version: '1.18.0', listInConflict: 'gone', revisionInConflict: true},
  'gone-bare': {version: '1.18.0', listInConflict: 'gone', revisionInConflict: false},
};
const GONE = (host) => HOSTS[host].listInConflict === 'gone';

const PAGE = (theme, host) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'dv18', pluginListVersion: 'dv18', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Сайты" heading="Сайты" head="list" collection="sites" size="1/2" preferences-key="dv18-${host}">
  <sf-view-table slot="content" aria-label="Сайты"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[host])};
  var ST=[{value:'new',label:'Новый'},{value:'live',label:'Работает'},{value:'off',label:'Выключен'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'domain',label:'Домен',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'domain',label:'Домен'}];
  var ROWS=[];for(var i=0;i<12;i++)ROWS.push({id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+(i+1),status:ST[i%3].value,domain:'site'+(i+1)+'.test'});
  var VIEWS=[{key:'all',label:'Все сайты',level:'system',revision:'1',query:{filters:{}}}];
  // The list says r1; the host holds r2 (written meanwhile by someone else).
  var SAVED={id:'f1',name:'Новые сайты',kind:'own',mine:true,fields:['status'],filters:{status:{operator:'in',values:['new']}},revision:'r1'};
  var held='r2';
  // Another own set, kept by the host when f1 is deleted (the gone hosts).
  var OTHER={id:'f2',name:'Другой набор',kind:'own',mine:true,fields:['status'],filters:{status:{operator:'in',values:['off']}},revision:'q1'};
  var ON_SCREEN={status:{operator:'in',values:['live']}};
  var first=true;
  window.__intents=[];
  var list=function(revision){return [Object.assign({},SAVED,{revision:revision}),OTHER]};
  var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
  var port={version:HOST.version,capabilities:['row-actions','saved-views','create-record','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
      if(intent==='query.change'){var qy=p.query||{},per=+qy.per_page||8,page=+qy.page||1;
        var opening=first;first=false;
        var filters=opening?ON_SCREEN:(qy.filters||{});
        var data={columns:COLS,records:ROWS.slice((page-1)*per,page*per),total:ROWS.length,saved_views:VIEWS,
          echo:{filters_chosen:qy.filters_chosen||['status'],filters:filters,search:qy.search||'',sort:qy.sort||[],page:page,per_page:per,
            saved_filter:opening?'f1':(qy.saved_filter===undefined?'f1':qy.saved_filter),view:qy.view||{id:'all',type:'table'}}};
        if(opening)data.saved_filters=list('r1');
        return Promise.resolve({answer:'applied',sequence:p.sequence,data:data})}
      if(intent==='filter.update'){
        if(String(p.revision)!==held){
          var conflict={answer:'conflict',reason:'revision'};
          if(HOST.revisionInConflict!==false)conflict.current_revision=held;
          // gone: f1 was deleted meanwhile, the list the host sends holds f2 alone.
          if(HOST.listInConflict==='gone')conflict.data={saved_filters:[OTHER]};
          else if(HOST.listInConflict)conflict.data={saved_filters:list(held)};
          return Promise.resolve(conflict)}
        held='r3';SAVED=Object.assign({},SAVED,{fields:p.fields,filters:p.filters});
        return Promise.resolve({answer:'applied',data:{saved_filters:list(held)}})}
      // A new set from the conditions on screen (round 2): the host answers with its list.
      if(intent==='filter.save'){var f=p.filter||{};var made={id:'f3',name:f.name,kind:'own',mine:true,fields:f.fields,filters:f.filters,revision:'n1',shared:!!f.shared,default:!!f.default};
        return Promise.resolve({answer:'applied',data:{saved_filters:[OTHER,made]}})}
      if(intent==='view.open')return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}});
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){table.setFilterFields&&table.setFilterFields(FIELDS);
    try{view.setHostPort(port);window.__taken=true}catch(error){window.__taken=false;window.__refused=String(error&&error.message)}});
})();
</script></body></html>`;

const SCENES = {
  revision: [{width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 1}],
  list: [{width: 1440, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 1}],
  v117: [{width: 1440, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 1}],
  gone: [{width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 3}],
  'gone-bare': [{width: 1440, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 1}],
};

// The «Сохранить» beside the set: the desktop row's, or the phone strip's.
// sf-button hands its data-* attributes to its own <button> (the host is display: contents).
const UPDATE = '#v .sf-view-head-filter-update button, #v .sf-view-head-fields button[data-filter-update]';
const shownUpdate = (page) => page.evaluate((css) => [...document.querySelectorAll(css)]
  .some((node) => !node.closest('[hidden]') && node.getClientRects().length && node.getBoundingClientRect().width > 0), UPDATE);
// «Сохранить фильтр» (a new set from the conditions on screen): the desktop row's, or the phone strip's.
const shownSaveNew = (page) => page.evaluate(() => [...document.querySelectorAll('#v button')]
  .some((node) => !node.closest('[hidden]') && node.getClientRects().length && node.getBoundingClientRect().width > 0
    && /Сохранить фильтр/u.test(node.innerText || node.textContent || '')));
// The «Сохранить фильтр» opener (desktop row or phone strip), the save window's own «Сохранить».
const SAVE_NEW = '#v .sf-view-head-save button, #v button[data-head-open="save"], #v [data-head-open="save"] button';
const SHEET_SAVE = 'button[data-act="filter-save"], [data-act="filter-save"] button';
const NEW_NAME = 'Работающие сайты';
const updates = (page) => page.evaluate(() => window.__intents.filter((one) => one.intent === 'filter.update').map((one) => one.payload));

const failures = [];
const results = [];
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const host of Object.keys(HOSTS)) for (const scene of SCENES[host]) for (let load = 1; load <= scene.loads; load += 1) {
    const tag = `${host} ${scene.width} ${scene.theme} load ${load}`;
    const fail = (check, got) => failures.push({scene: tag, check, got});
    const height = scene.width < 768 ? 844 : 900;
    const context = await browser.newContext({viewport: {width: scene.width, height}, colorScheme: scene.theme, hasTouch: scene.width < 768});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, host)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      const text = message.text();
      if (message.type() === 'error' || (message.type() === 'warning' && !/preload/u.test(text))) errors.push(`${message.type()}: ${text.slice(0, 200)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto('http://probe.test/');
    const decided = await page.waitForFunction(() => window.__taken !== undefined, null, {timeout: 20000}).then(() => true, () => false);
    const taken = decided ? await page.evaluate(() => ({taken: window.__taken, refused: window.__refused ?? null})) : null;
    if (!taken?.taken) { fail(`the ${HOSTS[host].version} host was refused`, taken); await context.close(); continue; }
    const came = await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0, null, {timeout: 20000}).then(() => true, () => false);
    if (!came) { fail('the list did not come', null); await context.close(); continue; }
    await page.evaluate(() => document.fonts.ready);
    const offered = await page.waitForFunction((css) => [...document.querySelectorAll(css)]
      .some((node) => !node.closest('[hidden]') && node.getClientRects().length && node.getBoundingClientRect().width > 0), UPDATE, {timeout: 8000}).then(() => true, () => false);
    if (!offered) { fail('«Сохранить» beside the open set is not offered', await page.evaluate(() => window.__intents.map((one) => one.intent))); await context.close(); continue; }
    await page.waitForTimeout(300);
    const phone = await page.evaluate(() => document.querySelector('#v .sf-view-head')?.hasAttribute('data-phone') ?? false);

    // 1. The first real press: the stale revision of the list, answered conflict.
    await page.locator(UPDATE).filter({visible: true}).first().click({timeout: 5000}).catch((error) => fail('«Сохранить» could not be pressed', String(error.message).slice(0, 160)));
    await page.waitForFunction(() => window.__intents.some((one) => one.intent === 'filter.update'), null, {timeout: 5000}).catch(() => {});
    await page.waitForTimeout(500);
    const afterFirst = await updates(page);
    if (afterFirst.length !== 1 || String(afterFirst[0]?.revision) !== 'r1') fail('the first press did not send the list\'s revision r1', afterFirst);
    // Desk N1 (round 2): waited for with a timeout, not read once.
    // A deleted set has its own words since 1.53.11: there is nothing to repeat.
    const said = GONE(host) ? 'Этот фильтр уже удалён' : 'Данные изменились';
    const conflictSaid = await page.waitForFunction((said) => document.body.innerText.includes(said), said, {timeout: 5000}).then(() => true, () => false);
    // N1: the notice is asserted, not only recorded.
    if (!conflictSaid) fail(`the conflict notice «${said}» is not shown after the conflict`, null);
    if (GONE(host) && await page.evaluate(() => document.body.innerText.includes('повторите действие'))) fail('a deleted set is asked to be written again', null);

    if (GONE(host)) {
      // N3: the set was deleted meanwhile. «Сохранить» beside it goes (the head is drawn again).
      const went = await page.waitForFunction((css) => ![...document.querySelectorAll(css)]
        .some((node) => !node.closest('[hidden]') && node.getClientRects().length && node.getBoundingClientRect().width > 0), UPDATE, {timeout: 3000}).then(() => true, () => false);
      if (!went) fail('«Сохранить» beside a set the host no longer lists stays after the conflict', null);
      const saveNew = await shownSaveNew(page);
      if (!saveNew) fail('«Сохранить фильтр» is not offered for the conditions on screen', null);
      const state = await page.evaluate(() => {
        const view = document.getElementById('v');
        return {saved: (view.savedFilters ?? []).map((one) => `${one.id}:${one.revision}`), status: view.query?.filters?.status ?? null,
          named: (document.querySelector('#v .sf-view-head')?.innerText ?? '').includes('Новые сайты')};
      });
      if (state.saved.join(',') !== 'f2:q1') fail('the view did not take the host\'s list (f2 alone)', state.saved);
      if (JSON.stringify(state.status?.values ?? null) !== '["live"]') fail('the conditions on screen did not stay', state.status);
      if (state.named) fail('the head still names the deleted set', null);
      // Nothing is written into the gone set: no press is possible, and nothing is sent by itself.
      await page.waitForTimeout(600);
      const sent = await updates(page);
      if (sent.length !== 1) fail('filter.update was sent again after the set was gone', sent.map((one) => one.revision ?? null));
      const noticeStays = await page.evaluate((said) => document.body.innerText.includes(said), said);
      if (!noticeStays) fail('the conflict notice went with the head\'s draw', null);

      // Round 2 (desk B1): the way on, by real presses, the notice left as it is.
      const saved = {};
      if (saveNew) {
        await page.locator(SAVE_NEW).filter({visible: true}).first().click({timeout: 5000}).catch((error) => fail('«Сохранить фильтр» could not be pressed', String(error.message).slice(0, 160)));
        const input = page.locator('[data-name] input').filter({visible: true}).first();
        const opened = await input.waitFor({state: 'visible', timeout: 5000}).then(() => true, () => false);
        if (!opened) fail('the «Сохранить фильтр» window did not open', null);
        else {
          // The view's own conflict notice goes when the window opens.
          saved.notice_closed = await page.waitForFunction((said) => !document.body.innerText.includes(said), said, {timeout: 3000}).then(() => true, () => false);
          if (!saved.notice_closed) fail('the conflict notice stays over the «Сохранить фильтр» window', null);
          await input.click();
          await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
          await page.keyboard.type(NEW_NAME);
          // A real press: Playwright refuses it when something else would take it.
          saved.pressed = await page.locator(SHEET_SAVE).filter({visible: true}).first().click({timeout: 5000}).then(() => true, (error) => {
            fail('the window\'s «Сохранить» could not be pressed (covered)', String(error.message).slice(0, 300));
            return false;
          });
          if (saved.pressed) {
            await page.waitForFunction(() => window.__intents.some((one) => one.intent === 'filter.save'), null, {timeout: 5000}).catch(() => {});
            await page.waitForFunction(() => String(document.getElementById('v').query?.saved_filter ?? '') === 'f3', null, {timeout: 5000}).catch(() => {});
            await page.waitForTimeout(600);
          }
          const filterIntents = await page.evaluate(() => window.__intents.filter((one) => one.intent.startsWith('filter.')));
          const saves = filterIntents.filter((one) => one.intent === 'filter.save');
          saved.intents = filterIntents.map((one) => `${one.intent}${one.payload?.id != null ? `(${one.payload.id}@${one.payload.revision ?? '-'})` : ''}`);
          if (saves.length !== 1) fail('exactly one filter.save expected', saved.intents);
          if (filterIntents.filter((one) => one.intent === 'filter.update').length !== 1) fail('filter.update sent again (into the gone set)', saved.intents);
          const payload = saves[0]?.payload;
          if (payload) {
            if ('id' in payload || 'revision' in payload || 'id' in (payload.filter ?? {}) || 'revision' in (payload.filter ?? {})) fail('filter.save carries an id or a revision (not a create)', payload);
            if (payload.filter?.name !== NEW_NAME) fail('filter.save does not carry the typed name', payload.filter?.name);
            if (JSON.stringify(payload.filter?.filters?.status?.values ?? null) !== '["live"]') fail('filter.save does not carry the conditions on screen', payload.filter?.filters);
          }
          const after = await page.evaluate(() => ({open: document.getElementById('v').query?.saved_filter ?? null,
            head: (document.querySelector('#v .sf-view-head')?.innerText ?? '').replace(/\s+/gu, ' ')}));
          saved.open = after.open;
          saved.head_names_new = after.head.includes(NEW_NAME);
          if (String(after.open) !== 'f3') fail('the new set is not the open one', after.open);
          if (!saved.head_names_new) fail('the head does not name the new set', after.head.slice(0, 200));
          if (after.head.includes('Новые сайты')) fail('the head names the gone set after the save', after.head.slice(0, 200));
        }
      }
      if (errors.length) fail('console', errors);
      if (load === 1) results.push({host, version: HOSTS[host].version, width: scene.width, theme: scene.theme, phone,
        revisions: sent.map((one) => one.revision ?? null), conflict_said: conflictSaid, update_after_conflict: !went,
        save_new_offered: saveNew, saved_filters: state.saved, conditions: state.status, notice_stays: noticeStays, save_new: saved});
      await context.close();
      continue;
    }

    const stays = await shownUpdate(page);
    if (!stays) fail('«Сохранить» is gone after the conflict', null);

    // 2. The second real press: the revision of the host's latest answer.
    if (stays) {
      await page.locator(UPDATE).filter({visible: true}).first().click({timeout: 5000}).catch((error) => fail('«Сохранить» could not be pressed again', String(error.message).slice(0, 160)));
      await page.waitForFunction(() => window.__intents.filter((one) => one.intent === 'filter.update').length > 1, null, {timeout: 5000}).catch(() => {});
      await page.waitForTimeout(600);
    }
    const all = await updates(page);
    const second = all[1] ?? null;
    if (String(second?.revision) !== 'r2') fail('the second press did not carry the host\'s revision r2', all.map((one) => one.revision ?? null));
    if (second && (second.id !== 'f1' || !Array.isArray(second.fields) || typeof second.filters !== 'object')) fail('the second filter.update is not the 1.18.0 payload', second);
    const goneAfter = !(await shownUpdate(page));
    if (String(second?.revision) === 'r2' && !goneAfter) fail('«Сохранить» stays after the applied write', null);
    if (errors.length) fail('console', errors);
    if (load === 1) results.push({host, version: HOSTS[host].version, width: scene.width, theme: scene.theme, phone,
      revisions: all.map((one) => one.revision ?? null), conflict_said: conflictSaid, button_after_applied: !goneAfter});
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({probe: 'view-filter-update-conflict', scenes: results.length, failures: failures.length, results, failed: failures}, null, 1));
if (failures.length) {
  console.error(`view-filter-update-conflict: ${failures.length} failure(s); first: ${JSON.stringify(failures[0])}`);
  process.exit(1);
}
