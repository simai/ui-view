#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 32, item 4 (Larena save-placement study 2026-12-07 §3): a
// group is edited and something typed in it; «Изменить» of another group is
// pressed. View 1.25.0 opened the other group and dropped what was typed --
// no question, no sf-view-properties-cancel. What has to hold, real presses,
// 1440, 768 and 390 (touch), light and dark:
// - the edited group asks in place of its Save: «Сохранить изменения в
//   «Доставка»?» with «Сохранить», «Не сохранять», «Отмена»; the typed text
//   stays; the other group is not opened; the focus is on «Сохранить»; the
//   question lies inside its group and the window;
// - «Отмена» keeps the edit and the text, sends nothing, no cancel event, and
//   gives the focus back to the pressed «Изменить»;
// - Esc is «Отмена»;
// - Tab to «Не сохранять» and Enter: one cancel event {scope: group, group:
//   delivery}, nothing saved, the other group opens, the old value reads;
// - «Сохранить»: group.save with the typed value, then the other group opens;
// - nothing typed: «Изменить» of another group switches as before, no question.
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

const PAGE = (theme) => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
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
  var values={address:'Москва, Тверская 1',city:'Москва',method:'Картой',payer:'Иван Смирнов'};
  var rev=1;
  window.__log=[]; window.__cancel=[];
  var field=function(key,label){return {key:key,label:label,propertyType:'string',value:values[key]}};
  var record=function(){return {record_id:'o1',collection:'orders',revision:String(rev),label:'Заказ 1042',title:'Заказ 1042',
    actions:['record.edit'],
    sections:[{key:'main',label:'Заказ',groups:[
      {key:'delivery',label:'Доставка',fields:[field('address','Адрес'),field('city','Город')]},
      {key:'payment',label:'Оплата',fields:[field('method','Способ'),field('payer','Плательщик')]}]}]}};
  var card=document.getElementById('c');
  card.addEventListener('sf-view-properties-cancel',function(e){window.__cancel.push(e.detail)});
  card.setAttribute('record-id','o1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.23.0',capabilities:['record-open'],
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));window.__log.push({intent:intent,payload:p});
      return new Promise(function(done){setTimeout(function(){done(answer(intent,p))},80)})}})});
  function answer(intent,p){
    if(intent==='record.load')return {answer:'applied',record:record()};
    if(intent==='group.save'){for(var k in p.values)values[k]=p.values[k];rev+=1;return {answer:'applied',record:record(),revision:String(rev)}}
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
  const buttons = ask ? [...ask.querySelectorAll('[data-action]')].map((host) => {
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
      want(asked.ask?.question === 'Сохранить изменения в «Доставка»?', `the question names the group: ${JSON.stringify(asked.ask?.question)}`);
      want(asked.ask?.buttons.map((one) => one.text).join('|') === 'Сохранить|Не сохранять|Отмена', `three answers: ${JSON.stringify(asked.ask?.buttons)}`);
      want(asked.address === 'Москва, Тверская 1 ЧЕРНОВИК', `the typed text stays: ${JSON.stringify(asked.address)}`);
      want(asked.focus.action === 'switch-save', `the focus is on Save: ${JSON.stringify(asked.focus)}`);
      want(asked.cancel.length === 0 && asked.saves.length === 0, `nothing sent while asked: ${JSON.stringify({cancel: asked.cancel, saves: asked.saves})}`);
      if (asked.ask) {
        const inside = (inner, outer) => inner && outer && inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
        want(inside(asked.ask.box, asked.ask.groupBox) && asked.ask.box.left >= 0 && asked.ask.box.right <= asked.viewport,
          `the question inside its group and the window: ${JSON.stringify(asked.ask)}`);
        want(asked.ask.buttons.every((one) => inside(one.box, asked.ask.box)), `every answer inside the question: ${JSON.stringify(asked.ask.buttons)}`);
      }

      // «Отмена»: stays, nothing sent, focus back to the pressed «Изменить».
      await press(page, visible(page, '[data-switching] [data-action="switch-cancel"]'), phone);
      await until(page, () => !document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      entry.cancelled = {editing: await editing(page), ...(await state(page))};
      want(!entry.cancelled.ask && entry.cancelled.editing.join() === 'delivery' && entry.cancelled.address === 'Москва, Тверская 1 ЧЕРНОВИК',
        `Cancel keeps the edit and the text: ${JSON.stringify(entry.cancelled)}`);
      want(entry.cancelled.cancel.length === 0 && entry.cancelled.saves.length === 0, `Cancel sends nothing: ${JSON.stringify(entry.cancelled)}`);
      want(entry.cancelled.focus.action === 'edit' && entry.cancelled.focus.group === 'payment', `the focus back on the pressed Edit: ${JSON.stringify(entry.cancelled.focus)}`);

      // Esc is «Отмена».
      await press(page, edit('payment'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      await page.waitForTimeout(200);
      await page.keyboard.press('Escape');
      await until(page, () => !document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      entry.escaped = {editing: await editing(page), ...(await state(page)), panelOpen: await page.evaluate(() => Boolean(document.getElementById('c')?.panelOpen))};
      want(!entry.escaped.ask && entry.escaped.editing.join() === 'delivery' && entry.escaped.address === 'Москва, Тверская 1 ЧЕРНОВИК'
        && entry.escaped.panelOpen && entry.escaped.cancel.length === 0, `Esc is Cancel: ${JSON.stringify(entry.escaped)}`);

      // Keyboard: Tab to «Не сохранять», Enter.
      await press(page, edit('payment'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      await page.waitForTimeout(300);
      await page.keyboard.press('Tab');
      entry.tabbed = (await state(page)).focus;
      want(entry.tabbed.action === 'switch-discard', `Tab from Save reaches Don't save: ${JSON.stringify(entry.tabbed)}`);
      await page.keyboard.press('Enter');
      await until(page, () => document.querySelector('[data-group="payment"].sf-property-view-group--editing'));
      await page.waitForTimeout(300);
      entry.discarded = {editing: await editing(page), ...(await state(page))};
      want(entry.discarded.editing.join() === 'payment' && !entry.discarded.ask, `Don't save opens the other group: ${JSON.stringify(entry.discarded)}`);
      want(entry.discarded.cancel.length === 1 && entry.discarded.cancel[0].scope === 'group' && entry.discarded.cancel[0].group === 'delivery'
        && entry.discarded.cancel[0].section === 'main', `Don't save sends the cancel event once: ${JSON.stringify(entry.discarded.cancel)}`);
      want(entry.discarded.saves.length === 0 && /Тверская 1(?! ЧЕРНОВИК)/u.test(entry.discarded.deliveryRead), `nothing saved, the old value reads: ${JSON.stringify(entry.discarded)}`);

      // «Сохранить»: saves the edited group, then opens the other.
      const method = visible(page, '[data-group="payment"] [data-key="method"] :is(input, textarea)');
      await press(page, method, phone);
      await page.keyboard.press('End');
      await page.keyboard.type(' при получении');
      await press(page, edit('delivery'), phone);
      await until(page, () => document.querySelector('[data-switching]'));
      entry.askedPayment = (await state(page)).ask;
      want(entry.askedPayment?.group === 'payment' && entry.askedPayment?.question === 'Сохранить изменения в «Оплата»?', `the payment group asks: ${JSON.stringify(entry.askedPayment)}`);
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
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'property-view-switch-dirty', result: failures.length ? 'PROPERTY_VIEW_SWITCH_DIRTY_FAIL' : 'PROPERTY_VIEW_SWITCH_DIRTY_OK',
  runs: results.length, failures, results: results.map(({width, theme, load, asked}) => ({width, theme, load, ask: asked?.ask}))}, null, 1));
if (failures.length) process.exit(1);
