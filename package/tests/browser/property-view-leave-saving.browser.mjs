#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Leaving the record card (a panel) while its save is on its way, by real presses
// over a host that answers when the probe says so (Backend: 390, a group):
// - same: «Сохранить», then the cross or Escape: no question, one request, the
//   panel stays with its loading and closes with the answer;
// - refused, conflict, broken: the panel stays with the entry and the words, and
//   the next save does not close it;
// - later (the whole record): typed after the save, then the cross: the question;
//   «Отмена» closes after the answer with the later entry gone, «Сохранить» sends
//   it alone and closes after the second answer;
// - silent: a double click on the cross keeps the panel, a press after a second
//   closes it, nothing is sent again;
// - window of one value: a press outside keeps it, a refusal is seen in it, and it
//   closes with the save;
// - another group's «Изменить» opens once the save applies.
// 1440 light, 768 dark and 390×844 light, each scene in a fresh page.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>leave saving</title>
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

for (const view of [{width: 1440, height: 900, theme: 'light'}, {width: 768, height: 1024, theme: 'dark'}, {width: 390, height: 844, theme: 'light'}]) {
  const at = `${view.width} ${view.theme}`;
  theme = view.theme;
  const open = async (attributes) => {
    const page = await browser.newPage({viewport: {width: view.width, height: view.height}});
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`${at}: console ${message.text().slice(0, 200)}`); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async (attributes) => {
      await window.SF?.Loader?.ensure?.(['sf-view-properties', 'sf-form', 'sf-popover', 'sf-drawer']);
      await customElements.whenDefined('sf-view-properties');
      const values = {name: '', note: '', city: ''};
      const field = (key, label) => ({key, label, propertyType: 'string', value: values[key]});
      let revision = 1;
      const record = () => ({record_id: 'r1', title: 'Запись', revision: String(revision), actions: ['record.edit'],
        sections: [{key: 's', label: 'Основное', groups: [
          {key: 'g', label: 'Группа', columns: 1, fields: [field('name', 'Название'), field('note', 'Заметка')]},
          {key: 'h', label: 'Адрес', columns: 1, fields: [field('city', 'Город')]}]}]});
      window.sent = [];
      window.closes = [];
      window.reply = (how) => {
        const one = window.sent.findLast((entry) => entry.done);
        const {done} = one;
        one.done = null;
        if (how === 'broken') return done(Promise.reject(new TypeError('Failed to fetch')));
        if (how === 'refused') return done({answer: 'refused', message: 'Не принято'});
        if (how === 'conflict') return done({answer: 'conflict', message: 'Запись изменена'});
        Object.assign(values, one.values);
        revision += 1;
        return done({answer: 'applied', record_id: 'r1', revision: String(revision), record: record()});
      };
      const card = document.createElement('sf-view-properties');
      for (const [name, value] of Object.entries({collection: 'c', panel: 'true', open: 'true', 'record-id': 'r1', ...attributes})) card.setAttribute(name, value);
      // The page closes the card when it is asked to, as sf-view does.
      card.addEventListener('sf-view-properties-close', (event) => {
        window.closes.push({...event.detail});
        card.setAttribute('open', 'false');
      });
      document.body.append(card);
      window.card = card;
      card.setHostPort({version: '1.24.0', capabilities: [], raise(intent, payload) {
        if (intent === 'record.load') return Promise.resolve({answer: 'applied', record: record()});
        if (!/save/u.test(intent)) return Promise.resolve({answer: 'applied', items: []});
        return new Promise((done) => { window.sent.push({intent, values: payload.values, done}); });
      }});
    }, attributes);
    await page.locator('[data-field]:visible, [data-quick]:visible').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    return page;
  };
  const seen = (page, selector) => page.locator(selector).filter({visible: true});
  const press = async (page, selector) => {
    const box = await seen(page, selector).last().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(200);
  };
  const state = (page) => page.evaluate(() => ({sent: window.sent.length, closes: window.closes.length, unsaved: window.closes.at(-1)?.unsaved_fields ?? null}));
  const reply = async (page, how) => { await page.evaluate((how) => { window.reply(how); }, how); await page.waitForTimeout(700); };
  const QUESTION = '[data-leaving="true"]';
  const CROSS = '.sf-property-view-head [data-action="close"]';
  // How each surface is opened, its field and its Save.
  const FORMS = {
    group: {attributes: {edit: 'group'}, open: (page) => press(page, '[data-group="g"] [data-action="edit"], [data-action="edit"][data-group="g"]'), field: '[data-group="g"] [data-key="name"] input', save: '.sf-form-submit'},
    all: {attributes: {edit: 'group'}, open: (page) => page.evaluate(() => { window.card.editAll = true; window.card.requestComponentUpdate('editing'); }), field: '[data-field="name"] input', note: '[data-field="note"] input', save: '[data-action="save"]'},
    window: {attributes: {edit: 'group+quick'}, open: (page) => press(page, '[data-quick="name"]'), field: '[data-quick-editor="name"] input', save: '[data-quick-editor="name"] [data-action="quick-save"]'},
  };
  const scene = async (name, what, walk) => {
    const form = FORMS[name];
    const page = await open(form.attributes);
    const says = (words, ok, got = '') => {
      checks += 1;
      if (!ok) failures.push(`${at}: ${name}, ${what}: ${words}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
    };
    try {
      await form.open(page);
      await page.waitForTimeout(500);
      await seen(page, form.field).last().click();
      await page.keyboard.type('Первое');
      await press(page, form.save);
      says('one request goes', (await state(page)).sent === 1);
      await walk(page, says, form);
    } catch (error) { failures.push(`${at}: ${name}, ${what}: stopped: ${String(error.message).split('\n')[0]}`); }
    await page.close();
  };
  for (const name of ['group', 'all']) {
    for (const way of ['cross', 'escape']) await scene(name, `same, ${way}`, async (page, says) => {
      if (way === 'cross') await press(page, CROSS); else await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      says('no question', await seen(page, QUESTION).count() === 0);
      says('the panel stays', (await state(page)).closes === 0);
      if (process.env.PROBE_SHOTS) await page.screenshot({path: join(process.env.PROBE_SHOTS, `leave-saving-${name}-${way}-${view.width}.png`)});
      await reply(page, 'applied');
      const now = await state(page);
      says('closed with the answer, one request, nothing unsaved', now.closes === 1 && now.sent === 1 && now.unsaved === 0, now);
    });
    for (const how of ['refused', 'conflict', 'broken']) await scene(name, how, async (page, says, form) => {
      await press(page, CROSS);
      await reply(page, how);
      says('the panel stays', (await state(page)).closes === 0);
      says('the entry stays', await seen(page, form.field).last().inputValue() === 'Первое');
      const words = {refused: 'Не принято', conflict: 'Запись изменена', broken: 'Не удалось сохранить'}[how];
      says('the words are seen', await page.getByText(words).filter({visible: true}).count() > 0);
      await press(page, form.save);
      await reply(page, 'applied');
      const now = await state(page);
      says('the next save does not close it', now.sent === 2 && now.closes === 0, now);
    });
    await scene(name, 'silent', async (page, says) => {
      const box = await seen(page, CROSS).last().boundingBox();
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(300);
      says('a double click keeps it', (await state(page)).closes === 0);
      await page.waitForTimeout(1000);
      await press(page, CROSS);
      const now = await state(page);
      says('the next press closes it, nothing sent again', now.closes === 1 && now.sent === 1, now);
    });
  }
  for (const answer of ['leave-cancel', 'leave-save']) await scene('all', `later, ${answer}`, async (page, says, form) => {
    await seen(page, form.note).last().click();
    await page.keyboard.type('позже');
    await press(page, CROSS);
    says('the question', await seen(page, QUESTION).count() === 1);
    await press(page, `[data-action="${answer}"]`);
    says('waits for the first save', (await state(page)).closes === 0 && (await state(page)).sent === 1);
    await reply(page, 'applied');
    if (answer === 'leave-save') {
      const second = await page.evaluate(() => window.sent.at(-1).values);
      says('then the later entry goes, alone', Object.keys(second).join() === 'note', second);
      says('still open', (await state(page)).closes === 0);
      await reply(page, 'applied');
    }
    const now = await state(page);
    says('closed', now.closes === 1 && now.sent === (answer === 'leave-save' ? 2 : 1), now);
  });
  for (const how of ['applied', 'refused']) await scene('window', how, async (page, says, form) => {
    const box = await seen(page, '.sf-property-view-title').last().boundingBox();
    await page.mouse.click(box.x + 4, box.y + box.height / 2);
    await page.waitForTimeout(300);
    says('a press outside keeps the window', await seen(page, form.field).count() === 1);
    await reply(page, how);
    says(how === 'applied' ? 'the save closes it' : 'it stays', await seen(page, form.field).count() === (how === 'applied' ? 0 : 1));
    if (how === 'refused') says('the words are seen', await page.getByText('Не принято').filter({visible: true}).count() > 0);
    says('the panel stays', (await state(page)).closes === 0);
  });
  await scene('group', 'another group', async (page, says) => {
    await press(page, '[data-group="h"] [data-action="edit"], [data-action="edit"][data-group="h"]');
    says('no question', await seen(page, '[data-action="switch-save"]').count() === 0);
    await reply(page, 'applied');
    says('it opens with the answer', await seen(page, '[data-group="h"] [data-key="city"] input').count() === 1);
  });
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
