#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// «Сохранить изменения?» of the record card, asked where it is seen (sf-view-
// properties 1.47.1). Real presses: a page with sections-as="tabs" and a side
// panel, 1440, 768 and 390 (touch), light and dark, each three times (36 scenes).
// 1. A group is edited and typed in, another section is opened, «Изменить» is
//    pressed there. In 1.47.0 the question stood in the section left, not on
//    screen, and the press did nothing to be seen. What has to hold: the section
//    of the edited group opens with the question in the window and the focus on
//    «Сохранить»; Esc stays there with the text, the focus on the group's
//    «Сохранить»; «Отмена» and «Сохранить» open the group asked for, in its section.
// 2. «⋯», «Настроить вид» over unsaved entries. In 1.47.0 they were dropped
//    without a word. What has to hold: the same question, in the window, and no
//    arranging yet; Esc stays with the text; «Отмена» drops and arranges, nothing
//    saved; «Сохранить» saves once and arranges.
// 3. A card open all at once, an edit and a create, is arranged (1.47.5; before, the
//    arranging had no way out there). What has to hold, for «Сохранить» and «Отменить»
//    of the arranging each, with nothing typed and with an entry dropped by the question:
//    no field to type into and no Save of the record while arranged; after, every group
//    open, the Save of the record and «⋯» there, nothing sent. NOT RUN YET.
// 4. Another view chosen in the picker above the fields by a person who may not arrange
//    them (1.47.7). What has to hold: the same question, the view on screen still the old
//    one; Esc stays with the text; «Отмена» drops and opens the view chosen, «Сохранить»
//    saves once and opens it. NOT RUN YET.
// 5. A file on its way (1.47.9; before, it was no unsaved entry). What has to hold:
//    «Сохранить» sends nothing and is busy until the file is in, then sends it with the
//    text, once; a file not in stops the save, which is said, with the text there and the
//    file's own line; another record drops the file, and it is not among its values. NOT RUN YET.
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

const PAGE = (theme, stand, mode = 'auto') => `<!doctype html>
<html lang="ru" class="theme-${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'asks', pluginListVersion: 'asks', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root"><p>Заказы</p>
<sf-view-properties id="c" aria-label="Заказ" collection="orders" mode="${['views', 'file'].includes(mode) ? 'auto' : mode}" ${stand === 'panel' ? 'panel panel-size="2" panel-label="Заказ 1042" sections-as="list"' : 'sections-as="tabs"'}></sf-view-properties>
</main>
<script>
(function(){
  var values={address:'Москва, Тверская 1',method:'Картой'};
  var rev=1;var profile='full';window.__views=[];
  window.__saves=[];window.__uploads=[];
  var field=function(key,label){return {key:key,label:label,propertyType:'string',value:values[key]}};
  var record=function(){return {record_id:'o1',collection:'orders',revision:String(rev),label:'Заказ 1042',title:'Заказ 1042',actions:['record.edit'],
    sections:[{key:'main',label:'Состав',groups:[{key:'delivery',label:'Доставка',columns:1,fields:[field('address','Адрес')${mode === 'file' ? ",{key:'doc',label:'Документ',propertyType:'file',value:values.doc||null}" : ''}]}]},
      {key:'money',label:'Расчёт',groups:[{key:'payment',label:'Оплата',columns:1,fields:[field('method','Способ')]}]}],
    view:${mode === 'views' ? "{editable:[],layers:{},profile:profile,profiles:[{id:'full',label:'Полный',shared:true},{id:'short',label:'Краткий',shared:true}]}"
    : "{target:'personal',editable:['personal'],layers:{personal:{revision:'p1',view:{schema_version:1,sections:{},groups:{},fields:{}}}}}"}}};
  var card=document.getElementById('c');
  ${mode === 'create' ? '' : "card.setAttribute('record-id','o1');"}
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.23.0',capabilities:['view-settings'${mode === 'file' ? ",'field-upload'" : ''}],
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent==='field.upload')return new Promise(function(done){window.__uploads.push({record:p.record_id,done:done})});
      return new Promise(function(done){setTimeout(function(){
        if(intent==='record.load')return done({answer:'applied',record:record()});
        if(intent==='view.profile'){window.__views.push(p.profile);profile=p.profile;return done({answer:'applied',record:record()})}
        if(intent==='record.save'||intent==='record.create'||intent==='group.save'){window.__saves.push(p);for(var k in p.values)values[k]=p.values[k];rev+=1;return done({answer:'applied',record:record(),revision:String(rev)})}
        done({answer:'applied'})},80)})}})});
})();
</script></body></html>`;

