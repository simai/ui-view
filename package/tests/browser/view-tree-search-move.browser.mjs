#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A node moved from a search over a tree (Larena, 2026-12-27), by real presses
// and keys at 1440, 768 and 390 (a touch page at 390), three loads each, the
// console clean. The host answers a search with tree.mode "flattened":
// - the row's menu names «Переместить…» and «Создать внутри», never «Действие»;
// - Esc in the window sends nothing and keeps the search and its row;
// - a place chosen, the button, the host's question confirmed: node.move goes
//   once more with the question's digest, no record.mutate; the list is asked
//   again with the same search, which stays in the field, and shows its row;
// - the same by the keyboard alone, from the row's menu button on.
//
// A table draws no path at a found row today; a list and cards do. Whether it
// should is the owner's to say, so the path is only printed here (`path`), and
// nothing is asked of it. The host writes the place into the name of the found
// row, «Команда (Блог)»: by it, and by the row's parent in the list's own
// records, the answer that came after the move is known to be drawn. The row
// itself stood there before.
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
const PAGE = `<!doctype html>
<html lang="ru" class="theme-light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'search-move', pluginListVersion: 'search-move', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main>
<sf-view id="v" head="list" aria-label="Разделы" collection="sections" size="1/2">
  <sf-view-table slot="content" aria-label="Разделы"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var NAMES={site:'Сайт',blog:'Блог',team:'Команда'};
  window.parent_=['site'];window.sent=[];
  var row=function(id,path){return {id:id,revision:String(window.sent.length),parent:path[path.length-1]||null,path:path.map(function(k){return NAMES[k]}),actions:['view','move','create'],title:NAMES[id]+(path.length?' ('+NAMES[path[path.length-1]]+')':''),has_children:false}};
  var port={version:'1.18.0',capabilities:['row-actions','tree','tree-move','create-record','search'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){
      window.sent.push({intent:intent,search:p.query&&p.query.search,parent:p.parent,confirm:p.confirm});
      if(intent==='query.change'){var found=Boolean(p.query.search);return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Раздел',role:'title'}],records:found?[row('team',window.parent_)]:[row('site',[]),row('blog',[])],total:found?1:2,tree:{mode:found?'flattened':'tree',has_next:false}}})}
      if(intent==='node.targets')return Promise.resolve({answer:'applied',data:{move_targets:{id:p.id,root:false,reorder:false,parents:[{id:'site',label:'Сайт',path:[]},{id:'blog',label:'Блог',path:[]}]}}});
      if(intent==='node.move'){if(!p.confirm)return Promise.resolve({answer:'refused',reason:'confirm_required',data:{confirm:{digest:'d1',summary:'Адреса раздела изменятся.'}}});window.parent_=[p.parent]}
      return Promise.resolve({answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

// In the page. The list was asked again after the move, and the row it holds and
// draws is the one of that answer, under its new parent.
const answerDrawn = ({parent, name}) => {
  const last = (intent) => window.sent.map((one) => one.intent).lastIndexOf(intent);
  return window.sent[last('node.move')]?.confirm === 'd1' && last('query.change') > last('node.move')
    && document.getElementById('v').records?.[0]?.parent === parent
    && document.querySelector('#v [data-row-id="team"]')?.textContent.includes(`Команда (${name})`) === true;
};

const failures = [];
const results = [];
const WINDOW = '.sf-modal[role="dialog"]';
const MENU = '#v [data-row-id="team"] [data-sf-row-menu]';
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});

try {
  for (const width of [1440, 768, 390]) for (let load = 1; load <= 3; load += 1) {
    const phone = width === 390;
    const label = {width, load};
    const errors = [];
    const context = await browser.newContext({viewport: {width, height: 900}, hasTouch: phone, isMobile: phone});
    const page = await context.newPage();
    const want = (ok, got, more) => { if (!ok) failures.push({...label, got, more}); };
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE});
      if (path === '/favicon.ico') return route.fulfill({status: 204, body: ''});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const press = (locator) => (phone ? locator.tap({timeout: 8000}) : locator.click({timeout: 8000}));
    const item = (text) => page.locator('.sf-context-menu--open .sf-context-menu-item').filter({hasText: text}).first();
    const place = (text) => page.locator(`${WINDOW} .sf-radio-button`).filter({hasText: text, visible: true}).first();
    const main = () => page.locator(`${WINDOW} button[data-apply]`).filter({visible: true}).last();
    const closed = () => page.waitForFunction((selector) => !document.querySelector(selector), WINDOW, {timeout: 8000}).then(() => true, () => false);
    const count = (intent) => page.evaluate((name) => window.sent.filter((one) => one.intent === name).length, intent);
    const reached = async (test) => {
      for (let step = 0; step < 20; step += 1) {
        if (await page.evaluate(test)) return true;
        await page.keyboard.press('Tab');
      }
      return false;
    };
    // The list after a move: asked anew with the same search, in the field too, and the found row in it.
    const moved = async (when, parent, name) => {
      want(await closed(), `${when}: a window stayed open`);
      const ok = await page.waitForFunction(answerDrawn, {parent, name}, {timeout: 8000}).then(() => true, () => false);
      const state = await page.evaluate(() => ({parent: window.parent_, held: document.getElementById('v').records?.[0]?.parent, row: document.querySelector('#v [data-row-id="team"]')?.textContent, rows: document.querySelectorAll('#v [data-row-id]').length,
        asked: window.sent.filter((one) => one.intent === 'query.change').at(-1)?.search, field: [...document.querySelectorAll('#v [data-search]')].map((node) => node.value ?? node.querySelector('input')?.value),
        moves: window.sent.filter((one) => one.intent === 'node.move')}));
      want(ok && state.rows === 1 && state.row?.includes('Команда'), `${when}: the list was not asked again, or the new answer is not on screen`, state);
      want(state.parent.join() === parent, `${when}: the row is not under its new parent`, state);
      (label.path ??= []).push(state.row?.replace(`(${name})`, '').includes(name) === true);
      want(state.asked === 'ком' && state.field.includes('ком'), `${when}: the search is gone`, state);
      want(JSON.stringify(state.moves.slice(-2).map(({parent: to, confirm}) => [to, confirm ?? null])) === JSON.stringify([[parent, null], [parent, 'd1']]), `${when}: another move was sent`, state.moves);
      want(await count('record.mutate') === 0, `${when}: a plain action went to the host`);
    };
    try {
      await page.goto('http://probe.test/');
      await page.locator('#v [data-row-id="site"]').first().waitFor({state: 'visible', timeout: 15000});
      const search = page.locator('#v [data-search] input').first();
      await press(search);
      await page.keyboard.type('ком');
      await page.locator(MENU).first().waitFor({state: 'visible', timeout: 8000});

      await press(page.locator(MENU).first());
      await item('Переместить…').waitFor({state: 'visible', timeout: 5000});
      const words = await page.locator('.sf-context-menu--open .sf-context-menu-item').allTextContents();
      want(words.some((word) => word.includes('Переместить…')) && !words.some((word) => word.trim() === 'Действие'), 'the menu does not name the actions', words);
      await press(item('Переместить…'));
      await place('Блог').waitFor({state: 'visible', timeout: 10000});
      await page.keyboard.press('Escape');
      want(await closed(), 'Esc did not close the window');
      want(await count('node.move') === 0 && await page.locator(MENU).count() > 0, 'Esc sent a move or lost the search');

      await press(page.locator(MENU).first());
      await press(item('Переместить…'));
      await press(place('Блог'));
      await press(main());
      await page.locator(WINDOW).filter({hasText: 'Адреса раздела изменятся.'}).first().waitFor({state: 'visible', timeout: 8000});
      await press(main());
      await moved('by a press', 'blog', 'Блог');

      // By the keyboard alone, from the row's menu button on.
      await page.locator(MENU).first().focus();
      await page.keyboard.press('Enter');
      await item('Переместить…').waitFor({state: 'visible', timeout: 5000});
      for (let step = 0; step < 6; step += 1) {
        if (await page.evaluate(() => document.activeElement?.textContent.includes('Переместить…'))) break;
        await page.keyboard.press('ArrowDown');
      }
      await page.keyboard.press('Enter');
      await place('Сайт').waitFor({state: 'visible', timeout: 10000});
      want(await reached(() => document.activeElement?.matches('input.sf-choice-input') ?? false), 'Tab does not reach the places');
      await page.keyboard.press('Space');
      want(await reached(() => document.activeElement?.matches('button[data-apply]') ?? false), 'Tab does not reach the button');
      await page.keyboard.press('Enter');
      await page.locator(WINDOW).filter({hasText: 'Адреса раздела изменятся.'}).first().waitFor({state: 'visible', timeout: 8000});
      want(await reached(() => document.activeElement?.matches('button[data-apply]') ?? false), 'Tab does not reach the answer to the question');
      await page.keyboard.press('Enter');
      await moved('by the keyboard', 'site', 'Сайт');
      want(errors.length === 0, 'the console is not clean', errors);
    } catch (error) {
      want(false, `probe error: ${error.message.split('\n')[0]}`, errors);
    }
    results.push(label);
    await context.close();
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_TREE_SEARCH_MOVE_OK');
