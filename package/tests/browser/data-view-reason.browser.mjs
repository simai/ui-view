// View round 31b, owner decision C460 for a table and a tree: a confirmation
// that asks why (simai.dataview-port 1.17.0 data.confirm.reason) is the C39
// question window, by real presses, on a host that declares 1.17.0, served
// through the Loader:
// - table (a list on a phone): pressing a row's checkbox raises record.set; the host asks to
//   confirm with a required reason; the window is sf-modal size="question"
//   with sf-confirm appearance="window", the host's words on the plate, the
//   field under them and above the answers, the focus on «Отмена»;
// - an empty Save holds the window with «Укажите причину изменения» and sends
//   nothing; a short reason is sent, and while the host answers the same
//   window stays (sf-confirm pending, the field read-only); the host refuses
//   it (reason_invalid): the same window stays, the host's words under the
//   field, what was written kept; a good reason is sent with the digest,
//   trimmed, and the window closes;
// - tree: «Переместить» in the move window raises node.move; the host asks to
//   confirm with an optional reason; the C39 window; an empty answer is
//   sent without a reason and closes it;
// - a delete asking why draws the window red (status danger); «Отмена» sends
//   nothing more and closes it;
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
window.SF_BOOT_CONFIG = {cacheVersion: 'r31b', pluginListVersion: 'r31b', preloader: {enabled: false}, packages: {view: {base: '/distr/smart/'}}};
</script>
<script src="/distr/core/lang/ru.js"></script>
<script src="/distr/core/js/core.js"></script>
<style>html,body{background:var(--sf-surface-page);margin:0}body{padding:16px}</style>
</head><body><main id="root">
<sf-view id="v" aria-label="Поля"><sf-view-table slot="content" id="t" toolbar="false"></sf-view-table></sf-view>
</main>
<script>
(function(){
  window.__log=[]; window.__answered=[];
  var rows=['title','code','status'].map(function(key,position){return {id:key,key:key,label:key.toUpperCase(),hidden:false,position:position,_revision:'s1',editable:['hidden']}});
  var reasonAsk=function(required){return {offered:true,required:required,max_length:200,hint:'Попадёт в историю поля'}};
  var view=document.getElementById('v');
  customElements.whenDefined('sf-view').then(function(){view.setHostPort({version:'1.17.0',capabilities:['inline-edit','tree','tree-move'],
    raise:function(intent,p){p=JSON.parse(JSON.stringify(p||{}));window.__log.push({intent:intent,payload:p});
      var slow=Boolean(p.confirm);
      return new Promise(function(done){setTimeout(function(){var a=answer(intent,p);window.__answered.push({intent:intent,answer:a.answer,reason:a.reason||null});done(a)},slow?700:60)})}})});
  function answer(intent,p){
    if(intent==='query.change')return {answer:'applied',sequence:p.sequence,data:{records:JSON.parse(JSON.stringify(rows)),total:rows.length,
      columns:[{key:'label',label:'Поле',role:'title'},{key:'hidden',label:'Скрыто',property_type:'boolean'}],
      echo:{search:'',filters:{},sort:[],page:1,per_page:25}}};
    if(intent==='record.set'){
      if(!p.confirm)return {answer:'refused',reason:'confirm_required',data:{confirm:{digest:'d1',summary:'Поле пропадёт из карточек трёх разделов.',reason:reasonAsk(true)}}};
      if(!p.reason)return {answer:'refused',reason:'reason_required',message:'Укажите причину изменения'};
      if(String(p.reason).length<10)return {answer:'refused',reason:'reason_invalid',message:'Опишите причину подробнее: не меньше 10 знаков.'};
      var row=rows.find(function(r){return r.id===p.record_id});row[p.key]=p.value;
      return {answer:'applied',data:{records:[JSON.parse(JSON.stringify(row))]}}}
    if(intent==='node.targets')return {answer:'applied',data:{move_targets:{root:true,parents:[{id:'code',label:'CODE'}],reorder:false}}};
    if(intent==='node.move'){
      if(!p.confirm)return {answer:'refused',reason:'confirm_required',data:{confirm:{digest:'m1',summary:'Ветка переедет вместе с двумя вложенными полями.',reason:reasonAsk(false)}}};
      return {answer:'applied'}}
    if(intent==='record.delete'){
      if(!p.confirm)return {answer:'refused',reason:'confirm_required',data:{confirm:{digest:'x1',summary:'Поле удалится вместе со значениями.',reason:reasonAsk(false)}}};
      return {answer:'applied'}}
    return {answer:'applied'}}
})();
</script></body></html>`;

const LOADS = Number(process.env.R31_LOADS) || 1;
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars']});
const failures = [];
const results = [];

const press = async (locator, phone) => {
  await locator.waitFor({state: 'visible', timeout: 8000});
  await locator.scrollIntoViewIfNeeded();
  if (phone) await locator.tap(); else await locator.click();
};
const until = (page, fn, arg) => page.waitForFunction(fn, arg, {timeout: 8000}).catch(() => null);
const DIALOG = '[role="dialog"]';
// What the window is, read where it draws (sf-modal draws its content in a portal).
const windowState = (page) => page.evaluate((dialogSelector) => {
  const modal = document.querySelector('sf-modal.sf-data-view-confirm-window');
  const ask = modal?.querySelector('sf-confirm') ?? document.querySelector('sf-confirm[appearance="window"]');
  const dialogs = [...document.querySelectorAll(dialogSelector)].filter((node) => node.getBoundingClientRect().height > 0);
  const dialog = dialogs.at(-1) ?? null;
  const field = dialog?.querySelector('sf-input-textarea[data-reason="confirm"]') ?? null;
  const area = field?.querySelector('textarea') ?? null;
  // The host's words, wherever sf-confirm draws them on its plate.
  const summary = window.__summary ?? '';
  let words = null;
  if (dialog && summary) {
    const walker = document.createTreeWalker(dialog, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) if (node.textContent.includes(summary)) { words = node.parentElement; break; }
  }
  const answers = [...(dialog?.querySelectorAll('button') ?? [])].filter((button) => /Подтвердить|Отмена/u.test(button.textContent ?? ''));
  const box = (node) => node?.getBoundingClientRect() ?? null;
  const fieldBox = box(field?.querySelector('textarea') ?? field);
  const wordsBox = box(words);
  const answersTop = answers.length ? Math.min(...answers.map((button) => button.getBoundingClientRect().top)) : null;
  return {
    modals: document.querySelectorAll('sf-modal.sf-data-view-confirm-window').length,
    plainModals: document.querySelectorAll('sf-modal.sf-data-view-dialog:not(.sf-data-view-confirm-window)').length,
    mark: modal?.__probeMark ?? null,
    size: modal?.getAttribute('size') ?? null,
    appearance: ask?.getAttribute('appearance') ?? null,
    status: ask?.getAttribute('status') ?? null,
    state: ask?.state ?? null,
    dialog: Boolean(dialog),
    words: words ? summary : '',
    field: Boolean(field),
    required: field?.hasAttribute('required') ?? null,
    readonly: Boolean(field?.hasAttribute('readonly') || area?.readOnly),
    value: area?.value ?? field?.value ?? null,
    error: field?.getAttribute('error-message') ?? '',
    order: Boolean(fieldBox && wordsBox && answersTop !== null && fieldBox.top >= wordsBox.bottom - 1 && fieldBox.bottom <= answersTop + 1),
    focus: document.activeElement?.closest?.('button')?.textContent?.trim() ?? document.activeElement?.tagName ?? null,
  };
}, DIALOG);
const answerButton = (page, text) => page.locator(`${DIALOG} button`).filter({hasText: text, visible: true}).last();
const typeReason = async (page, text, phone) => {
  const area = page.locator(`${DIALOG} sf-input-textarea[data-reason="confirm"] textarea`).filter({visible: true}).last();
  await press(area, phone);
  await area.fill('');
  await page.keyboard.type(text);
};
const raised = (page, intent) => page.evaluate((name) => window.__log.filter((one) => one.intent === name).map((one) => one.payload), intent);

try {
  for (let load = 1; load <= LOADS; load += 1) for (const theme of ['light', 'dark']) for (const dir of ['ltr', 'rtl']) for (const width of [1440, 768, 390]) {
    const phone = width < 768;
    const entry = {width, dir, theme, load};
    const want = (cond, text, got) => { if (!cond) failures.push({...entry, said: text, ...(got === undefined ? {} : {got})}); };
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
      await page.waitForFunction(() => document.querySelector('#t [data-row-id="code"] [data-cell-edit="hidden"] label'), null, {timeout: 15000});
      await page.waitForTimeout(400);

      // Table: the row's checkbox, a required reason.
      await page.evaluate(() => { window.__summary = 'Поле пропадёт из карточек трёх разделов.'; });
      await page.evaluate(() => { window.__notices = []; const own = window.SF?.notify; if (typeof own === 'function' && !own.__probe) { const wrapped = function (options) { window.__notices.push(options?.message ?? options?.text ?? String(options ?? '')); return own.apply(this, arguments); }; wrapped.__probe = true; window.SF.notify = wrapped; } });
      // The checkbox's own box (its host is display:contents): a row of the
      // table at 768 and up, an item of the list on a phone.
      await press(page.locator('#t [data-row-id="code"] [data-cell-edit="hidden"] label').filter({visible: true}).first(), phone);
      await until(page, () => document.querySelector('sf-modal.sf-data-view-confirm-window') && [...document.querySelectorAll('[role="dialog"]')].some((node) => node.querySelector('sf-input-textarea[data-reason="confirm"]')));
      await page.waitForTimeout(400);
      await page.evaluate(() => { const modal = document.querySelector('sf-modal.sf-data-view-confirm-window'); if (modal) modal.__probeMark = 'first'; });
      let state = await windowState(page);
      entry.window = state;
      want(state.modals === 1 && state.plainModals === 0, 'one C39 window, no plain view window', state);
      want(state.size === 'question' && state.appearance === 'window', 'sf-modal size=question + sf-confirm appearance=window', state);
      want(state.words === 'Поле пропадёт из карточек трёх разделов.', 'the host\'s words on the plate', state.words);
      want(state.field && state.required === true && state.order, 'the required field under the words and above the answers', state);
      want(state.focus === 'Отмена', 'the focus on «Отмена»', state.focus);
      want(state.status !== 'danger', 'a change that is not a delete is not red', state.status);

      // Empty: held, nothing sent.
      await press(answerButton(page, 'Подтвердить'), phone);
      await page.waitForTimeout(300);
      state = await windowState(page);
      let sets = await raised(page, 'record.set');
      want(sets.length === 1 && state.mark === 'first' && state.error === 'Укажите причину изменения', 'an empty required reason holds the window, sends nothing', {sets: sets.length, state});

      // Short: pending in the same window, then the host's refusal in it.
      await typeReason(page, '  коротко  ', phone);
      await press(answerButton(page, 'Подтвердить'), phone);
      await page.waitForTimeout(250);
      const waiting = await windowState(page);
      entry.waiting = {state: waiting.state, readonly: waiting.readonly, mark: waiting.mark};
      want(waiting.mark === 'first' && waiting.dialog && waiting.readonly && waiting.state === 'pending', 'while the host answers: the same window, pending, the field read-only', waiting);
      await until(page, () => window.__answered.some((one) => one.reason === 'reason_invalid'));
      await page.waitForTimeout(300);
      state = await windowState(page);
      entry.refused = {mark: state.mark, error: state.error, value: state.value, state: state.state};
      want(state.mark === 'first' && state.modals === 1 && state.plainModals === 0, 'a refusal keeps the same window, no new one', state);
      const notices = await page.evaluate(() => window.__notices.length);
      want(notices === 0, 'the refusal is said under the field only, no notice over the window', notices);
      want(state.error === 'Опишите причину подробнее: не меньше 10 знаков.' && state.value?.trim() === 'коротко' && !state.readonly,
        'the host\'s words under the field, what was written kept, the field writable again', state);
      sets = await raised(page, 'record.set');
      want(sets.at(-1)?.confirm === 'd1' && sets.at(-1)?.reason === 'коротко', 'the reason went trimmed with the digest', sets.at(-1));

      // Good: sent, closed.
      await typeReason(page, '  Поле дублирует код склада  ', phone);
      await press(answerButton(page, 'Подтвердить'), phone);
      await until(page, () => !document.querySelector('sf-modal.sf-data-view-confirm-window'));
      state = await windowState(page);
      sets = await raised(page, 'record.set');
      want(state.modals === 0 && sets.at(-1)?.reason === 'Поле дублирует код склада' && sets.at(-1)?.confirm === 'd1', 'a good reason is sent trimmed and the window closes', {modals: state.modals, last: sets.at(-1)});

      // Tree: the move window, then the C39 window with an optional reason.
      await page.evaluate(() => { window.__summary = 'Ветка переедет вместе с двумя вложенными полями.'; });
      await page.evaluate(() => { window.__move = document.getElementById('v').openMoveDialog({id: 'status', title: 'STATUS'}); });
      await until(page, () => [...document.querySelectorAll('[role="dialog"]')].some((node) => /Переместить/u.test(node.textContent ?? '')));
      await page.waitForTimeout(300);
      // No place is chosen for the person (sf-view 1.54.3).
      await press(page.locator(`${DIALOG} .sf-radio-button`).filter({hasText: 'CODE', visible: true}).first(), phone);
      await press(page.locator(`${DIALOG} button`).filter({hasText: 'Переместить', visible: true}).last(), phone);
      await until(page, () => document.querySelector('sf-modal.sf-data-view-confirm-window'));
      await page.waitForTimeout(400);
      state = await windowState(page);
      entry.tree = {size: state.size, appearance: state.appearance, required: state.required};
      want(state.size === 'question' && state.appearance === 'window' && state.field && state.required === false && state.order
        && state.words === 'Ветка переедет вместе с двумя вложенными полями.', 'tree: the C39 window with an optional reason', state);
      await press(answerButton(page, 'Подтвердить'), phone);
      await page.waitForTimeout(250);
      const treeWaiting = await windowState(page);
      want(treeWaiting.state === 'pending' && treeWaiting.readonly, 'tree: pending, the field read-only while the host answers', treeWaiting);
      const moved = await page.evaluate(() => window.__move);
      const moves = await raised(page, 'node.move');
      want(moved?.answer === 'applied' && moves.at(-1)?.confirm === 'm1' && !('reason' in (moves.at(-1) ?? {})), 'tree: an empty optional reason is not sent; the move is applied', {moved, last: moves.at(-1)});
      await until(page, () => !document.querySelector('sf-modal.sf-data-view-confirm-window'));

      // A delete asking why: red; «Отмена» closes it and sends nothing more.
      await page.evaluate(() => { window.__deleted = document.getElementById('v')._raise('record.delete', {record_ids: ['title']}); });
      await until(page, () => document.querySelector('sf-modal.sf-data-view-confirm-window'));
      await page.waitForTimeout(400);
      state = await windowState(page);
      want(state.status === 'danger', 'a delete is red', state.status);
      await press(answerButton(page, 'Отмена'), phone);
      const deleted = await page.evaluate(() => window.__deleted);
      await until(page, () => !document.querySelector('sf-modal.sf-data-view-confirm-window'));
      const deletes = await raised(page, 'record.delete');
      want(deleted?.reason === 'not-confirmed' && deletes.length === 1, '«Отмена» answers not-confirmed and sends nothing more', {deleted, deletes: deletes.length});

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
console.log(JSON.stringify({probe: 'data-view-reason', result: failures.length ? 'DATA_VIEW_REASON_FAIL' : 'DATA_VIEW_REASON_OK',
  runs: results.length, failures, results}, null, 1));
if (failures.length) process.exit(1);
