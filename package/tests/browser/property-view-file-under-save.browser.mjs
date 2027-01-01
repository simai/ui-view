#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// What is typed while a save waits for a file, and on while the save is on its way (sf-view-
// properties 1.47.41, desk B1 of b51929ba), by real typing, in an edit, a group and a create:
// a file is picked and does not come yet; «Сохранить» sends nothing; a date (half and whole)
// or a text is typed and its box is not left; the file comes, the save goes by itself with
// the file; its answer comes 3 s later. What has to hold:
// - after the answer one of two: the edit is open with the text, the caret and the focus in
//   their place, or it is shut and the text went with the first save. Shutting is no fault
//   by itself; a text that is in neither is lost, and that is red;
// - where it is open, typed to the end and saved, the whole goes once, with the next save.
// Chromium, Firefox and WebKit; ENGINE=<name> runs one. NOT RUN YET (2026-12-30).
import {probe} from '../fixtures/probe-stand.mjs';

const TEXTS = {'half a date': {key: 'day', typed: '31.1', rest: '2.2026', full: '31.12.2026', sent: '2026-12-31'},
  'a whole date': {key: 'day', typed: '31.12.2026', rest: '', full: '31.12.2026', sent: '2026-12-31'},
  'a text': {key: 'note', typed: 'Нов', rest: 'ое', full: 'Новое', sent: 'Новое'}};
const SCENES = [];
for (const mode of ['edit', 'group', 'create']) for (const text of Object.keys(TEXTS)) SCENES.push({name: `${mode}, ${text}`, mode, text, width: 1440, theme: 'light', loads: 1});
const body = ({mode}) => `<main><sf-view-properties id="c" aria-label="Заказ" collection="orders" ${mode === 'create' ? 'mode="create"' : `record-id="r1" ${mode === 'edit' ? 'mode="edit"' : 'edit="group"'}`} style="display:block"></sf-view-properties></main>
<script>
(function(){
  window.sent=[];window.answered=0;window.uploads=[];var rev=1,V=${mode === 'create' ? "{name:'',doc:null,day:null,note:''}" : "{name:'Имя',doc:null,day:'2026-10-14',note:'Старое'}"};
  var record=function(id){return {record_id:id,revision:String(rev),actions:['record.edit'],sections:[{key:'s',label:'Основное',groups:[{key:'g',label:'Группа',columns:1,fields:[
    {key:'name',label:'Название',propertyType:'string',value:V.name},{key:'doc',label:'Документ',propertyType:'file',value:V.doc},
    {key:'day',label:'Срок',propertyType:'date',value:V.day},{key:'note',label:'Заметка',propertyType:'string',value:V.note}]}]}]}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.23.0',capabilities:['field-upload'],raise:function(intent,p){
    if(intent==='record.load')return Promise.resolve({answer:'applied',record:record((p&&p.record_id)||'r1')});
    if(intent==='field.upload')return new Promise(function(done){window.uploads.push(done)});
    if(!/save|create/.test(intent))return Promise.resolve({answer:'applied',items:[]});
    window.sent.push({intent:intent,values:JSON.parse(JSON.stringify(p.values||{}))});
    return new Promise(function(done){setTimeout(function(){for(var k in p.values)if(k!=='doc')V[k]=p.values[k];rev+=1;window.answered+=1;
      var id=/create/.test(intent)?'r9':'r1',a={answer:'applied',record:record(id),revision:String(rev)};if(id==='r9')a.record_id=id;done(a)},3000)})}})});
})();
</script>`;

await probe({ok: 'PROPERTY_VIEW_FILE_UNDER_SAVE_OK', body, scenes: SCENES, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want, press}) => {
  const T = TEXTS[scene.text];
  const shown = (selector) => page.locator(selector).filter({visible: true});
  const field = (key) => shown(`#c :is([data-field="${key}"], [data-key="${key}"]) input`).last();
  const save = () => shown('#c :is([data-action="save"], [data-action="create"], .sf-form-submit button)').first();
  const read = async () => (await field(T.key).count()) ? field(T.key).evaluate((node) => ({value: node.value, caret: node.selectionStart, focused: document.activeElement === node, invalid: node.getAttribute('aria-invalid')})) : null;
  await shown(scene.mode === 'group' ? '#c [data-group="g"] [data-action="edit"]' : '#c :is([data-field="name"], [data-key="name"]) input').first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  if (scene.mode === 'group') { await press(shown('#c [data-group="g"] [data-action="edit"]')); await page.waitForTimeout(600); }
  await press(field('name'));
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Другое имя', {delay: 15});
  await page.locator('#c input[type="file"]').first().setInputFiles({name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('text')});
  await page.waitForFunction(() => window.uploads.length === 1);
  await press(save());
  await page.waitForTimeout(400);
  want(await page.evaluate(() => window.sent.length) === 0, 'the save does not wait for the file', await page.evaluate(() => window.sent));
  await press(field(T.key));
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(T.typed, {delay: 40});
  const before = await read();
  want(before?.value === T.typed, 'the scene tries nothing: not typed while the file is on its way', before);
  await page.evaluate(() => window.uploads.shift()({answer: 'applied', file: {value: 'f1', label: 'a.txt'}}));
  await page.waitForFunction(() => window.sent.length === 1, null, {timeout: 6000});
  want(await page.evaluate(() => window.sent[0].values.name === 'Другое имя' && Boolean(window.sent[0].values.doc)), 'the save of the file is not whole', await page.evaluate(() => window.sent));
  await page.waitForFunction(() => window.answered === 1, null, {timeout: 9000});
  await page.waitForTimeout(1000);
  const after = await read();
  if (!after) {
    const first = await page.evaluate((key) => window.sent[0].values[key], T.key);
    // Half a date is no value: no save can have it, and a shut edit has lost it.
    const went = scene.text === 'a text' ? first === T.typed : scene.text === 'a whole date' && String(first).startsWith(T.sent);
    want(went, 'after the answer: the edit is shut and the text is not in the first save, it is lost', {before, first});
    want(await page.evaluate(() => window.sent.length) === 1, 'the edit is shut, and something was sent after it', await page.evaluate(() => window.sent));
    if (went) console.log(`OBSERVED shut with the text saved: ${scene.engine} ${scene.name}`);
    return;
  }
  want(after.value === T.typed, 'after the answer: the edit is open and the text is lost', {before, after});
  want(after?.focused === true, 'after the answer: the focus is lost', after);
  want(after?.caret === before?.caret, 'after the answer: the caret has moved', {before, after});
  if (after?.invalid === 'true') console.log(`OBSERVED an early mark: ${scene.engine} ${scene.name}: «${after.value}»`);
  await page.keyboard.type(T.rest, {delay: 40});
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  want((await read())?.value === T.full, 'typed to the end: not the whole', await read());
  await press(save());
  await page.waitForFunction(() => window.sent.length === 2, null, {timeout: 4000}).catch(() => null);
  const next = await page.evaluate(() => window.sent.slice(1));
  want(next.length === 1 && String(next[0].values[T.key]).startsWith(T.sent), 'the next save does not have the text, once', next);
}});
