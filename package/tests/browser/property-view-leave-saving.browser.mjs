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
// - another group's «Изменить» opens once the save applies;
// - a file on its way (sf-view-properties 1.47.10; not run in the browser yet): the cross,
//   Escape or another view pressed while «Сохранить» waits for it is taken once the file is
//   in and the save applies; a file that does not load keeps the card and the text; one that
//   never comes: the cross or Escape pressed again closes the card, «Отменить» is the way
//   out of the wait for another view, and nothing is sent when it lands after all;
// - list (1440, the table, the cards, the board, the calendar with a record card
//   beside them): another record pressed over an entry: the question, Escape keeps
//   the card and the marked record, «Отмена» opens the other; over a save on its
//   way: opened with the answer, not opened after a refusal.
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

for (const view of [{width: 1440, height: 900, theme: 'light'}, {width: 768, height: 1024, theme: 'dark'}, {width: 390, height: 844, theme: 'light'}]) {
  const at = `${view.width} ${view.theme}`;
  theme = view.theme;
  const open = async (attributes, file = false) => {
    const page = await browser.newPage({viewport: {width: view.width, height: view.height}});
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => failures.push(`${at}: page error ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`${at}: console ${message.text().slice(0, 200)}`); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async ({attributes, file}) => {
      await window.SF?.Loader?.ensure?.(['sf-view-properties', 'sf-form', 'sf-popover', 'sf-drawer']);
      await customElements.whenDefined('sf-view-properties');
      const values = {name: '', note: '', city: '', doc: null};
      let profile = 'full';
      const field = (key, label) => ({key, label, propertyType: key === 'name' && attributes.edit === 'group+quick' ? 'number' : 'string', value: values[key]});
      let revision = 1;
      const record = () => ({record_id: 'r1', title: 'Запись', revision: String(revision), actions: ['record.edit'],
        ...(file ? {view: {editable: [], layers: {}, profile, profiles: [{id: 'full', label: 'Полный', shared: true}, {id: 'short', label: 'Краткий', shared: true}]}} : {}),
        sections: [{key: 's', label: 'Основное', groups: [
          {key: 'g', label: 'Группа', columns: 1, fields: [field('name', 'Название'), field('note', 'Заметка'), ...(file ? [{key: 'doc', label: 'Документ', propertyType: 'file', value: values.doc}] : [])]},
          {key: 'h', label: 'Адрес', columns: 1, fields: [field('city', 'Город')]}]}]});
      window.sent = [];
      window.closes = [];
      window.uploads = [];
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
      card.setHostPort({version: '1.24.0', capabilities: file ? ['view-settings', 'field-upload'] : [], raise(intent, payload) {
        if (intent === 'record.load') return Promise.resolve({answer: 'applied', record: record()});
        if (intent === 'field.upload') return new Promise((done) => { window.uploads.push(done); });
        if (intent === 'view.profile') { profile = payload.profile; return Promise.resolve({answer: 'applied', record: record()}); }
        if (!/save/u.test(intent)) return Promise.resolve({answer: 'applied', items: []});
        return new Promise((done) => { window.sent.push({intent, values: payload.values, done}); });
      }});
    }, {attributes, file});
    await page.locator('[data-field]:visible, [data-quick]:visible').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    const drawn = await drawnTheme(page);
    checks += 1;
    if (!(drawn.theme === view.theme && drawn.classes.includes(`theme-${view.theme}`))) failures.push(`${at}: the page is not drawn ${view.theme} -- ${JSON.stringify(drawn)}`);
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
  const CROSS = '.sf-property-view-head [data-action="close"] button';
  // How each surface is opened, its field and its Save.
  const FORMS = {
    group: {attributes: {edit: 'group'}, open: (page) => press(page, '[data-group="g"] [data-action="edit"], [data-action="edit"][data-group="g"]'), field: '[data-group="g"] [data-key="name"] input', save: '.sf-form-submit button'},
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
      // The window stands at a short field alone, a number here (QUICK_TYPES).
      await page.keyboard.type(name === 'window' ? '11' : 'Первое');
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
  for (const way of ['cross', 'escape', 'another view']) for (const how of ['lands', 'fails', 'never']) {
    const page = await open({edit: 'group'}, true);
    const says = (words, ok, got = '') => {
      checks += 1;
      if (!ok) failures.push(`${at}: a file on its way, ${way}, ${how}: ${words}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
    };
    const now = () => page.evaluate(() => ({sent: window.sent.map(({values}) => values), closes: window.closes.length, unsaved: window.closes.at(-1)?.unsaved_fields ?? null, view: window.card.viewProfile}));
    const land = async (answer) => { await page.evaluate((answer) => { window.uploads.pop()(answer); }, answer); await page.waitForTimeout(500); };
    const leave = async () => {
      if (way === 'cross') await press(page, CROSS);
      else if (way === 'escape') await page.keyboard.press('Escape');
      else {
        await press(page, 'sf-profile-picker[data-action="view-profile"] button');
        await page.getByText('Краткий', {exact: true}).filter({visible: true}).first().click();
      }
      await page.waitForTimeout(300);
    };
    const FILE = {value: 'f1', label: 'a.txt'};
    try {
      await FORMS.group.open(page);
      await page.waitForTimeout(500);
      const name = seen(page, '[data-group="g"] :is([data-field="name"], [data-key="name"]) input').last();
      await name.click();
      await page.keyboard.type('Первое');
      await page.locator('[data-group="g"] input[type="file"]').first().setInputFiles({name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('text')});
      await page.waitForFunction(() => window.uploads.length === 1);
      await press(page, '[data-group="g"] :is(.sf-form-submit, [data-action="save"]) button');
      await leave();
      says('no question', await seen(page, QUESTION).count() === 0);
      let is = await now();
      says('nothing is sent and the card stays', is.sent.length === 0 && is.closes === 0 && is.view === 'full', is);
      if (how === 'lands') {
        await land({answer: 'applied', file: FILE});
        is = await now();
        says('the save goes with the file, the card still there', is.sent.length === 1 && is.sent[0].name === 'Первое' && is.sent[0].doc?.[0]?.value === 'f1' && is.closes === 0 && is.view === 'full', is);
        await reply(page, 'applied');
        is = await now();
        says('taken with the answer', is.sent.length === 1 && (way === 'another view' ? is.view === 'short' && is.closes === 0 : is.closes === 1 && is.unsaved === 0), is);
      } else if (how === 'fails') {
        await land({answer: 'refused', reason: 'too_big', message: 'Файл слишком большой'});
        is = await now();
        says('nothing is sent and the card stays', is.sent.length === 0 && is.closes === 0 && is.view === 'full', is);
        says('with the text', await name.inputValue() === 'Первое');
        says('and the words of the host', await page.getByText('Файл слишком большой').filter({visible: true}).count() > 0);
      } else {
        await page.waitForTimeout(1000);
        if (way === 'another view') {
          await press(page, '[data-group="g"] [data-action="cancel"] button');
          says('«Отменить» ends the edit', await seen(page, '[data-group="g"] :is([data-field="name"], [data-key="name"]) input').count() === 0);
        } else {
          await leave();
          is = await now();
          says('pressed again, it closes', is.closes === 1, is);
        }
        await land({answer: 'applied', file: FILE});
        is = await now();
        says('nothing is sent later', is.sent.length === 0 && is.view === 'full', is);
      }
    } catch (error) { failures.push(`${at}: a file on its way, ${way}, ${how}: stopped: ${String(error.message).split('\n')[0]}`); }
    await page.close();
  }
}
for (const layout of ['table', 'cards', 'board', 'calendar']) for (const what of ['clean', 'question', 'applied', 'refused']) {
  theme = 'light';
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  page.setDefaultTimeout(15000);
  const says = (words, ok, got = '') => {
    checks += 1;
    if (!ok) failures.push(`list ${layout}, ${what}: ${words}${got === '' ? '' : ` -- ${JSON.stringify(got)}`}`);
  };
  page.on('pageerror', (error) => failures.push(`list ${layout}, ${what}: page error ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') failures.push(`list ${layout}, ${what}: console ${message.text().slice(0, 200)}`); });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async (layout) => {
      document.body.innerHTML = `<sf-view id="v" aria-label="Записи" heading="Записи" head="list" collection="c" layout="${layout}" record-card="card"></sf-view>
        <sf-view-properties id="card" panel="true" open="false" collection="c" edit="group"></sf-view-properties>`;
      await window.SF?.Loader?.ensure?.(['sf-view', 'sf-view-properties', 'sf-form']);
      await Promise.all(['sf-view', 'sf-view-properties'].map((tag) => customElements.whenDefined(tag)));
      const states = [{value: 'a', label: 'Новый'}, {value: 'b', label: 'Готов'}];
      // Today as the page's calendar has it, not in UTC: at night on the 1st that
      // is a day of the month before, which the grid may not show.
      const now = new Date();
      const day = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
      const rows = [1, 2, 3].map((n) => ({id: `r${n}`, revision: '1', actions: ['view'], title: `Запись ${n}`, status: states[n % 2].value, day}));
      window.sent = [];
      window.opened = [];
      document.addEventListener('sf-view-open', (event) => window.opened.push(event.detail.id));
      const record = (id, name = '') => ({record_id: id, title: id, revision: '1', actions: ['record.edit'],
        sections: [{key: 's', label: 'Основное', groups: [{key: 'g', label: 'Группа', columns: 1, fields: [{key: 'name', label: 'Название', propertyType: 'string', value: name}]}]}]});
      document.getElementById('card').setHostPort({version: '1.24.0', capabilities: [], raise(intent, payload) {
        if (intent === 'record.load') return Promise.resolve({answer: 'applied', record: record(payload.record_id)});
        if (!/save/u.test(intent)) return Promise.resolve({answer: 'applied', items: []});
        return new Promise((done) => { window.sent.push((how) => done(how === 'refused' ? {answer: 'refused', message: 'Не принято'}
          : {answer: 'applied', record_id: payload.record_id, revision: '2', record: record(payload.record_id, payload.values.name)})); });
      }});
      document.getElementById('v').setHostPort({version: '1.18.0', capabilities: ['row-actions'],
        describe: () => ({fields: [], layouts: ['table', 'cards', 'board', 'calendar'], permissions: {}}),
        raise(intent, payload = {}) {
          if (intent !== 'query.change') return Promise.resolve({answer: 'applied'});
          const data = {columns: [{key: 'title', label: 'Название', role: 'title'}, {key: 'status', label: 'Состояние', property_type: 'choice', options: states}, {key: 'day', label: 'День', property_type: 'date'}],
            records: rows, total: 3, echo: {filters_chosen: [], filters: {}, search: '', sort: [], page: 1, per_page: 20}, layouts: {board: {lane_field: 'status'}, calendar: {date_field: 'day'}}};
          if (layout === 'board') data.lanes = states.map((state) => { const own = rows.filter((row) => row.status === state.value); return {...state, key: state.value, records: own, total: own.length}; });
          return Promise.resolve({answer: 'applied', sequence: payload.sequence, data});
        }});
    }, layout);
    const DRAWN = {table: 'sf-view-table [data-row-id]', cards: '.sf-view-cards__card[data-id]', board: '.sf-view-board__card [data-open]', calendar: '.sf-view-calendar [data-ev]'}[layout];
    const record = (n) => page.locator(DRAWN, {hasText: `Запись ${n}`}).filter({visible: true}).first();
    const choose = async (n) => {
      if (layout === 'table') await record(n).dblclick({position: {x: 80, y: 12}}); else await record(n).click();
      await page.waitForTimeout(500);
    };
    const now = () => page.evaluate(() => ({card: document.getElementById('card').getAttribute('record-id'), marked: document.getElementById('v').current, opened: window.opened.join()}));
    const on = (state, n, opened) => state.card === `r${n}` && state.marked === `r${n}` && state.opened === opened;
    const reply = async (how) => { await page.evaluate((how) => { window.sent.at(-1)(how); }, how); await page.waitForTimeout(700); };
    await record(1).waitFor();
    await page.waitForTimeout(600);
    await choose(1);
    says('the card opens', on(await now(), 1, 'r1'), await now());
    await page.waitForTimeout(500);
    if (what === 'clean') {
      await choose(2);
      says('nothing unsaved: at once', on(await now(), 2, 'r1,r2'), await now());
    } else {
      await page.locator('[data-action="edit"]').filter({visible: true}).first().click();
      await page.waitForTimeout(400);
      await page.locator('[data-group="g"] [data-key="name"] input').filter({visible: true}).last().click();
      await page.keyboard.type('Первое');
      const question = page.locator('[data-leaving="true"]').filter({visible: true});
      if (what === 'question') {
        await choose(2);
        says('the question', await question.count() === 1);
        says('nothing moved', on(await now(), 1, 'r1'), await now());
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
        says('Escape keeps the card', await question.count() === 0 && on(await now(), 1, 'r1'), await now());
        await choose(2);
        await page.locator('[data-action="leave-cancel"]').filter({visible: true}).click();
        await page.waitForTimeout(700);
        says('«Отмена» opens the other', on(await now(), 2, 'r1,r2'), await now());
        says('the focus is not lost', await page.evaluate(() => document.activeElement !== document.body));
      } else {
        await page.locator('.sf-form-submit button').filter({visible: true}).click();
        await page.waitForTimeout(200);
        await choose(2);
        says('no question, waits', await question.count() === 0 && on(await now(), 1, 'r1'), await now());
        await reply(what);
        says(what === 'applied' ? 'opened with the answer' : 'the card stays', what === 'applied' ? on(await now(), 2, 'r1,r2') : on(await now(), 1, 'r1'), await now());
        if (what === 'refused') says('the words are seen', await page.getByText('Не принято').filter({visible: true}).count() > 0);
        says('one request', await page.evaluate(() => window.sent.length) === 1);
      }
    }
  } catch (error) { failures.push(`list ${layout}, ${what}: stopped: ${String(error.message).split('\n')[0]}`); }
  await page.close();
}
await browser.close();
server.close();
console.log(JSON.stringify({checks, failed: failures.length}));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
