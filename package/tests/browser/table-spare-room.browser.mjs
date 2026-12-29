#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Every shown column has a width the person kept and together they are narrower
// than the list: the last data column takes the room left and the others stand
// exactly on their widths -- when the page opens, while an edge is dragged and
// after it is let go; no kept width but the dragged one is written over. Left to
// right and right to left, with a pinned column, the last one hidden or with a
// most width, in a narrower and a wider window, with the arrow keys, and where
// the widths are wider than the list, which then scrolls. Before a host's own
// column of actions the last column has an edge: dragged, it gives the room to
// the one before it and stays as it was let go.
import {probe} from '../fixtures/probe-stand.mjs';

const KEPT = {title: 217, owner: 128, state: 130, plan: 150};
const body = ({rtl, name, wide}) => `<main>${rtl ? '<script>document.documentElement.dir="rtl"</script>' : ''}
<sf-view id="v" aria-label="Сайты" preferences-key="spare-room">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'owner',label:'Владелец'},{key:'state',label:'Состояние'},{key:'plan',label:'Тариф'${name === 'most' ? ',maxWidth:260' : ''}}${name === 'actions' ? ",{key:'actions',label:'Действия'}" : ''}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,owner:'Имя '+i,state:'ок',plan:'План '+i}});
  var LAYER=${JSON.stringify(Object.fromEntries(Object.entries(KEPT).map(([key, width]) => [key, {width: `${width * (wide ? 3 : 1)}px`, ...(name === 'pinned' && key === 'title' ? {pinned: true} : {}), ...(name === 'hidden' && key === 'plan' ? {visible: false} : {})}])))};
  // The host keeps the person's columns, as Larena does.
  var REVISION=1,settings=function(){return JSON.parse(JSON.stringify({layers:{personal:{revision:REVISION,columns:LAYER}},target:{kind:'personal',key:null,revision:REVISION}}))};
  var port={version:'1.18.0',capabilities:['row-actions','personal-column-settings'],describe:function(){return {fields:COLS}},
    raise:function(intent,p){
      if(intent==='settings.save_personal'){LAYER=JSON.parse(JSON.stringify(p.columnSettings));REVISION+=1;return Promise.resolve({answer:'applied',data:{column_settings:settings()}})}
      return Promise.resolve(intent==='query.change'?{answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:3,column_settings:settings(),echo:{sort:[],per_page:20}}}:{answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;
const scene = (name, more = {}) => ({width: 1440, theme: 'light', loads: 1, name, ...more});

await probe({ok: 'TABLE_SPARE_ROOM_OK', body, scenes: [scene('plain', {loads: 3}), scene('plain', {theme: 'dark'}), scene('rtl', {rtl: true, loads: 3}), scene('pinned'), scene('hidden'), scene('most'), scene('wide', {wide: true}), scene('actions', {loads: 3})], steps: async ({page, scene: {name, rtl, wide}, want}) => {
  await page.locator('#t').getByText('Сайт 3').first().waitFor({state: 'visible', timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const look = () => page.evaluate(() => {
    const table = document.getElementById('t');
    const keys = [...document.querySelectorAll('#t thead th[data-key]')];
    return {
      widths: Object.fromEntries(keys.map((cell) => [cell.dataset.key, Math.round(cell.getBoundingClientRect().width * 10) / 10])),
      kept: Object.fromEntries(['title', 'owner', 'state', 'plan'].map((key) => [key, Number.parseFloat(table.getColumnSetting(key).width)])),
      over: (({scrollWidth, clientWidth}) => scrollWidth - clientWidth)(document.querySelector('#t thead').closest('table').parentElement),
    };
  });
  // The column that holds the room, by the rule; the others stand on their own.
  const right = (now, holds, kept, what) => {
    for (const key of Object.keys(kept)) {
      if (!(key in now.widths)) continue;
      if (key === holds) want(now.widths[key] > kept[key] + 1, `${what}: ${key} does not take the room`, now);
      else want(Math.abs(now.widths[key] - kept[key]) <= 1, `${what}: ${key} is off its width`, {kept: kept[key], now});
    }
    want(now.over <= 1, `${what}: the table scrolls sideways with room to spare`, now);
  };
  const edge = (key) => page.locator(`#t thead th[data-key="${key}"] .sf-table-column-resizer`);
  const drag = async (key, ...steps) => {
    const box = await edge(key).boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const seen = [];
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const by of steps) { await page.mouse.move(x + by * (rtl ? -1 : 1), y, {steps: 6}); await page.waitForTimeout(100); seen.push(await look()); }
    await page.mouse.up();
    await page.waitForTimeout(600);
    return seen;
  };
  const still = (now, was, what) => { for (const key of Object.keys(was.widths)) want(Math.abs(now.widths[key] - was.widths[key]) <= 1, `${what}: ${key} moved when the edge was let go`, {was: was.widths, now: now.widths}); };
  const holds = {hidden: 'state', most: 'state'}[name] ?? 'plan';
  const kept = Object.fromEntries(Object.entries(KEPT).map(([key, width]) => [key, width * (wide ? 3 : 1)]));
  const opened = await look();
  if (wide) {
    // 1875 px of columns in 1408: each on its own, the table scrolls.
    for (const key of Object.keys(kept)) want(Math.abs(opened.widths[key] - kept[key]) <= 1, `wider than the list: ${key} is off its width`, opened);
    want(opened.over > 100, 'wider than the list: the table does not scroll', opened);
    const [seen] = await drag('title', -60);
    for (const key of ['owner', 'state', 'plan']) want(Math.abs(seen.widths[key] - kept[key]) <= 1, `wider than the list, dragged: ${key} moved`, seen);
    want(Math.abs(seen.widths.title - kept.title + 60) <= 1.5, 'wider than the list, dragged: the column does not follow the edge', seen);
    still(await look(), seen, 'wider than the list');
    return;
  }
  right(opened, holds, kept, 'opened');
  want(JSON.stringify(opened.kept) === JSON.stringify(kept), 'opened: a kept width is written over', opened.kept);
  const seen = await drag('owner', -40, 60);
  right(seen[0], holds, {...kept, owner: kept.owner - 40}, 'narrowed, the edge held');
  right(seen[1], holds, {...kept, owner: kept.owner + 60}, 'widened, the edge held');
  const after = await look();
  still(after, seen[1], 'widened');
  want(Math.abs(after.kept.owner - kept.owner - 60) <= 1.5 && ['title', 'state', 'plan'].every((key) => after.kept[key] === kept[key]), 'widened: a width nobody dragged is written over', after.kept);
  const now = {...kept, owner: after.kept.owner};
  // The arrows on the edge: the head's stop opens the way there in life; here the edge takes the focus itself.
  await edge('title').focus();
  await page.keyboard.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  await page.waitForTimeout(600);
  const pressed = await look();
  want(pressed.kept.title > kept.title, 'an arrow does not widen the column', pressed);
  now.title = pressed.kept.title;
  right(pressed, holds, now, 'by an arrow');
  for (const width of [1100, 1600, 1440]) {
    await page.setViewportSize({width, height: 900});
    await page.waitForTimeout(600);
    right(await look(), holds, now, `a window of ${width}`);
  }
  if (name === 'actions') {
    const [held] = await drag('plan', -200);
    right(held, 'state', {title: now.title, owner: now.owner, state: now.state}, 'the last column dragged, the edge held');
    const left = await look();
    still(left, held, 'the last column dragged');
    want(left.kept.state === kept.state && Math.abs(left.widths.plan - left.kept.plan) <= 1, 'the last column dragged: not as it was let go, or the one before is written over', left);
    const [next] = await drag('title', 30);
    want(Math.abs(next.widths.plan - left.widths.plan) <= 1 && next.widths.state < left.widths.state - 20, 'another column dragged after it: the room is not with the one before the last', {left, next});
    still(await look(), next, 'another column dragged after it');
  } else want(await edge(name === 'hidden' ? 'state' : 'plan').count() === 0, 'the last column has an edge');
}});
