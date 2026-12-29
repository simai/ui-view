#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View 1.26.1, owner decision C462 (2026-12-08, detail in C464): the
// question a record card asks when it is closed (or stepped from) over
// unsaved entries is the family's one question -- «Сохранить изменения?»,
// no block name, «Сохранить» and «Отмена» only, both go on, Esc stays.
// Until 1.26.0 it was «Есть несохранённые изменения» with «Закрыть без
// сохранения» / «Вернуться к правке» (no way to save from it). Real
// presses, 1440, 768 and 390 (touch), light and dark, H1261_LOADS loads:
// - nothing typed: × closes at once, nothing is offered;
// - typed, ×: the question in the foot, two answers, Save focused, the panel
//   stays, nothing sent; the answers one row high as the bar's buttons, 8 px
//   apart, inside the window;
// - Esc: the question goes, the panel and the text stay, nothing sent;
// - ×, «Отмена»: nothing saved, the close asked of the page once {asked:
//   true, unsaved_fields: 0} (the page decides whether the panel goes);
// - ×, «Сохранить»: group.save with the typed value, then the same close;
// - a save the host refuses (conflict): the panel and the text stay.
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
window.SF_BOOT_CONFIG = {cacheVersion: 'h1261l', pluginListVersion: 'h1261l', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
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
  window.__close=[];card.addEventListener('sf-view-properties-close',function(e){window.__close.push({reason:e.detail.reason,asked:e.detail.asked,unsaved:e.detail.unsaved_fields})});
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

const LOADS = Number(process.env.H1261_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];
let pressing = '';
const press = async (page, locator, phone) => {
  pressing = String(locator);
  await locator.waitFor({state: 'visible', timeout: 8000});
  await locator.scrollIntoViewIfNeeded();
  if (phone) await locator.tap(); else await locator.click();
};
// The answers of the question, pressed where they stand. sf-button hands its
// data-action to its inner button once it has drawn, so the answer is the
// host's button or the button itself.
const pressCss = async (page, css, phone) => {
  pressing = css;
  await page.waitForFunction((selector) => [...document.querySelectorAll(selector)].some((node) => node.getClientRects().length), css, {timeout: 8000});
  const node = (await page.evaluateHandle((selector) => [...document.querySelectorAll(selector)].filter((one) => one.getClientRects().length).at(-1), css)).asElement();
  await node.evaluate((one) => one.scrollIntoView({block: 'nearest'}));
  const box = await node.boundingBox();
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const visible = (page, selector) => page.locator(selector).filter({visible: true}).first();
const until = (page, fn, arg) => page.waitForFunction(fn, arg, {timeout: 8000}).catch(() => null);
const state = (page) => page.evaluate(() => {
  const shown = (node) => node && node.getClientRects().length > 0;
  const ask = [...document.querySelectorAll('[data-leaving]')].find(shown);
  const box = (node) => { const rect = node?.getBoundingClientRect(); return rect ? {left: Math.round(rect.left * 2) / 2, right: Math.round(rect.right * 2) / 2, top: Math.round(rect.top), height: Math.round(rect.height * 2) / 2} : null; };
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  const buttons = ask ? [...ask.querySelectorAll('.sf-property-view-switch-actions [data-action]')].map((host) => {
    const button = host.localName === 'button' ? host : host.querySelector('button');
    return {action: host.dataset.action, text: button?.textContent.trim(), box: box(button)};
  }) : [];
  const input = [...document.querySelectorAll('[data-group="delivery"] [data-key="address"] :is(input, textarea)')].find(shown);
  const card = document.getElementById('c');
  return {
    // Until 1.26.0 the foot held an sf-confirm: its question and answers are read too.
    ask: ask ? {question: (ask.querySelector('.sf-property-view-switch-question') ?? ask.querySelector('sf-confirm'))?.getAttribute?.('question') ?? ask.querySelector('.sf-property-view-switch-question')?.textContent.trim(),
      buttons: buttons.length ? buttons : [...ask.querySelectorAll('sf-confirm button')].filter(shown).map((button) => ({action: null, text: button.textContent.trim(), box: box(button)}))} : null,
    confirm: [...document.querySelectorAll('[data-leaving] sf-confirm')].some(shown),
    // The Save of the edit is the form's own button: it submits, with no action named.
    focus: active?.closest?.('[data-action]')?.dataset.action ?? (active?.matches?.('.sf-property-view-group--editing button[type="submit"]') ? 'save' : null),
    address: input ? input.value : null,
    open: Boolean(card?.panelOpen),
    viewport: innerWidth,
    close: window.__close.slice(), cancel: window.__cancel.slice(),
    saves: window.__log.filter((one) => one.intent === 'group.save').map((one) => one.payload),
    barSave: (() => { const one = [...document.querySelectorAll('.sf-property-view-actions--group [data-action="save"] button')].find(shown); return one ? Math.round(one.getBoundingClientRect().height * 2) / 2 : null; })(),
  };
});

try {
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const width of [1440, 768, 390]) for (const host of ['ok', 'conflict']) {
    if (process.env.H1261_QUICK && (theme !== 'light' || width !== 1440)) continue;
    if (host === 'conflict' && width === 768) continue;
    const phone = width < 768;
    const entry = {width, theme, load, host, steps: {}};
    const want = (cond, text) => { if (!cond) failures.push({width, theme, load, host, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, {host})});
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
    const ready = async () => {
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => document.querySelector('[data-group="payment"]') && document.querySelector('[data-action="close"]'), null, {timeout: 15000});
      await page.waitForTimeout(1200);
    };
    const edit = (group) => visible(page, `[data-group="${group}"] [data-action="edit"]`);
    const close = () => visible(page, '[data-action="close"] button, button[data-action="close"]');
    const typed = async () => {
      await press(page, edit('delivery'), phone);
      await until(page, () => document.querySelector('[data-group="delivery"].sf-property-view-group--editing'));
      await press(page, visible(page, '[data-group="delivery"] [data-key="address"] :is(input, textarea)'), phone);
      await page.keyboard.press('End');
      await page.keyboard.type(' ЧЕРНОВИК');
    };
    try {
      if (host === 'ok') {
        // Nothing typed: nothing offered.
        await ready();
        await press(page, edit('delivery'), phone);
        await until(page, () => document.querySelector('[data-group="delivery"].sf-property-view-group--editing'));
        await press(page, close(), phone);
        await page.waitForTimeout(500);
        const clean = entry.steps.clean = await state(page);
        want(!clean.ask && !clean.confirm && clean.close.length === 1 && clean.close[0].unsaved === 0, `nothing typed: × closes, nothing offered: ${JSON.stringify(clean)}`);
      }
      // Typed: the question.
      await ready();
      await typed();
      await press(page, close(), phone);
      await until(page, () => [...document.querySelectorAll('[data-leaving]')].some((node) => node.getClientRects().length));
      await page.waitForTimeout(400);
      const asked = entry.steps.asked = await state(page);
      want(asked.ask?.question === 'Сохранить изменения?', `the question names no block (C462): ${JSON.stringify(asked.ask)}`);
      want(asked.ask?.buttons.map((one) => one.text).join('|') === 'Сохранить|Отмена', `two answers, no third (C462): ${JSON.stringify(asked.ask?.buttons)}`);
      want(asked.focus === 'leave-save', `the focus is on Save: ${asked.focus}`);
      want(asked.open && asked.address === 'Москва, Тверская 1 ЧЕРНОВИК' && asked.close.length === 0 && asked.saves.length === 0, `the panel and the text stay, nothing sent: ${JSON.stringify(asked)}`);
      if (asked.ask?.buttons.length === 2) {
        const [save, cancel] = asked.ask.buttons;
        want(save.box.top === cancel.box.top && save.box.height === cancel.box.height, `one row, one height: ${JSON.stringify(asked.ask.buttons)}`);
        const gap = cancel.box.left > save.box.left ? cancel.box.left - save.box.right : save.box.left - cancel.box.right;
        want(Math.abs(gap - 8) <= 0.5, `8 px between the answers: ${gap}`);
        want(asked.ask.buttons.every((one) => one.box.left >= 0 && one.box.right <= asked.viewport), `inside the window: ${JSON.stringify(asked.ask.buttons)}`);
      }
      // Esc stays.
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      const stayed = entry.steps.escaped = await state(page);
      want(!stayed.ask && stayed.open && stayed.address === 'Москва, Тверская 1 ЧЕРНОВИК' && stayed.close.length === 0 && stayed.saves.length === 0, `Esc stays, nothing sent: ${JSON.stringify(stayed)}`);
      want(stayed.focus === 'save', `after Esc the focus is on the Save of the edit: ${stayed.focus}`);
      // The cross stays as Esc does (C464): a phone has no Esc.
      await press(page, close(), phone);
      await until(page, () => [...document.querySelectorAll('[data-leaving]')].some((node) => node.getClientRects().length));
      const cross = entry.steps.cross = await page.evaluate(() => {
        const button = [...document.querySelectorAll('[data-leaving] :is([data-action="leave-stay"] button, button[data-action="leave-stay"])')].find((node) => node.getClientRects().length);
        const box = button?.getBoundingClientRect();
        const ask = button?.closest('.sf-property-view-switch').getBoundingClientRect();
        const words = button?.closest('.sf-property-view-switch').querySelector('.sf-property-view-switch-question').getBoundingClientRect();
        return button ? {name: button.getAttribute('aria-label') ?? button.textContent.trim(), inside: box.right <= ask.right && box.top >= ask.top, line: Math.abs((box.top + box.bottom) / 2 - (words.top + words.bottom) / 2)} : null;
      });
      want(cross?.name === 'Закрыть' && cross.inside && cross.line <= 1, `the cross on the question's line, named: ${JSON.stringify(cross)}`);
      await pressCss(page, '[data-leaving] :is([data-action="leave-stay"] button, button[data-action="leave-stay"])', phone);
      await page.waitForTimeout(500);
      const kept = entry.steps.crossed = await state(page);
      want(!kept.ask && kept.open && kept.address === 'Москва, Тверская 1 ЧЕРНОВИК' && kept.close.length === 0 && kept.saves.length === 0 && kept.focus === 'save', `the cross stays, nothing sent: ${JSON.stringify(kept)}`);
      if (host === 'ok') {
        // «Отмена»: drops and closes.
        await press(page, close(), phone);
        await until(page, () => [...document.querySelectorAll('[data-leaving]')].some((node) => node.getClientRects().length));
        await pressCss(page, '[data-leaving] :is([data-action="leave-cancel"] button, button[data-action="leave-cancel"])', phone);
        await page.waitForTimeout(600);
        const dropped = entry.steps.cancelled = await state(page);
        // The close is asked of the page (it decides whether the panel goes).
        want(!dropped.ask && dropped.saves.length === 0 && dropped.close.length === 1 && dropped.close[0].asked === true && dropped.close[0].unsaved === 0,
          `Cancel drops the entries and asks the close: ${JSON.stringify(dropped)}`);
      }
      // «Сохранить»: saves, then closes (a refused save keeps everything).
      await ready();
      await typed();
      await press(page, close(), phone);
      await until(page, () => [...document.querySelectorAll('[data-leaving]')].some((node) => node.getClientRects().length));
      await pressCss(page, '[data-leaving] :is([data-action="leave-save"] button, button[data-action="leave-save"])', phone);
      await page.waitForTimeout(900);
      const saved = entry.steps.saved = await state(page);
      if (host === 'ok') {
        want(saved.saves.length === 1 && saved.saves[0].values?.address === 'Москва, Тверская 1 ЧЕРНОВИК', `Save sends group.save with the typed value: ${JSON.stringify(saved.saves)}`);
        want(!saved.ask && saved.close.length === 1 && saved.close[0].asked === true && saved.close[0].unsaved === 0, `then the close is asked: ${JSON.stringify(saved)}`);
      } else {
        want(saved.saves.length === 1 && saved.close.length === 0 && saved.address === 'Москва, Тверская 1 ЧЕРНОВИК', `a conflict keeps the panel and the text, no close: ${JSON.stringify(saved)}`);
      }
      entry.errors = errors;
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({width, theme, load, host, said: `probe error (${pressing}): ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'property-view-leave-dirty', result: failures.length ? 'PROPERTY_VIEW_LEAVE_DIRTY_FAIL' : 'PROPERTY_VIEW_LEAVE_DIRTY_OK',
  runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
