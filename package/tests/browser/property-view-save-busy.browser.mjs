#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// sf-view-properties while the port has not answered yet, by real presses and
// typing over a host that answers when the probe says so:
// - busy: «Создать», «Сохранить» of the whole form, of a group sf-form draws and
//   of the window of one value show the Framework's loading (aria-busy on the
//   button) until the answer; a press, Enter and, for the whole form and the
//   create, a press after an edit send nothing, the last also after 10.5 s;
// - given back: after a refusal and after a broken connection the button is
//   there, holds the focus and the next press goes;
// - later: what is typed while the save is on its way stands in its field after
//   the answer, the focus stays in it, and the next press sends it alone;
// - let go: a host that never answers, «Отмена», another entry and its save;
// - delete: «Удалить» is asked once, the «⋯» shows the loading and is back after
//   a refusal.
// 1440 light, 768 dark and 390 light, each scene in a fresh page.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>save busy</title>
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
  const open = async (attributes) => {
    const page = await browser.newPage({viewport: {width: view.width, height: 800}});
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`${at}: console ${message.text().slice(0, 200)}`); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async (attributes) => {
      await window.SF?.Loader?.ensure?.(['sf-view-properties', 'sf-form', 'sf-popover']);
      await customElements.whenDefined('sf-view-properties');
      const values = {name: '', note: ''};
      let revision = 1;
      const record = () => ({record_id: 'r1', revision: String(revision), actions: ['record.edit', 'record.delete'],
        sections: [{key: 's', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields: [
          {key: 'name', label: 'Название', propertyType: attributes.edit === 'group+quick' ? 'number' : 'string', value: values.name}, {key: 'note', label: 'Заметка', propertyType: 'string', value: values.note}]}]}]});
      window.sent = [];
      // The probe answers: applied, refused, broken.
      window.reply = (how) => {
        const one = window.sent.findLast((entry) => entry.done);
        const {done} = one;
        one.done = null;
        if (how === 'broken') return done(Promise.reject(new TypeError('Failed to fetch')));
        if (how === 'refused') return done({answer: 'refused', message: 'Не принято'});
        Object.assign(values, one.values);
        revision += 1;
        return done({answer: 'applied', record_id: 'r1', revision: String(revision), record: record()});
      };
      const card = document.createElement('sf-view-properties');
      for (const [name, value] of Object.entries({collection: 'c', ...attributes})) card.setAttribute(name, value);
      card.style.display = 'block';
      document.body.append(card);
      card.setHostPort({version: '1.24.0', capabilities: [], raise(intent, payload) {
        if (intent === 'record.load') return Promise.resolve({answer: 'applied', record: record()});
        if (!/save|create|delete/u.test(intent)) return Promise.resolve({answer: 'applied', items: []});
        return new Promise((done) => { window.sent.push({intent, values: payload.values, done}); });
      }});
    }, attributes);
    await page.locator('[data-field]:visible, [data-quick]:visible').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const drawn = await drawnTheme(page);
    check(`the page is drawn ${view.theme}`, drawn.theme === view.theme && drawn.classes.includes(`theme-${view.theme}`), drawn);
    return page;
  };
  const FORMS = {
    create: {attributes: {mode: 'create'}, field: (key) => `[data-field="${key}"] input`, button: '[data-action="create"]'},
    whole: {attributes: {'record-id': 'r1', mode: 'edit'}, field: (key) => `[data-field="${key}"] input`, button: '[data-action="save"]'},
    group: {attributes: {'record-id': 'r1', edit: 'group'}, field: (key) => `[data-group="g"] [data-key="${key}"] input`, button: '.sf-form-submit button', form: true},
    window: {attributes: {'record-id': 'r1', edit: 'group+quick'}, field: (key) => `[data-quick-editor="${key}"] input`, button: '[data-quick-editor="name"] [data-action="quick-save"]', one: true},
  };
  const enter = async (page, name) => {
    if (name === 'group') await page.locator('sf-view-properties [data-action="edit"]:visible').first().click();
    if (name === 'window') await page.locator('[data-quick="name"]').click();
    await page.waitForTimeout(500);
  };
  const sent = (page) => page.evaluate(() => window.sent.length);
  const reply = async (page, how) => { await page.evaluate((how) => { window.reply(how); }, how); await page.waitForTimeout(600); };
  const look = (page, selector) => page.evaluate((selector) => {
    const host = [...document.querySelectorAll(selector)].find((node) => node.getClientRects().length || node.querySelector('button')?.getClientRects().length);
    const button = host?.localName === 'button' ? host : host?.querySelector('button');
    return {there: Boolean(button), busy: button?.getAttribute('aria-busy') === 'true', off: Boolean(button?.disabled), focus: Boolean(button) && document.activeElement === button};
  }, selector);
  // A press at the button's place, as a person's: a loading button takes none.
  const press = async (page, selector) => {
    const box = await page.locator(`${selector} >> visible=true`).last().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(150);
  };
  for (const [name, form] of Object.entries(FORMS)) {
    // The window stands at a short field alone, a number here (QUICK_TYPES).
    const typing = form.one ? {first: '11', more: '2', later: '3', second: '22'} : {first: 'Первое', more: ' ещё', later: ' позже', second: 'Второе'};
    const scene = async (what, walk) => {
      const page = await open(form.attributes);
      try {
        await enter(page, name);
        const input = page.locator(form.field('name')).filter({visible: true}).last();
        await input.click();
        await page.keyboard.type(typing.first);
        await press(page, form.button);
        await walk(page, input, (ok, says, got) => check(`${name}, ${what}: ${says}`, ok, got));
      } catch (error) { failures.push(`${at}: ${name}, ${what}: stopped: ${String(error.message).split('\n')[0]}`); }
      await page.close();
    };
    await scene('busy', async (page, input, says) => {
      const wait = await look(page, form.button);
      says(wait.busy && wait.off, 'the button shows its loading', wait);
      if (process.env.PROBE_SHOTS) await page.screenshot({path: join(process.env.PROBE_SHOTS, `save-busy-${name}-${view.width}.png`)});
      await press(page, form.button);
      await input.press('Enter');
      if (!form.form) {
        await input.click();
        await page.keyboard.type(typing.more);
        await page.keyboard.press('Tab');
        await press(page, form.button);
      }
      if (name === 'create' || name === 'whole') {
        await page.waitForTimeout(10500);
        await press(page, form.button);
      }
      says(await sent(page) === 1, 'one request', await sent(page));
      says((await look(page, form.button)).busy, 'busy to the answer');
      await reply(page, 'applied');
      says(!(await look(page, form.button)).busy, 'not busy after it');
    });
    for (const how of ['refused', 'broken']) await scene(how, async (page, input, says) => {
      await reply(page, how);
      const back = await look(page, form.button);
      says(back.there && !back.busy && !back.off, 'the button is given back', back);
      says(back.focus, 'with the focus', back);
      says(await input.inputValue() === typing.first, 'the entry stays');
      await press(page, form.button);
      says(await sent(page) === 2, 'the next press goes', await sent(page));
    });
    if (!form.form) await scene('later', async (page, _input, says) => {
      const other = form.one ? 'name' : 'note';
      const typed = page.locator(form.field(other)).filter({visible: true}).last();
      await typed.click();
      await page.keyboard.press('End');
      await page.keyboard.type(typing.later);
      await reply(page, 'applied');
      const now = page.locator(form.field(other)).filter({visible: true}).last();
      const value = await now.inputValue();
      says(value.endsWith(typing.later.trim()), 'the later entry stands in its field', value);
      if (name !== 'create') says(await now.evaluate((node) => document.activeElement === node), 'the focus stays in it');
      await press(page, name === 'create' ? '[data-action="save"]' : form.button);
      const last = await page.evaluate(() => { const one = window.sent.at(-1); return {intent: one.intent, values: one.values}; });
      says(await sent(page) === 2 && last.intent !== 'record.create' && Object.keys(last.values).join() === other, 'the next press sends it alone', last);
    });
    // sf-form's own «Отмена» waits with the form.
    if (!form.form) await scene('let go', async (page, _input, says) => {
      await page.locator('[data-action="cancel"], [data-action="quick-cancel"]').filter({visible: true}).last().click();
      await page.waitForTimeout(400);
      if (form.one) await enter(page, name);
      const again = page.locator(form.field('name')).filter({visible: true}).last();
      await again.click();
      await page.keyboard.type(typing.second);
      says(!(await look(page, form.button)).busy, 'the button is theirs again');
      await press(page, form.button);
      says(await sent(page) === 2, 'the next press goes', await sent(page));
    });
  }
  const page = await open({'record-id': 'r1'});
  try {
    const menu = 'sf-view-properties [data-action="menu"]';
    const remove = async () => {
      await press(page, menu);
      await page.locator('[role^=menuitem]', {hasText: 'Удалить'}).filter({visible: true}).first().click();
      await page.waitForTimeout(300);
    };
    await remove();
    check('delete: the «⋯» shows the loading', (await look(page, menu)).busy, await look(page, menu));
    await press(page, menu);
    check('delete: asked once', await sent(page) === 1);
    await reply(page, 'refused');
    check('delete: the host\'s words', await page.getByText('Не принято').filter({visible: true}).count() === 1);
    await remove();
    check('delete: there again', await sent(page) === 2);
  } catch (error) { failures.push(`${at}: delete: stopped: ${String(error.message).split('\n')[0]}`); }
  await page.close();
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
