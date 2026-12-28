#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The record card says what the host did not do (sf-view-properties 1.47.3).
// 1. A reference is pressed, the host refuses: its words are on screen, once,
//    and the record stays; without words the card's own, no machine code.
// 2. The second section is opened, its group is refused: the words are said.
// In 1.47.2 nothing was to be seen in either case.
// A refusal without words never shows its machine code (sf-view-properties
// 1.47.4, sf-view 1.56.10); each first with the host's words, then without:
// 3. «Удалить» of the record's menu.
// 4. A file chosen in the edit: the file's line says it, nothing under the field.
// 5. An event of the calendar moved a day later by the keys: it goes back.
import {probe, SCENES} from '../fixtures/probe-stand.mjs';

const card = `<sf-view-properties id="card" record-id="r1" collection="c" sections-as="tabs"></sf-view-properties>
<script>
window.asked = []; window.words = 'Компания закрыта для вас.';
customElements.whenDefined('sf-view-properties').then(function () {
  var card = document.getElementById('card');
  card.setHostPort({version: '1.18.0', capabilities: ['group-load'], raise: async function (intent, payload) {
    asked.push([intent, payload.group || null]);
    if (intent === 'group.load' && !payload.group) return {answer: 'applied', revision: '1', record: {revision: '1', actions: [], sections: [
      {key: 's', label: 'Главное', groups: [{key: 'g', label: 'Сделка', fields: [
        {key: 'name', label: 'Название', type: 'string', value: 'Поставка'},
        {key: 'company', label: 'Компания', type: 'record', propertyType: 'record', value: {value: '9', label: 'Орион', href: '/companies/9'}}]}]},
      {key: 't', label: 'Документы', groups: [{key: 'h', label: 'Файлы', field_count: 3, fields: []}]}]}};
    return Object.assign({answer: 'refused', reason: 'E_CLOSED_17'}, words ? {message: words} : {});
  }});
});
</script>`;

// The host's words while window.words has them; the code is one word, which the calendar showed.
const WORDS = 'Запись закрыта для вас.';
const record = `<sf-view-properties id="card" record-id="r1" collection="c"></sf-view-properties>
<script>
window.asked = []; window.words = '${WORDS}';
customElements.whenDefined('sf-view-properties').then(function () {
  document.getElementById('card').setHostPort({version: '1.18.0', capabilities: ['field-upload'], raise: async function (intent) {
    asked.push(intent);
    if (intent === 'record.load') return {answer: 'applied', record: {record_id: 'r1', revision: '1', actions: ['record.edit', 'record.delete'],
      sections: [{key: 'm', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields: [
        {key: 'name', label: 'Название', propertyType: 'string', value: 'Поставка'}, {key: 'doc', label: 'Документ', propertyType: 'file', value: null}]}]}]}};
    return Object.assign({answer: 'refused', reason: 'forbidden'}, words ? {message: words} : {});
  }});
});
</script>`;
const calendar = `<sf-view id="v" aria-label="Встречи" heading="Встречи" head="list" collection="meetings" size="1/2" layout="calendar"></sf-view>
<script>
window.asked = []; window.words = '${WORDS}';
(function () {
  // Today as the page has it, not the day in UTC.
  var now = new Date(), day = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  customElements.whenDefined('sf-view').then(function () {
    document.getElementById('v').setHostPort({version: '1.18.0', capabilities: ['row-actions', 'inline-edit'],
      describe: function () { return {fields: [], layouts: ['calendar'], permissions: {}}; },
      raise: async function (intent, payload) {
        asked.push(intent);
        if (intent === 'record.set') return Object.assign({answer: 'refused', reason: 'forbidden'}, words ? {message: words} : {});
        if (intent !== 'query.change') return {answer: 'applied'};
        if (payload.reason === 'undated') return {answer: 'applied', data: {records: [], total: 0}};
        return {answer: 'applied', sequence: payload.sequence, data: {columns: [{key: 'title', label: 'Встреча', role: 'title'}, {key: 'day', label: 'День', property_type: 'date'}],
          records: [{id: 'p1', revision: '1', actions: ['view'], title: 'Созвон', day: day}], total: 1, layouts: {calendar: {date_field: 'day'}},
          echo: {filters_chosen: [], filters: {}, search: '', sort: [], page: 1, per_page: 20}}};
      }});
  });
})();
</script>`;
const BODIES = {card, delete: record, upload: record, calendar};
const scenes = Object.keys(BODIES).flatMap((kind) => SCENES.map((scene) => ({...scene, kind, name: kind})));

