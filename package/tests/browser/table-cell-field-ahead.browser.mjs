#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The field a cell is edited with is on the page before the press (sf-view-table 1.46.30),
// on an empty cache, its files held back by 700 ms each:
// - date, stepper: the element is defined with nothing pressed; the window opened by a double
//   press has its input in the first frame it is drawn in, and does not move or change its
//   size after that;
// - read only: a table without inline-edit, and one whose rows let nothing be written, ask
//   the network for neither field, in 5 s.
// Every frame is read by the page itself. Chromium, Firefox and WebKit; ENGINE=<name> runs one.
// NOT RUN YET (2026-12-30).
import {probe} from '../fixtures/probe-stand.mjs';

const TAGS = {date: 'sf-input-date', stepper: 'sf-input-quantity'};
const SCENES = [...Object.keys(TAGS).map((kind) => ({name: kind, kind, edit: true, rows: true})), {name: 'read only, no inline-edit', kind: null, edit: false, rows: true}, {name: 'read only, no row to write', kind: null, edit: true, rows: false}]
  .map((one) => ({...one, width: 1440, theme: 'light', loads: 1}));
const body = ({edit, rows}) => `<main><sf-view id="v" aria-label="Заказы" collection="orders"></sf-view></main>
<script>
(function(){
  window.sent=[];
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort({version:'1.17.0',capabilities:${edit ? "['inline-edit']" : '[]'},raise:function(intent,p){
    if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:{
      records:[1,2,3].map(function(n){var one={id:'r'+n,_revision:'1',title:'Заказ '+n,date:'2026-10-1'+n,stepper:n};${rows ? "one.editable=['date','stepper'];" : ''}return one}),total:3,
      columns:[{key:'title',label:'Название',role:'title'},{key:'date',label:'Срок',property_type:'date'},{key:'stepper',label:'Количество',property_type:'number',template:'stepper',step:1,max:100}],
      echo:{search:'',filters:{},sort:[],page:1,per_page:25}}});
    if(intent==='record.set')window.sent.push(p.value);
    return Promise.resolve({answer:'applied'})}})});
})();
</script>`;
const HELD = /\/(?:input-date|input-quantity|datepicker)\//u;

await probe({ok: 'TABLE_CELL_FIELD_AHEAD_OK', body, scenes: SCENES, delay: (path) => (HELD.test(path) ? 700 : 0), engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want}) => {
  const asked = () => page.evaluate(() => performance.getEntriesByType('resource').map((one) => new URL(one.name).pathname).filter((path) => /\/(?:input-date|input-quantity)\//u.test(path)));
  await page.locator('#v tbody td[data-key="title"]').filter({visible: true}).first().waitFor({timeout: 20000});
  if (!scene.kind) {
    await page.waitForTimeout(5000);
    want((await asked()).length === 0, 'a table that is only read asks for the field of a cell', await asked());
    return;
  }
  const tag = TAGS[scene.kind];
  const there = await page.waitForFunction((name) => Boolean(customElements.get(name)), tag, {timeout: 12000}).then(() => true, () => false);
  want(there, `${tag} is not on the page before the press`, await asked());
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    window.frames_ = [];
    const read = () => {
      const box = document.querySelector('.sf-table-cell-editor');
      if (box) {
        const rect = box.getBoundingClientRect(); const input = box.querySelector('input');
        window.frames_.push({x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height), input: Boolean(input?.getClientRects().length), seen: getComputedStyle(box).visibility !== 'hidden' && rect.width > 0});
      }
      if (window.frames_.length < 120) requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  });
  await page.locator(`#v tbody td[data-key="${scene.kind}"]`).filter({visible: true}).first().dblclick();
  await page.waitForFunction(() => window.frames_.length >= 60, null, {timeout: 8000}).catch(() => null);
  const drawn = (await page.evaluate(() => window.frames_)).filter((one) => one.seen);
  const places = [...new Set(drawn.map(({x, y, w, h}) => [x, y, w, h].join()))];
  want(drawn.length > 30, 'the window is not there, or not long enough', drawn.length);
  want(drawn[0]?.input === true, 'the window is drawn without its field', drawn.slice(0, 4));
  want(places.length === 1, 'the window moves or changes its size after it is drawn', places.slice(0, 6));
}});
