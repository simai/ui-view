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
// The copy served on --base must keep the frames' sandbox as Docara writes it
// and GitHub Pages serves it (allow-scripts, no allow-same-origin): an example
// that keeps something in storage draws without it there.
//
// This script opens every page of a built site (served on --base) at 1920
// px, scrolls it through so every example frame loads, waits until the
// examples have drawn, then narrows the page step by step down to 360 px
// (WIDTHS below) and at each step reads each example's height (the frame's
// body without the preview's inset) with the frame's width. It writes
// config/example-heights.json: {"<examples folder>": [{"width": px,
// "height": px}, ...]}, a reading per frame width the example was seen at,
// narrowest first (an example on two pages is read on both; the same width
// keeps the larger height). Then:
//
//   - scripts/build-properties.mjs writes each property example's reserve
//     into its index.css;
//   - scripts/build-pages.mjs writes the home showcase's reserve into the
//     sheet it generates;
//   - --apply writes the reserve of every other example into its own
//     index.css, between the markers below (the file is made if missing).
//
// Usage: node site/scripts/record-example-heights.mjs --base http://127.0.0.1:PORT [--apply] [--pages /ru/a/,/ru/b/] [--fresh] [--built <folder served>]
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
// --fresh opens the page anew at every width instead of narrowing one loaded
// page. It takes thirteen loads a page instead of one and is the truth for
// an example that decides something once, as it loads, from its width:
// guide/density writes its status line then (a long sentence under 960 px, a
// short one from it), so narrowed from 1920 px it kept the short line and
// read 20-40 px less than a reader gets. Of the 62 examples it is the only
// one whose narrowed reading differed from a fresh one at 1440, 1024, 768 and
// 390 px (248 of 252 readings equal); its page is read with --fresh.
const fresh = argv.includes('--fresh');
const store = join(site, 'config/example-heights.json');
const START = '/* reserve: written by scripts/record-example-heights.mjs */';
const END = '/* reserve: end */';
// The page widths read, widest first. A frame's width follows the page's all
// the way (a documentation page: 998 px from 1728, 760 at 1440, 600 at 1280,
// 568 at 1024, 606 at 768, 414 at 640, 286 at 390), so the common screens
// are each read: desktops and laptops, a tablet, a narrow window, phones.
const WIDTHS = [1920, 1536, 1440, 1366, 1280, 1024, 768, 640, 430, 414, 390, 375, 360];
// The set's own parts an example waits for before it shows.
const PARTS = 'sf-view, sf-view-table, sf-table, sf-view-properties, sf-view-board, sf-view-cards, sf-view-calendar, sf-view-flow';
// A view that has drawn: defined and past its first answer.
const DRAWN = ':is(sf-view, sf-data-view):defined:not([data-sf-awaiting])';

// The CSS block that holds an example's drawn height (also used by
// build-properties.mjs for the property examples).
// The height to hold at every frame width, from the readings: [{max, height}],
// the first without a limit, each next one for frames up to `max` px wide (a
// later one stands over an earlier one, as rules do).
//
// The first version held two heights, frames from 641 px and frames below,
// read at 1440 and 390 px. An example turns from a table into stacked rows at
// a width of its own, not at 640: on a tablet (a frame of 606 px) the list of
// the home page drew 688 px and held the phone's 1571, an empty band of 883 px
// under it. So a height is held only where it was read: at a reading's width
// its height, between two readings the smaller of the two, beyond the outer
// readings the outer one. Between readings an example may still grow once, to
// its drawn height; it never holds more than it draws at a width that was read.
export function reserveSteps(entry) {
  const readings = (Array.isArray(entry) ? entry : []).filter((reading) => reading.width > 0 && reading.height > 0)
    .map((reading) => ({width: Math.ceil(reading.width), height: Math.ceil(reading.height)})).sort((a, b) => a.width - b.width);
  if (readings.length === 0) return [];
  const steps = [{max: null, height: readings.at(-1).height}];
  const add = (max, height) => { if (steps.at(-1).height !== height) steps.push({max, height}); };
  for (let index = readings.length - 1; index >= 0; index -= 1) {
    // A frame's width may be a fraction of a pixel off the reading's.
    add(readings[index].width + 1, readings[index].height);
    add(readings[index].width - 2, index > 0 ? Math.min(readings[index].height, readings[index - 1].height) : readings[index].height);
  }
  return steps;
}

