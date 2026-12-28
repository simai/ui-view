#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// A field typed in while the page turns the card to another record (sf-view-
// properties 1.47.12). Real typing; the focus stays in the field as the page writes
// record-id. r1 to r2, and r1 to r2 to r1; a host that answers at once and one that
// answers after 80 ms; 1440 and 390 (touch), each three times (LATE_LOADS).
// 1. edit: a card open all at once. «Сохранить» is pressed on the record opened.
//    What has to hold: the field shows that record's own value and the host gets
//    nothing typed before; then a text typed here is saved here, once.
// 2. group: a group being edited. A view is chosen in the picker after. What has to
//    hold: it opens, with no question and nothing sent.
// 3. away: as 1, but the card is taken off the page, given the record and put back.
// Run over 492533d1 (1.47.11) and 1557d88d (1.47.12): 2 and 3 are red on the first and
// green on the second; 1 is green on both, so its repair is proven by the unit test alone.
//
// The record asked for answers after 1.5 s and the one before is drawn meanwhile
// (1.47.13); r1 to r2, at both widths, each LATE_LOADS times. NOT RUN YET.
// 4. slow edit: a card open all at once, the typing goes on during the read; then «Сохранить».
// 5. slow group: «Изменить» is pressed and typed in during the read; then «Сохранить».
// 6. slow save: as 4, «Сохранить» pressed before the answer and after it.
// 7. slow delete: «Удалить» is asked for in the menu during the read.
// 8. collection: a text is typed, the page writes `collection` alone; then «Сохранить».
// 9. both: `collection` and `record-id` written in one go: one read of the two.
//    What has to hold in 4 to 9: the host gets no save and no delete, the card shows the
//    record asked for with no unsaved entry, and a text typed here is saved here, once.
// 10. delete window: «Удалить запись «Заказ r1»?» is open with its reason written, the
//    page turns the card to r2, r2 comes, and the person says «Удалить». What has to
//    hold: nothing is deleted and no window is left; asked for again it names r2 and
//    deletes r2, once. The reason is required, so the host is sent no digest to check.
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

const PAGE = (mode, fast, reason = false) => `<!doctype html>
<html lang="ru" class="theme-light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/distr/core/css/core.css">
<script>
window.sfPath = '/distr/'; window.sfSmartPath = '/distr/';
window.SF_BOOT_CONFIG = {cacheVersion: 'late', pluginListVersion: 'late', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root"><sf-view-properties id="c" aria-label="Заказ" collection="orders" mode="${mode}" record-id="r1"></sf-view-properties></main>
<script>
(function(){
  var values={};var profile='full';
  window.__saves=[];window.__views=[];window.__reads=[];window.__slow=0;
  var held=function(c,id){var key=c+' '+id;if(!(key in values))values[key]=c==='orders'?'Адрес '+id:'Адрес '+id+' '+c;return values[key]};
  var record=function(id,c){return {record_id:id,collection:c,revision:id+'-1',${reason ? 'change_reason:{required:true},' : ''}label:'Заказ '+id,title:'Заказ '+id,actions:['record.edit','record.delete'],
    sections:[{key:'main',label:'Состав',groups:[{key:'delivery',label:'Доставка',columns:1,fields:[{key:'address',label:'Адрес',propertyType:'string',value:held(c,id)}]}]}],
    view:{editable:[],layers:{},profile:profile,profiles:[{id:'full',label:'Полный',shared:true},{id:'short',label:'Краткий',shared:true}]}}};
  var said=function(intent,p){
    if(intent==='view.profile'){window.__views.push(p.profile);profile=p.profile}
    if(intent==='record.load')window.__reads.push(p.collection+' '+p.record_id);
    if(/save|create|delete/.test(intent)){window.__saves.push({intent:intent,record:p.record_id,collection:p.collection,revision:p.revision,values:p.values});for(var k in p.values)values[p.collection+' '+p.record_id]=p.values[k]}
    return {answer:'applied',record:record(p.record_id,p.collection),revision:p.record_id+'-1'}};
  var card=document.getElementById('c');
  customElements.whenDefined('sf-view-properties').then(function(){card.setHostPort({version:'1.23.0',capabilities:${reason ? "['change-reason']" : '[]'},
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));
      if(intent==='record.load'&&window.__slow)return new Promise(function(done){setTimeout(function(){done(said(intent,p))},window.__slow)});
      return ${fast} ? Promise.resolve(said(intent,p)) : new Promise(function(done){setTimeout(function(){done(said(intent,p))},80)})}})});
})();
</script></body></html>`;

