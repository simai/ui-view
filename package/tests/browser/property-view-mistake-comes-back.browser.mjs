#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A mistake left in a section and come back to (2026-12-29: from 1.47.19 on the field
// drawn anew said nothing; 1.29.1 is right). A number past its bound, a date past its
// bound and a date half typed, by real typing, in an edit and in a create, sections as
// tabs at 1440 and as the list at 390; the save pressed from the other section, and not.
// - before the return the save sends nothing and names the field with its reason;
// - after it the field says the same words under itself and is marked wrong;
// - a date typed anew over those words is kept as typed and says its own;
// - the number typed is still in the field. The text of a date is not kept by
//   sf-input-date (1.29.1 too), so what it holds is not asked here.
import {probe} from '../fixtures/probe-stand.mjs';

const ENTRIES = {
  number: {key: 'amount', label: 'Количество', text: '500', words: 'Значение должно быть не больше 100', keeps: true},
  'date past the bound': {key: 'day', label: 'Срок', text: '31.12.2030', words: 'Дата не позже 31.12.2026.'},
  'date half typed': {key: 'day', label: 'Срок', text: '31.1', words: 'Введите дату в виде ДД.ММ.ГГГГ.'},
};
const SCENES = [];
for (const mode of ['edit', 'create']) for (const width of [1440, 390]) for (const entry of Object.keys(ENTRIES)) for (const saves of [true, false]) {
  SCENES.push({name: `${mode}, ${entry}, ${saves ? 'saved from the other section' : 'not saved'}`, mode, entry, saves, width, theme: 'light', loads: 1});
}
const body = ({mode, width}) => `<main><sf-view-properties id="c" aria-label="Заказ" collection="orders" mode="${mode}"${mode === 'edit' ? ' record-id="r1"' : ''} sections-as="${width === 1440 ? 'tabs' : 'list'}" style="display:block"></sf-view-properties></main>
<script>
(function(){
  window.sent=[];
  var record={record_id:'r1',revision:'1',actions:['record.edit'],sections:[
    {key:'s',label:'Основное',groups:[{key:'g',label:'Группа',columns:1,fields:[
      {key:'amount',label:'Количество',propertyType:'number',template:'stepper',step:1,max:100,value:5},
      {key:'day',label:'Срок',propertyType:'date',max:'2026-12-31',value:'2026-10-14'}]}]},
    {key:'t',label:'Другое',groups:[{key:'h',label:'Ещё',columns:1,fields:[{key:'note',label:'Заметка',propertyType:'string',value:''}]}]}]};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.18.0',capabilities:[],raise:function(intent,p){
    if(intent==='record.load')return Promise.resolve({answer:'applied',record:record});
    if(!/save|create/.test(intent))return Promise.resolve({answer:'applied',items:[]});
    window.sent.push({intent:intent,values:p.values});return Promise.resolve({answer:'refused',message:'Проба не сохраняет'})}})});
})();
</script>`;

await probe({ok: 'PROPERTY_VIEW_MISTAKE_COMES_BACK_OK', body, scenes: SCENES, steps: async ({page, scene, phone, want, press}) => {
  const {key, label, text, words, keeps} = ENTRIES[scene.entry];
  const shown = (selector) => page.locator(selector).filter({visible: true});
  await shown('#c [data-field], #c [role="tab"]').first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  const go = async (name) => {
    if (phone && await shown('#c [data-action="phone-back"]').count()) { await press(shown('#c [data-action="phone-back"]')); await page.waitForTimeout(400); }
    await press(page.locator('#c [role="tab"]', {hasText: name}).filter({visible: true}));
    await page.waitForTimeout(700);
  };
  if (phone) await go('Основное');
  const input = shown(`#c [data-field="${key}"] input`).last();
  await press(input);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(text, {delay: 60});
  if (key === 'day') { await page.keyboard.press('Tab'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  want(await input.inputValue() === text, 'the entry is not in the field: the scene tries nothing', await input.inputValue());
  // Every line in sight that holds the words.
  const lines = () => page.evaluate((said) => [...document.querySelectorAll('#c *')].filter((node) => !node.children.length && node.getClientRects().length
    && node.getBoundingClientRect().width > 2 && node.textContent.includes(said)).map((node) => node.textContent.trim()), words);
  await go('Другое');
  await shown('#c [data-field="note"]').first().waitFor();
  if (scene.saves) {
    await press(shown(`#c [data-action="${scene.mode === 'create' ? 'create' : 'save'}"]`));
    await page.waitForTimeout(600);
    const sent = await page.evaluate(() => window.sent);
    want(sent.length === 0, 'before the return: the save sent something', sent);
    const beside = await lines();
    want(beside.length === 1 && beside[0].includes(label), 'before the return: the reason does not name the field, once', beside);
  }
  await go('Основное');
  const back = await input.evaluate((node) => ({value: node.value, invalid: node.getAttribute('aria-invalid'), field: node.closest('[data-field]').innerText.replace(/\s+/gu, ' ').trim()}));
  want(back.field.includes(words), 'after the return: the field does not say its mistake', back);
  want(back.invalid === 'true', 'after the return: the field is not marked wrong', back);
  if (keeps) { want(back.value === text, 'after the return: the number typed is gone', back); return; }
  // Typed over those words: nothing typed is lost, the next mistake says its own words, a right date none.
  const [other, its] = scene.entry === 'date half typed' ? ['30.12.2031', ENTRIES['date past the bound'].words] : ['2.1', ENTRIES['date half typed'].words];
  for (const [next, says] of [[other, its], ['20.11.2026', '']]) {
    await press(input);
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(next, {delay: 60});
    const typed = await input.inputValue();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const now = await input.evaluate((node) => ({value: node.value, invalid: node.getAttribute('aria-invalid'), field: node.closest('[data-field]').innerText.replace(/\s+/gu, ' ').trim()}));
    want(typed === next && now.value === next, `«${next}» typed over the words: the text is not kept`, [typed, now]);
    want(says ? now.field.includes(says) && !now.field.includes(words) : !/Дата не позже|Введите дату/u.test(now.field) && now.invalid !== 'true', `«${next}» typed over the words: the field says another thing`, now);
  }
}});
