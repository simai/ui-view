#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// Records marked while the answer to a switch of the kind is on its way
// (acceptance, 2026-12-30). The board and the calendar took the marks back to
// what they were before the switch, and the action went to those. By real
// presses, over a host that holds its answer until it is let go: the table to
// the board and to the calendar (its list), and back; the part written in the
// page and the one the view made.
// - Two marked before; on the way one is taken off and two are marked, and the
//   answer comes without one of these: the bar says two, and the action goes to
//   the host once with the two;
// - one marked on the way, which the answer does not have: no bar.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({start}) => `<main id="root">
<sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" layout="${start}">
  <sf-view-${start} slot="content" aria-label="Заказы"></sf-view-${start}>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var now=new Date(),day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  var rows=[];for(var i=1;i<=6;i+=1)rows.push({id:'r'+i,revision:'1',actions:[],title:'Заказ '+i,status:'new',day:day});
  var columns=[{key:'title',label:'Название',role:'title'},{key:'status',label:'Состояние',property_type:'choice',options:[{value:'new',label:'Новый'}]},{key:'day',label:'День',property_type:'date'}];
  var gate=null,open=null;
  window.writes=[];window.asked=0;
  window.hold=function(){gate=new Promise(function(done){open=done})};
  window.letGo=function(gone){rows=rows.filter(function(row){return row.id!==gone});gate=null;open()};
  var port={version:'1.16.0',capabilities:['row-actions'],
    describe:function(){return {fields:[],layouts:['table','board','calendar'],permissions:{}}},
    raise:function(intent,p){
      if(intent==='bulk.apply_selected'){window.writes.push(p.record_ids.slice().sort());return Promise.resolve({answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      window.asked+=1;
      return Promise.resolve(gate).then(function(){
        var q=p.query,undated=q.window&&q.window.undated,found=undated?[]:JSON.parse(JSON.stringify(rows));
        return {answer:'applied',sequence:p.sequence,data:{columns:columns,total:found.length,total_exact:true,records:found,
          lanes:[{value:'new',label:'Новый',records:found,total:found.length}],
          layouts:{board:{lane_field:'status',card_fields:[]},calendar:{date_field:'day',mode:'list'}},
          echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:10}}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script>`;

const PAGES = [{width: 1440, theme: 'light', loads: 3}, {width: 1440, theme: 'dark', loads: 1}, {width: 768, theme: 'light', loads: 1}, {width: 390, theme: 'light', loads: 3}];
const WORDS = {table: 'Таблица', board: 'Канбан', calendar: 'Календарь'};
const scenes = [];
for (const kind of ['board', 'calendar']) for (const start of ['table', kind]) for (const to of [kind, 'table']) for (const page of PAGES) {
  scenes.push({...page, kind, start, to, name: `${start} written in the page, to ${to}${to === 'table' ? ` from ${kind}` : ''}`});
}

// Firefox and WebKit play each scene once, at 1440 and 390, light; ENGINE=<name> runs one browser.
const OTHERS = ['firefox', 'webkit'];
for (const one of [...scenes]) { one.engines = ['chromium']; if (one.width !== 768 && one.theme === 'light') scenes.push({...one, loads: 1, engines: OTHERS}); }

await probe({ok: 'VIEW_MARKS_ON_THE_WAY_OK', engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', ...OTHERS], body, scenes, steps: async ({page, scene, want, press}) => {
  const {kind, start, to} = scene;
  const from = to === 'table' ? kind : 'table';
  // The drawn box, not its label: while an answer is awaited the label of a table made anew is 0 wide.
  const box = (on, id) => page.locator(on === 'table'
    ? `#v sf-view-table :is(tbody tr, li)[data-row-id="${id}"] :is(td[data-key="select"], .sf-table-list-select) .sf-checkbox-box`
    : `#v sf-view-${on} sf-checkbox[data-box="${id}"] label`).filter({visible: true});
  const mark = async (on, id) => { await press(box(on, id)); await page.waitForTimeout(250); };
  const shown = async (on, id = 'r2') => { await box(on, id).first().waitFor(); await page.waitForTimeout(500); };
  const turn = async (on) => {
    const inRow = page.locator(`#v sf-segmented[data-kinds] button[data-sf-button-group-value="${on}"]`).filter({visible: true});
    const menu = page.locator('#v .sf-view-head-kind-menu button').filter({visible: true});
    if (!await inRow.count() && !await menu.count()) {
      await press(page.locator('#v sf-button-icon.sf-view-head-zone-toggle button').filter({visible: true}));
      await page.waitForTimeout(400);
    }
    if (await inRow.count()) await press(inRow);
    else {
      await press(menu);
      await press(page.getByRole('menuitemradio', {name: WORDS[on]}).filter({visible: true}));
    }
  };
  // The bar on screen, the list's or the part's own, and the number it says.
  // By its drawn strip: the list's own element stays in the head with its spoken line and no strip, and was read instead.
  const bar = page.locator('#v sf-bulk-actions').filter({has: page.locator('.sf-bulk-actions').filter({visible: true})});
  const count = async () => (await bar.count() ? Number(await bar.first().getAttribute('count')) : 0);
  // The board and the calendar have a bar of their own, with the actions the page gives them.
  const give = () => page.evaluate(() => {
    for (const part of document.querySelectorAll('#v sf-view-board, #v sf-view-calendar')) part.actions = [{id: 'archive', text: 'В архив', icon: 'archive'}];
  });
  const archive = async () => {
    await give();
    await page.waitForTimeout(300);
    const own = bar.locator('button:visible').filter({hasText: 'В архив'});
    const icon = bar.locator('button[aria-label^="В архив"]:visible');
    if (await own.count()) await press(own);
    else if (await icon.count()) await press(icon);
    else {
      await press(bar.locator('.sf-bulk-actions__more button:visible'));
      await press(page.getByRole('menuitem').filter({visible: true, hasText: 'В архив'}));
    }
    await page.waitForTimeout(700);
  };
  // Both kinds drawn once, so each has its records while the next answer is awaited;
  // `before` are marked in the kind gone to, and the one left is on screen.
  const ready = async (before) => {
    await page.goto('about:blank');
    await page.goto('http://probe.test/');
    await shown(start);
    await page.evaluate(() => document.fonts.ready);
    if (start !== to) { await turn(to); await shown(to); }
    for (const id of before) await mark(to, id);
    await turn(from);
    await shown(from);
    want(await count() === 0, 'the marks of one kind are not the other\'s', await count());
    const asked = await page.evaluate(() => { window.hold(); return window.asked; });
    await turn(to);
    await shown(to);
    want(await page.evaluate(() => window.asked) > asked, 'the scene: the switch asked the host, and its answer is awaited');
  };
  const answer = async (gone) => {
    await page.evaluate((id) => window.letGo(id), gone);
    await box(to, gone).first().waitFor({state: 'detached'});
    await page.waitForTimeout(700);
  };
  const boxed = (id) => page.locator(to === 'table'
    ? `#v sf-view-table :is(tbody tr, li)[data-row-id="${id}"] :is(td[data-key="select"], .sf-table-list-select) input`
    : `#v sf-view-${to} sf-checkbox[data-box="${id}"] input`).first().isChecked();

  await ready(['r1', 'r2']);
  want(await count() === 2, 'on the way: the marks made before are shown', await count());
  await mark(to, 'r1');
  await mark(to, 'r3');
  await mark(to, 'r4');
  want(await count() === 3, 'on the way: one taken off, two more marked', await count());
  await answer('r4');
  want(await count() === 2, 'the answer is here: the bar counts the two', await count());
  const boxes = {r1: await boxed('r1'), r2: await boxed('r2'), r3: await boxed('r3')};
  want(!boxes.r1 && boxes.r2 && boxes.r3, 'the boxes say what the person marked', boxes);
  await archive();
  const sent = await page.evaluate(() => window.writes);
  want(JSON.stringify(sent) === '[["r2","r3"]]', 'the action goes once, with these two', sent);

  await ready([]);
  await mark(to, 'r4');
  want(await count() === 1, 'on the way: one is marked', await count());
  await answer('r4');
  want(await count() === 0, 'the answer does not have it: nothing is marked', await count());
  want((await page.evaluate(() => window.writes)).length === 0, 'and nothing was sent');
}});
