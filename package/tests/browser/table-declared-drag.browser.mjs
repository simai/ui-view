#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. sf-view-table 1.46.20, in Chromium, Firefox and WebKit. The edge of the
// column before one the host declared narrower than its content (9rem, and 144px), then of
// the column after it, is dragged by the mouse. The declared column stands at its 144
// while the edge is held, after it is let go and after a reload; the column dragged
// follows the mouse. With room to spare every other column but the last, which gives the
// room, is as wide as it was. Right to left too, and in a window where the list scrolls.
// The widths are printed as lines of JSON.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({rtl, declared, short}) => `<main>${rtl ? '<script>document.documentElement.dir="rtl"</script>' : ''}
<sf-view id="v" aria-label="Сайты" preferences-key="declared-drag">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var OPTIONS=[{value:'a',label:'Портал'},{value:'b',label:'Интеграции'},{value:'c',label:'Платежи'},{value:'d',label:'Отчёты'}];
  var COLS=[{key:'title',label:'Название',role:'title'},{key:'code',label:'Код решения'},{key:'tags',label:'Теги',property_type:'choices',width:'${declared}',options:OPTIONS},{key:'owner',label:'Владелец'},${short ? "{key:'section',label:'Раздел'},{key:'state',label:'Состояние'}," : ''}{key:'plan',label:'Тариф'}];
  var ROWS=[1,2,3].map(function(i){return {id:'s'+i,revision:'1',actions:['view'],title:'Сайт '+i,code:'simai.one.'+i,tags:['a','b','c','d'],owner:'Иван Петров',section:'Первый раздел портала',state:'На согласовании',plan:'План '+i}});
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:COLS}},
    raise:function(intent,p){return Promise.resolve(intent==='query.change'?{answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:3,echo:{sort:[],per_page:20}}}:{answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

const scenes = [
  {width: 1440, declared: '9rem', name: '9rem', loads: 2}, {width: 1440, declared: '144px', name: '144px', loads: 1},
  {width: 1440, declared: '9rem', name: '9rem, right to left', rtl: true, loads: 1}, {width: 640, declared: '9rem', name: '9rem, the list scrolls', short: true, loads: 1},
].map((scene) => ({theme: 'light', ...scene}));

await probe({ok: 'TABLE_DECLARED_DRAG_OK', body, scenes, engines: ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want}) => {
  const ready = async () => { await page.locator('#t').getByText('Сайт 3').first().waitFor({state: 'visible', timeout: 20000}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1000); };
  const look = () => page.evaluate(() => ({
    widths: Object.fromEntries([...document.querySelectorAll('#t thead th[data-key]')].map((cell) => [cell.dataset.key, Math.round(cell.getBoundingClientRect().width * 10) / 10])),
    more: document.querySelector('#t tbody td[data-key="tags"] .sf-table-cell-more')?.textContent ?? '',
    over: (({scrollWidth, clientWidth}) => scrollWidth - clientWidth)(document.querySelector('#t thead').closest('table').parentElement),
  }));
  const say = (what, now) => console.log(JSON.stringify({probe: 'table-declared-drag', engine: scene.engine, scene: scene.name, what, ...now}));
  const stands = (now, what) => { say(what, now); want(Math.abs(now.widths.tags - 144) <= 1, `${what}: the declared column is not at its 144`, now); };
  const drag = async (key, by, before, others) => {
    const what = `«${key}» dragged`;
    const edge = page.locator(`#t thead th[data-key="${key}"] .sf-table-column-resizer`);
    await edge.scrollIntoViewIfNeeded();
    const box = await edge.boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + by * (scene.rtl ? -1 : 1), y, {steps: 8});
    await page.waitForTimeout(150);
    const held = await look();
    await page.mouse.up();
    await page.waitForTimeout(700);
    const after = await look();
    for (const [now, when] of [[held, 'held'], [after, 'let go']]) {
      stands(now, `${what}, ${when}`);
      want(Math.abs(now.widths[key] - before.widths[key] - by) <= 2, `${what}, ${when}: it does not follow the mouse`, {before, now});
      if (!scene.short) for (const other of others) want(Math.abs(now.widths[other] - before.widths[other]) <= 1, `${what}, ${when}: ${other} has another width`, {before, now});
    }
    return after;
  };
  await ready();
  const before = await look();
  stands(before, 'opened');
  want(/^\+\d+$/u.test(before.more), 'the values fold (else the scene says nothing)', before);
  want(scene.short ? before.over > 1 : before.over <= 1, 'the window has the room this scene is about', before);
  const one = await drag('code', 40, before, ['title', 'owner']);
  const two = await drag('owner', 30, one, ['title', 'code']);
  await page.reload();
  await ready();
  const again = await look();
  stands(again, 'opened again');
  if (!scene.short) for (const key of ['title', 'code', 'owner']) want(Math.abs(again.widths[key] - two.widths[key]) <= 1, `opened again: ${key} has another width`, {two, again});
}});
