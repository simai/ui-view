#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A lane stands for the host's own value: null for a lane of no value, true and false for a
// field of yes and no. By real presses, over a board of each kind:
// - a card's menu, «Переместить в»: the host is told the value, not its text; the card
//   stands in the lane; a move the host refuses puts it back, and it can be moved again;
// - «Показать ещё» of the lane asks the host for that lane, and its records come to it;
// - «+» of the lane creates with that value; two cards marked are moved at once;
// - the lane folded and opened again is the same one, with its records.
// Chromium, Firefox and WebKit, 1440, and 390 without the folding, which a phone does not
// have; ENGINE=<name> runs one.
import {probe} from '../fixtures/probe-stand.mjs';

const BOARDS = {
  'no value': {field: "{key:'owner',label:'Исполнитель',type:'choice',options:[{value:'a',label:'Анна'}]}", lanes: "[{value:'a',label:'Анна'},{value:null,label:'Никого'}]", from: 'a', to: 'null', value: null, label: 'Никого'},
  'yes and no': {field: "{key:'owner',label:'Оплачен',type:'boolean'}", lanes: "[{value:true,label:'Да'},{value:false,label:'Нет'}]", from: 'true', to: 'false', value: false, label: 'Нет'},
};
const body = ({board}) => `<main><sf-view id="v" aria-label="Заказы" heading="Заказы" head="list" collection="orders" size="1/2" layout="board">
  <sf-view-board slot="content" aria-label="Заказы"></sf-view-board>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var FIELD=${BOARDS[board].field},LANES=${BOARDS[board].lanes},PER=4,rows=[];
  LANES.forEach(function(lane,at){for(var i=1;i<=9;i+=1)rows.push({id:(at?'b':'a')+i,revision:'1',actions:['view'],title:'Заказ '+(at?'Б':'А')+i,owner:lane.value})});
  window.sent=[];window.refuse=0;
  var copy=function(one){return JSON.parse(JSON.stringify(one))};
  var of=function(value){return rows.filter(function(row){return row.owner===value})};
  var port={version:'1.20.0',capabilities:['row-actions','inline-edit','create-record'],
    describe:function(){return {fields:[],layouts:['board'],permissions:{}}},
    raise:function(intent,p){p=p||{};
      if(intent==='record.set'){window.sent.push({intent:intent,id:p.record_id,key:p.key,value:p.value,type:typeof p.value});
        if(window.refuse>0){window.refuse-=1;return Promise.resolve({answer:'refused',reason:'not-allowed',message:'Нельзя'})}
        var row=rows.find(function(one){return one.id===p.record_id});row.owner=p.value;row.revision=String(Number(row.revision)+1);
        return Promise.resolve({answer:'applied',data:{records:[copy(row)]}})}
      if(intent==='view.create_record'){window.sent.push({intent:intent,values:copy(p.values||null)});return Promise.resolve({answer:'applied'})}
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query,w=q.window||{},one='lane' in w&&p.reason==='lane-more',from=one?Number(w.offset)||0:0;
      if(one)window.sent.push({intent:'more',lane:w.lane,type:typeof w.lane,offset:from});
      var lanes=LANES.filter(function(lane){return !one||lane.value===w.lane}).map(function(lane){var all=of(lane.value);
        return {value:lane.value,label:lane.label,records:copy(all.slice(from,from+PER)),total:all.length}});
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'},FIELD],records:[],total:rows.length,total_exact:true,
        lanes:lanes,board:{order_field:''},layouts:{board:{lane_field:'owner',card_fields:[]}},
        echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:10}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script>`;

const scenes = [];
for (const board of Object.keys(BOARDS)) for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 1, board, name: board});

// The Framework's; the released view 1.30.1 opens the menu in the same way. A menu opened with no element of its own to stand by.
// float-anchor.js measures it in a ResizeObserver, `anchorBox.offsetWidth` of null; the build puts that code in
// menu-context.min.js, so it is known there by the code at the place. The move goes. Out with the pair that mends it.
let moving = false;
const KNOWN = {
  what: 'SIMAI Framework float-anchor.js, «Переместить в…» of the marked cards',
  words: /^(Cannot read properties of null \(reading 'offsetWidth'\)|can't access property "offsetWidth", \w+ is null|null is not an object \(evaluating '\w+\.offsetWidth'\))$/u,
  code: /\b(\w+)\.offsetWidth,\1\.offsetHeight\]\.join\(" "\)/u,
  now: () => moving,
};

