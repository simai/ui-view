#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output

import {resolve, join} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const styles = [
  'core/core/css/core.css', 'core/core/css/utility.full.css',
  'component/component/featured-icon/css/featured-icon.css',
  'component/component/pagination/css/pagination.css',
  'smart/smart/empty-state/css/empty-state.css',
  'component/component/tabs/css/tabs.css', 'component/component/context-menu/css/context-menu.css',
  'component/component/checkbox/css/checkbox.css', 'component/component/radio/css/radio.css', 'component/component/buttons/css/buttons.css',
  // The row menu «≡» is an icon button: without its sheet it stood a bare 30 px button in every row.
  'component/component/icon-buttons/css/icon-buttons.css',
  'smart/smart/switch/css/switch.css', 'smart/smart/settings/css/settings.css',
  'smart/smart/view-table/css/view-table.css', 'smart/smart/resizer/css/resizer.css',
].map((p) => join(out, p));
const modules = [
  'core/core/js/core.js', 'core/core/js/smart-base.js', 'smart/smart/icon/js/icon.js',
  'smart/smart/button/js/button.js', 'smart/smart/button-icon/js/button-icon.js',
  'smart/smart/checkbox/js/checkbox.js', 'smart/smart/list-item/js/list-item.js',
  'smart/smart/dropdown/js/dropdown.js', 'smart/smart/input/js/input.js',
  'smart/smart/spinner/js/spinner.js', 'smart/smart/menu-context/js/menu-context.js',
  'smart/smart/tabs/js/tabs.js', 'smart/smart/tag/js/tag.js', 'smart/smart/radio/js/radio.js',
  'smart/smart/switch/js/switch.js', 'smart/smart/settings/js/settings.js',
  'smart/smart/pagination/js/pagination.js', 'smart/smart/empty-state/js/empty-state.js',
  'smart/smart/resizer/js/resizer.js', 'smart/smart/view-common/js/view-common.js', 'smart/smart/view-table/js/view-table.js',
  'smart/smart/view/js/view.js',
].map((p) => join(out, p));


