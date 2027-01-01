#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The first press of a kind in the list head (the desk, 2026-12-30): on 6226679b it
// broke off half way and the list stayed empty, or the marks of the table were lost.
// Real presses. For cards, board and calendar, each as the FIRST press on a freshly
// opened list, with two rows marked and with none, with saved views (named by the
// host's answer, or not named: that is where 6226679b broke) and without:
// - the kind is on screen, asked for, and shows records (the calendar: two on today);
// - the marks of the table are not the other kind's: its bar is not shown;
// - back on the table by a press: rows are there, and exactly the marks made before;
// - over once more and back: the same.
// 1440 and 390; three loads where the view is not named, else one; the console clean.
import {probe} from '../fixtures/probe-stand.mjs';

const KIND = {table: 'Таблица', cards: 'Карточки', board: 'Канбан', calendar: 'Календарь'};
const body = (scene) => `<main><sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages">
<sf-view-table slot="content" aria-label="Страницы"></sf-view-table><sf-pagination slot="pagination" page-size="20"></sf-pagination></sf-view></main><script>
(function(){
  var K=[{value:'module',label:'Модуль'},{value:'service',label:'Сервис'},{value:'report',label:'Отчёт'}],ALL=[];window.asked=[];
  var NOW=new Date(),DAY=[NOW.getFullYear(),String(NOW.getMonth()+1).padStart(2,'0'),String(NOW.getDate()).padStart(2,'0')].join('-');
  for(var i=0;i<12;i++)ALL.push({id:'r'+(i+1),revision:'1',actions:['view'],title:'Решение '+(1001+i),kind:K[i%3].value,day:DAY});
  var C=[{key:'title',label:'Название',role:'title',list:'title',sortable:true},{key:'kind',label:'Вид',list:'supporting',property_type:'choice',options:K},{key:'day',label:'День',property_type:'date'}];
  var F=[{key:'kind',label:'Вид',propertyType:'choice',filter:{enabled:true,control:'multi-select',operators:['in'],defaultOperator:'in',options:K}}];
  var VIEWS=${scene.views !== 'none' ? "[{key:'all',label:'Все страницы',level:'system',revision:'1',default:true,settings:{layout:'table'}},{key:'mine',label:'Мои',level:'personal',revision:'1',settings:{layout:'table'}}]" : 'null'};
  var port={version:'1.20.0',capabilities:['row-actions','bulk-under-filter'].concat(VIEWS?['saved-views']:[]),describe:function(){return {fields:F,layouts:['table','cards','board','calendar'],permissions:{}}},raise:function(n,p){
    p=p||{};var q=p.query||{};
    if(n!=='query.change')return Promise.resolve({answer:'applied'});
    var type=(q.view&&q.view.type)||'table',per=+q.per_page||20,g=+q.page||1;window.asked.push(type);
    var data={columns:C,records:ALL.slice((g-1)*per,g*per),total:ALL.length,total_exact:true,layouts:{board:{lane_field:'kind'},calendar:{date_field:'day'}},
      echo:{filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:g,per_page:per,view:q.view||{id:VIEWS?'all':null,type:type}}};if(${scene.views === 'not named'})delete data.echo.view;
    if(VIEWS)data.saved_views=VIEWS;
    if(type==='board')data.lanes=K.map(function(s){var own=ALL.filter(function(x){return x.kind===s.value});return {value:s.value,key:s.value,label:s.label,records:own,total:own.length}});
    return new Promise(function(d){setTimeout(function(){d(p.reason==='undated'?{answer:'applied',data:{records:[],total:0}}:{answer:'applied',sequence:p.sequence,data:data})},60)})}};
  customElements.whenDefined('sf-view').then(function(){var v=document.getElementById('v');
    v.bulkActions=[{id:'publish',label:'Опубликовать',icon:'publish'}];v.setHostPort(port)});
})();</script>`;

