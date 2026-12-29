#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. sf-view 1.57.0 and 1.57.1, sf-view-flow 1.5.1. Real presses in a table and
// in cards at 1440 and 390:
// 1. an action for all under a search: a host of 1.19.0 is not offered it and gets
//    nothing, and is offered it again without the search; a host of 1.20.0 is offered
//    the number found and gets the search with it;
// 2. another list under the view (another collection and host, slow to answer, the same
//    record numbers): the marks and the row's menu go, the host is sent nothing;
// 3. the same list read again, and given a new host object, keeps the marks;
// 4. a block that asks: another block-id does not show or send what was typed.
// Then, on lists of their own (the desk, 2026-12-29):
// 5. the new list refuses the filter carried over: the person takes it off by the field's
//    window, or by «Очистить» where the new list has no such field; the list comes, and
//    the focus is on the field's button or on the filter's, not on the page;
// 6. a row's menu while the new list loads: a press on the old row opens none; one opened
//    by a script is gone with the first answer, and its action is not sent;
// 7. a board of the page put aside while the new list loads and put back moves its cards.
import {probe} from '../fixtures/probe-stand.mjs';

const marked = ({kind, version}) => `<main id="root">
<sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages" size="1/2" layout="${kind}">
  <sf-view-${kind} slot="content" aria-label="Страницы"></sf-view-${kind}>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view><div id="talk"></div></main>
<script>
(function(){
  window.asked=[];window.reads=0;
  window.host=function(name,count,wait){
    var rows=[];for(var i=1;i<=count;i+=1)rows.push({id:'p'+i,revision:name,actions:['delete'],title:name+' '+i});
    return {version:'${version}',capabilities:['row-actions','bulk-under-filter'],
      describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},
      raise:function(intent,p){
        if(intent!=='query.change'){window.asked.push({host:name,intent:intent,payload:JSON.parse(JSON.stringify(p||{}))});return Promise.resolve({answer:'applied'})}
        window.reads+=1;
        var q=p.query,size=Number(q.per_page)||10,page=Number(q.page)||1,found=rows.filter(function(row){return !q.search||row.title.indexOf(q.search)>=0});
        var answer={answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],total:found.length,total_exact:true,
          records:JSON.parse(JSON.stringify(found.slice((page-1)*size,page*size))),
          echo:{filters_chosen:[],filters:{},search:q.search||'',sort:[],page:page,per_page:size}}};
        return new Promise(function(done){setTimeout(function(){done(answer)},wait||0)})}}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(window.host('Страница',22))});
})();
</script>`;

// The lists of 5 to 7: `knows` says whether the new list has the field of the filter.
const turned = ({turn, knows}) => `<main><sf-view id="v" aria-label="Заявки" heading="Заявки" head="list" collection="first" size="1/2" layout="${turn === 'board' ? 'board' : 'table'}">
  <sf-view-${turn === 'board' ? 'board' : 'table'} id="own" slot="content" aria-label="Заявки"></sf-view-${turn === 'board' ? 'board' : 'table'}>
</sf-view></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'В работе'}];
  var STATUS={key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},CITY={key:'city',label:'Город',propertyType:'string'};
  var COLS=[{key:'title',label:'Название',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST,editable:true},{key:'city',label:'Город'}];
  var FILTER=${JSON.stringify(turn === 'filter')};
  window.asked=[];window.reads=[];
  window.list=function(name,wait,takes){
    var rows=[1,2,3,4].map(function(i){return {id:'p'+i,revision:name,actions:['delete'],title:name+' '+i,status:ST[i%2].value,city:'Город '+i}}),first=true;
    return {version:'1.18.0',capabilities:['row-actions','inline-edit'],
      describe:function(){return {fields:takes?[STATUS,CITY]:[CITY],layouts:['table','board'],permissions:{}}},
      raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
        if(intent!=='query.change'){window.asked.push({list:name,intent:intent,payload:p});return Promise.resolve({answer:'applied'})}
        var q=p.query||{},own=name==='Страница';window.reads.push({list:name,filters:q.filters||{}});
        var filters=own&&first&&FILTER?{status:{operator:'in',values:['new']}}:q.filters||{};
        var chosen=own&&first&&FILTER?['status']:q.filters_chosen||[];first=false;
        var answer=!own&&filters.status?{answer:'refused',reason:'filter_field_invalid',message:'Поле «Состояние» недоступно в фильтре',sequence:p.sequence}
          :{answer:'applied',sequence:p.sequence,data:{columns:COLS,records:rows,total:4,total_exact:true,
            lanes:q.window&&q.window.lanes!==undefined?ST.map(function(one){var got=rows.filter(function(row){return row.status===one.value});return {value:one.value,label:one.label,records:got,total:got.length}}):undefined,
            view_config:{layouts:{board:{lane_field:'status',card_fields:['city']}}},
            echo:{filters_chosen:chosen,filters:filters,search:q.search||'',sort:q.sort||[],page:1,per_page:20}}};
        return new Promise(function(done){setTimeout(function(){done(answer)},wait)})}}};
  window.turn=function(wait){var view=document.getElementById('v');view.setAttribute('collection','second');view.setHostPort(window.list('Заказ',wait,${Boolean(knows)}))};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(window.list('Страница',0,true))});
})();
</script>`;
const body = (scene) => (scene.turn ? turned(scene) : marked(scene));

