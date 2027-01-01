#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. C442 (R9, VL-108): the rows of a record's fields stand 8 apart (--sf-space-1/3)
// in reading and in editing, and «Изменить» of the group moves no row: each row's top is where
// it was. Real presses, 1440, 768 and 390, at the default size and at 1/2.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({size}) => `<main><sf-view-properties id="c" aria-label="Заказ" collection="orders" record-id="r1" edit="group"${size ? ` size="${size}"` : ''} style="display:block;max-inline-size:640px"></sf-view-properties></main>
<script>
(function(){
  var record={record_id:'r1',revision:'1',actions:['record.edit'],sections:[{key:'s',label:'Основное',groups:[{key:'g',label:'Группа',columns:1,fields:[
    {key:'name',label:'Название',propertyType:'string',value:'Заказ 1'},{key:'day',label:'Срок',propertyType:'date',value:'2026-10-14'},
    {key:'sum',label:'Количество',propertyType:'number',value:12},{key:'note',label:'Заметка',propertyType:'string',value:'Старое'}]}]}]};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.23.0',capabilities:[],raise:function(intent){
    return Promise.resolve(intent==='record.load'?{answer:'applied',record:JSON.parse(JSON.stringify(record))}:{answer:'applied',items:[]})}})});
})();
</script>`;
const KEYS = ['name', 'day', 'sum', 'note'];

await probe({ok: 'PROPERTY_VIEW_ROWS_EIGHT_OK', body, scenes: ['', '1/2'].flatMap((size) => [1440, 768, 390].map((width) => ({name: size ? `size ${size}` : 'default size', size, width, theme: 'light', loads: 3}))), steps: async ({page, want, press}) => {
  // The row of a field: the outermost element on show that carries its key.
  const rows = () => page.evaluate((keys) => keys.map((key) => {
    const css = `:is([data-field="${key}"], [data-key="${key}"])`;
    const row = [...document.querySelectorAll(`#c ${css}`)].find((node) => node.getClientRects().length && !node.parentElement.closest(css));
    const box = row?.getBoundingClientRect();
    return box ? {key, top: Math.round((box.top + scrollY) * 10) / 10, bottom: Math.round((box.bottom + scrollY) * 10) / 10} : null;
  }), KEYS);
  const gaps = (list) => list.slice(1).map((row, index) => Math.round((row.top - list[index].bottom) * 10) / 10);
  const eight = (list) => list.every(Boolean) && gaps(list).every((gap) => Math.abs(gap - 8) <= 0.5);
  const edit = page.locator('#c [data-group="g"] [data-action="edit"]').filter({visible: true});
  await edit.first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  const reading = await rows();
  want(reading.every(Boolean), 'the scene: four rows are read', reading);
  want(eight(reading), 'in reading the rows stand 8 apart', reading.every(Boolean) ? gaps(reading) : reading);
  await press(edit);
  await page.locator('#c :is([data-field="name"], [data-key="name"]) input').filter({visible: true}).first().waitFor();
  await page.waitForTimeout(700);
  const editing = await rows();
  want(eight(editing), 'in editing the rows stand 8 apart', editing.every(Boolean) ? gaps(editing) : editing);
  want(reading.every(Boolean) && editing.every(Boolean) && reading.every((row, index) => Math.abs(row.top - editing[index].top) <= 1), '«Изменить» moves no row', {reading, editing});
}});
