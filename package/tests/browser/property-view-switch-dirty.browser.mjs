#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 32, item 4 (Larena save-placement study 2026-12-07 §3): a
// group is edited and something typed in it; «Изменить» of another group is
// pressed. View 1.25.0 opened the other group and dropped what was typed --
// no question, no sf-view-properties-cancel. Since view 1.26.1 the question
// is owner decision C462 (2026-12-08, detail in C464): no block name, two
// answers, never a third, both go on. What has to hold, real presses, 1440,
// 768 and 390 (touch), light and dark:
// - the edited group asks in place of its Save: «Сохранить изменения?» with
//   «Сохранить» and «Отмена» only; the typed text stays; the other group is
//   not opened; the focus is on «Сохранить»; the question lies inside its
//   group and the window;
// - Esc keeps the edit and the text, sends nothing, no cancel event, and
//   gives the focus back to the pressed «Изменить»;
// - Tab to «Отмена» and Enter (or a press on it): one cancel event {scope:
//   group, group: delivery}, nothing saved, the other group opens, the old
//   value reads;
// - «Сохранить»: group.save with the typed value, then the other group opens;
// - nothing typed: «Изменить» of another group switches as before, no question.
// Round 32 acceptance returns (228598a):
// - D2, a group edited in the card's own form (here «Заметки», a field with
//   `when`): the question spans the group as it does after an sf-form, not
//   the label column (it stood 160 px wide in a 452 px group); the two
//   answers keep the height of the bar's «Сохранить», none wraps inside
//   itself, none leaves its row, 8 px between them; the question is one
//   line. 1440, 768 and 390, left to right and right to left.
// - D3, «Сохранить» of the question when the save does not apply (a
//   conflict, the host unavailable, its confirmation declined): the edit and
//   the text stay, the other group does not open, and the focus is on the
//   «Сохранить» of the group still edited, not on the page body. A refusal
//   with field errors keeps the focus on the error, as before.
// R32_LOADS=3 runs each look three times.
import {resolve, join, extname, sep} from 'node:path';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const mounts = [['/distr/core/', join(out, 'core', 'core')], ['/distr/rule/', join(out, 'core', 'rule')],
  ['/distr/component/', join(out, 'component', 'component')], ['/distr/utility/', join(out, 'utility', 'utility')],
  ['/distr/smart/', join(out, 'smart', 'smart')]];
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.html': 'text/html', '.png': 'image/png'};
const file = (path) => {
  for (const [prefix, root] of mounts) {
    if (!path.startsWith(prefix)) continue;
    const target = resolve(root, path.slice(prefix.length));
    if (target.startsWith(root + sep) && existsSync(target) && statSync(target).isFile()) return target;
  }
  return null;
};

