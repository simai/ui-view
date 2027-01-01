#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A date refused by its field while a save is on its way (2026-12-29, desk return of
// 28f4d4e1), by real typing, in an edit, in a group and in a create, the section open or
// closed when the answer comes; the answer brings another day than the one read before.
// - the edit stays open after the answer, the words are under the field; a section come
//   back to shows the day the host stored, not the one read before, an open one the text;
// - the next save, of another field, does not carry the date: it is not written over.
// Half typed, the focus in the field, when the answer comes («31.1»):
// - the text, the caret and the focus stay; a mistake shown before the field is left is
//   said by a line of its own, «OBSERVED an early mark», with a picture in PROBE_SHOTS: it
//   makes nothing red (the coordinator, 2026-12-29), the text lost does;
// - typed to the end and left it holds the date, without words, and the next save has it.
// A number past its bound typed during the save, its section left before the answer and
// come back to: the number is there and the field says why.
// A group alone is another case (first run, 2026-12-29: the scenes waited for an edit left
// open and were red with the card right). Its form is busy while the save is on its way
// (sf-form busy, templates/default.js) and takes no typing, and the answer shuts the
// group: nothing can be typed under the save, so nothing can be lost. What has to hold
// there: the field keeps the value it had, the group is shut after the answer with the
// day the host stored, no words, one send.
// Chromium, Firefox and WebKit; ENGINE=<name> runs one.
import {join} from 'node:path';
import {probe} from '../fixtures/probe-stand.mjs';

const WORDS = 'Дата не позже 31.12.2026.';
const SCENES = [{name: 'group, typing under the save', kind: 'group', mode: 'group', width: 1440, theme: 'light', loads: 2}];
for (const mode of ['edit', 'create']) for (const closed of [false, true]) SCENES.push({name: `${mode}, the section ${closed ? 'closed' : 'open'}`, kind: 'refused', mode, closed, width: 1440, theme: 'light', loads: 1});
for (const mode of ['edit', 'create']) SCENES.push({name: `${mode}, half typed at the answer`, kind: 'typing', mode, width: 1440, theme: 'light', loads: 2});
for (const mode of ['edit', 'create']) SCENES.push({name: `${mode}, a wrong number, away and back`, kind: 'number', mode, closed: true, width: 1440, theme: 'light', loads: 1});
const body = ({mode}) => `<main><sf-view-properties id="c" aria-label="Заказ" collection="orders" sections-as="tabs" ${mode === 'create' ? 'mode="create"' : `record-id="r1" ${mode === 'edit' ? 'mode="edit"' : 'edit="group"'}`} style="display:block"></sf-view-properties></main>
<script>
(function(){
  window.sent=[];window.answered=0;var rev=1,V=${mode === 'create' ? "{name:'',day:null,amount:null,note:''}" : "{name:'Имя',day:'2026-10-14',amount:5,note:''}"};
  var record=function(id){return {record_id:id,revision:String(rev),actions:['record.edit'],sections:[
    {key:'s',label:'Основное',groups:[{key:'g',label:'Группа',columns:1,fields:[{key:'name',label:'Название',propertyType:'string',value:V.name},
      {key:'day',label:'Срок',propertyType:'date',max:'2026-12-31',value:V.day},
      {key:'amount',label:'Количество',propertyType:'number',template:'stepper',step:1,max:100,value:V.amount}]}]},
    {key:'t',label:'Другое',groups:[{key:'h',label:'Ещё',columns:1,fields:[{key:'note',label:'Заметка',propertyType:'string',value:V.note}]}]}]}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.18.0',capabilities:[],raise:function(intent,p){
    if(intent==='record.load')return Promise.resolve({answer:'applied',record:record((p&&p.record_id)||'r1')});
    if(!/save|create/.test(intent))return Promise.resolve({answer:'applied',items:[]});
    window.sent.push({intent:intent,values:JSON.parse(JSON.stringify(p.values||{}))});
    return new Promise(function(done){setTimeout(function(){Object.assign(V,p.values);if(rev===1)V.day='2026-11-05';rev+=1;window.answered+=1;
      done(intent==='record.create'?{answer:'applied',record_id:'r9',record:record('r9')}:{answer:'applied',record:record((p&&p.record_id)||'r1'),revision:String(rev)})},5000)})}})});
})();
</script>`;

