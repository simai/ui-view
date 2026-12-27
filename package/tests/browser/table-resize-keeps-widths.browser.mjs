#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A column widened by 60 px with the mouse: every column nobody touched but
// the last, which holds the spare room, is as wide as before (never narrower,
// at most a pixel wider), the names stay on one line and the rows keep their
// height, during the drag, after it and after a reload; then a double click on
// the edge of the name keeps it on one line too.
// The last column gives the room: nothing scrolls sideways while it has more
// than its content, left to right and right to left, with a pinned column and
// with the last one moved or hidden; then it stays at its content and the table
// scrolls. Widths kept before, the last one's too, are drawn as they were; and
// where a host's own column of actions stands after it, a drag of its own edge is kept.
import {probe, SCENES} from '../fixtures/probe-stand.mjs';

const body = ({rtl, right}) => `<main>${rtl ? '<script>document.documentElement.dir="rtl"</script>' : ''}
<sf-view id="v" aria-label="Сайты" preferences-key="resize-keeps">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'owner',label:'Владелец'},{key:'state',label:'Состояние'},{key:'plan',label:'Тариф'}${right ? ",{key:'actions',label:'Действия'}" : ''}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,owner:'Имя '+i,state:'ок',plan:'План '+i}});
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:COLS}},
    raise:function(intent,p){return Promise.resolve(intent==='query.change'?{answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:3,echo:{sort:[],per_page:20}}}:{answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'TABLE_RESIZE_KEEPS_WIDTHS_OK', body, scenes: [...SCENES.filter(({width}) => width === 1440), {width: 1440, theme: 'light', loads: 3, name: 'rtl', rtl: true}, {width: 1440, theme: 'light', loads: 1, name: 'actions', right: true}], steps: async ({page, scene, want}) => {
  const ready = async () => { await page.locator('#t').getByText('Сайт 3').first().waitFor({state: 'visible', timeout: 20000}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800); };
  const look = () => page.evaluate(() => ({
    widths: Object.fromEntries([...document.querySelectorAll('#t thead th[data-key]')].map((cell) => [cell.dataset.key, cell.getBoundingClientRect().width])),
    rows: [...document.querySelectorAll('#t tbody tr')].map((row) => Math.round(row.getBoundingClientRect().height)),
    over: (({scrollWidth, clientWidth}) => scrollWidth - clientWidth)(document.querySelector('#t thead').closest('table').parentElement),
  }));
  const edge = (key) => page.locator(`#t thead th[data-key="${key}"] .sf-table-column-resizer`);
  await ready();
  const before = await look();
  const same = (now, what, keys = ['title', 'owner']) => {
    for (const key of keys) want(now.widths[key] >= before.widths[key] - 0.02 && now.widths[key] <= before.widths[key] + 1, `${what}: ${key} has another width`, {before: before.widths[key], now: now.widths[key]});
    want(JSON.stringify(now.rows) === JSON.stringify(before.rows), `${what}: the rows have another height`, {before: before.rows, now: now.rows});
  };
  const way = scene.rtl ? -1 : 1;
  const drag = async (key, by, held = async () => {}) => {
    const box = await edge(key).boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + by * way, y, {steps: 6});
    await page.waitForTimeout(100);
    await held();
    await page.mouse.up();
    await page.waitForTimeout(600);
  };
  const fits = (now, what) => want(now.over <= 1, `${what}: the table scrolls sideways with room to spare`, now);
  const set = async (patch) => { await page.evaluate((one) => document.getElementById('t').patchColumnSettingsBatch(one), patch); await page.waitForTimeout(600); };
  if (scene.right) {
    want(await edge('plan').count() === 1, 'the last data column has no edge before the actions');
    await drag('plan', -200);
    const kept = await page.evaluate(() => document.getElementById('t').getColumnSetting('plan').width ?? null);
    want(kept !== null, 'the width the person gave the last column is not kept');
    await drag('state', 40);
    want(await page.evaluate(() => document.getElementById('t').getColumnSetting('plan').width ?? null) === kept, 'another column widened changed the width of the last one', kept);
    return;
  }
  await drag('state', 60, async () => { const now = await look(); same(now, 'during the drag'); fits(now, 'during the drag'); });
  const after = await look();
  same(after, 'after the drag');
  fits(after, 'after the drag');
  want(Math.abs(before.widths.plan - after.widths.plan - 60) <= 4, 'the last column did not give the room', {before: before.widths.plan, after: after.widths.plan});
  want(await page.evaluate(() => document.getElementById('t').getColumnSetting('plan').width ?? null) === null, 'a width is kept for the last column');
  want(Math.abs(after.widths.state - before.widths.state - 60) <= 1.5, 'the column is not 60 px wider', {before: before.widths.state, after: after.widths.state});
  await page.reload();
  await ready();
  const again = await look();
  same(again, 'after a reload');
  fits(again, 'after a reload');
  await edge('title').dblclick();
  await page.waitForTimeout(600);
  same(await look(), 'the name at its own width');
  // The room used up: the last column stays at its content, the table scrolls;
  // both while the edge is held and after it is let go.
  const room = async (key) => (await look()).widths[key];
  const most = await room('plan');
  await drag('state', Math.min(most, 1000));
  await drag('owner', 300, async () => { const now = await look(); want(now.over > 100, 'the room used up, the table does not scroll during the drag', now); want(now.widths.plan > 40 && now.widths.plan < 200, 'the last column is not at its content during the drag', now); });
  const full = await look();
  want(full.over > 100, 'the room used up, the table does not scroll', full);
  want(full.widths.plan > 40 && full.widths.plan < 200, 'the last column is not at its content', full);
  // A pinned column, the last one moved before the others, and one hidden.
  await set({title: {width: '90px', pinned: true}, owner: {width: '120px'}, state: {width: '140px'}});
  const pinned = await look();
  fits(pinned, 'narrowed again, with a pinned column');
  await set({plan: {order: -1}});
  await drag('owner', 60);
  const moved = await look();
  fits(moved, 'the last column moved to the front');
  want(Math.abs(moved.widths.owner - 180) <= 1 && Math.abs(moved.widths.state - 140) <= 1 && Math.abs(moved.widths.title - 90) <= 1, 'the columns beside changed their widths', moved);
  await set({owner: {visible: false}});
  fits(await look(), 'a column hidden');
  // Widths kept before the last column gave its room.
  await set({title: {pinned: false}, owner: {visible: true}, plan: {order: 9}});
  // Written the way a drag writes them: the browser remembers no others.
  await page.evaluate(() => { document.getElementById('t').applyColumnResizeWidths('plan', 1200, {title: '68px', owner: '93px', state: '162px'}); });
  await page.waitForTimeout(600);
  const old = await look();
  await page.reload();
  await ready();
  const drawn = await look();
  want(JSON.stringify(drawn.widths) === JSON.stringify(old.widths) && Math.abs(drawn.widths.plan - 1200) <= 1, 'widths kept before are not drawn as they were', {old, drawn});
}});
