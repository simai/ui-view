#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The list of glyphs and the clipboard are read where core publishes them (sf-view-properties
// 1.47.35): what a person sees of both, by real presses.
// - glyph: «Настроить вид», the chooser of a section; «почта» and «mail» both find the glyph
//   mail, a word of nothing finds none; the glyph pressed is the section's;
// - link: copyAddress answers true (the public method: outcome applied) and says so in its event; where the browser lets the page
//   paste, the text pasted is the address of the card.
// Chromium, Firefox and WebKit; ENGINE=<name> runs one. NOT RUN YET (2026-12-30).
import {probe} from '../fixtures/probe-stand.mjs';

const SCENES = ['glyph', 'link'].map((kind) => ({name: kind, kind, width: 1440, theme: 'light', loads: 1}));
const body = `<main><input id="paste" aria-label="Вставка"><sf-view-properties id="c" aria-label="Заказ" collection="orders" record-id="r1" sections-as="list" address="/orders/r1" style="display:block"></sf-view-properties></main>
<script>
(function(){
  window.copies=[];document.addEventListener('sf-view-properties-address-copy',function(event){window.copies.push(event.detail)});
  var section=function(key,label,icon){return {key:key,label:label,icon:icon,groups:[{key:key+'-g',label:'Группа '+label,columns:1,fields:[{key:key+'-f',label:'Поле',propertyType:'string',value:'Значение'}]}]}};
  var record=function(){return {record_id:'r1',revision:'1',address:'/orders/r1',label:'Заказ',title:'Заказ',actions:['record.edit'],sections:[section('one','Первый','apartment'),section('two','Второй','folder')],
    view:{target:'personal',editable:['personal'],layers:{personal:{revision:'p1',view:{schema_version:1,sections:{},groups:{},fields:{}}}}}}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.23.0',capabilities:['view-settings'],raise:function(intent){
    return Promise.resolve(intent==='record.load'?{answer:'applied',record:record()}:{answer:'applied'})}})});
})();
</script>`;

await probe({ok: 'PROPERTY_VIEW_GLYPH_AND_LINK_OK', body, scenes: SCENES, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, want, press}) => {
  const shown = (selector) => page.locator(selector).filter({visible: true});
  await shown('#c [data-group="one-g"]').first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  if (scene.kind === 'link') {
    if (scene.engine === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    // Under a press of the person, as the menu's own item is.
    await page.evaluate(() => document.getElementById('paste').addEventListener('click', () => { document.getElementById('c').copyAddress().then((said) => { window.said = said; }); }, {once: true}));
    await press(page.locator('#paste'));
    await page.waitForFunction(() => 'said' in window, null, {timeout: 4000}).catch(() => null);
    const got = await page.evaluate(() => ({said: window.said, copies: window.copies}));
    want((got.said === true || got.said?.outcome === 'applied') && got.copies.length === 1 && got.copies[0].copied === true, 'the link is not copied, or not said', got);
    await page.locator('#paste').focus();
    await page.keyboard.press('ControlOrMeta+v');
    await page.waitForTimeout(200);
    const pasted = await page.locator('#paste').inputValue();
    if (pasted) want(pasted.endsWith('/orders/r1'), 'another text is pasted', pasted); else console.log(`NOT READ: ${scene.engine}: the browser pastes nothing here`);
    if (scene.engine === 'chromium') want(pasted !== '', 'nothing is pasted', got);
    return;
  }
  await press(shown('#c [data-action="menu"]'));
  await press(shown('.sf-context-menu-item').filter({hasText: 'Настроить вид'}));
  const chooser = () => shown('[data-icon-for="one"] [data-action="section-icon"]').first();
  await chooser().waitFor();
  await press(chooser());
  const search = shown('input[placeholder="Значок раздела"]').first();
  await search.waitFor();
  const found = async (word) => {
    await search.fill('');
    await page.keyboard.type(word, {delay: 30});
    await page.waitForTimeout(500);
    return shown('[role="option"]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label') ?? node.textContent.trim()));
  };
  await search.focus();
  const all = await shown('[role="option"]').count();
  want(all > 20, 'the list of glyphs is empty', all);
  for (const word of ['почта', 'mail']) { const names = await found(word); want(names.includes('mail') && names.length < all, `«${word}» does not find the glyph mail`, names.slice(0, 12)); }
  const none = await found('ъъъ');
  want(none.length === 0, 'a word of nothing finds glyphs', none.slice(0, 5));
  await found('mail');
  await press(shown('[role="option"][aria-label="mail"]'));
  await page.waitForTimeout(500);
  const icon = await page.evaluate(() => document.querySelector('[data-icon-for="one"] sf-button-icon')?.getAttribute('icon'));
  want(icon === 'mail', 'the glyph pressed is not the section\'s', icon);
}});
