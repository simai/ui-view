#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The order of an open view (Larena, 2026-12-27; owner decision C414), by real
// presses in the list head, over a host that keeps views as they are saved:
// - nothing pressed, a condition or a search: neither «Сохранить» nor «Сбросить изменения»;
// - a sort: both are there; «Сбросить изменения» brings the view's own order
//   back with the search left, and writes nothing;
// - a sort, then «Сохранить»: view.save carries the order and no conditions,
//   the buttons go, and after a reload the list has that order and no buttons;
// - another page size: the same buttons, and back.
// The save carries the roles the host holds of the view. A system view (scenes
// "system") is never written: the button says «Сохранить как моё», asks for a
// name in its window and makes a personal view; the system one stays as it was.
// On a phone the head has no column to press: the sort goes by the table's event.
import {probe, SCENES} from '../fixtures/probe-stand.mjs';

const body = ({system}) => `<main>
<sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" preferences-key="orders" size="1/2">
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="20" page-sizes="20,50"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Заказ',role:'title',sortable:true},{key:'sum',label:'Сумма',sortable:true}];
  var ROWS=[1,2,3].map(function(i){return {id:'o'+i,revision:'1',actions:['view'],title:'Заказ '+i,sum:String(10-i)}});
  var kept=sessionStorage.getItem('views');
  var VIEWS=kept?JSON.parse(kept):[{key:'mine',label:'Мои',level:'${system ? 'system' : 'personal'}',revision:1,roles:{title:'title'},settings:{},query:{sort:[{key:'title',direction:'asc'}],per_page:20}}];
  window.sent=[];
  var port={version:'1.18.0',capabilities:['row-actions','saved-views'],
    describe:function(){return {fields:[],layouts:['table'],permissions:{}}},
    raise:function(intent,p){window.sent.push({intent:intent,payload:JSON.parse(JSON.stringify(p||{}))});
      if(intent==='view.open')return Promise.resolve({answer:'applied',data:{saved_views:VIEWS,echo:VIEWS[0].query}});
      if(intent==='view.save'){
        if(VIEWS[0].level==='system'){if(p.key==='mine')return Promise.resolve({answer:'refused',reason:'system_readonly'});VIEWS=VIEWS.concat({key:p.key,label:p.label,level:'personal',revision:1,settings:p.settings,query:p.query});return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}})}
        VIEWS=[{key:p.key,label:p.label,level:'personal',revision:VIEWS[0].revision+1,roles:p.roles,settings:p.settings,query:p.query}];sessionStorage.setItem('views',JSON.stringify(VIEWS));return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query,sort=q.sort&&q.sort.length?q.sort:VIEWS[0].query.sort;
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{saved_views:VIEWS,columns:COLS,records:ROWS,total:120,
        echo:{filters:q.filters||{},search:q.search||'',sort:sort,page:q.page||1,per_page:q.per_page||20}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'VIEW_ORDER_IS_THE_VIEWS_OK', body, scenes: [...SCENES, ...SCENES.filter(({theme}) => theme === 'light').map((scene) => ({...scene, loads: 1, name: 'system', system: true}))], steps: async ({page, scene, phone, want, press}) => {
  const seen = (selector) => page.locator(`#v ${selector}`).filter({visible: true});
  const ready = async () => {
    await page.waitForFunction(() => document.querySelectorAll('#v [data-row-id]').length > 0, null, {timeout: 20000});
    await page.waitForTimeout(500);
    if (!await seen('[data-zone]').count()) await press(seen('button[data-zone-toggle], #v [data-zone-toggle] button'));
    await page.waitForTimeout(300);
  };
  const buttons = async (count, when) => {
    await page.waitForTimeout(400);
    const got = [await seen('.sf-view-head-changed button').count(), await seen('[data-view-reset] button, #v button[data-view-reset]').count()];
    want(got.every((one) => (one > 0) === count), `${when}: «Сохранить» and «Сбросить изменения»`, got);
  };
  const order = () => page.evaluate(() => JSON.stringify(document.getElementById('v').query.sort));
  const written = () => page.evaluate(() => window.sent.filter((one) => /save/u.test(one.intent) && one.intent !== 'preferences.save'));
  const sort = async (key, direction) => {
    if (phone) await page.evaluate(([name, way]) => document.querySelector('#v sf-view-table').emitTableEvent('sort-change', {key: name, direction: way}), [key, direction]);
    else {
      const head = page.locator(`#v thead th[data-key="${key}"]`).first();
      for (let turn = 0; turn < 3 && !(await order()).includes(`"${key}","direction":"${direction}"`); turn += 1) { await head.click(); await page.waitForTimeout(400); }
    }
  };
  await ready();
  await buttons(false, 'nothing pressed');
  if (scene.system) {
    await sort('sum', 'desc');
    await buttons(true, 'a sort in a system view');
    const said = (await seen('.sf-view-head-changed button').first().textContent()).trim();
    want(said.includes('Сохранить как моё'), 'the button of a system view says something else', said);
    await press(seen('.sf-view-head-changed button'));
    const name = page.locator('[data-name] input').filter({visible: true}).first();
    await name.waitFor({state: 'visible'});
    want((await written()).length === 0, 'something is written before there is a name', await written());
    await name.fill('Моё');
    await press(page.locator('[data-act="view-save-new"] button, button[data-act="view-save-new"]').filter({visible: true}));
    await page.waitForTimeout(500);
    const made = await written();
    want(made.length === 1 && made[0].intent === 'view.save' && made[0].payload.key !== 'mine' && made[0].payload.label === 'Моё'
      && made[0].payload.query.sort?.[0]?.key === 'sum' && made[0].payload.roles?.title === 'title', 'what was made of the system view', made);
    return;
  }
  await page.locator('#v [data-search] input').first().fill('зак');
  await page.waitForTimeout(700);
  await buttons(false, 'a search');
  await sort('sum', 'desc');
  await buttons(true, 'a sort');
  await press(seen('[data-view-reset] button, #v button[data-view-reset]'));
  await buttons(false, 'brought back');
  want((await order()).includes('"title"'), 'the order of the view did not come back', await order());
  want(await page.evaluate(() => document.getElementById('v').query.search) === 'зак', 'the search is gone with the order');
  want((await written()).length === 0, 'the reset wrote something', await written());
  await sort('sum', 'desc');
  await press(seen('.sf-view-head-changed button'));
  await buttons(false, 'saved');
  const saves = await written();
  want(saves.length === 1 && saves[0].intent === 'view.save' && saves[0].payload.query.sort?.[0]?.key === 'sum' && !('search' in saves[0].payload.query) && saves[0].payload.roles?.title === 'title', 'what was saved', saves);
  await page.reload();
  await ready();
  want((await order()).includes('"sum"'), 'after a reload: another order', await order());
  await buttons(false, 'after a reload');
  await page.evaluate(() => document.getElementById('v')._setPageSize(50));
  await buttons(true, 'another page size');
  await press(seen('[data-view-reset] button, #v button[data-view-reset]'));
  await buttons(false, 'the page size brought back');
  want(await page.evaluate(() => document.getElementById('v').query.per_page) === 20, 'the page size did not come back');
}});
