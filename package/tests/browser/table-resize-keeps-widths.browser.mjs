#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A column widened by 60 px with the mouse: every column nobody touched but
// the last, which holds the spare room, is as wide as before (never narrower,
// at most a pixel wider), the names stay on one line and the rows keep their
// height, during the drag, after it and after a reload; then a double click on
// the edge of the name («по содержимому») keeps it on one line too.
import {probe, SCENES} from '../fixtures/probe-stand.mjs';

const BODY = `<main>
<sf-view id="v" aria-label="Сайты" preferences-key="resize-keeps">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'owner',label:'Владелец'},{key:'state',label:'Состояние'},{key:'plan',label:'Тариф'}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,owner:'Имя '+i,state:'ок',plan:'План '+i}});
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:COLS}},
    raise:function(intent,p){return Promise.resolve(intent==='query.change'?{answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:3,echo:{sort:[],per_page:20}}}:{answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'TABLE_RESIZE_KEEPS_WIDTHS_OK', body: BODY, scenes: SCENES.filter(({width}) => width === 1440), steps: async ({page, want}) => {
  const ready = async () => { await page.locator('#t').getByText('Сайт 3').first().waitFor({state: 'visible', timeout: 20000}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800); };
  const look = () => page.evaluate(() => ({
    widths: Object.fromEntries([...document.querySelectorAll('#t thead th[data-key]')].map((cell) => [cell.dataset.key, cell.getBoundingClientRect().width])),
    rows: [...document.querySelectorAll('#t tbody tr')].map((row) => Math.round(row.getBoundingClientRect().height)),
  }));
  const edge = (key) => page.locator(`#t thead th[data-key="${key}"] .sf-table-column-resizer`);
  await ready();
  const before = await look();
  const same = (now, what, keys = ['title', 'owner']) => {
    for (const key of keys) want(now.widths[key] >= before.widths[key] - 0.02 && now.widths[key] <= before.widths[key] + 1, `${what}: ${key} has another width`, {before: before.widths[key], now: now.widths[key]});
    want(JSON.stringify(now.rows) === JSON.stringify(before.rows), `${what}: the rows have another height`, {before: before.rows, now: now.rows});
  };
  const box = await edge('state').boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, {steps: 6});
  await page.waitForTimeout(100);
  same(await look(), 'during the drag');
  await page.mouse.up();
  await page.waitForTimeout(600);
  const after = await look();
  same(after, 'after the drag');
  want(Math.abs(after.widths.state - before.widths.state - 60) <= 1.5, 'the column is not 60 px wider', {before: before.widths.state, after: after.widths.state});
  await page.reload();
  await ready();
  same(await look(), 'after a reload');
  await edge('title').dblclick();
  await page.waitForTimeout(600);
  same(await look(), 'the name fitted to its content');
}});