const PAGE = (theme, {dir = 'ltr', host = 'ok'} = {}) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r32s', pluginListVersion: 'r32s', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root"><p>Заказы</p>
<sf-view-properties id="c" aria-label="Заказ" panel panel-size="2" panel-label="Заказ 1042" mode="auto"></sf-view-properties>
</main>
<script>
(function(){
  var values={address:'Москва, Тверская 1',city:'Москва',method:'Картой',payer:'Иван Смирнов',note:'Позвонить',extra:'да'};
  var rev=1;
  window.__log=[]; window.__cancel=[]; window.__host=${JSON.stringify(host)};
  var field=function(key,label,more){var one={key:key,label:label,propertyType:'string',value:values[key]};for(var name in more||{})one[name]=more[name];return one};
  var record=function(){return {record_id:'o1',collection:'orders',revision:String(rev),label:'Заказ 1042',title:'Заказ 1042',
    actions:['record.edit'],
    sections:[{key:'main',label:'Заказ',groups:[
      {key:'delivery',label:'Доставка',fields:[field('address','Адрес'),field('city','Город')]},
      {key:'payment',label:'Оплата',fields:[field('method','Способ'),field('payer','Плательщик')]},
      {key:'notes',label:'Заметки',fields:[field('note','Заметка'),field('extra','Дополнительно',{when:{visible:{field:'note',op:'not_empty'}}})]}]}]}};
  var card=document.getElementById('c');
  card.addEventListener('sf-view-properties-cancel',function(e){window.__cancel.push(e.detail)});
  card.setAttribute('record-id','o1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.23.0',capabilities:['record-open'],
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));window.__log.push({intent:intent,payload:p});
      return new Promise(function(done){setTimeout(function(){done(answer(intent,p))},80)})}})});
  function answer(intent,p){
    if(intent==='record.load')return {answer:'applied',record:record()};
    if(intent==='group.save'){
      var h=window.__host;
      if(h==='confirm'&&!p.confirm)return {answer:'refused',reason:'confirm_required',message:'Подтвердите изменение',confirm:{summary:'Заказ уже собран.',digest:'dg1'}};
      if(h==='conflict')return {answer:'conflict',message:'Запись изменил другой человек',revision:String(rev)};
      if(h==='refuse')return {answer:'refused',reason:'invalid',message:'Сервер не принял',errors:{address:'Сервер: такого адреса нет',note:'Сервер: слишком коротко'}};
      if(h==='error')return {answer:'unavailable',message:'Сервер недоступен'};
      for(var k in p.values)values[k]=p.values[k];rev+=1;return {answer:'applied',record:record(),revision:String(rev)}}
    return {answer:'applied'}}
})();
</script></body></html>`;

const LOADS = Number(process.env.R32_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

const press = async (page, locator, phone) => {
  await locator.waitFor({state: 'visible', timeout: 8000});
  await locator.scrollIntoViewIfNeeded();
  if (phone) await locator.tap(); else await locator.click();
};
const visible = (page, selector) => page.locator(selector).filter({visible: true}).first();
const until = (page, fn, arg) => page.waitForFunction(fn, arg, {timeout: 8000}).catch(() => null);
const editing = (page) => page.evaluate(() => [...document.querySelectorAll('.sf-property-view-group--editing')]
  .filter((node) => node.getClientRects().length).map((node) => node.dataset.group));
const state = (page) => page.evaluate(() => {
  const ask = [...document.querySelectorAll('[data-switching]')].find((node) => node.getClientRects().length);
  const group = ask?.closest('[data-group]');
  const box = (node) => { const rect = node?.getBoundingClientRect(); return rect ? {left: Math.round(rect.left), right: Math.round(rect.right), top: Math.round(rect.top), bottom: Math.round(rect.bottom)} : null; };
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  const buttons = ask ? [...ask.querySelectorAll('.sf-property-view-switch-actions [data-action]')].map((host) => {
    const button = host.localName === 'button' ? host : host.querySelector('button');
    return {action: host.dataset.action, text: button?.textContent.trim(), box: box(button)};
  }) : [];
  const input = document.querySelector('[data-group="delivery"] [data-key="address"] input, [data-group="delivery"] [data-key="address"] textarea');
  return {
    ask: ask ? {group: group?.dataset.group, question: ask.querySelector('.sf-property-view-switch-question')?.textContent.trim(), box: box(ask), groupBox: box(group), buttons} : null,
    focus: {action: active?.closest?.('[data-action]')?.dataset.action ?? null, group: active?.closest?.('[data-group]')?.dataset.group ?? null},
    address: input ? input.value : null,
    viewport: innerWidth,
    cancel: window.__cancel.slice(),
    saves: window.__log.filter((one) => one.intent === 'group.save').map((one) => one.payload),
    deliveryRead: [...document.querySelectorAll('[data-group="delivery"] dd')].map((node) => node.textContent.trim()).join(' / '),
    paymentRead: [...document.querySelectorAll('[data-group="payment"] dd')].map((node) => node.textContent.trim()).join(' / '),
  };
});

try {
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const width of [1440, 768, 390]) {
    const phone = width < 768;
    const entry = {width, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme)});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    try {
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => document.querySelector('[data-group="payment"]') && document.querySelector('[data-action="close"]'), null, {timeout: 15000});
      await page.waitForTimeout(1200);
      const edit = (group) => visible(page, `[data-group="${group}"] [data-action="edit"]`);
      const address = () => visible(page, '[data-group="delivery"] [data-key="address"] :is(input, textarea)');

      // Nothing typed: switches as before.
      await press(page, edit('delivery'), phone);
      await until(page, () => document.querySelector('[data-group="delivery"].sf-property-view-group--editing'));
      await press(page, edit('payment'), phone);
      await until(page, () => document.querySelector('[data-group="payment"].sf-property-view-group--editing'));
      entry.clean = {editing: await editing(page), ...(await state(page))};
      want(entry.clean.editing.join() === 'payment' && !entry.clean.ask, `nothing typed: the other group opens, no question: ${JSON.stringify(entry.clean)}`);

      // Typed, then another «Изменить»: the question.
      await press(page, edit('delivery'), phone);
      await until(page, () => document.querySelector('[data-group="delivery"].sf-property-view-group--editing'));
      const typing = async () => {
        await press(page, address(), phone);
        await page.keyboard.press('End');
        await page.keyboard.type(' ЧЕРНОВИК');
      };
      await typing();
      await press(page, edit('payment'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      entry.asked = {editing: await editing(page), ...(await state(page))};
      const asked = entry.asked;
      want(asked.ask?.group === 'delivery', `the edited group asks: ${JSON.stringify(asked)}`);
      want(asked.editing.join() === 'delivery', `the other group is not opened while asked: ${JSON.stringify(asked.editing)}`);
      want(asked.ask?.question === 'Сохранить изменения?', `the question names no block (C462): ${JSON.stringify(asked.ask?.question)}`);
      want(asked.ask?.buttons.map((one) => one.text).join('|') === 'Сохранить|Отмена', `two answers, no third (C462): ${JSON.stringify(asked.ask?.buttons)}`);
      want(asked.address === 'Москва, Тверская 1 ЧЕРНОВИК', `the typed text stays: ${JSON.stringify(asked.address)}`);
      want(asked.focus.action === 'switch-save', `the focus is on Save: ${JSON.stringify(asked.focus)}`);
      want(asked.cancel.length === 0 && asked.saves.length === 0, `nothing sent while asked: ${JSON.stringify({cancel: asked.cancel, saves: asked.saves})}`);
      if (asked.ask) {
        const inside = (inner, outer) => inner && outer && inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
        want(inside(asked.ask.box, asked.ask.groupBox) && asked.ask.box.left >= 0 && asked.ask.box.right <= asked.viewport,
          `the question inside its group and the window: ${JSON.stringify(asked.ask)}`);
        want(asked.ask.buttons.every((one) => inside(one.box, asked.ask.box)), `every answer inside the question: ${JSON.stringify(asked.ask.buttons)}`);
      }

      // Esc: stays, nothing sent, focus back to the pressed «Изменить» (C464:
      // to stay is Esc; no button stays).
      await page.keyboard.press('Escape');
      await until(page, () => !document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      entry.escaped = {editing: await editing(page), ...(await state(page)), panelOpen: await page.evaluate(() => Boolean(document.getElementById('c')?.panelOpen))};
      want(!entry.escaped.ask && entry.escaped.editing.join() === 'delivery' && entry.escaped.address === 'Москва, Тверская 1 ЧЕРНОВИК'
        && entry.escaped.panelOpen && entry.escaped.cancel.length === 0 && entry.escaped.saves.length === 0, `Esc keeps the edit and the text, sends nothing: ${JSON.stringify(entry.escaped)}`);
      want(entry.escaped.focus.action === 'edit' && entry.escaped.focus.group === 'payment', `the focus back on the pressed Edit: ${JSON.stringify(entry.escaped.focus)}`);

      // The cross stays as Esc does: a phone has no Esc.
      await press(page, edit('payment'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      await press(page, visible(page, '[data-switching] :is([data-action="switch-stay"] button, button[data-action="switch-stay"])'), phone);
      await until(page, () => !document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      entry.crossed = {editing: await editing(page), ...(await state(page))};
      want(!entry.crossed.ask && entry.crossed.editing.join() === 'delivery' && entry.crossed.address === 'Москва, Тверская 1 ЧЕРНОВИК'
        && entry.crossed.cancel.length === 0 && entry.crossed.saves.length === 0 && entry.crossed.focus.action === 'edit', `the cross keeps the edit and the text, sends nothing: ${JSON.stringify(entry.crossed)}`);

      // Keyboard: Tab to «Отмена», Enter.
      await press(page, edit('payment'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      await page.keyboard.press('Tab');
      entry.tabbed = (await state(page)).focus;
      want(entry.tabbed.action === 'switch-cancel', `Tab from Save reaches Cancel: ${JSON.stringify(entry.tabbed)}`);
      await page.keyboard.press('Enter');
      await until(page, () => document.querySelector('[data-group="payment"].sf-property-view-group--editing'));
      await page.waitForTimeout(300);
      entry.discarded = {editing: await editing(page), ...(await state(page))};
      want(entry.discarded.editing.join() === 'payment' && !entry.discarded.ask, `Cancel drops the entries and opens the other group: ${JSON.stringify(entry.discarded)}`);
      want(entry.discarded.cancel.length === 1 && entry.discarded.cancel[0].scope === 'group' && entry.discarded.cancel[0].group === 'delivery'
        && entry.discarded.cancel[0].section === 'main', `Cancel sends the cancel event once: ${JSON.stringify(entry.discarded.cancel)}`);
      want(entry.discarded.saves.length === 0 && /Тверская 1(?! ЧЕРНОВИК)/u.test(entry.discarded.deliveryRead), `nothing saved, the old value reads: ${JSON.stringify(entry.discarded)}`);

      // «Сохранить»: saves the edited group, then opens the other.
      const method = visible(page, '[data-group="payment"] [data-key="method"] :is(input, textarea)');
      await press(page, method, phone);
      await page.keyboard.press('End');
      await page.keyboard.type(' при получении');
      await press(page, edit('delivery'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      entry.askedPayment = (await state(page)).ask;
      want(entry.askedPayment?.group === 'payment' && entry.askedPayment?.question === 'Сохранить изменения?', `the payment group asks: ${JSON.stringify(entry.askedPayment)}`);
      await press(page, visible(page, '[data-switching] [data-action="switch-save"]'), phone);
      await until(page, () => document.querySelector('[data-group="delivery"].sf-property-view-group--editing'));
      await page.waitForTimeout(300);
      entry.saved = {editing: await editing(page), ...(await state(page))};
      want(entry.saved.saves.length === 1 && entry.saved.saves[0].group === 'payment' && entry.saved.saves[0].values?.method === 'Картой при получении',
        `Save sends group.save with the typed value: ${JSON.stringify(entry.saved.saves)}`);
      want(entry.saved.editing.join() === 'delivery' && !entry.saved.ask && /Картой при получении/u.test(entry.saved.paymentRead),
        `then the other group opens and the saved value reads: ${JSON.stringify(entry.saved)}`);
      want(entry.saved.cancel.length === 1, `Save sends no cancel event: ${JSON.stringify(entry.saved.cancel)}`);
      if (process.env.R32_SHOTS) {
        await typing();
        await press(page, edit('payment'), phone);
        await until(page, () => document.querySelector('[data-switching]'));
        await page.waitForTimeout(300);
        await page.screenshot({path: join(process.env.R32_SHOTS, `switch-dirty-${width}-${theme}.png`)});
      }
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({...entry, said: `probe error after ${Object.keys(entry).slice(3).join(',') || 'opening'}: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }

  // The returns of the round 32 acceptance: D2 (the look in the card's own
  // form) and D3 (the focus after a save that did not apply).
  const open = async ({width, theme, dir, host}) => {
    const phone = width < 768;
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, {dir, host})});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto('http://probe.test/');
    await page.waitForFunction(() => document.querySelector('[data-group="notes"]') && document.querySelector('[data-action="close"]'), null, {timeout: 15000});
    // A group pressed before sf-form is defined is edited in the card's own
    // form: the sf-form group of these runs waits for it.
    await page.waitForFunction(() => Boolean(customElements.get('sf-form')), null, {timeout: 15000});
    await page.waitForTimeout(800);
    const edit = (group) => visible(page, `[data-group="${group}"] [data-action="edit"]`);
    const type = async (group, key, text) => {
      await press(page, visible(page, `[data-group="${group}"] :is([data-key="${key}"], [data-field="${key}"]) :is(input, textarea)`), phone);
      await page.keyboard.press('End');
      await page.keyboard.type(text);
    };
    // Edit the group, type, press «Изменить» of «Оплата»: the question.
    const ask = async (group, key) => {
      await press(page, edit(group), phone);
      await until(page, (name) => document.querySelector(`[data-group="${name}"].sf-property-view-group--editing`), group);
      await page.waitForTimeout(300);
      const bar = await page.evaluate((name) => {
        const scope = document.querySelector(`[data-group="${name}"]`);
        const host = [...scope.querySelectorAll('.sf-property-view-actions--group [data-action="save"], .sf-form-submit')].find((node) => (node.querySelector('button') ?? node).getClientRects().length);
        const button = host?.localName === 'button' ? host : host?.querySelector('button');
        return {form: Boolean(scope.querySelector('sf-form')), save: button ? Math.round(button.getBoundingClientRect().height * 10) / 10 : null};
      }, group);
      await type(group, key, ' ЧЕРНОВИК');
      await press(page, edit('payment'), phone);
      await until(page, () => [...document.querySelectorAll('[data-switching]')].some((node) => node.getClientRects().length));
      await page.waitForTimeout(400);
      return bar;
    };
    return {context, page, errors, phone, edit, type, ask};
  };
  const look = (page) => page.evaluate(() => {
    const round = (value) => Math.round(value * 10) / 10;
    const box = (node) => { const rect = node.getBoundingClientRect(); return {left: round(rect.left), right: round(rect.right), top: round(rect.top), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height)}; };
    const ask = [...document.querySelectorAll('[data-switching]')].find((node) => node.getClientRects().length);
    if (!ask) return null;
    const group = ask.closest('[data-group]');
    const style = getComputedStyle(group);
    const question = ask.querySelector('.sf-property-view-switch-question');
    const actions = ask.querySelector('.sf-property-view-switch-actions');
    // Lines of text: the distinct tops of the text nodes' own boxes.
    const lines = (node) => {
      const tops = new Set();
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        if (!text.data.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
      }
      return tops.size;
    };
    return {
      group: group.dataset.group,
      // The group's own inner width: what a row across both columns takes.
      inner: round(group.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd)),
      box: box(ask), actions: box(actions), gap: [getComputedStyle(actions).columnGap, getComputedStyle(actions).rowGap],
      questionLines: lines(question),
      buttons: [...ask.querySelectorAll('.sf-property-view-switch-actions [data-action]')].map((host) => {
        const button = host.localName === 'button' ? host : host.querySelector('button');
        return {action: host.dataset.action, ...box(button), lines: lines(button)};
      }),
      scroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
    };
  });
  const focusOf = (page) => page.evaluate(() => {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    const shown = (node) => node.getClientRects().length > 0;
    return {
      tag: active?.tagName ?? null,
      group: active?.closest?.('[data-group]')?.dataset.group ?? null,
      save: Boolean(active?.closest?.('.sf-property-view-actions--group [data-action="save"], .sf-form-submit')),
      key: active?.closest?.('[data-key]')?.dataset.key ?? active?.closest?.('[data-field]')?.dataset.field ?? null,
      summary: Boolean(active?.closest?.('.sf-property-view-error-summary, .sf-form-summary, [role="alert"]')),
      editing: [...document.querySelectorAll('.sf-property-view-group--editing')].filter(shown).map((node) => node.dataset.group),
      asking: [...document.querySelectorAll('[data-switching]')].some(shown),
      confirming: [...document.querySelectorAll('[data-confirming]')].some(shown),
      values: Object.fromEntries(['address', 'note'].map((key) => [key, [...document.querySelectorAll(`:is([data-key="${key}"], [data-field="${key}"]) :is(input, textarea)`)].find(shown)?.value ?? null])),
    };
  });

  // D2: the question in the card's own form, beside the sf-form one.
  for (let load = 1; load <= LOADS; load += 1) for (const width of [1440, 768, 390]) for (const dir of ['ltr', 'rtl']) {
    const theme = dir === 'ltr' ? 'light' : 'dark';
    const entry = {part: 'own-form', width, dir, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    let run;
    try {
      run = await open({width, theme, dir});
      const {page, phone} = run;
      const seen = {};
      for (const [kind, group, key] of [['own', 'notes', 'note'], ['form', 'delivery', 'address']]) {
        const bar = await run.ask(group, key);
        const ask = await look(page);
        seen[kind] = {bar, ask};
        if (process.env.R32_SHOTS && load === 1) await page.screenshot({path: join(process.env.R32_SHOTS, `switch-${kind}-${width}-${dir}-${theme}.png`)});
        want(ask?.group === group, `${kind}: the edited group asks: ${JSON.stringify(ask)}`);
        want(bar.form === (kind === 'form'), `${kind}: the group is edited in ${kind === 'form' ? 'sf-form' : "the card's own form"}: ${JSON.stringify(bar)}`);
        if (!ask) continue;
        want(Math.abs(ask.box.width - ask.inner) <= 1, `${kind}: the question spans its group (${ask.box.width} of ${ask.inner})`);
        want(ask.questionLines === 1, `${kind}: the question is one line (${ask.questionLines})`);
        want(ask.buttons.length === 2 && ask.buttons.every((one) => Math.abs(one.height - bar.save) <= 0.5),
          `${kind}: every answer as high as the bar's Save (${bar.save}): ${JSON.stringify(ask.buttons.map((one) => one.height))}`);
        want(ask.buttons.every((one) => one.lines === 1), `${kind}: no answer wraps inside itself: ${JSON.stringify(ask.buttons.map((one) => one.lines))}`);
        want(ask.buttons.every((one) => one.left >= ask.actions.left - 0.5 && one.right <= ask.actions.right + 0.5),
          `${kind}: every answer inside its row (${ask.actions.left}..${ask.actions.right}): ${JSON.stringify(ask.buttons.map((one) => [one.left, one.right]))}`);
        want(ask.gap.join() === '8px,8px', `${kind}: the answers a button group's gap apart: ${JSON.stringify(ask.gap)}`);
        const rows = new Map();
        for (const one of ask.buttons) rows.set(one.top, [...(rows.get(one.top) ?? []), one]);
        for (const row of rows.values()) {
          const line = row.slice().sort((a, b) => a.left - b.left);
          for (let at = 1; at < line.length; at += 1) want(Math.abs(line[at].left - line[at - 1].right - 8) <= 0.5, `${kind}: 8 px between answers of a row: ${JSON.stringify(line.map((one) => [one.left, one.right]))}`);
        }
        const tops = [...rows.keys()].sort((a, b) => a - b);
        for (let at = 1; at < tops.length; at += 1) want(Math.abs(tops[at] - tops[at - 1] - bar.save - 8) <= 0.5, `${kind}: 8 px between rows of answers: ${JSON.stringify(tops)}`);
        want(ask.scroll[0] === ask.scroll[1], `${kind}: nothing sideways: ${JSON.stringify(ask.scroll)}`);
        // «Отмена» drops the entries: the next group of the pair starts from a clean card.
        await press(page, visible(page, '[data-switching] [data-action="switch-cancel"]'), phone);
        await until(page, () => document.querySelector('[data-group="payment"].sf-property-view-group--editing'));
        await page.waitForTimeout(200);
      }
      if (seen.own?.ask && seen.form?.ask) {
        want(Math.abs(seen.own.ask.box.width - seen.form.ask.box.width) <= 1 && Math.abs(seen.own.ask.actions.width - seen.form.ask.actions.width) <= 1,
          `the own form's question as wide as the sf-form's (${seen.own.ask.box.width} / ${seen.form.ask.box.width}, rows ${seen.own.ask.actions.width} / ${seen.form.ask.actions.width})`);
        want(seen.own.ask.buttons.every((one, at) => Math.abs(one.width - seen.form.ask.buttons[at]?.width) <= 1 && Math.abs(one.height - seen.form.ask.buttons[at]?.height) <= 0.5),
          `the same answers in both forms: ${JSON.stringify([seen.own.ask.buttons, seen.form.ask.buttons].map((list) => list.map((one) => [one.width, one.height])))}`);
      }
      entry.own = seen.own?.ask && {inner: seen.own.ask.inner, box: seen.own.ask.box.width, row: seen.own.ask.actions.width, buttons: seen.own.ask.buttons.map((one) => [one.width, one.height, one.lines]), questionLines: seen.own.ask.questionLines};
      entry.form = seen.form?.ask && {inner: seen.form.ask.inner, box: seen.form.ask.box.width, row: seen.form.ask.actions.width, buttons: seen.form.ask.buttons.map((one) => [one.width, one.height, one.lines]), questionLines: seen.form.ask.questionLines};
      want(run.errors.length === 0, `console not clean: ${JSON.stringify(run.errors)}`);
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors: run?.errors});
    }
    results.push(entry);
    await run?.context.close();
  }

  // D3: the focus after «Сохранить» of the question that did not apply.
  for (let load = 1; load <= LOADS; load += 1) for (const cfg of [{width: 1440, dir: 'ltr', theme: 'light'}, {width: 390, dir: 'rtl', theme: 'dark'}])
    for (const [kind, group, key] of [['form', 'delivery', 'address'], ['own', 'notes', 'note']]) for (const host of ['conflict', 'error', 'confirm', 'refuse']) {
      const entry = {part: 'not-applied', ...cfg, kind, host, load};
      const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
      let run;
      try {
        run = await open({...cfg, host});
        const {page, phone} = run;
        await run.ask(group, key);
        // Enter on the focused «Сохранить» where there is a keyboard, a tap on a phone.
        if (phone) await press(page, visible(page, '[data-switching] [data-action="switch-save"]'), phone);
        else await page.keyboard.press('Enter');
        await until(page, () => window.__log.some((one) => one.intent === 'group.save'));
        if (host === 'confirm') {
          await until(page, () => [...document.querySelectorAll('[data-confirming] sf-confirm button')].filter((node) => node.getClientRects().length).length >= 2);
          await page.waitForTimeout(300);
          // «Вернуться к правке», the question's second answer.
          const back = page.locator('[data-confirming] sf-confirm button').filter({visible: true}).last();
          await back.scrollIntoViewIfNeeded();
          if (phone) await back.tap(); else await back.click();
        }
        await page.waitForTimeout(1200);
        const after = await focusOf(page);
        entry.focus = {tag: after.tag, group: after.group, save: after.save, key: after.key, summary: after.summary};
        want(after.editing.join() === group && !after.asking && !after.confirming, `the edit stays, the other group is not opened: ${JSON.stringify(after)}`);
        want(after.values[key]?.endsWith(' ЧЕРНОВИК'), `the typed text stays: ${JSON.stringify(after.values)}`);
        if (host === 'refuse') want(after.tag !== 'BODY' && !after.save && (after.summary || after.group === group), `a refusal with field errors keeps the focus on the error: ${JSON.stringify(entry.focus)}`);
        else want(after.save && after.group === group, `the focus on the Save of the group still edited: ${JSON.stringify(entry.focus)}`);
        const noise = run.errors.filter((line) => !(host === 'error' && /Сервер недоступен/u.test(line)));
        want(noise.length === 0, `console not clean: ${JSON.stringify(noise)}`);
      } catch (error) {
        failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors: run?.errors});
      }
      results.push(entry);
      await run?.context.close();
    }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'property-view-switch-dirty', result: failures.length ? 'PROPERTY_VIEW_SWITCH_DIRTY_FAIL' : 'PROPERTY_VIEW_SWITCH_DIRTY_OK',
  runs: results.length, failures, results: results.map(({asked, clean, cancelled, escaped, tabbed, discarded, askedPayment, saved, ...rest}) => ({...rest, ...(asked ? {ask: asked.ask} : {})}))}, null, 1));
if (failures.length) process.exit(1);
