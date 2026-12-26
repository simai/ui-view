#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Two faults of the list on a phone (Larena, 2026-12-26), by real presses at
// 1440, 768, 390 and 320 (touch pages at the last two), left to right and right
// to left, light and dark, three loads at ltr light, the console clean:
// - the host's toolbar actions (sf-view-table 1.46.3): «⋯» stands last in the
//   list's toolbar, one row with the field and the other buttons, inside the
//   table; its menu holds the actions and a choice raises
//   sf-view-table-toolbar-action once; a table without actions has no button;
// - several values in a row (1.46.4): whole values wrap onto the next line, no
//   two boxes meet, none leaves the row, each text stays in its own box, no
//   «+N»; the gaps are the row of tags'; one value longer than the line ends in
//   an ellipsis; a row of one value is as tall as on one line. Values drawn as
//   markup and by an element that is display: contents (an interactive tag).
//   At 768 and 1440 the values are cells of the table and stay on one line.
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
const PAGE = (theme, dir, size) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'phone', pluginListVersion: 'phone', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main>
<sf-view id="v" aria-label="Страницы" collection="pages" size="${size}">
  <sf-view-table slot="content" aria-label="Страницы" list-fields="4"></sf-view-table>
</sf-view>
<sf-view id="n" aria-label="Без действий" collection="plain" size="${size}">
  <sf-view-table slot="content" aria-label="Без действий"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var LONG='Закрыто пространством «Карьера и вакансии компании» до следующей публикации';
  function badge(text,scheme){return {component:{type:'badge',props:{text:text,scheme:scheme||'secondary'}}}}
  function tag(text){return {component:{type:'tag',props:{text:text,interactive:true}}}}
  var RECORDS=[
    {id:'one',revision:'1',actions:['view'],title:'Главная',path:'/',state:[badge('Черновик')],topics:[tag('Сайт')]},
    {id:'three',revision:'1',actions:['view'],title:'Чужой карьер',path:'/quarry',state:[badge('ru · Опубликовано','success'),badge('en · Черновик'),badge(LONG,'warning')],
      topics:[tag('Новости'),tag('Документы компании'),tag('Вакансии'),tag('Партнёрам')]},
    {id:'long',revision:'1',actions:['view'],title:'Архив',path:'/vault',state:[badge(LONG,'warning')],topics:[tag(LONG)]}];
  var COLUMNS=[{key:'title',label:'Страница',role:'title',sortable:true},{key:'path',label:'Адрес'},{key:'state',label:'Публикация'},{key:'topics',label:'Темы'}];
  window.raised=[];
  document.addEventListener('sf-view-table-toolbar-action',function(event){window.raised.push({action:event.detail.action,href:event.detail.href,from:event.target.closest('sf-view').id})});
  function port(){return {version:'1.15.0',capabilities:['row-actions','create-record','personal-column-settings'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){
      if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLUMNS,records:RECORDS,total:RECORDS.length}});
      return Promise.resolve({answer:'applied'})}}}
  Promise.all(['sf-view','sf-view-table'].map(function(name){return customElements.whenDefined(name)})).then(function(){
    document.querySelector('#v sf-view-table').setToolbarActions([{id:'publish-all',label:'Опубликовать всё',icon:'publish'},{id:'check',label:'Проверить ссылки'}]);
    document.querySelectorAll('sf-view-table').forEach(function(table){table.setFilterFields([{key:'path',label:'Адрес',filter:{control:'text'}}])});
    document.getElementById('v').setHostPort(port());
    document.getElementById('n').setHostPort(port())});
})();
</script></body></html>`;

const failures = [];
const results = [];
const MORE = (id) => `#${id} .sf-table-toolbar sf-button-icon[icon="more_horiz"] button`;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const near = (a, b) => Math.abs(a - b) <= 0.6;

// The toolbar's row: each control's box in the order it is drawn, from the start.
const toolbar = (page, id) => page.evaluate((view) => {
  const table = document.querySelector(`#${view} sf-view-table`);
  const bar = table.querySelector('.sf-table-toolbar');
  const rtl = getComputedStyle(table).direction === 'rtl';
  // sf-view-table has no box of its own (display: contents): the view's is meant.
  const edge = document.getElementById(view).getBoundingClientRect();
  const box = (node) => { const r = node.getBoundingClientRect(); return {from: rtl ? edge.right - r.right : r.left - edge.left, to: rtl ? edge.right - r.left : r.right - edge.left, middle: r.top + r.height / 2, width: r.width, height: r.height}; };
  const length = (name) => { const probe = document.createElement('i'); probe.style.cssText = `position:absolute;inline-size:var(${name})`; bar.append(probe); const width = probe.getBoundingClientRect().width; probe.remove(); return width; };
  const buttons = [...bar.querySelectorAll('.sf-table-list-search sf-button-icon')].map((host) => ({icon: host.getAttribute('icon'), ...box(host.querySelector('button'))}));
  const field = bar.querySelector('.sf-table-list-search .sf-search-input');
  return {list: bar.classList.contains('sf-table-toolbar--list'), width: edge.width, field: field ? box(field) : null, buttons,
    near: length('--sf-space-1\\/3'), apart: length('--sf-space-1'), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth};
}, id);

