#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. A list printed in the page with no measured sizes, as a server prints it,
// with a column of many values the host declared 9rem wide (144 px, its content some 290).
// The list is drawn, printed by the Framework's own printer (first-paint-page.js: every
// measured size taken out), and opened in a page of its own with the sheets it needs and
// the table's code held back. Every frame is watched: is the column 144 from the first, or
// its content's width first and 144 after. It is printed in two ways: «folded», as the
// printer leaves it, the values that did not fit in «+N»; «whole», every value in the line
// and no «+N», as a server that measures nothing prints them.
// Each load prints the frames that differ and a verdict as a line of JSON, to be laid
// beside 1.29.1. A move is TOLD, NOT FAILED: what the printed page should do is not
// decided. Red are: no printed frame seen, a measured size in the print, or an end at
// another width than 144.
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {probe} from '../fixtures/probe-stand.mjs';

const printerFile = [process.env.FIRST_PAINT_PAGE, fileURLToPath(new URL('../../scripts/first-paint-page.js', import.meta.url)), resolve('scripts/first-paint-page.js')].find((one) => one && existsSync(one));
if (!printerFile) throw new Error('scripts/first-paint-page.js of ui-source is not here: run from the overlay, or name it in FIRST_PAINT_PAGE');
// As a string: the printer's own «<!--» and «<script» would end or hold the tag it stands in.
const printer = JSON.stringify(readFileSync(printerFile, 'utf8')).replaceAll('<', '\\u003c');

const OPTIONS = [['a', 'Портал'], ['b', 'Интеграции'], ['c', 'Платежи'], ['d', 'Отчёты']].map(([value, label]) => ({value, label}));
const columns = [{key: 'title', label: 'Название', role: 'title'}, {key: 'code', label: 'Код решения'}, {key: 'section', label: 'Раздел'},
  {key: 'tags', label: 'Теги', propertyType: 'choices', width: '9rem', options: OPTIONS},
  {key: 'status', label: 'Статус'}, {key: 'updated', label: 'Обновлено'}, {key: 'owner', label: 'Ответственный'}];
const rows = [1, 2, 3].map((n) => ({id: `p${n}`, title: `Страница раздела ${n}`, code: `simai.one.${n}`, section: 'Первый раздел', tags: ['a', 'b', 'c', 'd'], status: 'В работе', updated: `2026-12-2${n}`, owner: 'Иван Петров'}));
const spec = {tag: 'sf-view-table', island: {columns, rows}, children: '', slots: [], markup: '', parent: '', late: [],
  attributes: [['id', 't'], ['layout', 'table'], ['toolbar', 'false'], ['selectable', 'false'], ['row-actions', 'false'], ['aria-label', 'Страницы']]};
const body = `<main id="stage"></main><script>(0,eval)(${printer})</script>
<script>window.__sfFirstPaintBuild(${JSON.stringify(spec).replaceAll('<', '\\u003c')});</script>`;

const watcher = `<script>
window.__frames=[];
(function look(){
  var table=document.querySelector('#t table');
  if(table&&table.querySelector('tbody tr td')&&table.getBoundingClientRect().height){
    var widths={};table.querySelectorAll('thead th[data-key]').forEach(function(head){widths[head.dataset.key]=Math.round(head.getBoundingClientRect().width*10)/10});
    var now={printed:Boolean(table.closest('[data-sf-static]')),table:Math.round(table.getBoundingClientRect().width*10)/10,room:table.parentElement.clientWidth,widths:widths};
    var last=window.__frames[window.__frames.length-1],text=JSON.stringify(now);
    if(!last||last.text!==text)window.__frames.push({at:Math.round(performance.now()),text:text,now:now});
  }
  requestAnimationFrame(look);
})();
</script>`;

const scenes = [];
for (const print of ['folded', 'whole']) for (const width of [1440, 1100, 390]) scenes.push({print, width, code: 600, theme: 'light', loads: 2, name: `${print}, the code late`});
scenes.push({print: 'whole', width: 1100, code: 0, theme: 'light', loads: 2, name: 'whole, as it comes'});

await probe({ok: 'TABLE_DECLARED_FIRST_PAINT_OK', body, scenes, delay: (path, {code}) => (/\/smart\/view-table\/js\//u.test(path) ? code : 0), steps: async ({page, scene, want}) => {
  const settled = async () => {
    await page.waitForFunction(() => { const table = document.querySelector('#t table'); return table && !table.closest('[data-sf-static]') && /content-inline-size/u.test(table.getAttribute('style') ?? '') && table.querySelector('tbody tr td'); }, null, {timeout: 20000});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
  };
  await settled();
  const {html, sheets} = await page.evaluate((whole) => {
    if (whole) for (const box of document.querySelectorAll('#t .sf-table-cell-values')) {
      box.removeAttribute('data-sf-first-cut');
      box.querySelectorAll('.sf-table-cell-folded').forEach((one) => one.classList.remove('sf-table-cell-folded'));
      const more = box.querySelector('.sf-table-cell-more');
      if (more) { more.hidden = true; more.textContent = ''; more.removeAttribute('title'); }
    }
    return {html: window.__sfFirstPaintSerialize({prefix: 'printed'}),
      sheets: [...new Set(performance.getEntriesByType('resource').map((one) => new URL(one.name).pathname).filter((path) => path.endsWith('.css')))]};
  }, scene.print === 'whole');
  want(!/--sf-table--content-inline-size/u.test(html) && /data-key="tags"[^>]*width: 9rem/u.test(html), 'the print holds the declared width and no measured one', html.match(/<col [^>]*>/gu));
  want(/data-sf-static/u.test(html) && (scene.print === 'whole') === !/sf-table-cell-folded/u.test(html), 'the values are printed the way this scene says', scene.print);

  const document_ = await page.evaluate(() => fetch('/').then((answer) => answer.text()));
  const head = document_.slice(0, document_.indexOf('<body>')).replace('</head>', () => `${sheets.map((path) => `<link rel="stylesheet" href="${path}">`).join('')}</head>`);
  await page.route('http://probe.test/printed', (route) => route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: `${head}<body>${watcher}<main id="stage">${html}</main></body></html>`}));
  await page.goto('http://probe.test/printed');
  await settled();

  const frames = (await page.evaluate(() => window.__frames)).map(({at, now}) => ({at, ...now}));
  const [first, last] = [frames[0], frames.at(-1)];
  const steps = frames.filter((one, at) => at === 0 || Math.abs(one.widths.tags - frames[at - 1].widths.tags) > 1).map((one) => one.widths.tags);
  const others = Object.keys(last?.widths ?? {}).filter((key) => key !== 'tags' && frames.some((one) => Math.abs((one.widths[key] ?? NaN) - last.widths[key]) > 1));
  console.log(JSON.stringify({probe: 'table-declared-first-paint', scene: scene.name, width: scene.width, verdict: steps.length === 1 && Math.abs(steps[0] - 144) <= 1 ? '144 from the first frame' : `moved: ${steps.join(' -> ')}`, others_moved: others, frames}));
  want(frames.length > 0 && (!scene.code || first.printed), 'the printed list is seen before the code', frames.length);
  want(last && !last.printed && Math.abs(last.widths.tags - 144) <= 1, 'the column ends at the width declared', last);
}});