// VR11-2 (view round 11, DEV msg-239b481d, study VHF-1): the person's row
// density moves the row one rung on every size step. Since the one row model
// (C146 (1)) a row is its rung's control height and its cells have no block
// padding; view 1.10.1 still added block padding for «Компактно» and
// «Просторно», which over the rung made a size 1/2 compact row taller than a
// normal one (Обычно 32, Компактно 40, Просторно 56). The gear's «Вид» rows
// are pressed with the mouse; each case, light and dark:
// - no size and size="1/2" on a normal page, and no size on a compact page;
// - body and head rows: compact < normal, compact the rung below normal
//   (read from the page's own tokens).
// - D4 (owner decision 2026-11-21): one density for the whole list, the
//   choices «Обычная» and «Компактная» in that order, no «Просторно»; the
//   list (its sf-view) carries the density, so its head and page row follow;
//   a stored «Просторно» reads as «Обычная».
// - C446 (owner 2026-11-29, view round 23) supersedes D4's words and its list
//   density: «Строки» offers «Компактные», «Обычные», «Широкие» in that order
//   (compact, normal, wide: the rung below, the rung, the rung above); only
//   the rows' height changes, and the list's own density (the system's, set
//   from outside) does not follow the choice.
// - VR11A-1 (round 11 acceptance, view round 12 VHF-8): the same with row
//   actions and personal column settings, so every row has the row menu «≡»
//   (it held a compact row at the normal height), the gear opened by a real
//   click on the settings column's head.
const failures = [];
const note = (detail) => failures.push(detail);
const browser = await chromium.launch();
const COLUMNS = [{key: 'name', label: 'Название', role: 'title'}, {key: 'city', label: 'Город'}, {key: 'code', label: 'Код'}];
const RECORDS = Array.from({length: 4}, (_, i) => ({id: String(i + 1), revision: '1', actions: ['view', 'delete'], name: `Заказ ${i + 1}`, city: 'Казань', code: `K-${i}`}));
const cases = [
  {name: 'size 1, normal page', size: null, page: null, rungs: ['--sf-ui-1\\/2--control-height', '--sf-ui-1--control-height']},
  {name: 'size 1/2, normal page', size: '1/2', page: null, rungs: ['--sf-ui-1\\/3--control-height', '--sf-ui-1\\/2--control-height']},
  {name: 'size 1, compact page', size: null, page: 'compact', rungs: null},
  {name: 'size 1, normal page, row menu', size: null, page: null, menu: true, rungs: ['--sf-ui-1\\/2--control-height', '--sf-ui-1--control-height']},
  {name: 'size 1/2, normal page, row menu', size: '1/2', page: null, menu: true, rungs: ['--sf-ui-1\\/3--control-height', '--sf-ui-1\\/2--control-height']},
];
const results = [];
try {
  for (const theme of ['light', 'dark']) for (const one of cases) {
    const context = await browser.newContext({viewport: {width: 1280, height: 800}});
    await context.route('http://probe.test/**', (route) => route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><body></body></html>'}));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => { if (!/publicPath/u.test(error.message)) errors.push(`pageerror: ${error.message}`); });
    page.on('console', (message) => { if (message.type() === 'error') errors.push(`error: ${message.text()}`); });
    await page.goto('http://probe.test/');
    await page.setContent(`<!doctype html><html class="theme-${theme}" lang="ru"${one.page ? ` data-sf-density="${one.page}"` : ''}><body style="margin:0">
      <div style="width:1000px"><sf-view id="v"${one.size ? ` size="${one.size}"` : ''} preferences-key="density.${one.name.replace(/\W+/gu, '-')}.${theme}"><sf-view-table slot="content" id="t"${one.size ? ` size="${one.size}"` : ''}></sf-view-table></sf-view></div></body></html>`);
    for (const path of styles) await page.addStyleTag({path}).catch(() => {});
    for (const path of modules) await page.addScriptTag({path, type: 'module'}).catch(() => {});
    await page.waitForFunction(() => customElements.get('sf-view') && customElements.get('sf-view-table'), null, {timeout: 8000});
    await page.evaluate(([columns, records, menu]) => document.getElementById('v').setHostPort({
      version: '1.10.0', capabilities: menu ? ['row-actions', 'personal-column-settings'] : [],
      async raise(intent, payload) {
        if (intent !== 'query.change') return {answer: 'applied'};
        return {answer: 'applied', sequence: payload.sequence, data: {records, total: records.length, columns,
          echo: {search: '', filters: {}, sort: [], page: 1, per_page: payload.query.per_page ?? 25}}};
      },
    }), [COLUMNS, RECORDS, Boolean(one.menu)]);
    await page.waitForFunction(() => document.querySelectorAll('#t tbody tr').length >= 4, null, {timeout: 8000});
    const PANEL = 'sf-settings[data-table-settings] .sf-settings-panel';
    // A «Просторно» stored before D4 reads as «Обычная» (before any click,
    // so the list's own key holds nothing yet).
    if (!one.page) {
      const stored = await page.evaluate(async () => {
        const table = document.getElementById('t');
        if (!window.SF?.Preferences?.preload) return null;
        window.SF.Preferences.preload({'sf-table/*': {v: 1, view: {density: 'spacious'}}});
        table.applyTableView();
        await new Promise((done) => setTimeout(done, 200));
        const out = {shown: table.shownViewDensity, attr: table.getAttribute('data-sf-view-density'), list: document.getElementById('v').getAttribute('data-sf-density')};
        window.SF.Preferences.preload({'sf-table/*': {v: 1, view: {}}});
        table.applyTableView();
        return out;
      });
      if (!stored) note({case: one.name, theme, got: 'no SF.Preferences.preload'});
      else if (stored.shown !== 'normal' || stored.attr || stored.list) note({case: one.name, theme, got: stored, expected: 'a stored spacious shows and draws as normal'});
    }
    const heights = {};
    for (const density of ['normal', 'compact', 'wide']) {
      const open = await page.evaluate((panel) => Boolean(document.querySelector(`${panel}:not([hidden])`)), PANEL);
      if (!open && one.menu) {
        // A person's way in: the settings column's head, clicked.
        await page.locator('#t thead th[data-key="settings"] button, #t thead th[data-key="settings"]').first().click();
        await page.waitForTimeout(500);
        await page.locator(`${PANEL} .sf-settings-panel-tabs [role="tab"]`, {hasText: 'Вид'}).first().click();
        await page.waitForTimeout(300);
      } else if (!open) {
        await page.evaluate(() => {
          const table = document.getElementById('t');
          const anchor = table.querySelector('thead th') ?? table;
          table.openContextMenu({currentTarget: anchor, target: anchor, preventDefault() {}, stopPropagation() {}}, {menu: 'table-settings'});
        });
        await page.waitForTimeout(500);
        await page.locator(`${PANEL} .sf-settings-panel-tabs [role="tab"]`, {hasText: 'Вид'}).first().click();
        await page.waitForTimeout(300);
      }
      const offered = await page.evaluate((panel) => [...document.querySelectorAll(`${panel} .sf-settings-row-main[data-sf-setting="density"]`)]
        .map((node) => node.getAttribute('data-sf-option')), PANEL);
      if (offered.join() !== 'compact,normal,wide') note({case: one.name, theme, got: `«Вид» offers ${offered.join()}`, expected: 'compact,normal,wide (C446)'});
      const row = page.locator(`${PANEL} .sf-settings-row-main[data-sf-setting="density"][data-sf-option="${density}"]`).first();
      if (!(await row.count())) { note({case: one.name, theme, density, got: 'no density row in «Вид»'}); continue; }
      // The word on the row pressed is the density it gives (DEV msg-3d7eee66:
      // the owner read «Компактно» as the normal look and «Обычно» as compact).
      const word = (await row.innerText()).replace(/\s+/gu, ' ').trim();
      const WORDS = {compact: 'Компактные', normal: 'Обычные', wide: 'Широкие'};
      if (!word.includes(WORDS[density])) note({case: one.name, theme, density, got: `the row pressed says «${word}»`});
      await row.click();
      await page.waitForTimeout(300);
      const checked = await page.evaluate((panel) => [...document.querySelectorAll(`${panel} .sf-settings-row-main[data-sf-setting="density"]`)]
        .filter((node) => node.getAttribute('aria-checked') === 'true' || node.getAttribute('aria-selected') === 'true' || node.querySelector('[aria-checked="true"], :checked'))
        .map((node) => node.getAttribute('data-sf-option')), PANEL);
      if (checked.length && checked.join() !== density) note({case: one.name, theme, density, got: `the panel marks ${checked.join()}`});
      heights[density] = await page.evaluate((rungs) => {
        const table = document.getElementById('t');
        const px = (name) => { const probe = document.createElement('div'); probe.style.blockSize = `var(${name})`; table.append(probe); const h = probe.getBoundingClientRect().height; probe.remove(); return h; };
        const menuButton = table.querySelector('tbody tr td[data-key="settings"] button');
        return {body: Math.round(table.querySelector('tbody tr').getBoundingClientRect().height),
          menu: menuButton ? Math.round(menuButton.getBoundingClientRect().height) : null,
          head: Math.round(table.querySelector('thead tr').getBoundingClientRect().height),
          attr: table.getAttribute('data-sf-view-density'), list: document.getElementById('v').getAttribute('data-sf-density'),
          rungs: rungs ? rungs.map((name) => Math.round(px(name))) : null};
      }, one.rungs);
    }
    const {normal, compact, wide} = heights;
    if (one.menu && normal && normal.menu === null) note({case: one.name, theme, got: 'no row menu «≡» in the rows'});
    if (normal && compact) {
      // On a compact page the rows are the page's compact rung already
      // (VL-118, C446: the system's density is set from outside):
      // «Компактные» keeps them; elsewhere it is the rung below.
      for (const part of ['body', 'head']) {
        const ok = one.page === 'compact' ? compact[part] === normal[part] : compact[part] < normal[part];
        if (!ok) note({case: one.name, theme, part, got: {compact: compact[part], normal: normal[part]}});
      }
      if (normal.rungs) {
        const [down, here] = normal.rungs;
        if (compact.body !== down || normal.body !== here) note({case: `${one.name}: one rung down`, theme, got: {compact: compact.body, normal: normal.body}, rungs: normal.rungs});
      }
      // The row menu follows the list's density with the row (VHF-8, D4).
      if (one.menu && compact.menu !== null && compact.menu > compact.body) note({case: one.name, theme, got: {menu: compact.menu, row: compact.body}, expected: 'the row menu within the compact row'});
      // C446: the rows' height is not the list's density -- the list's own
      // data-sf-density stays what it was for every choice.
      for (const density of ['compact', 'wide']) {
        const got = heights[density]?.list ?? null;
        if (got !== (normal.list ?? null)) note({case: one.name, theme, density, got: `the list says data-sf-density=${got}`, expected: normal.list ?? null});
      }
    }
    // «Широкие» (C446): the rows stand one rung above «Обычные».
    if (normal && wide) {
      for (const part of ['body', 'head']) {
        if (!(wide[part] > normal[part])) note({case: one.name, theme, part, got: {wide: wide[part], normal: normal[part]}, expected: 'wide rows taller'});
      }
    }
    if (errors.length) note({case: one.name, theme, errors});
    results.push({case: one.name, theme, heights});
    await context.close();
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('TABLE_DENSITY_ROWS_OK');
