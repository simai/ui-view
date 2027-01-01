#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The page asks for the save (the public action save-group: a hot key of its own) while the
// person stands in a box and has not left it (sf-view-properties 1.47.42, desk N1). Real
// typing, in an edit, a group and a create. What has to hold:
// - a whole text or date goes with the save, once, the focus stays until the answer;
// - a half typed date holds the save: nothing is sent, the edit is open with the text and the
//   words of the field; typed to the end and asked for again, it goes.
// Chromium, Firefox and WebKit; ENGINE=<name> runs one. NOT RUN YET (2026-12-30).
import {probe} from '../fixtures/probe-stand.mjs';

const TEXTS = {'a text': {key: 'note', typed: 'Новое', sent: 'Новое'}, 'a whole date': {key: 'day', typed: '31.12.2026', sent: '2026-12-31'}, 'half a date': {key: 'day', typed: '31.1', rest: '2.2026', sent: '2026-12-31'}};
const SCENES = [];
for (const mode of ['edit', 'group', 'create']) for (const text of Object.keys(TEXTS)) SCENES.push({name: `${mode}, ${text}`, mode, text, width: 1440, theme: 'light', loads: 1});
const body = ({mode}) => `<main><sf-view-properties id="c" aria-label="Заказ" collection="orders" ${mode === 'create' ? 'mode="create"' : `record-id="r1" ${mode === 'edit' ? 'mode="edit"' : 'edit="group"'}`} style="display:block"></sf-view-properties></main>
<script>
(function(){
  window.sent=[];var rev=1,V=${mode === 'create' ? "{name:'',day:null,note:''}" : "{name:'Имя',day:'2026-10-14',note:'Старое'}"};
  var record=function(id){return {record_id:id,revision:String(rev),actions:['record.edit'],sections:[{key:'s',label:'Основное',groups:[{key:'g',label:'Группа',columns:1,fields:[
    {key:'name',label:'Название',propertyType:'string',value:V.name},{key:'day',label:'Срок',propertyType:'date',value:V.day},{key:'note',label:'Заметка',propertyType:'string',value:V.note}]}]}]}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.18.0',capabilities:[],raise:function(intent,p){
    if(intent==='record.load')return Promise.resolve({answer:'applied',record:record((p&&p.record_id)||'r1')});
    if(!/save|create/.test(intent))return Promise.resolve({answer:'applied',items:[]});
    window.sent.push({intent:intent,values:JSON.parse(JSON.stringify(p.values||{}))});
    return new Promise(function(done){setTimeout(function(){Object.assign(V,p.values);rev+=1;var id=/create/.test(intent)?'r9':'r1',a={answer:'applied',record:record(id),revision:String(rev)};if(id==='r9')a.record_id=id;done(a)},1500)})}})});
})();
</script>`;

await probe({ok: 'PROPERTY_VIEW_SAVE_BY_PAGE_OK', body, scenes: SCENES, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want, press}) => {
  const T = TEXTS[scene.text];
  const shown = (selector) => page.locator(selector).filter({visible: true});
  const field = (key) => shown(`#c :is([data-field="${key}"], [data-key="${key}"]) input`).last();
  const read = async () => (await field(T.key).count()) ? field(T.key).evaluate((node) => ({value: node.value, focused: document.activeElement === node, invalid: node.getAttribute('aria-invalid'),
    text: node.closest('[data-field], [data-key], .sf-form-row')?.innerText.replace(/\s+/gu, ' ').trim() ?? ''})) : null;
  const ask = () => page.evaluate(() => { document.getElementById('c').saveGroup(); });
  const sent = () => page.evaluate(() => window.sent);
  await shown(scene.mode === 'group' ? '#c [data-group="g"] [data-action="edit"]' : '#c :is([data-field="name"], [data-key="name"]) input').first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  if (scene.mode === 'group') { await press(shown('#c [data-group="g"] [data-action="edit"]')); await page.waitForTimeout(600); }
  await press(field(T.key));
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(T.typed, {delay: 40});
  want((await read())?.focused === true, 'the scene tries nothing: the box is left', await read());
  await ask();
  await page.waitForTimeout(500);
  if (T.rest) {
    const held = await read();
    want((await sent()).length === 0, 'half a date: something is sent', await sent());
    want(held?.value === T.typed, 'half a date: the text is lost or the edit is shut', held);
    want(held?.invalid === 'true' && held.text.includes('Введите дату'), 'half a date: the field does not say why', held);
    await press(field(T.key));
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('31.12.2026', {delay: 40});
    await ask();
    await page.waitForTimeout(500);
  }
  const went = await sent();
  want(went.length === 1 && String(went[0].values[T.key]).startsWith(T.sent), 'the save does not have what is typed, once', went);
  await page.waitForTimeout(2000);
  want((await sent()).length === 1, 'sent again after the answer', await sent());
}});
