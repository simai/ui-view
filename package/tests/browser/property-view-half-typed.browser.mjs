#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. sf-view-properties 1.47.14 and 1.47.15, real typing at 1440 and 390:
// 1. half: a percent left as «12,» is not in the next record, nor in the group
//    opened again after «Отмена»;
// 2. foot: the group edited is on another tab when a second one is opened: the
//    question is in sight, and its «Сохранить» saves the first group once;
// 3. menu: two views to choose and nothing else: no «⋯» is drawn;
// 4. made: «Создать», and the person goes on typing while the host makes the record. It
//    answers with the number alone and is slow to give the record: the form stays open and
//    takes what is typed until the read is there, and all of it is left unsaved;
//    made and read: nothing typed after «Создать», the card turns to reading;
//    made and shown: it reads what was sent at every frame until the record is there, never
//    «не заполнено», then what the host gave; made, no record: the read fails, what was sent
//    stays and the host's words are in sight (1.47.17);
// 5. arranging: the record is on its way: «Сохранить» of the bar is disabled.
import {probe} from '../fixtures/probe-stand.mjs';

const body = ({act}) => `<main id="root"><sf-view-properties id="c" aria-label="Заказ" collection="orders" sections-as="tabs"
  mode="${act.startsWith('made') ? 'create' : 'auto'}"${act.startsWith('made') ? '' : ' record-id="r1"'}></sf-view-properties></main>
<script>
(function(){
  window.sent=[];window.slow=0;window.making=0;window.fails=false;window.given=null;var values={};
  var record=function(id){var own=values[id]||{};return {record_id:id,revision:'1',title:'Заказ '+(id||'новый'),actions:['record.edit'],
    sections:[{key:'main',label:'Состав',groups:[{key:'delivery',label:'Доставка',columns:1,fields:[
        {key:'address',label:'Адрес',propertyType:'string',value:own.address||(id?'Адрес '+id:'')},
        {key:'share',label:'Скидка',propertyType:'percent',value:id==='r2'?'7':'5'}]}]},
      {key:'more',label:'Прочее',groups:[{key:'notes',label:'Заметки',columns:1,fields:[{key:'note',label:'Заметка',propertyType:'string',value:'нет'}]}]}],
    view:{editable:${act === 'arranging' ? "['personal','shared']" : '[]'},layers:{},profile:'full',profiles:[{id:'full',label:'Полный',shared:true},{id:'short',label:'Краткий',shared:true}]}}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.23.0',capabilities:['view-settings'],
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent!=='record.load')window.sent.push({intent:intent,record:p.record_id,values:p.values});
      if(intent==='record.create'){values.r9=window.given||p.values;return new Promise(function(done){setTimeout(function(){done({answer:'applied',record_id:'r9'})},window.making)})}
      if(p.values)values[p.record_id]=p.values;
      var answer=window.fails&&intent==='record.load'?{answer:'unavailable',message:'Сервер не отвечает'}:{answer:'applied',record:record(p.record_id||null),revision:'1'};
      return new Promise(function(done){setTimeout(function(){done(answer)},intent==='record.load'?window.slow:0)})}})});
})();
</script>`;

const scenes = [];
for (const act of ['half', 'foot', 'menu', 'made', 'made and read', 'made and shown', 'made, no record', 'arranging']) for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 3, act, name: act});