const scenes = [];
for (const kind of ['table', 'cards']) for (const version of ['1.19.0', '1.20.0']) for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 3, kind, version, name: `${kind}, host ${version}`});
for (const turn of [{turn: 'filter', knows: true, name: 'a refused filter, by its field'}, {turn: 'filter', knows: false, name: 'a refused filter, by «Очистить»'}, {turn: 'menu', knows: true, name: 'a row menu during the load'}, {turn: 'board', knows: true, name: 'a board put aside'}]) {
  for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 3, ...turn});
}

async function turns({page, scene, phone, want, press}) {
  const text = (title) => page.locator('#v').getByText(title, {exact: true}).filter({visible: true}).first();
  const pause = (ms) => page.waitForTimeout(ms);
  const asked = () => page.evaluate(() => window.asked);
  const state = () => page.locator('#v').getAttribute('data-state');
  await text('Страница 1').waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await pause(500);
  if (scene.turn === 'filter') {
    const chip = page.locator('#v .sf-view-head-fields :is(button[data-field="status"], [data-field="status"] button)').filter({visible: true});
    want(await chip.count() === 1, 'the filter is set to begin with', await chip.count());
    await page.evaluate(() => window.turn(300));
    await page.waitForFunction(() => document.getElementById('v').getAttribute('data-state') === 'error');
    await pause(400);
    want(await text('Страница 1').count() === 0, 'no old row stands under the refusal');
    want(await page.locator('#v .sf-view-head-fields').evaluate((node) => !node.closest('[inert]')), 'the fields take presses after the refusal');
    if (scene.knows) {
      await press(chip);
      const reset = page.getByRole('button', {name: 'Сбросить', exact: true}).filter({visible: true});
      await reset.first().waitFor();
      await pause(400);
      await press(reset);
    } else await press(page.locator('#v .sf-view-head').getByRole('button', {name: 'Очистить', exact: true}).filter({visible: true}));
    await text('Заказ 1').waitFor();
    await pause(1200);
    const reads = await page.evaluate(() => window.reads.filter((one) => one.list === 'Заказ'));
    want(reads.length === 2 && !reads.at(-1).filters.status, 'one more read, without the filter', reads);
    want(await page.locator('#v [inert]').count() === 0, 'the new list takes presses');
    const focus = await page.evaluate(() => { const at = document.activeElement; return {on: at === document.body ? 'body' : at?.closest('[data-field]')?.getAttribute('data-field') ?? (at?.closest('.sf-view-head-filter, .sf-view-head-filter-icon') ? 'filter' : at?.outerHTML.slice(0, 160)), field: Boolean(document.querySelector('#v .sf-view-head-fields [data-field="status"]'))}; });
    want(focus.on === (focus.field ? 'status' : 'filter'), 'the focus is on the field, or on the filter button', focus);
    // The keyboard goes on from there.
    await page.keyboard.press('Enter');
    await pause(600);
    want(await page.locator('[role="dialog"], [data-sf-drawer-panel], .sf-view-head-panel').filter({visible: true}).count() > 0, 'Enter opens the window of that button');
    want((await asked()).length === 0, 'nothing but reads is sent', await asked());
    return;
  }
  if (scene.turn === 'menu') {
    const row = page.locator('#v sf-view-table :is(tbody tr, li)[data-row-id="p1"]').filter({visible: true}).first();
    const items = page.locator('.sf-context-menu-item').filter({visible: true});
    const place = await row.locator('[data-sf-row-menu]').filter({visible: true}).first().boundingBox();
    await page.evaluate(() => window.turn(2500));
    await pause(500);
    want(await state() === 'loading' && await text('Страница 1').count() === 1, 'the old rows stand while the new list loads', await state());
    const [x, y] = [place.x + place.width / 2, place.y + place.height / 2];
    if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    await pause(500);
    want(await items.count() === 0, 'a press on an old row opens no menu', await items.count());
    await page.evaluate(() => { const menu = [...document.querySelectorAll('#v sf-view-table [data-row-id="p1"] [data-sf-row-menu]')].find((one) => one.getClientRects().length); (menu?.matches('button') ? menu : menu?.querySelector('button') ?? menu)?.click(); });
    await pause(400);
    const opened = await items.count();
    want(opened > 0, 'the script opens the menu of the old row (else the next check says nothing)', opened);
    await text('Заказ 1').waitFor();
    await pause(500);
    want(await items.count() === 0, 'the menu goes with the first answer of the new list', await items.count());
    const remove = items.filter({hasText: 'Удалить'});
    if (await remove.count()) { await press(remove); await pause(500); }
    want((await asked()).length === 0, 'nothing is sent for the old row', await asked());
    await press(row.locator('[data-sf-row-menu]').filter({visible: true}));
    await pause(500);
    want(await items.count() > 0, 'the menu of the new row opens');
    return;
  }
  const card = page.locator('#own .sf-view-board__card[data-id="p2"]');
  await page.evaluate(() => { window.turn(900); });
  await pause(200);
  await page.evaluate(() => document.getElementById('v').setAttribute('layout', 'table'));
  await text('Заказ 1').waitFor();
  want(await page.locator('#own').getAttribute('slot') === 'sf-view-parked', 'the board of the page is put aside', await page.locator('#own').getAttribute('slot'));
  await pause(400);
  await page.evaluate(() => document.getElementById('v').setAttribute('layout', 'board'));
  await card.filter({visible: true}).waitFor();
  await pause(600);
  want(await page.locator('#v [inert]').count() === 0, 'the board put back takes presses');
  if (phone) {
    // A phone shows one lane: its way is the card's menu. The pick is in no check here.
    await press(card.locator('.sf-view-board__menu'));
    await press(page.getByText('Переместить в', {exact: true}).filter({visible: true}));
    await press(page.getByText('В работе', {exact: true}).filter({visible: true}).last());
  } else {
    const from = await card.boundingBox();
    const to = await page.locator('#own .sf-view-board__card[data-id="p1"]').boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height - 6);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 12, from.y + from.height, {steps: 4});
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {steps: 15});
    await pause(200);
    await page.mouse.up();
  }
  await pause(600);
  const sent = await asked();
  want(sent.length === 1 && sent[0].list === 'Заказ' && sent[0].intent === 'record.set' && sent[0].payload.record_id === 'p2' && sent[0].payload.value === 'work' && sent[0].payload.revision === 'Заказ', 'the card moved goes to the new list, with its revision', sent);
}

