#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The table's window «Сохранить» of a list without the view's own head, under
// the name of a view another person changed meanwhile. By real presses, at 1440
// light and dark and 768 light, in Chromium, WebKit and Firefox (ENGINES=chromium
// narrows them); at 390 that the phone's toolbar has no button for this window:
// - the name and «Сохранить для всех» stand over a list read and drawn again;
// - while the answer is on its way the button says so at its own width, a second
//   press sends nothing, and the keyboard is still in the window after it;
// - refused: the message names the view and the button's words, the window stays
//   as filled in, and the message lies on no part of the name or of «Применить»;
// - a press on the message, and on its cross, leaves the window open; the next
//   «Применить» goes over the new revision, for everyone, and closes it; a press
//   on the page closes it.
// A column's edge dragged while the save is on its way, at 1440 and 768 (390 has
// no edges); the host keeps the person's columns, one layer for each view:
// - drag-under: the answer comes with the button of the mouse down: the edge stays
//   under the pointer, and the width dropped is the one on screen, kept by the host
//   in the view just saved;
// - drag-before: dropped before the answer: the width is still on screen after it,
//   and the host keeps it in the view just saved.
// Either way by one write of the columns, and the view left does not get the width.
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

const PAGE = (theme, drag = false) => `<!doctype html>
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
  var COLS=[{key:'title',label:'Заявка',role:'title',width:${drag ? 440 : 'undefined'}},{key:'state',label:'Состояние'}];
  var ROWS=[0,1,2,3,4,5].map(function(i){return {id:'r'+i,revision:'1',actions:['view'],title:'Заявка '+i,state:'Новая'}});
  var make=function(key,label){return {key:key,label:label,level:'personal',revision:'r1',query:{},layout:{},settings:{filter_fields:['state']}}};
  var stored={all:make('all','Все'),mine:Object.assign(make('mine','Мои'),{level:'shared'})};
  var views=function(){return JSON.parse(JSON.stringify(Object.keys(stored).map(function(key){return stored[key]})))};
  window.__sent=[];window.__reads=0;
  window.__theirs=function(){stored.mine.revision='r2';stored.mine.settings={filter_fields:['title']}};
  // The person's columns, one layer for each view, where the scene drags one.
  var DRAG=${JSON.stringify(Boolean(drag))},layers={'':{revision:1,columns:{}}};
  if(DRAG)COLS.push({key:'owner',label:'Владелец'},{key:'plan',label:'Тариф'});
  window.__open='';window.__layers=layers;window.__writes=[];
  // As Larena's: a new view's layer is what its layout.columns say, and the columns
  // of an answer have the layer of the view open in them.
  var LOOK=['visible','order','width','min_width','priority','sticky','pinned'];
  var layerOf=function(layout){var made={};((layout||{}).columns||[]).forEach(function(column){var own={};LOOK.forEach(function(name){if(column[name]!=null)own[name]=column[name]});made[column.key]=own});return {revision:1,columns:made}};
  var drawn=function(){return DRAG?COLS.map(function(column){return Object.assign({},column,layers[window.__open].columns[column.key])}):COLS};
  var columns=function(key){var own=layers[key]=layers[key]||{revision:1,columns:{}};
    return DRAG?{column_settings:JSON.parse(JSON.stringify({layers:{personal:own},target:{kind:key?'saved_view':'personal',key:key||null,revision:own.revision}}))}:{}};
  window.__hold=function(){window.__wait=new Promise(function(done){window.__release=done})};
  var port={version:'1.19.0',capabilities:['saved-views','shared-saved-views'].concat(DRAG?['personal-column-settings']:[]),
    describe:function(){return {fields:[],layouts:['table'],permissions:{shared_settings:true}}},
    raise:async function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent==='query.change'){window.__reads+=1;return {answer:'applied',sequence:p.sequence,data:Object.assign(columns(window.__open),{columns:drawn(),records:ROWS,total:ROWS.length,saved_views:views(),echo:{sort:[],page:1,per_page:20,filters:{}}})};}
      if(DRAG&&intent==='view.open'){window.__open=p.key;return {answer:'applied',data:columns(p.key)};}
      if(DRAG&&intent==='settings.save_personal'){var own=layers[window.__open];
        window.__writes.push({view:window.__open,revision:p.base_revision,columns:p.columnSettings});
        if(p.base_revision!==own.revision)return {answer:'conflict',current_revision:own.revision,data:columns(window.__open)};
        layers[window.__open]={revision:own.revision+1,columns:p.columnSettings};
        return {answer:'applied',data:Object.assign(columns(window.__open),{columns:drawn()})};}
      if(intent!=='view.save'&&intent!=='view.save_shared')return {answer:'applied'};
      window.__sent.push({intent:intent,key:p.key,revision:p.revision});
      if(window.__wait)await window.__wait;
      var held=stored[p.key];
      if(held&&p.revision!==held.revision)return {answer:'conflict',reason:'stale-revision',current_revision:held.revision,data:{saved_views:views()}};
      if(DRAG&&!held)layers[p.key]=layerOf(p.layout);
      stored[p.key]=Object.assign({},held,p,{revision:'r3',level:intent==='view.save'?'personal':'shared'});
      return {answer:'applied',data:{saved_views:views()}};}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script></body></html>`;

