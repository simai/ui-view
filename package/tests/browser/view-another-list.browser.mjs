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
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({kind, version}) => `<main id="root">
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

const scenes = [];
for (const kind of ['table', 'cards']) for (const version of ['1.19.0', '1.20.0']) for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 3, kind, version, name: `${kind}, host ${version}`});

await probe({ok: 'VIEW_ANOTHER_LIST_OK', body, scenes, steps: async ({page, scene, want, press}) => {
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
