#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// sf-view-properties over a host that reads by group (group-load): a record is
// typed in and «Создать» pressed for real; the three groups of its section are
// filled and stay filled, without a reload and without a grey bar left. The host
// answers record.create with the whole record, with one group of it, and with
// the id alone; the groups it did not carry are read, those it carried are not.
// With the id alone the arrangement is read once and the two other groups after it,
// so three reads; before 1.47.13 the arrangement was read twice, four in all.
// 1440 light, 768 dark and 390 light, three loads each, each in a fresh page.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const page$ = (theme) => `<!doctype html><html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><title>create groups</title>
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
  for (const [what, carried, asked] of [['the whole record', ['one', 'two', 'three'], 1], ['one group of it', ['two'], 2], ['the id alone', null, 3]]) for (let load = 1; load <= 3; load += 1) {
    const scene = `${what}, load ${load}`;
    const page = await browser.newPage({viewport: {width: view.width, height: 800}});
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`${at}: console ${message.text().slice(0, 200)}`); });
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.evaluate(async (carried) => {
        await window.SF?.Loader?.ensure?.(['sf-view-properties']);
        await customElements.whenDefined('sf-view-properties');
        const KEYS = ['one', 'two', 'three'];
        const record = (groups, value) => ({revision: '1', actions: ['record.edit'], sections: [{key: 's', label: 'Основное', groups: KEYS.map((key, n) => ({key, label: `Группа ${n + 1}`,
          ...(groups.includes(key) ? {fields: [{key: `f-${key}`, label: `Поле ${n + 1}`, propertyType: 'string', value: value(key)}]} : {fields: [], field_count: 1})}))}]});
        const values = {};
        const made = (groups) => ({record_id: 'r9', ...record(groups, (key) => values[`f-${key}`] ?? `от сервера ${key}`)});
        window.asked = [];
        const card = document.createElement('sf-view-properties');
        card.setAttribute('collection', 'c');
        card.setAttribute('mode', 'create');
        card.style.display = 'block';
        document.body.append(card);
        card.setHostPort({version: '1.23.0', capabilities: ['group-load'], async raise(intent, payload) {
          window.asked.push(payload?.group === undefined ? intent : `${intent}:${payload.group}`);
          await new Promise((done) => { setTimeout(done, 120); });
          if (intent === 'record.load') return {answer: 'applied', record: record(KEYS, () => '')};
          if (intent === 'record.create') { Object.assign(values, payload.values); return {answer: 'applied', record_id: 'r9', ...(carried ? {record: made(carried)} : {})}; }
          if (intent === 'group.load') return {answer: 'applied', group: payload.group ?? 'one', revision: '1', record: made([payload.group ?? 'one'])};
          return {answer: 'applied', items: []};
        }});
      }, carried);
      const input = page.locator('[data-field="f-one"] input').first();
      await input.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await input.click();
      await page.keyboard.type('Новая запись');
      await page.locator('[data-action="create"]:visible').last().click();
      await page.waitForTimeout(1500);
      const drawn = await drawnTheme(page);
      check(`the page is drawn ${view.theme}`, drawn.theme === view.theme && drawn.classes.includes(`theme-${view.theme}`), drawn);
      const got = await page.evaluate(() => {
        const visible = (node) => node.getClientRects().length > 0;
        return {texts: ['one', 'two', 'three'].map((key) => [...document.querySelectorAll(`[data-group="${key}"]`)].filter(visible).map((node) => node.textContent.replace(/\s+/gu, ' ').trim()).join()),
          grey: [...document.querySelectorAll('sf-view-properties .sf-skeleton, sf-view-properties sf-skeleton')].filter(visible).length,
          reads: window.asked.filter((one) => one.startsWith('group.load')).length};
      });
      check(`${scene}: every group is filled`, got.texts[0].includes('Новая запись') && got.texts[1].includes('от сервера two') && got.texts[2].includes('от сервера three'), got);
      check(`${scene}: no grey bar is left`, got.grey === 0, got.grey);
      check(`${scene}: only what was not carried is read`, got.reads === asked, got.reads);
      if (process.env.PROBE_SHOTS && load === 1) await page.screenshot({path: join(process.env.PROBE_SHOTS, `create-groups-${carried?.length ?? 0}-${view.width}.png`)});
    } catch (error) { failures.push(`${at}: ${scene}: stopped: ${String(error.message).split('\n')[0]}`); }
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
