#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
//
// A record card with three tabs -- «Обзор» (fields), «Сайты» and «Лицензии»
// (each a related group drawn by sf-view) -- served over HTTP with a model
// host, driven by real clicks (Larena, the update-server cabinet, 2026-12-14):
//
// 1. Switching «Лицензии» -> «Сайты» shows the sites, never a licence, not
//    even while the sites are on their way (the host answers slowly): before
//    1.39.0 the card kept one sf-view for every section and wrote only
//    port-group on it, so «Сайты» listed the licences through the port it was
//    given for them.
// 2. «Показать все» under «Сайты» opens the sites (list.open goes to the port
//    of the group on screen).
// 3. Back from that list, and Back from another page, open the card on the
//    tab the person left: the host keeps the key from
//    sf-view-properties-section (?record_section=) and writes it back as the
//    attribute section (1.39.0).
// 4. Another composer: a bare sf-view whose port-group is written again asks
//    for its port again (sf-view 1.51.1), and its «Показать все» goes to the
//    new group.
// 5. The feed (desk R1, sf-view-properties 1.39.1): a card read as one scroll
//    -- in place without sections-as, and a side panel without it -- opened
//    with section=licences lands on «Лицензии» (its heading at the line, or
//    the scroller at its end with the heading in view) once the related lists
//    drew their rows, and raises no sf-view-properties-section; the person
//    scrolls to another section (a real wheel) and the event says it; Back
//    from another page opens the card on the section left, again without an
//    event nobody asked for (WebKit restores its scroll late; a panel at 768
//    raised «overview»); a list above it that answers 3 s late does not push
//    it off the line.
// 6. A named composer list (desk R2, sf-view 1.51.2): an sf-view with id,
//    preferences-key or collection whose port-group is written again opens
//    the new group on page 1 with no search (the old group's page and search
//    are not carried), the search box empty; Back restores each group's own
//    page.
//
// The page refuses the back-forward cache (Cache-Control: no-store and an
// unload listener), so Back draws the card anew; a page restored from the
// cache is reported, not counted.
//
// Environment (the package gate runs the defaults): PROBE_BROWSERS
// (chromium,firefox,webkit; default chromium), PROBE_WIDTHS (default
// 1440,390), PROBE_THEMES (light,dark; default light), PROBE_LOADS (default
// 1), PROBE_CASES (tabs,feed,composer; default all), PROBE_JSON (a file for
// the full report).
import {createServer} from 'node:http';
import {readFile, writeFile} from 'node:fs/promises';
import {extname, join, resolve} from 'node:path';
import * as playwright from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const BROWSERS = (process.env.PROBE_BROWSERS || 'chromium').split(',').filter(Boolean);
const WIDTHS = (process.env.PROBE_WIDTHS || '1440,390').split(',').map(Number).filter(Boolean);
const LOADS = Number(process.env.PROBE_LOADS || 1);
const THEMES = (process.env.PROBE_THEMES || 'light').split(',').filter(Boolean);
const CASES = (process.env.PROBE_CASES || 'tabs,feed,composer').split(',').filter(Boolean);
const SLOW = 600;
// A busy machine (load 100 to 200) takes more than Playwright's 30 s to load a
// page now and then; the card's own readiness is awaited after it.
const NAV = {timeout: 90000};

