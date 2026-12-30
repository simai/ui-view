#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The table's window «Сохранить» of a list without the view's own head, under
// the name of a view another person changed meanwhile. By real presses, at 1440
// light and dark, 768 and 390 light, in Chromium, WebKit and Firefox
// (ENGINES=chromium narrows them):
// - the name and «Сохранить для всех» stand over a list read and drawn again;
// - while the answer is on its way the button says so at its own width, a second
//   press sends nothing, and the keyboard is still in the window after it;
// - refused: the message names the view and the button's words, the window stays
//   as filled in, and the message lies on no part of the name or of «Применить»;
// - a press on the message, and on its cross, leaves the window open; the next
//   «Применить» goes over the new revision, for everyone, and closes it; a press
//   on the page closes it.
// The console clean.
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
</head><body><main id="root"><h1 id="title">Заявки</h1>
<sf-view id="v" aria-label="Заявки" collection="orders">
  <sf-view-table slot="content" aria-label="Заявки"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Заявка',role:'title'},{key:'state',label:'Состояние'}];
  var ROWS=[0,1,2,3,4,5].map(function(i){return {id:'r'+i,revision:'1',actions:['view'],title:'Заявка '+i,state:'Новая'}});
  var make=function(key,label){return {key:key,label:label,level:'personal',revision:'r1',query:{},layout:{},settings:{filter_fields:['state']}}};
  var stored={all:make('all','Все'),mine:Object.assign(make('mine','Мои'),{level:'shared'})};
  var views=function(){return JSON.parse(JSON.stringify(Object.keys(stored).map(function(key){return stored[key]})))};
  window.__sent=[];window.__reads=0;
  window.__theirs=function(){stored.mine.revision='r2';stored.mine.settings={filter_fields:['title']}};
  window.__hold=function(){window.__wait=new Promise(function(done){window.__release=done})};
  var port={version:'1.19.0',capabilities:['saved-views','shared-saved-views'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{shared_settings:true}}},
    raise:async function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent==='query.change'){window.__reads+=1;return {answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:ROWS.length,saved_views:views(),echo:{sort:[],page:1,per_page:20,filters:{}}}};}
      if(intent!=='view.save'&&intent!=='view.save_shared')return {answer:'applied'};
      window.__sent.push({intent:intent,key:p.key,revision:p.revision});
      if(window.__wait)await window.__wait;
      var held=stored[p.key];
      if(held&&p.revision!==held.revision)return {answer:'conflict',reason:'stale-revision',current_revision:held.revision,data:{saved_views:views()}};
      stored[p.key]=Object.assign({},held,p,{revision:'r3',level:intent==='view.save'?'personal':'shared'});
      return {answer:'applied',data:{saved_views:views()}};}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [{width: 1440, theme: 'light'}, {width: 1440, theme: 'dark'}, {width: 768, theme: 'light'}, {width: 390, theme: 'light'}];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const FORM = '.sf-table-context-menu';
const MESSAGE = /изменил другой человек/u;

