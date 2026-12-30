#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The steps of the page «Массовые действия» by real presses on the page's own
// example (site/examples/guide/bulk-orders, or EXAMPLE=<folder>), at 1440 and
// 390, with the list head and without it, in Chromium. Escape from a row's box
// takes the marks off in two presses at most, as on the board and the cards;
// the first leaves the focus on the row. The line «note» says how many it took.
// An open row menu, tooltip or cell editor (1440: a phone's list has none) takes
// Escape first: it closes, the marks stand. The example has no cell to edit, so
// for these steps its host also lets the amount be written.
// Nothing leaves the probe: the icons are drawn with the build's own font, and
// anything asked of another host is a failure that names the address.
// PROBE_SHOTS=<folder> writes pictures.
import {dirname, extname, join, resolve, sep} from 'node:path';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
// The run's copy of this file lies in an overlay, by default inside the package.
function exampleAbove(folder) {
  const found = join(folder, 'site', 'examples', 'guide', 'bulk-orders');
  if (existsSync(join(found, 'index.js'))) return found;
  if (dirname(folder) === folder) throw new Error('No site/examples/guide/bulk-orders above this file: name the folder in EXAMPLE');
  return exampleAbove(dirname(folder));
}
const example = process.env.EXAMPLE ?? exampleAbove(dirname(fileURLToPath(import.meta.url)));
const read = (name) => readFileSync(join(example, name), 'utf8');
const mounts = [['/distr/core/', join(out, 'core', 'core')], ['/distr/rule/', join(out, 'core', 'rule')],
  ['/distr/component/', join(out, 'component', 'component')], ['/distr/utility/', join(out, 'utility', 'utility')],
  ['/distr/smart/', join(out, 'smart', 'smart')]];
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const file = (path) => {
  for (const [prefix, root] of mounts) {
    if (!path.startsWith(prefix)) continue;
    const target = resolve(root, path.slice(prefix.length));
    if (target.startsWith(root + sep) && existsSync(target) && statSync(target).isFile()) return target;
  }
  return null;
};
const PAGE = (head) => `<!doctype html><html lang="ru" class="theme-light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css"><style>${read('index.css')}</style>
<script>window.sfPath='/distr/';window.sfSmartPath='/distr/';window.SF_BOOT_CONFIG={cacheVersion:'p',pluginListVersion:'p',theme:false,preloader:{enabled:false},icons:{enabled:false},packages:{view:{base:'/distr/smart/'}}};</script>
<script src="/distr/core/lang/ru.js"></script><script src="/distr/core/js/core.js"></script></head>
<body>${head ? read('index.html') : read('index.html').replace(' head="list"', '')}<div style="block-size:900px"></div><script type="module">${read('index.js')}</script></body></html>`;