const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
// By browser: how often the full icon font stood in for the late one, the frames looked at after it, the icons seen drawn.
const slowFonts = {chromium: {times: 0, frames: 0, icons: 0}};
const results = [];
const LOADS = Number(process.env.ASK_LOADS) || 3;
const DRAFT = ' ЧЕРНОВИК';

// What a person sees: the groups drawn, the question and whether it is in the window.
const state = (page) => page.evaluate(() => {
  const drawn = (node) => node.getClientRects().length > 0;
  const ask = [...document.querySelectorAll('[data-switching], [data-leaving]')].find(drawn);
  const rect = ask?.getBoundingClientRect();
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  const input = [...document.querySelectorAll('[data-group] :is(input, textarea)')].find(drawn);
  return {
    groups: [...document.querySelectorAll('[data-group]')].filter(drawn).map((node) => node.dataset.group),
    editing: [...document.querySelectorAll('.sf-property-view-group--editing')].filter(drawn).map((node) => node.dataset.group),
    ask: ask ? {
      in: ask.closest('[data-group]')?.dataset.group ?? 'foot',
      text: ask.querySelector('.sf-property-view-switch-question')?.textContent.trim(),
      answers: [...ask.querySelectorAll('.sf-property-view-switch-actions [data-action]')].map((node) => (node.querySelector('button') ?? node).textContent.trim()).join('|'),
      seen: rect.top >= -1 && rect.left >= -1 && rect.bottom <= innerHeight + 1 && rect.right <= innerWidth + 1,
    } : null,
    focus: active?.closest?.('[data-action]')?.dataset.action ?? (active?.closest?.('.sf-form-submit') ? 'save' : null),
    value: input?.value ?? null,
    text: [...document.querySelectorAll('[data-group] dd')].filter(drawn).map((node) => node.textContent.trim()).join(' / '),
    arranging: [...document.querySelectorAll('[data-arranging]')].some(drawn),
    saves: window.__saves.map((one) => one.values),
  };
});

