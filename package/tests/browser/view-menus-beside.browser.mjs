#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The page sizes of a list and the menu of a column's head, by real presses at
// 1440 and 390, light and dark. Each opens beside its button, never as the
// bottom sheet a button's menu is on a phone from SIMAI Framework GB42 on:
// - opened by a press, Enter and Space (the head: Enter), walked by the arrows;
// - aria-haspopup, aria-expanded and the menu's name while it is open and after;
// - a second press on the button closes it; Escape and a choice give the focus back;
// - a head drawn anew while its menu is open: a choice acts on its column and
//   Escape gives the focus to the head that stands now;
// - a right click on a head opens at the point, on a phone too.
// PROBE_JSON gets where each menu stood, its size and rows, for a comparison
// with another build over the same pair.
import {writeFileSync} from 'node:fs';
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main>
<sf-view id="v" aria-label="Заказы" preferences-key="menus-beside" size="1/2">
  <sf-view-table id="t" slot="content" layout="table" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20" page-sizes="20,50,100"></sf-pagination>
</sf-view></main>
<script>
(function(){
  window.COLS=[{key:'title',label:'Заказ',role:'title',sortable:true},{key:'sum',label:'Сумма',sortable:true},{key:'city',label:'Город',sortable:true},{key:'note',label:'Заметка'}];
  var ROWS=[1,2,3,4,5,6,7,8].map(function(i){return {id:'o'+i,revision:'1',actions:['view'],title:'Заказ '+i,sum:String(10-i),city:'Казань',note:'ок'}});
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:window.COLS}},
    raise:function(intent,p){if(intent!=='query.change')return Promise.resolve({answer:'applied'});var q=p.query;
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:window.COLS,records:ROWS,total:120,echo:{sort:q.sort||[],page:q.page||1,per_page:q.per_page||20}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;
const measured = {};
process.on('exit', () => { if (process.env.PROBE_JSON) writeFileSync(process.env.PROBE_JSON, `${JSON.stringify({measured}, null, 1)}\n`); });

await probe({ok: 'VIEW_MENUS_BESIDE_OK', body: BODY, scenes: [1440, 390].flatMap((width) => ['light', 'dark'].map((theme) => ({width, theme, loads: 2}))), steps: async ({page, scene, phone, want, press}) => {
  const rows = measured[`${scene.width} ${scene.theme}`] = {};
  await page.locator('#t').getByText('Заказ 8').first().waitFor({state: 'visible', timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const SIZE = '#v .sf-view-footer-size button';
  const HEAD = '#t thead th[data-key="sum"] .sf-table-sort-button';
  // Where the open menu stands against the box it belongs to; null when none is open.
  const look = (selector) => page.evaluate((one) => {
    const surface = [...document.querySelectorAll('.sf-context-menu--open')].find((node) => node.getClientRects().length);
    const anchor = document.querySelector(one);
    const from = anchor?.getBoundingClientRect();
    const near = {expanded: anchor?.getAttribute('aria-expanded'), popup: anchor?.getAttribute('aria-haspopup'), focused: Boolean(anchor) && anchor === document.activeElement};
    if (!surface) return {open: false, ...near};
    const box = surface.getBoundingClientRect();
    const round = (value) => Math.round(value * 10) / 10;
    const menu = surface.closest('sf-menu-context');
    return {open: true, ...near, sheet: surface.hasAttribute('data-sf-sheet'), name: surface.querySelector('[role="menu"]')?.getAttribute('aria-label') ?? surface.getAttribute('aria-label') ?? menu.getAttribute('aria-label'),
      left: round(box.left), top: round(box.top), width: round(box.width), height: round(box.height), right: round(box.right), bottom: round(box.bottom),
      anchor: from && {left: round(from.left), top: round(from.top), right: round(from.right), bottom: round(from.bottom)},
      rows: [...surface.querySelectorAll('.sf-context-menu-item')].map((row) => [row.querySelector('.sf-context-menu-item-label')?.textContent.trim() ?? row.textContent.trim(), row.getAttribute('role'), row.getAttribute('aria-checked'), round(row.getBoundingClientRect().height)]),
      at: [...surface.querySelectorAll('.sf-context-menu-item')].findIndex((row) => row.contains(document.activeElement)), screen: [innerWidth, innerHeight]};
  }, selector);
  const until = async (selector, open) => {
    let now = null;
    for (let turn = 0; turn < 40; turn += 1) { now = await look(selector); if (now.open === open) break; await page.waitForTimeout(100); }
    await page.waitForTimeout(250);
    return look(selector);
  };
  const beside = (now, what) => {
    want(now.open, `${what}: the menu did not open`, now);
    if (!now.open) return;
    want(!now.sheet, `${what}: the menu is a sheet`, now);
    const gap = Math.min(Math.abs(now.top - now.anchor.bottom), Math.abs(now.anchor.top - now.bottom));
    want(gap <= 8 && now.left < now.anchor.right && now.right > now.anchor.left, `${what}: the menu is not at its button`, now);
    want(now.left >= 0 && now.right <= now.screen[0] && now.top >= 0 && now.bottom <= now.screen[1], `${what}: the menu leaves the screen`, now);
    want(now.expanded === 'true' && now.popup === 'menu', `${what}: the button does not say it is open`, now);
    want(now.at === 0, `${what}: the focus is not on the first row`, now);
  };
  const shut = (now, what, focused = true) => {
    want(!now.open, `${what}: the menu is open`, now);
    want(now.expanded !== 'true', `${what}: the button still says it is open`, now);
    if (focused) want(now.focused, `${what}: the focus is not on the button`, now);
  };
  const row = (text) => page.locator('.sf-context-menu--open .sf-context-menu-item').filter({hasText: text}).first();
  const query = () => page.evaluate(() => { const {sort, per_page: size} = document.getElementById('v').query; return {sort: sort?.[0] ?? null, size}; });

  // The page sizes.
  const size = page.locator(SIZE).first();
  await size.scrollIntoViewIfNeeded();
  await press(size);
  let now = await until(SIZE, true);
  beside(now, 'page sizes, a press');
  want(now.open && now.rows.length === 3 && now.rows.every(([, role]) => role === 'menuitemradio') && now.rows[0][2] === 'true' && Boolean(now.name), 'page sizes: other rows or no name', now);
  rows.size = now;
  await press(size);
  shut(await until(SIZE, false), 'page sizes, a second press', false);
  for (const key of ['Enter', 'Space']) {
    await size.focus();
    await page.keyboard.press(key);
    beside(await until(SIZE, true), `page sizes, ${key}`);
    await page.keyboard.press('ArrowDown');
    want((await look(SIZE)).at === 1, `page sizes, ${key}: the arrow does not walk the rows`, await look(SIZE));
    await page.keyboard.press('Escape');
    shut(await until(SIZE, false), `page sizes, Escape after ${key}`);
  }
  await press(size);
  await until(SIZE, true);
  await press(row('50'));
  shut(await until(SIZE, false), 'page sizes, a choice');
  want((await query()).size === 50, 'page sizes: 50 was not set', await query());

  // The head of a column.
  const head = page.locator(HEAD).first();
  const byKey = async (what) => { await head.focus(); await page.keyboard.press('Enter'); const one = await until(HEAD, true); beside(one, what); return one; };
  await head.scrollIntoViewIfNeeded();
  now = await byKey('a head, Enter');
  want(now.open && now.rows.length >= 6 && /Сумма/u.test(now.name ?? ''), 'a head: other rows or no name', now);
  rows.head = now;
  await page.keyboard.press('ArrowDown');
  want((await look(HEAD)).at === 1, 'a head: the arrow does not walk the rows', await look(HEAD));
  await page.keyboard.press('Escape');
  shut(await until(HEAD, false), 'a head, Escape');
  await byKey('a head, for a choice');
  await page.keyboard.press('Enter');
  shut(await until(HEAD, false), 'a head, a choice by Enter');
  want((await query()).sort?.key === 'sum' && (await query()).sort?.direction === 'asc', 'a head: the choice did not sort', await query());

  // Drawn anew while its menu is open: the columns stand in another order.
  const redraw = async (order) => {
    const other = await page.evaluate(async (keys) => {
      const was = document.querySelector('#t thead th[data-key="sum"]');
      window.COLS = keys.map((key) => window.COLS.find((one) => one.key === key));
      document.getElementById('t').setColumns(window.COLS);
      await new Promise((done) => setTimeout(done, 400));
      return was !== document.querySelector('#t thead th[data-key="sum"]');
    }, order);
    want(other, 'the scene did not draw the head anew');
  };
  await byKey('a head, to be drawn anew');
  await redraw(['title', 'city', 'sum', 'note']);
  await page.keyboard.press('Escape');
  shut(await until(HEAD, false), 'a head drawn anew, Escape');
  await byKey('a head, to be drawn anew again');
  await redraw(['title', 'sum', 'city', 'note']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  shut(await until(HEAD, false), 'a head drawn anew, a choice');
  want((await query()).sort?.key === 'sum' && (await query()).sort?.direction === 'desc', 'a head drawn anew: the choice went elsewhere', await query());

  // The right button: at the point, the sheet never.
  await head.scrollIntoViewIfNeeded();
  const box = await head.boundingBox();
  const point = {x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2)};
  await page.mouse.click(point.x, point.y, {button: 'right'});
  now = await until(HEAD, true);
  want(now.open && !now.sheet, 'a right click: no menu, or a sheet', now);
  if (now.open) {
    const corner = Math.min(Math.abs(now.left - point.x), Math.abs(now.right - point.x), now.left <= point.x && now.right >= point.x && phone ? 0 : Infinity);
    want(corner <= 1.5 && Math.min(Math.abs(now.top - point.y), Math.abs(now.bottom - point.y)) <= 1.5, 'a right click: the menu is not at the point', {point, now});
  }
  rows.point = now;
  await page.keyboard.press('Escape');
  now = await until(HEAD, false);
  want(!now.open, 'a right click, Escape: the menu is open', now);
  want(await page.evaluate(() => Boolean(document.activeElement?.closest?.('#t thead th[data-key="sum"]'))), 'a right click, Escape: the focus is lost');

  // Where the menu comes from: the page's one menu of actions stays beside its button on a phone (C495).
  await head.focus();
  await page.keyboard.press('Enter');
  await until(HEAD, true);
  want(await page.evaluate(() => Boolean(document.querySelector('[data-sf-menu-shared] .sf-context-menu--open'))), 'a head: not the page\'s one menu of actions');
  await page.keyboard.press('Escape');
}});