const failures = [];
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
try {
  for (const width of [1440, 390]) for (const head of [true, false]) {
    const scene = `${width}, ${head ? 'head="list"' : 'no list head'}`;
    const check = (what, right, found) => { if (!right) failures.push({scene, what, found}); console.log(`${right ? 'ok  ' : 'FAIL'} ${scene}: ${what}${right ? '' : ` ${JSON.stringify(found)}`}`); };
    const height = width < 768 ? 844 : 500;
    const context = await browser.newContext({viewport: {width, height}, locale: 'ru-RU'});
    const errors = [];
    await context.route('**/*', (route) => {
      const {origin, pathname} = new URL(route.request().url());
      if (origin !== 'http://probe.test') {
        errors.push(`asked of another host: ${route.request().url()}`);
        return route.fulfill({status: 204, body: ''});
      }
      if (pathname === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(head)});
      const target = file(pathname);
      return target ? route.fulfill({status: 200, contentType: `${TYPES[extname(target)] ?? 'application/octet-stream'}${/js|css|json/u.test(extname(target)) ? '; charset=utf-8' : ''}`, body: readFileSync(target)}) : route.fulfill({status: 404, body: ''});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text().slice(0, 300)); });
    const bar = page.locator('sf-view sf-bulk-actions');
    const rows = page.locator('sf-view-table :is(tbody tr, li)[data-row-id]');
    const box = (index) => rows.nth(index).locator(':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox').first();
    const rest = () => page.waitForTimeout(900);
    const now = () => page.evaluate(() => {
      const node = document.querySelector('sf-view sf-bulk-actions');
      const seen = (one) => Boolean(one?.getClientRects().length);
      const root = node?.querySelector('[data-sf-bulk-actions]');
      const at = root && seen(root) ? root.getBoundingClientRect() : null;
      const table = (() => { const all = document.createRange(); all.selectNodeContents(document.querySelector('sf-view-table')); return all.getBoundingClientRect(); })();
      return {count: Number(node?.getAttribute('count') ?? 0), text: at ? root.innerText.replace(/\s+/gu, ' ') : '', top: at?.top, bottom: at?.bottom, tableTop: table.top, tableBottom: table.bottom,
        last: Boolean(node?.parentElement?.matches('[data-sf-view-head]') && !node.nextElementSibling), window: innerHeight, scrolled: scrollY,
        log: document.querySelector('[data-log]').textContent, marks: document.querySelector('sf-view').markedIds?.length ?? null,
        focus: `${document.activeElement?.localName} ${document.activeElement?.getAttribute('data-row-id') ?? ''}`.trim()};
    });
    const press = async (words) => {
      const own = bar.locator('button:visible').filter({hasText: words});
      const icon = bar.locator(`button[aria-label^="${words}"]:visible`);
      if (await own.count()) return own.first().click();
      if (await icon.count()) return icon.first().click();
      await bar.locator('.sf-bulk-actions__more button:visible').first().click();
      return page.getByRole('menuitem').filter({visible: true, hasText: words}).first().click();
    };
    // Escape with the focus on a row's own box, then with the focus in the bar.
    const escapes = async () => {
      await box(0).click();
      await rest();
      const before = await now();
      check('one marked before Escape', before.count === 1, before);
      const row = await rows.first().evaluate((one) => `${one.localName} ${one.getAttribute('data-row-id')}`);
      await page.keyboard.press('Escape');
      await rest();
      const first = await now();
      check('after the first Escape the focus is on the row', first.focus === row, {before: before.focus, after: first.focus, row});
      let presses = 1;
      if (first.count) {
        await page.keyboard.press('Escape');
        await rest();
        presses = 2;
      }
      const last = await now();
      await shot('escape-list');
      const off = last.count === 0 && last.marks === 0;
      console.log(`note ${scene}: focus on ${before.focus} after the click, ${off ? `the marks went by Escape number ${presses}` : `the marks stand after ${presses}`}`);
      check('Escape in the list takes the marks off, in two presses at most', off, last);
      if (off) await box(0).click();
      await rest();
      await bar.locator('.sf-bulk-actions__clear button:visible').first().focus();
      await page.keyboard.press('Escape');
      await rest();
      check('Escape in the bar takes the marks off', (await now()).count === 0, await now());
    };
    // What lies over the list closes by the first Escape and the marks stand; then
    // the list takes them off as before.
    const over = async (name, open, shown, most = 2) => {
      await box(0).click();
      await box(1).click();
      await rest();
      await open();
      for (let turn = 0; turn < 20 && !await shown(); turn += 1) await page.waitForTimeout(250);
      const [there, before] = [await shown(), await now()];
      check(`${name}: open over two marked rows`, there && before.count === 2, {there, ...before});
      await shot(`over-${name.replaceAll(' ', '-')}`);
      await page.keyboard.press('Escape');
      await rest();
      const [left, after] = [await shown(), await now()];
      check(`${name}: Escape closes it`, there && !left, {there, left});
      check(`${name}: both marks stand`, after.count === 2 && after.marks === 2, after);
      let presses = 0;
      while (presses < most && (await now()).count) {
        await page.keyboard.press('Escape');
        await rest();
        presses += 1;
      }
      const last = await now();
      console.log(`note ${scene}: ${name} closed, focus on ${after.focus}, ${last.count} marked after ${presses} more`);
      check(`${name}: then the marks go, in ${most} presses at most`, last.count === 0 && last.marks === 0, last);
      // The next step starts with nothing marked and the pointer off the list.
      if (last.count) await bar.locator('.sf-bulk-actions__clear button:visible').first().click();
      await page.mouse.move(0, 0);
      await rest();
    };
    const layers = async () => {
      const menu = rows.nth(1).locator('button[data-sf-row-menu]');
      // The focus comes back to «≡», and its name may show as a tooltip: one press more.
      await over('row menu', () => menu.click(), async () => await page.getByRole('menuitem').filter({visible: true}).count() > 0, 3);
      await over('tooltip', () => menu.hover(), () => page.evaluate(() => [...document.querySelectorAll('.sf-tooltip')].some((one) => !one.closest('[hidden]') && one.getClientRects().length > 0)));
      if (width < 768) return;
      await page.evaluate(() => {
        const view = document.querySelector('sf-view');
        const port = view.hostPort;
        view.setHostPort({...port, capabilities: [...port.capabilities, 'inline-edit'], raise: async (intent, payload) => {
          const answer = await port.raise(intent, payload);
          for (const record of answer.data?.records ?? []) record.editable = ['amount'];
          return answer;
        }});
      });
      await rest();
      const editor = page.locator('.sf-table-cell-editor');
      await over('cell editor', async () => {
        await rows.nth(1).locator('td[data-key="amount"]').click();
        await page.keyboard.press('F2');
      }, async () => await editor.count() > 0);
    };
    const shot = (name) => (process.env.PROBE_SHOTS ? page.screenshot({path: join(process.env.PROBE_SHOTS, `bulk-orders-${width}-${head ? 'head' : 'dock'}-${name}.png`)}) : null);
    try {
      await page.goto('http://probe.test/');
      await rows.first().waitFor({timeout: 20000});
      await rest();
      await box(0).click();
      await box(1).click();
      await rest();
      let is = await now();
      check('two marked: «Выбрано 2»', is.count === 2 && is.text.includes('Выбрано 2'), is);
      if (head) check('the bar is the last row of the head, over the table', is.last && is.bottom <= is.tableTop + 1, is);
      await shot('two');
      // The page is scrolled inside the list: the head's bar at the top, the bar of its own at the
      // bottom. There the table must still go below the window, or the bar stands under the list, in
      // its own place: the window ends 100 px above the table's end or higher, for this step alone,
      // and half of what is below it is scrolled.
      if (!head) {
        const low = Math.min(height, Math.floor(is.tableBottom + is.scrolled) - 100);
        await page.setViewportSize({width, height: low});
        await rest();
        is = await now();
        await page.evaluate((below) => scrollTo(0, scrollY + below / 2), Math.max(0, is.tableBottom - is.window));
      } else await page.evaluate(() => { const at = (() => { const all = document.createRange(); all.selectNodeContents(document.querySelector('sf-view-table')); return all.getBoundingClientRect(); })(); scrollTo(0, scrollY + at.top + Math.min(at.height / 2, 350)); });
      await rest();
      is = await now();
      if (head) check('scrolled: the bar holds the top with the head', is.top >= 0 && is.bottom < is.window / 2 && is.tableTop < 0, is);
      else check('scrolled: the bar holds the bottom of the window', is.scrolled > 0 && is.tableBottom > is.window && Math.abs(is.bottom - is.window) <= 2, is);
      await shot('scrolled');
      await page.setViewportSize({width, height});
      await page.evaluate(() => scrollTo(0, 0));
      await rest();
      await press('Отметить оплаченными');
      await rest();
      is = await now();
      check('the line under the example says the request and the answer', /bulk\.apply_selected \(2\).*applied/u.test(is.log), is.log);
      const paid = await rows.evaluateAll((all) => all.slice(0, 2).map((row) => row.innerText.includes('Оплачен')));
      check('both orders are paid', paid.every(Boolean), paid);
      check(head ? 'applied: the marks stay' : 'applied: the bar and the marks go', head ? is.count === 2 && is.marks === 2 : is.count === 0 && !is.text, is);
      if (!head) {
        await escapes();
        await layers();
        continue;
      }
      await press('Напомнить клиенту');
      await rest();
      is = await now();
      check('refused: «Готово 0 из 2 · 2 не удалось», «Подробнее», «Повторить для 2»', ['Готово 0 из 2', '2 не удалось', 'Подробнее', 'Повторить для 2'].every((words) => is.text.includes(words)), is.text);
      check('refused: both stay marked', is.count === 2 && is.marks === 2, is);
      await shot('refused');
      await press('Подробнее');
      await rest();
      check('«Подробнее»: the reason by each record', await page.getByText('Среди отмеченных есть оплаченные заказы').filter({visible: true}).count() >= 2, await page.evaluate(() => document.body.innerText.slice(-500)));
      await page.keyboard.press('Escape');
      await rest();
      is = await now();
      check('the reasons closed: both are marked still', is.count === 2, is);
      await page.locator(width < 768 ? 'sf-view .sf-table-list-head label.sf-checkbox' : 'sf-view thead th[data-key="select"] label.sf-checkbox').first().click();
      await rest();
      is = await now();
      check('the page marked: «Выбрано 10», «Выбрать все 40»', is.count === 10 && is.text.includes('Выбрать все 40'), is);
      await press('Выбрать все 40');
      await rest();
      check('«Выбраны все 40»', (await now()).text.includes('Выбраны все 40'), await now());
      await press('Отметить оплаченными');
      await rest();
      is = await now();
      check('the action went to all 40', /bulk\.apply_under_filter \(40\).*applied/u.test(is.log), is.log);
      await bar.locator('.sf-bulk-actions__clear button:visible').first().click();
      await rest();
      check('× takes the marks off', (await now()).count === 0, await now());
      await escapes();
      await layers();
    } catch (error) {
      check('the scene runs to its end', false, String(error.message).split('\n')[0]);
    } finally {
      check('the console is clean', !errors.length, errors);
      await context.close();
    }
  }
} finally { await browser.close(); }
console.log(failures.length ? `BULK_ORDERS_PAGE_FAIL ${failures.length}` : 'BULK_ORDERS_PAGE_OK');
if (failures.length) process.exitCode = 1;
