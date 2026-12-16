#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// simai.property-view-port 1.24.0 (Larena T-039), measured on the built bytes by
// real clicks and typing: a press of Save or Create is one attempt, 32
// lowercase hex digits, sent on group.save, record.save and record.create. The
// host writes and then loses its answer (it throws a network error once); the
// person presses again and the same attempt reaches the host, which answers it
// with what the first press did -- one write, one record, no conflict with
// itself. A value changed after an error goes as a new attempt; the next save
// after an applied one is a new attempt; a 1.23.0 host gets no attempt at all.
// Each case at 1440 light, 768 light and 390 dark; PROBE_LOADS (default 1)
// repeats every case on a fresh page.
import {resolve, join} from 'node:path';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const styles = [
  'core/core/css/core.css', 'core/core/css/utility.full.css',
  'component/component/badges/css/badges.css', 'component/component/inputs/css/inputs.css',
  'component/component/buttons/css/buttons.css', 'component/component/dropdown/css/dropdown.css',
  'smart/smart/drawer/css/drawer.css', 'component/component/textarea/css/textarea.css',
  'smart/smart/popover/css/popover.css', 'component/component/icon-buttons/css/icon-buttons.css',
  'smart/smart/button-copy/css/button-copy.css', 'smart/smart/empty-state/css/empty-state.css',
  'component/component/featured-icon/css/featured-icon.css', 'component/component/skeleton/css/skeleton.css',
  'smart/smart/view-properties/css/view-properties.css',
].map((p) => join(out, p));
const modules = [
  'core/core/js/core.js', 'core/core/js/smart-base.js', 'smart/smart/icon/js/icon.js', 'smart/smart/badge/js/badge.js',
  'smart/smart/input/js/input.js', 'smart/smart/button-icon/js/button-icon.js', 'smart/smart/button/js/button.js',
  'smart/smart/dropdown/js/dropdown.js', 'smart/smart/list-item/js/list-item.js', 'smart/smart/spinner/js/spinner.js',
  'smart/smart/drawer/js/drawer.js', 'smart/smart/input-textarea/js/input-textarea.js',
  'smart/smart/field-renderers/js/field-renderers.js', 'smart/smart/menu-context/js/menu-context.js',
  'smart/smart/tabs/js/tabs.js', 'smart/smart/popover/js/popover.js', 'smart/smart/button-copy/js/button-copy.js',
  'smart/smart/empty-state/js/empty-state.js', 'smart/smart/view-common/js/view-common.js', 'smart/smart/view-properties/js/view-properties.js',
].map((p) => join(out, p));

const VIEWS = [
  {width: 1440, height: 900, theme: 'light'},
  {width: 768, height: 1024, theme: 'light'},
  {width: 390, height: 844, theme: 'dark'},
];
const LOADS = Math.max(1, Number.parseInt(process.env.PROBE_LOADS ?? '1', 10) || 1);
const HEX = /^[0-9a-f]{32}$/u;

const failures = [];
const note = (detail) => failures.push(detail);
const browser = await chromium.launch({headless: true, channel: process.env.PROBE_CHANNEL || undefined, ignoreDefaultArgs: ['--hide-scrollbars']});

