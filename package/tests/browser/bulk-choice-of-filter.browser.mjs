#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A choice of all belongs to the filter and the search it was made under (the
// desk, 2026-12-30: 150 chosen under a filter became 450 when it was cleared, and
// so many went to the action). Real presses, a table and cards:
// - all 150 of a filter are chosen, «Очистить» is pressed, or a search is emptied:
//   the bar chooses nothing, no card is drawn marked, nothing was sent;
// - the page is marked anew and the action pressed: it goes to those 20 records;
// - the page marked whole, then another filter and another page: the new rows are not
//   marked;
// - the page marked whole, then another page, order, filter or search, one box pressed and
//   the action: it goes to the records marked and no other;
// - a host that gives no number: the marks stay over a page and an order, the bar says
//   them, and after an action those of the page not shown are gone;
// - the marked records deleted from a page with no mark: the bar goes with them;
// - all 450 chosen, ten records come, a page is turned: nothing is sent, the bar says
//   460, and the second press sends 460;
// - all 450 chosen and the page box of page 2 taken off, all 21 and the one row of the
//   last page: it is not all any more, and the action goes to the 20 of page 1;
// - two marked on the board and in the calendar's list, then another filter: none is
//   left, and no bar;
// - the list is read again while the bar's «⋯» is open, and while its button has the
//   focus: the menu stays open, the focus where it was;
// - all are chosen and the list sorted: the choice stays, and the action is sent
//   with the filter and 150, the search and 50;
// - the filter goes while the question of a delete is open: agreed, it goes with
//   the filter and the number of the question, never 450.
// 1440 and 390 in Chromium, WebKit and Firefox; the console clean.
// ENGINES=chromium narrows the browsers.
import {probe} from '../fixtures/probe-stand.mjs';

const body = (scene) => `<main><sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages" ${scene.kind === 'table' ? '' : `layout="${scene.kind}"`}>
${scene.kind === 'table' ? '<sf-view-table slot="content" aria-label="Страницы"></sf-view-table>' : ''}<sf-pagination slot="pagination" page-size="20"></sf-pagination></sf-view></main><script>
(function(){
  var K=[{value:'module',label:'Модуль'},{value:'service',label:'Сервис'},{value:'report',label:'Отчёт'}],ALL=[];window.writes=[];
  for(var i=0;i<450;i++)ALL.push({id:'r'+(i+1),revision:'1',actions:['view'],title:(i%9===4?'Биллинг ':'Решение ')+(1001+i),kind:K[i%3].value});
  var NOW=new Date(),DAY=[NOW.getFullYear(),String(NOW.getMonth()+1).padStart(2,'0'),String(NOW.getDate()).padStart(2,'0')].join('-');
  if(${Boolean(scene.few)})ALL.length=${scene.few ?? 0};
  if(${['board', 'calendar'].includes(scene.kind)}){ALL.length=12;ALL.forEach(function(r){r.day=DAY})}
  var C=[{key:'title',label:'Название',role:'title',list:'title',sortable:true},{key:'kind',label:'Вид',list:'supporting',property_type:'choice',options:K}];
  var F=[{key:'kind',label:'Вид',propertyType:'choice',filter:{enabled:true,control:'multi-select',operators:['in'],defaultOperator:'in',options:K}}];
  var values=function(f){return f?(Array.isArray(f)?f:f.values||[].concat(f.value||[])):[]};
  window.grow=function(){for(var i=450;i<460;i++)ALL.push({id:'r'+(i+1),revision:'1',actions:['view'],title:'Решение '+(1001+i),kind:K[i%3].value})};
  window.pick=function(q){var s=String(q.search||'').trim().toLowerCase(),k=values((q.filters||{}).kind);
    return ALL.filter(function(r){return(!s||r.title.toLowerCase().indexOf(s)>=0)&&(!k.length||k.indexOf(r.kind)>=0)})};
  var port={version:'1.20.0',capabilities:['row-actions','bulk-under-filter'],describe:function(){return {fields:F,layouts:['table','cards'],permissions:{}}},raise:function(n,p){
    p=p||{};var q=p.query||{};
    if(n==='query.count')return Promise.resolve({answer:'applied',data:{total:pick(q).length,total_exact:true}});
    if(p.action_id==='delete'&&!p.confirm)return Promise.resolve({answer:'refused',reason:'confirm_required',data:{confirm:{digest:'d1',summary:'Удалить '+p.confirmed_total}}});
    if(n!=='query.change'){if(window.take)ALL=ALL.filter(function(row){return (p.record_ids||[]).indexOf(row.id)<0});window.writes.push({intent:n,all:n==='bulk.apply_under_filter'?window.pick(p).length:(p.record_ids||[]).length,ids:p.record_ids||[],confirmed:p.confirmed_total,filters:p.filters,search:p.search});return Promise.resolve({answer:'applied'})}
    var r=pick(q);if((q.sort||[]).length)r.reverse();var per=+q.per_page||20,g=+q.page||1,more={};
    if('${scene.kind}'==='board')more={layouts:{board:{lane_field:'kind'}},lanes:K.map(function(s){var own=r.filter(function(x){return x.kind===s.value});return {value:s.value,key:s.value,label:s.label,records:own,total:own.length}})};
    if('${scene.kind}'==='calendar'){C=C.filter(function(c){return c.key!=='day'}).concat({key:'day',label:'День',property_type:'date'});more={layouts:{calendar:{date_field:'day'}}}}
    return new Promise(function(d){setTimeout(function(){if(p.reason==='undated')return d({answer:'applied',data:{records:[],total:0}});d({answer:'applied',sequence:p.sequence,data:Object.assign(more,{columns:C,records:r.slice((g-1)*per,g*per),${scene.marks === 'no number' ? 'has_next:g*per<r.length' : 'total:r.length,total_exact:true'},
      echo:{filters_chosen:q.filters_chosen||Object.keys(q.filters||{}),filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:g,per_page:per}})})},60)})}};
  customElements.whenDefined('sf-view').then(function(){var v=document.getElementById('v');
    v.bulkActions=[{id:'publish',label:'Опубликовать',icon:'publish'},{id:'delete',label:'Удалить',icon:'delete'}];v.setHostPort(port)});
  customElements.whenDefined('sf-view-table').then(function(){var t=document.querySelector('#v sf-view-table');if(t&&t.setFilterFields)t.setFilterFields([{key:'kind',label:'Вид',filter:F[0].filter}])});
})();</script>`;

