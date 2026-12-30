#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. sf-view-cards 1.7.5. Real presses on «⋯» of the cards at 1440 and 390:
// 1. a record that allows «В архив» alone is offered it and not «Удалить»;
// 2. one that allows neither is offered «Открыть» and the choice, with no line under them;
// 3. the action pressed goes to the host once, for that record, and nothing is refused.
import {probe} from '../fixtures/probe-stand.mjs';

const body = `<main><sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" layout="cards">
  <sf-view-cards slot="content" aria-label="Заказы"></sf-view-cards>
</sf-view></main>
<script>
(function(){
  var rows=[['Заказ 1',['view','archive']],['Заказ 2',['view']],['Заказ 3',[]],['Заказ 4',['archive','delete']]].map(function(one,i){return {id:'o'+(i+1),revision:1,title:one[0],actions:one[1]}});
  window.asked=[];
  var port={version:'1.19.0',capabilities:['row-actions'],describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},
    raise:function(intent,p){
      if(intent!=='query.change'){window.asked.push({intent:intent,action:p.action_id,ids:p.record_ids});return Promise.resolve({answer:'applied'})}
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],records:JSON.parse(JSON.stringify(rows)),total:4,total_exact:true,
        echo:{filters_chosen:[],filters:{},filters_rejected:[],search:'',sort:[],page:1,per_page:20}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'},{id:'delete',label:'Удалить',icon:'delete'}];view.setHostPort(port)});
})();
</script>`;

const scenes = [1440, 390].map((width) => ({width, theme: 'light', loads: 3}));

async function steps({page, want, press}) {
  const card = (id) => page.locator(`#v .sf-view-cards__card[data-id="${id}"]`);
  const rows = page.locator('.sf-context-menu-item').filter({visible: true});
  const open = async (id) => {
    await press(card(id).locator('[data-menu] button, button[data-menu]').first());
    await rows.first().waitFor();
    await page.waitForTimeout(400);
    return (await rows.locator('.sf-context-menu-item-label').allTextContents()).map((words) => words.trim());
  };
  const shut = async () => { await page.keyboard.press('Escape'); await rows.first().waitFor({state: 'hidden'}); await page.waitForTimeout(300); };
  await card('o1').waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  for (const [id, archive, erase] of [['o1', true, false], ['o2', false, false], ['o3', false, false], ['o4', true, true]]) {
    const words = await open(id);
    want(words.includes('В архив') === archive && words.includes('Удалить') === erase, `${id}: not the actions of its record`, words);
    want(words.length === 2 + Number(archive) + Number(erase), `${id}: what the card does itself is not there once`, words);
    if (!archive && !erase) want(await page.locator('[role="menu"] [role="separator"]').filter({visible: true}).count() === 0, `${id}: a line under nothing`);
    await shut();
  }
  await open('o1');
  await press(rows.filter({hasText: 'В архив'}).first());
  await page.waitForTimeout(600);
  const asked = (await page.evaluate(() => window.asked)).filter((one) => one.intent === 'record.mutate');
  want(asked.length === 1 && asked[0].action === 'archive' && String(asked[0].ids) === 'o1', 'the action went out once, for its record', asked);
}

await probe({ok: 'VIEW_CARD_MENU_ACTIONS_OK', body, steps, scenes, engines: ['chromium', 'webkit']});
