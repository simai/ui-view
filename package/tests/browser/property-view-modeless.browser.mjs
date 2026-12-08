#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 32 (Larena «Страницы», msg-f515673090f542239edd): a record card
// panel with modal="false" stands at the inline end without a scrim and holds
// nothing, so the object menu beside it keeps working while it is open. By
// real presses and keys, served through the Loader, 1440 and 768, left to
// right and right to left, light and dark:
// - the menu opens the card; no scrim is drawn; the panel stands at the
//   window's inline end and says it is not a modal window (no aria-modal);
// - a press on another menu item lands on it (its count goes up) and the card
//   stays open; the page is not locked (it still scrolls);
// - the card's title takes the focus when it opens (the drawer hands out none
//   to a modeless panel); Tab goes on past the panel to the page (no trap);
// - Escape in the panel closes it, the focus back on the menu item that
//   opened it; the cross closes it as well;
// - the console is clean.
// Unchanged: without the attribute (modal auto) a 768 window floats the panel
// over a scrim that takes the press; with modal="false" on a phone (390, the
// panel is the whole screen) it stays a window.
// R32_LOADS=3 runs each look three times.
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

const PAGE = (theme, dir, modal) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r32', pluginListVersion: 'r32', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}
.page-shell{display:flex;gap:16px;padding:16px;min-block-size:200vh}
.page-menu{display:flex;flex-direction:column;gap:8px;inline-size:200px;flex:none}
.page-menu button{font:inherit;padding:6px 10px;text-align:start}</style>
</head><body><div class="page-shell">
<nav class="page-menu" aria-label="Объекты">
  <button type="button" id="m-pages">Страницы</button>
  <button type="button" id="m-storage">Хранилище</button>
  <button type="button" id="m-files">Файлы</button>
  <button type="button" id="m-open">О компании</button>