const styles = [
  'core/core/css/core.css', 'core/core/css/utility.full.css',
  'component/component/badges/css/badges.css', 'component/component/avatars/css/avatars.css',
  'component/component/reference-link/css/reference-link.css',
  'component/component/inputs/css/inputs.css', 'component/component/tree/css/tree.css',
  'component/component/buttons/css/buttons.css', 'component/component/dropdown/css/dropdown.css',
  'smart/smart/drawer/css/drawer.css', 'smart/smart/popover/css/popover.css',
  'component/component/icon-buttons/css/icon-buttons.css', 'smart/smart/button-copy/css/button-copy.css',
  'smart/smart/empty-state/css/empty-state.css', 'component/component/featured-icon/css/featured-icon.css',
  'component/component/skeleton/css/skeleton.css', 'smart/smart/view-properties/css/view-properties.css',
  'smart/smart/sortable/css/sortable.css', 'smart/smart/view-table/css/view-table.css',
  'smart/smart/resizer/css/resizer.css', 'component/component/pagination/css/pagination.css',
];
const modules = [
  'core/core/js/core.js', 'core/core/js/smart-base.js', 'smart/smart/icon/js/icon.js', 'smart/smart/badge/js/badge.js',
  'smart/smart/avatar/js/avatar.js', 'smart/smart/reference-link/js/reference-link.js',
  'smart/smart/input/js/input.js', 'smart/smart/tree/js/tree.js', 'smart/smart/tree-item/js/tree-item.js',
  'smart/smart/button-icon/js/button-icon.js', 'smart/smart/button/js/button.js',
  'smart/smart/dropdown/js/dropdown.js', 'smart/smart/list-item/js/list-item.js',
  'smart/smart/checkbox/js/checkbox.js', 'smart/smart/spinner/js/spinner.js', 'smart/smart/drawer/js/drawer.js',
  'smart/smart/tag/js/tag.js', 'smart/smart/switch/js/switch.js', 'smart/smart/segmented/js/segmented.js',
  'smart/smart/field-renderers/js/field-renderers.js', 'smart/smart/sortable/js/sortable.js',
  'smart/smart/menu-context/js/menu-context.js', 'smart/smart/tabs/js/tabs.js',
  'smart/smart/pagination/js/pagination.js', 'smart/smart/resizer/js/resizer.js',
  'smart/smart/view-common/js/view-common.js', 'smart/smart/view-table/js/view-table.js',
  'smart/smart/view/js/view.js', 'smart/smart/popover/js/popover.js',
  'smart/smart/button-copy/js/button-copy.js', 'smart/smart/empty-state/js/empty-state.js',
  'smart/smart/view-properties/js/view-properties.js',
];
// Served as a distr (/d/<product>/...), so the Loader finds what it fetches
// beside core.js: the probe output holds <product>/<product>/... (the free
// output's layout, scripts/probe-layout.mjs), the rule product in core/rule.
const PRODUCTS = {core: ['core', 'core'], rule: ['core', 'rule'], component: ['component', 'component'], smart: ['smart', 'smart'], utility: ['utility', 'utility']};
const served = (path) => `/d/${path.split('/').slice(1).join('/')}`;
const head = (theme = 'light') => `<!doctype html><html class="theme-${theme}" lang="ru"><head><meta charset="utf-8">
${styles.map((path) => `<link rel="stylesheet" href="${served(path)}">`).join('\n')}</head>`;
const scripts = () => modules.map((path) => `<script type="module" src="${served(path)}"></script>`).join('\n');

// The model host, shared by the card and the composer page: a list port per
// group (8 rows, so a cap of 5 offers «Показать все»), answered after SLOW ms.
const HOST = `
window.__log = [];
window.__restored = false;
addEventListener('pageshow', (event) => { if (event.persisted) window.__restored = true; });
addEventListener('unload', () => {});
const NAMES = {sites: 'Сайт', licences: 'Лицензия'};
const listPort = (group, record) => ({
  version: '1.6.0', capabilities: [],
  async raise(intent, payload) {
    window.__log.push({intent, group, record, page: payload?.query?.page ?? null, search: payload?.query?.search ?? null});
    if (intent === 'list.open') {
      setTimeout(() => location.assign('/list.html?group=' + group + '&record=' + record), 0);
      return {answer: 'applied'};
    }
    if (intent !== 'query.change') return {answer: 'applied'};
    // ?slow_sites=<ms>: the sites list (above «Лицензии» in the feed) answers that late.
    const late = group === 'sites' && new URLSearchParams(location.search).get('slow_sites');
    await new Promise((done) => setTimeout(done, late ? Number(late) : ${SLOW}));
    const page = Number(payload.query?.page) || 1;
    const per = Number(payload.query?.per_page) || 10;
    const all = Array.from({length: 8}, (_, index) => ({id: group + '-' + index, name: NAMES[group] + ' ' + (index + 1), revision: 'r1', actions: []}));
    const records = all.slice((page - 1) * per, page * per);
    return {answer: 'applied', sequence: payload.sequence, data: {records, total: 8,
      columns: [{key: 'name', label: 'Название', role: 'title', width: 240}],
      echo: {search: payload.query?.search ?? '', filters: {}, sort: [], page, per_page: per}}};
  },
});
document.addEventListener('sf-host-port-request', (event) => {
  const context = event.detail?.context ?? {};
  window.__log.push({intent: 'port-request', owner: context.owner, record: context.record, group: context.group});
  if (event.target.localName === 'sf-view' && context.group) event.detail.component.setHostPort(listPort(context.group, context.record));
});
`;