await probe({ok: 'VIEW_ANOTHER_LIST_OK', body, scenes, steps: async (stand) => {
  const {page, scene, want, press} = stand;
  if (scene.turn) return turns(stand);
  const {kind, version} = scene;
  const records = page.locator(kind === 'cards' ? '#v .sf-view-cards__card' : '#v sf-view-table :is(tbody tr, li)[data-row-id]').filter({visible: true});
  const named = (title) => records.filter({has: page.getByText(title, {exact: true})}).first();
  const shown = async (title) => { await named(title).waitFor(); await page.waitForTimeout(500); };
  const mark = async (title) => {
    await press(named(title).locator(kind === 'cards' ? 'label.sf-checkbox' : ':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox'));
    await page.waitForTimeout(300);
  };
  const bar = () => page.evaluate(() => { const one = document.querySelector('#v sf-bulk-actions'); return {count: Number(one?.getAttribute('count') ?? 0), total: one?.getAttribute('total') ?? null}; });
  const asked = () => page.evaluate(() => window.asked);
  const search = async (text) => {
    const input = page.locator('#v [data-search] input').filter({visible: true});
    const toggle = page.locator('#v button[data-zone-toggle], #v [data-zone-toggle] button').filter({visible: true});
    if (!await input.count() && await toggle.count()) { await press(toggle); await page.waitForTimeout(500); }
    await input.first().fill(text);
    await page.waitForTimeout(1200);
  };
  await records.first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);

  // 1. under a search: 2, 20, 21 and 22 of the 22.
  await mark('Страница 2');
  want((await bar()).total === '22', 'without a search it is offered for all 22', await bar());
  await search('Страница 2');
  await shown('Страница 2');
  if (!(await bar()).count) await mark('Страница 2');
  const reads = version === '1.20.0';
  const under = await bar();
  want(under.total === (reads ? '4' : null), 'under a search: the number found, or no offer', under);
  const answer = await page.evaluate(() => document.getElementById('v').applyUnderFilter('archive', 4));
  let sent = await asked();
  if (reads) want(sent.length === 1 && sent[0].payload.search === 'Страница 2' && sent[0].payload.confirmed_total === 4, 'the search goes with the number', sent);
  else want(sent.length === 0 && answer.answer === 'unavailable', 'nothing is sent without the search', {sent, answer});
  await search('');
  await shown('Страница 1');
  if (!(await bar()).count) await mark('Страница 1');
  want((await bar()).total === '22', 'the search cleared: offered again', await bar());

  // 3. the same list, read again.
  const marked = (await bar()).count;
  await page.evaluate(() => document.getElementById('v').refresh());
  await page.waitForTimeout(600);
  want((await bar()).count === marked, 'read again, the same list keeps its marks', await bar());
  await page.evaluate(() => document.getElementById('v').setHostPort(window.host('Страница', 22)));
  await page.waitForTimeout(600);
  want((await bar()).count === marked, 'a new host object for the same collection keeps them too', await bar());

  // 2. another list, with the row's menu open where the table has one.
  await page.evaluate(() => { window.asked = []; });
  const menu = named('Страница 1').locator('[data-sf-row-menu]').filter({visible: true});
  const items = page.locator('.sf-context-menu-item').filter({visible: true});
  if (await menu.count()) { await press(menu); await page.waitForTimeout(500); want(await items.count() > 0, 'the menu of the row is open'); }
  await page.evaluate(() => { const view = document.getElementById('v'); view.setAttribute('collection', 'orders'); view.setHostPort(window.host('Заказ', 30, 900)); });
  await page.waitForTimeout(400);
  want(await items.count() === 0, 'the menu of the row before closes', await items.count());
  want((await bar()).count === 0, 'its marks go before the new list answers', await bar());
  const held = await page.evaluate(() => { const row = document.querySelector('#v .sf-view-cards__card, #v sf-view-table [data-row-id]'); return [Boolean(row?.closest('[inert]')), Boolean(document.querySelector('#v [data-filter-group][inert], #v .sf-view-head-filter-icon[inert]'))]; });
  want(held.every(Boolean), 'the old rows and the saved filters take no press while the new list loads', held);
  await shown('Заказ 1');
  want(await page.locator('#v [inert]').count() === 0, 'the new list takes presses', await page.locator('#v [inert]').count());
  want((await bar()).count === 0, 'no record of the new list is marked', await bar());
  sent = await asked();
  want(sent.length === 0, 'the new host is asked for nothing', sent);
  await mark('Заказ 1');
  want((await bar()).count === 1, 'the new list is marked as any', await bar());

  // 4. a block that asks.
  await page.evaluate(async () => {
    await window.SF?.Loader?.ensure?.(['sf-view-flow']);
    await customElements.whenDefined('sf-view-flow');
    const flow = document.createElement('sf-view-flow');
    for (const [name, value] of Object.entries({id: 'f', mode: 'edit', 'block-id': 'trip-1', heading: 'Поездка'})) flow.setAttribute(name, value);
    flow.fields = [{key: 'city', label: 'Город', propertyType: 'string', value: 'Москва'}];
    document.getElementById('talk').append(flow);
  });
  const city = page.locator('#f input').filter({visible: true}).first();
  await city.waitFor();
  await city.fill('Казань');
  await page.evaluate(() => {
    const flow = document.getElementById('f');
    flow.setAttribute('block-id', 'trip-2');
    flow.fields = [{key: 'city', label: 'Город', propertyType: 'string', value: 'Сочи'}];
  });
  await page.waitForTimeout(500);
  const next = await page.evaluate(() => ({...document.getElementById('f').values}));
  want(await city.inputValue() === 'Сочи' && next.city === 'Сочи', 'the next block shows and holds its own value', {shown: await city.inputValue(), next});
}});
