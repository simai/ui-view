#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Larena's order Z-031 (written in view round 36, 4b9c24c5, never released; ported onto
// view 1.28.0 as sf-view-properties 1.40.1): the quick editor of one value -- the window the
// pencil at a value opens in sf-view-properties (edit group+quick, C305 (1)) -- had no inner
// padding: sf-popover gives its content only the focus-ring room and leaves the rest to the
// content, so the label, the field and «Сохранить» / «Отмена» stood at the window's edge.
// The window now takes --sf-space-1 on every side, the step the field-settings popover
// beside it has (its p-1). This probe holds it, by real presses, with the real Loader:
// - a card in place at 1440, 768 and 390 and a card in a panel at 1440; left to right and
//   right to left; light and dark; three loads at 1440 in place, one elsewhere;
// - a number, a choice and a date value: a real press on the pencil opens the window;
// - the window's computed padding is --sf-space-1 (read where the window stands) on all
//   four sides, and what it draws (label, field, buttons) stands that far from its edges;
// - «Сохранить» and «Отмена» keep the group gap --sf-space-1/3 and do not leave the window;
//   the window does not scroll sideways and stays in the viewport;
// - a value typed and «Сохранить» pressed reaches the host; «Отмена» closes the window;
// - the console is clean (errors and warnings) in every load.
// PROBE_SHOTS=<directory> also writes a picture of the open window per scene (first load).
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const shots = process.env.PROBE_SHOTS ? resolve(process.env.PROBE_SHOTS) : null;
if (shots) mkdirSync(shots, {recursive: true});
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