const count = (page, text) => page.evaluate((wanted) => {
  let found = 0;
  const walk = (root) => { for (const one of root.querySelectorAll('*')) {
    if (one.shadowRoot) walk(one.shadowRoot);
    const own = [...one.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent).join('').trim();
    const box = one.getBoundingClientRect();
    if (own.includes(wanted) && !['SCRIPT', 'STYLE'].includes(one.tagName) && box.width > 1 && box.height > 1 && box.top < innerHeight && box.bottom > 0) found += 1;
  } };
  walk(document);
  return found;
}, text);

// A refused act twice, with the host's words and without: what is on screen after each.
const twice = async ({page, want}, intent, act, own) => {
  const asked = () => page.evaluate((name) => window.asked.filter((one) => one === name).length, intent);
  await act();
  await page.waitForTimeout(900);
  want(await asked() === 1, `${intent}: the host was asked`, await page.evaluate(() => window.asked));
  want(await count(page, WORDS) >= 1, `${intent}: the host's words`, await count(page, WORDS));
  await page.evaluate(() => { window.words = ''; });
  await act();
  await page.waitForTimeout(900);
  want(await asked() === 2, `${intent}: asked again`, await page.evaluate(() => window.asked));
  want(await count(page, own) >= 1, `${intent}: its own words, «${own}»`, await count(page, own));
  want(await count(page, 'forbidden') === 0, `${intent}: no machine code`, await count(page, 'forbidden'));
};
const CODELESS = {
  async delete({page, want, press}) {
    const menu = page.locator('#card [data-action="menu"]').filter({visible: true});
    await menu.first().waitFor();
    await twice({page, want}, 'record.delete', async () => {
      await press(menu);
      await press(page.locator('[role^=menuitem]', {hasText: 'Удалить'}).filter({visible: true}));
    }, 'Не удалось удалить');
    want(await page.locator('#card').getAttribute('data-state') === 'ready' && await count(page, 'Поставка') >= 1, 'the record stays');
  },
  async upload({page, want, press}) {
    await press(page.locator('#card [data-action="edit"]').filter({visible: true}));
    const area = page.locator('#card .sf-file-preview-list-add').filter({visible: true}).first();
    await area.waitFor();
    let name = 0;
    await twice({page, want}, 'field.upload', async () => {
      name += 1;
      const chooser = page.waitForEvent('filechooser');
      await press(area.getByText('Выбрать файл'));
      await (await chooser).setFiles({name: `scan-${name}.pdf`, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4')});
    }, 'Не загрузился');
    want(await count(page, 'scan-2.pdf') >= 1, 'the file stays in the list');
    want(await page.locator('#card .sf-property-view-field-error').filter({visible: true}).count() === 0, 'nothing under the field for a refusal without words');
  },
  async calendar({page, want}) {
    const event = page.locator('#v .sf-view-calendar__main [data-ev="p1"]').filter({visible: true}).first();
    await event.waitFor({timeout: 20000});
    await page.waitForTimeout(500);
    // The day the event stands on; the phone lists it apart from its day.
    const day = () => event.evaluate((node) => node.closest('[data-day]')?.dataset.day ?? 'list');
    const before = await day();
    await twice({page, want}, 'record.set', async () => {
      await event.focus();
      await page.keyboard.press('Control+Shift+ArrowRight');
    }, 'Сюда нельзя');
    want(await event.count() === 1 && await day() === before, 'the event is back on its day', before);
  },
};

await probe({
  ok: 'property-view-says-refusal: what the host refused the card is said, in its words or the card\'s own',
  scenes,
  body: ({kind}) => BODIES[kind],
  async steps({page, scene, want, press}) {
    if (scene.kind !== 'card') return CODELESS[scene.kind]({page, want, press});
    const reference = page.locator('#card .sf-property-view-reference').first();
    await reference.waitFor();
    const url = page.url();
    await press(reference);
    await page.waitForTimeout(700);
    want(await count(page, 'Компания закрыта для вас.') === 1, 'the host\'s words, once', await count(page, 'Компания закрыта для вас.'));
    want(page.url() === url, 'the address is not followed', page.url());
    want(await page.locator('#card').getAttribute('data-state') === 'ready', 'the record stays');
    await page.evaluate(() => { window.words = ''; });
    await press(reference);
    await page.waitForTimeout(700);
    want(await count(page, 'Запись недоступна') === 1, 'the card\'s own words', await count(page, 'Запись недоступна'));
    await press(page.locator('#card').getByText('Документы', {exact: true}).first());
    await page.waitForTimeout(700);
    want((await page.evaluate(() => asked)).some(([intent, group]) => intent === 'group.load' && group === 'h'), 'the group was asked for');
    want(await count(page, 'Не удалось загрузить') === 1, 'a group not read is said', await count(page, 'Не удалось загрузить'));
    want(await count(page, 'E_CLOSED_17') === 0, 'no machine code');
  },
});
