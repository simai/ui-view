#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The table's menus at the edge of the page, the list standing at it with no margin, from left
// to right and from right to left: the menu of a row, at the top and in the last row; the
// menu of the first and of the last column's head; the page sizes. Each opens at its button and
// inside the screen; Escape shuts it. (The table no longer says a menu's position, 407d3a20.)
// Chromium, Firefox and WebKit, 1440 and 390; ENGINE=<name> runs one.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({dir}) => `<style>body{padding:0}</style><script>document.documentElement.dir='${dir}'</script><main>
<sf-view id="v" aria-label="Заказы" preferences-key="menus-edge" size="1/2">
  <sf-view-table id="t" slot="content" layout="table" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20" page-sizes="20,50,100"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Заказ',role:'title',sortable:true},{key:'sum',label:'Сумма',sortable:true},{key:'city',label:'Город',sortable:true}];
  var ROWS=[];for(var i=1;i<=20;i+=1)ROWS.push({id:'o'+i,revision:'1',actions:['view'],title:'Заказ '+i,sum:String(10+i),city:'Казань'});
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:COLS}},
    raise:function(intent,p){if(intent!=='query.change')return Promise.resolve({answer:'applied'});var q=p.query;
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:120,echo:{sort:q.sort||[],page:q.page||1,per_page:q.per_page||20}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

const scenes = [];
for (const width of [1440, 390]) for (const dir of ['ltr', 'rtl']) scenes.push({width, theme: 'light', loads: 1, dir, name: dir});
const BUTTONS = {
  'the menu of the first row': '#t tbody tr[data-row-id="o1"] button[data-sf-row-menu]',
  'the menu of the last row': '#t tbody tr[data-row-id="o20"] button[data-sf-row-menu]',
  'the head of the first column': '#t thead th[data-key="title"] .sf-table-sort-button',
  'the head of the last column': '#t thead th[data-key="city"] .sf-table-sort-button',
  'the page sizes': '#v .sf-view-footer-size button',
};

await probe({ok: 'VIEW_TABLE_MENUS_EDGE_OK', body, scenes, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, want, press}) => {
  await page.locator('#t').getByText('Заказ 20', {exact: true}).first().waitFor({state: 'visible', timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const look = (css) => page.evaluate((one) => {
    const surface = [...document.querySelectorAll('.sf-context-menu--open')].find((node) => node.getClientRects().length);
    if (!surface) return null;
    const round = (box) => ({left: Math.round(box.left), top: Math.round(box.top), right: Math.round(box.right), bottom: Math.round(box.bottom)});
    return {menu: round(surface.getBoundingClientRect()), button: round(document.querySelector(one).getBoundingClientRect()),
      sheet: surface.hasAttribute('data-sf-sheet'), rows: surface.querySelectorAll('.sf-context-menu-item').length, screen: [innerWidth, innerHeight]};
  }, css);
  // Enter opens the menu of a head with an edge to drag; the last column has none and is
  // sorted by it: its menu is the right button's, at the pointer.
  for (const [name, css] of Object.entries(BUTTONS)) {
    const button = page.locator(css).filter({visible: true}).first();
    await button.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const pointed = name.includes('last column');
    if (pointed) await button.click({button: 'right'});
    else if (name.startsWith('the head')) { await button.focus(); await page.keyboard.press('Enter'); } else await press(button);
    await page.waitForTimeout(600);
    const now = await look(css);
    want(now && now.rows > 0, `${name}: the menu did not open`, now);
    if (!now) continue;
    const {menu, button: at, screen} = now;
    want(menu.left >= 0 && menu.top >= 0 && menu.right <= screen[0] && menu.bottom <= screen[1], `${name}: the menu leaves the screen`, now);
    const gap = Math.min(Math.abs(menu.top - at.bottom), Math.abs(at.top - menu.bottom));
    want(now.sheet || (pointed ? menu.top >= at.top - 8 && menu.top <= at.bottom + 8 && menu.left <= at.right + 8 && menu.right >= at.left - 8 : gap <= 8 && menu.left < at.right && menu.right > at.left), `${name}: the menu is not at its button`, now);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    want(await look(css) === null, `${name}: Escape does not shut it`);
  }
}});
