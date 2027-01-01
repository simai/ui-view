#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A host that asks before an action over several records (confirm_required), and a record
// taken off meanwhile: the confirmed action does not reach it. By real presses, over 60
// records, 10 a page; «Выбраны все N» and three marked ones; the plain question and the one
// that asks for a reason:
// - taken off while the question is on its way: nothing is asked, nothing goes, and the
//   person is told «Действие отменено.»;
// - taken off under the open question (the window covers the list, so by the box's own click
//   in the page): confirmed, nothing goes, and the person is told;
// - the list read again under the open question: confirmed, the action goes once, to the
//   same choice;
// - nothing taken off: it goes once;
// - the four switches of the kind: all chosen, a record taken off while the answer to the
//   switch back is on its way: the confirmed action goes without it.
// Red on View 1.30.1, where the record taken off was in the confirmed action.
// Chromium, Firefox and WebKit, 1440 and 390; ENGINE=<name> runs one.
import {probe} from '../fixtures/probe-stand.mjs';

const SUMMARY = 'Действие над выбранными записями.';
const body = ({start, reason}) => `<main id="root">
<sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" layout="${start}">
  <sf-view-${start} slot="content" aria-label="Заказы"></sf-view-${start}>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var rows=[];for(var i=1;i<=60;i+=1)rows.push({id:'r'+i,revision:'1',actions:[],title:'Заказ '+i});
  var gates={};
  window.hold=function(name){var open,gate=new Promise(function(done){open=done});gates[name]={gate:gate,open:open}};
  window.letGo=function(name){var held=gates[name];delete gates[name];if(held)held.open()};
  var after=function(name,run){return Promise.resolve(gates[name]&&gates[name].gate).then(run)};
  window.asks=0;window.went=[];window.queries=0;
  var port={version:'1.20.0',capabilities:['row-actions','bulk-under-filter'],
    describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},
    raise:function(intent,p){
      if(intent.indexOf('bulk.')===0){
        if(!p.confirm){window.asks+=1;return after('question',function(){return {answer:'refused',reason:'confirm_required',data:{confirm:{digest:'d1',summary:'${SUMMARY}'${reason ? ",reason:{offered:true,required:false,max_length:200}" : ''}}}}})}
        window.went.push({intent:intent,confirm:p.confirm,ids:intent==='bulk.apply_under_filter'?rows.map(function(r){return r.id}):(p.record_ids||[]).map(String)});
        return Promise.resolve({answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      window.queries+=1;
      return after('list',function(){
        var q=p.query,size=Number(q.per_page)||10,page=Number(q.page)||1;
        return {answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'}],total:rows.length,total_exact:true,
          records:JSON.parse(JSON.stringify(rows.slice((page-1)*size,page*size))),
          echo:{filters_chosen:[],filters:{},search:'',sort:[],page:page,per_page:size}}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script>`;

const WIDE = {width: 1440, theme: 'light', loads: 1};
const PHONE = {width: 390, theme: 'light', loads: 1};
const WORDS = {table: 'Таблица', cards: 'Карточки'};
const scenes = [];
for (const page of [WIDE, PHONE]) {
  for (const way of page === WIDE ? ['before', 'under', 'reread', 'nothing'] : ['before', 'reread']) for (const all of [true, false]) for (const reason of [false, true]) {
    scenes.push({...page, way, all, reason, kind: 'table', start: 'table', name: `${way}, ${all ? 'all N' : 'the marked ones'}${reason ? ', with a reason' : ''}`});
  }
  for (const kind of ['table', 'cards']) for (const start of ['table', 'cards']) {
    scenes.push({...page, way: 'switch', all: true, reason: false, kind, start, name: `switch back to ${kind}, ${start} written in the page`});
  }
}

