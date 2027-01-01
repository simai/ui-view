#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A host that sends the text of a password: the page shows it nowhere. Looked for in every
// text, every attribute and every field's value of the page, the shadow roots too:
// - the table (a list on a phone), the cards, the board, the calendar by month, week and
//   list, with the day's list and the records without a date; the field beside others, and
//   as the title of the record;
// - a record card: the view, the edit, the history of a changed password;
// - written as a type, as `variant` and with a template.
// Where the kind draws the field it says «Задан». And a card whose drawing of the password fails,
// the page's own words (getFieldText) throwing: it draws nothing there, and not the text.
// Chromium, Firefox and WebKit, 1440 and 390; ENGINE=<name> runs one.
import {probe} from '../fixtures/probe-stand.mjs';

const SECRET = 'hunter2-secret';
const LOOKS = {type: "propertyType:'password'", variant: "type:'string',variant:'password'", template: "type:'string',variant:'password',template:'inline'"};
// The page's own script holds the text in two halves, so what is found was drawn.
const WORD = "'hunter2'+'-secret'";

const list = ({kind, mode, look, title, fails}) => `<main><sf-view id="v" aria-label="Доступы" heading="Доступы" head="list" collection="keys" size="1/2" layout="${kind}">
  <sf-view-${kind} slot="content" aria-label="Доступы"${title && ['board', 'calendar'].includes(kind) ? ' title-field="secret"' : ''}></sf-view-${kind}>
  <sf-pagination slot="pagination" page-size="10"></sf-pagination>
</sf-view></main>
<script>
(function(){
  var now=new Date(),day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  var secret={key:'secret',label:'Пароль',${LOOKS[look]},${title ? "role:'title'" : "list:'supporting'"}};
  var name={key:'name',label:'Имя',type:'string'${title ? '' : ",role:'title'"}};
  var COLS=[secret,name,{key:'status',label:'Состояние',type:'choice',options:[{value:'new',label:'Новый'}]},{key:'day',label:'День',type:'date'}];
  var rows=[];for(var i=1;i<=8;i+=1)rows.push({id:'r'+i,revision:'1',actions:['view'],name:'Доступ '+i,secret:${WORD},status:'new',day:i<7?day:null});
  var port={version:'1.20.0',capabilities:['row-actions'],
    describe:function(){return {fields:COLS,layouts:['table','cards','board','calendar'],permissions:{}}},
    raise:function(intent,p){
      if(intent!=='query.change')return Promise.resolve({answer:'applied'});
      var q=p.query,undated=q.window&&q.window.undated;
      var found=JSON.parse(JSON.stringify(rows.filter(function(row){return ${kind === 'calendar' ? '(undated?row.day===null:row.day!==null)' : 'true'}})));
      return Promise.resolve({answer:'applied',sequence:p.sequence,data:{columns:COLS,records:found,total:found.length,total_exact:true,
        lanes:[{value:'new',label:'Новый',records:found,total:found.length}],
        layouts:{board:{lane_field:'status',card_fields:['secret','name']},cards:{card_fields:['secret','name']${title ? ",title_field:'secret'" : ''}},
          calendar:{date_field:'day',event_fields:['secret','name'],per_day:2,mode:'${mode ?? 'month'}'}},
        echo:{filters_chosen:[],filters:{},search:'',sort:[],page:1,per_page:10}}})}};
  customElements.whenDefined('sf-view').then(function(){var view=document.getElementById('v');
    ${fails ? "window.fell=0;document.querySelector('sf-view-cards').cellHost={getFieldText:function(key){if(key==='passwordSet'||key==='passwordUnset'){window.fell+=1;throw new Error('no words')}}};" : ''}
    view.bulkActions=[{id:'archive',label:'В архив',icon:'archive'}];view.setHostPort(port)});
})();
</script>`;

const record = ({look}) => `<main><sf-view-properties id="c" aria-label="Доступ" collection="keys" record-id="r1" edit="group" style="display:block"></sf-view-properties></main>
<script>
(function(){
  var V=${WORD};
  var record={record_id:'r1',revision:'2',title:'Доступ 1',label:'Доступ 1',actions:['record.edit'],sections:[{key:'s',label:'Основное',groups:[{key:'g',label:'Вход',columns:1,fields:[
    {key:'name',label:'Имя',propertyType:'string',value:'Доступ 1'},{key:'secret',label:'Пароль',${LOOKS[look]},value:V}]}]}]};
  var events=[{id:'e2',kind:'update',time:'2026-12-30T10:00:00Z',actor:{name:'Анна'},changes:[{field:'secret',before:V+'-old',after:V},{field:'name',before:'Доступ',after:'Доступ 1'}]},
    {id:'e1',kind:'update',time:'2026-12-29T10:00:00Z',actor:{name:'Анна'},changes:[{field:'secret',before:null,after:{value:7,label:V}}]}];
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.23.0',capabilities:['record-history'],
    raise:function(intent){
      if(intent==='record.load')return Promise.resolve({answer:'applied',record:JSON.parse(JSON.stringify(record))});
      if(intent==='record.history')return Promise.resolve({answer:'applied',events:JSON.parse(JSON.stringify(events)),has_more:false});
      return Promise.resolve({answer:'applied',items:[]})}})});
})();
</script>`;

