#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// sf-view-table 1.46.20. A column of many values whose width the host declared
// (9rem, its content about 290), in the middle, last, and last before the row's actions, in
// rooms of 1408, 1238, 1068 and 788. What it holds folds into «+N», so the list is drawn
// exactly as the same list with one value there: no column takes a share of what it hides.
// Each scene prints its widths as a line of JSON, to be laid beside another build's. The
// tables measured on 2026-12-29: 1068 and 788 in those rooms on 1.29.1, 1270 and 1177 on
// the build with 1.46.10 to 1.46.19.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({place, room, width}) => `<main>${['many', 'one'].map((id) => `<div style="inline-size:${room}px"><sf-view-table id="${id}" layout="table" toolbar="false" aria-label="${id}"></sf-view-table></div>`).join('')}</main>
<script>
(function(){
  var tags={key:'tags',label:'Теги',propertyType:'choices',width:'${width}',options:[{value:'a',label:'Портал'},{value:'b',label:'Интеграции'},{value:'c',label:'Платежи'},{value:'d',label:'Отчёты'}]};
  var columns=[{key:'title',label:'Название',role:'title'},{key:'code',label:'Код решения'},{key:'section',label:'Раздел'},{key:'status',label:'Статус'},{key:'updated',label:'Обновлено'},{key:'summary',label:'Описание',propertyType:'text'},{key:'owner',label:'Ответственный'}];
  columns.splice(${place === 'middle' ? 3 : 7},0,tags);
  ${place === 'before the actions' ? "columns.push({key:'actions',label:'Действия'});" : ''}
  customElements.whenDefined('sf-view-table').then(function(){['many','one'].forEach(function(id){var table=document.getElementById(id);
    table.setColumns(JSON.parse(JSON.stringify(columns)));
    table.setRows([1,2,3].map(function(i){return {id:'p'+i,title:'Страница раздела '+i,code:'simai.one.'+i,section:'Первый раздел',status:'В работе',updated:'2026-12-2'+i,owner:'Иван Петров',
      summary:'Модуль закрывает весь путь обращения: приём, распределение, ответ и оценку, с отчётами по каждому шагу',actions:['view','delete'],tags:id==='many'?['a','b','c','d']:['a']}}))})});
})();
</script>`;

const scenes = [];
for (const place of ['middle', 'last', 'before the actions']) for (const room of [1408, 1238, 1068, 788]) scenes.push({place, room, width: room + 32, theme: 'light', loads: 2, declared: '9rem', name: place});
scenes.push({place: 'middle', room: 1068, width: 1100, theme: 'light', loads: 2, declared: '144px', name: 'middle, in px'});

await probe({ok: 'TABLE_DECLARED_WIDTH_OK', body: (scene) => body({...scene, width: scene.declared}), scenes, steps: async ({page, scene, want}) => {
  await page.waitForFunction(() => ['many', 'one'].every((id) => document.querySelectorAll(`#${id} tbody tr[data-row-id], #${id} tbody tr td`).length > 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  const [many, one] = await page.evaluate(() => ['many', 'one'].map((id) => {
    const table = document.querySelector(`#${id} table`);
    const widths = Object.fromEntries([...table.querySelectorAll('thead th[data-key]')].map((th) => [th.dataset.key, Math.round(th.getBoundingClientRect().width * 10) / 10]));
    return {table: Math.round(table.getBoundingClientRect().width * 10) / 10, room: table.parentElement.clientWidth, widths, folded: document.querySelector(`#${id} tbody td[data-key="tags"] .sf-table-cell-more`)?.textContent ?? ''};
  }));
  console.log(JSON.stringify({probe: 'table-declared-width', place: scene.name, room: scene.room, many, one}));
  want(/^\+\d+$/u.test(many.folded), 'the values fold (else the scene says nothing)', many.folded);
  // A width in px gives back what its content leaves free where room is short: with one value
  // there the column is narrower than 144 by rule (readFittedWidths), and the table by as much.
  const gave = scene.declared.endsWith('px') && one.table > one.room + 1 ? 144 - one.widths.tags : 0;
  want(gave >= 0 && Math.abs(many.table - one.table - gave) <= 1, 'the table is as wide as with one value there', [many.table, one.table, gave]);
  for (const key of Object.keys(one.widths)) if (!gave || key !== 'tags') want(Math.abs(many.widths[key] - one.widths[key]) <= 1, `«${key}» is as wide as with one value there`, [many.widths[key], one.widths[key]]);
  if (many.table > many.room + 1) want(Math.abs(many.widths.tags - 144) <= 1, 'where the table scrolls the declared column stands at its width', many.widths.tags);
}});
