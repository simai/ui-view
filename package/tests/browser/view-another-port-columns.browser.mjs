#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A list whose host keeps the columns is given another record (port-record),
// and the host of that one keeps none: the columns hidden for the old list are
// drawn again, a column the person hides in the column window is kept in the
// browser, nothing goes to the host, and it is hidden after a reload.
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main>
<sf-view id="v" aria-label="Сайты" preferences-key="port-columns" port-record="one">
  <sf-view-table id="t" slot="content" aria-label="Сайты"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var COLS=[{key:'title',label:'Сайт',role:'title'},{key:'domain',label:'Домен'},{key:'state',label:'Состояние'}];
  var ROWS=[{id:'s1',revision:'1',actions:['view'],title:'Сайт 1',domain:'site1.test',state:'ок'}];
  window.saves=0;
  var port=function(keeps){return {version:'1.18.0',capabilities:keeps?['row-actions','personal-column-settings']:['row-actions'],
    describe:function(){return {fields:COLS}},
    raise:function(intent,p){
      if(intent==='settings.save_personal')window.saves++;
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:Object.assign({columns:COLS,records:ROWS,total:1,echo:{sort:[],per_page:20}},
        keeps?{column_settings:{layers:{personal:{revision:1,columns:{domain:{visible:false}}}},target:{kind:'personal',key:null,revision:1}}}:{})})}}};
  addEventListener('sf-host-port-request',function(event){if(event.target.id==='v')event.target.setHostPort(port(event.detail.context.record==='one'))});
})();
</script>`;
const PANEL = 'sf-settings[data-table-settings] .sf-settings-panel:not([hidden])';

await probe({ok: 'VIEW_ANOTHER_PORT_COLUMNS_OK', body: BODY, steps: async ({page, want, press}) => {
  const ready = async () => { await page.locator('#t').getByText('Сайт 1').first().waitFor({state: 'visible', timeout: 20000}); await page.waitForTimeout(600); };
  const hidden = () => page.evaluate(() => { const on = document.getElementById('t').getColumns().filter((one) => one.visible !== false).map((one) => one.key); return ['title', 'domain', 'state'].filter((key) => !on.includes(key)).join(); });
  const another = async () => { await page.evaluate(() => document.getElementById('v').setAttribute('port-record', 'two')); await page.waitForTimeout(900); };
  await ready();
  want(await hidden() === 'domain', 'the first list is not as its host keeps it', await hidden());
  await another();
  want(await hidden() === '', 'the old list\'s columns are on the new one', await hidden());
  await press(page.locator('#t sf-button-icon[icon="settings"] button, #t .sf-table-list-settings button').filter({visible: true}));
  await page.locator(PANEL).waitFor({state: 'visible'});
  await page.waitForTimeout(300);
  const tab = page.locator(`${PANEL} [role="tab"]`, {hasText: 'Компьютер'});
  if (await tab.count()) { await press(tab); await page.waitForTimeout(200); }
  await press(page.locator(`${PANEL} .sf-settings-row-main[data-sf-option="state"]`).filter({visible: true}));
  await page.waitForTimeout(400);
  want(await hidden() === 'state', 'the press hides no column', await hidden());
  want(await page.evaluate(() => window.saves) === 0, 'a save went to the host');
  await page.reload();
  await ready();
  await another();
  want(await hidden() === 'state', 'the choice is gone after a reload', await hidden());
}});
