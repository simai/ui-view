#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 32 (DEV study 2026-12-05-view-tabs-action §7): a record card
// panel on a phone, right to left (lang ar), its sections as tabs. The
// group's card ran past the screen's right edge (the inline start) and left
// a gap at the left (View 1.24.0; a desktop browser at 390, whose scrollbar
// takes room). What has to hold, in both directions, light and dark, at 390
// on a touch phone, at 390 in a desktop browser and at 1440: every group card
// and every field of it lies inside the panel, the window and the scroller's
// visible box; right to left is the mirror of left to right (the card's two
// gaps to the panel's edges swap sides, within a pixel); the panel scrolls
// nothing sideways. A press on the second tab and back keeps it so.
// Round 32 acceptance (D1): the first section holds a value with no break in
// it (a URL). It has to wrap inside its field; the panel's own scrollers
// (overflow hidden included) hold no sideways overflow and stand at
// scrollLeft 0 -- a hidden scroller with 638 px of content in 352 was
// scrolled 14 px sideways right to left, every card 2 px past the edge.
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

const PAGE = (theme, dir, lang) => `<!doctype html>
<html lang="${lang}" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r32', pluginListVersion: 'r32', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root"><p>Pages</p>
<sf-view-properties id="c" aria-label="Page" panel panel-size="2" sections-as="tabs" panel-label="About the company" mode="auto"></sf-view-properties>
</main>
<script>
(function(){
  var field=function(key,label,value,type){return {key:key,label:label,propertyType:type||'string',value:value}};
  var record={record_id:'p1',collection:'pages',revision:'1',label:'About the company',title:'About the company',actions:['record.edit'],
    sections:[
      {key:'main',label:'Main',groups:[{key:'page',label:'Page',fields:[field('title','Title','About the company'),field('address','Address','about/'),
        field('state','State','draft','choice'),field('template','Template','Page'),
        field('note','Note','https://example.test/very/long/path/without/spaces/that/should/wrap/or/clip/inside/the/card')]}]},
      {key:'seo',label:'SEO',groups:[{key:'meta',label:'Meta',fields:[field('description','Description','A page about the company and its people')]}]},
      {key:'access',label:'Access',groups:[{key:'who',label:'Who sees it',fields:[field('roles','Roles','Everyone')]}]}]};
  record.sections[0].groups[0].fields[2].options=[{value:'draft',label:'Draft'},{value:'live',label:'Live'}];
  var card=document.getElementById('c');
  card.setAttribute('record-id','p1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.18.0',capabilities:['record-open'],
    raise:function(intent){return Promise.resolve(intent==='record.load'?{answer:'applied',record:record}:{answer:'applied'})}})});
})();
</script></body></html>`;

const LOADS = Number(process.env.R32_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

const measure = (page) => page.evaluate(() => {
  const content = document.getElementById('c')?.panelContent?.();
  const shell = content?.closest('[data-sf-drawer-root]') ?? document;
  const panel = shell.querySelector('.sf-drawer-panel')?.getBoundingClientRect();
  const groups = [...(content?.querySelectorAll('[data-group]') ?? [])].filter((node) => node.getClientRects().length);
  const box = (rect) => ({left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width)});
  const scroll = content?.querySelector('.sf-property-view-scroll, .sf-property-view-frame')?.getBoundingClientRect();
  // The panel's own scrollers, overflow hidden included: nothing sideways, not scrolled.
  const own = [...(content?.querySelectorAll('.sf-property-view-scroll, .sf-property-view-frame, .sf-property-view-sections') ?? [])]
    .filter((node) => node.getClientRects().length && (node.scrollWidth > node.clientWidth + 1 || Math.abs(node.scrollLeft) > 0))
    .map((node) => `${String(node.className).split(' ')[0]} ${node.scrollWidth}/${node.clientWidth} at ${node.scrollLeft}`);
  // The long value: its text inside its field.
  const leaf = [...(content?.querySelectorAll('*') ?? [])].find((node) => !node.children.length && node.textContent.startsWith('https://example.test/'));
  const field = leaf?.closest('.sf-property-view-field-value');
  const valueBox = (node) => { const rect = node?.getBoundingClientRect(); return rect ? {left: Math.round(rect.left), right: Math.round(rect.right)} : null; };
  const scrollers = [...(content?.querySelectorAll('*') ?? [])].filter((node) => node.scrollWidth > node.clientWidth + 1
    && ['auto', 'scroll'].includes(getComputedStyle(node).overflowX) && !node.closest('sf-tabs, [role="tablist"]'));
  return {
    viewport: innerWidth,
    panel: panel ? box(panel) : null,
    scroll: scroll ? box(scroll) : null,
    groups: groups.map((node) => {
      const rect = node.getBoundingClientRect();
      const inner = [...node.querySelectorAll('.sf-property-view-field, [data-field]')].filter((one) => one.getClientRects().length)
        .map((one) => one.getBoundingClientRect());
      return {key: node.dataset.group, ...box(rect),
        fieldsLeft: inner.length ? Math.round(Math.min(...inner.map((one) => one.left))) : null,
        fieldsRight: inner.length ? Math.round(Math.max(...inner.map((one) => one.right))) : null};
    }),
    sideways: scrollers.map((node) => `${node.className || node.localName} ${node.scrollWidth}/${node.clientWidth}`),
    own,
    longValue: leaf ? {text: valueBox(leaf), field: valueBox(field)} : null,
  };
});

