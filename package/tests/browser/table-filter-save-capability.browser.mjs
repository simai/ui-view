#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Larena, 2026-12-22: on a host that keeps no views, «Сохранить» came beside
// the conditions of the table's own toolbar (a list without head="list") and a
// press ended in «Хост не поддерживает это действие». What that toolbar saves
// is a saved view (view.save, the capability saved-views), which the bookmark
// beside «Фильтр» already asked; a saved filter (saved-filters, filter.*) is
// the list head's and gives this toolbar nothing to save with.
// By real presses: «Фильтр», a field, a chip, a condition, «Применить»; then
// - without saved-views (none; saved-filters announced; the saved_filters list
//   sent, the transition reading): no «Сохранить», no bookmark, the filter
//   window is the fields alone, no save reaches the host, no refusal is said;
// - with saved-views (alone, and with saved-filters): as before -- the
//   bookmark, the window's two tabs, «Сохранить» sends view.save once and goes;
// - a table standing alone keeps its templates: «Сохранить» raises
//   sf-view-table-template-save; filter-templates="false" takes it away.
// - a list with row marks and no saved views (marks): a press on the words of a
//   field sets that field and marks no row, and a row marked before stays marked
//   (2026-12-29: the sheet's label ticked «выбрать все строки»). In every scene
//   each label of the window answers for its own box and no id is on the page twice.
// 1440 light (three loads), 1440 dark, 768; at 390 the compact toolbar, whose
// filter sheet offers the same window. Console clean in every load (the
// Framework's own dated note on sf-tab-change, sf-menu-context's, is not ours).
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
  none: {capabilities: ['row-actions'], keeps: false},
  marks: {capabilities: ['row-actions', 'bulk-actions'], marks: true, keeps: false},
  filters: {version: '1.18.0', capabilities: ['row-actions', 'saved-filters'], keeps: false},
  listed: {capabilities: ['row-actions'], list: true, keeps: false},
  views: {capabilities: ['row-actions', 'saved-views'], keeps: true},
  both: {version: '1.18.0', capabilities: ['row-actions', 'saved-views', 'saved-filters'], keeps: true},
  alone: {alone: '', keeps: true},
  aloneOff: {alone: ' filter-templates="false"', keeps: false},
};
const PAGE = (theme, name) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'fs', pluginListVersion: 'fs', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
${HOSTS[name].alone === undefined ? `<sf-view id="v" aria-label="Сайты">
  <sf-view-table id="t" slot="content" aria-label="Сайты"${HOSTS[name].marks ? ' selectable="true"' : ''}></sf-view-table>
  <sf-pagination slot="pagination" page-size="8"></sf-pagination>
</sf-view>` : `<sf-view-table id="t" aria-label="Сайты" toolbar="true"${HOSTS[name].alone}></sf-view-table>`}</main>
<script>
(function(){
  var HOST=${JSON.stringify(HOSTS[name])};
  var ST=[{value:'new',label:'Новый'},{value:'live',label:'Работает'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'domain',label:'Домен',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'domain',label:'Домен'}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,domain:'site'+i+'.test'}});
  window.__saves=[];
  var view=document.getElementById('v'),table=document.getElementById('t');
  table.addEventListener('sf-view-table-template-save',function(e){if(!view)window.__saves.push({intent:'template-save',payload:e.detail})});
  customElements.whenDefined('sf-view-table').then(function(){
    if(!view){table.setColumns&&table.setColumns(COLS);table.setRows(ROWS);table.setFilterFields(FIELDS);return}
    customElements.whenDefined('sf-view').then(function(){table.setFilterFields(FIELDS);if(HOST.marks)view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort({version:HOST.version||'1.15.0',capabilities:HOST.capabilities,
      describe:function(){return {fields:FIELDS}},
      raise:function(intent,p){p=p||{};if(/save|filter\\./.test(intent))window.__saves.push({intent:intent,payload:JSON.parse(JSON.stringify(p))});
        if(intent==='query.change'){var data={columns:COLS,records:ROWS,total:3};if(HOST.list)data.saved_filters=[];if(HOST.marks)data.bulk_actions=[{key:'archive',label:'В архив'}];
          return Promise.resolve({answer:'applied',sequence:p.sequence,data:data})}
        return Promise.resolve({answer:'applied'})}})})});
})();
</script></body></html>`;

const SHOTS = process.env.PROBE_SHOTS;
const REFUSED = 'Хост не поддерживает это действие';
const failures = [];
const results = [];
const browser = await chromium.launch({ignoreDefaultArgs: ['--hide-scrollbars'], ...(process.env.PROBE_CHANNEL ? {channel: process.env.PROBE_CHANNEL} : {})});
const SCENES = [{width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 1}];
try {
  for (const name of Object.keys(HOSTS)) for (const scene of SCENES) for (let load = 1; load <= scene.loads; load += 1) {
    const {keeps} = HOSTS[name];
    const tag = `${name} ${scene.width} ${scene.theme} load ${load}`;
    const fail = (check, got = null) => failures.push(`${tag}: ${check}${got === null ? '' : ` ${JSON.stringify(got)}`}`);
    const context = await browser.newContext({viewport: {width: scene.width, height: 900}, colorScheme: scene.theme});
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
    page.on('console', (message) => { if (message.type() === 'error' || (message.type() === 'warning' && !/preload|event sf-tab-change was due to leave/u.test(message.text()))) errors.push(message.text().slice(0, 200)); });
    const shot = async (what) => { if (SHOTS && load === 1) await page.screenshot({path: join(SHOTS, `save-${name}-${scene.width}-${scene.theme}-${what}.png`)}); };
    try {
      await page.goto('http://probe.test/');
      const compact = scene.width < 600;
      const opener = page.locator(compact ? '#t .sf-table-list-filter button' : '#t .sf-table-toolbar-start sf-button button').first();
      await opener.waitFor({state: 'visible', timeout: 20000});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      if (!compact) {
        const bookmark = await page.locator('#t .sf-table-toolbar-start sf-button-icon[icon="bookmark_add"] button').count();
        if (Boolean(bookmark) !== keeps) fail('the bookmark', bookmark);
      }
      await opener.click();
      // At 390 the filter is the bottom sheet, its buttons at the sheet's foot (1.46.14).
      const body = compact ? '.sf-table-filter-sheet' : '.sf-table-context-menu';
      const apply = page.locator(compact ? '[data-sf-drawer-foot]' : body).getByRole('button', {name: /^Применить/u});
      const sheet = page.locator(body).first();
      await sheet.waitFor({state: 'visible'});
      const tab = page.locator(`${body} [role="tab"]`);
      await page.waitForTimeout(300);
      const tabs = await tab.count();
      await shot('window');
      if ((tabs === 2) !== keeps) fail('the window has tabs', tabs);
      if (!keeps && await page.locator('[data-filter-template-list]').count()) fail('the window lists templates');
      if (tabs) await tab.nth(1).click();
      // The field «Состояние» on, then «Применить».
      const marked = () => page.locator('#t :is([data-sf-row-box], .sf-table-list-item input[type="checkbox"]):checked').count();
      if (HOSTS[name].marks) {
        await page.locator('#t :is([data-sf-row-box], .sf-table-list-item input[type="checkbox"])').first().evaluate((box) => box.click());
        await page.waitForTimeout(200);
      }
      const before0 = await marked();
      if (before0 !== (HOSTS[name].marks ? 1 : 0)) fail('the row marked before the press', before0);
      const labels = await sheet.evaluate((root) => {
        const ids = [...document.querySelectorAll('[id]')].map((node) => node.id);
        return {strangers: [...root.querySelectorAll('label')].filter((label) => label.htmlFor && !label.contains(label.control)).map((label) => label.htmlFor),
          twice: [...root.querySelectorAll('[id]')].map((node) => node.id).filter((id) => ids.indexOf(id) !== ids.lastIndexOf(id))};
      });
      if (labels.strangers.length || labels.twice.length) fail('a label of the window answers for another box', labels);
      await sheet.getByText('Состояние', {exact: true}).first().click();
      await page.waitForTimeout(200);
      if (await marked() !== before0) fail('a press in the window changed the marked rows', await marked());
      await apply.click();
      const chip = page.locator('#t .sf-tag').first();
      await chip.waitFor({state: 'visible'});
      await chip.click();
      // The option's own box: a press on its words ticks nothing
      // (desk, 2026-12-23); that it is ticked the chip says below.
      const before = (await chip.innerText()).trim();
      const option = page.locator(`${body} div`).filter({has: page.locator('sf-checkbox')}).filter({hasText: /^\s*Новый\s*$/u}).last();
      await option.locator('.sf-checkbox-box').click();
      await apply.click();
      await page.waitForTimeout(500);
      const after = (await chip.innerText()).trim();
      if (after === before) fail('the chip says the condition', after);
      const save = page.locator('#t .sf-table-toolbar').getByRole('button', {name: 'Сохранить', exact: true});
      const offered = await save.count();
      await shot('condition');
      if (Boolean(offered) !== (keeps && !compact)) fail('«Сохранить» beside the condition', offered);
      if (offered) { await save.click(); await page.waitForTimeout(400); }
      if (!keeps && await page.getByText(REFUSED).count()) fail(`«${REFUSED}» was said`);
      const saves = await page.evaluate(() => window.__saves);
      const wanted = keeps && !compact ? [name === 'alone' ? 'template-save' : 'view.save'] : null;
      if (wanted && JSON.stringify(saves.slice(-1).map((one) => one.intent)) !== JSON.stringify(wanted)) fail('the save the host got', saves);
      if (!keeps && saves.length) fail('a save reached the host', saves);
      if (wanted && await save.count()) fail('«Сохранить» stays after the save');
      results.push({tag, tabs, chip: [before, after], offered, saves: saves.map((one) => one.intent)});
    } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 2).join(' ')); }
    if (errors.length) fail('console', errors.slice(0, 2));
    await context.close();
  }
} finally { await browser.close(); }
if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) { console.error(failures.slice(0, 40).join('\n')); process.exit(1); }
console.log('TABLE_FILTER_SAVE_CAPABILITY_OK');
