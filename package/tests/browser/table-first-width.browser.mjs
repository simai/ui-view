#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The widths a person keeps on the host, at each opening of the page (Larena,
// 2026-12-27: 670, 670, 681, 872, 872, 874 px on the same data). The page is
// opened with the font, the table's sheet and the host's answer held back in
// different orders, and with the first answer printed in the page, with the
// kept columns in it and without, and with the columns alone printed in the
// page, no rows, as Larena's is: without the widths kept and other columns
// shown, or with them. 15 orders, twice, for each of two sets of widths, every
// column kept and every column but the last.
// - The kept columns end at one and the same width in all the openings; with
//   a column of no kept width to take the spare room it is the width kept.
// - From the first frame that shows rows on they do not move. Only where the
//   printed answer names no columns of the person may they, once: the host's
//   answer is the first to say them.
// - The room changes after the opening: the window made narrower, then a panel's
//   width taken from the list, each back again. Without widths kept, and with
//   them, the columns are as in a page opened in that room, and the list does
//   not scroll sideways where that page does not.
import {probe} from '../fixtures/probe-stand.mjs';

const EVERY = {title: 217, code: 128, status: 130, kind: 150, date: 120, owner: 140, pages: 160};
const {pages: _last, ...BUT_LAST} = EVERY;
const ORDERS = [
  {name: 'as it comes'},
  {name: 'host late', host: 700}, {name: 'sheet late', sheet: 700}, {name: 'font late', font: 700},
  {name: 'sheet, host, font', host: 500, font: 1000}, {name: 'sheet, font, host', font: 500, host: 1000},
  {name: 'host, sheet, font', sheet: 500, font: 1000}, {name: 'host, font, sheet', font: 500, sheet: 1000},
  {name: 'font, host, sheet', host: 500, sheet: 1000},
  {name: 'printed', printed: 'whole', host: 700, font: 400}, {name: 'printed without the columns', printed: 'bare', host: 700, font: 400},
  {name: 'head printed plain', head: 'plain', host: 700, font: 400}, {name: 'head printed plain, font last', head: 'plain', host: 400, font: 1000},
  {name: 'head printed with the widths', head: 'whole', host: 700, font: 400}, {name: 'head printed with the widths, font last', head: 'whole', host: 400, font: 1000},
];
const scenes = [['every', EVERY], ['but the last', BUT_LAST]].flatMap(([set, widths]) => ORDERS.map((order) => ({
  ...order, order: order.name, name: `${set} kept, ${order.name}`, set, widths, width: 1440, theme: 'light', loads: 2})))
  .concat([['none', {}], ['but the last', BUT_LAST], ['every', EVERY]].flatMap(([set, widths]) => [1240, 1100, 900].map((narrow) => (
    {name: `${set} kept, narrower to ${narrow}`, set, widths, narrow, width: 1440, theme: 'light', loads: 1}))));

const LABELS = {title: 'Название', code: 'Код', status: 'Статус', kind: 'Вид решения', date: 'Дата', owner: 'Ответственный', pages: 'Страницы сайта'};
const data = (widths) => ({
  columns: Object.entries(LABELS).map(([key, label]) => ({key, label, visible: true, ...(widths?.[key] ? {width: `${widths[key]}px`} : {}), ...(key === 'title' ? {role: 'title'} : {})})),
  records: [1, 2, 3].map((n) => ({id: `s${n}`, revision: '1', actions: ['view'], title: `Решение для большого городского портала номер ${n}`,
    code: `resheniye-portal-${n}`, status: 'На согласовании', kind: 'Готовый раздел с настройками', date: '27 декабря 2026', owner: 'Александра Константинопольская',
    pages: 'Главная, Новости, Документы, Обращения граждан, Контакты'})),
  total: 3, echo: {page: 1, per_page: 8, search: '', filters: {}, sort: []},
  ...(widths ? {column_settings: {layers: {personal: {revision: 1, columns: Object.fromEntries(Object.entries(widths).map(([key, width]) => [key, {width: `${width}px`}]))}}, target: {kind: 'personal', key: null, revision: 1}}} : {}),
});
const island = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');

// What the page's own HTML says of the columns, before any answer.
const headOf = (widths, head) => data(null).columns.map((column) => ({...column,
  ...(head === 'whole' ? (widths[column.key] ? {width: `${widths[column.key]}px`} : {}) : {visible: !['owner', 'pages'].includes(column.key)})}));

