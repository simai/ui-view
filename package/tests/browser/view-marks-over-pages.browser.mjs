#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// An action over marks of two pages (sf-view 1.56.8). The bar counted them all
// and the action went nowhere: the view refused it itself. By real presses, in
// a table and in cards, the second part come by the page's button or by
// «Показать ещё», over a host that compares every revision:
// - two marked on the first part and one on the second: the bar says 3, and the
//   action goes to the host once with the three records and their revisions;
// - a marked record of the first page changed elsewhere meanwhile: the host
//   refuses the whole batch, nothing is written, the marks stay, the bar says
//   it of the records by name; the page read again, the action is done;
// - the host does a part (one of the three goes): the marks of the others stay,
//   and after the first page is read again the bar counts the two left;
// - another search: no bar, nothing to send.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({kind}) => `<main id="root">
<sf-view id="v" aria-label="Страницы" heading="Страницы" head="list" collection="pages" size="1/2" layout="${kind}">
  <sf-view-${kind} slot="content" aria-label="Страницы"></sf-view-${kind}>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var rows=[];for(var i=1;i<=60;i+=1)rows.push({id:'p'+i,revision:'1',actions:[],title:'Страница '+i});
  window.writes=[];window.part=null;
  window.change=function(id){rows.forEach(function(row){if(row.id===id)row.revision=String(Number(row.revision)+1)})};
  var port={version:'1.16.0',capabilities:['row-actions'],
    describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},
    raise:function(intent,p){
      if(intent==='bulk.apply_selected'){
        var stale=rows.filter(function(row){return p.record_ids.indexOf(row.id)>=0&&p.revisions[row.id]!==row.revision});
        window.writes.push({ids:p.record_ids.slice(),revisions:Object.assign({},p.revisions),done:!stale.length});
        if(stale.length)return Promise.resolve({answer:'conflict',conflicts:stale.map(function(row){return {id:row.id,current_revision:row.revision}})});
        var go=window.part||p.record_ids;rows=rows.filter(function(row){return go.indexOf(row.id)<0});
        return Promise.resolve({answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query,size=Number(q.per_page)||10,page=Number(q.page)||1,found=rows.filter(function(row){return !q.search||row.title.indexOf(q.search)>=0});
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],total:found.length,total_exact:true,
        records:JSON.parse(JSON.stringify(found.slice((page-1)*size,page*size))),
        echo:{filters_chosen:[],filters:{},search:q.search||'',sort:[],page:page,per_page:size}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script>`;

const PAGES = [{width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 1},
  {width: 390, theme: 'light', loads: 3}, {width: 390, theme: 'dark', loads: 1}];
const scenes = [];
for (const kind of ['table', 'cards']) for (const by of ['page', 'more']) for (const page of PAGES) scenes.push({...page, kind, by, name: `${kind}, ${by}`});

await probe({ok: 'VIEW_MARKS_OVER_PAGES_OK', body, scenes, steps: async ({page, scene, want, press}) => {
  const {kind, by} = scene;
  const record = kind === 'cards' ? '#v .sf-view-cards__card' : '#v sf-view-table :is(tbody tr, li)[data-row-id]';
  const records = page.locator(record).filter({visible: true});
  const bar = page.locator('#v sf-bulk-actions');
  const writes = () => page.evaluate(() => window.writes);
  const count = () => page.evaluate(() => Number(document.querySelector('#v sf-bulk-actions')?.getAttribute('count') ?? 0));
  const named = (title) => records.filter({has: page.getByText(title, {exact: true})}).first();
  const shown = async (title) => { await named(title).waitFor(); await page.waitForTimeout(500); };
  const mark = async (title) => {
    await press(named(title).locator(kind === 'cards' ? 'label.sf-checkbox' : ':is(td[data-key="select"], .sf-table-list-select) label.sf-checkbox'));
    await page.waitForTimeout(250);
  };
  const turn = async (to) => {
    await press(page.locator(`#v > sf-pagination nav .sf-pagination-direction--${to} button`));
    await page.waitForTimeout(700);
  };
  const archive = async () => {
    const own = bar.locator('button:visible').filter({hasText: 'В архив'});
    const icon = bar.locator('button[aria-label^="В архив"]:visible');
    if (await own.count()) await press(own);
    else if (await icon.count()) await press(icon);
    else {
      await press(bar.locator('.sf-bulk-actions__more button:visible'));
      await press(page.getByRole('menuitem').filter({visible: true, hasText: 'В архив'}));
    }
    await page.waitForTimeout(900);
  };
  // Two records of the first part and the first of the second, by presses.
  const start = async () => {
    // The same address again is a reload, and a reload opens the page and the
    // search the list was left at (history.state); each part begins afresh.
    await page.goto('about:blank');
    await page.goto('http://probe.test/');
    await records.first().waitFor({timeout: 20000});
    await page.evaluate(() => document.fonts.ready);
    await shown('Страница 1');
    const size = await records.count();
    await mark('Страница 1');
    await mark('Страница 2');
    if (by === 'more') await press(page.locator('#v .sf-view-more-button button').filter({visible: true}));
    else await turn('next');
    const next = `Страница ${size + 1}`;
    await shown(next);
    await mark(next);
    want(await count() === 3, 'three are marked over two parts', await count());
    return ['p1', 'p2', `p${size + 1}`];
  };
  const sorted = (list) => [...(list ?? [])].sort().join();

  let three = await start();
  await archive();
  let sent = await writes();
  want(sent.length === 1 && sorted(sent[0]?.ids) === sorted(three), 'the action goes to the host with every marked record', sent);
  want(three.every((id) => sent[0]?.revisions[id] === '1'), 'each with its revision', sent);
  want(await count() === 0, 'the rows are gone, and their marks', await count());

  three = await start();
  await page.evaluate(() => window.change('p1'));
  await archive();
  sent = await writes();
  want(sent.length === 1 && sent[0].done === false, 'a record changed elsewhere: the host is asked and refuses', sent);
  want(await count() === 3, 'a refusal keeps the marks', await count());
  // «Подробнее» of the bar lists the records: by their names, also those of the other page.
  const more = bar.getByRole('button', {name: 'Подробнее'}).filter({visible: true});
  if (await more.count()) {
    await press(more);
    await page.waitForTimeout(400);
    // They stand in a window of their own; its cross closes it.
    const list = page.getByRole('dialog').filter({hasText: 'Не удалось: '});
    want(await list.getByText('Страница 2', {exact: true}).filter({visible: true}).count() > 0, 'the records of the other page are named', await list.innerText().catch(() => null));
    await press(list.locator('.sf-modal-close-button').filter({visible: true}));
    await list.waitFor({state: 'hidden'});
  } else want(false, 'the bar says what was not done', await bar.innerText().catch(() => null));
  if (by === 'page') {
    await turn('prev');
    await shown('Страница 1');
    want(await count() === 3, 'the first page again: the marks stand', await count());
    // The bar still says the refusal; the action is offered as «Повторить для 3».
    await press(bar.getByRole('button', {name: 'Повторить для 3'}).filter({visible: true}));
    await page.waitForTimeout(900);
    sent = await writes();
    want(sent.at(-1)?.done === true && sent.at(-1).revisions.p1 === '2', 'the page read again: the new revision goes and the action is done', sent);
  }

  if (by === 'page') {
    await start();
    await page.evaluate(() => { window.part = ['p1']; });
    await archive();
    want((await writes()).length === 1, 'a part done: the host was asked', await writes());
    await turn('prev');
    await shown('Страница 2');
    want(await count() === 2, 'a part done: the bar counts the two left once the page is read', await count());
  }

  await start();
  const toggle = page.locator('#v button[data-zone-toggle], #v [data-zone-toggle] button').filter({visible: true});
  const search = page.locator('#v [data-search] input').filter({visible: true});
  if (!await search.count() && await toggle.count()) { await press(toggle); await page.waitForTimeout(500); }
  await search.first().fill('Страница 5');
  await shown('Страница 50');
  want(await count() === 0 && (await writes()).length === 0, 'another search: nothing marked, nothing sent', await count());
}});
