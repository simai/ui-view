#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. A table the page wrote itself, left for the cards and come back to with the
// same rows (sf-view 1.57.21): a new mark showed and was not counted -- three boxes on, the
// bar said two, the action went to two. By real presses on the head's switch of kinds, on the
// boxes and on the bar:
// - two marked, the cards, back: the two are on and counted;
// - a third marked: three on, the bar says 3, and the action goes to the three;
// - there and back again, one taken off: two on, the bar says 2, and the action goes to them.
// Expected red on View 1.29.1 and 1.30.1 (e75569bc). As the desk's scene "again table" in
// ui-control 2026-12-30-view-1301-build. The unit scenes: marks-of-kind-put-aside.
import {probe} from '../fixtures/probe-stand.mjs';

const body = `<main><sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages">
  <sf-view-table slot="content" aria-label="Страницы"></sf-view-table>
  <sf-pagination slot="pagination" page-size="20"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var rows=[];for(var i=1;i<=12;i+=1)rows.push({id:'p'+i,revision:'1',actions:['view'],title:'Страница '+i});
  window.writes=[];window.asked=[];
  var port={version:'1.16.0',capabilities:['row-actions'],
    describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},
    raise:function(intent,p){
      if(intent.indexOf('bulk.')===0){window.writes.push({intent:intent,ids:(p.record_ids||[]).slice()});return Promise.resolve({answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query;window.asked.push((q.view||{}).type||null);
      return new Promise(function(done){setTimeout(function(){done({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],
        total:rows.length,total_exact:true,records:JSON.parse(JSON.stringify(rows)),
        echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:20}}})},60)})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port);
    window.own=document.querySelector('#v sf-view-table')});
})();
</script>`;

const scenes = [{width: 1440, theme: 'light', loads: 3}, {width: 390, theme: 'light', loads: 3}];
await probe({ok: 'VIEW_OWN_TABLE_BACK_OK', body, scenes, engines: ['chromium', 'webkit'], steps: async ({page, want, press}) => {
  const seen = (css) => page.locator(css).filter({visible: true});
  const rows = () => seen('#v sf-view-table :is(tbody tr, li)[data-row-id]');
  const box = async (id) => {
    await press(seen(`#v sf-view-table :is(tbody tr, li)[data-row-id="${id}"]`).locator(':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox'));
    await page.waitForTimeout(400);
  };
  // The head's own switch: a segment where it is shown, else its line in the menu of a narrow head.
  const kind = async (name, label) => {
    if (!await seen('#v .sf-view-head-kind-menu button, #v sf-segmented[data-kinds] button').count()) {
      await press(seen('#v .sf-view-head-zone-toggle :is(button, a), #v .sf-view-head-zone-toggle'));
      await page.waitForTimeout(600);
    }
    const segment = seen(`#v sf-segmented[data-kinds] button[data-sf-button-group-value="${name}"]`);
    if (await segment.count()) await press(segment);
    else {
      await press(seen('#v .sf-view-head-kind-menu button'));
      await page.waitForTimeout(400);
      await press(page.getByRole('menuitemradio').filter({visible: true, hasText: label}));
    }
    await page.waitForTimeout(900);
  };
  const away = async () => {
    await kind('cards', 'Карточки');
    want(await seen('#v .sf-view-cards__card').count() === 12, 'the scene tries nothing: the cards are not on screen');
    await kind('table', 'Таблица');
    await rows().first().waitFor();
    want(await page.evaluate(() => document.querySelector('#v sf-view-table') === window.own), 'the scene tries nothing: it is not the table the page wrote');
  };
  const now = () => page.evaluate(() => {
    const drawn = (node) => node.getClientRects().length > 0;
    return {on: [...document.querySelectorAll('#v sf-view-table :is(tbody tr, li)[data-row-id]')].filter((row) => drawn(row) && row.querySelector(':is(td[data-key="select"], .sf-table-list-select) input')?.checked).map((row) => row.dataset.rowId).sort(),
      bar: Number([...document.querySelectorAll('#v sf-bulk-actions')].find((one) => [...one.querySelectorAll('button')].some(drawn))?.getAttribute('count') ?? 0)};
  });
  const archive = async () => {
    const own = seen('#v sf-bulk-actions button').filter({hasText: 'В архив'});
    const icon = seen('#v sf-bulk-actions button[aria-label^="В архив"]');
    if (await own.count()) await press(own);
    else if (await icon.count()) await press(icon);
    else {
      await press(seen('#v sf-bulk-actions .sf-bulk-actions__more button'));
      await press(page.getByRole('menuitem').filter({visible: true, hasText: 'В архив'}));
    }
    await page.waitForTimeout(700);
    return page.evaluate(() => window.writes.splice(0).map(({ids}) => [...ids].sort()));
  };
  const says = async (ids, what) => {
    const got = await now();
    want(JSON.stringify(got) === JSON.stringify({on: ids, bar: ids.length}), what, got);
  };
  const goes = async (ids, what) => {
    const sent = await archive();
    want(JSON.stringify(sent) === JSON.stringify([ids]), what, sent);
  };

  await rows().first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  await box('p1');
  await box('p2');
  await says(['p1', 'p2'], 'the scene tries nothing: two are not marked');
  await away();
  await says(['p1', 'p2'], 'back on the table its two marks are not there or not counted');
  await box('p3');
  await says(['p1', 'p2', 'p3'], 'the new mark shows and is not counted');
  await goes(['p1', 'p2', 'p3'], 'the action does not go to the three marked');

  // The action done, its marks may go: marked afresh for the second way there and back.
  for (const id of ['p1', 'p2', 'p3']) if (!(await now()).on.includes(id)) await box(id);
  await says(['p1', 'p2', 'p3'], 'the scene tries nothing: three are not marked');
  await away();
  await box('p1');
  await says(['p2', 'p3'], 'the mark taken off is still counted');
  await goes(['p2', 'p3'], 'the action does not go to the two left');
}});