// mode: auto (group.save), edit (record.save), create (record.create).
const open = async ({mode, version, viewport}) => {
  const page = await browser.newPage({viewport: {width: viewport.width, height: viewport.height}});
  const errors = [];
  page.on('pageerror', (error) => {
    if (!/Automatic publicPath/u.test(error.message)) errors.push(error.message);
  });
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setContent(`<!doctype html><html class="theme-${viewport.theme}" lang="ru"><head><meta charset="utf-8"></head><body style="margin:0"><sf-view-properties id="v" collection="clients" mode="${mode}" full></sf-view-properties></body></html>`);
  for (const path of styles) await page.addStyleTag({path}).catch(() => {});
  for (const path of modules) await page.addScriptTag({path, type: 'module'}).catch(() => {});
  await page.waitForFunction(() => customElements.get('sf-view-properties'), null, {timeout: 8000});
  await page.evaluate(({mode, version}) => {
    // The data's owner: one record, its revision, and the answers it gave per
    // attempt (attempt-replay). `lose` makes the next save write and then throw,
    // as an answer lost on the network; `fail` throws before writing.
    window.db = {revision: '8', title: 'Альфа', records: 0, writes: 0, replays: {}, lose: false, fail: false};
    window.asked = [];
    const record = (empty) => ({record_id: empty ? null : 'client-1', collection: 'clients', revision: empty ? null : window.db.revision,
      label: 'Клиент', actions: empty ? [] : ['record.edit'],
      sections: [{key: 'main', label: 'Основное', groups: [{key: 'about', label: 'О клиенте', fields: [
        {key: 'title', label: 'Название', propertyType: 'string', value: empty ? null : window.db.title}]}]}]});
    window.host = {
      version, capabilities: ['attempt-replay'],
      async raise(intent, payload) {
        if (intent === 'record.load') return {answer: 'applied', record: record(payload?.mode === 'create')};
        if (!['group.save', 'record.save', 'record.create'].includes(intent)) return {answer: 'unavailable', reason: 'unknown-intent'};
        window.asked.push({intent, attempt: Object.hasOwn(payload, 'attempt') ? payload.attempt : '(none)',
          revision: payload.revision ?? null, title: payload.values?.title ?? null});
        const db = window.db;
        if (db.fail) {
          db.fail = false;
          throw new TypeError('Failed to fetch');
        }
        // attempt-replay: a repeated attempt answers what the first one did.
        if (payload.attempt && db.replays[payload.attempt]) return db.replays[payload.attempt];
        let answer;
        if (intent === 'record.create') {
          db.records += 1;
          db.title = payload.values.title;
          answer = {answer: 'applied', record_id: 'client-1', record: record(false)};
        } else {
          if (String(payload.revision) !== db.revision) {
            return {answer: 'refused', reason: 'revision_moved', revision: db.revision, message: 'Запись уже изменена'};
          }
          db.revision = String(Number(db.revision) + 1);
          db.title = payload.values.title ?? db.title;
          answer = {answer: 'applied', record: record(false), revision: db.revision};
        }
        db.writes += 1;
        if (payload.attempt) db.replays[payload.attempt] = answer;
        if (db.lose) {
          db.lose = false;
          throw new TypeError('Failed to fetch');
        }
        return answer;
      },
    };
    const view = document.getElementById('v');
    view.setHostPort(window.host);
    if (mode !== 'create') view.setAttribute('record-id', 'client-1');
  }, {mode, version});
  await page.waitForFunction(() => document.querySelector('#v .sf-property-view-field[data-field="title"]'), null, {timeout: 8000});
  await page.waitForTimeout(300);
  return {page, errors};
};

const look = (page) => page.evaluate(() => {
  const view = document.getElementById('v');
  const input = view.querySelector('.sf-property-view-field[data-field="title"] input');
  return {
    asked: window.asked.splice(0),
    db: {revision: window.db.revision, title: window.db.title, records: window.db.records, writes: window.db.writes},
    input: input ? input.value : null,
    mode: view.getAttribute('mode'),
    state: view.getAttribute('data-state'),
    alert: [...view.querySelectorAll('.sf-property-view-conflict[role="alert"]')].map((node) => node.textContent.trim()),
  };
});

const type = async (page, text) => {
  const input = page.locator('#v .sf-property-view-field[data-field="title"] input');
  await input.click();
  await input.fill('');
  await page.keyboard.type(text);
};
const press = async (page) => {
  await page.locator('#v [data-action="save"], #v [data-action="create"]').first().click();
  await page.waitForTimeout(500);
};
// False when the record offers no edit (a mutant, a created record not shown):
// the case is noted rather than the probe stopped by a timeout.
const startEdit = async (page, mode) => {
  if (mode !== 'auto') return true;
  const edit = page.locator('#v [data-action="edit"]').first();
  if (!await edit.waitFor({timeout: 4000}).then(() => true, () => false)) return false;
  await edit.click();
  await page.waitForTimeout(200);
  return true;
};

const intentOf = {auto: 'group.save', edit: 'record.save', create: 'record.create'};