try {
  for (let load = 1; load <= LOADS; load += 1) for (const stand of ['page', 'panel']) for (const theme of ['light', 'dark']) for (const width of [1440, 768, 390]) {
    const phone = width < 768;
    const entry = {stand, width, theme, load};
    let at = 'opening';
    const want = (cond, text, got) => { if (!cond) failures.push({...entry, said: `${at}: ${text}`, got}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, colorScheme: theme, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(theme, stand, new URL(route.request().url()).searchParams.get('mode') ?? 'auto')});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    // The Framework's icon font came later than its 3 seconds and the full font is to draw the icons: the speed of the
    // machine and of the net. It is counted, and makes nothing red where the icons of the frame are drawn after it
    // (icons() below); any other warning does.
    let stoodIn = false;
    const slowFont = /^SFLoader (?:cached icon manifest failed|icon subset font fallback applied)[\s\S]*after 3000 ms/u;
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'warning' && slowFont.test(message.text())) { slowFonts.chromium.times += 1; stoodIn = true; } else if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const shown = (locator) => locator.filter({visible: true}).first();
    const press = async (locator) => {
      const one = shown(locator);
      await one.waitFor({state: 'visible', timeout: 8000});
      await one.scrollIntoViewIfNeeded();
      if (phone) await one.tap(); else await one.click();
    };
    // Waits for what is expected, then reads once more: a miss is said by want().
    const until = async (ready) => {
      let got = await state(page);
      for (let turn = 0; turn < 80 && !ready(got); turn += 1) { await page.waitForTimeout(100); got = await state(page); }
      await page.waitForTimeout(300);
      return state(page);
    };
    // After the full font stood in, every icon of the frame is a drawn glyph: inked, its font loaded, and the name it is
    // written with is one sign as wide as the font is high. A name left as a word is wider.
    const icons = async () => {
      if (!stoodIn) return;
      stoodIn = false;
      const look = () => page.evaluate(() => {
        // One kept unseen on purpose (the pencil of a value not under the pointer) is not in the frame.
        const put = (node) => { for (let one = node; one; one = one.parentElement) { const own = getComputedStyle(one); if (Number(own.opacity) === 0 || own.visibility === 'hidden') return false; } return true; };
        const all = [...document.querySelectorAll('i.sf-icon')].filter((node) => {
          const box = node.getBoundingClientRect();
          return node.getClientRects().length && /^[a-z][a-z0-9_]{2,}$/u.test(node.textContent.trim()) && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth && put(node);
        });
        const bad = [];
        for (const node of all) {
          const name = node.textContent.trim(); const style = getComputedStyle(node); const size = parseFloat(style.fontSize);
          const range = document.createRange(); range.selectNodeContents(node);
          const wide = range.getBoundingClientRect().width;
          // The sheet keeps a glyph transparent until its font is in.
          const seen = !/^(?:transparent|rgba\(.*, 0\))$/u.test(style.webkitTextFillColor);
          const loaded = document.fonts.check(`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, name);
          if (!seen || !loaded || !(wide > 0 && wide <= size * 1.2)) bad.push({name, size, wide: Math.round(wide * 10) / 10, seen, loaded, font: style.fontFamily});
        }
        return {looked: all.length, bad};
      });
      let got = await look();
      for (let turn = 0; turn < 50 && (got.bad.length || !got.looked); turn += 1) { await page.waitForTimeout(200); got = await look(); }
      slowFonts.chromium.frames += 1;
      slowFonts.chromium.icons += got.looked - got.bad.length;
      want(got.looked > 0 && got.bad.length === 0, 'after the full font stood in, the icons are drawn', got);
    };
    const open = async (mode = 'auto') => {
      await icons();
      await page.goto(`http://probe.test/?mode=${mode}`);
      await page.waitForFunction(() => customElements.get('sf-form') && document.getElementById('c')?.record, null, {timeout: 15000});
      await page.waitForTimeout(1000);
    };
    const section = async (label, group) => {
      const got = await state(page);
      if (got.groups.includes(group)) return;
      const back = shown(page.locator('[data-action="phone-back"]'));
      if (await back.count()) await press(page.locator('[data-action="phone-back"]'));
      await press(page.getByText(label, {exact: true}));
      const turned = await until((one) => one.groups.includes(group));
      want(turned.groups.includes(group), `the section «${label}» opens`, turned);
    };
    const edit = (group) => press(page.locator(`[data-group="${group}"] [data-action="edit"]`));
    // The caret goes to the end of the field by its own selection: «End» does not
    // move it on macOS, and a press puts it where the middle of the field is, which
    // is inside the text when the field is narrow.
    const write = async (group) => {
      await press(page.locator(`[data-group="${group}"] :is(input, textarea)`));
      await shown(page.locator(`[data-group="${group}"] :is(input, textarea)`)).evaluate((node) => node.setSelectionRange(node.value.length, node.value.length));
      await page.keyboard.type(DRAFT);
    };
    const type = async (group) => {
      await edit(group);
      await until((one) => one.editing.includes(group) && one.value !== null);
      await write(group);
    };
    const asked = (got, where) => {
      want(got.ask?.in === where && got.ask?.text === 'Сохранить изменения?' && got.ask?.answers === 'Сохранить|Отмена', `the question, in ${where}`, got);
      want(got.ask?.seen === true, 'the question is in the window', got);
    };
    const answer = (name) => press(page.locator(`:is([data-switching], [data-leaving]) [data-action$="-${name}"]`));
    try {
      await open();
      at = 'other section';
      await section('Состав', 'delivery');
      await type('delivery');
      const away = async () => {
        await section('Расчёт', 'payment');
        await edit('payment');
        const got = await until((one) => one.ask);
        asked(got, 'delivery');
        want(got.focus === 'switch-save' && got.saves.length === 0, 'the focus on Save, nothing sent', got);
      };
      await away();
      await page.keyboard.press('Escape');
      let got = await until((one) => !one.ask);
      want(!got.ask && got.editing.join() === 'delivery' && got.value?.endsWith(DRAFT) && got.saves.length === 0, 'Esc stays with the text', got);
      want(got.focus === 'save', 'the focus on Save of the group', got);
      await away();
      await answer('cancel');
      got = await until((one) => one.editing.includes('payment'));
      want(got.editing.join() === 'payment' && got.saves.length === 0, '«Отмена» opens the group asked for, on screen', got);
      await write('payment');
      await section('Состав', 'delivery');
      got = await state(page);
      want(!got.text.includes('ЧЕРНОВИК'), 'what was dropped is not read', got);
      await edit('delivery');
      asked(await until((one) => one.ask), 'payment');
      await answer('save');
      got = await until((one) => one.editing.includes('delivery'));
      want(got.editing.join() === 'delivery' && got.saves.length === 1 && got.saves[0].method === `Картой${DRAFT}`, '«Сохранить» saves once and opens the group asked for', got);

      at = 'arranging';
      const arrange = async () => {
        await press(page.locator('[data-action="menu"]'));
        await press(page.locator('.sf-context-menu-item').filter({hasText: 'Настроить вид'}));
        got = await until((one) => one.ask);
        asked(got, 'foot');
        want(!got.arranging && got.focus === 'leave-save', 'not arranging yet, the focus on Save', got);
      };
      await open();
      await section('Состав', 'delivery');
      await type('delivery');
      await arrange();
      await page.keyboard.press('Escape');
      got = await until((one) => !one.ask);
      want(!got.ask && !got.arranging && got.editing.join() === 'delivery' && got.value?.endsWith(DRAFT), 'Esc stays with the text', got);
      await arrange();
      await answer('cancel');
      got = await until((one) => one.arranging);
      want(got.arranging && !got.ask && got.saves.length === 0, '«Отмена» drops and arranges', got);
      await open();
      await section('Состав', 'delivery');
      await type('delivery');
      await arrange();
      await answer('save');
      got = await until((one) => one.arranging);
      want(got.arranging && !got.ask && got.saves.length === 1 && got.saves[0].address?.endsWith(DRAFT), '«Сохранить» saves once and arranges', got);

      // The side panel is drawn outside #c, so the card's own buttons are looked for in the page.
      const record = page.locator(':is([data-action="save"], [data-action="create"])').filter({visible: true});
      const configure = async () => {
        await press(page.locator('[data-action="menu"]'));
        await press(page.locator('.sf-context-menu-item').filter({hasText: 'Настроить вид'}));
      };
      for (const mode of ['edit', 'create']) for (const exit of ['done-configuring', 'cancel-configuring']) {
        at = `${mode}, ${exit}`;
        await open(mode);
        for (const entered of [false, true]) {
          await section('Состав', 'delivery');
          if (entered) await write('delivery');
          await configure();
          if (entered) {
            asked(await until((one) => one.ask), 'foot');
            await answer('cancel');
          }
          got = await until((one) => one.arranging);
          want(got.arranging && !got.ask && got.editing.length === 0 && await record.count() === 0, 'arranged, no field to type into and no Save of the record', got);
          await press(page.locator(`[data-action="${exit}"]`));
          got = await until((one) => !one.arranging);
          await section('Состав', 'delivery');
          got = await until((one) => one.editing.includes('delivery'));
          want(!got.arranging && got.editing.includes('delivery') && await record.count() > 0, 'left, the groups are open again with the Save of the record', got);
          want(got.value === 'Москва, Тверская 1' && got.saves.length === 0, 'only what was dropped is gone, nothing sent', got);
          want(await page.locator('[data-action="menu"]').filter({visible: true}).count() > 0, '«⋯» is there again', got);
        }
      }
      at = 'another view';
      const views = () => page.evaluate(() => ({asked: window.__views, shown: document.getElementById('c').viewProfile}));
      const choose = async () => {
        await press(page.locator('sf-profile-picker[data-action="view-profile"] button'));
        await press(page.getByText('Краткий', {exact: true}));
        got = await until((one) => one.ask);
        asked(got, 'foot');
        const view = await views();
        want(view.asked.length === 0 && view.shown === 'full' && got.focus === 'leave-save', 'the view is not changed yet, the focus on Save', {got, view});
      };
      for (const said of ['cancel', 'save']) {
        await open('views');
        await section('Состав', 'delivery');
        await type('delivery');
        await choose();
        await page.keyboard.press('Escape');
        got = await until((one) => !one.ask);
        want(!got.ask && got.value?.endsWith(DRAFT) && (await views()).asked.length === 0, 'Esc stays with the text', got);
        await choose();
        await answer(said);
        await page.waitForFunction(() => document.getElementById('c').viewProfile === 'short', null, {timeout: 8000}).catch(() => null);
        got = await until((one) => !one.ask);
        const view = await views();
        want(view.asked.join() === 'short' && view.shown === 'short' && got.editing.length === 0, 'the view chosen is open', {got, view});
        want(got.saves.length === (said === 'save' ? 1 : 0), `«${said}» ${said === 'save' ? 'saves once' : 'sends nothing'}`, got);
      }
      at = 'a file on its way';
      const files = page.locator('[data-group="delivery"] input[type="file"]').first();
      const pick = async () => {
        await files.setInputFiles({name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('text')});
        await page.waitForFunction(() => window.__uploads.length > 0, null, {timeout: 8000});
      };
      const land = (answer) => page.evaluate((said) => window.__uploads.pop().done(said), answer);
      const save = page.locator('[data-group="delivery"] [data-action="save"]');
      const busy = () => shown(save).evaluate((node) => node.getAttribute('aria-busy') === 'true');
      for (const lands of [true, false]) {
        await open('file');
        await section('Состав', 'delivery');
        await edit('delivery');
        await until((one) => one.editing.includes('delivery'));
        await shown(page.locator('[data-field="address"] input')).fill('Новый адрес');
        await pick();
        await press(save);
        await page.waitForTimeout(400);
        got = await state(page);
        want(got.saves.length === 0 && await busy(), 'nothing is sent, «Сохранить» is busy', got);
        await land(lands ? {answer: 'applied', file: {value: 'f1', label: 'a.txt'}} : {answer: 'refused', reason: 'too_big', message: 'Файл слишком большой'});
        got = await until((one) => (lands ? one.editing.length === 0 : one.saves.length > 0));
        if (lands) want(got.saves.length === 1 && got.saves[0].address === 'Новый адрес' && got.saves[0].doc?.[0]?.value === 'f1', 'sent together, once', got);
        else {
          want(got.saves.length === 0 && got.editing.join() === 'delivery' && !await busy(), 'nothing is sent, the edit stays', got);
          want(await shown(page.locator('[data-field="address"] input')).inputValue() === 'Новый адрес', 'with the text', got);
          want((await page.locator('body').innerText()).includes('Файл слишком большой'), 'and the words of the host', got);
        }
      }
      await open('file');
      await section('Состав', 'delivery');
      await edit('delivery');
      await until((one) => one.editing.includes('delivery'));
      await pick();
      await page.evaluate(() => document.getElementById('c').setAttribute('record-id', 'o2'));
      await page.waitForTimeout(600);
      await land({answer: 'applied', file: {value: 'f1', label: 'a.txt'}});
      await page.waitForTimeout(400);
      want(await page.evaluate(() => document.getElementById('c').changed.size) === 0, 'the file of another record is not among the entries', await state(page));
      await icons();
      want(errors.length === 0, 'console not clean', errors);
    } catch (error) {
      failures.push({...entry, said: `probe error at ${at}: ${error.message.split('\n')[0]}`, errors, got: await state(page).catch(() => null)});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({scenes: results.length, failed: failures.length, observedSlowFonts: slowFonts, failures}, null, 1));
if (failures.length || results.length !== LOADS * 12) process.exitCode = 1;
