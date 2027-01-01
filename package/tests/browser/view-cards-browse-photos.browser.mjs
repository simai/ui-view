#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. C443 (R15, VL-114): a card browses its pictures where the view turns it on: the
// mouse picks one by its place, the first comes back when it leaves, a finger swipes one on; at
// most five, «Ещё N фото» over the last; a press opens the record at the picture shown, and the
// press a swipe ends in opens nothing. The page hears it on sf-view-open {id, picture, picture_src}, by
// which it opens the record. Off by default: one picture, nothing to browse.
import {probe} from '../fixtures/probe-stand.mjs';

const PICTURES = ['fr', 'de', 'it', 'es', 'pl', 'se', 'fi'].map((name) => `/distr/component/flag/flags/rect/${name}.svg`);
const body = ({name}) => `<main><sf-view id="v" aria-label="Товары" heading="Товары" head="list" collection="goods" size="1/2" layout="cards">
  <sf-view-cards slot="content" aria-label="Товары"></sf-view-cards></sf-view></main>
<script>
(function(){
  var P=${JSON.stringify(PICTURES)}.map(function(one){return {href:one,src:one,mime:'image/svg+xml',label:'Фото'}});window.opened=[];window.told=[];
  var rows=[1,2].map(function(n){return {id:'g'+n,revision:'1',actions:['view'],title:'Товар '+n,photo:P[0],gallery:P.slice(1)}});
  var port={version:'1.20.0',capabilities:['row-actions'],describe:function(){return {fields:[],layouts:['table','cards'],permissions:{}}},raise:function(intent,p){
    if(intent!=='query.change')return Promise.resolve({answer:'applied'});
    return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:[{key:'title',label:'Название',role:'title'},{key:'photo',label:'Фото',property_type:'image'},{key:'gallery',label:'Галерея',property_type:'file'}],
      layouts:{cards:{cover_field:'photo',card_fields:[],cover:{gallery_field:'gallery'${name === 'on' ? ",browse:'scrub'" : ''}}}},records:rows,total:2,total_exact:true,echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:20}}})}};
  document.addEventListener('sf-view-cards-open',function(event){window.opened.push(event.detail)},true);
  document.addEventListener('sf-view-open',function(event){window.told.push(event.detail)},true);
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;
const scenes = ['on', 'default'].flatMap((name) => [1440, 390].map((width) => ({name, width, theme: 'light', loads: name === 'on' ? 3 : 1})));

await probe({ok: 'VIEW_CARDS_BROWSE_PHOTOS_OK', body, scenes, steps: async ({page, scene, phone, want, press}) => {
  const card = page.locator('#v sf-view-cards .sf-view-cards__card[data-id="g1"]').filter({visible: true});
  const cover = card.locator('.sf-view-cards__cover').first();
  const look = () => cover.evaluate((node) => { const extra = node.querySelector('.sf-view-cards__extra');
    return {browse: node.hasAttribute('data-browse'), src: new URL(node.querySelector('img')?.src ?? 'http://none/').pathname, bars: node.querySelectorAll('.sf-view-cards__bar').length,
      on: [...node.querySelectorAll('.sf-view-cards__bar')].findIndex((bar) => bar.hasAttribute('data-on')), extra: extra && extra.getClientRects().length ? extra.textContent.trim() : ''}; });
  const opened = () => page.evaluate(() => window.opened);
  await cover.waitFor({timeout: 20000}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  await cover.scrollIntoViewIfNeeded();
  const first = await look(); const box = await cover.boundingBox();
  want(first.src === PICTURES[0], 'the scene: the first picture is shown', first);
  if (scene.name === 'default') {
    want(!first.browse && first.bars === 0, 'off by default', first);
    if (!phone) { await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2); await page.waitForTimeout(200); want((await look()).src === PICTURES[0], 'off: the mouse changes nothing', await look()); }
    return;
  }
  want(first.browse && first.bars === 5 && first.on === 0 && !first.extra, 'five pictures at most, the first of them', first);
  let shown = 0;
  if (!phone) {
    for (const at of [0, 1, 2, 3, 4]) {
      await page.mouse.move(box.x + box.width * (at + 0.5) / 5, box.y + box.height / 2); await page.waitForTimeout(150);
      const now = await look(); want(now.src === PICTURES[at] && now.on === at, `the mouse over part ${at + 1} shows picture ${at + 1}`, now);
      want(at === 4 ? /^Ещё 2 фото$/u.test(now.extra) : !now.extra, `«Ещё 2 фото» over the last one alone, part ${at + 1}`, now);
    }
    await page.mouse.move(2, 2); await page.waitForTimeout(200);
    want((await look()).src === PICTURES[0], 'the first is back when the mouse has left', await look());
    shown = 2; await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up();
  } else {
    // A finger by the browser's own touches, as a hand gives them.
    const touch = await page.context().newCDPSession(page);
    const swipe = async (from, to) => { const y = box.y + box.height / 2; const point = (share) => [{x: box.x + box.width * share, y}];
      await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: point(from)});
      for (let step = 1; step <= 6; step += 1) { await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: point(from + (to - from) * step / 6)}); await page.waitForTimeout(20); }
      await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await page.waitForTimeout(300); };
    for (const at of [1, 2, 3, 4]) { await swipe(0.8, 0.3); const now = await look(); want(now.src === PICTURES[at] && now.on === at, `a swipe on shows picture ${at + 1}`, now); want(at === 4 ? /^Ещё 2 фото$/u.test(now.extra) : !now.extra, `«Ещё 2 фото» over the last one alone, picture ${at + 1}`, now); }
    await swipe(0.3, 0.8); want((await look()).src === PICTURES[3], 'a swipe back shows the one before', await look());
    // The browser gives no click after these touches: it says nothing of the code that swallows one.
    want((await opened()).length === 0, 'a swipe opens nothing', await opened());
    shown = 3; await press(cover);
  }
  await page.waitForTimeout(400);
  const got = await opened();
  want(got.length === 1 && got[0].id === 'g1' && got[0].picture === shown && got[0].picture_src === PICTURES[shown], 'a press opens the record at the picture shown, once', got);
  const told = await page.evaluate(() => window.told);
  want(told.length === 1 && told[0].id === 'g1' && told[0].picture === shown && told[0].picture_src === PICTURES[shown], 'the page is told the record and the picture, once', told);
}});