await probe({ok: 'VIEW_BOARD_LANE_VALUE_OK', known: KNOWN, body, scenes, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, phone, want, press}) => {
  moving = false;
  const {from, to, value, label} = BOARDS[scene.board];
  const seen = (css) => page.locator(css).filter({visible: true});
  const lane = (key) => `#v .sf-view-board__lane[data-lane="${key}"]`;
  const card = (key, id) => `${lane(key)} .sf-view-board__card[data-id="${id}"]`;
  const settled = () => page.waitForTimeout(700);
  const sent = (intent) => page.evaluate((name) => window.sent.filter((one) => one.intent === name), intent);
  const held = (key) => page.evaluate((css) => [...document.querySelectorAll(`${css} .sf-view-board__card`)].map((node) => node.dataset.id), lane(key));
  // On a phone one lane is on screen, and its tab brings it.
  const show = async (key) => {
    if (!phone) return;
    await press(page.locator('#v .sf-view-board__switch').getByRole('tab').nth(key === from ? 0 : 1));
    await page.waitForTimeout(600);
  };
  const item = (words) => page.getByRole('menuitem').or(page.getByRole('menuitemradio')).or(page.getByRole('menuitemcheckbox')).filter({visible: true, hasText: words});
  const move = async (key, id) => {
    await show(key);
    await press(seen(`${card(key, id)} .sf-view-board__menu button`));
    await page.waitForTimeout(300);
    await press(item('Переместить в'));
    await page.waitForTimeout(400);
    await press(item(label));
    await settled();
  };

  await page.locator(card(from, 'a1')).first().waitFor({state: 'attached', timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await settled();
  want(await page.locator('#v .sf-view-board__lane').count() === 2, 'two lanes', await page.locator('#v .sf-view-board__lane').count());

  // A move taken.
  await move(from, 'a1');
  let moves = await sent('record.set');
  want(moves.length === 1 && moves[0].id === 'a1' && moves[0].value === value, 'the move tells the host the value of the lane', moves);
  want((await held(to)).includes('a1') && !(await held(from)).includes('a1'), 'the card stands in the lane', [await held(from), await held(to)]);

  // A move refused, and the same one again.
  await page.evaluate(() => { window.refuse = 1; });
  await move(from, 'a2');
  want((await held(from)).includes('a2') && !(await held(to)).includes('a2'), 'refused, the card is back', [await held(from), await held(to)]);
  await move(from, 'a2');
  moves = await sent('record.set');
  want(moves.length === 3 && moves[2].id === 'a2' && moves[2].value === value && (await held(to)).includes('a2'), 'moved again, it goes', moves);

  // The next records of the lane.
  await show(to);
  const before = (await held(to)).length;
  await press(seen(`${lane(to)} button[data-more="${to}"]`));
  await settled();
  const more = await sent('more');
  want(more.length === 1 && more[0].lane === value, '«Показать ещё» asks for the lane by its value', more);
  want((await held(to)).length > before, 'the next records come to the lane', [before, await held(to)]);

  // A new record in the lane.
  await press(seen(`${lane(to)} button[data-add="${to}"]`));
  await settled();
  const made = await sent('view.create_record');
  want(made.length === 1 && made[0].values?.owner === value, '«+» creates with the value of the lane', made);

  // Two marked and moved at once.
  await show(from);
  const two = (await held(from)).slice(0, 2);
  const choose = seen('#v button[data-choose]');
  if (phone && await choose.count()) { await press(choose); await page.waitForTimeout(300); }
  for (const id of two) { await press(seen(`${card(from, id)} sf-checkbox label`)); await page.waitForTimeout(200); }
  const bar = '#v sf-view-board sf-bulk-actions';
  const own = seen(`${bar} button`).filter({hasText: 'Переместить в'});
  const icon = seen(`${bar} button[aria-label^="Переместить в"]`);
  moving = true;
  if (await own.count()) await press(own);
  else if (await icon.count()) await press(icon);
  else { await press(seen(`${bar} .sf-bulk-actions__more button`)); await page.waitForTimeout(300); await press(item('Переместить в')); }
  await page.waitForTimeout(400);
  await press(item(label));
  await settled();
  moving = false;
  moves = (await sent('record.set')).slice(3);
  want(moves.length === 2 && moves.every((one) => one.value === value) && moves.map(({id}) => id).sort().join() === [...two].sort().join(), 'the two marked go with the value of the lane', moves);

  // Folded and opened again.
  if (phone) return;
  const full = await held(to);
  await press(seen(`${lane(to)} button[data-lanemenu="${to}"]`));
  await page.waitForTimeout(300);
  await press(item('Свернуть колонку'));
  await settled();
  const folded = seen(`#v .sf-view-board__folded[data-unfold="${to}"]`);
  want(await folded.count() === 1, 'the lane is folded');
  await press(folded);
  await settled();
  want(JSON.stringify(await held(to)) === JSON.stringify(full), 'opened again, the lane has its records', [full, await held(to)]);
}});