</nav>
<main><p>Раздел «О компании» и его страницы.</p></main>
</div>
<sf-view-properties id="c" aria-label="Раздел" panel panel-size="2" panel-label="О компании" mode="auto" open="false"${modal ? ` modal="${modal}"` : ''}></sf-view-properties>
<script>
(function(){
  window.__count={}; window.__closed=[];
  document.querySelectorAll('.page-menu button').forEach(function(b){b.addEventListener('click',function(){window.__count[b.id]=(window.__count[b.id]||0)+1})});
  var card=document.getElementById('c');
  document.getElementById('m-open').addEventListener('click',function(){card.setAttribute('open','true')});
  card.addEventListener('sf-view-properties-close',function(e){window.__closed.push(e.detail&&e.detail.reason);card.setAttribute('open','false')});
  var record={record_id:'s1',collection:'sections',revision:'1',label:'О компании',title:'О компании',actions:['record.edit'],
    sections:[{key:'main',label:'Основное',groups:[{key:'page',label:'Раздел',fields:[
      {key:'title',label:'Заголовок',propertyType:'string',value:'О компании'},{key:'address',label:'Адрес',propertyType:'string',value:'about/'}]}]}]};
  card.setAttribute('record-id','s1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.18.0',capabilities:['record-open'],
    raise:function(intent){return Promise.resolve(intent==='record.load'?{answer:'applied',record:record}:{answer:'applied'})}})});
})();
</script></body></html>`;

const LOADS = Number(process.env.R32_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

const press = async (locator, phone) => {
  await locator.waitFor({state: 'visible', timeout: 8000});
  if (phone) await locator.tap(); else await locator.click();
};
const until = (page, fn, arg) => page.waitForFunction(fn, arg, {timeout: 8000}).catch(() => null);
const state = (page) => page.evaluate(() => {
  const card = document.getElementById('c');
  const drawer = [...card.children].find((child) => child.localName === 'sf-drawer');
  const root = drawer?.getDrawerRoot?.() ?? drawer;
  const panel = root?.querySelector('[data-sf-drawer-panel]');
  const overlay = root?.querySelector('[data-sf-drawer-overlay]');
  const rect = panel?.getBoundingClientRect();
  const shown = (node) => Boolean(node && !node.hidden && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden'
    && Number(getComputedStyle(node).opacity) > 0);
  const active = document.activeElement;
  const title = panel?.querySelector('.sf-property-view-title');
  const menu = document.getElementById('m-pages').getBoundingClientRect();
  const hit = document.elementFromPoint(menu.left + menu.width / 2, menu.top + menu.height / 2);
  const html = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  return {
    open: Boolean(drawer?.openState ?? drawer?.hasAttribute('open')),
    scrim: shown(overlay),
    ariaModal: panel?.getAttribute('aria-modal') ?? null,
    role: panel?.getAttribute('role') ?? null,
    panel: rect ? {left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width)} : null,
    viewport: innerWidth,
    // The page's own width without its scrollbar (the page is taller than
    // the window): where the window's inline end is for a fixed panel.
    client: document.documentElement.clientWidth,
    menuHit: hit?.id || hit?.className || hit?.localName || null,
    focus: active === title ? 'title' : panel?.contains(active) ? 'panel' : active?.id || active?.localName || null,
    locked: [html.overflow, html.overflowY, body.overflow, body.overflowY].includes('hidden'),
    count: {...window.__count},
    closed: [...window.__closed],
  };
});

try {
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const dir of ['ltr', 'rtl']) for (const width of [1440, 768]) {
    const entry = {width, dir, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await browser.newContext({viewport: {width, height: 900}, colorScheme: theme});
    await context.route('http://probe.test/**', (route) => {
      const url = new URL(route.request().url());
      const path = decodeURIComponent(url.pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, url.searchParams.get('modal'))});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    try {
      await page.goto('http://probe.test/?modal=false');
      await until(page, () => customElements.get('sf-view-properties') && customElements.get('sf-drawer'));
      await page.waitForTimeout(600);
      // The menu opens the card.
      await press(page.locator('#m-open'), false);
      await until(page, () => document.querySelector('.sf-property-view-title'));
      await page.waitForTimeout(1200);
      entry.opened = await state(page);
      const s = entry.opened;
      want(s.open, `the card opens: ${JSON.stringify(s)}`);
      want(!s.scrim, `no scrim: ${JSON.stringify(s)}`);
      want(s.ariaModal !== 'true', `not a modal window (aria-modal): ${JSON.stringify(s)}`);
      want(s.panel && (dir === 'ltr' ? s.panel.right >= s.client - 1 && s.panel.right <= s.viewport + 1 : s.panel.left <= s.viewport - s.client + 1),
        `the panel at the window's inline end: ${JSON.stringify(s.panel)} of ${s.client}/${s.viewport}`);
      want(s.menuHit === 'm-pages', `the menu is the topmost thing at its own place: ${s.menuHit}`);
      want(!s.locked, `the page is not locked: ${JSON.stringify(s)}`);
      want(s.focus === 'title', `the card's title takes the focus: ${s.focus}`);
      // Tab goes on past the panel to the page.
      let left = false;
      for (let step = 0; step < 40 && !left; step += 1) {
        await page.keyboard.press('Tab');
        left = await page.evaluate(() => {
          const panel = document.getElementById('c').querySelector('sf-drawer')?.getDrawerRoot?.()?.querySelector('[data-sf-drawer-panel]');
          const active = document.activeElement;
          return Boolean(active && active !== document.body && panel && !panel.contains(active));
        });
      }
      want(left, 'Tab leaves the panel (no focus trap)');
      // A press on another menu item lands; the card stays.
      await press(page.locator('#m-storage'), false);
      await page.waitForTimeout(400);
      entry.menuPressed = await state(page);
      want(entry.menuPressed.count['m-storage'] === 1 && entry.menuPressed.open, `the menu works with the card open: ${JSON.stringify(entry.menuPressed)}`);
      // The page scrolls.
      const menuBox = await page.locator('#m-pages').boundingBox();
      await page.mouse.move(menuBox.x + menuBox.width / 2, menuBox.y + 200);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(300);
      const scrolled = await page.evaluate(() => scrollY);
      want(scrolled > 0, `the page scrolls under the wheel beside the card: ${scrolled}`);
      await page.evaluate(() => scrollTo(0, 0));
      // Escape in the panel closes it; the focus goes back to the opener.
      await page.locator('#m-open').focus();
      await page.evaluate(() => document.getElementById('c').setAttribute('open', 'false'));
      await page.waitForTimeout(500);
      await press(page.locator('#m-open'), false);
      await until(page, () => document.querySelector('.sf-drawer.is-open .sf-property-view-title'));
      await page.waitForTimeout(900);
      await press(page.locator('.sf-drawer.is-open .sf-property-view-title').first(), false);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
      entry.escaped = await state(page);
      want(!entry.escaped.open && entry.escaped.closed.includes('escape'), `Escape closes the card: ${JSON.stringify(entry.escaped)}`);
      want(entry.escaped.focus === 'm-open', `the focus back on the opener: ${entry.escaped.focus}`);
      // The cross closes it as well.
      await press(page.locator('#m-open'), false);
      await until(page, () => document.querySelector('.sf-drawer.is-open [data-action="close"]'));
      await page.waitForTimeout(700);
      await press(page.locator('.sf-drawer.is-open [data-action="close"]').filter({visible: true}).first(), false);
      await page.waitForTimeout(700);
      entry.crossed = await state(page);
      want(!entry.crossed.open && entry.crossed.closed.at(-1) === 'close', `the cross closes the card: ${JSON.stringify(entry.crossed)}`);
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);

      // Unchanged: modal auto at 768 floats over a scrim that takes the press.
      if (width === 768) {
        await page.goto('http://probe.test/');
        await until(page, () => customElements.get('sf-view-properties'));
        await page.waitForTimeout(600);
        await press(page.locator('#m-open'), false);
        await until(page, () => document.querySelector('.sf-property-view-title'));
        await page.waitForTimeout(1200);
        entry.auto768 = await state(page);
        want(entry.auto768.scrim && entry.auto768.ariaModal === 'true' && entry.auto768.menuHit !== 'm-pages',
          `modal auto at 768 keeps its scrim: ${JSON.stringify(entry.auto768)}`);
      }
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors});
    }
    if (process.env.R32_SHOTS) await page.screenshot({path: join(process.env.R32_SHOTS, `modeless-${width}-${dir}-${theme}.png`)}).catch(() => {});
    results.push(entry);
    await context.close();
  }
  // A phone: modal="false" leaves the whole-screen panel a window.
  for (const theme of ['light', 'dark']) {
    const entry = {width: 390, dir: 'ltr', theme, load: 1};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await browser.newContext({viewport: {width: 390, height: 844}, colorScheme: theme, hasTouch: true, isMobile: true});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, 'ltr', 'false')});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    try {
      await page.goto('http://probe.test/');
      await until(page, () => customElements.get('sf-view-properties'));
      await page.waitForTimeout(600);
      await press(page.locator('#m-open'), true);
      await until(page, () => document.querySelector('.sf-property-view-title'));
      await page.waitForTimeout(1200);
      entry.phone = await state(page);
      want(entry.phone.open && entry.phone.ariaModal === 'true' && entry.phone.panel?.width >= 389,
        `a phone keeps the whole-screen window: ${JSON.stringify(entry.phone)}`);
      if (process.env.R32_SHOTS) await page.screenshot({path: join(process.env.R32_SHOTS, `modeless-390-${theme}.png`)});
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'property-view-modeless', result: failures.length ? 'PROPERTY_VIEW_MODELESS_FAIL' : 'PROPERTY_VIEW_MODELESS_OK',
  runs: results.length, failures, results: results.map(({width, dir, theme, load, opened, auto768, phone}) => ({width, dir, theme, load, opened, auto768, phone}))}, null, 1));
if (failures.length) process.exit(1);
