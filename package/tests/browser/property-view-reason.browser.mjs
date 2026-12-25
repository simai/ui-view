#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// View round 31, owner decisions C460 (the reason of a change, variant R-B) and
// C461 (the head's icon buttons on step 1/2), by real presses and typing in a
// record card panel whose host announces change-reason (property-view-port
// 1.23.0), served through the Loader:
// - head: the star, the «⋯» and the close are one height, the 1/2 control
//   height where the card stands (32 at a desktop, 28 on a phone), their
//   glyphs one size;
// - optional: «Изменить» on a group the card edits itself; «Указать причину»
//   stands last in the bar, at its far end; a press opens the field above the
//   bar with the focus in it; Save sends group.save with the reason trimmed;
//   the next edit saved without opening the field sends no reason;
// - required (the host answers change_reason.required): the field is open and
//   required, no button; an empty Save sends nothing and says «Укажите причину
//   изменения» under the field with the focus there; a reason the host
//   refuses (reason_invalid) keeps the entry and the reason with the host's
//   words; a good one saves;
// - sf-form: a group sf-form draws takes the required reason as its last
//   field, says it empty in the same words and sends it;
// - history: the reason is the event's note, a sealed one «Причина скрыта»;
// - delete: «⋯ → Удалить» opens the C39 window (sf-modal question, sf-confirm
//   window) with the focus on «Отмена»; an empty required reason holds it;
//   a written one is sent, the host asks to confirm (its words on the plate),
//   «Удалить» again sends the digest and the same reason, the window and the
//   card close;
// - the console is clean.
// 1440, 768 and 390; left to right and right to left; light and dark.
// R31_LOADS=3 runs each look three times.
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

const PAGE = (theme, dir) => `<!doctype html>
<html lang="ru" dir="${dir}" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'r31', pluginListVersion: 'r31', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root"><p>Товары</p>
<sf-view-properties id="c" aria-label="Товар" panel panel-size="2" panel-label="Кофе в зёрнах, 1 кг" mode="auto"></sf-view-properties>
</main>
<script>
(function(){
  var values={price:'1 190',stock:'40',title:'Кофе'};
  var rev=1;
  window.__required=false; window.__strict=false; window.__log=[]; window.__closed=null;
  var events=[
    {id:'e2',kind:'update',time:'2026-12-06T11:00:00+03:00',actor:{name:'Анна Белова'},changes:[{field:'stock',before:'12',after:'40'}],reason:'Завезли партию от нового поставщика'},
    {id:'e1',kind:'update',time:'2026-12-05T09:00:00+03:00',actor:{name:'Иван Смирнов'},changes:[{field:'title',before:'Кофе 1 кг',after:'Кофе'}],reason_sealed:true}];
  var field=function(key,label,extra){var f={key:key,label:label,propertyType:'string',value:values[key]};for(var k in extra||{})f[k]=extra[k];return f};
  var record=function(){return {record_id:'r1',collection:'goods',revision:String(rev),label:'Кофе в зёрнах, 1 кг',title:'Кофе в зёрнах, 1 кг',
    actions:['record.edit','record.delete'],
    sections:[{key:'main',label:'Основное',groups:[
      {key:'price',label:'Цена и наличие',fields:[field('price','Цена'),field('stock','Остаток',{when:{visible:{field:'price',op:'not_empty'}}})]},
      {key:'about',label:'Описание',fields:[field('title','Название')]}]}]}};
  var reasonRule=function(){return {required:window.__required,max_length:500,hint:'Попадёт в историю записи'}};
  var card=document.getElementById('c');
  card.addEventListener('sf-view-properties-close',function(e){window.__closed=window.__closed||(e.detail&&e.detail.reason)});
  card.setAttribute('record-id','r1');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.23.0',capabilities:['change-reason','record-history','record-open'],
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));window.__log.push({intent:intent,payload:p});
      return new Promise(function(done){setTimeout(function(){done(answer(intent,p))},120)})}})});
  function answer(intent,p){
    if(intent==='record.load')return {answer:'applied',record:record(),change_reason:reasonRule()};
    if(intent==='group.save'){
      if(window.__required&&!p.reason)return {answer:'refused',reason:'reason_required',message:'Укажите причину изменения'};
      if(window.__strict&&String(p.reason||'').length<10)return {answer:'refused',reason:'reason_invalid',message:'Опишите причину подробнее: не меньше 10 знаков.'};
      for(var k in p.values)values[k]=p.values[k];rev+=1;
      events.unshift({id:'e'+(events.length+1),kind:'update',time:new Date().toISOString(),actor:{name:'Вы'},changes:Object.keys(p.values).map(function(k){return {field:k,before:'',after:p.values[k]}}),reason:p.reason||null});
      return {answer:'applied',record:record(),revision:String(rev),change_reason:reasonRule()}}
    if(intent==='record.history')return {answer:'applied',events:events,has_more:false};
    if(intent==='record.delete'){
      if(!p.confirm)return {answer:'refused',reason:'confirm_required',message:'Подтвердите удаление',confirm:{summary:'Товар пропадёт из каталога и из двух подборок.',digest:'d1'}};
      return {answer:'applied'}}
    return {answer:'applied'}}
})();
</script></body></html>`;

