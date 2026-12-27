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
import {probe} from '../fixtures/probe-stand.mjs';

const body = `<sf-view-properties id="card" record-id="r1" collection="c" sections-as="tabs"></sf-view-properties>
<script>
window.asked = []; window.words = 'Компания закрыта для вас.';
customElements.whenDefined('sf-view-properties').then(function () {
  var card = document.getElementById('card');
  card.setHostPort({version: '1.18.0', capabilities: ['group-load'], raise: async function (intent, payload) {
    asked.push([intent, payload.group || null]);
    if (intent === 'group.load' && !payload.group) return {answer: 'applied', revision: '1', record: {revision: '1', actions: [], sections: [
      {key: 's', label: 'Главное', groups: [{key: 'g', label: 'Сделка', fields: [
        {key: 'name', label: 'Название', type: 'string', value: 'Поставка'},
        {key: 'company', label: 'Компания', type: 'record', propertyType: 'record', value: {id: '9', text: 'Орион', href: '/companies/9'}}]}]},
      {key: 't', label: 'Документы', groups: [{key: 'h', label: 'Файлы', field_count: 3, fields: []}]}]}};
    return Object.assign({answer: 'refused', reason: 'E_CLOSED_17'}, words ? {message: words} : {});
  }});
});
</script>`;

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

await probe({
  ok: 'property-view-says-refusal: what the host refused the card is said, in its words or the card\'s own',
  body,
  async steps({page, want, press}) {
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