const run = async ({mode, viewport, load}) => {
  const label = `${intentOf[mode]} at ${viewport.width} ${viewport.theme}, load ${load}`;
  const {page, errors} = await open({mode, version: '1.24.0', viewport});
  const result = {label};
  // 1. A press whose answer is lost: the host wrote, then threw.
  if (!await startEdit(page, mode)) note({case: `${label}: the record offers its edit`});
  await type(page, 'Бета');
  await page.evaluate(() => { window.db.lose = true; });
  await press(page);
  const lost = await look(page);
  result.lost = lost;
  const first = lost.asked[0]?.attempt;
  if (lost.asked.length !== 1 || lost.asked[0].intent !== intentOf[mode] || !HEX.test(first ?? '') || lost.db.writes !== 1) {
    note({case: `${label}: the first press carries a 32-hex attempt and the host writes once`, got: lost});
  }
  // 2. Pressed again with the same values: the same attempt, answered by the replay.
  await press(page);
  const again = await look(page);
  result.again = again;
  if (again.asked.length !== 1 || again.asked[0].attempt !== first || again.db.writes !== 1
      || (mode === 'create' ? again.db.records !== 1 : again.db.revision !== '9') || again.alert.length) {
    note({case: `${label}: pressed again after a lost answer, the same attempt reaches the host and nothing is written twice`, got: again, first});
  }
  if (mode === 'create') {
    // The created record is shown as any record: read in auto, with its edit
    // (1.40.0: the mode is set before record-id, so the read is not a create's).
    const shown = await page.waitForFunction(() => document.querySelector('#v [data-action="edit"]'), null, {timeout: 4000}).then(() => true, () => false);
    const held = await page.evaluate(() => ({mode: document.getElementById('v').getAttribute('mode'), id: document.getElementById('v').record?.record_id ?? null}));
    if (!shown || held.mode !== 'auto' || held.id !== 'client-1') note({case: `${label}: the created record is shown with its edit`, got: {again, held, shown}});
  }
  // 3. After the applied answer the next save is a new attempt; a network error
  //    before the write keeps it; a changed value makes a new one.
  if (mode === 'create') await page.evaluate(() => { window.asked.length = 0; });
  if (!await startEdit(page, mode === 'create' ? 'auto' : mode)) {
    note({case: `${label}: the record offers its edit after the save`, got: await look(page)});
    if (errors.length) note({case: `${label}: console clean`, got: errors});
    await page.close();
    return result;
  }
  await type(page, 'Гамма');
  await page.evaluate(() => { window.db.fail = true; });
  await press(page);
  const failed = await look(page);
  result.failed = failed;
  const third = failed.asked[0]?.attempt;
  if (failed.asked.length !== 1 || !HEX.test(third ?? '') || third === first) {
    note({case: `${label}: the save after an applied one is a new attempt`, got: failed, first});
  }
  await type(page, 'Дельта');
  await press(page);
  const changed = await look(page);
  result.changed = changed;
  const fourth = changed.asked[0]?.attempt;
  if (changed.asked.length !== 1 || !HEX.test(fourth ?? '') || fourth === third || changed.db.title !== 'Дельта') {
    note({case: `${label}: a value changed after an error is a new attempt, and it is applied`, got: changed, third});
  }
  if (errors.length) note({case: `${label}: console clean`, got: errors});
  await page.close();
  return result;
};

// A host on 1.23.0 gets no attempt: its payloads are closed.
const legacy = async ({mode, viewport}) => {
  const {page, errors} = await open({mode, version: '1.23.0', viewport});
  if (!await startEdit(page, mode)) note({case: `${intentOf[mode]} on a 1.23.0 host: the record offers its edit`});
  await type(page, 'Бета');
  await press(page);
  const got = await look(page);
  if (got.asked.length !== 1 || got.asked[0].attempt !== '(none)' || got.db.writes !== 1) {
    note({case: `${intentOf[mode]} on a 1.23.0 host carries no attempt`, got});
  }
  if (errors.length) note({case: `${intentOf[mode]} on a 1.23.0 host: console clean`, got: errors});
  await page.close();
  return got;
};

const results = [];
try {
  for (let load = 1; load <= LOADS; load += 1) {
    for (const viewport of VIEWS) {
      for (const mode of ['auto', 'edit', 'create']) results.push(await run({mode, viewport, load}));
    }
  }
  for (const mode of ['auto', 'edit', 'create']) results.push({legacy: mode, got: await legacy({mode, viewport: VIEWS[0]})});
} finally {
  await browser.close();
}

if (process.env.PROBE_DUMP) console.log(JSON.stringify(results, null, 2));
if (failures.length) {
  console.error(JSON.stringify(failures, null, 2));
  process.exit(1);
}
console.log(`PROPERTY_VIEW_SAVE_ATTEMPT_OK ${results.length} runs, ${LOADS} load(s)`);