const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];
const LOADS = Number(process.env.LATE_LOADS) || 3;
const TYPED = 'Набрано в r1';
const SLOW = ['slow edit', 'slow group', 'slow save', 'slow delete', 'collection', 'both', 'delete window'];
const state = (page) => page.evaluate(() => {
  const card = document.getElementById('c');
  const drawn = (node) => node.getClientRects().length > 0;
  return {record: card.recordId, state: card.getAttribute('data-state'), unsaved: card.unsavedFields, changed: Object.fromEntries(card.changed),
    ask: [...document.querySelectorAll('[data-switching], [data-leaving]')].some(drawn), view: card.viewProfile, views: window.__views, saves: window.__saves, reads: window.__reads, collection: card.collection,
    value: [...card.querySelectorAll('[data-field="address"] :is(input, textarea)')].find(drawn)?.value ?? null, text: card.innerText};
});

// A press where the control stands, whether it takes it or not: until the record
// asked for is here the card takes none, and Playwright's click would wait.
const pressAt = async (page, locator) => {
  const one = locator.filter({visible: true}).first();
  if (!await one.count()) return false;
  const box = await one.evaluate((node) => { const at = (node.querySelector('button') ?? node).getBoundingClientRect(); return {x: at.x + at.width / 2, y: at.y + at.height / 2}; });
  await page.mouse.click(box.x, box.y);
  return true;
};

async function slowly(page, {scene, press, write, want, input}) {
  const save = page.locator('#c [data-action="save"], #c .sf-form-submit');
  const edit = page.locator('#c [data-group="delivery"] [data-action="edit"]');
  const [collection, record] = {collection: ['products', 'r1'], both: ['products', 'r2']}[scene] ?? ['orders', 'r2'];
  if (!['slow group', 'slow delete'].includes(scene)) await write(TYPED);
  await page.evaluate(({scene: at, collection: c, record: id}) => {
    const card = document.getElementById('c');
    window.__reads = [];
    window.__slow = 1500;
    if (at === 'both') card.setAttribute('collection', c);
    if (at !== 'collection') card.setAttribute('record-id', id);
    else card.setAttribute('collection', c);
  }, {scene, collection, record});
  await page.waitForTimeout(200);
  if (scene === 'slow group') {
    await pressAt(page, edit);
    await page.waitForTimeout(300);
    await pressAt(page, input);
  }
  if (scene === 'slow delete') {
    if (await pressAt(page, page.locator('#c [data-action="menu"]'))) {
      await page.waitForTimeout(400);
      await pressAt(page, page.locator('.sf-context-menu-item').filter({hasText: 'Удалить'}));
    }
  } else await page.keyboard.type(' и дальше');
  if (scene === 'slow save') await pressAt(page, save);
  await page.waitForFunction(({c, id}) => { const card = document.getElementById('c'); return card.getAttribute('data-state') === 'ready' && card.record?.record_id === id && card.record?.collection === c; }, {c: collection, id: record}, {timeout: 4000}).catch(() => null);
  await page.waitForTimeout(400);
  const value = record === 'r1' ? 'Адрес r1 products' : collection === 'orders' ? 'Адрес r2' : 'Адрес r2 products';
  let got = await state(page);
  want(got.record === record && got.collection === collection && got.text.length > 0, 'the record asked for is here', got);
  want(got.reads.join() === `${collection} ${record}`, 'one read, of what was written together', got);
  want(got.unsaved === 0 && Object.keys(got.changed).length === 0, 'no unsaved entry in it', got);
  want(!got.text.includes('и дальше') && (got.value === null ? got.text.includes(value) : got.value === value), 'its own value is shown', got);
  await pressAt(page, save);
  await page.waitForTimeout(500);
  got = await state(page);
  want(got.saves.length === 0, 'the host gets nothing of the record before', got);
  const before = got.saves.length;
  if (['slow group', 'slow delete'].includes(scene) && !await input.filter({visible: true}).count()) await press(edit);
  await write('Набрано здесь');
  await press(save);
  await page.waitForTimeout(500);
  got = await state(page);
  const sent = got.saves.slice(before);
  want(sent.length === 1 && sent[0].record === record && sent[0].collection === collection && sent[0].values?.address === 'Набрано здесь', 'what is typed here is saved here, once', got);
}

