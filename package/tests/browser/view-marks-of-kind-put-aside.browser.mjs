#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Owed by the desk on 418a19aa and 491cec27 (2026-12-30), by real presses: a table and
// a board the PAGE wrote into slot "content", each left for another kind with two
// records marked, and come back to. The view only puts such an element aside, its rows
// and its marks in it; every record passes the filter, so the rows are the same.
// - a filter chosen on the other kind, or chosen and taken off there: back on it no
//   box is on, the view has no mark, no bar, and nothing was sent (1.30.1 kept the
//   marks and the action went to them);
// - nothing chosen: the two marks are there; one more marked and one taken off both
//   count, on the boxes, in the bar and in the action, the list read again too (1.29.1
//   to 1.30.1: on the table the bar and the action did not follow the boxes, on the
//   board a list read again brought the marks of before back).
// The table is left for the cards: the board hands its records over lane by lane, the
// table takes that as new rows, and neither fault can show. The board has a bar and
// actions of its own; the view counts nothing of its marks.
// 1440 and 390 in Chromium; ENGINES=chromium,webkit,firefox for more; the console clean.
import {probe} from '../fixtures/probe-stand.mjs';

const KIND = {table: 'Таблица', board: 'Канбан', cards: 'Карточки'};
const body = () => `<main><sf-view id="v" aria-label="Заявки" heading="Заявки" head="list" collection="orders">
<sf-view-table slot="content" data-own aria-label="Заявки"></sf-view-table><sf-view-board slot="content" data-own aria-label="Заявки"></sf-view-board>
<sf-pagination slot="pagination" page-size="20"></sf-pagination></sf-view></main><script>
(function(){
  var K=[{value:'module',label:'Модуль'},{value:'service',label:'Сервис'},{value:'report',label:'Отчёт'}],S=[{value:'open',label:'Открыта'},{value:'closed',label:'Закрыта'}],ALL=[];window.asked=[];window.writes=[];
  for(var i=0;i<12;i++)ALL.push({id:'r'+(i+1),revision:'1',actions:['view'],title:'Заявка '+(1001+i),kind:K[i%3].value,state:'open'});
  var C=[{key:'title',label:'Название',role:'title',list:'title'},{key:'kind',label:'Вид',list:'supporting',property_type:'choice',options:K},{key:'state',label:'Состояние',property_type:'choice',options:S}];
  var F=[{key:'state',label:'Состояние',propertyType:'choice',filter:{enabled:true,control:'multi-select',operators:['in'],defaultOperator:'in',options:S}}];
  var values=function(f){return f?(Array.isArray(f)?f:f.values||[].concat(f.value||[])):[]};
  var port={version:'1.19.0',capabilities:['row-actions','bulk-under-filter'],describe:function(){return {fields:F,layouts:['table','board','cards'],permissions:{}}},raise:function(n,p){
    p=p||{};var q=p.query||{};
    if(n!=='query.change'){if(/^bulk\\./.test(n))window.writes.push({intent:n,ids:(p.record_ids||[]).map(String).sort()});return Promise.resolve({answer:'applied'})}
    var on=values((q.filters||{}).state),rows=ALL.filter(function(r){return !on.length||on.indexOf(r.state)>=0}),type=(q.view&&q.view.type)||'table';
    window.asked.push({type:type,state:on});
    var data={columns:C,records:rows,total:rows.length,total_exact:true,layouts:{board:{lane_field:'kind'}},
      echo:{filters_chosen:q.filters_chosen||['state'],filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:1,per_page:+q.per_page||20}};
    if(type==='board')data.lanes=K.map(function(s){var own=rows.filter(function(x){return x.kind===s.value});return {value:s.value,key:s.value,label:s.label,records:own,total:own.length}});
    return new Promise(function(d){setTimeout(function(){d({answer:'applied',sequence:p.sequence,data:data})},60)})}};
  customElements.whenDefined('sf-view').then(function(){var v=document.getElementById('v');
    v.bulkActions=[{id:'publish',label:'Опубликовать',icon:'publish'}];v.setHostPort(port)});
  customElements.whenDefined('sf-view-board').then(function(){document.querySelector('#v sf-view-board[data-own]').actions=[{id:'publish',text:'Опубликовать',icon:'publish'}]});
})();</script>`;

const scenes = [1440, 390].flatMap((width) => ['table', 'board'].flatMap((kind) => ['filter', 'there and back', 'nothing']
  .map((by) => ({name: `the page's ${kind}, ${by}`, kind, by, width, theme: 'light', loads: 1}))));