// Every row of values in the list: the box each value draws (an element that is
// display: contents draws its child's), its text's box and the row around it.
const values = (page) => page.evaluate(() => {
  const table = document.querySelector('#v sf-view-table');
  const rtl = getComputedStyle(table).direction === 'rtl';
  const rect = (node) => { const r = node.getBoundingClientRect(); return {left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height}; };
  return [...table.querySelectorAll('.sf-table-cell-values')].filter((row) => row.getClientRects().length).map((row) => {
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;inline-size:var(--sf-gap--tags);block-size:var(--sf-space-1\\/4)';
    row.append(probe);
    const gaps = rect(probe);
    probe.remove();
    const items = [...row.children].filter((node) => !node.matches('.sf-table-cell-more, .sf-table-cell-folded')).map((node) => {
      const contents = getComputedStyle(node).display === 'contents';
      const drawn = contents ? node.firstElementChild : node;
      const text = drawn.querySelector('.sf-badge-text, .sf-tag-container');
      return {contents, box: rect(drawn), text: text ? rect(text) : null, cut: text ? text.scrollWidth > text.clientWidth : null};
    });
    const item = row.closest('.sf-table-list-item');
    let oneLine = null;
    if (item && items.length === 1) {
      const before = item.getBoundingClientRect().height;
      row.style.flexWrap = 'nowrap';
      oneLine = [before, item.getBoundingClientRect().height, row.getBoundingClientRect().height, items[0].box.height];
      row.style.removeProperty('flex-wrap');
    }
    return {id: row.closest('[data-row-id]').getAttribute('data-row-id'), key: row.closest('[data-key]').getAttribute('data-key'), rtl,
      inList: Boolean(row.closest('.sf-table-list-value')), row: rect(row), item: item ? rect(item) : null, items, oneLine,
      more: Boolean(row.querySelector('.sf-table-cell-more')?.getClientRects().length), columnGap: gaps.width, rowGap: gaps.height};
  });
});

