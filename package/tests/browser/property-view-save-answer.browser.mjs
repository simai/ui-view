#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// sf-view-properties: what a save is told is read where the person pressed it.
// A long form (40 fields) open whole, one group of it in place, the same record
// in a panel, and one value in its window; scrolled to Save, pressed for real.
// The words of a save nobody answered (unavailable with and without a message,
// and a host that throws) stand beside Save, on screen, once on the page, and
// the line over the record stays empty; what was typed stays; the same words
// go with the next save that is applied.
// So do the words of a refusal for the reason (reason_required) of a host that
// announces no change-reason: the card has no field for one; and of a refusal
// with a message and no field named, of a group save as of the whole one.
// A refusal of a field the form does not draw (its condition is false; hidden by
// the arrangement) is said there too, after the host's own sentence, with no
// «Ошибок: 1» beside it; of a field in a section not open, by the field's name.
// A delete the host throws on is said over the record, in the card's words.
// 1440 light, 768 dark and 390 light, each scene in a fresh page.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const FAILED = 'Не удалось сохранить';
const SAID = 'Сервер не ответил, повторите позже';
const WHY = 'Изменение закрытой сделки требует пояснения';
const CLOSED = 'Период закрыт';
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>save answer</title>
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
  const open = async (attributes, answer) => {
    const page = await browser.newPage({viewport: {width: view.width, height: 800}});
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async ({attributes, answer}) => {
      await window.SF?.Loader?.ensure?.(['sf-view-properties', 'sf-form', 'sf-popover']);
      await customElements.whenDefined('sf-view-properties');
      const fields = Array.from({length: 40}, (_, n) => (n === 39 && attributes.edit === 'group+quick'
        ? {key: 'f39', label: 'Поле 39', propertyType: 'number', value: 39} : {key: `f${n}`, label: `Поле ${n}`, propertyType: 'string', value: `значение ${n}`}));
      fields.push({key: 'hid', label: 'По условию', propertyType: 'string', when: {visible: {field: 'f0', op: 'eq', value: 'да'}}},
        {key: 'away', label: 'Убрано', propertyType: 'string', hidden: true});
      const record = {record_id: 'r1', revision: '1', actions: ['record.edit', 'record.delete'],
        sections: [{key: 'm', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields}]},
          ...(attributes['sections-as'] ? [{key: 'n', label: 'Вторая', groups: [{key: 'h', label: 'Далеко', columns: 1, fields: [{key: 'far', label: 'Дальнее поле', propertyType: 'string', value: 'а'}]}]}] : [])]};
      const card = document.createElement('sf-view-properties');
      for (const [name, value] of Object.entries({'record-id': 'r1', collection: 'c', ...attributes})) card.setAttribute(name, value);
      card.style.display = 'block';
      document.body.append(card);
      window.answer = answer;
      window.saves = 0;
      card.setHostPort({version: '1.23.0', capabilities: [], async raise(intent) {
        if (intent === 'record.load') return {answer: 'applied', record};
        if (!/save|delete/u.test(intent)) return {answer: 'applied', items: []};
        window.saves += 1;
        if (window.answer === 'throw') throw new TypeError('Failed to fetch');
        return window.answer ?? {answer: 'applied', record: {...record, revision: '2'}};
      }});
    }, {attributes, answer});
    await page.locator('[data-field]:visible, [data-quick]:visible').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const drawn = await drawnTheme(page);
    check(`the page is drawn ${view.theme}`, drawn.theme === view.theme && drawn.classes.includes(`theme-${view.theme}`), drawn);
    return page;
  };
  // Where the words stand: on screen, beside the pressed Save, once on the page.
  const read = (page, words, action) => page.evaluate(({words, action}) => {
    const visible = (node) => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
    const all = [];
    const walk = (from) => {
      for (const node of from.querySelectorAll('*')) {
        if (node.shadowRoot) walk(node.shadowRoot);
        if (visible(node) && [...node.childNodes].some((one) => one.nodeType === 3 && one.data.includes(words))) all.push(node);
      }
    };
    walk(document);
    const line = all[0];
    const box = line?.getBoundingClientRect();
    const save = [...document.querySelectorAll(`[data-action="${action}"]`)].filter(visible).at(-1)?.getBoundingClientRect();
    return {times: all.length, role: line?.closest('[role]')?.getAttribute('role') ?? null,
      onScreen: Boolean(box) && box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth,
      fromSave: box && save ? Math.round(Math.max(0, box.top - save.bottom, save.top - box.bottom)) : null,
      top: [...document.querySelectorAll('.sf-property-view-status')].filter(visible).map((node) => node.textContent.trim()).join()};
  }, {words, action});
  const FORMS = {whole: {mode: 'edit'}, group: {edit: 'group'}, panel: {panel: '', open: '', mode: 'edit'}, window: {edit: 'group+quick'}};
  for (const [form, attributes] of Object.entries(FORMS)) {
    for (const [answer, words] of [[{answer: 'unavailable'}, FAILED], [{answer: 'unavailable', message: SAID}, SAID], ['throw', FAILED],
      [{answer: 'refused', reason: 'reason_required', message: WHY}, WHY], [{answer: 'refused', reason: 'locked', message: CLOSED}, CLOSED]]) {
      const what = `${form}, ${answer === 'throw' ? 'the host throws' : answer.answer === 'refused' ? `refused ${answer.reason}` : answer.message ? 'unavailable with words' : 'unavailable'}`;
      const page = await open(attributes, answer);
      try {
        if (form === 'group') await page.locator('sf-view-properties [data-action="edit"]:visible, sf-view-properties .sf-property-view-edit:visible').first().click();
        if (form === 'window') await page.locator('[data-quick="f39"]').click();
        await page.waitForTimeout(700);
        const input = page.locator(form === 'window' ? '[data-quick-editor="f39"] input' : form === 'group' ? '[data-group="g"] input' : '[data-field="f39"] input').last();
        await input.click();
        // The window stands at a short field alone, a number here (QUICK_TYPES).
        const typed = form === 'window' ? '7' : ' слово';
        await page.keyboard.type(typed);
        const action = form === 'window' ? 'quick-save' : 'save';
        const save = page.locator(form === 'group' ? '[data-group="g"]' : 'body').getByRole('button', {name: 'Сохранить'}).filter({visible: true}).last();
        await save.click();
        await page.waitForTimeout(600);
        const got = await read(page, words, action);
        check(`${what}: once, on screen, the line over the record empty`, got.times === 1 && got.onScreen && got.top === '', got);
        // sf-form draws its own Save, so only the card's own bars are measured to.
        if (form !== 'group') check(`${what}: beside Save, an alert`, got.fromSave !== null && got.fromSave <= 24 && got.role === 'alert', got);
        if (answer === 'throw') check(`${what}: no technical text`, (await read(page, 'Failed to fetch', action)).times === 0);
        check(`${what}: the entry stays`, (await input.inputValue()).includes(typed.trim()));
        if (process.env.PROBE_SHOTS) await page.screenshot({path: join(process.env.PROBE_SHOTS, `save-answer-${form}-${answer === 'throw' ? 'throws' : answer.answer === 'refused' ? answer.reason : answer.message ? 'words' : 'plain'}-${view.width}.png`)});
        await page.evaluate(() => { window.answer = null; });
        await save.click();
        await page.waitForTimeout(600);
        check(`${what}: gone once the save is applied`, (await read(page, words, action)).times === 0 && await page.evaluate(() => window.saves) === 2);
      } catch (error) { failures.push(`${at}: ${what}: stopped: ${String(error.message).split('\n')[0]}`); }
      await page.close();
    }
  }
  // A delete nobody answered: the card stays and says so once, in words.
  {
    const page = await open({}, 'throw');
    try {
      await page.locator('sf-view-properties [data-action="menu"]:visible').first().click();
      await page.locator('[role^=menuitem]', {hasText: 'Удалить'}).filter({visible: true}).first().click();
      await page.waitForTimeout(600);
      const got = await read(page, 'Не удалось удалить', 'save');
      check('a delete the host throws on: said once, on screen', got.times === 1 && got.onScreen, got);
      check('a delete the host throws on: no technical text', (await read(page, 'Failed to fetch', 'save')).times === 0);
    } catch (error) { failures.push(`${at}: a delete: stopped: ${String(error.message).split('\n')[0]}`); }
    await page.close();
  }
  // A refusal no field on screen can say.
  for (const [what, attributes, errors, words] of [['a field its condition hides', {mode: 'edit'}, {hid: 'Поле закрыто'}, 'Не принято. Поле закрыто'],
    ['a field the arrangement hides', {mode: 'edit'}, {away: 'Поле закрыто'}, 'Не принято. Поле закрыто'],
    ['a field of a section not open', {mode: 'edit', 'sections-as': 'tabs'}, {far: 'Слишком длинно'}, 'Дальнее поле: Слишком длинно']]) {
    const page = await open(attributes, {answer: 'refused', message: 'Не принято.', errors});
    try {
      const input = page.locator('[data-field="f39"] input').last();
      await input.click();
      await page.keyboard.type(' слово');
      await page.locator('[data-action="save"]:visible').last().click();
      await page.waitForTimeout(600);
      const got = await read(page, words, 'save');
      check(`${what}: said once, beside Save, on screen`, got.times === 1 && got.onScreen && got.fromSave !== null && got.fromSave <= (errors.far ? 44 : 24), got);
      const count = await page.locator('.sf-property-view-errors:visible').count();
      check(`${what}: counted only where it can be found`, count === (errors.far ? 1 : 0), count);
      if (errors.far) {
        await page.getByRole('tab', {name: 'Вторая'}).filter({visible: true}).first().click();
        await page.waitForTimeout(500);
        check(`${what}: it stands at the field when the section opens`, await page.locator('[data-field="far"]').getByText('Слишком длинно').filter({visible: true}).count() === 1);
      }
    } catch (error) { failures.push(`${at}: ${what}: stopped: ${String(error.message).split('\n')[0]}`); }
    await page.close();
  }
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