await probe({ok: 'VIEW_MARKS_OF_KIND_PUT_ASIDE_OK', engines: (process.env.ENGINES || 'chromium').split(','), scenes, body, steps: async ({page, scene, phone, want, press}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const wait = (ms = 700) => page.waitForTimeout(ms);
  const other = scene.kind === 'table' ? 'cards' : 'table';
  const PART = {table: '#v sf-view-table :is(tbody tr, li)[data-row-id]', board: '#v .sf-view-board__card', cards: '#v .sf-view-cards__card'};
  const answered = async (from) => { await page.waitForFunction((n) => window.asked.length > n && document.getElementById('v').pending === null, from); await wait(); };
  const asks = () => page.evaluate(() => window.asked.length);
  const to = async (kind) => {
    const segment = `#v sf-segmented[data-kinds] button[data-sf-button-group-value="${kind}"]`, menu = '#v .sf-view-head-kind-menu button';
    if (!await seen(segment).count() && !await seen(menu).count()) { await press(seen('#v sf-button-icon.sf-view-head-zone-toggle button')); await wait(); }
    const from = await asks();
    if (await seen(segment).count()) await press(seen(segment));
    else { await press(seen(menu)); await wait(); await press(page.locator('[role="menu"] [role^="menuitem"]').filter({visible: true, hasText: KIND[kind]})); }
    await answered(from);
    await seen(PART[kind]).first().waitFor();
    if (kind !== 'cards') want(await page.evaluate((tag) => { const part = document.querySelector(`#v > ${tag}`); return part?.hasAttribute('data-own') && part.getAttribute('slot') === 'content' && document.querySelectorAll(`#v ${tag}`).length === 1; }, `sf-view-${kind}`), `the scene: the page's own ${kind} is on screen`);
  };
  const choose = async () => {
    await press(seen('#v .sf-view-head-fields button[data-field="state"], #v .sf-view-head-fields [data-field="state"] button')); await wait();
    await press(page.locator('[role=dialog][aria-label="Состояние"], [role=dialog][data-sf-drawer-panel]:not([inert])').filter({visible: true}).last().getByText('Открыта', {exact: true}));
    const from = await asks();
    await press(seen('sf-button button').filter({hasText: 'Применить'})); await answered(from);
    want((await page.evaluate(() => window.asked.at(-1).state)).join() === 'open', 'the scene: the filter is asked for');
  };
  const clear = async () => {
    const from = await asks();
    await press(seen('#v button').filter({hasText: 'Очистить'})); await answered(from);
    want((await page.evaluate(() => window.asked.at(-1).state)).length === 0, 'the scene: the filter is off');
  };
  const toggle = async (id) => {
    if (scene.kind === 'table') await press(seen(`#v sf-view-table [data-row-id="${id}"] :is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox`));
    else {
      const card = seen('#v .sf-view-board__card').filter({hasText: `Заявка ${1000 + Number(id.slice(1))}`}).first();
      const box = card.locator('label.sf-checkbox').filter({visible: true});
      // Its box; where a phone shows none, Space on the record.
      if (await box.count()) await press(box); else { await card.focus(); await page.keyboard.press('Space'); }
    }
    await wait(400);
  };
  const state = () => page.evaluate((kind) => {
    const v = document.getElementById('v'), part = v.querySelector(`sf-view-${kind}`), row = (kind === 'board' ? part : v).querySelector(kind === 'board' ? 'sf-bulk-actions .sf-bulk-actions' : 'sf-bulk-actions[data-sf-bulk="bar"] .sf-bulk-actions');
    const own = [...(kind === 'table' ? part.getSelectedRecordIds() : part.selected)].map(String).sort();
    const boxes = kind === 'table'
      ? [...part.querySelectorAll('[data-row-id]')].filter((one) => one.getClientRects().length && one.querySelector('input[type="checkbox"]')?.checked).length
      : part.querySelectorAll('sf-checkbox input:checked').length;
    return {boxes, own, marked: kind === 'board' ? own : [...v.markedIds].map(String).sort(), bar: row && row.getClientRects().length ? row.innerText.replace(/\s+/gu, ' ').trim() : ''};
  }, scene.kind);
  const holds = (now, ids) => now.own.join() === ids.join() && now.marked.join() === ids.join() && now.boxes === ids.length && (ids.length ? new RegExp(`(^|\\D)${ids.length}(\\D|$)`, 'u').test(now.bar) : now.bar === '');
  const shot = (name) => (process.env.PROBE_SHOTS ? page.screenshot({path: `${process.env.PROBE_SHOTS}/put-aside-${scene.engine}-${scene.kind}-${scene.by.replaceAll(' ', '-')}-${scene.width}-${name}.png`}) : null);

  await seen(PART.table).first().waitFor({timeout: 20000}); await wait();
  if (scene.kind === 'board') await to('board');
  await toggle('r1'); await toggle('r2');
  let now = await state();
  want(holds(now, ['r1', 'r2']), 'the scene: two are marked', now);
  await to(other);
  if (scene.by !== 'nothing') await choose();
  if (scene.by === 'there and back') await clear();
  await to(scene.kind);
  now = await state(); await shot('back');
  if (scene.by !== 'nothing') {
    want(holds(now, []), 'back on it: nothing is marked, and no bar', now);
    const went = await page.evaluate(() => window.writes);
    want(went.length === 0, 'nothing was sent', went);
    return;
  }
  want(holds(now, ['r1', 'r2']), 'back on it: its two marks are there', now);
  await toggle('r3'); await toggle('r1');
  now = await state(); await shot('changed');
  want(holds(now, ['r2', 'r3']), 'one more marked and one taken off: both count', now);
  const from = await asks();
  await page.evaluate(() => { document.getElementById('v').refresh('refresh'); });
  await answered(from);
  now = await state(); await shot('again');
  want(holds(now, ['r2', 'r3']), 'the list read again: the same two', now);
  const own = seen('#v sf-bulk-actions button').filter({hasText: 'Опубликовать'}), icon = seen('#v sf-bulk-actions button[aria-label^="Опубликовать"]');
  if (await own.count()) await press(own);
  else if (await icon.count()) await press(icon);
  else { await press(seen('#v sf-bulk-actions .sf-bulk-actions__more button')); await press(page.getByRole('menuitem').filter({visible: true, hasText: 'Опубликовать'})); }
  await wait();
  const went = await page.evaluate(() => window.writes);
  want(went.length === 1 && went[0].intent === 'bulk.apply_selected' && went[0].ids.join() === 'r2,r3', 'the action goes to the boxes that are on', went);
}});