const LOADS = Number(process.env.R31_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

// A press as a person makes it: a tap on a touch screen, else a click.
const press = async (page, locator, phone) => {
  await locator.waitFor({state: 'visible', timeout: 8000});
  await locator.scrollIntoViewIfNeeded();
  if (phone) await locator.tap(); else await locator.click();
};
const visible = (page, selector) => page.locator(selector).filter({visible: true}).first();
const log = (page) => page.evaluate(() => window.__log.map((one) => ({intent: one.intent, payload: one.payload})));
const saves = async (page, intent) => (await log(page)).filter((one) => one.intent === intent);
const until = (page, fn, arg) => page.waitForFunction(fn, arg, {timeout: 8000}).catch(() => null);

try {
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const dir of ['ltr', 'rtl']) for (const width of [1440, 768, 390]) {
    const phone = width < 768;
    const entry = {width, dir, theme, load};
    const want = (cond, text) => { if (!cond) failures.push({...entry, said: text}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, dir)});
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
      await page.waitForFunction(() => document.querySelector('[data-group="price"]') && document.querySelector('[data-action="close"]'), null, {timeout: 15000});
      await page.waitForTimeout(1200);

      // C461: the head's icon buttons on step 1/2.
      entry.head = await page.evaluate(() => {
        const head = document.querySelector('.sf-property-view-head');
        const of = (action) => {
          const host = head?.querySelector(`[data-action="${action}"]`);
          const button = host?.localName === 'button' ? host : host?.querySelector('button') ?? host;
          if (!button || !button.getClientRects().length) return null;
          const rect = button.getBoundingClientRect();
          const glyph = [...button.querySelectorAll('*')].map((node) => node.getBoundingClientRect()).filter((one) => one.width > 0 && one.width < rect.width)
            .sort((a, b) => b.width - a.width)[0];
          return {height: Math.round(rect.height), width: Math.round(rect.width), glyph: glyph ? Math.round(Math.max(glyph.width, glyph.height)) : null};
        };
        const step = document.createElement('div');
        step.style.cssText = 'position:absolute;visibility:hidden;block-size:var(--sf-ui-1\\/2--control-height)';
        head?.append(step);
        const half = Math.round(step.getBoundingClientRect().height);
        step.remove();
        return {half, star: of('favourite'), menu: of('menu'), close: of('close')};
      });
      const icons = ['star', 'menu', 'close'].map((key) => entry.head[key]);
      want(icons.every(Boolean), `head buttons drawn: ${JSON.stringify(entry.head)}`);
      want(icons.every((one) => one?.height === entry.head.half), `head buttons on the 1/2 step (${entry.head.half}): ${JSON.stringify(entry.head)}`);
      // 32 with a 20 glyph at a desktop, 28 with a 16 glyph on a phone (the study's measure;
      // 768 takes the dense step, 28 / 16, as the token says there).
      if (width === 1440) want(entry.head.half === 32 && icons.every((one) => one?.glyph === 20), `1440: 32 / 20: ${JSON.stringify(entry.head)}`);
      if (phone) want(entry.head.half === 28 && icons.every((one) => one?.glyph === 16), `390: 28 / 16: ${JSON.stringify(entry.head)}`);
      want(new Set(icons.map((one) => one?.glyph)).size === 1, `one glyph size in the head: ${JSON.stringify(entry.head)}`);

      // R-B, optional: «Указать причину» last in the bar, the field above it on a press.
      await press(page, visible(page, '[data-group="price"] [data-action="edit"]'), phone);
      await until(page, () => document.querySelector('[data-group="price"] [data-action="save"]'));
      const bar = await page.evaluate(() => {
        const row = document.querySelector('[data-group="price"] .sf-property-view-actions--group');
        // sf-button's host is display: contents: a child is drawn when it or what it holds has a box.
        const drawn = (node) => [node, ...node.querySelectorAll('*')].some((one) => one.getBoundingClientRect().width > 0);
        const items = [...(row?.children ?? [])].filter(drawn);
        const last = items.at(-1);
        const button = row?.querySelector('button[data-action="reason"], [data-action="reason"] button');
        const rect = button?.getBoundingClientRect();
        const box = row?.getBoundingClientRect();
        const rtl = getComputedStyle(row).direction === 'rtl';
        return {last: last?.getAttribute('data-action') ?? last?.querySelector?.('[data-action]')?.getAttribute('data-action') ?? last?.localName,
          lines: new Set(items.map((node) => Math.round([node, ...node.querySelectorAll('*')].find((one) => one.getBoundingClientRect().width > 0).getBoundingClientRect().top))).size,
          text: button?.textContent.trim(), field: Boolean(document.querySelector('[data-group="price"] sf-input-textarea[data-reason]')),
          end: rect && box ? Math.round(rtl ? rect.left - box.left : box.right - rect.right) : null};
      });
      entry.bar = bar;
      want(bar.last === 'reason' && /Указать причину/u.test(bar.text ?? ''), `the button last in the bar: ${JSON.stringify(bar)}`);
      want(!bar.field, 'the field is closed until asked');
      want(bar.end !== null && bar.end <= 1, `the button at the bar's far end: ${JSON.stringify(bar)}`);
      await page.locator('[data-group="price"] [data-field="price"] input').filter({visible: true}).first().fill('990');
      await press(page, visible(page, '[data-group="price"] [data-action="reason"]'), phone);
      await until(page, () => document.activeElement?.closest?.('sf-input-textarea[data-reason]'));
      entry.focusOnOpen = await page.evaluate(() => Boolean(document.activeElement?.closest?.('[data-group="price"] sf-input-textarea[data-reason]')));
      want(entry.focusOnOpen, 'the opened field takes the focus');
      want(!(await page.locator('[data-group="price"] [data-action="reason"]').filter({visible: true}).count()), 'the button goes once the field is open');
      await page.keyboard.type('  Акция «Зимний кофе»  ');
      await press(page, visible(page, '[data-group="price"] [data-action="save"]'), phone);
      await until(page, () => window.__log.some((one) => one.intent === 'group.save'));
      await until(page, () => !document.querySelector('[data-group="price"] [data-action="save"]'));
      let sent = await saves(page, 'group.save');
      want(sent.length === 1 && sent[0].payload.reason === 'Акция «Зимний кофе»' && sent[0].payload.values?.price === '990', `optional reason sent trimmed: ${JSON.stringify(sent)}`);

      // Saved without opening the field: no reason travels.
      await press(page, visible(page, '[data-group="price"] [data-action="edit"]'), phone);
      await until(page, () => document.querySelector('[data-group="price"] [data-action="save"]'));
      want(!(await page.locator('[data-group="price"] sf-input-textarea[data-reason]').count()), 'the field is closed again in a new edit');
      await page.locator('[data-group="price"] [data-field="price"] input').filter({visible: true}).first().fill('980');
      await press(page, visible(page, '[data-group="price"] [data-action="save"]'), phone);
      await until(page, () => window.__log.filter((one) => one.intent === 'group.save').length === 2);
      sent = await saves(page, 'group.save');
      want(sent.length === 2 && !('reason' in sent[1].payload), `no reason without the field: ${JSON.stringify(sent[1])}`);
      await until(page, () => !document.querySelector('[data-group="price"] [data-action="save"]'));

      // R-B becomes R-A: the host requires a reason.
      await page.evaluate(() => { window.__required = true; return document.getElementById('c').load('requested'); });
      await page.waitForTimeout(500);
      await press(page, visible(page, '[data-group="price"] [data-action="edit"]'), phone);
      await until(page, () => document.querySelector('[data-group="price"] sf-input-textarea[data-reason]'));
      entry.required = await page.evaluate(() => {
        const field = document.querySelector('[data-group="price"] sf-input-textarea[data-reason]');
        return {field: Boolean(field), required: field?.hasAttribute('required'), button: Boolean(document.querySelector('[data-group="price"] [data-action="reason"]'))};
      });
      want(entry.required.field && entry.required.required && !entry.required.button, `required: open, marked, no button: ${JSON.stringify(entry.required)}`);
      await page.locator('[data-group="price"] [data-field="price"] input').filter({visible: true}).first().fill('970');
      await press(page, visible(page, '[data-group="price"] [data-action="save"]'), phone);
      await page.waitForTimeout(400);
      entry.emptyRequired = await page.evaluate(() => ({sent: window.__log.filter((one) => one.intent === 'group.save').length,
        error: document.querySelector('[data-group="price"] sf-input-textarea[data-reason]')?.getAttribute('error-message'),
        focus: Boolean(document.activeElement?.closest?.('sf-input-textarea[data-reason]'))}));
      want(entry.emptyRequired.sent === 2 && entry.emptyRequired.error === 'Укажите причину изменения' && entry.emptyRequired.focus,
        `an empty required reason holds the save: ${JSON.stringify(entry.emptyRequired)}`);
      await page.evaluate(() => { window.__strict = true; });
      await page.locator('[data-group="price"] sf-input-textarea[data-reason] textarea').first().fill('ок');
      await press(page, visible(page, '[data-group="price"] [data-action="save"]'), phone);
      await until(page, () => window.__log.filter((one) => one.intent === 'group.save').length === 3);
      await page.waitForTimeout(400);
      entry.refused = await page.evaluate(() => ({error: document.querySelector('[data-group="price"] sf-input-textarea[data-reason]')?.getAttribute('error-message'),
        reason: document.querySelector('[data-group="price"] sf-input-textarea[data-reason] textarea')?.value,
        price: document.querySelector('[data-group="price"] [data-field="price"] input')?.value}));
      want(/не меньше 10 знаков/u.test(entry.refused.error ?? '') && entry.refused.reason === 'ок' && entry.refused.price === '970',
        `reason_invalid keeps the entries and says the host's words: ${JSON.stringify(entry.refused)}`);
      await page.locator('[data-group="price"] sf-input-textarea[data-reason] textarea').first().fill('Снизили цену по акции');
      await press(page, visible(page, '[data-group="price"] [data-action="save"]'), phone);
      await until(page, () => window.__log.filter((one) => one.intent === 'group.save').length === 4);
      await until(page, () => !document.querySelector('[data-group="price"] [data-action="save"]'));
      sent = await saves(page, 'group.save');
      want(sent[3]?.payload.reason === 'Снизили цену по акции', `a good reason saves: ${JSON.stringify(sent[3])}`);

      // sf-form: the required reason is the form's last field.
      await press(page, visible(page, '[data-group="about"] [data-action="edit"]'), phone);
      await until(page, () => document.querySelector('[data-group="about"] sf-form [data-key="__sf_change_reason"] textarea'));
      entry.form = await page.evaluate(() => {
        const keys = [...document.querySelectorAll('[data-group="about"] sf-form .sf-form-field[data-key]')].map((node) => node.getAttribute('data-key'));
        return {keys};
      });
      want(entry.form.keys.at(-1) === '__sf_change_reason', `the form's last field is the reason: ${JSON.stringify(entry.form)}`);
      await page.locator('[data-group="about"] sf-form [data-key="title"] input').first().fill('Кофе арабика');
      // Empty, it says the card's own sentence, not the form's «Заполните поле «…»» (1.45.3).
      await press(page, visible(page, '[data-group="about"] sf-form .sf-form-submit button'), phone);
      await page.waitForTimeout(400);
      entry.formEmpty = await page.evaluate(() => {
        const field = document.querySelector('[data-group="about"] sf-form .sf-form-field[data-key="__sf_change_reason"]');
        const text = [...document.querySelectorAll('[data-group="about"] sf-form')].map((node) => node.textContent).join(' ');
        return {sent: window.__log.filter((one) => one.intent === 'group.save').length, said: text.split('Укажите причину изменения').length - 1,
          other: /Заполните поле/u.test(text), focus: Boolean(field?.contains(document.activeElement))};
      });
      want(entry.formEmpty.sent === 4 && entry.formEmpty.said === 1 && !entry.formEmpty.other && entry.formEmpty.focus,
        `sf-form says the empty reason in the same words, once: ${JSON.stringify(entry.formEmpty)}`);
      await page.locator('[data-group="about"] sf-form [data-key="__sf_change_reason"] textarea').first().fill('Уточнили сорт');
      await press(page, visible(page, '[data-group="about"] sf-form .sf-form-submit button'), phone);
      await until(page, () => window.__log.filter((one) => one.intent === 'group.save').length === 5);
      sent = await saves(page, 'group.save');
      want(sent[4]?.payload.reason === 'Уточнили сорт' && sent[4]?.payload.values?.title === 'Кофе арабика' && !('__sf_change_reason' in (sent[4]?.payload.values ?? {})),
        `sf-form sends the reason beside the values: ${JSON.stringify(sent[4])}`);
      await until(page, () => !document.querySelector('[data-group="about"] sf-form'));

      // History: the reason as the event's note, a sealed one said.
      await press(page, visible(page, '.sf-property-view-head [data-action="menu"]'), phone);
      await press(page, page.locator('[role^=menuitem]', {hasText: 'История изменений'}).filter({visible: true}).first(), phone);
      await until(page, () => document.querySelector('sf-list-timeline')?.textContent.includes('Причина скрыта'));
      entry.history = await page.evaluate(() => {
        const text = document.querySelector('sf-list-timeline')?.textContent.replace(/\s+/gu, ' ') ?? '';
        return {reason: text.includes('Уточнили сорт'), earlier: text.includes('Завезли партию от нового поставщика'), sealed: text.includes('Причина скрыта')};
      });
      want(entry.history.reason && entry.history.earlier && entry.history.sealed, `history notes: ${JSON.stringify(entry.history)}`);
      const back = page.locator('[data-action="history-back"]').filter({visible: true}).first();
      if (await back.count()) await press(page, back, phone);
      await page.waitForTimeout(300);

      // Delete in the C39 window (the record requires a reason).
      await press(page, visible(page, '.sf-property-view-head [data-action="menu"]'), phone);
      await press(page, page.locator('[role^=menuitem]', {hasText: 'Удалить'}).filter({visible: true}).first(), phone);
      // sf-modal draws its content in its portal at the end of the body: the window is the dialog.
      const dialog = () => page.locator('[role="dialog"]').filter({hasText: 'Удалить запись'}).filter({visible: true}).first();
      await until(page, () => document.querySelector('sf-input-textarea[data-reason="delete"] textarea'));
      await page.waitForTimeout(500);
      entry.window = await page.evaluate(() => {
        const modal = document.querySelector('sf-modal.sf-property-view-delete-window');
        const field = document.querySelector('sf-input-textarea[data-reason="delete"]');
        return {heading: modal?.getAttribute('heading'), size: modal?.getAttribute('size'), focus: document.activeElement?.textContent?.trim() ?? null,
          field: Boolean(field?.querySelector('textarea')?.getClientRects().length),
          // In the window, under the question's words and above the answers (sf-confirm lays the slot options there).
          inOptions: (() => {
            const box = field?.querySelector('textarea')?.getBoundingClientRect();
            const dialog = field?.closest('[role="dialog"]');
            const answers = [...(dialog?.querySelectorAll('button') ?? [])].filter((one) => /^(Удалить|Отмена)$/u.test(one.textContent.trim()));
            return Boolean(box && dialog && answers.length === 2 && answers.every((one) => one.getBoundingClientRect().top >= box.bottom));
          })(),
          sent: window.__log.filter((one) => one.intent === 'record.delete').length};
      });
      want(entry.window.heading === 'Удалить запись «Кофе в зёрнах, 1 кг»?' && entry.window.size === 'question', `the C39 window: ${JSON.stringify(entry.window)}`);
      want(/Отмена/u.test(entry.window.focus ?? ''), `the focus on «Отмена»: ${JSON.stringify(entry.window)}`);
      want(entry.window.sent === 0, 'a required reason is asked before anything is sent');
      want(entry.window.field && entry.window.inOptions, `the reason field in the window's options: ${JSON.stringify(entry.window)}`);
      const accept = () => dialog().locator('button', {hasText: /^\s*Удалить\s*$/u}).filter({visible: true}).first();
      await press(page, accept(), phone);
      await page.waitForTimeout(400);
      entry.windowEmpty = await page.evaluate(() => ({error: document.querySelector('sf-input-textarea[data-reason="delete"]')?.getAttribute('error-message'),
        sent: window.__log.filter((one) => one.intent === 'record.delete').length}));
      want(entry.windowEmpty.error === 'Укажите причину удаления' && entry.windowEmpty.sent === 0, `an empty reason holds the window: ${JSON.stringify(entry.windowEmpty)}`);
      await page.locator('sf-input-textarea[data-reason="delete"] textarea').first().fill('Снят с продажи');
      await press(page, accept(), phone);
      await until(page, () => [...document.querySelectorAll('[role="dialog"]')].some((node) => node.textContent.includes('двух подборок')));
      await page.waitForTimeout(400);
      entry.confirmAsked = await page.evaluate(() => ({plate: [...document.querySelectorAll('[role="dialog"]')].some((node) => node.textContent.includes('Товар пропадёт из каталога')),
        reason: document.querySelector('sf-input-textarea[data-reason="delete"] textarea')?.value}));
      want(entry.confirmAsked.plate && entry.confirmAsked.reason === 'Снят с продажи', `the host's question in the same window, the reason kept: ${JSON.stringify(entry.confirmAsked)}`);
      await press(page, accept(), phone);
      await until(page, () => window.__closed === 'deleted');
      await page.waitForTimeout(700);
      const deletes = await saves(page, 'record.delete');
      entry.deletes = deletes.map((one) => one.payload);
      want(deletes.length === 2 && deletes[0].payload.reason === 'Снят с продажи' && !deletes[0].payload.confirm
        && deletes[1].payload.reason === 'Снят с продажи' && deletes[1].payload.confirm === 'd1', `delete raised with the reason, then the digest: ${JSON.stringify(entry.deletes)}`);
      entry.after = await page.evaluate(() => ({closed: window.__closed, modal: Boolean(document.querySelector('sf-modal.sf-property-view-delete-window'))}));
      want(entry.after.closed === 'deleted' && !entry.after.modal, `the window and the card close: ${JSON.stringify(entry.after)}`);
      entry.errors = errors;
      want(errors.length === 0, `console not clean: ${JSON.stringify(errors)}`);
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({probe: 'property-view-reason', result: failures.length ? 'PROPERTY_VIEW_REASON_FAIL' : 'PROPERTY_VIEW_REASON_OK',
  runs: results.length, failures, results: results.map(({width, dir, theme, load, head, bar}) => ({width, dir, theme, load, head, bar}))}, null, 1));
if (failures.length) process.exit(1);