const check = (entry, seen, want, label) => {
  want(seen.panel && seen.groups.length > 0, `${label}: panel and groups drawn: ${JSON.stringify(seen)}`);
  if (!seen.panel) return;
  for (const group of seen.groups) {
    want(group.left >= Math.max(0, seen.panel.left) - 1 && group.right <= Math.min(seen.viewport, seen.panel.right) + 1,
      `${label}: group ${group.key} inside the panel and the window: ${JSON.stringify({group, panel: seen.panel, viewport: seen.viewport})}`);
    if (group.fieldsLeft !== null) {
      want(group.fieldsLeft >= group.left - 1 && group.fieldsRight <= group.right + 1,
        `${label}: fields of ${group.key} inside its card: ${JSON.stringify(group)}`);
    }
    if (seen.scroll) {
      want(group.left >= seen.scroll.left - 1 && group.right <= seen.scroll.right + 1,
        `${label}: group ${group.key} inside the scroller's visible box: ${JSON.stringify({group, scroll: seen.scroll})}`);
    }
  }
  want(seen.sideways.length === 0, `${label}: nothing in the panel scrolls sideways: ${JSON.stringify(seen.sideways)}`);
  want(seen.own.length === 0, `${label}: the panel's scrollers hold nothing sideways and are not scrolled: ${JSON.stringify(seen.own)}`);
  want(seen.longValue, `${label}: the long value is drawn`);
  if (seen.longValue) {
    const {text, field} = seen.longValue;
    want(text && field && text.left >= field.left - 1 && text.right <= field.right + 1,
      `${label}: the long value wraps inside its field: ${JSON.stringify(seen.longValue)}`);
  }
};

try {
  const looks = [[390, true], [390, false], [1440, false]];
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const [width, touch] of looks) for (const [dir, lang] of [['ltr', 'en'], ['rtl', 'ar']]) {
    const phone = touch;
    const entry = {width, touch, dir, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, lang)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      // The set ships ru and en words only: a page in Arabic is told so once (expected, the study §3).
      if (message.type() === 'warning' && /\bar\b|Arabic|language/iu.test(message.text())) return;
      if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    try {
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => document.querySelector('[data-group="page"]') && document.querySelector('[data-action="close"]'), null, {timeout: 15000});
      await page.waitForTimeout(1200);
      entry.first = await measure(page);
      check(entry, entry.first, want, 'opened');
      // A real press on the second tab and back to the first.
      const tab = (text) => page.locator('[role="tab"]', {hasText: text}).filter({visible: true}).first();
      for (const text of ['SEO', 'Main']) {
        const target = tab(text);
        await target.waitFor({state: 'visible', timeout: 8000});
        if (phone) await target.tap(); else await target.click();
        await page.waitForTimeout(500);
      }
      entry.back = await measure(page);
      check(entry, entry.back, want, 'after the tabs');
      // Right to left is the mirror of the same look left to right.
      const pairOf = results.find((one) => one.dir === 'ltr' && one.width === width && one.touch === touch && one.theme === theme && one.load === load);
      if (dir === 'rtl' && pairOf?.first?.panel && entry.first?.panel) {
        const gaps = (seen) => seen.groups.map((group) => [group.left - seen.panel.left, seen.panel.right - group.right]);
        const ltr = gaps(pairOf.first);
        const rtl = gaps(entry.first);
        entry.mirror = {ltr, rtl};
        want(ltr.length === rtl.length && ltr.every(([start, end], index) => Math.abs(start - rtl[index][1]) <= 1 && Math.abs(end - rtl[index][0]) <= 1),
          `right to left mirrors left to right: ${JSON.stringify(entry.mirror)}`);
      }
      if (process.env.R32_SHOTS) await page.screenshot({path: join(process.env.R32_SHOTS, `rtl-phone-${width}${touch ? '-touch' : ''}-${dir}-${theme}.png`)});
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'property-view-rtl-phone', result: failures.length ? 'PROPERTY_VIEW_RTL_PHONE_FAIL' : 'PROPERTY_VIEW_RTL_PHONE_OK',
  runs: results.length, failures, results: results.map(({width, touch, dir, theme, load, first, mirror}) => ({width, touch, dir, theme, load, panel: first?.panel, groups: first?.groups, mirror}))}, null, 1));
if (failures.length) process.exit(1);
