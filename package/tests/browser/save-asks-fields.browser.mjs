#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// A save asks the drawn fields first (sf-view-properties 1.43.0, sf-view-table
// 1.46.0), by real presses and typing:
// - number: 500 typed into a number of at most 100, then «Сохранить» or
//   «Создать» pressed with the field still focused, in a create, the whole form,
//   a group sf-form draws and the window of one value: nothing is sent, 500
//   stays, the field says why once, the focus is in it; 50 then goes;
// - date: a day past the bound. sf-input-date 1.19.0 keeps the text and nothing
//   is sent; 1.18 puts the former date back and only the other field is sent.
//   The probe reads which of the two the build has;
// - section: the wrong number is in a section left for another: said beside
//   Save by the field's name, and at the field when the section opens;
// - untouched: a stored number past the bound does not hold another field;
// - cell: letters in a number of a table's cell are not sent, the window stays;
//   Enter leaves the focus in the field. A mouse press may miss Save: leaving the
//   field draws its error line first and moves the button from under the pointer;
//   the error is shown all the same, and the focus is in the window;
// - money cell (sf-view-table 1.46.1): an edited amount is sent with its currency,
//   and a currency chosen after it takes the typed amount;
// - flow (sf-view-flow 1.5.0): «Отправить» over 500 sends nothing, 50 goes.
// 1440 light, 768 dark and 390 light, each scene in a fresh page.
// The number is whole (step 1): with decimals the Framework's field, drawn again
// at every key, loses digits in the card (500 typed is sent as 50, 12,5 as 1; in
// view 1.28.4 too). Not repaired in this set.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>save asks fields</title>
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>window.sfPath='/distr/';window.sfSmartPath='/distr/';window.SF_BOOT_CONFIG={theme:false,preloader:{enabled:false},packages:{view:{base:'/distr/smart/'}}};</script>
<script src="/distr/core/lang/ru.js"></script><script src="/distr/core/js/core.js"></script></head>
<body style="margin:0;padding:16px"></body></html>`;
let theme = 'light';
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') {
    response.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
    return response.end(page$(theme));
  }
  const [, product, rest] = path.match(/^\/distr\/([^/]+)\/(.+)$/u) ?? [];
  const file = MOUNT[product] ? join(out, MOUNT[product], rest) : '';
  if (!file || !existsSync(file) || statSync(file).isDirectory()) {
    response.writeHead(404);
    return response.end();
  }
  response.writeHead(200, {'content-type': `${TYPES[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`});
  return response.end(readFileSync(file));
}).listen(0, '127.0.0.1');
await new Promise((done) => server.once('listening', done));

const failures = [];
let checks = 0;
// The page says whether its theme is the one drawn: by its class and its ink.
const drawnTheme = (page) => page.evaluate(() => {
  const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  canvas.fillStyle = getComputedStyle(document.body).color;
  canvas.fillRect(0, 0, 1, 1);
  const ink = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  return {classes: document.documentElement.className, ink, theme: ink[0] + ink[1] + ink[2] > 384 ? 'dark' : 'light'};
});
const browser = await chromium.launch({headless: true, channel: process.env.PROBE_CHANNEL || undefined, ignoreDefaultArgs: ['--hide-scrollbars']});

for (const view of [{width: 1440, theme: 'light'}, {width: 768, theme: 'dark'}, {width: 390, theme: 'light'}]) {
  const at = `${view.width} ${view.theme}`;
  const check = (what, ok, got = '') => {
    checks += 1;
    if (!ok) failures.push(`${at}: ${what}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
  };
  theme = view.theme;
  const open = async (attributes, stored = {}) => {
    const page = await browser.newPage({viewport: {width: view.width, height: 800}});
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`${at}: console ${message.text().slice(0, 200)}`); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async ({attributes, stored}) => {
      window.sent = [];
      const table = attributes.table;
      await window.SF?.Loader?.ensure?.(table ? ['sf-view', 'sf-view-table', 'sf-input'] : ['sf-view-properties', 'sf-form', 'sf-popover', 'sf-tabs', 'sf-input', 'sf-input-quantity', 'sf-input-date']);
      await customElements.whenDefined(table ? 'sf-view' : 'sf-view-properties');
      const host = document.createElement(table ? 'sf-view' : 'sf-view-properties');
      for (const [name, value] of Object.entries(table ? {collection: 'c'} : {collection: 'c', ...attributes})) host.setAttribute(name, value);
      host.style.display = 'block';
      document.body.append(host);
      if (table) {
        host.setHostPort({version: '1.17.0', capabilities: ['inline-edit'], raise(intent, payload) {
          if (intent === 'query.change') return Promise.resolve({answer: 'applied', sequence: payload.sequence, data: {
            records: [{id: 'r1', _revision: '1', title: 'Строка', amount: 5, sum: {amount: '100.00', currency: 'RUB'}, editable: ['amount', 'sum']}], total: 1,
            columns: [{key: 'title', label: 'Название', role: 'title'}, {key: 'amount', label: 'Число', property_type: 'number'},
              {key: 'sum', label: 'Сумма', property_type: 'money', currencies: ['RUB', 'USD']}],
            echo: {search: '', filters: {}, sort: [], page: 1, per_page: 25}}});
          if (intent === 'record.set') window.sent.push({intent, value: payload.value ?? null});
          return Promise.resolve({answer: 'applied'});
        }});
        return;
      }
      const values = {amount: 5, day: '2026-10-14', name: 'Имя', ...stored};
      const record = () => ({record_id: 'r1', revision: '1', actions: ['record.edit'], sections: [
        {key: 's', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields: [
          {key: 'amount', label: 'Количество', propertyType: 'number', variant: 'stepper', step: 1, max: 100, value: values.amount},
          {key: 'day', label: 'Срок', propertyType: 'date', max: '2026-12-31', value: values.day},
          {key: 'name', label: 'Название', propertyType: 'string', value: values.name}]}]},
        {key: 't', label: 'Другое', groups: [{key: 'h', label: 'Ещё', columns: 1, fields: [{key: 'note', label: 'Заметка', propertyType: 'string', value: ''}]}]}]});
      host.setHostPort({version: '1.24.0', capabilities: [], raise(intent, payload) {
        if (intent === 'record.load') return Promise.resolve({answer: 'applied', record: record()});
        if (!/save|create/u.test(intent)) return Promise.resolve({answer: 'applied', items: []});
        window.sent.push({intent, values: payload.values});
        return Promise.resolve({answer: 'refused', message: 'Проба не сохраняет'});
      }});
    }, {attributes, stored});
    await page.locator(attributes.table ? 'tbody td[data-key="amount"]:visible' : '[data-field]:visible, [data-quick]:visible').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const drawn = await drawnTheme(page);
    check(`the page is drawn ${view.theme}`, drawn.theme === view.theme && drawn.classes.includes(`theme-${view.theme}`), drawn);
    return page;
  };
  const FORMS = {
    create: {attributes: {mode: 'create'}, field: (key) => `[data-field="${key}"] input`, button: '[data-action="create"]'},
    whole: {attributes: {'record-id': 'r1', mode: 'edit'}, field: (key) => `[data-field="${key}"] input`, button: '[data-action="save"]'},
    group: {attributes: {'record-id': 'r1', edit: 'group'}, field: (key) => `[data-group="g"] [data-key="${key}"] input`, button: '.sf-form-submit button'},
    window: {attributes: {'record-id': 'r1', edit: 'group+quick'}, field: (key) => `[data-quick-editor="${key}"] input`, button: '[data-action="quick-save"]'},
  };
  const sent = (page) => page.evaluate(() => window.sent);
  const visible = (page, selector) => page.locator(selector).filter({visible: true}).last();
  const type = async (page, selector, text) => {
    const input = visible(page, selector);
    await input.click();
    await page.keyboard.press('ControlOrMeta+a');
    // As a person types.
    await page.keyboard.type(text, {delay: 60});
    return input;
  };
  const press = async (page, selector) => { await visible(page, selector).click(); await page.waitForTimeout(500); };
  // Every message shown on the page that is about a bound or a wrong text.
  const said = (page, words) => page.evaluate((words) => [...document.querySelectorAll('*')].filter((node) => !node.children.length
    && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().width > 2
    && new RegExp(words, 'u').test(node.textContent)).map((node) => node.textContent.trim()), words);
  const focused = (input) => input.evaluate((node) => document.activeElement === node);
  const scene = async (what, attributes, stored, walk) => {
    const page = await open(attributes, stored);
    try { await walk(page, (ok, says, got) => check(`${what}: ${says}`, ok, got)); } catch (error) { failures.push(`${at}: ${what}: stopped: ${String(error.message).split('\n')[0]}`); }
    if (process.env.PROBE_SHOTS) await page.screenshot({path: join(process.env.PROBE_SHOTS, `save-asks-${what.replace(/\W+/gu, '-')}-${view.width}.png`)});
    await page.close();
  };
  const enter = async (page, name, key) => {
    if (name === 'group') await page.locator('sf-view-properties [data-action="edit"]').filter({visible: true}).first().click();
    if (name === 'window') await page.locator(`[data-quick="${key}"]`).click();
    await page.waitForTimeout(500);
  };
  for (const [name, form] of Object.entries(FORMS)) {
    await scene(`number, ${name}`, form.attributes, {}, async (page, says) => {
      await enter(page, name, 'amount');
      const input = await type(page, form.field('amount'), '500');
      await press(page, form.button);
      says((await sent(page)).length === 0, 'nothing is sent', await sent(page));
      says(await input.inputValue() === '500', 'the text stays', await input.inputValue());
      const words = await said(page, '100');
      says(words.length === 1, 'the field says why, once', words);
      says(await focused(input), 'the focus is in the field');
      await type(page, form.field('amount'), '50');
      await press(page, form.button);
      const [one, ...more] = await sent(page);
      says(one?.values?.amount === 50 && !more.length, 'the right number goes', await sent(page));
    });
    await scene(`date, ${name}`, form.attributes, {}, async (page, says) => {
      if (name !== 'window') {
        await enter(page, name, 'name');
        await type(page, form.field('name'), 'Другое имя');
      } else await enter(page, name, 'day');
      const input = await type(page, form.field('day'), '31.12.2030');
      // The calendar opened over Save: Tab leaves the text, Escape closes it.
      await page.keyboard.press('Tab');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      await press(page, form.button);
      const refuses = await page.evaluate(() => typeof customElements.get('sf-input-date')?.prototype?.refuseTyped === 'function');
      const all = await sent(page);
      if (refuses) {
        says(all.length === 0, 'nothing is sent', all);
        says(await input.inputValue() === '31.12.2030', 'the text stays', await input.inputValue());
        says(await focused(input), 'the focus is in the field');
      } else {
        says(name === 'window' ? all.length === 0 : all.length === 1 && !('day' in all[0].values), 'the former date is not sent', all);
      }
    });
  }
  await scene('section', {...FORMS.whole.attributes, 'sections-as': 'tabs'}, {}, async (page, says) => {
    await type(page, FORMS.whole.field('amount'), '500');
    const tab = (label) => page.locator('[role="tab"]', {hasText: label}).filter({visible: true}).first();
    await tab('Другое').click();
    await page.waitForTimeout(400);
    await press(page, FORMS.whole.button);
    says((await sent(page)).length === 0, 'nothing is sent', await sent(page));
    says((await said(page, '^Количество: .*100')).length === 1, 'the words stand beside Save', await said(page, '100'));
    await tab('Основное').click();
    await page.waitForTimeout(600);
    says(await visible(page, FORMS.whole.field('amount')).getAttribute('aria-invalid') === 'true', 'and at the field when the section opens');
  });
  await scene('untouched', FORMS.whole.attributes, {amount: 500}, async (page, says) => {
    await type(page, FORMS.whole.field('name'), 'Другое имя');
    await press(page, FORMS.whole.button);
    const [one] = await sent(page);
    says(one && Object.keys(one.values).join() === 'name', 'the other field goes', await sent(page));
  });
  if (view.width > 700) await scene('cell', {table: true}, {}, async (page, says) => {
    await page.locator('tbody td[data-key="amount"]').first().dblclick();
    const box = '.sf-table-cell-editor';
    await page.locator(`${box} input`).first().waitFor();
    const input = await type(page, `${box} input`, '12а');
    await page.locator(`${box} sf-button`).first().click();
    await page.waitForTimeout(400);
    says((await sent(page)).length === 0, 'letters are not sent', await sent(page));
    says(await page.locator(box).count() === 1, 'the window stays');
    says(await input.inputValue() === '12а' && await input.getAttribute('aria-invalid') === 'true', 'with the text and its error');
    says(await page.evaluate((box) => Boolean(document.activeElement?.closest(box)), box), 'and the focus in the window');
    await input.click();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    says((await sent(page)).length === 0 && await focused(input), 'Enter sends nothing and leaves the focus in the field', await sent(page));
    await type(page, `${box} input`, '12');
    await page.locator(`${box} sf-button`).first().click();
    await page.waitForTimeout(400);
    says((await sent(page)).length === 1, 'the right number goes', await sent(page));
  });
  if (view.width > 700) for (const choose of [false, true]) await scene(choose ? 'money cell, currency' : 'money cell', {table: true}, {}, async (page, says) => {
    await page.locator('tbody td[data-key="sum"]').first().dblclick();
    const box = '.sf-table-cell-editor';
    await page.locator(`${box} sf-input input`).first().waitFor();
    await type(page, `${box} sf-input input`, '250,5');
    if (choose) {
      await page.locator(`${box} sf-dropdown button`).filter({visible: true}).first().click();
      await page.locator('[role="option"], [role^="menuitem"]', {hasText: 'USD'}).filter({visible: true}).first().click();
      await page.waitForTimeout(300);
      says(await page.locator(box).count() === 1, 'choosing a currency keeps the window');
    }
    await page.locator(`${box} .sf-table-cell-editor-actions sf-button`).first().click();
    await page.waitForTimeout(400);
    const [one, ...more] = await sent(page);
    says(one?.value?.amount === '250.5' && one.value.currency === (choose ? 'USD' : 'RUB') && !more.length, 'the amount goes with its currency', await sent(page));
  });
  await scene('flow', {'record-id': 'r1'}, {}, async (page, says) => {
    await page.evaluate(async () => {
      document.body.replaceChildren();
      await window.SF?.Loader?.ensure?.(['sf-view-flow']);
      await customElements.whenDefined('sf-view-flow');
      const block = document.createElement('sf-view-flow');
      block.setAttribute('mode', 'edit');
      block.setAttribute('block-id', 'b1');
      window.sent = [];
      block.addEventListener('sf-view-flow-answer', (event) => window.sent.push(event.detail.values));
      block.fields = [{key: 'amount', label: 'Количество', propertyType: 'number', variant: 'stepper', step: 1, max: 100, value: 5}];
      document.body.append(block);
    });
    const field = 'sf-view-flow [data-field="amount"] input';
    await page.locator(field).first().waitFor();
    await page.waitForTimeout(400);
    const input = await type(page, field, '500');
    await press(page, 'sf-view-flow [data-action="submit"]');
    says((await sent(page)).length === 0, 'nothing is sent', await sent(page));
    says(await input.inputValue() === '500' && await focused(input), 'the text and the focus stay');
    says((await said(page, '100')).length === 1, 'the field says why, once', await said(page, '100'));
    await type(page, field, '50');
    await press(page, 'sf-view-flow [data-action="submit"]');
    says((await sent(page))[0]?.amount === 50, 'the right number goes', await sent(page));
  });
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
