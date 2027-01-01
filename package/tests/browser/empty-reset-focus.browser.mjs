#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. sf-view 1.57.22, sf-view-table 1.46.32. A search that finds nothing, typed
// for real, then the reset of the empty state by a real key, at 1440 and 390, in the table
// and in the cards under a list head and in a table with its own toolbar:
// 1. the list comes back, and the focus is on «Фильтр», or on the search where the list
//    offers no filter, and not on the page;
// 2. a person who puts the focus elsewhere while the list is read keeps it there.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({kind, head, filter}) => `<main><button id="own">Своя кнопка</button>
<sf-view id="v" aria-label="Заказы" heading="Заказы" ${head ? 'head="list"' : ''} collection="orders" size="1/2" layout="${kind}">
  <sf-view-${kind} id="own-kind" slot="content" aria-label="Заказы"></sf-view-${kind}>
</sf-view></main>
<script>
(function(){
  var FIELDS=${filter} ? [{key:'city',label:'Город',propertyType:'string',filter:{control:'text'}}] : [];
  var rows=[1,2,3].map(function(i){return {id:'o'+i,revision:1,actions:['view'],title:'Заказ '+i,city:'Город '+i}});
  window.reads=[];
  var port={version:'1.19.0',capabilities:['row-actions'],
    describe:function(){return {fields:FIELDS,layouts:['table','cards'],permissions:{}}},
    raise:function(intent,p){
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query,found=rows.filter(function(row){return !q.search||row.title.indexOf(q.search)>=0});
      window.reads.push(q.search||'');
      var answer={answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'},{key:'city',label:'Город'}],records:found,total:found.length,total_exact:true,
        echo:{filters_chosen:[],filters:{},filters_rejected:[],search:q.search||'',sort:[],page:1,per_page:20}}};
      return new Promise(function(done){setTimeout(function(){done(answer)},400)})}};
  Promise.all(['sf-view','sf-view-${kind}'].map(function(name){return customElements.whenDefined(name)})).then(function(){
    ${head || !filter ? '' : "document.getElementById('own-kind').setFilterFields(FIELDS);"}
    document.getElementById('v').setHostPort(port)});
})();
</script>`;

const scenes = [];
for (const place of [{kind: 'table', head: true}, {kind: 'cards', head: true}, {kind: 'table', head: false}]) for (const filter of [true, false]) for (const goes of filter ? [false, true] : [false]) {
  for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 3, ...place, filter, goes, name: `${place.kind}, ${place.head ? 'list head' : 'own toolbar'}, ${filter ? 'a filter' : 'no filter'}${goes ? ', the person goes on' : ''}`});
}

async function steps({page, scene, want}) {
  const text = (words) => page.locator('#v').getByText(words, {exact: true}).filter({visible: true}).first();
  await text('Заказ 1').waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const search = page.locator('#v input:visible').first();
  await search.click();
  await page.keyboard.type('zz', {delay: 40});
  const reset = page.locator('#v sf-empty-state button').filter({visible: true}).first();
  await reset.waitFor();
  await page.waitForTimeout(500);
  await reset.focus();
  want(await reset.evaluate((node) => node === document.activeElement), 'the reset did not take the focus');
  await page.keyboard.press('Enter');
  if (scene.goes) await page.locator('#own').focus();
  await text('Заказ 1').waitFor();
  await page.waitForTimeout(1300);
  // A table's own toolbar keeps «Фильтр» for the saved views, also with no field to filter by.
  const offered = await page.locator('#v button').filter({visible: true}).evaluateAll((all) => all.some((node) => /Фильтр/u.test(node.getAttribute('aria-label') || node.textContent)));
  if (scene.filter) want(offered, 'the scene: «Фильтр» is on show');
  const on = await page.evaluate(() => {
    const at = document.activeElement;
    if (at.id === 'own') return 'own';
    if (at.localName === 'input') return 'search';
    return at.localName === 'button' ? (at.getAttribute('aria-label') || at.textContent).trim() : at.localName;
  });
  const right = scene.goes ? on === 'own' : offered ? /Фильтр/u.test(on) : on === 'search';
  want(right, 'the focus after the reset', on);
  want((await page.evaluate(() => window.reads)).at(-1) === '', 'the search is not emptied', await page.evaluate(() => window.reads));
}

await probe({ok: 'EMPTY_RESET_FOCUS_OK', body, steps, scenes, engines: ['chromium', 'webkit']});