await probe({ok: 'PROPERTY_VIEW_DATE_UNDER_SAVE_OK', body, scenes: SCENES, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want, press}) => {
  const shown = (selector) => page.locator(selector).filter({visible: true});
  const field = (key) => shown(`#c :is([data-field="${key}"], [data-key="${key}"]) input`).last();
  const save = () => shown('#c :is([data-action="save"], [data-action="create"], .sf-form-submit button)').first();
  const go = async (name) => { await press(page.locator('#c [role="tab"]', {hasText: name}).filter({visible: true})); await page.waitForTimeout(500); };
  await shown('#c [role="tab"]').first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  if (scene.mode === 'group') { await press(shown('#c [data-group="g"] [data-action="edit"]')); await page.waitForTimeout(600); }
  const type = async (key, text) => {
    await press(field(key));
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(text, {delay: 40});
    if (key === 'day') { await page.keyboard.press('Tab'); await page.keyboard.press('Escape'); }
    await page.waitForTimeout(250);
  };
  await type('name', 'Другое имя');
  await press(save());
  await page.waitForFunction(() => window.sent.length === 1);
  const read = (key) => field(key).evaluate((node) => ({value: node.value, invalid: node.getAttribute('aria-invalid'), text: node.closest('[data-field], [data-key], .sf-form-row')?.innerText.replace(/\s+/gu, ' ').trim() ?? '',
    focused: document.activeElement === node, caret: node.selectionStart}));
  if (scene.kind === 'group') {
    for (const [key, text, was] of [['day', '31.1', '14.10.2026'], ['amount', '500', '5']]) {
      await field(key).focus();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type(text, {delay: 60});
      const got = await read(key);
      want(got.value === was, `group, under the save: «${key}» takes the typing`, got);
    }
    want(await page.evaluate(() => window.answered) === 0, 'the answer came before the typing: the scene tries nothing');
    await page.waitForFunction(() => window.answered === 1, null, {timeout: 12000});
    await page.waitForTimeout(1200);
    want(await field('day').count() === 0, 'group, after the answer: the edit is still open');
    const text = (await shown('#c [data-group="g"]').first().innerText()).replace(/\s+/gu, ' ');
    want(/5 нояб\. 2026/u.test(text) && !/Введите дату|Дата не позже|не больше 100/u.test(text), 'group, after the answer: not the day the host stored, or words of a mistake', text);
    want(await page.evaluate(() => window.sent.length) === 1, 'group: more than one send', await page.evaluate(() => window.sent));
    return;
  }
  if (scene.kind === 'typing') {
    await press(field('day'));
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('31.1', {delay: 60});
    const before = await read('day');
    want(before.value === '31.1' && before.focused && await page.evaluate(() => window.answered) === 0, 'half typed before the answer: the scene tries nothing', before);
    await page.waitForFunction(() => window.answered === 1, null, {timeout: 12000});
    await page.waitForTimeout(1200);
    const at = await field('day').count() ? await read('day') : null;
    want(at?.value === '31.1', 'half typed at the answer: the text is lost', at);
    want(at?.focused === true, 'half typed at the answer: the focus is lost', at);
    want(at?.caret === before.caret, 'half typed at the answer: the caret has moved', [before, at]);
    const marked = at && (at.invalid === 'true' || /Введите дату|Дата не позже/u.test(at.text));
    if (process.env.PROBE_SHOTS) await page.screenshot({path: join(process.env.PROBE_SHOTS, `under-save-${scene.engine}-${scene.mode}${marked ? '-early-mark' : ''}.png`)});
    if (marked) console.log(`OBSERVED an early mark: ${scene.engine} ${scene.name}: the mistake is shown before the field is left: «${at.value}»`);
    if (!at) return;
    // The keys go where the focus is, as a person's would.
    await page.keyboard.type('2.2026', {delay: 60});
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const done = await read('day');
    want(done.value === '31.12.2026' && done.invalid !== 'true' && !/Введите дату|Дата не позже/u.test(done.text), 'typed to the end and left: not the date, or words under it', done);
    await press(save());
    await page.waitForFunction(() => window.sent.length === 2, null, {timeout: 4000}).catch(() => null);
    const sent = await page.evaluate(() => window.sent.slice(1));
    want(sent.length === 1 && String(sent[0].values.day).startsWith('2026-12-31'), 'typed to the end: the next save does not have the date', sent);
    return;
  }
  if (scene.kind === 'number') {
    await type('amount', '500');
    want(await page.evaluate(() => window.answered) === 0, 'the answer came before the number: the scene tries nothing');
    await go('Другое');
    await page.waitForFunction(() => window.answered === 1, null, {timeout: 12000});
    await page.waitForTimeout(1200);
    await go('Основное');
    await page.waitForTimeout(400);
    const back = await field('amount').count() ? await read('amount') : null;
    want(back?.value === '500', 'a wrong number, away and back: the number is gone or the edit is shut', back);
    want(back?.invalid === 'true' && back.text.includes('Значение должно быть не больше 100'), 'a wrong number, away and back: the field does not say why', back);
    const later = await page.evaluate(() => window.sent.slice(1));
    want(later.length === 0, 'a wrong number, away and back: something was sent', later);
    return;
  }
  await type('day', '31.12.2030');
  want(await page.evaluate(() => window.answered) === 0, 'the answer came before the date: the scene tries nothing');
  if (scene.closed) await go('Другое');
  await page.waitForFunction(() => window.answered === 1, null, {timeout: 12000});
  await page.waitForTimeout(1200);
  if (scene.closed) await go('Основное');
  const open = await field('day').count();
  want(open === 1, 'after the answer: the edit is shut', open);
  if (!open) return;
  const now = await field('day').evaluate((node) => ({value: node.value, invalid: node.getAttribute('aria-invalid'), text: node.closest('[data-field], [data-key], .sf-form-row')?.innerText.replace(/\s+/gu, ' ').trim() ?? ''}));
  want(now.text.includes(WORDS), 'after the answer: the words are not under the field', now);
  want(now.value === (scene.closed ? '05.11.2026' : '31.12.2030'), `after the answer: the field does not show ${scene.closed ? 'the day the host stored' : 'the text still typed in it'}`, now);
  // Another field now: whatever goes, the date is not in it.
  await type('name', 'Третье имя');
  if (await save().isEnabled()) await press(save());
  await page.waitForTimeout(800);
  const next = await page.evaluate(() => window.sent.slice(1));
  want(next.every((one) => !('day' in one.values)), 'the next save writes the date over the one the host stored', next);
}});