export function reserveCss(entry) {
  const steps = reserveSteps(entry);
  if (steps.length === 0) return '';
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
  // page's width (20 px on a desktop, 16 px on a phone), not the frame's.
  const inset = '2 * var(--docara-example-inset, 0px)';
  // The body's own margin is off from the first frame, as the Framework's
  // sheet sets it: Docara counts the margins into the height the frame
  // reports, and a report made before that sheet arrived was 16 px taller
  // (the browser's 8 px above and below); on a slow network Docara applies
  // it after three seconds, and the frame grew by 16 px and came back.
  lines.push('body { box-sizing: border-box; margin: 0; }');
  for (const step of steps) {
    const rule = `body { min-block-size: calc(${step.height}px + ${inset}) !important; }`;
    lines.push(step.max === null ? rule : `@media (max-width: ${step.max}px) { ${rule} }`);
  }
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
// Each frame is named by its example; the page gets the example's heights by
// frame width as a custom property, and two rules read it. The frame's width
// decides, as inside the frame, so the panel is the query container (its
// content box is the frame's width).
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
const HOST_FRAME = (panel) => `.docara-example-preview:not([data-docara-example-viewer-active="true"]) .docara-example-preview__panel${panel} > iframe[data-docara-example-frame][data-view-example-reserve]`;
const HOST_RESERVE_RULES = [
  '.docara-example-preview__panel:has(> iframe[data-view-example-reserve]) { container-type: inline-size; }',
  `${HOST_FRAME('')} { block-size: var(--view-example-reserve); min-block-size: var(--view-example-reserve); }`,
  `${HOST_FRAME('[data-docara-example-inset]')} { block-size: calc(var(--view-example-reserve) + 2 * var(--sf-space-2)); min-block-size: calc(var(--view-example-reserve) + 2 * var(--sf-space-2)); }`,
];

// A built page with the reserve on each of its example frames: {html, count}.
// A frame whose example has no recorded height is left as Docara made it.
export function hostReserve(html, heights) {
  let count = 0;
  const folders = new Map();
  const next = html.replace(/<iframe\b(?=[^>]*\bdata-docara-example-frame\b)(?![^>]*\bdata-view-example-reserve\b)[^>]*>/gu, (tag) => {
    const folder = tag.match(/&lt;base href=&quot;[^&]*?\/_docara\/examples\/([^&]+?)\/&quot;/u)?.[1];
    if (!folder || !/^[\w./-]+$/u.test(folder)) return tag;
    const steps = reserveSteps(heights[folder]);
    if (steps.length === 0) return tag;
    count += 1;
    folders.set(folder, steps);
    return `<iframe data-view-example-reserve="${folder}"${tag.slice('<iframe'.length)}`;
  });
  if (count === 0) return {html, count};
  const rules = [...HOST_RESERVE_RULES];
  for (const [folder, steps] of folders) for (const step of steps) {
    const rule = `iframe[data-view-example-reserve="${folder}"] { --view-example-reserve: ${step.height}px; }`;
    rules.push(step.max === null ? rule : `@container (max-width: ${step.max}px) { ${rule} }`);
  }
  const head = next.indexOf('</head>');
  if (head < 0) throw new Error('record-example-heights: a page with example frames has no </head>');
  return {html: `${next.slice(0, head)}<style data-view-example-reserve>\n${rules.join('\n')}\n</style>\n${next.slice(head)}`, count};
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
  // An example's readings on the page as it is now: [{folder, height, width}].
  const readAll = async (page) => {
    const readings = [];
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue;
      // A frame Docara has not styled yet has not drawn: it is not read. The
      // mark is on the frame element, read from the page: inside a frame
      // sandboxed as on GitHub Pages (allow-scripts alone, an opaque origin)
      // frameElement is null, and every frame read as not styled.
      const element = await frame.frameElement().catch(() => null);
      if (!element || (await element.getAttribute('data-docara-example-styled').catch(() => null)) === null) continue;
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
      if (read && read.height > 0 && read.width > 0) readings.push(read);
    }
    return readings;
  };
  // The page opened at a width, with every example frame loaded and drawn.
  const open = async (path, width) => {
    const context = await browser.newContext({viewport: {width, height: 900}});
    const page = await context.newPage();
    await page.goto(base + path, {waitUntil: 'load'}).catch(() => {});
    // The heights are those of the frames as GitHub Pages serves them:
    // sandbox="allow-scripts" alone, so an example has no storage there. The
    // examples that open their list head's view strip the first time keep
    // that in localStorage; in a frame that also has allow-same-origin (the
    // local copy before 2026-12-10) the strip showed and was recorded, and on
    // view.simai.io the frames held 54-62 px under four examples that nothing
    // drew. A copy that opens its frames to the site's origin is refused.
    const opened = await page.locator('iframe[data-docara-example-frame][sandbox*="allow-same-origin"]').count();
    if (opened > 0) throw new Error(`record-example-heights: ${path} has ${opened} example frame(s) with allow-same-origin; serve the frames as GitHub Pages does (sandbox="allow-scripts")`);
    for (let step = 0; step < 16; step += 1) { await page.mouse.wheel(0, 900); await page.waitForTimeout(250); }
    // Docara loads a frame's document when the frame comes near the screen
    // and marks the frame data-docara-example-styled once the page's styles
    // and the Framework scripts are in it. A fixed wait read a frame that
    // had not loaded (it was skipped: a small example of the home page lost
    // a reading in one run and kept it in the next) or had not settled. Each
    // frame is brought to the screen and waited for.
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
    return {context, page};
  };
  // The reading is taken when two in a row agree.
  const settled = async (page) => {
    let readings = [];
    let last = '';
    for (let round = 0; round < 12; round += 1) {
      await page.waitForTimeout(700);
      readings = await readAll(page);
      const now = JSON.stringify(readings);
      if (now === last) break;
      last = now;
    }
    for (const read of readings) {
      heights[read.folder] ??= {};
      heights[read.folder][read.width] = Math.max(heights[read.folder][read.width] ?? 0, read.height);
    }
  };
  for (const path of pages) {
    if (fresh) {
      for (const width of WIDTHS) {
        const {context, page} = await open(path, width);
        await settled(page);
        await context.close();
      }
    } else {
      const {context, page} = await open(path, WIDTHS[0]);
      for (const width of WIDTHS) {
        // The examples lay themselves out again at the new width.
        await page.setViewportSize({width, height: 900});
        await settled(page);
      }
      await context.close();
    }
    console.log(path);
  }
  await browser.close();
  // A run over named pages replaces the readings it has made (an example's
  // reading at a frame width) and keeps the rest of the record; a run over
  // every page writes the record whole.
  const all = {};
  if (option('--pages')) {
    for (const [folder, readings] of Object.entries(readHeights())) {
      all[folder] = Object.fromEntries((Array.isArray(readings) ? readings : []).map((reading) => [reading.width, reading.height]));
    }
  }
  for (const [folder, readings] of Object.entries(heights)) all[folder] = {...all[folder], ...readings};
  const sorted = Object.fromEntries(Object.keys(all).sort().map((key) => [key,
    Object.keys(all[key]).map(Number).sort((a, b) => a - b).map((width) => ({width, height: all[key][width]}))]));
  writeFileSync(store, '{\n' + Object.entries(sorted).map(([folder, readings]) => `  ${JSON.stringify(folder)}: ${JSON.stringify(readings)}`).join(',\n') + '\n}\n');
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
