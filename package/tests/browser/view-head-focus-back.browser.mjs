#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// sf-view 1.57.7 and 1.57.8, in Chromium, Firefox and WebKit (which gives a
// pressed button no focus of its own). The filter of the list head changed by real presses
// on the buttons as they are drawn, the host slow to answer: when the read has ended the
// focus is on the button of that field, after «Применить» and after «Сбросить», and Enter
// there opens its window; it is on «Фильтр» where the field was unticked. view-another-list
// holds the same after a refusal by another list, in Chromium alone.
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main><sf-view id="v" aria-label="Заявки" heading="Заявки" head="list" size="1/2" layout="table">
  <sf-view-table slot="content" aria-label="Заявки"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var ST=[{value:'new',label:'Новый'},{value:'work',label:'В работе'}];
  var FIELDS=[{key:'status',label:'Состояние',propertyType:'choice',filter:{options:ST}},{key:'city',label:'Город',propertyType:'string'}];
  var COLS=[{key:'title',label:'Название',role:'title'},{key:'city',label:'Город'}];
  var ROWS=[1,2,3].map(function(i){return {id:'p'+i,revision:'1',actions:['view'],title:'Заявка '+i,city:'Город '+i}});
  window.reads=[];window.answered=0;
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:FIELDS,layouts:['table'],permissions:{}}},
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query||{},first=!window.reads.length;
      var filters=first?{status:{operator:'in',values:['new']}}:q.filters||{},chosen=first?['status']:q.filters_chosen||[];
      window.reads.push({filters:filters,chosen:chosen});
      return new Promise(function(done){setTimeout(function(){window.answered+=1;done({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:3,total_exact:true,
        echo:{filters_chosen:chosen,filters:filters,search:'',sort:[],page:1,per_page:20}}})},first?0:400)})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

const scenes = [{width: 1440, theme: 'light', loads: 3}, {width: 390, theme: 'light', loads: 2}];

await probe({ok: 'VIEW_HEAD_FOCUS_BACK_OK', body: BODY, scenes, engines: ['chromium', 'firefox', 'webkit'], steps: async ({page, phone, want, press}) => {
  const seen = (selector) => page.locator(selector).filter({visible: true});
  const pause = (ms) => page.waitForTimeout(ms);
  const chip = seen('#v .sf-view-head-fields :is(button[data-field="status"], [data-field="status"] button)');
  // By its words: the window of a field is the Framework's own where the pair has one.
  const act = (name) => page.getByRole('button', {name, exact: false}).filter({visible: true});
  const reads = () => page.evaluate(() => window.reads);
  const focus = () => page.evaluate(() => {
    const at = document.activeElement;
    if (!at || at === document.body) return 'the page';
    return at.closest('#v .sf-view-head-fields [data-field]')?.getAttribute('data-field') ?? (at.closest('#v .sf-view-head-filter, #v .sf-view-head-filter-icon') ? 'filter' : at.outerHTML.slice(0, 160));
  });
  // The press, the read it asks for, and the frames the buttons are drawn in.
  const read = async (what, button) => {
    const before = (await reads()).length;
    await act(button).first().waitFor();
    await pause(400);
    await press(act(button));
    await page.waitForFunction((count) => window.reads.length > count && window.answered === window.reads.length, before);
    await pause(1300);
    want((await reads()).length === before + 1, `${what}: one read`, await reads());
    return (await reads()).at(-1);
  };
  await page.locator('#v').getByText('Заявка 3', {exact: true}).filter({visible: true}).first().waitFor({timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await pause(600);
  want(await chip.count() === 1, 'the filter is set to begin with', await chip.count());

  await press(chip);
  await press(page.getByText('В работе', {exact: true}).filter({visible: true}));
  const applied = await read('«Применить»', /^Применить/u);
  want(applied.filters.status?.values?.includes('work'), '«Применить»: the condition is asked with', applied);
  want(await focus() === 'status', '«Применить»: the focus is on the field’s button', await focus());

  await page.keyboard.press('Enter');
  await act(/^Сбросить/u).first().waitFor().catch(() => {});
  want(await act(/^Сбросить/u).count() > 0, 'Enter there opens the window of the field');
  const reset = await read('«Сбросить»', /^Сбросить/u);
  want(!reset.filters.status, '«Сбросить»: the condition is gone', reset);
  want(await chip.count() === 1 && await focus() === 'status', '«Сбросить»: the field stays and the focus is on its button', await focus());

  await press(seen(phone ? '#v .sf-view-head-filter-icon button' : '#v .sf-view-head-filter button'));
  await press(seen('sf-checkbox[data-choose="status"] label, label[data-choose="status"]'));
  const off = await read('the field unticked', /^Применить/u);
  want(!off.chosen.includes('status') && await chip.count() === 0, 'the field unticked: it is gone', off);
  want(await focus() === 'filter', 'the field unticked: the focus is on «Фильтр»', await focus());

  // «Очистить» on the same list, not refused: the condition set anew, then all of it taken away.
  await page.evaluate(() => document.getElementById('v').changeQuery({filters_chosen: ['status'], filters: {status: {operator: 'in', values: ['new']}}}));
  await chip.first().waitFor();
  await pause(900);
  const before = (await reads()).length;
  await press(page.locator('#v .sf-view-head').getByRole('button', {name: 'Очистить', exact: true}).filter({visible: true}));
  await page.waitForFunction((count) => window.reads.length > count && window.answered === window.reads.length, before);
  await pause(1300);
  want(!(await reads()).at(-1).filters.status, '«Очистить»: the condition is gone', (await reads()).at(-1));
  want(await focus() === 'filter', '«Очистить»: the focus is on «Фильтр»', await focus());
}});
