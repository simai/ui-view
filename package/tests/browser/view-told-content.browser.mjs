#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A saved view or filter changed elsewhere, told of, and changed once more
// (sf-view 1.56.7): the press after the notice writes over what the person was
// told of and never over what came after it. By real presses in the list head,
// a view and a filter, over four hosts: one that names its revision in the
// conflict, one that names none, one that keeps no revisions, and one that gives
// a changed one the same revision.
// - again: opened, a field taken off, changed elsewhere, «Сохранить»: told, the
//   other's contents stay; changed elsewhere twice more, the list asked again
//   (a search) before the press: told of each, the other's contents stay; then
//   the person's own is saved within two presses;
// - once: changed elsewhere once: told, and the next press saves it (after a
//   conflict that named nothing, the one after it), the list asked again or not;
//   the rows on screen are the same elements, and no page is asked anew for it.
// On 1.29.1 it has to be red on «again» of the hosts mute, none and still, and
// on «once» of mute, where a filter cannot be saved at all; green on named.
import {probe} from '../fixtures/probe-stand.mjs';

const HOSTS = {named: {}, mute: {mute: true}, none: {none: true}, still: {still: true}};
const body = ({kind, host}) => `<main>
<sf-view id="v" aria-label="Сотрудники" heading="Сотрудники" head="list" collection="people" size="1/2">
  <sf-view-table slot="content" aria-label="Сотрудники"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="8" page-sizes="8,16"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var KIND=${JSON.stringify(kind)},HOST=${JSON.stringify(HOSTS[host])};
  var copy=function(value){return JSON.parse(JSON.stringify(value))};
  var ST=['new','work','second','third','fourth'].map(function(value){return {value:value,label:value}});
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var COLS=[{key:'title',label:'Сотрудник',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:ST},{key:'city',label:'Город'}];
  var ROWS=[1,2,3,4].map(function(i){return {id:'p'+i,revision:'1',actions:['view'],title:'Сотрудник '+i,status:'new',city:'Город '+i}});
  var first=HOST.none?null:1;
  var filters=[{id:'f',name:'Новые',kind:'own',revision:first,fields:['status','city'],filters:{status:{operator:'in',values:['new']}}}];
  var views=[{key:'all',label:'Все',level:'personal',revision:first,settings:{},layout:{columns:COLS}},
    {key:'pay',label:'Зарплаты',level:'personal',revision:first,settings:{filter_fields:['status','city']},layout:{columns:COLS}}];
  var item=KIND==='view'?views[1]:filters[0];
  window.sent=[];window.applied=0;
  // Another person: other contents, and another revision where the host has one.
  window.other=function(word){
    if(KIND==='view')item.settings={filter_fields:['status','city',word]};
    else item.filters={status:{operator:'in',values:[word]}};
    if(!HOST.none&&!HOST.still)item.revision+=1;
    return window.holds()};
  window.holds=function(){return JSON.stringify(KIND==='view'?item.settings:{fields:item.fields,filters:item.filters})};
  var write=function(patch,revision){
    if(!HOST.none&&revision!=null&&revision!==item.revision)return Object.assign({answer:'conflict'},HOST.mute?{}:{current_revision:item.revision});
    Object.assign(item,copy(patch));if(!HOST.none)item.revision+=1;window.applied+=1;
    return {answer:'applied',data:{saved_views:copy(views),saved_filters:copy(filters)}}};
  var port={version:'1.18.0',capabilities:['row-actions','saved-views','saved-filters'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=p||{};window.sent.push({intent:intent,payload:copy(p)});
      if(intent==='view.save')return Promise.resolve(write({settings:p.settings||{}},p.revision));
      if(intent==='filter.update')return Promise.resolve(write({fields:p.fields,filters:p.filters},p.revision));
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query||{};
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:4,saved_views:copy(views),saved_filters:copy(filters),
        echo:{filters_chosen:q.filters_chosen||[],filters:q.filters||{},search:q.search||'',sort:q.sort||[],page:1,per_page:8}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v'),table=view.querySelector('sf-view-table');
    if(table.setFilterFields)table.setFilterFields(FIELDS);
    view.addEventListener('sf-view-answer',function(event){if(event.detail.answer==='conflict')window.told=(window.told||0)+1});
    view.setHostPort(port)});
})();
</script>`;

const PAGES = [{width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 1},
  {width: 390, theme: 'light', loads: 3}, {width: 390, theme: 'dark', loads: 1}];
const scenes = [];
for (const kind of ['view', 'filter']) for (const host of Object.keys(HOSTS)) for (const page of PAGES) scenes.push({...page, kind, host, name: `${kind}, ${host}`});

