#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. C453 and C441 (VL-110, VL-126): with rows marked the bar stands in a row of its
// own under the views row, which stays where it was; the table begins below it, the gap above the
// bar and the one under it are one (--sf-space-1/2), and the bar is as tall as the views row; while
// the page scrolls the bar stays at the top and the table's head right under it; × takes the bar
// away and the table is back where it was. A phone has no views row on show until it is asked for:
// the two heights are not compared there, and that is said as SKIPPED. Of four actions «Удалить» is the last line of «⋯» and red, asks first, and nothing is
// deleted before the answer.
import {probe} from '../fixtures/probe-stand.mjs';

const body = `<main><sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages" size="1/2">
  <sf-view-table slot="content" aria-label="Страницы"></sf-view-table><sf-pagination slot="pagination" page-size="50"></sf-pagination></sf-view></main>
<script>
(function(){
  var ALL=[];window.writes=[];for(var i=1;i<=120;i++)ALL.push({id:'r'+i,revision:'1',actions:['view'],title:'Страница '+i});
  var port={version:'1.20.0',capabilities:['row-actions','bulk-under-filter'],describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},raise:function(intent,p){
    if(p.action_id==='delete'&&!p.confirm){window.asks=(window.asks||0)+1;return Promise.resolve({answer:'refused',reason:'confirm_required',data:{confirm:{digest:'d1',summary:'Удалить страницы'}}})}
    if(intent!=='query.change'){window.writes.push({intent:intent,action:p.action_id});return Promise.resolve({answer:'applied'})}
    var q=p.query||{},per=+q.per_page||50,page=+q.page||1;
    return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],records:ALL.slice((page-1)*per,page*per),total:ALL.length,total_exact:true,
      echo:{filters_chosen:[],filters:{},search:'',sort:[],page:page,per_page:per}}})}};
  customElements.whenDefined('sf-view').then(function(){var v=document.getElementById('v');
    v.bulkActions=[{id:'delete',label:'Удалить',icon:'delete'},{id:'archive',label:'В архив',icon:'archive'},{id:'restore',label:'Восстановить',icon:'restore'},{id:'publish',label:'Опубликовать',icon:'publish'}];v.setHostPort(port)});
})();
</script>`;

