#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A day and a date with a time edited in the cell of a list:
// - back: changed and typed back as it was, then «Сохранить»: nothing goes to the host, and the cell
//   reads as before. Up to view 1.30.1 a date with a time went out with no value at all, which a host
//   may take for an empty one: the Framework's editor says «as it was» by `undefined`;
// - other: changed, then «Сохранить»: one request, with the day typed and the record's seconds and zone;
// - cleared: one request with an empty day, '' for a day and null for a date with a time, as the
//   Framework's editors say it. Without these two a list that sends nothing at all would be green.
// Chromium, Firefox and WebKit; ENGINE=<name> runs one.
import {probe} from '../fixtures/probe-stand.mjs';

const HELD = {date: '2026-10-14', minute: '2026-10-14T10:20', second: '2026-10-14T10:20:37+03:00'};
const OTHER = {date: '2026-11-05', minute: '2026-11-05T10:20', second: '2026-11-05T10:20:'};
const SCENES = Object.keys(HELD).map((kind) => ({name: kind, kind, width: 1440, theme: 'light', loads: 1}));
const body = `<main><sf-view id="v" aria-label="Заказы" collection="orders"></sf-view></main>
<script>
(function(){
  window.sent=[];
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort({version:'1.17.0',capabilities:['inline-edit'],raise:function(intent,p){
    if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:{
      records:[1,2,3].map(function(n){return Object.assign({id:'r'+n,_revision:'1',title:'Заказ '+n,editable:['date','minute','second']},${JSON.stringify(HELD)})}),total:3,
      columns:[{key:'title',label:'Название',role:'title'},{key:'date',label:'Срок',property_type:'date'},{key:'minute',label:'Начало',property_type:'datetime'},{key:'second',label:'Конец',property_type:'datetime'}],
      echo:{search:'',filters:{},sort:[],page:1,per_page:25}}});
    if(intent==='record.set')window.sent.push({id:p.record_id,key:p.key,value:p.value===undefined?'NO VALUE':p.value});
    return Promise.resolve({answer:'refused'})}})});
})();
</script>`;

await probe({ok: 'TABLE_CELL_MOMENT_BACK_OK', body, scenes: SCENES, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene: {kind}, want}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const rest = (ms) => page.waitForTimeout(ms);
  const cell = (row) => seen(`#v tbody tr[data-row-id="${row}"] td[data-key="${kind}"]`).first();
  const input = seen('.sf-table-cell-editor sf-input-date input').first();
  const sent = () => page.evaluate(() => window.sent);
  await cell('r1').waitFor({timeout: 20000});
  await rest(700);
  // Typed key by key, and Tab leaves the field: that is when it says it changed.
  const type = async (text) => {
    await input.focus(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Backspace');
    if (text) await page.keyboard.type(text, {delay: 30});
    await page.keyboard.press('Tab'); await rest(300);
    want(await input.inputValue() === text, 'the field does not hold what was typed', {typed: text, got: await input.inputValue()});
  };
  const walk = async (row, texts) => {
    const before = (await cell(row).innerText()).trim(); const from = (await sent()).length;
    await cell(row).dblclick(); await input.waitFor({timeout: 12000}); await rest(500); // before 1.31.0 the field is fetched at the press
    const shown = await input.inputValue();
    want(/^14\.10\.2026/u.test(shown), 'the field does not open with the record\'s day', shown);
    for (const text of texts(shown)) await type(text);
    await seen('.sf-table-cell-editor-actions button').first().click(); await rest(700);
    const open = await seen('.sf-table-cell-editor').count();
    want(open === 0, 'the window did not close on «Сохранить»', await seen('.sf-table-cell-editor').allInnerTexts());
    if (open) { await page.keyboard.press('Escape'); await rest(300); }
    return {before, after: (await cell(row).innerText()).trim(), sent: (await sent()).slice(from)};
  };
  const other = (shown) => shown.replace('14.10.2026', '05.11.2026');

  const back = await walk('r1', (shown) => [other(shown), shown]);
  want(back.sent.length === 0, 'a value typed back as it was is sent', back);
  want(back.before !== '' && back.after === back.before, 'the cell reads otherwise', back);

  const changed = await walk('r2', (shown) => [other(shown)]);
  want(changed.sent.length === 1 && changed.sent[0].key === kind && String(changed.sent[0].value).startsWith(OTHER[kind]), 'another day is not sent as typed', changed);
  if (kind === 'second') want(String(changed.sent[0]?.value).endsWith('+03:00'), 'the zone of the record is lost', changed);

  const cleared = await walk('r3', () => ['']);
  want(cleared.sent.length === 1 && cleared.sent[0].value === (kind === 'date' ? '' : null), 'a cleared one is not sent as empty', cleared);
}});