const scenes = [];
for (const width of [1440, 390]) {
  const page = {width, theme: 'light', loads: 1};
  for (const [kind, mode] of [['table'], ['cards'], ['board'], ['calendar', 'month'], ['calendar', 'list'], ...(width > 600 ? [['calendar', 'week']] : [])]) for (const title of [false, true]) {
    scenes.push({...page, kind, mode, title, look: 'variant', name: `${kind}${mode ? ` by ${mode}` : ''}${title ? ', the password as the title' : ''}`});
  }
  scenes.push({...page, kind: 'cards', title: false, look: 'type', fails: true, name: 'cards, the drawing of the password fails'});
  for (const look of Object.keys(LOOKS)) scenes.push({...page, kind: 'record', look, name: `a record card, ${look}`});
}
for (const look of ['type', 'template']) scenes.push({width: 1440, theme: 'light', loads: 1, kind: 'table', title: false, look, name: `table, ${look}`});

await probe({ok: 'VIEW_PASSWORD_NEVER_SHOWN_OK', body: (scene) => (scene.kind === 'record' ? record(scene) : list(scene)), scenes, engines: process.env.ENGINE ? [process.env.ENGINE] : ['chromium', 'firefox', 'webkit'], steps: async ({page, scene, phone, want, press}) => {
  const {kind} = scene;
  const root = kind === 'record' ? '#c' : '#v';
  const seen = (css) => page.locator(css).filter({visible: true});
  const look = async (where) => {
    const found = await page.evaluate((secret) => {
      const places = [];
      const walk = (node, path) => {
        for (const child of node.childNodes) {
          if (child.nodeType === 3 && child.data.includes(secret)) places.push(`text of ${path}`);
          if (child.nodeType !== 1 || child.localName === 'script') continue;
          const at = `${path} > ${child.localName}${child.className && typeof child.className === 'string' ? `.${child.className.split(' ')[0]}` : ''}`;
          for (const one of child.attributes) if (one.value.includes(secret)) places.push(`${one.name} of ${at}`);
          if (typeof child.value === 'string' && child.value.includes(secret)) places.push(`value of ${at}`);
          walk(child, at);
          if (child.shadowRoot) walk(child.shadowRoot, `${at} #shadow`);
        }
      };
      walk(document.documentElement, 'html');
      return places.slice(0, 6);
    }, SECRET);
    want(found.length === 0, `the password is on the page: ${where}`, found);
  };
  // A phone's month draws its records as marks, without their names.
  if (kind === 'calendar') await page.locator('#v .sf-view-calendar').first().waitFor({timeout: 20000});
  else await page.waitForFunction((at) => document.querySelector(at)?.textContent.includes('Доступ 1'), root, {timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await look('as it opens');
  const said = () => page.evaluate((at) => document.querySelector(at).textContent.includes('Задан'), root);
  // A tile does not repeat its title among its fields.
  if (scene.fails) want(await page.evaluate(() => window.fell > 0), 'the scene: the drawing of the password failed');
  else if (kind === 'calendar' ? scene.mode === 'list' : !(kind === 'cards' && scene.title)) want(await said(), 'the field says «Задан»');

  if (kind === 'calendar') {
    const more = seen('#v .sf-view-calendar__more');
    if (await more.count()) { await press(more); await page.waitForTimeout(500); await look('the list of a day'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    else want(scene.mode !== 'month' || scene.width < 600, 'the scene: a day of the month has more records than it shows');
    const undated = seen('#v button[data-undtoggle]');
    // A phone has them by month alone.
    want(await undated.count() > 0 || (phone && scene.mode !== 'month'), 'the scene: there are records without a date');
    if (await undated.count()) { await press(undated); await page.waitForTimeout(500); await look('the records without a date'); }
  }
  if (kind === 'record') {
    await press(seen('#c [data-group="g"] [data-action="edit"]'));
    await page.waitForTimeout(700);
    await look('the edit');
    await press(page.getByRole('button', {name: /^Отмена/u}).filter({visible: true}));
    await page.waitForTimeout(500);
    await press(seen('#c [data-action="menu"]'));
    await press(page.locator('[role^=menuitem]', {hasText: 'История изменений'}).filter({visible: true}));
    await page.waitForFunction(() => document.querySelector('sf-list-timeline')?.textContent.includes('Пароль'));
    await page.waitForTimeout(500);
    await look('the history');
    want(await page.evaluate(() => document.querySelector('sf-list-timeline').textContent.includes('Задан')), 'the history says «Задан»');
  }
}});