await probe({ok: 'VIEW_BULK_ROW_PLACE_OK', body, scenes: [1440, 768, 390].map((width) => ({width, theme: 'light', loads: 3})), steps: async ({page, phone, want, press}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const rows = () => seen('#v sf-view-table :is(tbody tr, li)[data-row-id]');
  const places = () => page.evaluate(() => {
    const box = (node) => { if (!node?.getClientRects().length) return null; const {top, bottom} = node.getBoundingClientRect(); return {top: Math.round(top * 10) / 10, bottom: Math.round(bottom * 10) / 10}; };
    const head = document.querySelector('#v .sf-view-head'); const host = head?.querySelector(':scope > sf-bulk-actions'); const bar = box(host?.querySelector('.sf-bulk-actions'));
    const above = [...(head?.children ?? [])].filter((node) => node !== host && node.getClientRects().length).map(box).sort((a, b) => b.bottom - a.bottom)[0] ?? null;
    const gauge = document.createElement('div'); gauge.style.cssText = 'position:absolute;inline-size:var(--sf-space-1\\/2)'; document.body.append(gauge); const step = gauge.getBoundingClientRect().width; gauge.remove();
    return {bar, above, table: box(document.querySelector('#v sf-view-table > .sf-table')), views: box(head?.querySelector(':scope > .sf-view-head-zone')),
      heads: box([...document.querySelectorAll('#v sf-view-table :is(thead, .sf-table-list-head)')].find((node) => node.getClientRects().length)), marked: document.getElementById('v').markedIds?.length ?? null, step, last: Boolean(host && !host.nextElementSibling)};
  });
  await rows().first().waitFor({timeout: 20000}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  // The views row is the one its button in the head opens.
  const toggle = seen('#v .sf-view-head-zone-toggle button');
  if (!phone && !(await places()).views && await toggle.count()) { await press(toggle); await page.waitForTimeout(700); }
  const before = await places();
  want(!before.bar && before.above, 'the scene: nothing marked, no bar', before);
  await press(rows().first().locator(phone ? '.sf-table-list-select label.sf-checkbox' : 'td[data-key="select"] label.sf-checkbox'));
  await page.waitForTimeout(700);
  const now = await places();
  want(now.bar && now.last, 'the bar is the last row of the head', now);
  if (now.bar && now.above && before.above) {
    want(Math.abs(now.above.top - before.above.top) <= 1 && Math.abs(now.above.bottom - before.above.bottom) <= 1, 'the views row stays where it was', {before, now});
    want(now.step > 0 && Math.abs(now.bar.top - now.above.bottom - now.step) <= 1, 'the gap above the bar is the step of the system', now);
    want(Math.abs(now.table.top - now.bar.bottom - now.step) <= 1, 'the gap under the bar is the same', now);
  }
  if (now.views && now.bar) want(Math.abs((now.views.bottom - now.views.top) - (now.bar.bottom - now.bar.top)) <= 1, 'the bar is as tall as the views row', now);
  else if (phone) console.log('SKIPPED 390: no views row on show, the heights are not compared');
  else want(false, 'the scene: the views row is on show', now);
  await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(400);
  const scrolled = await places(); const y = await page.evaluate(() => scrollY);
  want(y > 400, 'the scene: the page scrolls', y);
  want(scrolled.bar && scrolled.bar.top >= -1 && scrolled.bar.bottom <= 300, 'the bar stays at the top while the page scrolls', scrolled);
  const under = scrolled.heads && scrolled.bar ? scrolled.heads.top - scrolled.bar.bottom : null;
  // The list of a phone has no columns' head; its line of choosing goes with the rows.
  if (phone) console.log('SKIPPED 390: a list has no columns\' head to stand under the bar');
  else want(under !== null && under >= -1 && under <= scrolled.step + 1, "while the page scrolls the table's head is right under the bar", {under, scrolled});

  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  await press(seen('#v sf-bulk-actions [data-sf-bulk-action="clear"] button, #v sf-bulk-actions button[data-sf-bulk-action="clear"]')); await page.waitForTimeout(700);
  const after = await places();
  want(!after.bar && after.marked === 0, '× takes the bar and the marks away', after);
  want(after.table && before.table && Math.abs(after.table.top - before.table.top) <= 1, 'the table is back where it was', {before, after});
  await press(rows().first().locator(phone ? '.sf-table-list-select label.sf-checkbox' : 'td[data-key="select"] label.sf-checkbox')); await page.waitForTimeout(700);

  await press(seen('#v sf-bulk-actions .sf-bulk-actions__more button')); await page.waitForTimeout(500);
  const lines = await page.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].filter((node) => node.getClientRects().length).map((node) => ({text: node.textContent.trim(),
    ink: getComputedStyle([...node.querySelectorAll('*')].find((one) => one.childNodes.length === 1 && one.firstChild.nodeType === 3 && /\p{L}/u.test(one.textContent) && !one.matches('i')) ?? node).color})));
  const own = lines.at(-1); const ink = (/\d+(?:\.\d+)?/gu); const [red, green, blue] = (own?.ink.match(ink) ?? []).map(Number);
  want(lines.length > (phone ? 1 : 0) && /Удалить/u.test(own.text) && lines.filter((one) => /Удалить/u.test(one.text)).length === 1, '«Удалить» is the last line of «⋯»', lines);
  want(red > green * 1.5 && red > blue * 1.5, '«Удалить» is red', own);
  await press(page.getByRole('menuitem').filter({visible: true, hasText: 'Удалить'})); await page.waitForTimeout(700);
  want(await page.locator('[role=dialog] button').filter({visible: true, hasText: 'Подтвердить'}).count() === 1, 'the delete asks first');
  want((await page.evaluate(() => window.writes)).length === 0, 'nothing is deleted before the answer', await page.evaluate(() => window.writes));
}});