// The window of a delete stands outside the card and outlives a turn of it.
// sf-modal draws its window beside its own tag, so the window is found by its role.
async function overTheTurn(page, {press, want}) {
  const windows = page.getByRole('dialog').filter({hasText: 'Удалить запись'}).filter({visible: true});
  const yes = windows.locator('button', {hasText: /^\s*Удалить\s*$/u});
  const ask = async (record) => {
    await press(page.locator('#c [data-action="menu"]'));
    await press(page.locator('.sf-context-menu-item').filter({hasText: 'Удалить'}));
    await windows.first().waitFor({state: 'visible', timeout: 8000});
    want(/Удалить запись/u.test(await windows.first().innerText()) && (await windows.first().innerText()).includes(`Заказ ${record}`), `the window asks about ${record}`, await windows.first().innerText());
    await page.locator('sf-input-textarea[data-reason="delete"] textarea').filter({visible: true}).first().fill('Заведён дважды');
  };
  await ask('r1');
  want((await state(page)).saves.length === 0, 'nothing is deleted before the answer');
  await page.evaluate(() => { window.__slow = 600; document.getElementById('c').setAttribute('record-id', 'r2'); });
  await page.waitForFunction(() => { const card = document.getElementById('c'); return card.getAttribute('data-state') === 'ready' && card.record?.record_id === 'r2'; }, null, {timeout: 8000});
  await page.waitForTimeout(700);
  const left = await windows.count();
  // Where the window stands still, its «Удалить» is pressed as a person would.
  if (left) await pressAt(page, yes);
  await page.waitForTimeout(500);
  const got = await state(page);
  want(got.saves.length === 0, 'nothing is deleted', got);
  want(left === 0, 'the window closes with its record', left);
  want(got.record === 'r2' && got.text.includes('Адрес r2'), 'the record asked for is shown', got);
  if (left) return;
  await ask('r2');
  await press(yes);
  await page.waitForTimeout(500);
  const {saves} = await state(page);
  want(saves.length === 1 && saves[0].intent === 'record.delete' && saves[0].record === 'r2' && saves[0].revision === 'r2-1', 'asked for here, it deletes this record, once', saves);
}

