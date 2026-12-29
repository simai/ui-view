#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A personal view whose filter fields the person changed is saved (Larena,
// 2026-12-27: at 390 nothing on the page saved it), by real presses at every
// width: a field is taken off by its cross; the view toggle says the view is
// changed; the strip it opens has «Сохранить» and «Сбросить изменения», both
// inside the window; «Сбросить изменения» brings the field back and writes
// nothing; «Сохранить» sends view.save without the field, and both go.
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main>
<sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2">
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'В работе'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var VIEWS=[{key:'mine',label:'Мои',level:'personal',revision:1,settings:{layout:'table',filter_fields:['status','city']}}];
  window.sent=[];
  var port={version:'1.18.0',capabilities:['row-actions','saved-views'],
    describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){window.sent.push({intent:intent,payload:JSON.parse(JSON.stringify(p||{}))});
      if(intent==='view.save'){VIEWS=[{key:p.key,label:p.label,level:'personal',revision:VIEWS[0].revision+1,settings:p.settings,query:p.query}];return Promise.resolve({answer:'applied',data:{saved_views:VIEWS}})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query;
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{saved_views:VIEWS,columns:[{key:'title',label:'Заказ',role:'title'}],records:[{id:'o1',revision:'1',actions:['view'],title:'Заказ 1'}],total:1,
        echo:Object.assign({filters:q.filters||{},search:q.search||'',sort:[],page:1,per_page:20},q.filters_chosen?{filters_chosen:q.filters_chosen}:{})}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'VIEW_PERSONAL_FIELDS_SAVED_OK', body: BODY, steps: async ({page, scene, want, press}) => {
  const seen = (selector) => page.locator(`#v ${selector}`).filter({visible: true});
  const save = seen('.sf-view-head-changed button');
  const reset = page.locator('#v [data-view-reset]').filter({visible: true});
  const cross = page.locator('#v button[data-unchoose="city"], #v [data-unchoose="city"] button').filter({visible: true});
  await page.waitForFunction(() => document.querySelectorAll('#v [data-row-id]').length > 0, null, {timeout: 20000});
  await cross.first().waitFor({state: 'visible'});
  await page.waitForTimeout(500);
  if (!await seen('[data-zone]').count()) await press(seen('button[data-zone-toggle], #v [data-zone-toggle] button'));
  await page.waitForTimeout(400);
  want(await save.count() === 0 && await reset.count() === 0, 'nothing pressed: «Сохранить» is there');
  const drop = async () => { await cross.first().scrollIntoViewIfNeeded(); await press(cross); await page.waitForTimeout(500); };
  await drop();
  for (const [name, node] of [['«Сохранить»', save], ['«Сбросить изменения»', reset]]) {
    const box = await node.first().boundingBox().catch(() => null);
    want(box && box.x >= 0 && box.x + box.width <= scene.width, `${name} is not in the window`, box);
  }
  want(await page.locator('#v .sf-view-head-zone-toggle[badge-dot]').count() === 1, 'the view toggle has no mark of a change');
  await press(reset);
  await cross.first().waitFor({state: 'visible'});
  await page.waitForTimeout(400);
  const saves = () => page.evaluate(() => window.sent.filter((one) => one.intent === 'view.save').map((one) => one.payload.settings.filter_fields));
  want((await saves()).length === 0 && await save.count() === 0, 'the reset wrote something or left «Сохранить»', await saves());
  await drop();
  await press(save);
  await page.waitForTimeout(600);
  want(JSON.stringify(await saves()) === '[["status"]]', 'another set of fields was saved', await saves());
  want(await save.count() === 0 && await reset.count() === 0, 'saved, the buttons stay');
}});