await probe({ok: 'VIEW_TOLD_CONTENT_OK', body, scenes, steps: async ({page, scene, phone, want, press}) => {
  const {kind, host} = scene;
  // Without a revision of its own the change is seen only by the list asked again.
  const blind = host === 'none' || host === 'still';
  const seen = (selector) => page.locator(selector).filter({visible: true});
  const toasts = seen('.sf-notifications .sf-toast');
  const holds = () => page.evaluate(() => window.holds());
  const other = (word) => page.evaluate((one) => window.other(one), word);
  const applied = () => page.evaluate(() => window.applied);
  const told = () => page.evaluate(() => window.told ?? 0);
  // The notice stands over a phone's head: read, then closed as a person does.
  const close = async () => {
    for (let at = 0; at < 6 && await toasts.count(); at += 1) { await press(toasts.first().locator('.sf-button-close, button').last()); await page.waitForTimeout(400); }
  };
  const zone = async () => { if (!await seen('#v [data-zone]').count()) { await press(seen('#v button[data-zone-toggle], #v [data-zone-toggle] button')); await page.waitForTimeout(500); } };
  const save = async () => {
    await zone();
    const button = kind === 'view' ? seen('#v .sf-view-head-changed button').first() : page.locator('#v .sf-view-head').getByRole('button', {name: 'Сохранить', exact: true}).first();
    if (!await button.count()) { want(false, 'no «Сохранить» to press', await page.evaluate(() => window.sent.at(-1))); return ''; }
    await press(button);
    await page.waitForTimeout(700);
    const said = (await toasts.allInnerTexts()).join(' ');
    await close();
    return said;
  };
  // The list asked again by a person: another word in the search.
  let words = 0;
  const ask = async () => {
    await zone();
    const before = await page.evaluate(() => window.sent.filter((one) => one.intent === 'query.change').length);
    await seen('#v [data-search] input').first().fill(['сот', 'сотр', 'сотру', 'сотруд'][words % 4]);
    words += 1;
    await page.waitForFunction((count) => window.sent.filter((one) => one.intent === 'query.change').length > count, before);
    await page.waitForTimeout(500);
  };
  // The saved one opened and the person's own change made in it: «Город» taken off.
  const open = async () => {
    // The same address again is a reload, which opens the list as it was left
    // (history.state), over a host that has begun anew: each part begins afresh.
    await page.goto('about:blank');
    await page.goto('http://probe.test/');
    words = 0;
    await page.waitForFunction(() => document.querySelectorAll('#v sf-view-table [data-row-id]').length > 0, null, {timeout: 20000});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await zone();
    if (kind === 'view') {
      await press(seen('#v .sf-view-head-views button'));
      await page.waitForTimeout(500);
      await press(page.getByRole('menuitem', {name: 'Зарплаты'}).or(page.getByRole('menuitemradio', {name: 'Зарплаты'})).filter({visible: true}));
    } else {
      await press(seen(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button'));
      const panel = seen('.sf-view-head-panel[data-kind="filter"]');
      await panel.first().waitFor();
      await page.waitForTimeout(400);
      await press(panel.getByText('Новые', {exact: true}));
      await page.waitForTimeout(700);
      for (let at = 0; at < 3 && await panel.count(); at += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    }
    await page.waitForTimeout(700);
    await zone();
    await press(seen('#v .sf-view-head [data-unchoose="city"] button, #v .sf-view-head button[data-unchoose="city"]'));
    await page.waitForTimeout(700);
  };
  // One press that has to tell and to leave the other's contents where they are.
  const tells = async (what, contents) => {
    const before = [await applied(), await told()];
    const said = await save();
    want(await holds() === contents && await applied() === before[0], `${what}: the other's change is written over`, await holds());
    want(await told() === before[1] + 1 && /Данные изменились/u.test(said), `${what}: the person is told once`, {said, told: await told() - before[1]});
  };
  const mine = async () => { const now = JSON.parse(await holds()); return !(kind === 'view' ? now.filter_fields : now.fields).includes('city'); };

  await open();
  for (const [at, word] of ['second', 'third', 'fourth'].entries()) {
    const contents = await other(word);
    if (at || blind) await ask();
    await tells(`again, ${word}`, contents);
  }
  let presses = 0;
  while (!await mine() && presses < 4) { await save(); presses += 1; }
  want(await mine() && presses <= 2, 'again: then the person\'s own is saved within two presses', {presses, holds: await holds()});

  for (const again of [false, true]) {
    const what = `once${again ? ', asked again' : ''}`;
    await open();
    const contents = await other('second');
    if (blind) await ask();
    await page.evaluate(() => { window.rows = [...document.querySelectorAll('#v sf-view-table [data-row-id]')]; });
    await tells(what, contents);
    want(await page.evaluate(() => window.rows.length > 0 && window.rows.every((one) => one.isConnected)), `${what}: the rows on screen stay`);
    if (again) await ask();
    // What the list brought after a conflict that named nothing is told of first.
    if (host === 'mute') await tells(`${what}, what the list brought`, contents);
    const said = await save();
    want(await mine() && await applied() === 1, `${what}: the press after it saves`, await holds());
    want(!/Данные изменились/u.test(said), `${what}: and tells nothing more`, said);
  }
}});