await probe({ok: 'VIEW_CONFIRM_TAKEN_OFF_OK', body, scenes, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, phone, want, press}) => {
  const {way, all, kind, start} = scene;
  const OFF = 'r2';
  const seen = (css) => page.locator(css).filter({visible: true});
  const css = (on, id) => (on === 'table' ? `#v sf-view-table :is(tbody tr, li)[data-row-id${id ? `="${id}"` : ''}]` : `#v .sf-view-cards__card[data-id${id ? `="${id}"` : ''}]`);
  // The drawn box, not its label: while an answer is awaited the label of a table made anew is 0 wide. A list of one field stays a table on a phone.
  const label = (on) => (on === 'table' ? ':is(td[data-key="select"], .sf-table-list-select) .sf-checkbox-box' : '.sf-checkbox-box');
  const box = (on, id) => seen(`${css(on, id)} ${label(on)}`);
  const ticked = (id) => box(kind, id).first().evaluate((node) => (node.querySelector('input') ?? node.control)?.checked ?? null);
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
  };
  // The kinds stand in the row of the view, which its button opens; folded, they are a menu there.
  const turn = async (on) => {
    const inRow = seen(`#v sf-segmented[data-kinds] button[data-sf-button-group-value="${on}"]`);
    const menu = seen('#v .sf-view-head-kind-menu button');
    if (!await inRow.count() && !await menu.count()) { await press(seen('#v sf-button-icon.sf-view-head-zone-toggle button')); await inRow.or(menu).first().waitFor(); await page.waitForTimeout(400); }
    if (await inRow.count()) await press(inRow);
    else { await press(menu); await press(page.getByRole('menuitemradio', {name: WORDS[on]}).filter({visible: true})); }
  };
  // A scene whose ground did not come about proves nothing, and says so.
  const ground = (held, words, got = null) => { if (!held) throw new Error(`the scene proves nothing: ${words} ${JSON.stringify(got)}`); };
  const question = page.getByRole('dialog').filter({visible: true, hasText: SUMMARY});
  const confirm = () => press(question.getByRole('button', {name: 'Подтвердить'}));
  const told = async () => await page.getByText('Действие отменено.').filter({visible: true}).count() > 0;
  const went = () => page.evaluate(() => window.went);

  await box(start).first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await settled();
  if (start !== kind) { await turn(kind); await box(kind).first().waitFor(); await settled(); }
  if (!all) for (const id of ['r1', OFF, 'r3']) { await press(box(kind, id)); await page.waitForTimeout(150); }
  else {
    if (kind === 'table') await press(seen('#v :is(.sf-table-list-head, thead th[data-key="select"]) label.sf-checkbox'));
    else { const cards = await seen(css('cards')).count(); for (let at = 0; at < cards; at += 1) await press(box('cards').nth(at)); }
    await settled();
    await act('Выбрать все');
  }
  await settled();
  const chosen = await bar();
  ground(all ? chosen.all : !chosen.all && chosen.count === 3, 'the choice', chosen);

  if (way === 'switch') {
    const other = kind === 'table' ? 'cards' : 'table';
    await turn(other);
    await box(other).first().waitFor();
    await settled();
    const asked = await page.evaluate(() => { window.hold('list'); return window.queries; });
    await turn(kind);
    await box(kind, OFF).first().waitFor();
    await settled();
    ground(await page.evaluate(() => window.queries) > asked, 'the switch back asks the host and its answer is awaited');
    await press(box(kind, OFF));
    await page.waitForTimeout(250);
    ground(await ticked(OFF) === false, 'the record is taken off');
    await page.evaluate(() => window.letGo('list'));
    await settled();
    const now = await bar();
    want(!now.all && now.count > 0, 'after the answer: all are chosen again', now);
    want(await ticked(OFF) === false, 'after the answer: the record is marked again');
    await act('В архив');
    await question.waitFor();
    await page.waitForTimeout(300);
    await confirm();
    await settled();
    const sent = await went();
    want(sent.length === 1 && sent[0].intent === 'bulk.apply_selected' && sent[0].ids.length === now.count && !sent[0].ids.includes(OFF), 'the action goes once, to the marked ones, without the one taken off', sent);
    return;
  }

  if (way === 'before') await page.evaluate(() => window.hold('question'));
  await act('В архив');
  await page.waitForFunction(() => window.asks === 1);
  if (way === 'before') {
    await press(box(kind, OFF));
    await page.waitForTimeout(250);
    ground(await ticked(OFF) === false, 'the record is taken off');
    await page.evaluate(() => window.letGo('question'));
    await page.waitForTimeout(1200);
    const shown = await question.count() > 0;
    want(!shown, 'a question is asked over a choice that is no more');
    if (shown) { await confirm(); await settled(); }
  } else {
    await question.waitFor();
    await page.waitForTimeout(300);
    if (way === 'under') {
      await page.evaluate(({row, at}) => {
        const node = [...document.querySelectorAll(`${row} ${at}`)].find((one) => one.getClientRects().length > 0);
        (node.querySelector('input') ?? node).click();
      }, {row: css(kind, OFF), at: label(kind)});
      await page.waitForTimeout(250);
      ground(await ticked(OFF) === false, 'the record is taken off');
    }
    if (way === 'reread') {
      const before = await page.evaluate(() => window.queries);
      await page.evaluate(() => { document.getElementById('v').refresh('probe'); });
      await page.waitForFunction((count) => window.queries > count, before);
      await settled();
      ground(await question.count() > 0, 'the question stands over the list read again');
    }
    await confirm();
    await settled();
  }
  const sent = await went();
  if (way === 'before' || way === 'under') {
    want(sent.length === 0, 'the confirmed action goes, the record taken off in it or not', sent);
    want(await told(), 'the person is not told that the action was cancelled');
  } else {
    const ids = all ? 60 : 3;
    want(sent.length === 1 && sent[0].confirm === 'd1' && sent[0].ids.length === ids, 'the confirmed action goes once, to the whole choice', sent);
    want(!await told(), 'the person is told of a cancel that was none');
  }
}});
