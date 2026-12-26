// The record card's «⋯» at the edge of the card on a touch screen. The Framework
// gives an icon button a touch area of 44 around its drawn size (the button's
// ::after under a coarse pointer), and at the edge that area reached 4 px past the
// card: a card on its own page at 390 was 366 wide in 362 and could be dragged
// sideways (Larena, sf-view-properties 1.40.1). The area lies inside the card now
// and keeps its 44.
//
// Rows the menu stands in: alone over the record, on the line with the subtitle,
// on the head of the history; with the host's own menu items too, whose hidden box
// follows the button. Left to right and right to left. The button itself does not
// move, and a mouse has no area at all.
//
//   node tests/browser/property-view-menu-touch.browser.mjs <build output root>
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const MOUNT = {core: 'core/core', rule: 'core/rule', component: 'component/component', utility: 'utility/utility', smart: 'smart/smart'};
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};
const page$ = (theme, dir) => `<!doctype html><html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>card menu touch</title>
<link rel="icon" href="data:,"><link rel="stylesheet" href="/distr/core/css/core.css">
<script>window.sfPath='/distr/';window.sfSmartPath='/distr/';window.SF_BOOT_CONFIG={theme:false,preloader:{enabled:false},packages:{view:{base:'/distr/smart/'}}};</script>
<script src="/distr/core/lang/ru.js"></script><script src="/distr/core/js/core.js"></script></head>
<body style="margin:0;padding:16px"></body></html>`;
let theme = 'light';
let dir = 'ltr';
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') {
    response.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
    return response.end(page$(theme, dir));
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
const shots = process.env.PROBE_SHOTS;

const LOOKS = [{width: 390, touch: true}, {width: 390, touch: true, dir: 'rtl', theme: 'dark'}, {width: 480, touch: true}, {width: 768, touch: true}, {width: 390, touch: false}, {width: 1440, touch: false}];
const SCENES = {
  row: {},
  'row, the host menu': {slot: true},
  line: {subtitle: true},
  'line, the host menu': {subtitle: true, slot: true},
  history: {history: true},
};

for (const look of LOOKS) {
  theme = look.theme ?? 'light';
  dir = look.dir ?? 'ltr';
  for (const [name, scene] of Object.entries(SCENES)) {
    const at = `${look.width} ${look.touch ? 'touch' : 'mouse'} ${dir}: ${name}`;
    const check = (what, ok, got = '') => {
      checks += 1;
      if (!ok) failures.push(`${at}: ${what}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
    };
    const context = await browser.newContext({viewport: {width: look.width, height: 800}, ...(look.touch ? {hasTouch: true, isMobile: true} : {})});
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.evaluate(async (scene) => {
        await window.SF?.Loader?.ensure?.(['sf-view-properties', 'sf-form', 'sf-badge']);
        await customElements.whenDefined('sf-view-properties');
        const host = document.createElement('sf-view-properties');
        host.setAttribute('collection', 'c');
        host.setAttribute('record-id', 'r1');
        host.setAttribute('edit', 'group');
        if (scene.slot) host.innerHTML = '<a slot="menu" href="#x">Пункт</a>';
        const field = (key) => ({key, label: 'Поле', propertyType: 'string', value: 'Значение'});
        host.setHostPort({version: '1.24.0', capabilities: scene.history ? ['record-history'] : [], raise(intent) {
          if (intent !== 'record.load') return Promise.resolve({answer: 'applied', items: [], entries: []});
          return Promise.resolve({answer: 'applied', record: {record_id: 'r1', revision: '1', title: 'Запись',
            ...(scene.subtitle ? {view: {head: {subtitle: ['a']}}} : {}), actions: ['record.edit', 'record.delete'],
            sections: [{key: 's', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields: ['a', 'b'].map(field)}]}]}});
        }});
        document.body.append(host);
      }, scene);
      await page.locator('sf-view-properties .sf-property-view-group').first().waitFor();
      await page.waitForTimeout(700);
      const drawn = await drawnTheme(page);
      check(`the page is drawn ${theme}`, drawn.theme === theme && drawn.classes.includes(`theme-${theme}`), drawn);
      if (scene.history) {
        await page.evaluate(() => document.querySelector('sf-view-properties').openHistory());
        await page.locator('.sf-property-view-history-head [aria-haspopup="menu"]').first().waitFor();
        await page.waitForTimeout(400);
      }
      const got = await page.evaluate(() => {
        const host = document.querySelector('sf-view-properties');
        const button = [...host.querySelectorAll('.sf-icon-button')].filter((one) => one.textContent.includes('more_horiz') && one.getClientRects().length).at(-1);
        const row = button.closest('.sf-property-view-host-actions, .sf-property-view-head-line-end, .sf-property-view-history-head');
        host.scrollLeft = document.dir === 'rtl' ? -50 : 50;
        const moved = host.scrollLeft;
        host.scrollLeft = 0;
        const box = button.getBoundingClientRect();
        const edge = host.getBoundingClientRect();
        const after = getComputedStyle(button, '::after');
        const holds = (x, y) => button.contains(document.elementFromPoint(x, y));
        let wide = 0;
        for (let x = 0; x < innerWidth; x += 1) if (holds(x + 0.5, box.top + box.height / 2)) wide += 1;
        let high = 0;
        for (let y = 0; y < innerHeight; y += 1) if (holds(box.left + box.width / 2, y + 0.5)) high += 1;
        return {row: row?.className.split(' ')[0] ?? null, scroll: host.scrollWidth - host.clientWidth, moved,
          page: document.documentElement.scrollWidth - innerWidth, wide, high, width: box.width,
          gap: document.dir === 'rtl' ? box.left - edge.left : edge.right - box.right, after: after.content};
      });
      const wanted = scene.history ? 'sf-property-view-history-head' : scene.subtitle ? 'sf-property-view-head-line-end' : 'sf-property-view-host-actions';
      check('the menu stands in the row the scene is about', got.row === wanted, got.row);
      check('nothing scrolls sideways', got.scroll === 0 && got.moved === 0 && got.page <= 0, got);
      check('the button stands at the edge of the card, as drawn before', Math.abs(got.gap) < 0.6, got.gap);
      if (look.touch) check('a finger has 44 to the side', got.wide >= 44, got.wide);
      if (look.touch && !scene.history && !scene.subtitle) check('and 44 down', got.high >= 44, got.high);
      if (!look.touch) check('a mouse has the button alone', got.after === 'none' && Math.abs(got.wide - got.width) <= 1, got);
      if (shots) await page.screenshot({path: `${shots}/${look.width}-${look.touch ? 'touch' : 'mouse'}-${dir}-${name.replace(/\W+/gu, '-')}.png`});
    } catch (error) {
      failures.push(`${at}: stopped: ${error.message.split('\n')[0]}`);
    }
    await context.close();
  }
}

await browser.close();
server.close();
if (!checks) failures.push('no check ran');
console.log(JSON.stringify({checks, failed: failures.length}));
for (const line of failures) console.log(line);
process.exit(failures.length ? 1 : 0);