const body = ({widths, printed, head, host = 0}) => `<main><script>document.querySelector('main').style.paddingInlineEnd=sessionStorage.getItem('dock')||''</script><sf-view id="v" aria-label="Каталог решений">
${printed ? `<script type="application/json" data-sf-settings>${island({'first-answer': {...data(printed === 'whole' ? widths : null), capabilities: ['row-actions', 'personal-column-settings']}})}</script>` : ''}
  <sf-view-table id="t" slot="content" aria-label="Каталог решений"></sf-view-table>
  <sf-pagination slot="pagination" page-size="8" current="1" total="0"></sf-pagination>
</sf-view></main>
<script>
(function(){
  // Every frame that shows the rows: how wide each column is in it.
  window.__frames=[];
  (function look(){
    var row=document.querySelector('#t tbody tr'),cell=row&&row.querySelector('td[data-key="title"]');
    if(cell&&/Решение/.test(cell.textContent)&&cell.checkVisibility({opacityProperty:true,visibilityProperty:true})&&cell.getBoundingClientRect().height){
      var widths={};document.querySelectorAll('#t thead th[data-key]').forEach(function(head){widths[head.dataset.key]=Math.round(head.getBoundingClientRect().width*10)/10});
      var last=window.__frames[window.__frames.length-1];
      if(!last||JSON.stringify(last.widths)!==JSON.stringify(widths))window.__frames.push({at:Math.round(performance.now()),widths:widths});
    }
    requestAnimationFrame(look);
  })();
  var DATA=${island(data(widths))};
  var port={version:'1.18.0',capabilities:['row-actions','personal-column-settings'],describe:function(){return {fields:DATA.columns}},
    raise:function(intent,p){return new Promise(function(done){setTimeout(function(){
      window.__answered=true;
      done(intent==='query.change'?{answer:'applied',sequence:p.sequence,data:JSON.parse(JSON.stringify(DATA))}:{answer:'applied'})},${host})})}};
  ${head ? `customElements.whenDefined('sf-view-table').then(function(){document.getElementById('t').tableData=${island({columns: headOf(widths, head), rows: [], pagination: {page: 1, pageSize: 8, total: 3}})}});` : ''}
  Promise.all([customElements.whenDefined('sf-view'),customElements.whenDefined('sf-view-table')]).then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

const ends = {};
await probe({ok: 'TABLE_FIRST_WIDTH_OK', body, scenes,
  delay: (path, {font = 0, sheet = 0}) => (/\.woff2?$/u.test(path) ? font : /\/smart\/view-table\/.*\.css$/u.test(path) ? sheet : 0),
  steps: async ({page, scene, want}) => {
    const ready = async () => {
      await page.locator('#t').getByText('номер 3').first().waitFor({state: 'visible', timeout: 20000});
      await page.waitForFunction(() => window.__answered);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
    };
    await ready();
    if (scene.narrow) {
      const look = async () => {
        await page.waitForTimeout(500);
        return page.evaluate(() => {
          const box = document.querySelector('#t thead').closest('table').parentElement;
          return {over: box.scrollWidth - box.clientWidth,
            widths: Object.fromEntries([...document.querySelectorAll('#t thead th[data-key]')].map((head) => [head.dataset.key, Math.round(head.getBoundingClientRect().width * 10) / 10]))};
        });
      };
      const same = (now, then, what) => want(Math.abs(now.over - then.over) <= 1
        && Object.keys(then.widths).every((key) => Math.abs(now.widths[key] - then.widths[key]) <= 0.5), what, {now, then});
      const window_ = (width) => page.setViewportSize({width, height: 900});
      const dock = (width) => page.evaluate((one) => { document.querySelector('main').style.paddingInlineEnd = one; }, width ? `${width}px` : '');
      const wide = await look();
      await window_(scene.narrow);
      const narrower = await look();
      await window_(1440);
      same(await look(), wide, 'the window narrower and wide again: other widths than before');
      await dock(1440 - scene.narrow);
      const docked = await look();
      await dock(0);
      same(await look(), wide, 'the panel docked and closed: other widths than before');
      await window_(scene.narrow);
      await page.reload();
      await ready();
      same(narrower, await look(), 'the window made narrower: not as a page opened so');
      // The panel's page is opened with the panel there: a window under 60rem
      // has the text and the paddings of a small screen, a panel beside does not.
      await window_(1440);
      await page.evaluate((one) => sessionStorage.setItem('dock', one), `${1440 - scene.narrow}px`);
      await page.reload();
      await ready();
      same(docked, await look(), 'a panel docked: not as a page opened in that room');
      return;
    }
    const frames = await page.evaluate(() => window.__frames);
    const keys = Object.keys(scene.widths);
    const kept = (widths) => Object.fromEntries(keys.map((key) => [key, widths[key]]));
    const apart = (one, other) => keys.some((key) => !(Math.abs(one[key] - other[key]) <= 0.5));
    want(frames.length > 0, 'no frame with the rows was seen');
    const last = kept(frames.at(-1)?.widths ?? {});
    const first = ends[scene.set] ??= last;
    want(!apart(last, first), 'the columns end at other widths than in the first opening', {first, last});
    if (scene.set === 'but the last') want(!apart(last, scene.widths), 'a column is not at the width kept', last);
    const moves = frames.filter((frame, at) => at > 0 && apart(kept(frame.widths), kept(frames[at - 1].widths))).length;
    want(moves <= (scene.printed === 'bare' ? 1 : 0), 'the columns moved after the rows were drawn', frames);
  }});
