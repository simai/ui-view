#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// sf-view-properties: a field's error is said once (C153 (3), C55, C182 (6)).
// Larena: a record open for editing whole (mode="edit"), a required text field
// typed in and cleared, «Сохранить» -- «Заполните поле» stood under the field
// twice, the control's line and the card's.
//
// A record with every editable type, all required, pressed for real at 1440
// light, 768 dark and 390 light, each in a fresh page:
// 1. Save with nothing entered, and after a value was typed and cleared: one
//    visible line at every field, on the message step (never none, never two);
// 2. a screen reader is told once: the words are the description of the
//    field's group or control, and no alert of the card repeats them;
// 3. two errors or more focus the summary, and its link the field's control;
//    one error focuses the control itself (a rich text's text);
// 4. a corrected value takes its line away; the others stay;
// 5. the host's refusal: of one field -- its words once, at the field, for a
//    control that says errors and for one that has no line; of the save as a
//    whole, or of a field the record does not show -- one line of the card;
// 6. one group edited in place, and one value in its window: one line, the
//    focus on the control.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const WORDS = 'Заполните поле';
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>one error</title>
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>window.sfPath='/distr/';window.sfSmartPath='/distr/';window.SF_BOOT_CONFIG={preloader:{enabled:false},packages:{view:{base:'/distr/smart/'}}};</script>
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
const browser = await chromium.launch({headless: true, channel: process.env.PROBE_CHANNEL || undefined, ignoreDefaultArgs: ['--hide-scrollbars']});

