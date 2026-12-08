#!/usr/bin/env node
// Records the height every live example has drawn, so the example can hold it
// from its first frame (view returns VR2-7).
//
// Docara lays a live example in a frame and sizes the frame by the frame's
// own height, once the page's styles have reached it. The SIMAI Framework
// parts inside draw later -- a table after its first answer, a property's
// four sections after their renderers -- so the frame first takes the height
// of the example's still empty markup (38-46 px of a table, 672 px of a
// property page) and then grows to the drawn height, moving the page below
// it: page CLS up to 0.70 on a scrolled component page, 0.42 on a property
// page. An example that holds its drawn height from its first frame gives
// Docara the final height at once; Docara's own share (the frame's 192 px
// reserve before the styles arrive) is Docara's.
//
// This script opens every page of a built site (served on --base) at 1440
// and 390 px, scrolls it through so every example frame loads, waits until
// the examples have drawn, and reads each example's height (the frame's body
// without the preview's inset) with the frame's width. It writes config/example-heights.json:
// {"<examples folder>": {"wide": px, "narrow": px}}, wide being frames from
// 641 px, narrow below (the largest of every page the example is on). Then:
//
//   - scripts/build-properties.mjs writes each property example's reserve
//     into its index.css;
//   - scripts/build-pages.mjs writes the home showcase's reserve into the
//     sheet it generates;
//   - --apply writes the reserve of every other example into its own
//     index.css, between the markers below (the file is made if missing).
//
// Usage: node site/scripts/record-example-heights.mjs --base http://127.0.0.1:PORT [--apply] [--pages /ru/a/,/ru/b/] [--built <folder served>]
//        (--pages reads the named pages only and keeps the recorded heights of examples on other pages)
//        node site/scripts/record-example-heights.mjs --apply   (writes the CSS from the JSON only)
// Needs playwright-core (or playwright) resolvable from the working folder or NODE_PATH, and Chrome.