const scenes = (process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : [1440, 390]).flatMap((width) => ['cards', 'board', 'calendar'].flatMap((kind) => [2, 0].flatMap((marks) => (process.env.VIEWS || 'not named,named,none').split(',')
  .map((views) => ({name: `first press «${KIND[kind]}», ${marks} marked, ${views === 'none' ? 'no saved view' : `the answer has the view ${views}`}`, kind, marks, views, width, theme: 'light', loads: Number(process.env.LOADS || (views === 'not named' ? 3 : 1))})))));

await probe({ok: 'VIEW_FIRST_KIND_PRESS_OK', scenes, body, steps: async ({page, scene, phone, want, press}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const rows = () => seen('#v sf-view-table :is(tbody tr, li)[data-row-id]');
  const wait = (ms = 700) => page.waitForTimeout(ms);
  const PARTS = {cards: '#v .sf-view-cards__card', board: '#v .sf-view-board__card', calendar: '#v .sf-view-calendar'};
  const state = () => page.evaluate(() => {
    const v = document.getElementById('v'), table = v.querySelector('sf-view-table'), row = v.querySelector('sf-bulk-actions .sf-bulk-actions');
    return {kind: v.layoutKind, state: v.getAttribute('data-state'), pending: v.pending, records: (v.records || []).length, marked: [...(v.markedIds ?? [])].map(String).sort(),
      boxes: table ? [...table.querySelectorAll('[data-row-id]')].filter((one) => one.getClientRects().length && one.querySelector('input[type="checkbox"]')?.checked).map((one) => one.dataset.rowId).sort() : [],
      bar: Boolean(row && row.getClientRects().length), asked: window.asked.at(-1)};
  });
  // A segment of the head, or the line of its kind menu; a phone keeps the zone behind a button.
  const to = async (kind) => {
    const segment = `#v sf-segmented[data-kinds] button[data-sf-button-group-value="${kind}"]`, menu = '#v .sf-view-head-kind-menu button';
    if (!await seen(segment).count() && !await seen(menu).count()) { await press(seen('#v sf-button-icon.sf-view-head-zone-toggle button')); await wait(); }
    if (await seen(segment).count()) await press(seen(segment));
    else { await press(seen(menu)); await wait(); await press(page.locator('[role="menu"] [role^="menuitem"]').filter({visible: true, hasText: KIND[kind]})); }
    await wait(1200);
  };
  await rows().first().waitFor({timeout: 20000}); await wait();
  const mark = phone ? '.sf-table-list-select label.sf-checkbox' : 'td[data-key="select"] label.sf-checkbox';
  for (let at = 0; at < scene.marks; at += 1) { await press(rows().nth(at).locator(mark)); await wait(400); }
  const own = ['r1', 'r2'].slice(0, scene.marks).join();
  const start = await state();
  want(start.kind === 'table' && start.boxes.join() === own && start.marked.join() === own, `the scene: a table, ${scene.marks} marked`, start);
  for (const time of ['first', 'second']) {
    await to(scene.kind);
    let now = await state();
    const parts = await seen(PARTS[scene.kind]).count();
    want(now.kind === scene.kind && now.asked === scene.kind && now.state === 'populated' && now.records > 0, `${time} press: ${scene.kind} is asked for and has the records`, now);
    const inside = scene.kind === 'calendar' ? await seen('#v .sf-view-calendar').first().innerText().catch(() => '') : '';
    want(scene.kind === 'calendar' ? parts > 0 && /Решение 10\d\d/u.test(inside) : parts >= 3, `${time} press: ${scene.kind} is drawn`, [parts, inside.slice(0, 160)]);
    want(now.marked.length === 0 && !now.bar, `${time} press: nothing is marked in ${scene.kind}`, now);
    await to('table');
    now = await state();
    want(now.kind === 'table' && now.state === 'populated' && await rows().count() === 12, `${time} time back: the table has its rows`, [await rows().count(), now]);
    want(now.marked.join() === own && now.boxes.join() === own, `${time} time back: the marks are the ${scene.marks} made before`, now);
    want(now.bar === scene.marks > 0, `${time} time back: the bar`, now.bar);
  }
}});
