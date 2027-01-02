#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Two of the owner's remarks as they stand since View 1.24.0, by real presses. The old
// study page of the register still walks them the way of before (VL-19, VL-97).
// - rows: a list with saved views, a second table alone below it. «Компактные» in «Вид»
//   makes the list's rows lower at once and waits for «Сохранить» (VL-115): the other
//   table keeps its rows. «Сохранить» pressed and the page opened again, both have them
//   (C408). The table beside on the page still open follows only then: old (View since
//   2026-11-05), the Framework's (SF.Preferences.write tells nobody on its own page). It
//   is printed as KNOWN and closes nothing.
// - board: layout="board" stands in the markup, and the host's default view is kept as a
//   table. The list opens as a board; the kind menu, opened for the first time, has four
//   kinds with «Канбан» marked; after «Календарь» and «Канбан» it marks the kind shown.
// 1440 for the rows, 390 for the board; the console clean.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({kind}) => `<main><sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" preferences-key="every-list"${kind === 'board' ? ' layout="board"' : ''}>
${kind === 'board' ? '' : '<sf-view-table slot="content" aria-label="Заказы"></sf-view-table>'}<sf-pagination slot="pagination" page-size="20"></sf-pagination></sf-view>
${kind === 'board' ? '' : '<sf-view-table id="other" aria-label="Другие заказы" size="1/2" toolbar="false" table-settings-key="every-list-other"></sf-view-table>'}</main><script>
(function(){
  var K=[{value:'new',label:'Новый'},{value:'paid',label:'Оплачен'},{value:'sent',label:'Отправлен'}],ALL=[];window.saved=0;
  var NOW=new Date(),DAY=[NOW.getFullYear(),String(NOW.getMonth()+1).padStart(2,'0'),String(NOW.getDate()).padStart(2,'0')].join('-');
  for(var i=0;i<6;i++)ALL.push({id:'r'+(i+1),revision:'1',actions:['view'],title:'Заказ '+(1001+i),status:K[i%3].value,day:DAY});
  var C=[{key:'title',label:'Заказ',role:'title',list:'title'},{key:'status',label:'Состояние',property_type:'choice',options:K},{key:'day',label:'День',property_type:'date'}];
  var VIEWS=[{key:'all',label:'Все заказы',level:'system',revision:'1',default:true,settings:{layout:'table'}}];
  var port={version:'1.20.0',capabilities:['saved-views'],describe:function(){return {fields:[],layouts:['table','board','cards','calendar'],permissions:{}}},raise:function(n,p){
    p=p||{};var q=p.query||{};
    if(n==='view.save'){window.saved+=1;VIEWS=VIEWS.filter(function(one){return one.key!==p.key}).concat({key:p.key,label:p.label,level:'personal',revision:'1',query:p.query,layout:p.layout,settings:p.settings});
      return Promise.resolve({answer:'applied',key:p.key,revision:'1',data:{saved_views:VIEWS}})}
    if(n!=='query.change')return Promise.resolve({answer:'applied',data:{}});
    // A board's request is known by its window of lanes: the first one names no view.
    var type=q.window&&'per_lane' in q.window?'board':(q.view&&q.view.type)||'table';
    var data={columns:C,records:ALL,total:ALL.length,total_exact:true,layouts:{board:{lane_field:'status'},calendar:{date_field:'day'}},saved_views:VIEWS,
      echo:{filters:{},search:'',sort:q.sort||[],page:1,per_page:+q.per_page||20,view:q.view||{id:'all',type:type}}};
    if(type==='board')data.lanes=K.map(function(s){var own=ALL.filter(function(x){return x.status===s.value});return {value:s.value,key:s.value,label:s.label,records:own,total:own.length}});
    return new Promise(function(d){setTimeout(function(){d(p.reason==='undated'?{answer:'applied',data:{records:[],total:0}}:{answer:'applied',sequence:p.sequence,data:data})},60)})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
  var other=document.getElementById('other');
  if(other)customElements.whenDefined('sf-view-table').then(function(){other.columns=C;other.rows=ALL});
})();</script>`;

const scenes = [{name: 'rows', kind: 'table', width: 1440, theme: 'light', loads: 2}, {name: 'board', kind: 'board', width: 390, theme: 'light', loads: 3}];

await probe({ok: 'VIEW_LOOK_FOR_EVERY_LIST_OK', scenes, body, steps: async ({page, scene, want, press}) => {
  const seen = (css, more = {}) => page.locator(css).filter({visible: true, ...more});
  const wait = (ms = 700) => page.waitForTimeout(ms);
  const zone = async () => { if (!await seen('#v .sf-view-head-zone').count()) { await press(seen('#v sf-button-icon.sf-view-head-zone-toggle button')); await wait(); } };
  if (scene.kind === 'board') {
    const shown = () => page.evaluate(() => document.getElementById('v').layoutKind);
    const open = async () => { await zone(); await press(seen('#v .sf-view-head-kind-menu button')); await wait(); };
    const items = async () => {
      await open();
      const got = await page.evaluate(() => [...document.querySelectorAll('[role="menu"] [role^="menuitem"]')].filter((one) => one.getClientRects().length)
        .map((one) => [['Таблица', 'Канбан', 'Карточки', 'Календарь'].find((word) => one.textContent.includes(word)) ?? one.textContent.trim(), one.getAttribute('aria-checked')]));
      await page.keyboard.press('Escape'); await wait();
      return {all: got.map(([word]) => word).sort().join(), marked: got.filter(([, on]) => on === 'true').map(([word]) => word).join()};
    };
    const to = async (word) => { await open(); await press(seen('[role="menu"] [role^="menuitem"]', {hasText: word})); await wait(1200); };
    const FOUR = ['Таблица', 'Канбан', 'Карточки', 'Календарь'].sort().join();
    await seen('#v .sf-view-board__card').first().waitFor({timeout: 20000}); await wait(1200);
    want(await shown() === 'board' && await seen('#v .sf-view-board__card').count() > 0, 'opened as the page wrote it, a board', await shown());
    for (const [kind, word] of [['board', null], ['calendar', 'Календарь'], ['board', 'Канбан']]) {
      if (word) await to(word);
      const now = {shown: await shown(), ...await items()};
      want(now.shown === kind && now.all === FOUR && now.marked === (word ?? 'Канбан'), `${word ? `after «${word}»` : 'the first opening of the menu'}: four kinds, the one shown is marked`, now);
    }
    return;
  }
  const rows = (root) => seen(`${root} tbody tr[data-row-id]`);
  const height = async () => { const [list, other] = [await rows('#v').first().boundingBox(), await rows('#other').first().boundingBox()]; return {list: Math.round(list.height), other: Math.round(other.height)}; };
  const ready = async () => { await rows('#v').first().waitFor({timeout: 20000}); await rows('#other').first().waitFor({timeout: 20000}); await wait(900); };
  await ready();
  const before = await height();
  await zone();
  await press(seen('#v .sf-view-head-look button')); await wait();
  for (const word of ['Строки', 'Компактные']) { await press(seen('sf-settings[data-look-menu] [role="menu"] [role^="menuitem"]', {hasText: word}).last()); await wait(); }
  const pressed = await height();
  want(pressed.list < before.list, '«Компактные»: the rows of the list are lower at once', [before, pressed]);
  want(pressed.other === before.other, 'not saved yet: the other table keeps its rows', [before, pressed]);
  for (let time = 0; time < 2; time += 1) { await page.keyboard.press('Escape'); await wait(300); }
  await press(seen('#v .sf-view-head-changed button')); await wait(1200);
  const kept = await height();
  want(await page.evaluate(() => window.saved) === 1, '«Сохранить»: the host was asked once');
  want(kept.list === pressed.list, 'saved: the list keeps the compact rows', [before, kept]);
  console.log(`${kept.other < before.other ? 'MENDED' : 'KNOWN'} ${scene.name}: the table beside on the open page ${kept.other < before.other ? 'follows at once' : 'keeps its rows until a reload: old, the Framework\'s (SF.Preferences.write)'} ${JSON.stringify([before, kept])}`);
  want(await seen('#v .sf-view-head-changed button').count() === 0, 'saved: nothing waits for «Сохранить»');
  await page.reload(); await ready();
  const again = await height();
  want(again.list === kept.list && again.other === kept.list, 'after a reload both have them', [before, kept, again]);
}});
