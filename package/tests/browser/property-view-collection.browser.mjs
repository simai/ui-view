#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The page turns the card to the same number in another collection (sf-view-properties
// 1.47.13 and 1.47.33), by real typing, in an edit of the whole card and of a group:
// - `collection` alone and `collection` with `record-id` in one go: one read, of the new pair;
// - the values and the fields on screen are the new record's, what was typed is gone;
// - a save on its way at the turn is answered after it: nothing of it is drawn, and the text
//   typed in the new record since stays; the next save is of the new collection, with it alone.
// Chromium, Firefox and WebKit; ENGINE=<name> runs one.
import {probe} from '../fixtures/probe-stand.mjs';

const SCENES = [];
for (const mode of ['edit', 'group']) for (const both of [false, true]) SCENES.push({name: `${mode}, ${both ? 'both in one go' : 'the collection alone'}`, mode, both, width: 1440, theme: 'light', loads: 1});
const body = ({mode}) => `<main><sf-view-properties id="c" aria-label="Запись" collection="orders" record-id="r1" ${mode === 'edit' ? 'mode="edit"' : 'edit="group"'} style="display:block"></sf-view-properties></main>
<script>
(function(){
  window.sent=[];window.held=[];
  var record=function(p){var c=p.collection,own=c==='orders'?'total':'price';return {record_id:p.record_id,collection:c,revision:c+'1',actions:['record.edit'],sections:[{key:'s',label:'Основное',groups:[{key:'g',label:'Группа',columns:1,fields:[
    {key:'name',label:'Название',propertyType:'string',value:c+' '+p.record_id},{key:own,label:own,propertyType:'string',value:own}]}]}]}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.18.0',capabilities:[],raise:function(intent,p){
    p=JSON.parse(JSON.stringify(p||{}));window.sent.push({intent:intent,id:p.record_id,collection:p.collection,values:p.values});
    var answer={answer:'applied',record:record(p),revision:p.collection+'2'};
    if(!/save/.test(intent))return new Promise(function(done){setTimeout(function(){done(answer)},300)});
    return new Promise(function(done){window.held.push(function(){done(answer)})})}})});
})();
</script>`;

await probe({ok: 'PROPERTY_VIEW_COLLECTION_OK', body, scenes: SCENES, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want, press}) => {
  const shown = (selector) => page.locator(selector).filter({visible: true});
  const name = () => shown('#c :is([data-field="name"], [data-key="name"]) input').last();
  const save = () => shown('#c :is([data-action="save"], .sf-form-submit button)').first();
  const open = async () => { if (scene.mode === 'group') { await press(shown('#c [data-group="g"] [data-action="edit"]')); await page.waitForTimeout(600); } };
  const type = async (text) => { await press(name()); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text, {delay: 30}); };
  const id = scene.both ? 'r2' : 'r1';
  await shown('#c').getByText(scene.mode === 'group' ? 'orders r1' : 'Название').first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await open();
  await type('Набрано в заказе');
  await press(save());
  await page.waitForFunction(() => window.held.length === 1);
  await page.evaluate((both) => { const card = document.getElementById('c'); window.sent.length = 0; card.setAttribute('collection', 'products'); if (both) card.setAttribute('record-id', 'r2'); }, scene.both);
  await page.waitForTimeout(900);
  const reads = await page.evaluate(() => window.sent.map((one) => [one.intent, one.id, one.collection].join(' ')));
  want(reads.length === 1 && reads[0] === `record.load ${id} products`, 'the turn: not one read of the new record', reads);
  await open();
  want(await name().inputValue() === `products ${id}`, 'the turn: the value is not of the new record', await name().inputValue());
  const keys = await page.evaluate(() => [...document.querySelectorAll('#c [data-field], #c [data-key]')].map((node) => node.dataset.field ?? node.dataset.key));
  want(keys.includes('price') && !keys.includes('total'), 'the turn: the fields are not of the new collection', keys);
  await type('Набрано в товаре');
  await page.evaluate(() => window.held.shift()());
  await page.waitForTimeout(700);
  want(await name().count() === 1 && await name().inputValue() === 'Набрано в товаре', 'the late answer: the text typed since is gone or the edit is shut', await name().count());
  await press(save());
  await page.waitForFunction(() => window.held.length === 1, null, {timeout: 4000}).catch(() => null);
  const saved = await page.evaluate(() => window.sent.filter((one) => /save/.test(one.intent)));
  want(saved.length === 1 && saved[0].collection === 'products' && saved[0].id === id && JSON.stringify(saved[0].values) === '{"name":"Набрано в товаре"}', 'the save is not of the new record, or carries more', saved);
}});