// The card: tabs (in place, sections-as="tabs"), feed (in place, no
// sections-as: one scroll) or panel (a side panel without sections-as: one
// scroll in the panel).
const CARD_ATTRIBUTES = {tabs: 'full sections-as="tabs"', feed: '', panel: 'panel panel-size="2" hidden'};
const CARD = (mode = 'tabs', theme = 'light', anchorless = false) => `${head(theme)}<body style="margin:0">
${anchorless ? '<style>html, body { overflow-anchor: none; }</style>' : ''}
<script>${HOST}
const SECTIONS = [
  {key: 'overview', label: 'Обзор', groups: [{key: 'about', label: 'Сервер', fields: [{key: 'title', label: 'Название', propertyType: 'string', value: 'Сервер обновлений'}]}]},
  {key: 'sites', label: 'Сайты', groups: [{key: 'sites', label: 'Сайты', kind: 'related', fields: []}]},
  {key: 'licences', label: 'Лицензии', groups: [{key: 'licences', label: 'Лицензии', kind: 'related', fields: []}]},
];
const SECTION_OF = {about: 'overview', sites: 'sites', licences: 'licences'};
const record = (only) => ({record_id: 'r1', collection: 'servers', revision: '1', label: 'Сервер обновлений', actions: [],
  sections: SECTIONS.map((section) => ({...section, groups: section.groups.map((group) => (group.key === only || group.kind === 'related'
    ? group : {...group, fields: [], field_count: group.fields.length}))}))});
window.cardPort = {version: '1.15.0', capabilities: ['group-load'],
  async raise(intent, payload) {
    window.__log.push({intent, group: payload?.group ?? null});
    if (intent === 'group.load') {
      const group = payload.group ?? 'about';
      return {answer: 'applied', record: record(group), group, section: SECTION_OF[group], revision: '1'};
    }
    return {answer: 'unavailable', reason: 'unknown-intent'};
  }};
// The host part Larena builds: the section is kept in the address and written back.
const params = new URLSearchParams(location.search);
document.addEventListener('sf-view-properties-section', (event) => {
  window.__log.push({intent: 'section-event', section: event.detail?.section, at: Math.round(performance.now())});
  const next = new URLSearchParams(location.search);
  next.set('record_section', event.detail.section);
  history.replaceState(history.state, '', location.pathname + '?' + next);
});
document.addEventListener('sf-host-port-request', (event) => {
  if (event.target.id === 'v') event.detail.component.setHostPort(window.cardPort);
});
</script>
<sf-view-properties id="v" collection="servers" aria-label="Сервер" mode="view" ${CARD_ATTRIBUTES[mode]}></sf-view-properties>
<script>
const view = document.getElementById('v');
if (params.get('record_section')) view.setAttribute('section', params.get('record_section'));
view.setAttribute('record-id', params.get('record') || 'r1');
view.removeAttribute('hidden');
</script>
<p><a id="away" href="/other.html">Другая страница</a></p>
${mode === 'feed' ? '<div style="height:1200px" aria-hidden="true"></div>' : ''}
${scripts()}</body></html>`;

const COMPOSER = (theme = 'light') => `${head(theme)}<body style="margin:0"><script>${HOST}</script>
<sf-view id="list" chrome="" row-cap="5" port-owner="dashboard" port-record="r1" port-group="sites">
  <sf-view-table slot="content" toolbar="false"></sf-view-table>
</sf-view>
${scripts()}</body></html>`;

// A named composer list (R2): its own name by id, preferences-key or
// collection, paged by three, with the search box; the group comes from the
// address (?group=), as a composer that draws it from its own state would.
const NAMED = (name, theme = 'light') => `${head(theme)}<body style="margin:0"><script>${HOST}</script>
<sf-view class="named" ${{id: 'id="list"', 'preferences-key': 'preferences-key="related-list"', collection: 'collection="related"'}[name]}
  aria-label="Связанные" port-owner="dashboard" port-record="r1">
  <sf-view-table slot="content" aria-label="Связанные"></sf-view-table>
  <sf-pagination slot="pagination" top="false" page-size="3"></sf-pagination>
</sf-view>
<script>document.querySelector('.named').setAttribute('port-group', new URLSearchParams(location.search).get('group') || 'sites');</script>
${scripts()}</body></html>`;

