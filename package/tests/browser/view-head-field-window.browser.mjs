#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. C444 (VL-125): the window of a field in the list head: the Framework's filter
// window, whose styles are new in View 1.31.0. A text field: the line «Условие: …» with the condition in words, another one
// picked from it is said and goes to the host; a yes-or-no field: «Да», «Нет», «Не задано», the
// last goes as null and is ticked in the window opened again. The line and the rows are inside
// the window and above «Применить». Real presses, 1440 and 390.
import {probe} from '../fixtures/probe-stand.mjs';

const body = `<main><sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2">
  <sf-view-table slot="content" aria-label="Заказы"></sf-view-table></sf-view></main>
<script>
(function(){
  var F=[{key:'note',label:'Заметка',type:'string',filter:{control:'text',operators:['contains','eq'],defaultOperator:'contains'}},{key:'paid',label:'Оплачен',type:'boolean',filter:{}}];window.asked=[];
  var port={version:'1.19.0',capabilities:['row-actions'],describe:function(){return {fields:F,layouts:['table'],permissions:{}}},raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
    if(intent!=='query.change')return Promise.resolve({answer:'applied'});var q=p.query||{};window.asked.push(q.filters||{});
    return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Заказ',role:'title'}],records:[{id:'r1',revision:'1',actions:['view'],title:'Заказ 1'}],total:1,total_exact:true,
      echo:{filters_chosen:['note','paid'],filters:q.filters||{},search:'',sort:[],page:1,per_page:20}}})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'VIEW_HEAD_FIELD_WINDOW_OK', body, scenes: [1440, 390].map((width) => ({width, theme: 'light', loads: 3})), steps: async ({page, want, press}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const open = async (key) => { await press(seen(`#v .sf-view-head-fields :is(button[data-field="${key}"], [data-field="${key}"] button)`)); await seen('.sf-filter-window').waitFor(); await page.waitForTimeout(700); };
  const apply = async () => { await press(seen('.sf-filter-window-footer button').filter({hasText: /^\s*Применить/u})); await page.waitForTimeout(700); };
  const last = () => page.evaluate(() => window.asked.at(-1));
  // The words of the line with its caption, which the sheet draws before them, and the places.
  const look = (css) => page.evaluate((what) => {
    const show = (node) => node.getClientRects().length > 0; const box = (node) => { const {top, bottom, left, right} = node.getBoundingClientRect(); return {top, bottom, left, right}; };
    const area = [...document.querySelectorAll('.sf-filter-window')].find(show); const foot = [...document.querySelectorAll('.sf-filter-window-footer')].find(show); if (!area || !foot) return null;
    // The window is what carries the surface: on a phone the line runs to its edges, past the padding of the area.
    let frame = area; while (frame.parentElement && /^(transparent|rgba\(.*, 0\))$/u.test(getComputedStyle(frame).backgroundColor)) frame = frame.parentElement;
    return {area: box(area), frame: box(frame), foot: box(foot), list: box(document.getElementById('v')), parts: [...area.querySelectorAll(what)].filter(show).map((node) => ({...box(node), text: node.innerText.replace(/\s+/gu, ' ').trim(),
      drawn: [node, ...node.querySelectorAll('*')].flatMap((one) => ['::before', '::after'].map((side) => getComputedStyle(one, side).content)).filter((one) => /\p{L}/u.test(one) && one !== 'none' && one !== 'normal').join(' ')}))};
  }, css);
  // On a wide screen the surface found is a window over the list: narrower than it, so never the page itself.
  const inside = (got) => Boolean(got?.parts.length) && (page.viewportSize().width < 768 || got.frame.right - got.frame.left < got.list.right - got.list.left) && got.parts.every((one) => one.left >= got.frame.left - 1 && one.right <= got.frame.right + 1 && one.top >= got.area.top - 1 && one.bottom <= got.foot.top + 1);
  await seen('#v .sf-view-head-fields [data-field="note"]').first().waitFor({timeout: 20000}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);

  await open('note');
  const LINE = '.sf-filter-window-condition > *'; const first = await look(LINE); const [was, next] = ['содержит', 'равно'];
  want(first?.parts.length === 1 && /Условие:/u.test(`${first.parts[0].drawn} ${first.parts[0].text}`) && first.parts[0].text.toLowerCase().includes(was.toLowerCase()), 'the line «Условие: …» says the condition', {was, first});
  want(inside(first), 'the line is inside the window, above the buttons', first);
  await press(seen('.sf-filter-window-condition .sf-dropdown-field')); await page.waitForTimeout(500);
  await press(seen('[role="listbox"] [role="option"]').filter({hasText: new RegExp(`^\\s*${next}\\s*$`, 'u')})); await page.waitForTimeout(500);
  const second = await look(LINE);
  want(second?.parts[0]?.text.toLowerCase().includes(next.toLowerCase()), 'the line says the condition picked', {next, second});
  const field = seen('.sf-filter-window :is(input[type="text"], input:not([type]))').last(); await press(field); await page.keyboard.type('Срочно', {delay: 20}); await page.waitForTimeout(300);
  await apply();
  const kept = await last(); want(kept.note?.operator === 'eq' && JSON.stringify(kept.note).includes('Срочно'), 'the condition picked goes to the host with its text', kept);

  await open('paid');
  const ROWS = '.sf-choice-row'; const rows = await look(ROWS); const names = ['Да', 'Нет', 'Не задано'];
  want(rows?.parts.length === 3 && names.every((name, index) => rows.parts[index].text.startsWith(name)), 'the rows are «Да», «Нет», «Не задано»', rows);
  want(inside(rows), 'the rows are inside the window, above the buttons', rows);
  await press(seen('.sf-filter-window').getByText('Не задано', {exact: true})); await page.waitForTimeout(300);
  await apply();
  const sent = await last();
  want(sent.paid?.operator === 'in' && JSON.stringify(sent.paid.values) === '[null]' && sent.note?.operator === 'eq', '«Не задано» goes to the host as null, the other condition beside it', sent);
  await open('paid');
  const ticked = await page.evaluate(() => [...document.querySelectorAll('.sf-filter-window input[type="checkbox"]')].map((node) => node.checked));
  want(JSON.stringify(ticked) === '[false,false,true]', '«Не задано» is ticked in the window opened again', ticked);
}});
