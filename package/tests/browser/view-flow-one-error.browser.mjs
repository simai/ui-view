#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// sf-view-flow: a field's error is said once (C153 (3), C55, C182 (6)), as in
// sf-view-properties (property-view-one-error), whose js/field-error.js it uses.
// The flow drew its own line under every wrong field, so a required field typed
// in and cleared, or a value the host refused, was said twice.
//
// A block asking for every type of value, all required, with real presses at
// 1440 light and 390 dark:
// 1. Send with nothing entered, and after a value was typed and cleared: one
//    visible line at every field, never none, never two; told to a reader once;
//    nothing sent; the focus in the first wrong field;
// 2. a corrected value takes its line away, the others stay;
// 3. the host's refusal of a field: its words once, the focus on the control;
//    a new entry takes them away, an accepted Send leaves none;
// 4. the host's refusal of the answer as a whole, of a field the block does not
//    hold, and of a field its condition hides: one line, the status line, and a
//    status line the host wrote itself is kept.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const WORDS = 'Заполните поле';
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>one error in a flow</title>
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

for (const view of [{width: 1440, theme: 'light'}, {width: 390, theme: 'dark'}]) {
  const at = `${view.width} ${view.theme}`;
  const check = (what, ok, got = '') => {
    checks += 1;
    if (!ok) failures.push(`${at}: ${what}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
  };
  theme = view.theme;
  const page = await browser.newPage({viewport: {width: view.width, height: 1000}});
  page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);

  // A block asking for these fields; the host settles a Send with window.answer.
  const open = async (keys, {extra = []} = {}) => {
    await page.evaluate(async ({keys, extra}) => {
      await window.SF?.Loader?.ensure?.(['sf-view-flow']);
      await customElements.whenDefined('sf-view-flow');
      document.querySelectorAll('sf-view-flow').forEach((node) => node.remove());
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
      const block = document.createElement('sf-view-flow');
      for (const [name, value] of Object.entries({mode: 'edit', heading: 'Заявка', 'block-id': 'b1'})) block.setAttribute(name, value);
      window.sent = [];
      window.answer = {answer: 'applied'};
      block.addEventListener('sf-view-flow-answer', (event) => {
        window.sent.push(event.detail);
        setTimeout(() => block.settle(window.answer), 50);
      });
      block.fields = [...fields, ...extra];
      document.body.append(block);
    }, {keys, extra});
    await page.waitForFunction(() => document.querySelector('sf-view-flow [data-field]'), null, {timeout: 60000});
    await page.waitForFunction(() => [...document.querySelectorAll('sf-view-flow *')].every((node) => !node.localName.startsWith('sf-') || customElements.get(node.localName)), null, {timeout: 60000});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
  };
  const send = async () => {
    const button = page.locator('sf-view-flow button[data-action="submit"]');
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await page.waitForTimeout(500);
  };
  // The visible lines with these words under a root, and what a reader is told.
  const read = (words = WORDS, selector = 'sf-view-flow [data-field]') => page.evaluate(({words, selector}) => {
    const OWN = '.sf-property-view-field-error, .sf-view-flow__error';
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
        own: lines.filter((node) => node.matches(OWN)).map((node) => getComputedStyle(node).fontSize),
        described: described.length,
        alerts: [...box.querySelectorAll('[role="alert"]')].filter((node) => node.textContent.includes(words)).length};
    });
  }, {words, selector});
  const status = () => page.evaluate(() => document.querySelector('.sf-view-flow__status')?.textContent.trim() ?? '');
  const focused = () => page.evaluate(() => {
    const node = document.activeElement;
    return {field: node?.closest('[data-field]')?.dataset.field ?? null, tag: node?.localName, role: node?.getAttribute('role'), help: Boolean(node?.closest('sf-help-mark'))};
  });
  const told = (what, rows) => {
    const wrong = rows.filter((row) => row.lines !== 1);
    check(`${what}: one line at every field`, rows.length > 0 && !wrong.length, wrong.map((row) => `${row.key} ${row.lines}`));
    const untold = rows.filter((row) => Boolean(row.described) === Boolean(row.alerts));
    check(`${what}: a reader is told once`, !untold.length, untold.map((row) => `${row.key} described ${row.described} alerts ${row.alerts}`));
  };

  // 1. Every type, nothing entered.
  await open(null);
  await send();
  const untouched = await read();
  check('every type is in the block', untouched.length === 41, untouched.length);
  told('nothing entered', untouched);
  // The block's own line looks as the controls' message does (C55).
  const look = await page.evaluate(() => {
    const of = (node) => { const style = getComputedStyle(node); return `${style.fontSize} ${style.lineHeight} ${style.color}`; };
    const control = document.querySelector('[data-field="string"] [data-field-message="error"]');
    const own = [...document.querySelectorAll('.sf-property-view-field-error, .sf-view-flow__error')];
    return {control: control ? of(control) : null, own: [...new Set(own.map(of))]};
  });
  check("the block's line looks as the controls' message", look.own.length === 1 && look.own[0] === look.control, look);
  check('nothing was sent', await page.evaluate(() => window.sent.length) === 0);
  check('the status line says it', await status() !== '');
  const first = await focused();
  check('the focus is in the first wrong field', first.field === 'string' && first.tag === 'input', first);

  // 1, 2. Typed and cleared, then corrected.
  const typed = {string: 'input', email: 'input', text: 'textarea', html: '[contenteditable="true"]', number: 'input', percent: 'input', inn: 'input'};
  await open([...Object.keys(typed), 'checklist']);
  for (const [key, control] of Object.entries(typed)) {
    await page.locator(`[data-field="${key}"] ${control}`).first().click();
    await page.keyboard.type('12');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Backspace');
  }
  await send();
  told('typed and cleared', await read());
  for (const [key, control] of Object.entries(typed)) {
    if (key === 'inn' || key === 'email') continue;
    await page.locator(`[data-field="${key}"] ${control}`).first().click();
    await page.keyboard.type('12');
  }
  await page.locator('[data-field="checklist"]').getByText('Пункт 0', {exact: true}).first().click();
  await page.waitForTimeout(400);
  const corrected = (await read()).filter((row) => row.lines).map((row) => row.key);
  check('a corrected value takes its line away, the rest stay', corrected.join() === 'email,inn', corrected);

  // 3. The host refuses one field.
  const values = {number: 12, choice: 'o2', multi: ['o1'], date: '2026-12-30', items: [{n: 'Строка', q: 1}], checklist: null};
  for (const [key, control] of [['string', 'input'], ['text', 'textarea'], ['html', '[contenteditable="true"]'], ['number', 'input'],
    ['date', null], ['choice', null], ['choiceshort', null], ['multi', null], ['checklist', null], ['items', null]]) {
    await open([key]);
    if (control) {
      await page.locator(`[data-field="${key}"] ${control}`).first().click();
      await page.keyboard.type('12');
    } else if (key === 'checklist' || key === 'choiceshort') {
      await page.locator(`[data-field="${key}"]`).getByText(key === 'checklist' ? 'Пункт 0' : 'Да', {exact: true}).first().click();
    } else {
      await page.evaluate(([key, value]) => { const block = document.querySelector('sf-view-flow'); block.changeField(block.fields[0], value); }, [key, values[key]]);
    }
    await page.waitForTimeout(200);
    await page.evaluate((key) => { window.answer = {answer: 'refused', errors: {[key]: 'Отказ сервера'}}; }, key);
    await send();
    check(`the host refuses ${key}: it was sent`, await page.evaluate(() => window.sent.length) === 1);
    told(`the host refuses ${key}`, await read('Отказ сервера'));
    const at = await focused();
    check(`the host refuses ${key}: the focus is in the field`, at.field === key && (key !== 'html' || at.role === 'textbox'), at);
    if (!control) continue;
    await page.locator(`[data-field="${key}"] ${control}`).first().click();
    await page.keyboard.type('3');
    await page.waitForTimeout(300);
    check(`the host refuses ${key}: a new entry takes the line away`, (await read('Отказ сервера'))[0]?.lines === 0);
    await page.evaluate(() => { window.answer = {answer: 'applied'}; });
    await send();
    const [whole] = await read('Отказ сервера', 'sf-view-flow');
    check(`${key}: accepted, no error left`, whole.lines === 0 && await page.evaluate(() => document.querySelector('sf-view-flow').state) === 'accepted');
  }

  // 4. What no field can say.
  const hidden = [{key: 'hid', label: 'Скрытое', propertyType: 'string', value: null, when: {visible: {field: 'string', op: 'eq', value: 'никогда'}}}];
  for (const [what, answer, said] of [
    ['of the answer as a whole', {answer: 'refused', message: 'Отказ сервера'}, 'Отказ сервера'],
    ['of a field the block does not hold', {answer: 'refused', errors: {other: 'Отказ сервера'}}, 'Отказ сервера'],
    ['of a field its condition hides', {answer: 'refused', errors: {hid: 'Отказ сервера'}}, 'Отказ сервера'],
    ['of a hidden field, with the host\'s sentence', {answer: 'refused', errors: {hid: 'Отказ сервера'}, message: 'Проверьте поля'}, 'Проверьте поля'],
  ]) {
    await open(['string'], {extra: hidden});
    check('the hidden field is hidden', await page.locator('[data-field="hid"]').count() === 0);
    await page.locator('[data-field="string"] input').first().click();
    await page.keyboard.type('слово');
    await page.evaluate((answer) => { window.answer = answer; }, answer);
    await send();
    const [whole] = await read(said, 'sf-view-flow');
    const [field] = await read(said);
    check(`a refusal ${what}: one line, not at a field`, whole.lines === 1 && field.lines === 0, [whole.lines, field.lines, await status()]);
    check(`a refusal ${what}: the status line says it`, (await status()).includes(said), await status());
  }
  await page.close();
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
