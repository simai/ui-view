#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Two columns hidden one after another in view A, the first save not answered,
// and view B picked in the head by real presses (the columns by the call the
// column window makes): the head names B, and the list is loading,
// not A's rows shown as ready. The save is then answered («answers») or
// breaks off («breaks», its notice seen while the list loads): the list
// is ready, with the columns of B, and view.open went once.
import {probe, SCENES} from '../fixtures/probe-stand.mjs';

const BODY = ({name}) => `<main>
<sf-view id="v" aria-label="Сайты" heading="Сайты" head="list" collection="sites">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var NAME=${JSON.stringify(name)};
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'domain',label:'Домен'},{key:'state',label:'Состояние'},{key:'owner',label:'Владелец'}];
  var ROWS=[{id:'s1',revision:'1',actions:['view'],title:'Сайт 1',domain:'site1.test',state:'ок',owner:'Имя'}];
  var layers={A:{revision:1,columns:{}},B:{revision:1,columns:{owner:{visible:false}}}},open='A',saves=0;
  window.opens=0;
  var copy=function(value){return JSON.parse(JSON.stringify(value))};
  var data=function(key){return {columns:COLS,column_settings:{layers:{personal:copy(layers[key])},target:{kind:'saved_view',key:key,revision:layers[key].revision}},
    saved_views:['A','B'].map(function(k){return {key:k,label:'Вид '+k,level:'personal',revision:layers[k].revision,settings:{layout:'table'}}})}};
  var port={version:'1.18.0',capabilities:['row-actions','saved-views','personal-column-settings'],
    describe:function(){return {fields:COLS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){
      if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:Object.assign(data(open),{records:ROWS,total:1,echo:{sort:[],per_page:20,view:{id:open,type:'table'}}})});
      if(intent==='view.open'){window.opens++;open=p.key;return Promise.resolve({answer:'applied',data:data(open)})}
      if(intent!=='settings.save_personal')return Promise.resolve({answer:'applied'});
      var at=open,save=function(){layers[at]={revision:layers[at].revision+1,columns:p.columnSettings};return {answer:'applied',data:data(at)}};
      if(++saves>1)return new Promise(function(done){setTimeout(function(){done(save())},1500)});
      return new Promise(function(done,fail){window.finish=function(){if(NAME==='breaks')fail(new Error('network'));else done(save())}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'VIEW_OPEN_WAITS_OK', body: BODY, scenes: ['answers', 'breaks'].flatMap((name) => SCENES.map((scene) => ({...scene, name}))), steps: async ({page, scene, want, press}) => {
  const look = () => page.evaluate(() => {
    const on = document.getElementById('t').getColumns().filter((one) => one.visible !== false).map((one) => one.key);
    return {state: document.getElementById('v').getAttribute('data-state'), table: document.getElementById('t').getAttribute('data-state'), opens: window.opens,
      head: document.querySelector('#v .sf-view-head-views')?.textContent.replace(/\s+/gu, ' ').trim() ?? '',
      hidden: ['title', 'domain', 'state', 'owner'].filter((key) => !on.includes(key)).join()};
  });
  await page.locator('#t').getByText('Сайт 1').first().waitFor({state: 'visible', timeout: 20000});
  await page.waitForTimeout(600);
  await page.evaluate(() => { for (const key of ['domain', 'state']) document.getElementById('t').patchColumnSettings(key, {visible: false}); });
  await page.waitForTimeout(200);
  const views = page.locator('#v .sf-view-head-views button').filter({visible: true});
  if (!await views.count()) await press(page.locator('#v sf-button-icon.sf-view-head-zone-toggle button').filter({visible: true}));
  await press(views);
  await press(page.locator('[role^=menuitem]', {hasText: 'Вид B'}).filter({visible: true}));
  await page.waitForTimeout(1200);
  const held = await look();
  want(held.state === 'loading' && held.table === 'loading' && held.opens === 0 && held.head.includes('Вид B'), 'the list is not loading while the view waits', held);
  await page.evaluate(() => window.finish());
  await page.waitForTimeout(500);
  if (scene.name === 'breaks') {
    const said = await page.evaluate(() => [...document.querySelectorAll('.sf-notify, sf-notification, [data-sf-notify], .sf-alert')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()).join(' '));
    want(said.includes('Столбцы не сохранены.'), 'the notice of the save is not seen', said);
  }
  want((await look()).state === 'loading', 'the loading ended before the second save', await look());
  await page.waitForTimeout(2200);
  const now = await look();
  want(now.state === 'populated' && now.hidden === 'owner' && now.opens === 1 && now.head.includes('Вид B'), 'view B is not there', now);
}});