const scenes = [1440, 390].flatMap((width) => [['table', 'filter'], ['table', 'search'], ['cards', 'filter']]
  .map(([kind, by]) => ({name: `${kind} ${by}`, kind, by, width, theme: 'light', loads: 1}))
  .concat(['page', 'sort', 'filter', 'search'].map((by) => ({name: `one box after ${by}`, kind: 'table', marks: true, by, width, theme: 'light', loads: 1})))
  .concat(['no number', 'no mark here', 'number grows', 'menu open'].map((marks) => ({name: marks, kind: 'table', marks, by: 'page', width, theme: 'light', loads: 1})))
  .concat(['table', 'cards'].flatMap((kind) => [undefined, 21].map((few) => ({name: `${kind}, all ${few ?? 450}, page 2 taken off`, kind, few, marks: 'taken off', by: 'page', width, theme: 'light', loads: 1}))))
  .concat(['board', 'calendar'].map((kind) => ({name: `${kind}, another filter`, kind, marks: 'own marks', by: 'filter', width, theme: 'light', loads: 1}))));

await probe({ok: 'BULK_CHOICE_OF_FILTER_OK', engines: (process.env.ENGINES || 'chromium,webkit,firefox').split(','), scenes, body, steps: async ({page, scene, phone, want, press}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const records = () => seen(scene.kind === 'cards' ? '#v sf-view-cards [data-id]' : '#v sf-view-table :is(tbody tr, li)[data-row-id]');
  const bar = () => page.evaluate(() => {
    const node = document.querySelector('#v sf-bulk-actions');
    return {all: node?.hasAttribute('all-selected') ?? false, count: Number(node?.getAttribute('count') ?? 0), total: Number(node?.getAttribute('total') ?? 0),
      cards: document.querySelector('#v sf-view-cards')?.hasAttribute('all-selected') ?? false};
  });
  const ticked = () => page.evaluate(() => document.querySelector('#v sf-view-table').getSelectedRecordIds().length);
  const total = (count) => page.waitForFunction((want_) => document.getElementById('v').total === want_ && document.getElementById('v').pending === null, count);
  const settled = () => page.waitForTimeout(700);
  // A button of the bar, or its line in «⋯».
  const act = async (words) => {
    const own = seen('#v sf-bulk-actions button').filter({hasText: words});
    const icon = seen(`#v sf-bulk-actions button[aria-label^="${words}"]`);
    if (await own.count()) await press(own);
    else if (await icon.count()) await press(icon);
    else {
      await press(seen('#v sf-bulk-actions .sf-bulk-actions__more button'));
      await press(page.getByRole('menuitem').filter({visible: true, hasText: words}));
    }
    await settled();
  };
  const searchBox = seen('#v input[type="search"], #v sf-input-search input');
  const narrow = async () => {
    if (scene.by === 'search') { await press(searchBox); await page.keyboard.type('Биллинг', {delay: 30}); await page.keyboard.press('Enter'); }
    else if (await seen('#v .sf-view-head-fields [data-field="kind"]').count() === 0) {
      await press(seen('#v :is(sf-button[text="Фильтр"] button, button[aria-label="Фильтр"])')); await settled();
      await press(seen('sf-checkbox[label="Вид"] label')); await press(seen('sf-button button').filter({hasText: 'Применить'})); await settled();
    }
    if (scene.by === 'filter') {
      await press(seen('#v .sf-view-head-fields button[data-field="kind"], #v .sf-view-head-fields [data-field="kind"] button')); await settled();
      await press(page.locator('[role=dialog][aria-label="Вид"], [role=dialog][data-sf-drawer-panel]:not([inert])').filter({visible: true}).last().getByText('Сервис', {exact: true}));
      await press(seen('sf-button button').filter({hasText: 'Применить'}));
    }
    await total(scene.by === 'search' ? 50 : 150); await settled();
  };
  const widen = async () => {
    if (scene.by === 'search') { await press(searchBox); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Backspace'); await page.keyboard.press('Enter'); }
    else await press(seen('#v button').filter({hasText: 'Очистить'}));
    await total(450); await settled();
  };
  const markPage = async () => {
    if (scene.kind === 'table') await press(seen(phone ? '#v .sf-table-list-head label.sf-checkbox' : '#v thead th[data-key="select"] label.sf-checkbox'));
    // «Выбрать все» is offered once every card of the page is marked.
    else { const cards = await records().count(); for (let at = 0; at < cards; at += 1) await press(records().nth(at).locator('label.sf-checkbox')); await settled(); await act('Выбрать все'); }
    await settled();
  };
  const chooseAll = async () => { await markPage(); if (!(await bar()).all) await act('Выбрать все'); };
  const sent = () => page.evaluate(() => window.writes.splice(0));
  const found = scene.by === 'search' ? 50 : 150;

  if (scene.marks === 'own marks') {
    const board = scene.kind === 'board';
    const box = board ? '.sf-view-board__card label.sf-checkbox' : '.sf-view-calendar__row label.sf-checkbox';
    await seen(board ? '#v .sf-view-board__card' : '#v .sf-view-calendar').first().waitFor({timeout: 20000}); await settled();
    if (!board) { await page.evaluate(() => { document.querySelector('#v sf-view-calendar').mode = 'list'; }); await settled(); }
    const marks = () => page.evaluate((tag) => { const node = document.querySelector(`#v ${tag}`); return {ids: node.selected, boxes: node.querySelectorAll('sf-checkbox input:checked').length}; }, `sf-view-${scene.kind}`);
    // Its box; where a phone shows none, Space on the record.
    for (const at of [0, 1]) {
      if (await seen(`#v ${box}`).count() > at) await press(seen(`#v ${box}`).nth(at));
      else { await seen(board ? '#v .sf-view-board__card' : '#v .sf-view-calendar__row').nth(at).focus(); await page.keyboard.press('Space'); }
      await settled();
    }
    want((await marks()).ids.length === 2, 'two are marked', await marks());
    await page.evaluate(() => document.getElementById('v').changeQuery({filters: {kind: ['service']}, filters_chosen: ['kind']}, 'filter')); await total(4); await settled();
    const left = await marks();
    want(left.ids.length === 0 && left.boxes === 0, 'another filter: nothing is marked', left);
    const bars = await seen('#v sf-bulk-actions button').count();
    want(bars === 0, 'and no bar', bars);
    want((await sent()).length === 0, 'nothing went by itself');
    return;
  }
  await records().first().waitFor({timeout: 20000}); await settled();
  let now;
  if (scene.marks === 'taken off') {
    const all_ = scene.few ?? 450;
    // The cards ask 24 a page unless told: the same 20 as the table.
    if (scene.kind === 'cards') { await page.evaluate(() => { const v = document.getElementById('v'); v._cardsPageSize = 20; v.changeQuery({page: 1}, 'page-change'); }); await total(all_); await settled(); }
    await chooseAll();
    now = await bar();
    want(now.all && now.total === all_, `all ${all_} are chosen`, now);
    await press(page.locator('#v > sf-pagination nav .sf-pagination-direction--next button')); await total(all_); await settled();
    const shown = await records().count();
    want((await bar()).all && shown === (scene.few ? 1 : 20), 'page 2 is of all', [await bar(), shown]);
    if (scene.kind === 'table' && !scene.few) await markPage();
    else await press(records().first().locator(scene.kind === 'cards' ? 'label.sf-checkbox' : ':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox'));
    await settled();
    // One card of the 20 taken off leaves the other 19 marked.
    const left = scene.kind === 'cards' && !scene.few ? 39 : 20;
    now = await bar();
    want(!now.all && !now.cards && now.count === left, `not all any more: ${left}`, now);
    await act('Опубликовать');
    const went = await sent();
    want(went.length === 1 && went[0].intent === 'bulk.apply_selected' && went[0].ids.length === left && !went[0].ids.includes('r21'), `the action goes to the ${left} marked`, went);
    return;
  }
  if (['no number', 'no mark here', 'number grows', 'menu open'].includes(scene.marks)) {
    const answered = async () => { await settled(); await page.waitForFunction(() => document.getElementById('v').pending === null); await settled(); };
    const turn = async (to) => { await press(page.locator(`#v > sf-pagination nav .sf-pagination-direction--${to} button`)); await answered(); };
    const words = () => page.evaluate(() => { const node = document.querySelector('#v sf-bulk-actions .sf-bulk-actions'); return node && node.getClientRects().length ? node.innerText.trim() : ''; }); // its row: the element itself has no box (display: contents)
    const says = async (number, what) => { const text = await words(); want(new RegExp(`(^|\\D)${number}(\\D|$)`, 'u').test(text), what, text); };
    const box = async (at) => { await press(records().nth(at).locator(':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox')); await settled(); };
    if (scene.marks === 'number grows') {
      await chooseAll();
      await says(450, 'the bar says 450');
      await page.evaluate(() => window.grow());
      await turn('next');
      await act('Опубликовать');
      want((await sent()).length === 0, '460 were not agreed to: nothing is sent');
      await says(460, 'the bar says 460');
      await act('Опубликовать');
      const went = await sent();
      want(went.length === 1 && went[0].confirmed === 460, 'the second press sends 460', went);
      return;
    }
    if (scene.marks === 'menu open') {
      await page.evaluate(() => { const v = document.getElementById('v'); v.bulkActions = [...v.bulkActions, ...['Первое', 'Второе', 'Третье', 'Четвёртое', 'Пятое'].map((label, at) => ({id: `x${at}`, label}))]; });
      await answered();
      await box(0); await box(1);
      const more = seen('#v sf-bulk-actions .sf-bulk-actions__more button');
      const focus = () => page.evaluate(() => { window.held ??= document.activeElement; return {same: window.held === document.activeElement && window.held.isConnected, on: document.activeElement?.outerHTML.slice(0, 120)}; });
      const again = async () => { await page.evaluate(() => { document.getElementById('v').refresh('refresh'); }); await answered(); };
      const items = page.getByRole('menuitem').filter({visible: true});
      await press(more); await settled();
      const lines = await items.count();
      want(lines > 0, 'the menu is open', lines);
      await focus(); await again();
      want(await items.count() === lines && (await focus()).same, 'the list read again: the menu is open and has the focus', [await items.count(), await focus()]);
      await page.keyboard.press('Escape'); await settled();
      want(await items.count() === 0, 'Escape shuts it', await items.count());
      await more.first().focus();
      await page.evaluate(() => { window.held = undefined; });
      await focus(); await again();
      want((await focus()).same && await more.first().evaluate((node) => node === document.activeElement), 'the button keeps the focus', await focus());
      await says(2, 'the marks stay');
      return;
    }
    await box(0); await box(1);
    await turn('next');
    await says(2, 'two of the page before are said');
    if (scene.marks === 'no number') {
      await page.evaluate(() => document.getElementById('v').changeQuery({page: 1, sort: [{key: 'title', direction: 'desc'}]}, 'sort')); await answered();
      await says(2, 'another order keeps them');
      await page.evaluate(() => document.getElementById('v').changeQuery({page: 1, sort: []}, 'sort')); await answered();
      await turn('next'); // an order begins at page 1
      await box(0);
      await says(3, 'and one of this page');
    }
    await page.evaluate(() => { window.take = true; });
    await act('Опубликовать'); await answered();
    const went = await sent();
    want(went.length === 1 && [...went[0].ids].sort().join() === (scene.marks === 'no number' ? 'r1,r2,r21' : 'r1,r2'), 'the action goes to every marked record', went);
    want(await words() === '' && (await bar()).count === 0, 'no mark is left, and no bar', [await words(), await bar()]);
    return;
  }
  if (scene.marks) {
    // The page marked whole, the list turned, one box pressed, the action. In 1.30.0 the
    // new rows came ticked, the press took one off and the action went to the other 19.
    const ids = () => page.evaluate(() => document.querySelector('#v sf-view-table').getSelectedRecordIds());
    await markPage();
    const chosen = await ids();
    want(chosen.length === 20, 'the page is marked', chosen);
    if (scene.by === 'page') { await press(page.locator('#v > sf-pagination nav .sf-pagination-direction--next button')); await total(450); await settled(); }
    else if (scene.by === 'sort') { await page.evaluate(() => document.getElementById('v').changeQuery({sort: [{key: 'title', direction: 'desc'}]}, 'sort')); await total(450); await settled(); }
    else await narrow();
    const keeps = ['page', 'sort'].includes(scene.by);
    const shown = await records().evaluateAll((rows) => rows.map((row) => row.dataset.rowId));
    now = await bar();
    want(now.count === (keeps ? 20 : 0), keeps ? 'the marks stay' : 'nothing is marked, the bar is empty', now);
    want((await ids()).join() === shown.filter((id) => keeps && chosen.includes(id)).join(), 'only the marked records are drawn marked', await ids());
    const one = shown.findIndex((id) => !chosen.includes(id));
    await press(records().nth(one).locator(':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox')); await settled();
    await act('Опубликовать');
    const went = await sent();
    const wanted = [...(keeps ? chosen : []), shown[one]].sort().join();
    want(went.length === 1 && [...went[0].ids].sort().join() === wanted, 'the action goes to the records marked and no other', went);
    return;
  }

  await narrow();
  await chooseAll();
  now = await bar();
  want(now.all && now.total === found, `all ${found} are chosen`, now);
  await widen();
  now = await bar();
  want(!now.all && now.count === 0 && !now.cards, 'the choice went with its filter', now);
  want((await sent()).length === 0, 'nothing was sent by itself');

  if (scene.kind === 'table') {
    await markPage();
    now = await bar();
    want(!now.all && now.count === 20, 'the page marked anew is the page', now);
    await act('Опубликовать');
    const page_ = await sent();
    want(page_.length === 1 && page_[0].intent === 'bulk.apply_selected' && page_[0].all === 20, 'the action goes to the marked 20', page_);
    // The page stays marked: the rows of the next list were never marked.
    await narrow();
    now = await bar();
    want(now.count === 0 && await ticked() === 0, 'the rows of another filter come unmarked', [now, await ticked()]);
    await markPage();
    await page.evaluate(() => document.getElementById('v').changeQuery({page: 2}, 'page-change')); await total(found); await settled();
    now = await bar();
    want(now.count === 20 && await ticked() === 0, 'another page: 20 stay marked, its own rows are not', [now, await ticked()]);
    want((await sent()).length === 0, 'nothing went by itself');
    await page.evaluate(() => document.getElementById('v').clearSelection()); await widen();
  }

  await narrow();
  await chooseAll();
  await page.evaluate(() => document.getElementById('v').changeQuery({sort: [{key: 'title', direction: 'desc'}]}, 'sort')); await total(found); await settled();
  want((await bar()).all, 'sorting keeps the choice', await bar());
  await act('Опубликовать');
  const all = await sent();
  want(all.length === 1 && all[0].intent === 'bulk.apply_under_filter' && all[0].confirmed === found && all[0].all === found, `the action goes with its query and ${found}`, all);

  // The question of a delete is open while the query goes (Back, a page's own change).
  await page.evaluate(() => document.getElementById('v').clearSelection()); await settled();
  await chooseAll();
  await act('Удалить');
  const agree = page.locator('[role=dialog] button').filter({visible: true, hasText: 'Подтвердить'});
  want(await agree.count() === 1, 'the host asks first', await agree.count());
  if (await agree.count()) {
    await page.evaluate(() => document.getElementById('v').changeQuery({filters: {}, search: ''}, 'filter')); await total(450);
    await press(agree.last()); await settled();
  }
  const gone = await sent();
  want(gone.every((one) => one.all === found && one.confirmed === found), 'a delete agreed to goes to no more than was agreed', gone);
  await page.waitForTimeout(400);
  want(!(await bar()).all, 'nothing is left chosen', await bar());
}});