try {
  for (let load = 1; load <= LOADS; load += 1) for (const width of [1440, 390]) for (const fast of [false, true]) for (const way of [['r2'], ['r2', 'r1']]) for (const scene of ['edit', 'group', 'away', ...(fast || way.length > 1 ? [] : SLOW)]) {
    const phone = width < 768;
    const entry = {scene, way: `r1 ${way.join(' ')}`, fast, width, load};
    const last = way.at(-1);
    const want = (cond, text, got) => { if (!cond) failures.push({...entry, said: text, got}); };
    const context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, hasTouch: phone, isMobile: phone});
    await context.route('http://probe.test/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: PAGE(['group', 'slow group', 'slow delete', 'delete window'].includes(scene) ? 'auto' : 'edit', fast, scene === 'delete window')});
      const target = file(path);
      if (!target) return route.fulfill({status: 404, body: ''});
      const type = TYPES[extname(target)] ?? 'application/octet-stream';
      return route.fulfill({status: 200, contentType: /^(text|application\/json)/u.test(type) ? `${type}; charset=utf-8` : type, body: readFileSync(target)});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
    const shown = (locator) => locator.filter({visible: true}).first();
    const press = async (locator) => {
      const one = shown(locator);
      await one.waitFor({state: 'visible', timeout: 8000});
      if (phone) await one.tap(); else await one.click();
    };
    const input = page.locator('#c [data-field="address"] :is(input, textarea), #c [data-group="delivery"] :is(input, textarea)');
    const write = async (text) => {
      await press(input);
      await shown(input).evaluate((node) => node.select());
      await page.keyboard.type(text);
    };
    try {
      await page.goto('http://probe.test/');
      await page.waitForFunction(() => customElements.get('sf-input') && document.getElementById('c')?.record, null, {timeout: 15000});
      await page.waitForTimeout(1000);
      if (SLOW.includes(scene)) {
        if (scene === 'delete window') await overTheTurn(page, {press, want});
        else await slowly(page, {scene, press, write, want, input});
        want(errors.length === 0, 'console not clean', errors);
        results.push(entry);
        await context.close();
        continue;
      }
      if (scene === 'group') await press(page.locator('#c [data-group="delivery"] [data-action="edit"]'));
      await write(TYPED);
      const focused = await page.evaluate(() => {
        let active = document.activeElement;
        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
        return active?.value ?? null;
      });
      want(focused === TYPED, 'the focus stands in the field typed in', focused);
      for (const id of way) {
        await page.evaluate(({id, away}) => {
          const card = document.getElementById('c');
          const root = card.parentNode;
          if (away) card.remove();
          card.setAttribute('record-id', id);
          if (away) root.append(card);
        }, {id, away: scene === 'away'});
        // Each record is drawn before the next one is opened.
        await page.waitForFunction((one) => { const card = document.getElementById('c'); return card.getAttribute('data-state') === 'ready' && card.record?.record_id === one; }, id, {timeout: 8000});
        await page.waitForTimeout(300);
      }
      let got = await state(page);
      want(got.record === last && got.unsaved === 0 && Object.keys(got.changed).length === 0, 'no unsaved entry in the record opened', got);
      if (scene === 'group') {
        want(!got.text.includes(TYPED), 'what was typed is not read there', got);
        await press(page.locator('#c sf-profile-picker[data-action="view-profile"] button'));
        await press(page.getByText('Краткий', {exact: true}));
        await page.waitForFunction(() => document.getElementById('c').viewProfile === 'short', null, {timeout: 3000}).catch(() => null);
        await page.waitForTimeout(300);
        got = await state(page);
        want(got.view === 'short' && got.views.join() === 'short' && !got.ask, 'the view chosen opens with no question', got);
        want(got.saves.length === 0, 'nothing is sent', got);
      } else {
        want(got.value === `Адрес ${last}`, 'the field shows the value of the record opened', got);
        const save = page.locator('#c [data-action="save"], #c .sf-form-submit');
        await press(save);
        await page.waitForTimeout(500);
        got = await state(page);
        want(got.saves.length === 0, 'the host gets nothing typed before', got);
        await write('Набрано здесь');
        const before = got.saves.length;
        await press(save);
        await page.waitForTimeout(500);
        got = await state(page);
        const sent = got.saves.slice(before);
        want(sent.length === 1 && sent[0].record === last && sent[0].values?.address === 'Набрано здесь', 'what is typed here is saved here, once', got);
      }
      want(errors.length === 0, 'console not clean', errors);
    } catch (error) {
      failures.push({...entry, said: `probe error: ${error.message.split('\n')[0]}`, errors, got: await state(page).catch(() => null)});
    }
    results.push(entry);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({scenes: results.length, failed: failures.length, failures}, null, 1));
if (failures.length || results.length !== LOADS * 38) process.exitCode = 1;