const SCENES = [{width: 1440, theme: 'light'}, {width: 1440, theme: 'dark'}, {width: 768, theme: 'light'}, {width: 390, theme: 'light'},
  ...[1440, 768].flatMap((width) => ['drag-under', 'drag-before'].map((drag) => ({width, theme: 'light', drag})))];
const SHOTS = process.env.PROBE_SHOTS;
const failures = [];
const results = [];
const FORM = '.sf-table-context-menu';
const MESSAGE = /изменил другой человек/u;

async function walk({page, fail, name, shot, phone}) {
  const table = page.locator('#v sf-view-table');
  await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length === 6);
  await page.evaluate(() => document.fonts.ready);
  // A phone's toolbar has the search, the filter and the settings: nothing there opens this window.
  if (phone) {
    await page.waitForTimeout(600);
    const bar = await page.evaluate(() => [...document.querySelectorAll('#v sf-view-table .sf-table-toolbar-start button, #v sf-view-table .sf-table-list-view-buttons button')].filter((node) => node.getClientRects().length).map((node) => (node.getAttribute('aria-label') || node.textContent).trim()));
    results.push({scene: name, step: 'phone', bar});
    if (!bar.length || bar.some((words) => /Сохранить/u.test(words))) fail('the phone toolbar stands and offers no window of saving', bar);
    return;
  }
  const form = page.locator(FORM).filter({visible: true}).first();
  // The button itself: its host is display:contents and has no box to press or to measure.
  const apply = form.locator('.sf-context-menu-footer sf-button button').first();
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
    const drawn = button.querySelector('button') ?? button;
    return {open: true, name: root.querySelector('sf-input input')?.value ?? null,
      ticks: [...root.querySelectorAll('sf-checkbox')].map((node) => node.querySelector('input')?.checked ?? null),
      loading: button.hasAttribute('loading'), width: Math.round(drawn.getBoundingClientRect().width * 10) / 10,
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
  if (!(drawn.width > 0)) fail('the scene: the button has a width', drawn);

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
  // SF.notifications draws the card itself, with no sf-toast around it.
  const message = page.locator('.sf-toast').filter({hasText: MESSAGE}).filter({visible: true}).first();
  await message.waitFor();
  await page.waitForTimeout(700);
  const refused = await state();
  const text = await message.evaluate((node) => `${node.getAttribute('heading') ?? ''} ${node.textContent}`);
  const met = await page.evaluate(({selector, words}) => {
    const shown = (node) => node.getClientRects().length > 0;
    const root = [...document.querySelectorAll(selector)].find(shown);
    const box = (node) => { const {left, top, right, bottom} = node.getBoundingClientRect(); return {left, top, right, bottom}; };
    const cards = [...document.querySelectorAll('sf-toast, sf-toast *, .sf-toast')].filter((node) => shown(node) && node.textContent.includes(words)).map(box);
    return Object.fromEntries([['name', root.querySelector('sf-input input')], ['button', root.querySelector('.sf-context-menu-footer sf-button button')]].map(([key, node]) => {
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

// The window's name filled in, «Применить» pressed and the answer held; then a
// column's edge taken.
async function dragged({page, fail, name, shot, drag}) {
  const table = page.locator('#v sf-view-table');
  await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length === 6);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await table.evaluate((node) => {
    const button = node.querySelector('.sf-table-toolbar-start button');
    node.openContextMenu({currentTarget: button, target: button, preventDefault() {}, stopPropagation() {}, composedPath: () => [button]}, {type: 'bottom', menu: 'filter-favorites', parent: true});
  });
  const form = page.locator(FORM).filter({visible: true}).first();
  await form.waitFor();
  await page.waitForTimeout(500);
  await form.locator('sf-input input').fill('Черновик');
  await page.evaluate(() => window.__hold());
  await form.locator('.sf-context-menu-footer sf-button button').first().click();
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => ({sent: window.__sent, open: window.__open}));
  if (before.sent.length !== 1 || before.sent[0].intent !== 'view.save' || before.open !== '') fail('the save is on its way before the edge is taken', before);
  // The first column with its edge clear of the window.
  const found = await table.evaluate((node) => {
    for (const cell of node.querySelectorAll('thead th[data-key]')) {
      const edge = cell.querySelector('.sf-table-column-resizer');
      if (!edge) continue;
      const box = edge.getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
      if (document.elementFromPoint(x, y)?.closest('.sf-table-column-resizer') === edge) return {key: cell.dataset.key, x, y};
    }
    return null;
  });
  if (!found) return fail('a column has an edge to take');
  const {key, x, y} = found;
  const width = () => table.evaluate((node, one) => node.querySelector(`thead th[data-key="${one}"]`)?.getBoundingClientRect().width ?? null, key);
  const near = (one, other) => one !== null && Math.abs(one - other) <= 1.5;
  const answered = async () => {
    await page.evaluate(() => { window.__release(); window.__wait = null; });
    await page.waitForFunction(() => window.__open === window.__sent[0].key).catch(() => fail('the host is told that the view saved is open'));
    await page.waitForTimeout(700);
  };
  const from = await width();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y, {steps: 5});
  const under = await width();
  if (!near(under, from + 30)) fail('the edge goes with the pointer', {from, under});
  if (drag === 'drag-under') {
    await answered();
    await shot('drag-under');
    const still = await width();
    if (!near(still, under)) fail('the answer moves no edge under the pointer', {under, still});
  }
  await page.mouse.move(x + 60, y, {steps: 5});
  await page.mouse.up();
  await page.waitForTimeout(600);
  const dropped = await width();
  if (!near(dropped, from + 60)) fail('the width is the one dropped', {from, dropped});
  if (drag === 'drag-before') await answered();
  await page.waitForTimeout(700);
  await shot('drag-after');
  const last = await width();
  if (!near(last, dropped)) fail('the width dropped is still on screen after the answer', {dropped, last});
  const host = await page.evaluate(() => ({sent: window.__sent, writes: window.__writes, layers: window.__layers, open: window.__open, rows: document.querySelectorAll('#v sf-view-table [data-row-id]').length}));
  results.push({scene: name, step: drag, key, from, under, dropped, last, ...host});
  if (host.sent.length !== 1) fail('one save of the view', host.sent);
  if (host.rows !== 6) fail('the rows stay', host.rows);
  const kept = Object.entries(host.layers).filter(([, layer]) => near(parseFloat(layer.columns[key]?.width), dropped)).map(([view]) => view);
  if (kept.join() !== host.sent[0].key) fail('the host keeps the width in the view just saved, and in no other', {kept, writes: host.writes});
  if (host.writes.length !== 1 || host.writes[0].view !== host.sent[0].key) fail('one write of the columns, into the view just saved', host.writes);
}

const KINDS = {chromium, webkit, firefox};
for (const engine of (process.env.ENGINES ?? 'chromium,webkit,firefox').split(',')) {
  const browser = await KINDS[engine].launch(engine !== 'chromium' ? {}
    : {...(process.env.PROBE_CHANNEL ? {channel: process.env.PROBE_CHANNEL} : {}), headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
  try {
    for (const scene of SCENES) {
      const name = `${engine} ${scene.width} ${scene.theme}${scene.drag ? ` ${scene.drag}` : ''}`;
      const fail = (check, got = null) => failures.push({scene: name, check, got});
      const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: scene.theme, hasTouch: scene.width < 768});
      await context.route('http://probe.test/**', (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(scene.theme, scene.drag)});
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
      const shot = async (step) => { if (SHOTS) await page.screenshot({path: join(SHOTS, `save-form-${step}-${engine}-${scene.width}-${scene.theme}${scene.drag ? `-${scene.drag}` : ''}.png`)}); };
      try {
        await page.goto('http://probe.test/');
        await (scene.drag ? dragged : walk)({page, fail, name, shot, drag: scene.drag, phone: scene.width < 768});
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