const PLAIN = (title, id) => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${title}</title></head><body><h1 id="${id}">${title}</h1><script>addEventListener('unload', () => {});</script></body></html>`;

const TYPES = {'.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8'};
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const send = (body, type = 'text/html; charset=utf-8') => {
    response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'});
    response.end(body);
  };
  const theme = url.searchParams.get('theme') === 'dark' ? 'dark' : 'light';
  if (url.pathname === '/card.html') return send(CARD(url.searchParams.get('mode') || 'tabs', theme, url.searchParams.get('anchor') === 'none'));
  if (url.pathname === '/composer.html') return send(COMPOSER(theme));
  if (url.pathname === '/named.html') return send(NAMED(url.searchParams.get('name') || 'id', theme));
  if (url.pathname === '/list.html') return send(PLAIN(`list:${url.searchParams.get('group')}`, 'list'));
  if (url.pathname === '/other.html') return send(PLAIN('other', 'other'));
  if (url.pathname.startsWith('/d/')) {
    const [product, ...rest] = decodeURIComponent(url.pathname.slice(3)).split('/');
    if (!PRODUCTS[product]) { response.writeHead(404); return response.end(); }
    const file = join(out, ...PRODUCTS[product], ...rest);
    if (!file.startsWith(out)) { response.writeHead(403); return response.end(); }
    try {
      const body = await readFile(file);
      response.writeHead(200, {'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Access-Control-Allow-Origin': '*'});
      return response.end(body);
    } catch {
      response.writeHead(404);
      return response.end();
    }
  }
  response.writeHead(404);
  response.end();
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const failures = [];
const runs = [];
const note = (run, detail) => { failures.push({...run, ...detail}); };

// The related rows on screen: table rows wide, list rows on a phone.
const ROWS = 'sf-view.sf-property-view-related tbody tr, sf-view.sf-property-view-related .sf-table-list-item';
// What the card shows: the chosen section, the selected tab's text and the
// related rows on screen.
const card = (page) => page.evaluate((ROWS) => {
  const view = document.getElementById('v');
  const rows = [...document.querySelectorAll(ROWS)]
    .map((row) => row.innerText.trim()).filter(Boolean);
  const tab = [...document.querySelectorAll('[role="tab"][aria-selected="true"]')]
    .map((node) => node.textContent.trim()).filter(Boolean);
  return {section: view?.selectedSection ?? null, tab, rows, restored: window.__restored, url: location.pathname + location.search};
}, ROWS);
const ready = (page) => page.waitForFunction(() => customElements.get('sf-view-properties')
  && document.getElementById('v')?.getAttribute('data-state') === 'ready', null, {timeout: 15000});
const rowsOf = (page, word) => page.waitForFunction(([word, ROWS]) => {
  const rows = [...document.querySelectorAll(ROWS)].map((row) => row.innerText);
  return rows.length > 0 && rows.every((text) => text.includes(word));
}, [word, ROWS], {timeout: 10000}).then(() => true, () => false);
// A real press on the tab named so: the first visible element with that name
// and role tab (sf-tabs draws buttons with role tab).
const pressTab = async (page, name) => {
  const tab = page.getByRole('tab', {name, exact: true}).filter({visible: true}).first();
  await tab.click();
};

const one = async (browserName, browser, width, theme, load) => {
  const run = {browser: browserName, width, theme, load, scenario: 'tabs'};
  const context = await browser.newContext({viewport: {width, height: 900}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const steps = {};
  try {
    await page.goto(`${origin}/card.html?record=r1&theme=${theme}`, NAV);
    await ready(page);
    steps.opened = await card(page);
    if (steps.opened.section !== 'overview') note(run, {case: 'the card opens on «Обзор»', got: steps.opened});

    await pressTab(page, 'Лицензии');
    const licences = await rowsOf(page, 'Лицензия');
    steps.licences = await card(page);
    if (!licences) note(run, {case: '«Лицензии» lists the licences', got: steps.licences});

    // Bug 1: «Сайты» after «Лицензии». Looked at while the sites are on
    // their way, then once they came.
    await pressTab(page, 'Сайты');
    await page.waitForTimeout(SLOW / 3);
    steps.sitesWaiting = await card(page);
    if (steps.sitesWaiting.rows.some((text) => text.includes('Лицензия'))) {
      note(run, {case: '«Сайты» shows no licence while the sites are on their way', got: steps.sitesWaiting});
    }
    const sites = await rowsOf(page, 'Сайт');
    steps.sites = await card(page);
    if (!sites || steps.sites.section !== 'sites') note(run, {case: '«Сайты» after «Лицензии» lists the sites', got: steps.sites});

    // «Показать все» goes to the sites.
    const showAll = page.locator('sf-view.sf-property-view-related [data-show-all]').filter({visible: true}).first();
    await Promise.all([page.waitForURL(/\/list\.html/u, {timeout: 10000}), showAll.click()]);
    steps.list = new URL(page.url()).searchParams.get('group');
    if (steps.list !== 'sites') note(run, {case: '«Показать все» under «Сайты» opens the sites', got: steps.list});

    // Bug 2: Back from the list opens the card on «Сайты».
    await page.goBack(NAV);
    await ready(page);
    await rowsOf(page, 'Сайт');
    steps.backFromList = await card(page);
    if (steps.backFromList.restored) note(run, {case: 'Back drew the card anew (not from the back-forward cache)', got: steps.backFromList});
    if (steps.backFromList.section !== 'sites' || !steps.backFromList.rows.length
      || !steps.backFromList.rows.every((text) => text.includes('Сайт'))) {
      note(run, {case: 'Back from «Показать все» opens «Сайты» with the sites', got: steps.backFromList});
    }

    // Back from another page opens the tab left: «Лицензии» this time.
    await pressTab(page, 'Лицензии');
    await rowsOf(page, 'Лицензия');
    await Promise.all([page.waitForURL(/\/other\.html/u, {timeout: 10000}), page.locator('#away').click()]);
    await page.goBack(NAV);
    await ready(page);
    await rowsOf(page, 'Лицензия');
    steps.backFromOther = await card(page);
    if (steps.backFromOther.section !== 'licences' || !steps.backFromOther.rows.length
      || !steps.backFromOther.rows.every((text) => text.includes('Лицензия'))) {
      note(run, {case: 'Back from another page opens «Лицензии» with the licences', got: steps.backFromOther});
    }
  } catch (error) {
    note(run, {case: 'the run did not finish', message: String(error.message).split('\n')[0], steps});
  }
  if (errors.length) note(run, {case: 'console errors', errors: errors.slice(0, 5)});
  runs.push({...run, steps});
  await context.close();
};

// Another composer: port-group written again on a connected sf-view.
const composer = async (browserName, browser, width, theme) => {
  const run = {browser: browserName, width, theme, load: 'composer', scenario: 'composer'};
  const context = await browser.newContext({viewport: {width, height: 900}});
  const page = await context.newPage();
  const steps = {};
  try {
    await page.goto(`${origin}/composer.html?theme=${theme}`, NAV);
    await page.waitForFunction(() => customElements.get('sf-view') && document.querySelectorAll('#list tbody tr, #list .sf-table-list-item').length > 0, null, {timeout: 15000});
    await page.evaluate(() => document.getElementById('list').setAttribute('port-group', 'licences'));
    const moved = await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll('#list tbody tr, #list .sf-table-list-item')].map((row) => row.innerText);
      return rows.length > 0 && rows.every((text) => text.includes('Лицензия'));
    }, null, {timeout: 6000}).then(() => true, () => false);
    steps.asked = await page.evaluate(() => window.__log.filter((entry) => entry.intent === 'port-request').map((entry) => entry.group));
    if (!moved || steps.asked.join() !== 'sites,licences') note(run, {case: 'a written port-group asks for the port again and lists the new group', got: steps});
    const showAll = page.locator('#list [data-show-all]').filter({visible: true}).first();
    await Promise.all([page.waitForURL(/\/list\.html/u, {timeout: 6000}), showAll.click()]);
    steps.list = new URL(page.url()).searchParams.get('group');
    if (steps.list !== 'licences') note(run, {case: '«Показать все» after a written port-group opens the new group', got: steps.list});
  } catch (error) {
    note(run, {case: 'the composer run did not finish', message: String(error.message).split('\n')[0], steps});
  }
  runs.push({...run, steps});
  await context.close();
};

// ---------- 5. the feed (R1) ----------

// Where the «Лицензии» heading stands: at the line (the scroller's top, under
// the pinned section bar where there is one), or the scroller at its end with
// the heading in view (a short page cannot bring the last heading up).
const feedPlace = (page) => page.evaluate(() => {
  const view = document.getElementById('v');
  const root = view.panel ? view.panelContent?.() : view;
  const heading = root?.querySelector('[data-feed-section="licences"]');
  const panelScroller = view.panel ? (root?.querySelector('.sf-property-view-panel--railed .sf-property-view-frame') ?? root?.querySelector('.sf-property-view-scroll')) : null;
  const scroller = panelScroller ?? document.scrollingElement;
  const page = scroller === document.scrollingElement;
  const top = page ? 0 : scroller.getBoundingClientRect().top;
  const bottom = page ? innerHeight : scroller.getBoundingClientRect().bottom;
  const bar = root?.querySelector('.sf-property-view-feed-bar');
  const barBottom = bar && bar.getBoundingClientRect().height ? bar.getBoundingClientRect().bottom : top;
  const line = Math.max(top, barBottom);
  const at = heading ? Math.round(heading.getBoundingClientRect().top - line) : null;
  const scrolled = page ? scrollY : scroller.scrollTop;
  const most = page ? document.documentElement.scrollHeight - innerHeight : scroller.scrollHeight - scroller.clientHeight;
  const end = scrolled >= most - 2;
  const inView = heading ? heading.getBoundingClientRect().top >= top - 1 && heading.getBoundingClientRect().bottom <= bottom + 1 : false;
  const rows = [...(root?.querySelectorAll('sf-view.sf-property-view-related :is(tbody tr, .sf-table-list-item)') ?? [])].map((row) => row.innerText.trim()).filter(Boolean);
  return {section: view.selectedSection, feed: Boolean(heading), at, end, inView, most: Math.round(most), landed: heading ? (Math.abs(at) <= 4 || (end && inView && at > 0)) : false,
    scrolled: Math.round(scrolled), rows: rows.length, licenceRows: rows.filter((text) => text.includes('Лицензия')).length,
    events: window.__log.filter((entry) => entry.intent === 'section-event').map((entry) => entry.section), restored: window.__restored};
});
// The related lists drew their rows, then a quiet while (WebKit restores its
// scroll about half a second after the card is ready; the card holds a second
// past the page's load).
const settle = async (page) => {
  await page.waitForFunction(() => {
    const view = document.getElementById('v');
    const root = view?.panel ? view.panelContent?.() : view;
    const lists = root ? [...root.querySelectorAll('sf-view.sf-property-view-related')] : [];
    return lists.length > 0 && lists.every((list) => list.getAttribute('data-state') && list.getAttribute('data-state') !== 'loading'
      && list.querySelector('tbody tr, .sf-table-list-item'));
  }, null, {timeout: 15000}).catch(() => {});
  await page.waitForTimeout(2500);
};
// A person's wheel over the scroller, down (or up), until the card says
// another section, at most 12 turns.
const wheelTo = async (page, panel, down, until) => {
  const box = await page.evaluate((panel) => {
    const view = document.getElementById('v');
    const root = panel ? view.panelContent?.() : view;
    const node = panel ? (root?.querySelector('.sf-property-view-panel--railed .sf-property-view-frame') ?? root?.querySelector('.sf-property-view-scroll')) : root?.querySelector('.sf-property-view-feed');
    const rect = node?.getBoundingClientRect();
    return rect ? {x: rect.left + rect.width / 2, y: Math.min(innerHeight - 40, Math.max(40, rect.top + Math.min(rect.height, innerHeight) / 2))} : {x: innerWidth / 2, y: innerHeight / 2};
  }, panel);
  await page.mouse.move(box.x, box.y);
  for (let turn = 0; turn < 12; turn += 1) {
    await page.mouse.wheel(0, down ? 300 : -300);
    await page.waitForTimeout(250);
    if (await page.evaluate((until) => document.getElementById('v').selectedSection === until, until)) break;
  }
  await page.waitForTimeout(400);
};

const feedRun = async (browserName, browser, width, theme, load, mode) => {
  const run = {browser: browserName, width, theme, load, scenario: `feed-${mode}`};
  const context = await browser.newContext({viewport: {width, height: 900}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const steps = {};
  const panel = mode === 'panel';
  // WebKit says «ResizeObserver loop completed with undelivered
  // notifications» on the in-place feed at 1440 (the section column beside
  // it), on 1.26.1 as on this version: reported with the run, not counted.
  const known = /^ResizeObserver loop completed with undelivered notifications/u;
  try {
    // A fresh load asking for «Лицензии».
    await page.goto(`${origin}/card.html?mode=${mode}&theme=${theme}&record_section=licences`, NAV);
    await ready(page);
    await settle(page);
    steps.fresh = await feedPlace(page);
    if (!steps.fresh.feed) note(run, {case: 'the card is read as the feed', got: steps.fresh});
    if (steps.fresh.section !== 'licences' || !steps.fresh.landed) note(run, {case: 'section=licences lands the feed on «Лицензии» once the lists drew', got: steps.fresh});
    if (steps.fresh.events.length) note(run, {case: 'no section event for the section the card opens on', got: steps.fresh});

    // The person scrolls up to another section: the event says it; and
    // down again to «Лицензии»: the host keeps it. Where the whole feed fits
    // (a panel on a phone), nothing scrolls and nothing is said.
    if (steps.fresh.most > 20) {
      await wheelTo(page, panel, false, 'overview');
      steps.wheeledUp = await feedPlace(page);
      if (!steps.wheeledUp.events.length || steps.wheeledUp.events.at(-1) !== steps.wheeledUp.section || steps.wheeledUp.section === 'licences') {
        note(run, {case: 'a person\'s scroll after the landing raises the event', got: steps.wheeledUp});
      }
      await wheelTo(page, panel, true, 'licences');
      steps.wheeledDown = await feedPlace(page);
      if (steps.wheeledDown.section !== 'licences' || steps.wheeledDown.events.at(-1) !== 'licences') {
        note(run, {case: 'the person scrolls back to «Лицензии» and the event says it', got: steps.wheeledDown});
      }
    } else {
      steps.fits = true;
    }
    // Away and Back: the card lands on «Лицензии» again, no event.
    await page.goto(`${origin}/other.html`, NAV);
    await page.goBack(NAV);
    await ready(page);
    await settle(page);
    steps.back = await feedPlace(page);
    if (steps.back.restored) note(run, {case: 'Back drew the card anew (not from the back-forward cache)', got: steps.back});
    if (steps.back.section !== 'licences' || !steps.back.landed || !steps.back.licenceRows) note(run, {case: 'Back lands the feed on «Лицензии» with the licences', got: steps.back});
    if (steps.back.events.length) note(run, {case: 'Back raises no section event (no «overview» nobody asked for)', got: steps.back});
    // The sites list above «Лицензии» answers 3 s late, on a page without
    // scroll anchoring (overflow-anchor: none, as a browser without it): the
    // card keeps landing until the list has answered, so its rows do not push
    // the section down.
    if (mode === 'feed') {
      await page.goto(`${origin}/card.html?mode=${mode}&theme=${theme}&record_section=licences&slow_sites=3000&anchor=none`, NAV);
      await ready(page);
      await settle(page);
      steps.lateList = await feedPlace(page);
      if (steps.lateList.section !== 'licences' || !steps.lateList.landed || steps.lateList.events.length) {
        note(run, {case: 'a list above that answers late does not push «Лицензии» off the line', got: steps.lateList});
      }
    }
  } catch (error) {
    note(run, {case: 'the feed run did not finish', message: String(error.message).split('\n')[0], steps});
  }
  steps.knownConsole = errors.filter((text) => known.test(text));
  const unknown = errors.filter((text) => !known.test(text));
  if (unknown.length) note(run, {case: 'console errors', errors: unknown.slice(0, 5)});
  runs.push({...run, steps});
  await context.close();
};

// ---------- 6. a named composer list (R2) ----------

const NAMED_ROWS = '.named :is(tbody tr, .sf-table-list-item)';
const namedRows = (page, word) => page.waitForFunction(([word, selector]) => {
  const rows = [...document.querySelectorAll(selector)].map((row) => row.innerText);
  return rows.length > 0 && rows.every((text) => text.includes(word));
}, [word, NAMED_ROWS], {timeout: 10000}).then(() => true, () => false);
const namedState = (page) => page.evaluate((selector) => ({
  rows: [...document.querySelectorAll(selector)].map((row) => row.innerText.trim().split('\n')[0]).filter(Boolean),
  asked: window.__log.filter((entry) => entry.intent === 'query.change').map((entry) => `${entry.group}:p${entry.page ?? 1}:${entry.search ?? ''}`),
  box: document.querySelector('.named sf-view-table input[type="search"], .named sf-view-table .sf-table-search input')?.value ?? null,
  key: Object.keys(history.state?.sfView ?? {}),
}), NAMED_ROWS);
const nextPage = async (page) => {
  const next = page.locator('.named sf-pagination button[aria-label="Следующая страница"]').filter({visible: true}).first();
  await next.click();
};

const namedRun = async (browserName, browser, width, theme, name) => {
  const run = {browser: browserName, width, theme, load: name, scenario: `named-${name}`};
  const context = await browser.newContext({viewport: {width, height: 900}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const steps = {};
  try {
    await page.goto(`${origin}/named.html?name=${name}&theme=${theme}&group=sites`, NAV);
    if (!await namedRows(page, 'Сайт')) throw new Error('the sites never drew');
    // A search typed, then page 2 of the sites, then the group written again.
    const search = page.locator('.named sf-view-table input[type="search"], .named sf-view-table .sf-table-search input').filter({visible: true}).first();
    if (await search.count()) {
      await search.click();
      await search.pressSequentially('Сайт', {delay: 20});
      await page.waitForFunction(() => window.__log.some((entry) => entry.intent === 'query.change' && entry.search === 'Сайт'), null, {timeout: 10000});
      await page.waitForTimeout(SLOW + 200);
      await page.locator('body').click({position: {x: 2, y: 2}});
    } else {
      note(run, {case: 'the named list draws its search box'});
    }
    await nextPage(page);
    await page.waitForFunction((selector) => [...document.querySelectorAll(selector)].some((row) => row.innerText.includes('Сайт 4')), NAMED_ROWS, {timeout: 10000});
    steps.sites = await namedState(page);
    // While the new group's rows are on their way, the box already holds
    // the new group's search (none), not the old one's.
    steps.loadingBox = await page.evaluate(async (selector) => {
      window.__log.length = 0;
      document.querySelector('.named').setAttribute('port-group', 'licences');
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return document.querySelector(selector)?.value ?? null;
    }, '.named sf-view-table input[type="search"], .named sf-view-table .sf-table-search input');
    if ((steps.loadingBox ?? '') !== '') note(run, {case: 'while the new group loads, the search box holds no old search', got: steps.loadingBox});
    const moved = await namedRows(page, 'Лицензия');
    await page.waitForTimeout(300);
    steps.licences = await namedState(page);
    if (!moved || steps.licences.asked.some((asked) => !asked.startsWith('licences:p1:')) || !steps.licences.rows.includes('Лицензия 1')) {
      note(run, {case: 'the new group opens on page 1, not the old group\'s page', got: steps});
    }
    if (steps.licences.asked.some((asked) => !asked.endsWith(':')) || (steps.licences.box ?? '') !== '') {
      note(run, {case: 'the new group asks no search and the box is empty', got: steps.licences});
    }
    // Page 2 of the licences; away and Back: the sites come back on their page 2.
    await nextPage(page);
    await page.waitForFunction((selector) => [...document.querySelectorAll(selector)].some((row) => row.innerText.includes('Лицензия 4')), NAMED_ROWS, {timeout: 10000});
    await page.goto(`${origin}/other.html`, NAV);
    await page.goBack(NAV);
    if (!await namedRows(page, 'Сайт')) throw new Error('the sites never drew after Back');
    await page.waitForTimeout(300);
    steps.back = await namedState(page);
    if (!steps.back.asked.length || !steps.back.asked.every((asked) => asked.startsWith('sites:p2:')) || !steps.back.rows.includes('Сайт 4')) {
      note(run, {case: 'Back opens the sites on their own page 2', got: steps.back});
    }
    await page.evaluate(() => {
      window.__log.length = 0;
      document.querySelector('.named').setAttribute('port-group', 'licences');
    });
    await namedRows(page, 'Лицензия');
    await page.waitForTimeout(300);
    steps.backLicences = await namedState(page);
    if (!steps.backLicences.asked.length || !steps.backLicences.asked.every((asked) => asked.startsWith('licences:p2:')) || !steps.backLicences.rows.includes('Лицензия 4')) {
      note(run, {case: 'the licences written again after Back open on their own page 2', got: steps.backLicences});
    }
  } catch (error) {
    note(run, {case: 'the named composer run did not finish', message: String(error.message).split('\n')[0], steps});
  }
  if (errors.length) note(run, {case: 'console errors', errors: errors.slice(0, 5)});
  runs.push({...run, steps});
  await context.close();
};

try {
  for (const name of BROWSERS) {
    const browser = await playwright[name].launch(name === 'chromium' ? {ignoreDefaultArgs: ['--hide-scrollbars']} : {});
    try {
      for (const width of WIDTHS) for (const theme of THEMES) {
        for (let load = 1; load <= LOADS; load += 1) {
          if (CASES.includes('tabs')) await one(name, browser, width, theme, load);
          if (CASES.includes('feed')) for (const mode of ['feed', 'panel']) await feedRun(name, browser, width, theme, load, mode);
        }
        if (CASES.includes('composer')) {
          await composer(name, browser, width, theme);
          for (const named of ['id', 'preferences-key', 'collection']) await namedRun(name, browser, width, theme, named);
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}

const report = {browsers: BROWSERS, widths: WIDTHS, themes: THEMES, loads: LOADS, cases: CASES, runs: runs.length, failed: failures.length, failures, measured: runs};
if (process.env.PROBE_JSON) await writeFile(process.env.PROBE_JSON, `${JSON.stringify(report, null, 1)}\n`);
if (failures.length) {
  console.error(JSON.stringify(failures.slice(0, 12), null, 1));
  process.exit(1);
}
console.log(JSON.stringify({ok: true, runs: runs.length, browsers: BROWSERS, widths: WIDTHS, themes: THEMES, loads: LOADS, cases: CASES}));
