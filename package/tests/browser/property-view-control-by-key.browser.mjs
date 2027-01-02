#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// NOT RUN YET. A date half typed («14.1») is held by its control alone, by real keys at
// 1440 and 390 (sf-view-properties 1.47.19):
// - condition: the date above it goes by its condition: the text stays under its own name,
//   in the same control, and the next date shows its own value;
// - rows: the row of the text is taken out, or moved down: no other row shows it; a row
//   added at the end leaves it where it is; half typed in a row that stays, it
//   stays there, in the same control, while the rows below it change places and one of
//   them is taken out (1.47.21);
// - section: another section shows its own date, and Save is shut while the text waits; back
//   in the first one the text is in the field as it was typed, the field says what is wrong
//   and Save sends nothing (1.47.45); the day typed whole, Save sends the other field alone;
// - mask: a phone half typed is kept over the same turn, for it is written as typed: Save is
//   held, and the field says why (1.47.23), until it is whole; hidden by its condition it
//   holds nothing, and shown again it does and says why (1.47.24).
// sf-input-date keeps a text it refuses since 1.19.0; over an older one every scene fails
// at «the text is kept» and says nothing about the card.
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main><sf-view-properties id="c" aria-label="Заказ" collection="orders" sections-as="tabs" mode="edit" record-id="r1"></sf-view-properties></main>
<script>
(function(){
  window.sent=[];window.wrote=[];
  var date=function(key,label,value,when){return Object.assign({key:key,label:label,propertyType:'date',value:value},when?{when:when}:{})};
  var record=function(){return {record_id:'r1',revision:'1',actions:['record.edit'],sections:[
    {key:'main',label:'Сроки',groups:[
      {key:'dates',label:'Даты',columns:1,fields:[date('planned','План','2026-10-01',{visible:{field:'kind',op:'empty'}}),date('from','Начало','2026-10-14'),
        date('till','Конец','2026-10-20'),{key:'kind',label:'Вид',propertyType:'string',value:''},{key:'phone',label:'Телефон',propertyType:'string',mask:'+7 (000) 000-00-00',value:'',when:{visible:{field:'kind',op:'empty'}}}]},
      {key:'steps',label:'Этапы',columns:1,fields:[{key:'plan',label:'Этапы',propertyType:'items',columns:[{key:'day',label:'День',propertyType:'date'},{key:'note',label:'Что',propertyType:'string'}],
        value:[{day:'2026-10-01',note:'первый'},{day:'2026-10-02',note:'второй'},{day:'2026-10-03',note:'третий'}]}]}]},
    {key:'more',label:'Прочее',groups:[{key:'other',label:'Прочее',columns:1,fields:[date('paid','Оплачен','2026-11-05')]}]}]}};
  customElements.whenDefined('sf-view-properties').then(function(){document.getElementById('c').setHostPort({version:'1.23.0',capabilities:[],
    raise:function(intent,p){if(intent!=='record.load'){window.sent.push(intent);window.wrote.push(JSON.parse(JSON.stringify(p)))}return Promise.resolve({answer:'applied',record:record(),revision:'1'})}})});
})();
</script>`;

const HALF = '14.1';
const scenes = [];
for (const act of ['condition', 'rows', 'section', 'mask']) for (const width of [1440, 390]) scenes.push({width, theme: 'light', loads: 3, act, name: act});

await probe({ok: 'PROPERTY_VIEW_CONTROL_BY_KEY_OK', body: BODY, scenes, steps: async ({page, scene, phone, want, press}) => {
  const {act} = scene;
  const seen = (selector) => page.locator(`#c ${selector}`).filter({visible: true});
  const input = (key) => seen(`[data-field="${key}"] input`).first();
  const cell = (row, column) => seen(`[data-items="plan"] [data-row="${row}"] [data-column="${column}"] input`).first();
  const settle = (ms = 500) => page.waitForTimeout(ms);
  await page.waitForFunction(() => document.getElementById('c')?.record, null, {timeout: 20000});
  await page.evaluate(() => document.fonts.ready);
  await settle(1000);
  // On the phone the card may open on the list of its sections.
  const section = async (name) => {
    // Tabs, or a list of the sections where the card has one on the phone.
    if (phone && !await page.getByRole('tab', {name, exact: true}).filter({visible: true}).count()) {
      const back = seen('[data-action="phone-back"]').first();
      if (await back.count()) await press(back);
      await press(page.locator('#c .sf-property-view-phone-sections').getByText(name, {exact: true}));
    } else await press(page.getByRole('tab', {name, exact: true}).filter({visible: true}));
    await settle();
  };
  if (phone && !await input('from').count()) await section('Сроки');
  // Typed over what stands there; the calendar that a press opens is closed by Escape.
  const type = async (field, text) => {
    await press(field);
    await page.keyboard.press('Escape');
    await field.focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(text);
  };
  const half = async (field, away) => {
    await type(field, HALF);
    await away.focus();
    await settle();
    want(await field.inputValue() === HALF, 'the text is kept by its field (else the scene says nothing)', await field.inputValue());
  };

  if (act === 'condition') {
    const [planned, till] = [await input('planned').inputValue(), await input('till').inputValue()];
    await half(input('from'), input('kind'));
    await input('from').evaluate((node) => { node.closest('sf-input-date').typedIn = 'from'; });
    await type(input('kind'), 'срочно');
    await settle();
    want(await seen('[data-field="planned"]').count() === 0, 'the date above is still there (else the scene says nothing)');
    want(await input('from').inputValue() === HALF, 'the half-typed date is not under its own name', await input('from').inputValue());
    want(await input('from').evaluate((node) => node.closest('sf-input-date').typedIn) === 'from', 'the field lost its control');
    want(await input('till').inputValue() === till, 'the next date does not show its own value', await input('till').inputValue());
    want(await input('kind').evaluate((node) => document.activeElement === node), 'the focus left the field typed in');
    await input('kind').press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await settle();
    want(await input('planned').inputValue() === planned && await input('from').inputValue() === HALF, 'the date above is back: one of the two shows another text', [await input('planned').inputValue(), await input('from').inputValue()]);
    return;
  }

  if (act === 'rows') {
    const days = () => seen('[data-items="plan"] [data-row] [data-column="day"] input').evaluateAll((all) => all.map((node) => node.value));
    const notes = () => seen('[data-items="plan"] [data-row] [data-column="note"] input').evaluateAll((all) => all.map((node) => node.value));
    const act_ = async (row, name) => { await press(seen(`[data-items="plan"] [data-row="${row}"] [data-action="${name}"]`)); await settle(); };
    const [first, second, third] = await days();
    want([first, second, third].every(Boolean), 'three rows with their days', [first, second, third]);
    await half(cell(0, 'day'), cell(0, 'note'));
    await press(seen('[data-items="plan"] [data-action="row-add"]'));
    await settle();
    want((await days()).join() === [HALF, second, third, ''].join(), 'a row added moved the text', await days());
    await act_(0, 'row-remove');
    want((await days()).join() === [second, third, ''].join() && (await notes()).join() === 'второй,третий,', 'the text of the row taken out is in another one', [await days(), await notes()]);
    await half(cell(0, 'day'), cell(0, 'note'));
    await act_(0, 'row-down');
    want((await days()).join() === [third, second, ''].join() && (await notes()).join() === 'третий,второй,', 'the text of the row moved is in another one', [await days(), await notes()]);
    // The rows now: третий, второй and the empty one. Half typed in the second.
    await half(cell(1, 'day'), cell(1, 'note'));
    await cell(1, 'day').evaluate((node) => { node.closest('sf-input-date').typedIn = 'второй'; });
    await press(seen('[data-items="plan"] [data-action="row-add"]'));
    await settle();
    await act_(2, 'row-down');
    want((await days()).join() === [third, HALF, '', ''].join(), 'two rows below changed places and took the text of the row that stays', await days());
    await act_(2, 'row-remove');
    want((await days()).join() === [third, HALF, ''].join(), 'a row below taken out took the text of the row that stays', await days());
    want(await cell(1, 'day').evaluate((node) => node.closest('sf-input-date').typedIn) === 'второй', 'the row that stays lost its control');
    return;
  }

  const save = seen('[data-action="save"]').first();
  const shut = () => save.evaluate((node) => node.hasAttribute('disabled') || Boolean(node.querySelector('button')?.disabled));

  if (act === 'mask') {
    // Save can be pressed; what holds it is counted beside it.
    const held = async () => await seen('.sf-property-view-errors').count() > 0;
    // The words and the mark at the field, in sight.
    const reason = () => page.evaluate(() => {
      const field = [...document.querySelectorAll('#c [data-field="phone"]')].find((node) => node.checkVisibility());
      const control = field?.querySelector('sf-input');
      const words = control?.getAttribute('error-message') || field?.querySelector('.sf-property-view-field-error')?.textContent.trim() || '';
      return {marked: Boolean(control?.hasAttribute('invalid')), words, seen: Boolean(words) && field.innerText.includes(words)};
    });
    const says = (one) => one.marked && one.seen;
    await press(input('phone'));
    await page.keyboard.type('912');
    await input('kind').focus();
    await settle();
    const typed = await input('phone').inputValue();
    want(/912/u.test(typed) && await held() && says(await reason()), 'left half typed, the phone holds Save and says why (else the scene says nothing)', [typed, await held(), await reason()]);
    await section('Прочее');
    await section('Сроки');
    want(await input('phone').inputValue() === typed, 'back in the section the phone is not as it was left', await input('phone').inputValue());
    want(await held() && says(await reason()), 'Save is held and the field does not say why', [await held(), await reason()]);
    await type(input('kind'), 'срочно');
    await settle();
    want(await seen('[data-field="phone"]').count() === 0 && !await held(), 'a phone its condition hides holds Save', await held());
    await input('kind').press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await settle();
    want(await input('phone').inputValue() === typed && await held() && says(await reason()), 'shown again, the phone does not hold Save or does not say why', [await input('phone').inputValue(), await held(), await reason()]);
    await press(input('phone'));
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('9120000000');
    await input('kind').focus();
    await settle();
    want(!await held() && !(await reason()).marked, 'the phone is whole and still holds Save', [await input('phone').inputValue(), await held(), await reason()]);
    return;
  }

  const from = await input('from').inputValue();
  // Something to save, or Save is shut without the text.
  await type(input('kind'), 'срочно');
  await settle();
  want(!await shut(), 'Save is open before the text');
  await half(input('from'), input('kind'));
  await section('Прочее');
  const paid = await input('paid').inputValue();
  want(paid !== HALF && /05/u.test(paid), 'the date of another section does not show its own value', paid);
  // Save can be pressed: it sends nothing and names the field.
  await press(save);
  await settle();
  want((await page.evaluate(() => window.sent)).length === 0 && /Начало: /u.test(await page.locator('#c').innerText()), 'Save sent the record, or does not name the field whose text waits', await page.evaluate(() => window.sent));
  await section('Сроки');
  // Since sf-view-properties 1.47.45 (b0d9b7fd) the text comes back as it was typed, with its words, and holds the save.
  want(await input('from').inputValue() === HALF, 'back in the section the field does not have the text as it was typed', {is: await input('from').inputValue(), held: from});
  want(await page.evaluate(() => [...document.getElementById('c').inputErrors.keys()].join()) === 'from', 'the field does not say what is wrong with its text', await page.evaluate(() => [...document.getElementById('c').inputErrors.keys()]));
  await press(save);
  await settle();
  want((await page.evaluate(() => window.sent)).length === 0, 'something was sent', await page.evaluate(() => window.sent));
  // The day the record has, typed whole: the mistake goes, and Save sends the other field alone.
  await type(input('from'), from);
  await input('kind').focus();
  await settle();
  want(await input('from').inputValue() === from && await page.evaluate(() => document.getElementById('c').inputErrors.size) === 0, 'the day typed whole leaves the mistake', await input('from').inputValue());
  await press(save);
  await settle();
  const wrote = await page.evaluate(() => window.wrote);
  want(wrote.length === 1 && JSON.stringify(wrote[0]).includes('срочно') && !JSON.stringify(wrote[0]).includes(HALF), 'Save does not send the other field once, without the text', wrote);
}});