await probe({ok: 'PROPERTY_VIEW_HALF_TYPED_OK', body, scenes, steps: async ({page, scene, phone, want, press}) => {
  const seen = (selector) => page.locator(`#c ${selector}`).filter({visible: true});
  const input = (key) => seen(`[data-field="${key}"] input`).first();
  const edit = (group) => press(seen(`[data-group="${group}"] [data-action="edit"]`));
  const sent = () => page.evaluate(() => window.sent);
  const {act} = scene;
  await page.waitForFunction((made) => customElements.get('sf-view-properties') && (made || document.getElementById('c')?.record), act.startsWith('made'), {timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);

  if (act === 'half') {
    await edit('delivery');
    await input('share').fill('12,');
    await press(seen('[data-action="cancel"]'));
    await page.waitForTimeout(400);
    await edit('delivery');
    want(await input('share').inputValue() === '5', 'opened again after «Отмена», the field has its own value', await input('share').inputValue());
    await input('share').fill('12,');
    await page.evaluate(() => document.getElementById('c').setAttribute('record-id', 'r2'));
    await page.waitForFunction(() => document.getElementById('c').record?.record_id === 'r2');
    await page.waitForTimeout(500);
    if (!await seen('[data-field="share"] input').count()) await edit('delivery');
    want(await input('share').inputValue() === '7', 'the next record shows its own percent', await input('share').inputValue());
    want((await sent()).length === 0, 'nothing is sent', await sent());
  }
  if (act === 'foot') {
    await edit('delivery');
    await input('address').fill('Новый адрес');
    // The page opens the other group: on a phone and on another tab the first is out of sight.
    await page.evaluate(() => { const card = document.getElementById('c'); card.selectedSection = 'more'; card.editGroup('more', 'notes'); });
    await page.waitForTimeout(500);
    const ask = seen('[data-switching]');
    want(await ask.count() === 1, 'the question is in sight, once', await ask.count());
    await press(ask.locator('[data-action="switch-save"]'));
    await page.waitForTimeout(700);
    const saves = await sent();
    want(saves.length === 1 && saves[0].values?.address === 'Новый адрес', 'the first group is saved, once', saves);
    want(await seen('[data-switching]').count() === 0, 'the question goes', null);
  }
  if (act === 'menu') {
    want(await seen('[data-action="menu"]').count() === 0, 'no «⋯» that opens nothing', phone);
    want(await seen('[data-action="view-profile"]').count() > 0, 'the views are chosen above the fields', null);
  }
  if (act === 'made') {
    await page.evaluate(() => { window.slow = 2500; window.making = 2500; });
    await input('address').fill('Казань');
    await press(seen('[data-action="create"]'));
    await page.waitForFunction(() => window.sent.length === 1);
    await press(input('address'));
    await page.keyboard.press('End');
    await page.keyboard.type(', дом');
    want(await page.evaluate(() => !document.getElementById('c').recordId), 'typed before the host answered (else the scene says nothing)');
    await page.waitForFunction(() => document.getElementById('c').recordId === 'r9');
    await page.waitForTimeout(200);
    const open = await page.evaluate(() => ({waits: document.getElementById('c').recordOnItsWay, typing: Boolean(document.activeElement?.closest('[data-field="address"]'))}));
    want(open.waits && await input('address').count() === 1, 'made, the record not read yet: the form is still open', open);
    want(open.typing, 'the person is still in the field', open);
    if (!open.typing) { await press(input('address')); await page.keyboard.press('End'); }
    await page.keyboard.type(' 1');
    await page.waitForFunction(() => document.getElementById('c').recordOnItsWay === false);
    await page.waitForTimeout(500);
    want(await input('address').inputValue() === 'Казань, дом 1', 'the field shows all that was typed', await input('address').inputValue());
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    const got = await page.evaluate(() => { const card = document.getElementById('c'); return Object.fromEntries(card.changed); });
    want(got.address === 'Казань, дом 1', 'what was typed until the read is there, unsaved', got);
    want((await sent()).length === 1, 'it is not saved by itself', await sent());
  }
  if (act === 'made and read') {
    await page.evaluate(() => { window.slow = 1500; });
    await input('address').fill('Казань');
    await press(seen('[data-action="create"]'));
    await page.waitForFunction(() => document.getElementById('c').recordId === 'r9' && document.getElementById('c').recordOnItsWay === false);
    await page.waitForTimeout(500);
    want(await seen('[data-field] input').count() === 0, 'nothing is typed on: the card reads', await seen('[data-field] input').count());
    want(/Казань/u.test(await seen('[data-field="address"]').first().innerText()), 'it shows what was sent', await seen('[data-field="address"]').first().innerText());
    want((await sent()).length === 1 && await page.evaluate(() => document.getElementById('c').changed.size) === 0, 'one record is made and nothing is unsaved', await sent());
  }
  if (act === 'made and shown' || act === 'made, no record') {
    const fails = act === 'made, no record';
    await page.evaluate((no) => { window.slow = 1500; window.fails = no; window.given = {address: 'г. Казань'}; }, fails);
    await input('address').fill('Казань');
    // Every frame of the reading card from the answer to the create on.
    await page.evaluate(() => {
      window.frames = [];
      const card = document.getElementById('c');
      const look = () => {
        const at = card.querySelector('[data-field="address"]');
        if (card.recordId === 'r9' && at && !at.querySelector('input')) window.frames.push([card.recordOnItsWay, at.innerText.replace(/\s+/gu, ' ').trim()]);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await press(seen('[data-action="create"]'));
    await page.waitForFunction((no) => { const card = document.getElementById('c'); return card.recordId === 'r9' && (no ? card.getAttribute('data-state') === 'error' : card.recordOnItsWay === false); }, fails);
    await page.waitForTimeout(500);
    const frames = await page.evaluate(() => window.frames);
    const waiting = frames.filter(([waits]) => waits);
    want(waiting.length > 5, 'the card was seen before the record was there (else the scene says nothing)', waiting.length);
    want(waiting.every(([, text]) => /Казань/u.test(text) && !/г\. Казань/u.test(text)), 'what was sent is read until the record is there', [...new Set(waiting.map(([, text]) => text))]);
    const end = frames.at(-1)[1];
    if (fails) want(await page.locator('#c').getByText('Сервер не отвечает').first().isVisible(), 'the read failed, and the host’s words are in sight');
    else want(/г\. Казань/u.test(end), 'then what the host gave', end);
    want(await page.evaluate(() => document.getElementById('c').changed.size) === 0 && (await sent()).length === 1, 'nothing is unsaved, one record is made', await sent());
  }
  if (act === 'arranging') {
    await page.evaluate(() => document.getElementById('c').startConfiguringView());
    const save = seen('[data-action="done-configuring"]');
    await save.first().waitFor();
    await page.evaluate(() => { window.slow = 1500; document.getElementById('c').load('requested'); document.getElementById('c').setAttribute('record-id', 'r2'); });
    await page.waitForTimeout(400);
    // Where the turn closes the arranging there is no bar, and nothing to press.
    const during = await page.evaluate(() => [...document.querySelectorAll('#c [data-action="done-configuring"], #c [data-action="publish-view"]')].map((one) => one.hasAttribute('disabled')));
    want(during.every(Boolean), 'the saves of the bar are off until the record is here', during);
    await page.waitForFunction(() => document.getElementById('c').recordOnItsWay === false);
    await page.waitForTimeout(400);
    want((await sent()).length === 0, 'nothing is sent', await sent());
  }
}});
