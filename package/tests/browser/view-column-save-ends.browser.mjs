#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// How a save of the columns ends, by real presses in the column window, the
// host answering a save after 1.2 s:
// - reset: another window changed the columns meanwhile, the person presses
//   «Сбросить» and hides a column before the conflict comes: the column stays
//   hidden on screen, on the host and after a reload, and nothing is said;
// - broken: the save breaks off: «Столбцы не сохранены.», the column stays
//   hidden on screen.
import {probe, SCENES} from '../fixtures/probe-stand.mjs';

const BODY = ({name}) => `<main>
<sf-view id="v" aria-label="Сайты" preferences-key="column-ends">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var NAME=${JSON.stringify(name)};
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'domain',label:'Домен'},{key:'state',label:'Состояние'}];
  var ROWS=[{id:'s1',revision:'1',actions:['view'],title:'Сайт 1',domain:'site1.test',state:'ок'}];
  window.layer=JSON.parse(sessionStorage.getItem('layer')||'null')||{revision:1,columns:{domain:{visible:false}}};
  window.saves=[];
  var data=function(){return {columns:COLS,column_settings:{layers:{personal:JSON.parse(JSON.stringify(window.layer))},target:{kind:'personal',key:null,revision:window.layer.revision}}}};
  var port={version:'1.18.0',capabilities:['row-actions','personal-column-settings'],
    describe:function(){return {fields:COLS}},
    raise:function(intent,p){
      if(intent==='query.change')return Promise.resolve({answer:'applied',sequence:p.sequence,data:Object.assign(data(),{records:ROWS,total:1,echo:{sort:[],per_page:20}})});
      if(intent!=='settings.save_personal')return Promise.resolve({answer:'applied'});
      if(NAME==='broken')return Promise.reject(new Error('network'));
      var answer;window.saves.push(p.columnSettings);
      if(p.base_revision!==window.layer.revision)answer={answer:'conflict',current_revision:window.layer.revision};
      else{window.layer={revision:window.layer.revision+1,columns:p.columnSettings};sessionStorage.setItem('layer',JSON.stringify(window.layer));answer={answer:'applied',data:data()}}
      return new Promise(function(done){setTimeout(function(){done(answer)},1200)})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;
const PANEL = 'sf-settings[data-table-settings] .sf-settings-panel:not([hidden])';

await probe({ok: 'VIEW_COLUMN_SAVE_ENDS_OK', body: BODY, scenes: ['reset', 'broken'].flatMap((name) => SCENES.map((scene) => ({...scene, name}))), steps: async ({page, scene, want, press}) => {
  const ready = async () => { await page.locator('#t').getByText('Сайт 1').first().waitFor({state: 'visible', timeout: 20000}); await page.waitForTimeout(600); };
  const hidden = () => page.evaluate(() => { const on = document.getElementById('t').getColumns().filter((one) => one.visible !== false).map((one) => one.key); return ['title', 'domain', 'state'].filter((key) => !on.includes(key)).join(); });
  const said = () => page.evaluate(() => [...document.querySelectorAll('.sf-notify, sf-notification, [data-sf-notify], .sf-alert')].filter((node) => node.getClientRects().length).map((node) => node.textContent.trim()).filter(Boolean));
  const hide = async (key) => { await press(page.locator(`${PANEL} .sf-settings-row-main[data-sf-option="${key}"]`).filter({visible: true})); await page.waitForTimeout(150); };
  await ready();
  await press(page.locator('#t sf-button-icon[icon="settings"] button, #t .sf-table-list-settings button').filter({visible: true}));
  await page.locator(PANEL).waitFor({state: 'visible'});
  await page.waitForTimeout(300);
  const tab = page.locator(`${PANEL} [role="tab"]`, {hasText: 'Компьютер'});
  if (await tab.count()) { await press(tab); await page.waitForTimeout(200); }
  if (scene.name === 'reset') {
    want(await hidden() === 'domain', 'the list is not as its host keeps it', await hidden());
    await page.evaluate(() => { window.layer = {revision: 5, columns: {title: {width: '300px'}}}; });
    await press(page.locator(PANEL).getByRole('button', {name: 'Сбросить', exact: true}).filter({visible: true}));
    await page.waitForTimeout(150);
    await hide('state');
    await page.waitForTimeout(4500);
    want(await hidden() === 'state', 'the change made after the reset is gone', await hidden());
    const kept = await page.evaluate(() => window.layer.columns);
    want(kept.state?.visible === false && !kept.domain && !kept.title, 'the host holds something else', kept);
    want((await said()).length === 0, 'something is said', await said());
    await page.reload();
    await ready();
    want(await hidden() === 'state', 'another set of columns after a reload', await hidden());
  } else {
    await hide('state');
    await page.waitForTimeout(600);
    want((await said()).some((text) => text.includes('Столбцы не сохранены.')), 'it is not said that the columns are not saved', await said());
    want(await hidden() === 'domain,state', 'the column came back', await hidden());
  }
}});