const PAGE = (theme, dir, panel) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'z031', pluginListVersion: 'z031', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view-properties id="c" aria-label="Заказ" size="1/2" mode="auto"${panel ? ' panel' : ''}></sf-view-properties></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'sent',label:'Отправлен'}];
  var f=function(k,l,v){return {key:k,label:l,propertyType:'string',value:v}};
  var rec={record_id:'r1',collection:'orders',revision:'1',label:'Заказ №3002',title:'Заказ №3002',address:'#/orders/r1',actions:['record.edit'],
    sections:[{key:'order',label:'Заказ',groups:[{key:'g1',label:'Заказ',fields:[
      {key:'status',label:'Состояние',propertyType:'choice',value:'sent',options:ST},{key:'qty',label:'Количество',propertyType:'number',value:3},
      {key:'due',label:'Срок',propertyType:'date',value:'2026-12-20'},f('client','Клиент','ООО «Ромашка»')]}]}]};
  window.__intents=[];
  var card=document.getElementById('c');
  card.setAttribute('record-id','r1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.17.0',capabilities:['record-open'],
    raise:function(intent,payload){window.__intents.push({intent:intent,payload:JSON.parse(JSON.stringify(payload||{}))});
      return Promise.resolve(intent==='record.load'?{answer:'applied',record:rec}:{answer:'applied'})}});
    ${panel ? "card.setAttribute('panel-label','Заказ №3002');card.removeAttribute('hidden');card.setAttribute('open','true');" : ''}});
})();
</script></body></html>`;

const SCENES = [
  {name: 'in-place', width: 1440, panel: false, loads: 3},
  {name: 'in-place', width: 768, panel: false, loads: 1},
  {name: 'in-place', width: 390, panel: false, loads: 1},
  {name: 'panel', width: 1440, panel: true, loads: 1},
];
// The short values that take the window (a number, a choice, a date); a text value goes through its group.
const FIELDS = ['qty', 'status', 'due'];

const failures = [];
const results = [];
// PROBE_CHANNEL=chrome runs the installed Chrome (headless, its own scroll bars drawn) instead of the bundled Chromium.
const browser = await chromium.launch(process.env.PROBE_CHANNEL
  ? {channel: process.env.PROBE_CHANNEL, headless: true, ignoreDefaultArgs: ['--hide-scrollbars']} : {});
try {
  for (const theme of ['light', 'dark']) for (const dir of ['ltr', 'rtl']) for (const scene of SCENES) {
    for (let run = 1; run <= scene.loads; run += 1) {
      const tag = `${scene.name} ${scene.width} ${dir} ${theme} load ${run}`;
      const fail = (check, got) => failures.push({scene: tag, check, got});
      const context = await browser.newContext({viewport: {width: scene.width, height: scene.width < 768 ? 844 : 900}, colorScheme: theme, hasTouch: scene.width < 768});
      await context.route('http://probe.test/**', (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, scene.panel)});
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
      const came = await page.waitForFunction(() => Boolean(customElements.get('sf-popover'))
        && [...document.querySelectorAll('button[data-quick="qty"]')].some((node) => node.getClientRects().length), null, {timeout: 20000}).then(() => true, () => false);
      if (!came) { fail('the card did not draw a value with a pencil', null); await context.close(); continue; }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);

      for (const key of FIELDS) {
        // A real press on the pencil itself.
        const pen = page.locator(`button[data-quick="${key}"] .sf-property-view-pen`).first();
        const pressed = await pen.click({timeout: 5000}).then(() => true, (error) => { fail(`${key}: the pencil could not be pressed`, String(error.message).slice(0, 160)); return false; });
        if (!pressed) continue;
        const shown = await page.waitForFunction((name) => {
          const editor = document.querySelector(`[data-quick-editor="${name}"]`);
          return Boolean(editor && editor.getBoundingClientRect().height > 0 && editor.querySelector('.sf-property-view-quick-actions sf-button button'));
        }, key, {timeout: 5000}).then(() => true, () => false);
        if (!shown) { fail(`${key}: the quick editor did not open`, null); continue; }
        await page.waitForTimeout(400);
        const got = await page.evaluate((name) => {
          const editor = document.querySelector(`[data-quick-editor="${name}"]`);
          const style = getComputedStyle(editor);
          const rtl = style.direction === 'rtl';
          // What a node draws: its own box, or its children's where it is display: contents.
          const boxOf = (node) => {
            if (node.getClientRects().length) { const r = node.getBoundingClientRect(); return {left: r.left, right: r.right, top: r.top, bottom: r.bottom}; }
            const inner = [...node.children].map(boxOf).filter(Boolean);
            if (!inner.length) return null;
            return {left: Math.min(...inner.map((b) => b.left)), right: Math.max(...inner.map((b) => b.right)), top: Math.min(...inner.map((b) => b.top)), bottom: Math.max(...inner.map((b) => b.bottom))};
          };
          const drawn = [...editor.children].map(boxOf).filter(Boolean);
          const e = editor.getBoundingClientRect();
          const border = {top: parseFloat(style.borderTopWidth), bottom: parseFloat(style.borderBottomWidth), left: parseFloat(style.borderLeftWidth), right: parseFloat(style.borderRightWidth)};
          const left = Math.min(...drawn.map((b) => b.left)) - e.left - border.left;
          const right = e.right - border.right - Math.max(...drawn.map((b) => b.right));
          const round = (value) => Math.round(value * 100) / 100;
          const ruler = (name1) => {
            const node = document.createElement('div');
            node.style.cssText = `position: absolute; inline-size: var(${name1}); block-size: 0; padding: 0; border: 0`;
            editor.append(node);
            const width = node.getBoundingClientRect().width;
            node.remove();
            return round(width);
          };
          const actions = editor.querySelector('.sf-property-view-quick-actions');
          const buttons = [...actions.querySelectorAll('sf-button > button')].map((node) => node.getBoundingClientRect());
          const [first, second] = buttons;
          const sameLine = buttons.length === 2 && Math.abs(first.top - second.top) < 1;
          return {
            rtl,
            padding: {top: parseFloat(style.paddingTop), bottom: parseFloat(style.paddingBottom), start: parseFloat(style.paddingInlineStart), end: parseFloat(style.paddingInlineEnd)},
            drawn: {top: round(Math.min(...drawn.map((b) => b.top)) - e.top - border.top), bottom: round(e.bottom - border.bottom - Math.max(...drawn.map((b) => b.bottom))),
              start: round(rtl ? right : left), end: round(rtl ? left : right)},
            space1: ruler('--sf-space-1'), groupGap: ruler('--sf-space-1\\/3'),
            buttonsGap: sameLine ? round(rtl ? first.left - second.right : second.left - first.right) : null,
            buttonsInside: buttons.every((b) => b.left >= e.left - 0.5 && b.right <= e.right + 0.5 && b.bottom <= e.bottom + 0.5),
            window: {width: round(e.width), height: round(e.height)},
            sideways: editor.scrollWidth > editor.clientWidth + 1,
            inViewport: e.left >= -0.5 && e.right <= document.documentElement.clientWidth + 0.5,
            texts: [...actions.querySelectorAll('sf-button')].map((node) => node.textContent.trim()),
          };
        }, key);
        const want = got.space1;
        if (!(want > 0)) fail(`${key}: --sf-space-1 does not resolve where the window stands`, got.space1);
        for (const side of ['top', 'bottom', 'start', 'end']) {
          if (Math.abs(got.padding[side] - want) > 0.01) fail(`${key}: padding ${side} is not --sf-space-1`, {padding: got.padding[side], want});
          if (Math.abs(got.drawn[side] - want) > 1) fail(`${key}: what the window draws is not --sf-space-1 from its ${side} edge`, {drawn: got.drawn[side], want});
        }
        if (got.buttonsGap !== null && Math.abs(got.buttonsGap - got.groupGap) > 0.6) fail(`${key}: the two buttons are not the group gap apart`, {gap: got.buttonsGap, want: got.groupGap});
        if (!got.buttonsInside) fail(`${key}: a button leaves the window`, got.window);
        if (got.sideways) fail(`${key}: the window scrolls sideways`, got.window);
        if (!got.inViewport) fail(`${key}: the window leaves the viewport`, got.window);
        if (run === 1) results.push({scene: scene.name, width: scene.width, dir, theme, field: key, ...got});
        if (shots && run === 1) await page.screenshot({path: join(shots, `${scene.name}-${scene.width}-${dir}-${theme}-${key}.png`)});

        if (key === 'qty') {
          // A value typed and «Сохранить» pressed reaches the host.
          const input = page.locator('[data-quick-editor="qty"] input').first();
          await input.fill('7', {timeout: 5000}).catch((error) => fail('qty: the field could not be typed in', String(error.message).slice(0, 160)));
          await page.locator('[data-quick-editor="qty"] button[data-action="quick-save"], [data-quick-editor="qty"] [data-action="quick-save"] button').first().click({timeout: 5000})
            .catch((error) => fail('qty: «Сохранить» could not be pressed', String(error.message).slice(0, 160)));
          const saved = await page.waitForFunction(() => window.__intents.some((one) => /save/u.test(one.intent) && /"qty":"?7/u.test(JSON.stringify(one.payload))), null, {timeout: 5000})
            .then(() => true, () => false);
          if (!saved) fail('qty: the typed value did not reach the host', await page.evaluate(() => window.__intents.filter((one) => one.intent !== 'record.load')));
        } else {
          // «Отмена» closes the window.
          await page.locator(`[data-quick-editor="${key}"] button[data-action="quick-cancel"], [data-quick-editor="${key}"] [data-action="quick-cancel"] button`).first().click({timeout: 5000})
            .catch((error) => fail(`${key}: «Отмена» could not be pressed`, String(error.message).slice(0, 160)));
        }
        const closed = await page.waitForFunction((name) => {
          const editor = document.querySelector(`[data-quick-editor="${name}"]`);
          return !editor || editor.getBoundingClientRect().height === 0;
        }, key, {timeout: 5000}).then(() => true, () => false);
        if (!closed) fail(`${key}: the window stayed open`, null);
        await page.waitForTimeout(300);
      }
      if (errors.length) fail('console', errors);
      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({probe: 'property-view-quick-padding', scenes: results.length, failures: failures.length, results, failed: failures}, null, 1));
if (failures.length) {
  console.error(`property-view-quick-padding: ${failures.length} failure(s); first: ${JSON.stringify(failures[0])}`);
  process.exit(1);
}