try {
  for (const width of [1440, 768, 390, 320]) for (const dir of ['ltr', 'rtl']) for (const theme of ['light', 'dark']) for (const size of ['1/2', '1']) {
    const loads = dir === 'ltr' && theme === 'light' ? 3 : 1;
    for (let load = 1; load <= loads; load += 1) {
      const phone = width < 600;
      const label = {width, dir, theme, size, load};
      const errors = [];
      const context = await browser.newContext({viewport: {width, height: 1000}, hasTouch: phone, isMobile: phone, colorScheme: theme});
      const page = await context.newPage();
      const want = (ok, got, more) => { if (!ok) failures.push({...label, got, more}); };
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route('http://probe.test/**', (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir, size)});
        if (path === '/favicon.ico') return route.fulfill({status: 204, body: ''});
        const target = file(path);
        if (!target) return route.fulfill({status: 404, body: ''});
        const type = TYPES[extname(target)] ?? 'application/octet-stream';
        return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
      });
      const press = (locator) => (phone ? locator.tap({timeout: 8000}) : locator.click({timeout: 8000}));
      const item = (text) => page.locator('.sf-context-menu--open .sf-context-menu-item').filter({hasText: text}).first();
      try {
        await page.goto('http://probe.test/');
        for (const id of ['v', 'n']) await page.locator(`#${id} [data-row-id="long"]`).first().waitFor({state: 'visible', timeout: 15000});
        await page.locator(MORE('v')).first().waitFor({state: 'visible', timeout: 8000}).catch(() => {});
        await page.waitForTimeout(400);

        // The actions: one button with the table's own name, its menu, one event for a choice.
        want(await page.locator(MORE('v')).count() === 1, 'the actions have no button, or more than one');
        want(await page.locator(MORE('n')).count() === 0, 'a table without actions draws the button');
        const row = await toolbar(page, 'v');
        want(row.list === phone, 'the list and the table changed places', row.list);
        want(row.sideways <= 0, 'the page scrolls sideways', row.sideways);
        if (phone) {
          want(row.buttons.map((one) => one.icon).join() === 'filter_list,swap_vert,settings,add,more_horiz', 'other buttons, or another order', row.buttons.map((one) => one.icon));
          const line = [row.field, ...row.buttons];
          want(line.every((one) => near(one.middle, line[0].middle)), 'the toolbar is not one row', row);
          want(line[0].from >= -0.6 && line.at(-1).to <= row.width + 0.6 && line.every((one) => one.width > 0), 'the toolbar leaves the table', row);
          const gaps = line.slice(1).map((one, index) => one.from - line[index].to);
          const wanted = [row.apart, row.near, row.near, row.apart, row.near];
          want(gaps.every((gap, index) => near(gap, wanted[index])), 'the toolbar\'s gaps are not the groups\'', {gaps, wanted});
          // The field keeps at least the room of its icon and a letter or two: a button's width.
          want(row.field.width >= row.buttons[0].width, 'nothing is left of the search field', row.field.width);
          label.field = Math.round(row.field.width);
        }
        await press(page.locator(MORE('v')).first());
        await item('Опубликовать всё').waitFor({state: 'visible', timeout: 8000});
        want(await page.locator('.sf-context-menu--open .sf-context-menu-item').count() === 2, 'the menu does not hold the two actions');
        await press(item('Опубликовать всё'));
        await page.waitForTimeout(200);
        const raised = await page.evaluate(() => window.raised);
        want(JSON.stringify(raised) === JSON.stringify([{action: 'publish-all', href: null, from: 'v'}]), 'the choice did not raise its one event', raised);

        // The values.
        const rows = await values(page);
        want(rows.length >= 6, 'the values are not drawn', rows.length);
        for (const one of rows) {
          const at = {id: one.id, key: one.key};
          want(one.inList === phone, 'the values stand elsewhere', at);
          if (!phone) {
            want(one.items.every((value) => near(value.box.top + value.box.height / 2, one.items[0].box.top + one.items[0].box.height / 2)), 'a table cell\'s values left their line', at);
            continue;
          }
          want(!one.more, 'the list draws «+N»', at);
          want(one.items.length === {one: 1, three: one.key === 'state' ? 3 : 4, long: 1}[one.id], 'values are missing', {...at, count: one.items.length});
          want(one.items.every((value) => value.contents === (one.key === 'topics')), 'the values are not drawn the way the probe means', at);
          for (const [index, value] of one.items.entries()) {
            want(value.box.left >= one.row.left - 0.6 && value.box.right <= one.row.right + 0.6 && value.box.right <= one.item.right + 0.6 && value.box.left >= one.item.left - 0.6, 'a value leaves its row', {...at, index, value, row: one.row});
            want(value.text && value.text.left >= value.box.left - 0.6 && value.text.right <= value.box.right + 0.6, 'a text leaves its value', {...at, index, value});
            for (const other of one.items.slice(index + 1)) {
              const apart = value.box.right <= other.box.left + 0.6 || other.box.right <= value.box.left + 0.6 || value.box.bottom <= other.box.top + 0.6 || other.box.bottom <= value.box.top + 0.6;
              want(apart, 'two values meet', {...at, index, value: value.box, other: other.box});
            }
            const next = one.items[index + 1]?.box;
            if (!next) continue;
            if (near(next.top, value.box.top)) want(near(one.rtl ? value.box.left - next.right : next.left - value.box.right, one.columnGap), 'the gap between values is another', {...at, index, wanted: one.columnGap});
            else want(near(next.top - value.box.bottom, one.rowGap), 'the gap between lines is another', {...at, index, wanted: one.rowGap});
          }
          if (one.id === 'three') want(one.items.at(-1).box.top > one.items[0].box.top + 1, 'nothing wrapped', at);
          if (one.id === 'long') want(one.items[0].cut === true, 'the long value does not end in an ellipsis', {...at, value: one.items[0]});
          if (one.id === 'one') want(one.items[0].cut === false, 'a short value is cut', at);
          if (one.oneLine) want(near(one.oneLine[0], one.oneLine[1]) && near(one.oneLine[2], one.oneLine[3]), 'a row of one value changed its height', {...at, heights: one.oneLine});
        }
        want(errors.length === 0, 'the console is not clean', errors);
      } catch (error) {
        want(false, `probe error: ${error.message.split('\n')[0]}`, errors);
      }
      results.push(label);
      await context.close();
    }
  }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('VIEW_LIST_PHONE_OK');
