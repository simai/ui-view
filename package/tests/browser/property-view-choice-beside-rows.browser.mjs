#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A table with row marks and a card beside it, its field a row of ticks
// (2026-12-29, 23517dda and 1.29.1): the ticks took their ids from their place on
// the page, five rows came into the table above them and took the same ones, and a
// press on «Утро», «День», «Вечер» marked rows and ticked nothing in the card.
// - before and after the rows come, each label of the card answers for its own box;
// - a press on a word ticks that word in the card and marks no row.
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main style="display:flex;gap:16px"><sf-view-table id="t" aria-label="Заявки" toolbar="true" style="flex:1"></sf-view-table>
<sf-view-properties id="c" aria-label="Карточка" collection="orders" record-id="r1" style="width:420px"></sf-view-properties></main>
<script>
(function(){
  var table=document.getElementById('t');
  window.rows=function(count){table.setRows(Array.from({length:count},function(_,i){return {id:'s'+(i+1),title:'Строка '+(i+1),actions:['view']}}))};
  customElements.whenDefined('sf-view-table').then(function(){table.setColumns([{key:'title',label:'Название',role:'title'}]);window.rows(1)});
  var record={record_id:'r1',revision:'1',actions:['record.edit'],sections:[{key:'m',label:'Состав',groups:[{key:'g',label:'Доставка',columns:1,fields:[
    {key:'days',label:'Дни',propertyType:'choices',value:[],options:[{value:'a',label:'Утро'},{value:'b',label:'День'},{value:'d',label:'Вечер'}]}]}]}]};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.18.0',capabilities:[],
    raise:function(){return Promise.resolve({answer:'applied',record:record,revision:'1'})}})});
})();
</script>`;
const WORDS = ['Утро', 'День', 'Вечер'];

await probe({ok: 'PROPERTY_VIEW_CHOICE_BESIDE_ROWS_OK', body: BODY, scenes: [{width: 1440, theme: 'light', loads: 3}], steps: async ({page, want, press}) => {
  await page.waitForFunction(() => document.getElementById('c').record && document.querySelectorAll('#t tbody tr').length);
  await page.waitForTimeout(1000);
  const edit = page.locator('#c [data-action="edit"]').filter({visible: true});
  if (await edit.count()) await press(edit);
  await page.locator('#c').getByText('Утро', {exact: true}).first().waitFor({state: 'visible'});
  await page.waitForTimeout(500);
  // Whose box each word presses, what is ticked in the card and marked in the table.
  const look = () => page.evaluate((words) => {
    const labels = [...document.querySelectorAll('#c label')].filter((one) => words.includes(one.innerText.trim().split('\n')[0]));
    return {words: labels.length, strangers: labels.filter((one) => !one.contains(one.control)).map((one) => one.innerText.trim()),
      ticked: [...document.querySelectorAll('#c input[type="checkbox"]')].filter((one) => one.checked).length,
      rows: document.querySelectorAll('#t tbody tr').length, marked: document.querySelectorAll('#t [data-sf-row-box]:checked').length};
  }, WORDS);
  const opened = await look();
  want(opened.words === 3 && !opened.strangers.length, 'opened: a word of the card answers for another box', opened);
  await page.evaluate(() => window.rows(6));
  await page.waitForTimeout(600);
  const more = await look();
  want(more.rows === 6 && !more.strangers.length, 'more rows: a word of the card answers for a row', more);
  for (const [at, word] of WORDS.entries()) {
    await press(page.locator('#c').getByText(word, {exact: true}).filter({visible: true}));
    await page.waitForTimeout(300);
    const now = await look();
    want(now.ticked === at + 1 && now.marked === 0, `«${word}» is not ticked in the card alone`, now);
  }
}});