for (const view of [{width: 1440, theme: 'light'}, {width: 768, theme: 'dark'}, {width: 390, theme: 'light'}]) {
  const at = `${view.width} ${view.theme}`;
  const check = (what, ok, got = '') => {
    checks += 1;
    if (!ok) failures.push(`${at}: ${what}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
  };
  theme = view.theme;
  const page = await browser.newPage({viewport: {width: view.width, height: 1000}});
  page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);

  // A record of these fields on a fresh card; the host answers window.answer.
  const open = async (keys, attributes = {}) => {
    await page.evaluate(async ({keys, attributes}) => {
      await window.SF?.Loader?.ensure?.(['sf-view-properties']);
      await customElements.whenDefined('sf-view-properties');
      document.querySelectorAll('sf-view-properties').forEach((node) => node.remove());
      const options = [1, 2, 3, 4, 5, 6].map((n) => ({value: `o${n}`, label: `Вариант номер ${n}`}));
      const short = [{value: 'a', label: 'Да'}, {value: 'b', label: 'Нет'}];
      const row = [{key: 'n', label: 'Имя', propertyType: 'string', required: true}, {key: 'q', label: 'Кол', propertyType: 'number'}];
      const types = {
        string: ['string'], masked: ['string', {mask: '0000000000'}], phone: ['phone'], password: ['password'], url: ['url'], email: ['email'],
        link: ['link'], inn: ['ru.inn'], text: ['text'], html: ['html'], number: ['number'], integer: ['number', {decimals: 0}],
        date: ['date'], datetime: ['datetime'], time: ['time'], bool: ['boolean'], boolcheck: ['boolean', {template: 'checkbox'}],
        boolbuttons: ['boolean', {template: 'buttons'}], choice: ['choice', {options}], choiceshort: ['choice', {options: short}],
        choicebuttons: ['choice', {options: short, template: 'buttons'}], multi: ['choices', {options}], multishort: ['choices', {options: short}],
        checklist: ['choices', {template: 'checklist', options: [...Array(12)].map((_, n) => ({value: `z${n}`, label: `Пункт ${n}`}))}],
        user: ['user', {options}], userasked: ['user'], record: ['record'], relation: ['relation'], lookup: ['lookup', {options}],
        file: ['file'], files: ['file', {multiple: true}], image: ['file', {template: 'image', accept: 'image/*'}], color: ['color'],
        include: ['include'], money: ['money'], moneyfixed: ['money', {currency: 'RUB'}], percent: ['percent'],
        items: ['items', {columns: row}], itemsrow: ['items', {columns: row, minRows: 1}],
        complex: ['complex', {parts: [{key: 'a', label: 'А', propertyType: 'string'}, {key: 'b', label: 'Б', propertyType: 'string', required: true}]}],
        requisites: ['ru.requisites'],
      };
      const fields = (keys ?? Object.keys(types)).map((key) => ({key, label: key, propertyType: types[key][0], required: true, value: null, ...types[key][1]}));
      const record = {record_id: 'r1', revision: '1', actions: ['record.edit'],
        sections: [{key: 'm', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields}]}]};
      const card = document.createElement('sf-view-properties');
      for (const [name, value] of Object.entries({'record-id': 'r1', collection: 'c', ...attributes})) card.setAttribute(name, value);
      card.style.display = 'block';
      document.body.append(card);
      window.saves = 0;
      window.answer = null;
      card.setHostPort({version: '1.23.0', capabilities: ['field-options', 'field-upload'], async raise(intent) {
        if (intent === 'record.load') return {answer: 'applied', record};
        if (/save/u.test(intent)) {
          window.saves += 1;
          return window.answer ?? {answer: 'applied', record};
        }
        return {answer: 'applied', items: []};
      }});
    }, {keys, attributes});
    await page.waitForFunction(() => document.querySelector('sf-view-properties [data-field], sf-view-properties [data-quick]'), null, {timeout: 60000});
    await page.waitForFunction(() => [...document.querySelectorAll('sf-view-properties *')].every((node) => !node.localName.startsWith('sf-') || customElements.get(node.localName)), null, {timeout: 60000});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
  };
  const save = async (action = 'save') => {
    const button = page.locator(`sf-view-properties [data-action="${action}"]:visible`).last();
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await page.waitForTimeout(500);
  };
  // The visible lines with these words under a root, and what a reader is told.
  const read = (words = WORDS, selector = 'sf-view-properties [data-field]') => page.evaluate(({words, selector}) => {
    const visible = (node) => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
    return [...document.querySelectorAll(selector)].map((box) => {
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      const lines = [];
      while (walker.nextNode()) if (walker.currentNode.data.includes(words) && visible(walker.currentNode.parentElement)) lines.push(walker.currentNode.parentElement);
      const described = [...box.querySelectorAll('[aria-describedby], [aria-errormessage]')].filter((node) => {
        const ids = `${node.getAttribute('aria-describedby') ?? ''} ${node.getAttribute('aria-errormessage') ?? ''}`.split(/\s+/u).filter(Boolean);
        return ids.some((id) => document.getElementById(id)?.textContent.includes(words));
      });
      return {key: box.dataset.field ?? box.dataset.quickEditor, lines: lines.length,
        own: lines.filter((node) => node.matches('.sf-property-view-field-error')).map((node) => getComputedStyle(node).fontSize),
        described: described.length,
        alerts: [...box.querySelectorAll('.sf-property-view-field-error[role="alert"]')].filter((node) => node.textContent.includes(words)).length};
    });
  }, {words, selector});
  const focused = () => page.evaluate(() => {
    const node = document.activeElement;
    return {field: node?.closest('[data-quick-editor]')?.dataset.quickEditor ?? node?.closest('[data-field]')?.dataset.field ?? null, tag: node?.localName,
      role: node?.getAttribute('role'), summary: Boolean(node?.closest('.sf-property-view-error-summary'))};
  });
  const told = (what, rows) => {
    const wrong = rows.filter((row) => row.lines !== 1);
    check(`${what}: one line at every field`, rows.length > 0 && !wrong.length, wrong.map((row) => `${row.key} ${row.lines}`));
    // The card's own line looks as the controls' do: 14 px, 12 below 960.
    const size = view.width >= 960 ? '14px' : '12px';
    const other = rows.filter((row) => row.own.some((one) => one !== size));
    check(`${what}: the card's line is on the message step`, !other.length, other.map((row) => `${row.key} ${row.own}`));
    const untold = rows.filter((row) => !row.described || row.alerts);
    check(`${what}: a reader is told by the description, and by no alert beside it`, !untold.length, untold.map((row) => `${row.key} described ${row.described} alerts ${row.alerts}`));
  };

  // 1, 2. Every type, nothing entered.
  await open(null, {mode: 'edit'});
  await save();
  const untouched = await read();
  check('every type is on the card', untouched.length === 41, untouched.length);
  told('nothing entered', untouched);
  check('nothing was sent', await page.evaluate(() => window.saves) === 0);

  // 1-4. Typed and cleared.
  const typed = {string: 'input', email: 'input', text: 'textarea', html: '[contenteditable="true"]', number: 'input', percent: 'input', inn: 'input'};
  await open([...Object.keys(typed), 'checklist', 'file'], {mode: 'edit'});
  for (const [key, control] of Object.entries(typed)) {
    await page.locator(`[data-field="${key}"] ${control}`).first().click();
    await page.keyboard.type('12');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Backspace');
  }
  await save();
  told('typed and cleared', await read());
  check('two errors and more: the focus is on the summary', (await focused()).summary, await focused());
  await page.locator('sf-view-properties .sf-property-view-error-summary').getByText('html').first().click();
  await page.waitForTimeout(200);
  const toHtml = await focused();
  check('a link of the summary leads to the text of the rich text', toHtml.field === 'html' && toHtml.role === 'textbox', toHtml);
  for (const [key, control] of Object.entries(typed)) {
    if (key === 'inn' || key === 'email') continue;
    await page.locator(`[data-field="${key}"] ${control}`).first().click();
    await page.keyboard.type('12');
  }
  await page.locator('[data-field="checklist"]').getByText('Пункт 0', {exact: true}).first().click();
  await page.waitForTimeout(400);
  const corrected = (await read()).filter((row) => row.lines).map((row) => row.key);
  check('a corrected value takes its line away, the rest stay', corrected.join() === 'email,inn,file', corrected);

  // 3, 5. One field, the host's refusal, the correction.
  for (const [key, control, said] of [['string', 'input', true], ['html', '[contenteditable="true"]', true], ['choice', null, true], ['checklist', null, false], ['items', null, false], ['file', null, false]]) {
    await open([key], {mode: 'edit'});
    await save();
    const one = await focused();
    check(`one error, ${key}: the focus is in the field`, one.field === key && (key !== 'html' || one.role === 'textbox'), one);
    await page.evaluate((key) => {
      const card = document.querySelector('sf-view-properties');
      const field = card.sections[0].groups[0].fields[0];
      field.required = false;
      card.errors.clear();
      card.requestComponentUpdate('probe');
      window.answer = {answer: 'refused', errors: {[key]: 'Отказ сервера'}};
    }, key);
    await page.waitForTimeout(200);
    check(`${key}: the first error is gone`, (await read())[0]?.lines === 0);
    if (control) {
      await page.locator(`[data-field="${key}"] ${control}`).first().click();
      await page.keyboard.type('слово');
    } else if (key === 'checklist') {
      await page.locator('[data-field="checklist"]').getByText('Пункт 0', {exact: true}).first().click();
    } else {
      await page.evaluate((key) => {
        const card = document.querySelector('sf-view-properties');
        const values = {choice: 'o2', items: [{n: 'Строка', q: 1}], file: {id: 'f1', name: 'a.pdf', url: '#a.pdf'}};
        card.changeField(card.sections[0].groups[0].fields[0], values[key]);
      }, key);
      await page.waitForTimeout(200);
    }
    await save();
    const refused = await read('Отказ сервера');
    told(`the host refuses ${key}`, refused);
    check(`the host refuses ${key}: ${said ? 'the control says it' : 'the card says it'}`,
      await page.evaluate(() => Boolean(document.querySelector('[data-field] > .sf-property-view-field-error'))) !== said);
    if (control) {
      await page.locator(`[data-field="${key}"] ${control}`).first().click();
      await page.keyboard.type('!');
      await page.waitForTimeout(300);
      check(`the host refuses ${key}: a new entry takes the line away`, (await read('Отказ сервера'))[0]?.lines === 0);
    }
  }
  // A host that takes no files: the field has no control, its line is said.
  await open(['file', 'string'], {mode: 'edit'});
  await page.evaluate(() => {
    const card = document.querySelector('sf-view-properties');
    card.hostPort.capabilities.splice(0);
    card.requestComponentUpdate('probe');
  });
  await page.waitForTimeout(300);
  await save();
  const [noUpload] = await read();
  check('a file with no upload: one line, said as it appears', noUpload.lines === 1 && noUpload.described + noUpload.alerts === 1, noUpload);
  for (const [what, answer] of [['of the save as a whole', {answer: 'refused', message: 'Отказ сервера'}], ['of a field the record does not show', {answer: 'refused', errors: {hidden: 'Отказ сервера'}}]]) {
    await open(['string'], {mode: 'edit'});
    await page.locator('[data-field="string"] input').first().click();
    await page.keyboard.type('слово');
    await page.evaluate((answer) => { window.answer = answer; }, answer);
    await save();
    const [whole] = await read('Отказ сервера', 'sf-view-properties');
    const [field] = await read('Отказ сервера');
    check(`a refusal ${what}: one line, not at a field`, whole.lines === 1 && field.lines === 0, [whole.lines, field.lines]);
  }

  // 6. A group in place; one value in its window.
  await open(['string'], {edit: 'group'});
  await page.locator('sf-view-properties [data-action="edit"]:visible, sf-view-properties .sf-property-view-edit:visible').first().click();
  await page.waitForTimeout(700);
  await page.locator('sf-view-properties sf-form [name], sf-view-properties sf-form input').first().click();
  await page.keyboard.type('12');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  await page.locator('sf-view-properties').getByRole('button', {name: 'Сохранить'}).last().click();
  await page.waitForTimeout(500);
  const [group] = await read(WORDS, 'sf-view-properties sf-form');
  check('a group in place: one line at its field', group?.lines === 1, group);

  await open(['number', 'string'], {edit: 'group+quick'});
  await page.locator('sf-view-properties [data-quick="number"]').click();
  await page.waitForTimeout(500);
  const quick = 'sf-view-properties [data-quick-editor="number"]';
  await page.locator(`${quick} input`).first().click();
  await page.keyboard.type('5');
  await page.evaluate(() => { window.answer = {answer: 'refused', errors: {number: 'Отказ сервера'}}; });
  await page.locator(`${quick} [data-action="quick-save"]`).first().click();
  await page.waitForTimeout(600);
  told('one value in its window', await read('Отказ сервера', quick));
  const inWindow = await focused();
  check('one value in its window: the focus is on its control', inWindow.field === 'number' && inWindow.tag === 'input', inWindow);
  await page.close();
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