import {existsSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const option = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const base = option('--base');
const apply = argv.includes('--apply');
const store = join(site, 'config/example-heights.json');
const START = '/* reserve: written by scripts/record-example-heights.mjs */';
const END = '/* reserve: end */';
const NARROW = 640;
// The set's own parts an example waits for before it shows.
const PARTS = 'sf-view, sf-view-table, sf-table, sf-view-properties, sf-view-board, sf-view-cards, sf-view-calendar, sf-view-flow';
// A view that has drawn: defined and past its first answer.
const DRAWN = ':is(sf-view, sf-data-view):defined:not([data-sf-awaiting])';

// The CSS block that holds an example's drawn height (also used by
// build-properties.mjs for the property examples).
export function reserveCss(entry) {
  if (!entry || !(entry.wide > 0 || entry.narrow > 0)) return '';
  const lines = [START,
    '/* The height this example has drawn, held from its first frame: Docara sizes the frame by its body before the',
    '   SIMAI Framework parts inside have drawn, and the page below moved when they did. */'];
  // Until the set's own parts are defined they have no height and the parts
  // below them would move when they draw: the example shows when they are.
  // Parts in a tab panel count only while their panel is open: a closed tab's
  // part is defined when its tab opens, so waiting for it kept a tabbed
  // example blank (the home showcase, VS-SITE-1). The open panel holds itself
  // until its own parts are defined; sf-tabs is waited for, as it decides
  // which panel is open.
  // Only the first paint is held: a part made inside a view that has drawn
  // (a layout switched to, whose code is still on the way) is the view's to
  // show -- it holds the list's place with the layout's skeleton -- and the
  // example no longer goes blank while it loads (VSA-5).
  lines.push(`body:has(:is(sf-tabs, ${PARTS}):not(:defined):not([data-sf-tab-panel] *):not(${DRAWN} *)) { visibility: hidden; }`);
  lines.push(`[data-sf-tab-panel]:not([hidden]):has(:is(${PARTS}):not(:defined):not(${DRAWN} *)) { visibility: hidden; }`);
  // !important, and the box named: Docara's frame runtime writes
  // min-height: 0 on the frame's body, inline, each time the page sends the
  // frame its environment (vendor/simai/docara PortableMarkdownRenderer.php,
  // applyEnvironment). An inline declaration beats a sheet's, so the reserve
  // was never applied: the body's computed min-block-size was 0px in every
  // frame. Only an important declaration of a sheet stands over an inline one.
  // The height recorded is the body's border box without the preview's
  // inset: Docara moves the preview panel's padding into the frame's body
  // (--docara-example-inset, above and below), and that padding follows the
  // page's width (20 px on a desktop, 16 px on a phone), not the frame's. A
  // small frame of the home page is narrow on both and drew 302 and 294 px;
  // without the inset it is one height.
  const inset = '2 * var(--docara-example-inset, 0px)';
  // The body's own margin is off from the first frame, as the Framework's
  // sheet sets it: Docara counts the margins into the height the frame
  // reports, and a report made before that sheet arrived was 16 px taller
  // (the browser's 8 px above and below); on a slow network Docara applies
  // it after three seconds, and the frame grew by 16 px and came back.
  lines.push('body { box-sizing: border-box; margin: 0; }');
  if (entry.wide > 0) lines.push(`body { min-block-size: calc(${Math.ceil(entry.wide)}px + ${inset}) !important; }`);
  if (entry.narrow > 0) lines.push(`@media (max-width: ${NARROW}px) { body { min-block-size: calc(${Math.ceil(entry.narrow)}px + ${inset}) !important; } }`);
  lines.push(END);
  return lines.join('\n') + '\n';
}

export function readHeights() {
  return existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : {};
}

// The reserve block stays where the file has it: rules written after it by
// hand stay after it (the block used to move to the file's end on every
// --apply, which rewrote examples/home/list/index.css for no change of its
// rules). A file without the block gets it at its end.
function withReserve(css, entry) {
  const block = reserveCss(entry);
  const at = css.indexOf(START);
  if (at >= 0) {
    const end = css.indexOf(END, at);
    if (end < 0) throw new Error('record-example-heights: a reserve block without its end marker');
    const after = css.slice(end + END.length).replace(/^\n/u, '');
    return css.slice(0, at) + block + after;
  }
  return block ? `${css.replace(/\n*$/u, css ? '\n' : '')}${css ? '\n' : ''}${block}` : css;
}

// The same reserve on the page that holds the frame. Docara gives every
// example frame 192 px (--sf-f2) until the frame's document has loaded, has
// taken the page's styles and has reported its height, so a frame held its
// 192 px for the first second and then took its real height, moving the page
// below it. Docara has no setting for a frame's first height, and a page
// transform cannot add one (docs/DOCARA-REQUESTS.md, 15), so this is written
// into the built pages after verify-static, by scripts/landing-transform.mjs
// (run by publish-local.sh and by deploy/site/build-site.sh).
//
// Each frame gets its two heights as custom properties; one rule per page
// reads them. The frame's width decides wide or narrow, as inside the frame,
// so the panel is the query container (its content box is the frame's width).
// Until the frame's document is in, the panel still has its own padding above
// and below and the frame takes the recorded height; then the padding moves
// into the frame (the panel is marked data-docara-example-inset) and the
// frame takes the recorded height and that padding. Docara's own height,
// written inline once the frame reports, wins over block-size; min-block-size
// keeps the frame from going under the reserve when a report comes from a
// frame the page's styles have not reached (Docara applies such a report
// after three seconds on a slow network: the body still had the browser's
// 8 px margins and no inset, and the frame dipped by 24 px and came back).
// The responsive viewer sizes its frame itself and is left alone.
export const HOST_RESERVE_STYLE = `<style data-view-example-reserve>
.docara-example-preview__panel:has(> iframe[data-view-example-reserve]) { container-type: inline-size; }
${[['wide', ''], ['narrow', `@container (max-width: ${NARROW}px)`]].map(([kind, query]) => {
  const frame = (panel) => `.docara-example-preview:not([data-docara-example-viewer-active="true"]) .docara-example-preview__panel${panel} > iframe[data-docara-example-frame][data-view-example-reserve]`;
  const rules = [
    `${frame('')} { block-size: var(--view-example-${kind}); min-block-size: var(--view-example-${kind}); }`,
    `${frame('[data-docara-example-inset]')} { block-size: calc(var(--view-example-${kind}) + 2 * var(--sf-space-2)); min-block-size: calc(var(--view-example-${kind}) + 2 * var(--sf-space-2)); }`,
  ];
  return query ? `${query} {\n  ${rules.join('\n  ')}\n}` : rules.join('\n');
}).join('\n')}
</style>
`;

// A built page with the reserve on each of its example frames: {html, count}.
// A frame whose example has no recorded height is left as Docara made it.
export function hostReserve(html, heights) {
  let count = 0;
  const next = html.replace(/<iframe\b(?=[^>]*\bdata-docara-example-frame\b)(?![^>]*\bdata-view-example-reserve\b)[^>]*>/gu, (tag) => {
    const folder = tag.match(/&lt;base href=&quot;[^&]*?\/_docara\/examples\/([^&]+?)\/&quot;/u)?.[1];
    const entry = folder ? heights[folder] : null;
    if (!entry || !(entry.wide > 0 || entry.narrow > 0)) return tag;
    count += 1;
    // An example seen at one kind of width only (a small frame in a card of
    // the home page is narrow on every screen) holds that height at both.
    const wide = Math.ceil(entry.wide > 0 ? entry.wide : entry.narrow);
    const narrow = Math.ceil(entry.narrow > 0 ? entry.narrow : entry.wide);
    return `<iframe data-view-example-reserve style="--view-example-wide:${wide}px;--view-example-narrow:${narrow}px"${tag.slice('<iframe'.length)}`;
  });
  if (count === 0) return {html, count};
  const head = next.indexOf('</head>');
  if (head < 0) throw new Error('record-example-heights: a page with example frames has no </head>');
  return {html: `${next.slice(0, head)}${HOST_RESERVE_STYLE}${next.slice(head)}`, count};
}

async function record() {
  const require = createRequire(join(process.cwd(), 'noop.js'));
  let chromium;
  try { ({chromium} = require('playwright-core')); } catch { ({chromium} = require('playwright')); }
  const built = resolve(option('--built') ?? join(site, 'build_production'));
  const pages = option('--pages')?.split(',') ?? (() => {
    const found = [];
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (name === 'index.html' && readFileSync(path, 'utf8').includes('<iframe')) found.push('/' + path.slice(built.length + 1, -'index.html'.length));
      }
    };
    walk(join(built, 'ru'));
    return found.sort();
  })();
  const browser = await chromium.launch({headless: true, channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars']});
  const heights = {};
  for (const path of pages) for (const width of [1440, 390]) {
    const context = await browser.newContext({viewport: {width, height: 900}});
    const page = await context.newPage();
    await page.goto(base + path, {waitUntil: 'load'}).catch(() => {});
    for (let step = 0; step < 16; step += 1) { await page.mouse.wheel(0, 900); await page.waitForTimeout(250); }
    // Docara loads a frame's document when the frame comes near the screen
    // and marks the frame data-docara-example-styled once the page's styles
    // and the Framework scripts are in it. A fixed wait read a frame that
    // had not loaded (it was skipped: a small example of the home page lost
    // its 1440 px reading in one run and kept it in the next) or had not
    // settled. Each frame is brought to the screen and waited for.
    const shown = 'iframe[data-docara-example-frame]:not([data-docara-example-responsive-frame])';
    const count = await page.locator(shown).count();
    for (let index = 0; index < count; index += 1) {
      const frame = page.locator(shown).nth(index);
      if (!(await frame.isVisible().catch(() => false))) continue;
      await frame.scrollIntoViewIfNeeded().catch(() => {});
      await frame.evaluate((element) => new Promise((done) => {
        const limit = Date.now() + 20000;
        const look = () => (element.hasAttribute('data-docara-example-styled') || Date.now() > limit ? done() : setTimeout(look, 100));
        look();
      })).catch(() => {});
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(4000);
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue;
      const read = await frame.evaluate(() => {
        const at = String(document.baseURI).match(/\/_docara\/examples\/(.+?)\/?(?:index\.html)?(?:[?#].*)?$/u);
        if (!at) return null;
        const body = document.body;
        // The reserve is !important in the example's sheet; only an
        // important inline value takes it off for the reading.
        const before = [body.style.getPropertyValue('min-block-size'), body.style.getPropertyPriority('min-block-size')];
        body.style.setProperty('min-block-size', '0px', 'important');
        const inset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--docara-example-inset')) || 0;
        const height = Math.ceil(body.getBoundingClientRect().height - 2 * inset);
        if (before[0]) body.style.setProperty('min-block-size', before[0], before[1]); else body.style.removeProperty('min-block-size');
        return {folder: at[1], height, width: document.documentElement.clientWidth};
      }).catch(() => null);
      if (!read || !(read.height > 0)) continue;
      const kind = read.width > NARROW ? 'wide' : 'narrow';
      heights[read.folder] ??= {};
      heights[read.folder][kind] = Math.max(heights[read.folder][kind] ?? 0, read.height);
    }
    await context.close();
    console.log(path, width);
  }
  await browser.close();
  // A run over named pages replaces the examples it has seen and keeps the
  // rest of the record; a run over every page writes the record whole.
  const all = option('--pages') ? {...readHeights(), ...heights} : heights;
  const sorted = Object.fromEntries(Object.keys(all).sort().map((key) => [key, all[key]]));
  writeFileSync(store, JSON.stringify(sorted, null, 2) + '\n');
  return sorted;
}

function applyAll(heights) {
  let changed = 0;
  for (const [folder, entry] of Object.entries(heights)) {
    if (folder.startsWith('properties/')) continue; // build-properties.mjs writes these
    if (folder === 'home/showcase') continue; // build-pages.mjs writes its sheet and the reserve
    const dir = join(site, 'examples', folder);
    if (!existsSync(dir)) continue;
    const file = join(dir, 'index.css');
    const css = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const next = withReserve(css, entry);
    if (next !== css) { writeFileSync(file, next); changed += 1; }
  }
  console.log(JSON.stringify({examples: Object.keys(heights).length, changed}));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const heights = base ? await record() : readHeights();
  if (apply) applyAll(heights);
}
