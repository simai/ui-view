#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// View preferences (owner, 2026-10-14; SF.Preferences), measured on the built
// bytes in a browser that keeps them between pages:
// - a sort the person chose is the first query's sort on the next page;
// - a column the person moved and a column they hid are so before the host
//   answers -- the first paint is the person's arrangement;
// - a host's value for the person wins over this browser's copy;
// - the gear's «Вид» tab sets the rows' density, kept for this table, or for
//   all the person's tables with «Для всех моих таблиц»; alternate rows are
//   no longer the person's (C146 (4), since 1.19.0: the report's author
//   sets the stripes attribute), so the tab offers none. Since 1.22.0 (C106)
//   the gear's window is SIMAI Framework sf-settings look="panel".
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

const failures = [];
const note = (detail) => failures.push(detail);
const browser = await chromium.launch();
const context = await browser.newContext({viewport: {width: 1100, height: 800}});
await context.route('http://probe.test/**', (route) => route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><body></body></html>'}));
const COLUMNS = [{key: 'name', label: 'Название', role: 'title'}, {key: 'city', label: 'Город'}, {key: 'code', label: 'Код'}];

const open = async ({preload = null} = {}) => {
  const page = await context.newPage();
  page.on('pageerror', (error) => console.error('pageerror', error.message));
  await page.goto('http://probe.test/');
  await page.setContent(`<!doctype html><html class="theme-light" lang="ru"><body style="margin:0">
    ${preload ? `<script type="application/json" id="larena-view-preferences" data-sf-preferences>${JSON.stringify(preload)}</script>` : ''}
    <div style="width:1000px"><sf-view id="v" preferences-key="demo.list"><sf-view-table slot="content" id="t"></sf-view-table></sf-view></div></body></html>`);
  for (const path of styles) await page.addStyleTag({path}).catch(() => {});
  for (const path of modules) await page.addScriptTag({path, type: 'module'}).catch(() => {});
  await page.waitForFunction(() => customElements.get('sf-view') && customElements.get('sf-view-table'), null, {timeout: 8000});
  // The page's own columns before any answer, as a host draws them.
  await page.evaluate((columns) => document.getElementById('t').setColumns(columns), COLUMNS);
  await page.waitForTimeout(300);
  return page;
};
const heads = (page) => page.evaluate(() => [...document.querySelectorAll('#t thead th[data-key]')].map((th) => th.dataset.key).filter((key) => ['name', 'city', 'code'].includes(key)));
const connect = (page) => page.evaluate((columns) => {
  window.queries = [];
  document.getElementById('v').setHostPort({
    version: '1.10.0', capabilities: [],
    async raise(intent, payload) {
      if (intent !== 'query.change') return {answer: 'applied'};
      window.queries.push(structuredClone(payload.query));
      return {answer: 'applied', sequence: payload.sequence, data: {records: [{id: '1', name: 'A', city: 'B', code: 'C'}], total: 1, columns,
        echo: {search: '', filters: {}, sort: payload.query.sort ?? [], page: 1, per_page: payload.query.per_page ?? 25}}};
    },
  });
}, COLUMNS);

try {
  // The first visit: the person sorts by code, moves «Код» first and hides «Город».
  const first = await open();
  await connect(first);
  await first.waitForTimeout(500);
  await first.evaluate(() => {
    const table = document.getElementById('t');
    table.dispatchEvent(new CustomEvent('sf-view-table-sort-change', {bubbles: true, composed: true, detail: {key: 'code', direction: 'desc'}}));
    table.patchColumnSettingsBatch({code: {order: -1}, city: {visible: false}}, 'column-settings');
  });
  await first.waitForTimeout(600);
  const arranged = await heads(first);
  const kept = await first.evaluate(() => JSON.parse(localStorage.getItem('sf-pref:sf-table/demo.list') ?? 'null'));
  await first.close();

  // The next page: before the host answers, the arrangement is already the person's.
  const next = await open();
  const painted = await heads(next);
  await connect(next);
  await next.waitForTimeout(500);
  const firstQuery = await next.evaluate(() => window.queries[0]);
  if (JSON.stringify(painted) !== JSON.stringify(arranged) || painted.includes('city')) {
    note({case: 'the first paint is the person\'s arrangement', got: {painted, arranged, kept}});
  }
  if (firstQuery?.sort?.[0]?.key !== 'code' || firstQuery.sort[0].direction !== 'desc') note({case: 'the first query has the person\'s sort', got: firstQuery});
  await next.close();

  // The host's value for this person wins over this browser's.
  const hosted = await open({preload: {'sf-table/demo.list': {v: 1, columnSettings: {city: {visible: true, order: -2}}, sort: [{key: 'name', direction: 'asc'}]}}});
  const hostedHeads = await heads(hosted);
  await connect(hosted);
  await hosted.waitForTimeout(500);
  const hostedQuery = await hosted.evaluate(() => window.queries[0]);
  // This browser hid «Город» and sorted by code; the host shows it and sorts by name.
  if (!hostedHeads.includes('city') || hostedQuery?.sort?.[0]?.key !== 'name') note({case: "the host's value wins", got: {hostedHeads, hostedQuery}});
  await hosted.close();
  // The gear's «Вид».
  const viewed = await open();
  await connect(viewed);
  await viewed.waitForTimeout(500);
  await viewed.evaluate(() => {
    const table = document.getElementById('t');
    const anchor = table.querySelector('thead th') ?? table;
    table.openContextMenu({currentTarget: anchor, target: anchor, preventDefault() {}, stopPropagation() {}}, {menu: 'table-settings'});
  });
  await viewed.waitForTimeout(600);
  const PANEL = 'sf-settings[data-table-settings] .sf-settings-panel';
  const tabs = await viewed.evaluate((panel) => [...document.querySelectorAll(`${panel} .sf-settings-panel-tabs [role="tab"]`)].map((tab) => tab.textContent.trim()), PANEL);
  // R18 (C457, view round 24): «Компьютер», «Телефон», «Вид»; the tab is pressed by its word.
  await viewed.evaluate((panel) => [...document.querySelectorAll(`${panel} .sf-settings-panel-tabs [role="tab"]`)].find((tab) => tab.textContent.trim() === 'Вид')?.click(), PANEL);
  await viewed.waitForTimeout(500);
  // A row of the panel is pressed as a person presses it.
  const pick = (setting, option = null) => viewed.evaluate(([panel, id, value]) => {
    const row = document.querySelector(`${panel} .sf-settings-row-main[data-sf-setting="${id}"]${value ? `[data-sf-option="${value}"]` : ''}`);
    row?.click();
    return Boolean(row);
  }, [PANEL, setting, option]);
  const panel = await viewed.evaluate((selector) => Boolean(document.querySelector(`${selector} [data-sf-list="choice:density"]`)), PANEL);
  await pick('density', 'compact');
  await viewed.waitForTimeout(300);
  const offersStripes = await pick('stripes');
  await viewed.waitForTimeout(300);
  const own = await viewed.evaluate(() => ({
    density: document.getElementById('t').getAttribute('data-sf-view-density'),
    stripes: document.getElementById('t').hasAttribute('data-sf-view-stripes'),
    kept: JSON.parse(localStorage.getItem('sf-pref:sf-table/demo.list') ?? 'null')?.view ?? null,
    general: JSON.parse(localStorage.getItem('sf-pref:sf-table/*') ?? 'null')?.view ?? null,
    padding: getComputedStyle(document.querySelector('#t tbody td')).paddingTop,
  }));
  // C408 (view round 14, LV3-20): the look is the person's for every table,
  // so «Для всех моих таблиц» is no longer offered.
  const offersEverywhere = await pick('everywhere');
  await viewed.waitForTimeout(200);
  await pick('lines');
  await viewed.waitForTimeout(300);
  const everywhere = await viewed.evaluate(() => ({
    general: JSON.parse(localStorage.getItem('sf-pref:sf-table/*') ?? 'null')?.view ?? null,
    lines: document.getElementById('t').hasAttribute('data-sf-view-lines'),
  }));
  if (tabs.join() !== 'Компьютер,Телефон,Вид' || !panel) note({case: 'the gear has «Компьютер», «Телефон» and «Вид» (R18, C457)', got: {tabs, panel}});
  // The tabs and a way out on one row (owner, 2026-10-15): the panel's head.
  const head = await viewed.evaluate((selector) => {
    const panel = document.querySelector(selector);
    const tabs = panel?.querySelector('.sf-settings-panel-head .sf-settings-panel-tabs');
    const close = panel?.querySelector('.sf-settings-panel-head .sf-settings-panel-close');
    const row = (node) => node?.getBoundingClientRect();
    return {tabs: Boolean(tabs), close: Boolean(close),
      oneRow: tabs && close ? Math.abs((row(tabs).top + row(tabs).bottom) / 2 - (row(close).top + row(close).bottom) / 2) <= 4 : null,
      selected: panel?.querySelector('.sf-settings-panel-tabs [role="tab"][aria-selected="true"]')?.textContent.trim() ?? null};
  }, PANEL);
  if (!head.tabs || !head.close || !head.oneRow || head.selected !== 'Вид') note({case: 'the tab row: the tabs and a close button on one row', got: head});
  if (own.density !== 'compact' || (own.general?.density ?? own.kept?.density) !== 'compact') note({case: 'the view is set and kept for every table (C408)', got: own});
  if (offersEverywhere) note({case: '«Для всех моих таблиц» is not offered (C408, LV3-20)'});
  if (offersStripes || own.stripes) note({case: 'alternate rows are the author\'s, not offered in «Вид»', got: {offersStripes, own}});
  if (everywhere.general?.lines !== true || !everywhere.lines) note({case: 'a look row keeps it for every table (C408)', got: everywhere});
  await viewed.evaluate((selector) => document.querySelector(`${selector} .sf-settings-panel-close button`)?.click(), PANEL);
  await viewed.waitForTimeout(300);
  const closed = await viewed.evaluate(() => !document.querySelector('sf-settings[data-table-settings] .sf-settings-panel:not([hidden])'));
  if (!closed) note({case: 'the close button closes the window'});
  // The window opens again on the tab it was closed on.
  await viewed.evaluate(() => {
    const table = document.getElementById('t');
    const anchor = table.querySelector('thead th') ?? table;
    table.openContextMenu({currentTarget: anchor, target: anchor, preventDefault() {}, stopPropagation() {}}, {menu: 'table-settings'});
  });
  await viewed.waitForTimeout(600);
  const reopened = await viewed.evaluate((selector) => document.querySelector(`${selector} .sf-settings-panel-tabs [role="tab"][aria-selected="true"]`)?.textContent.trim() ?? null, PANEL);
  if (reopened !== 'Вид') note({case: 'the window reopens on «Вид»', got: reopened});
  await viewed.close();
  console.log(JSON.stringify({arranged, kept, painted, firstQuery, hostedHeads, hostedQuery, tabs, own, everywhere, head}));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_PREFERENCES_OK');
