#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// «Выбраны все N», and one record taken off: the choice of all does not come
// back, and the action does not reach that record. By real presses, over a
// host that holds its answer until it is let go; the table and the cards, the
// part written in the page and the one the view made:
// - taken off while the answer to the switch back is on its way;
// - taken off in the very frame the next page's records are drawn in (a press
//   no hand makes so soon: by the box's own click in the page).
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({start}) => `<main id="root">
<sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" layout="${start}">
  <sf-view-${start} slot="content" aria-label="Заказы"></sf-view-${start}>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var rows=[];for(var i=1;i<=60;i+=1)rows.push({id:'r'+i,revision:'1',actions:[],title:'Заказ '+i});
  var gate=null,open=null;
  window.writes=[];
  window.hold=function(){gate=new Promise(function(done){open=done})};
  window.letGo=function(){gate=null;open()};
  var port={version:'1.20.0',capabilities:['row-actions','bulk-under-filter'],
    describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},
    raise:function(intent,p){
      if(intent.indexOf('bulk.')===0){window.writes.push({intent:intent,ids:(p.record_ids||[]).slice()});return Promise.resolve({answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      return Promise.resolve(gate).then(function(){
        var q=p.query,size=Number(q.per_page)||10,page=Number(q.page)||1;
        return {answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],total:rows.length,total_exact:true,
          records:JSON.parse(JSON.stringify(rows.slice((page-1)*size,page*size))),
          echo:{filters_chosen:[],filters:{},search:'',sort:[],page:page,per_page:size}}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script>`;

const PAGES = [{width: 1440, theme: 'light', loads: 3}, {width: 768, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 3}];
const WORDS = {table: 'Таблица', cards: 'Карточки'};
const scenes = [];
for (const kind of ['table', 'cards']) for (const start of ['table', 'cards']) for (const page of PAGES) scenes.push({...page, kind, start, name: `${kind}, ${start} written in the page`});

// Firefox and WebKit play each scene once, at 1440 and 390, light; ENGINE=<name> runs one browser.
const OTHERS = ['firefox', 'webkit'];
for (const one of [...scenes]) { one.engines = ['chromium']; if (one.width !== 768 && one.theme === 'light') scenes.push({...one, loads: 1, engines: OTHERS}); }

await probe({ok: 'VIEW_FOR_ALL_TAKEN_OFF_OK', engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', ...OTHERS], body, scenes, steps: async ({page, scene, phone, want, press}) => {
  const {kind, start} = scene;
  const other = kind === 'table' ? 'cards' : 'table';
  const seen = (css) => page.locator(css).filter({visible: true});
  const css = (on, id) => (on === 'table' ? `#v sf-view-table :is(tbody tr, li)[data-row-id${id ? `="${id}"` : ''}]` : `#v .sf-view-cards__card[data-id${id ? `="${id}"` : ''}]`);
  // The drawn box, not its label: while an answer is awaited the label of a table made anew is 0 wide. A list of one field stays a table on a phone.
  const box = (on, id) => seen(on === 'table' ? `${css(on, id)} :is(td[data-key="select"], .sf-table-list-select) .sf-checkbox-box` : `${css(on, id)} .sf-checkbox-box`);
  const settled = () => page.waitForTimeout(700);
  const bar = () => page.evaluate(() => {
    const node = document.querySelector('#v sf-bulk-actions');
    return {all: node?.hasAttribute('all-selected') ?? false, count: Number(node?.getAttribute('count') ?? 0)};
  });
  const act = async (words) => {
    const own = seen('#v sf-bulk-actions button').filter({hasText: words});
    const icon = seen(`#v sf-bulk-actions button[aria-label^="${words}"]`);
    if (await own.count()) await press(own);
    else if (await icon.count()) await press(icon);
    else {
      await press(seen('#v sf-bulk-actions .sf-bulk-actions__more button'));
      await press(page.getByRole('menuitem').filter({visible: true, hasText: words}));
    }
    await settled();
  };
  const turn = async (on) => {
    const inRow = seen(`#v sf-segmented[data-kinds] button[data-sf-button-group-value="${on}"]`);
    const menu = seen('#v .sf-view-head-kind-menu button');
    if (!await inRow.count() && !await menu.count()) { await press(seen('#v sf-button-icon.sf-view-head-zone-toggle button')); await page.waitForTimeout(400); }
    if (await inRow.count()) await press(inRow);
    else { await press(menu); await press(page.getByRole('menuitemradio', {name: WORDS[on]}).filter({visible: true})); }
  };
  const ready = async () => {
    await page.goto('about:blank');
    await page.goto('http://probe.test/');
    await box(start).first().waitFor({timeout: 20000});
    await page.evaluate(() => document.fonts.ready);
    if (start !== kind) { await turn(kind); await box(kind).first().waitFor(); }
    await settled();
    if (kind === 'table') await press(seen('#v :is(.sf-table-list-head, thead th[data-key="select"]) label.sf-checkbox'));
    else { const cards = await seen(css('cards')).count(); for (let at = 0; at < cards; at += 1) await press(box('cards').nth(at)); }
    await settled();
    await act('Выбрать все');
    want((await bar()).all, 'the scene: all are chosen', await bar());
  };
  const archived = async (off) => {
    const now = await bar();
    want(!now.all && now.count > 0, 'the bar counts the marked, not all', now);
    await act('В архив');
    const sent = await page.evaluate(() => window.writes);
    want(sent.length === 1 && sent[0].intent === 'bulk.apply_selected' && sent[0].ids.length === now.count && !sent[0].ids.includes(off),
      'the action goes once, to the marked ones, without the one taken off', sent);
  };

  await ready();
  await turn(other);
  await box(other).first().waitFor();
  await settled();
  await page.evaluate(() => window.hold());
  await turn(kind);
  await box(kind, 'r2').first().waitFor();
  await settled();
  await press(box(kind, 'r2'));
  await page.waitForTimeout(250);
  await page.evaluate(() => window.letGo());
  await settled();
  await archived('r2');

  await ready();
  const first = await page.evaluate((all) => document.querySelectorAll(all).length, css(kind)) + 1;
  await page.evaluate(({card, label}) => {
    const look = () => {
      const at = document.querySelector(card)?.querySelector(label);
      const input = at?.querySelector('input') ?? at;
      if (input?.checked) { input.click(); window.pressed = true; } else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, {card: css(kind, `r${first}`), label: kind === 'table' ? ':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox' : 'label.sf-checkbox'});
  await press(seen('#v > sf-pagination nav .sf-pagination-direction--next button'));
  await page.waitForFunction(() => window.pressed === true);
  await settled();
  await archived(`r${first}`);
}});