async function walk({page, fail, name, shot}) {
  const table = page.locator('#v sf-view-table');
  await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length === 6);
  await page.evaluate(() => document.fonts.ready);
  const form = page.locator(FORM).filter({visible: true}).first();
  const apply = form.locator('.sf-context-menu-footer sf-button').first();
  // The window as its button opens it: the button is shut while no field is chosen.
  const open = async () => {
    await table.evaluate((node) => {
      const button = node.querySelector('.sf-table-toolbar-start button');
      node.openContextMenu({currentTarget: button, target: button, preventDefault() {}, stopPropagation() {}, composedPath: () => [button]}, {type: 'bottom', menu: 'filter-favorites', parent: true});
    });
    await form.waitFor();
    await page.waitForTimeout(500);
  };
  const state = () => page.evaluate((selector) => {
    const shown = (node) => node.getClientRects().length > 0;
    const root = [...document.querySelectorAll(selector)].find(shown);
    if (!root) return {open: false};
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    const button = root.querySelector('.sf-context-menu-footer sf-button');
    return {open: true, name: root.querySelector('sf-input input')?.value ?? null,
      ticks: [...root.querySelectorAll('sf-checkbox')].map((node) => node.querySelector('input')?.checked ?? null),
      loading: button.hasAttribute('loading'), width: Math.round(button.getBoundingClientRect().width * 10) / 10,
      words: button.textContent.trim(), focus: root.contains(active), active: `${active?.tagName ?? ''} ${active?.getAttribute?.('name') ?? ''}`.trim()};
  }, FORM);
  const same = (one, over = {}) => one.open && one.name === 'Мои' && one.ticks.length === 1 && one.ticks[0] === true && Object.entries(over).every(([key, value]) => one[key] === value);

  await open();
  await form.locator('sf-input input').fill('Мои');
  for (const box of await form.locator('sf-checkbox').all()) await box.click();
  const filled = await state();
  results.push({scene: name, step: 'filled', ...filled});
  if (!same(filled, {loading: false})) fail('the name and the one tick, as pressed', filled);
  await page.evaluate(() => window.__theirs());
  // Drawn again under the open window. The read brings the other person's revision.
  const reads = await page.evaluate(() => window.__reads);
  await page.evaluate(() => { document.getElementById('v').refresh('refresh'); });
  await page.waitForFunction((from) => window.__reads > from, reads);
  await page.waitForTimeout(500);
  const drawn = await state();
  if (!same(drawn)) fail('the name and the tick stand over a list drawn again', drawn);

  await page.evaluate(() => window.__hold());
  // «Мои» is not the view on screen, so the revision listed goes: put back to the
  // one before the other person's change, as if nothing had been read since.
  await page.evaluate(() => { const view = document.getElementById('v'); view.savedViews = view.savedViews.map((one) => (one.key === 'mine' ? {...one, revision: 'r1'} : one)); });
  await apply.click();
  await page.waitForTimeout(300);
  const waiting = await state();
  results.push({scene: name, step: 'waiting', ...waiting});
  await shot('waiting');
  if (!same(waiting, {loading: true})) fail('the button says that the answer is on its way', waiting);
  if (Math.abs(waiting.width - drawn.width) > 0.5) fail('the button keeps its width', {before: drawn.width, waiting: waiting.width});
  await apply.click({force: true});
  if (await page.evaluate(() => window.__sent.length) !== 1) fail('a second press sends nothing');
  await page.evaluate(() => { window.__release(); window.__wait = null; });
  const message = page.locator('sf-toast').filter({hasText: MESSAGE}).filter({visible: true}).first();
  await message.waitFor();
  await page.waitForTimeout(700);
  const refused = await state();
  const text = await message.evaluate((node) => `${node.getAttribute('heading') ?? ''} ${node.textContent}`);
  const met = await page.evaluate(({selector, words}) => {
    const shown = (node) => node.getClientRects().length > 0;
    const root = [...document.querySelectorAll(selector)].find(shown);
    const box = (node) => { const {left, top, right, bottom} = node.getBoundingClientRect(); return {left, top, right, bottom}; };
    const cards = [...document.querySelectorAll('sf-toast, sf-toast *, .sf-toast')].filter((node) => shown(node) && node.textContent.includes(words)).map(box);
    return Object.fromEntries([['name', root.querySelector('sf-input')], ['button', root.querySelector('.sf-context-menu-footer sf-button')]].map(([key, node]) => {
      const own = box(node);
      const over = cards.map((card) => Math.max(0, Math.min(own.right, card.right) - Math.max(own.left, card.left)) * Math.max(0, Math.min(own.bottom, card.bottom) - Math.max(own.top, card.top)));
      const points = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]].map(([x, y]) => root.contains(document.elementFromPoint(own.left + (own.right - own.left) * x, own.top + (own.bottom - own.top) * y)));
      return [key, {own, message: cards[0] ?? null, covered: Math.round(Math.max(0, ...over)), points}];
    }));
  }, {selector: FORM, words: 'изменил другой человек'});
  results.push({scene: name, step: 'refused', ...refused, text: text.trim().slice(0, 200), met});
  await shot('refused');
  if (!same(refused, {loading: false})) fail('refused, the window stays as filled in', refused);
  if (!refused.focus) fail('the keyboard is still in the window', refused);
  if (!text.includes('«Мои»') || !text.includes(`«${refused.words}»`)) fail('the message names the view and the button', {text, words: refused.words});
  for (const [part, one] of Object.entries(met)) if (one.covered > 0 || one.points.includes(false)) fail(`the message covers: ${part}`, one);

  await message.click();
  await page.waitForTimeout(300);
  if (!same(await state())) fail('a press on the message leaves the window', await state());
  const cross = message.getByRole('button').last();
  if (await cross.count()) {
    await cross.click();
    await page.waitForTimeout(500);
    if (!same(await state())) fail('a press on the cross of the message leaves the window', await state());
  } else fail('the message has a cross');
  await apply.click();
  await form.waitFor({state: 'hidden'}).catch(() => fail('saved, the window closes'));
  const sent = await page.evaluate(() => window.__sent);
  results.push({scene: name, step: 'sent', sent});
  if (JSON.stringify(sent) !== JSON.stringify([{intent: 'view.save_shared', key: 'mine', revision: 'r1'}, {intent: 'view.save_shared', key: 'mine', revision: 'r2'}])) fail('over the new revision, for everyone', sent);

  await open();
  if ((await state()).ticks?.[0] !== false) fail('opened anew, «Сохранить для всех» is not set', await state());
  await page.mouse.click(4, 4);
  await page.waitForTimeout(500);
  if ((await state()).open) fail('a press on the page closes the window');
}

const KINDS = {chromium, webkit, firefox};
for (const engine of (process.env.ENGINES ?? 'chromium,webkit,firefox').split(',')) {
  const browser = await KINDS[engine].launch(engine !== 'chromium' ? {}
    : {...(process.env.PROBE_CHANNEL ? {channel: process.env.PROBE_CHANNEL} : {}), headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
  try {
    for (const scene of SCENES) {
      const name = `${engine} ${scene.width} ${scene.theme}`;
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
      const shot = async (step) => { if (SHOTS) await page.screenshot({path: join(SHOTS, `save-form-${step}-${engine}-${scene.width}-${scene.theme}.png`)}); };
      try {
        await page.goto('http://probe.test/');
        await walk({page, fail, name, shot});
      } catch (error) { fail('the walk stopped', String(error.message).split('\n').slice(0, 3).join(' ')); }
      if (errors.length) fail('console', errors);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({results, failures}, null, 1)}\n`);
console.log(JSON.stringify({probe: 'view-save-form', scenes: results.length, failures: failures.length, results: process.env.VERBOSE ? results : undefined}));
if (failures.length) {
  console.error(failures.map((one) => JSON.stringify(one)).join('\n'));
  process.exit(1);
}
