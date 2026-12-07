#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output [--theme light|dark]
// Owner decision C459 (2026-12-06, study control/studies/2026-12-05-view-tabs-action in
// ui-control, the prototype's variant «В»): a record's own action -- «Добавить язык» of a
// site page whose languages are sections of its card -- stands in the card's head, not in
// the row of section tabs, because the head is the one place whatever the sections are
// drawn as: tabs on top, a column on the left, a list on a phone; left to right and right
// to left. The host puts its own sf-button-icon in the slot "actions" at the head's step
// (size 1/2 in a panel, C461 amending C205 (2); in place the card's own size, as its «⋯») and opens its
// own sf-menu-context from it; nothing new in the component. This probe holds that place, by real presses:
// - sections as tabs (1440) and as a column on the left (1440), a phone (390), and a
//   card in place on a page (1440, no panel); left to right and right to left; light and
//   dark;
// - the host's button stands in the head (the title row in a panel, the head's actions in
//   place), before the star in reading order, as tall as the close (C205 (2): no head
//   button taller than the close), centred on the close, and as far from the star as the
//   star is from the «⋯» (one group); in place (no close, no star in this record) as tall
//   as the card's «⋯» and centred on it; in every scene the gap to the next button (the star
//   in a panel, the «⋯» in place) is the head's group gap --sf-space-1/3 (C105 H5; round 30b:
//   in place it stood 12, gap-1);
// - a press opens the host's menu under it, Escape closes it and gives the focus back to
//   the button; a press on «Deutsch» adds the section, the host reads the record again and
//   selects it: the section is drawn, and the button is the same node, still in the head,
//   still opening the menu (the host's listeners survive the render);
// - the console is clean.
import {resolve, join} from 'node:path';
import {existsSync} from 'node:fs';
import {chromium} from 'playwright';

if (!process.argv[2]) throw new Error('Build output root is required');
const out = resolve(process.argv[2]);
const themeAt = process.argv.indexOf('--theme');
const themes = themeAt === -1 ? ['light', 'dark'] : [process.argv[themeAt + 1]];
const styles = [
  'core/core/css/core.css', 'core/core/css/utility.full.css',
  'component/component/badges/css/badges.css', 'component/component/avatars/css/avatars.css',
  'component/component/reference-link/css/reference-link.css',
  'component/component/inputs/css/inputs.css', 'component/component/buttons/css/buttons.css',
  'component/component/icon-buttons/css/icon-buttons.css', 'component/component/close/css/close.css',
  'component/component/icons/css/icons.css', 'component/component/menu/css/menu.css',
  'component/component/dropdown/css/dropdown.css', 'component/component/tags/css/tags.css',
  'component/component/skeleton/css/skeleton.css', 'component/component/tabs/css/tabs.css',
  'smart/smart/drawer/css/drawer.css', 'smart/smart/popover/css/popover.css',
  'smart/smart/empty-state/css/empty-state.css', 'component/component/context-menu/css/context-menu.css',
  'smart/smart/view-properties/css/view-properties.css',
].map((p) => join(out, p));
const modules = [
  'core/core/js/core.js', 'core/core/js/smart-base.js', 'smart/smart/icon/js/icon.js', 'smart/smart/badge/js/badge.js',
  'smart/smart/avatar/js/avatar.js', 'smart/smart/reference-link/js/reference-link.js',
  'smart/smart/input/js/input.js', 'smart/smart/button-icon/js/button-icon.js', 'smart/smart/button/js/button.js',
  'smart/smart/button-close/js/button-close.js', 'smart/smart/button-copy/js/button-copy.js',
  'smart/smart/list-item/js/list-item.js', 'smart/smart/spinner/js/spinner.js',
  'smart/smart/drawer/js/drawer.js', 'smart/smart/tag/js/tag.js', 'smart/smart/tabs/js/tabs.js',
  // The column of sections on the left is the vertical sf-tabs, drawn as the Framework's menu.
  'smart/smart/menu/js/menu.js',
  'smart/smart/field-renderers/js/field-renderers.js', 'smart/smart/menu-context/js/menu-context.js',
  'smart/smart/popover/js/popover.js', 'smart/smart/empty-state/js/empty-state.js',
  'smart/smart/view-common/js/view-common.js', 'smart/smart/view-properties/js/view-properties.js',
].map((p) => join(out, p));
const absent = [...styles, ...modules].filter((path) => !existsSync(path));
if (absent.length) {
  console.error(JSON.stringify({missingAssets: absent, root: out}, null, 2));
  throw new Error(`${absent.length} build asset(s) not found under ${out}`);
}

const SCENES = [
  {name: 'tabs', width: 1440, panel: true, sectionsAs: 'tabs'},
  {name: 'column', width: 1440, panel: true, sectionsAs: 'list'},
  {name: 'phone', width: 390, panel: true, sectionsAs: 'tabs'},
  {name: 'in-place', width: 1440, panel: false, sectionsAs: 'tabs'},
  {name: 'in-place', width: 768, panel: false, sectionsAs: 'tabs'},
  {name: 'in-place', width: 390, panel: false, sectionsAs: 'tabs'},
];

const failures = [];
const results = [];
const browser = await chromium.launch();
try {
  for (const theme of themes) for (const dir of ['ltr', 'rtl']) for (const scene of SCENES) {
    const tag = `${scene.name} ${scene.width} ${dir} ${theme}`;
    const fail = (check, got) => failures.push({scene: tag, check, got});
    const page = await browser.newPage({viewport: {width: scene.width, height: 900}});
    const errors = [];
    page.on('pageerror', (error) => { if (!/publicPath/u.test(error.message)) errors.push(`pageerror: ${error.message}`); });
    page.on('console', (message) => { if (message.type() === 'error') errors.push(`error: ${message.text()}`); });
    await page.setContent(`<!doctype html><html class="theme-${theme}" lang="ru" dir="${dir}"><head><meta charset="utf-8"></head><body style="margin:0;padding:24px"><p>Страницы</p></body></html>`);
    for (const style of styles) await page.addStyleTag({path: style});
    {
      const ruFile = modules.find((one) => one.endsWith('core/js/core.js'))?.replace(/js\/core\.js$/u, 'lang/ru.js');
      if (ruFile && existsSync(ruFile)) await page.addScriptTag({path: ruFile});
    }
    for (const module of modules) await page.addScriptTag({path: module, type: 'module'});
    await page.waitForFunction(() => Boolean(customElements.get('sf-view-properties') && customElements.get('sf-menu-context')
      && customElements.get('sf-button-icon')), null, {timeout: 10000});

    // The host: a site page whose languages are sections of its card (as Larena draws them),
    // its own button in the head and its own menu of the languages the page lacks.
    await page.evaluate(({panel, sectionsAs}) => {
      const languages = ['en'];
      const names = {en: 'English', de: 'Deutsch', fr: 'Français'};
      const field = (key, label, value) => ({key, label, propertyType: 'string', value});
      const record = () => ({record_id: 'p101', collection: 'site.pages', revision: String(languages.length), label: 'О компании',
        title: 'О компании', view: {head: {subtitle: ['slug']}},
        sections: [
          {key: 'main', label: 'Основное', groups: [{key: 'page', label: 'Страница', fields: [field('title', 'Заголовок', 'О компании'), field('slug', 'Адрес', '/about')]}]},
          {key: 'seo', label: 'SEO', groups: [{key: 'meta', label: 'Метаданные', fields: [field('meta', 'Заголовок для поиска', 'О компании')]}]},
          ...languages.map((code) => ({key: `language_${code}`, label: names[code], groups: [{key: `l_${code}`, label: names[code], fields: [field(`title__${code}`, 'Заголовок', names[code])]}]})),
        ]});
      const card = document.createElement('sf-view-properties');
      card.id = 'card';
      const attrs = [['record-id', 'p101'], ['collection', 'site.pages'], ['aria-label', 'Карточка страницы'], ['sections-as', sectionsAs]];
      if (panel) attrs.push(['panel', ''], ['panel-size', '2'], ['panel-label', 'О компании']);
      for (const [name, value] of attrs) card.setAttribute(name, value);
      const action = document.createElement('sf-button-icon');
      action.id = 'add-language';
      // The head's step: 1/2 in a panel (C461, as the star, the «⋯» and the close); in place
      // the card's own size, none when the card has none, as its «⋯» beside it.
      if (panel) action.setAttribute('size', '1/2');
      for (const [name, value] of [['slot', 'actions'], ['appearance', 'ghost'], ['scheme', 'on-surface'],
        ['icon', 'translate'], ['aria-label', 'Добавить язык'], ['title', 'Добавить язык'], ['aria-haspopup', 'menu'], ['aria-expanded', 'false']]) {
        action.setAttribute(name, value);
      }
      card.append(action);
      // A host item of the «⋯» (slot menu), as the study's page has: the «⋯» stands in the head in
      // every scene, so the host's button is measured against the card's own buttons in place too.
      const site = document.createElement('a');
      site.slot = 'menu';
      site.href = '#site';
      site.textContent = 'Открыть на сайте';
      card.append(site);
      if (!panel) {
        const region = document.createElement('div');
        region.style.cssText = 'block-size: 40rem; display: flex; flex-direction: column';
        region.append(card);
        document.body.append(region);
      } else {
        document.body.append(card);
      }
      const menu = document.createElement('sf-menu-context');
      menu.id = 'languages';
      menu.setAttribute('popup', '');
      menu.setAttribute('aria-label', 'Добавить язык');
      document.body.append(menu);
      window.__presses = 0;
      action.addEventListener('click', () => {
        window.__presses += 1;
        menu.entries = ['de', 'fr'].filter((code) => !languages.includes(code)).map((code) => ({id: code, text: names[code], lang: code}));
        action.setAttribute('aria-expanded', 'true');
        menu.openFor(action.querySelector('button') ?? action, {side: 'block-end', align: 'end'});
      });
      const closed = () => action.setAttribute('aria-expanded', 'false');
      menu.addEventListener('sf-menu-context-close', closed);
      menu.addEventListener('sf-menu-context-closed', closed);
      menu.addEventListener('sf-menu-context-select', async (event) => {
        const code = event.detail?.id;
        if (!code || languages.includes(code)) return;
        languages.push(code);
        await card.load?.('requested');
        card.selectSection?.(`language_${code}`);
        window.__added = code;
      });
      window.__action = action;
      card.setHostPort({version: '1.7.0', capabilities: ['record-open'], async raise(intent) {
        await new Promise((done) => setTimeout(done, 40));
        return intent === 'record.load' ? {answer: 'applied', record: record()} : {answer: 'applied'};
      }});
    }, scene);
    await page.waitForFunction(() => {
      const button = window.__action?.querySelector('button');
      return Boolean(button && button.getClientRects().length && document.querySelector('[data-action="close"], [data-action="menu"], [data-action="favourite"]'));
    }, null, {timeout: 10000}).catch(() => {});
    await page.waitForTimeout(900);

    const measure = () => page.evaluate(() => {
      const box = (node) => (node && node.getClientRects().length ? node.getBoundingClientRect() : null);
      const native = (host) => host?.querySelector(':scope > button, :scope > a') ?? host;
      const action = window.__action;
      const head = action.closest('.sf-property-view-head, .sf-property-view-title-row, .sf-property-view-head-line-end, .sf-property-view-actions');
      const scope = action.closest('.sf-property-view-title-row, .sf-property-view-head-line-end, .sf-property-view-actions') ?? action.parentElement;
      const star = scope?.querySelector('[data-action="favourite"]');
      const more = scope?.querySelector('[data-action="menu"]');
      // The reference of the head's step: the close in a panel; in place (no close) the «⋯».
      const close = scope?.querySelector('[data-action="close"]') ?? more;
      const b = box(native(action));
      const s = box(native(star));
      const m = box(native(more));
      const c = box(native(close));
      const rtl = getComputedStyle(scope ?? action).direction === 'rtl';
      const gap = (first, second) => (first && second ? Math.round(rtl ? first.left - second.right : second.left - first.right) : null);
      // The head's group gap (C105 H5): --sf-space-1/3 where the head stands.
      const ruler = document.createElement('div');
      ruler.style.cssText = 'position: absolute; inline-size: var(--sf-space-1\\/3); block-size: 0';
      (scope ?? document.body).append(ruler);
      const groupGap = Math.round(ruler.getBoundingClientRect().width);
      ruler.remove();
      // The button after the action in reading order: the star in a panel, the «⋯» in place.
      const next = b ? [s, m, c].filter(Boolean).filter((one) => (rtl ? one.right <= b.left + 0.5 : one.left >= b.right - 0.5))
        .sort((x, y) => (rtl ? y.right - x.right : x.left - y.left))[0] : null;
      return {
        inHead: Boolean(head), groupGap, toNext: gap(b, next), toMore: m && b ? Math.round(rtl ? b.left - m.right : m.left - b.right) : null, where: scope?.className?.split?.(' ')[0] ?? null, rtl,
        height: b && Math.round(b.height), closeHeight: c && Math.round(c.height), starHeight: s && Math.round(s.height),
        centre: b && c ? Math.round((b.top + b.height / 2) - (c.top + c.height / 2)) : null,
        beforeStar: b && s ? (rtl ? b.left > s.left : b.left < s.left) : null,
        toStar: gap(b, s), starToMore: gap(s, m),
        sections: [...document.querySelectorAll('[role="tab"], .sf-menu-element, .sf-list-item, [data-section-key]')]
          .filter((node) => node.getClientRects().length).map((node) => node.textContent.trim().replace(/\s+/gu, ' ')).filter(Boolean),
      };
    });
    const menuOpen = () => page.evaluate(() => {
      const surface = document.querySelector('sf-menu-context#languages > .sf-context-menu, sf-menu-context#languages [role="menu"]');
      return Boolean(surface && (surface.matches(':popover-open') || surface.getClientRects().length));
    });
    const state = () => page.evaluate(() => ({
      expanded: window.__action.getAttribute('aria-expanded'),
      focused: Boolean(document.activeElement && (document.activeElement === window.__action || window.__action.contains(document.activeElement))),
    }));

    const first = await measure();
    const run = {scene: tag, first};
    if (!first.inHead) fail('the host button stands in the head', first);
    if (first.height == null || first.closeHeight == null || first.height !== first.closeHeight) fail('as tall as the close (C205 (2)); in place as the «⋯»', first);
    if (first.centre == null || Math.abs(first.centre) > 1) fail('centred on the close', first);
    // One group (C105 H5, view round 30b): the action stands on the head's group gap from the button after it --
    // the star in a panel, the «⋯» in place (it stood 12 there, gap-1).
    if (first.toNext == null || first.toNext !== first.groupGap) fail('the group gap to the next button (C105 H5)', first);
    if (!scene.panel && first.toMore !== first.groupGap) fail('in place: the group gap to the «⋯»', first);
    if (scene.panel || first.starHeight) {
      if (first.beforeStar !== true) fail('before the star in reading order', first);
      if (first.toStar == null || first.toStar !== first.starToMore) fail('one group: as far from the star as the star from the «⋯»', first);
    }

    const target = `#add-language > button`;
    await page.click(target);
    await page.waitForTimeout(400);
    run.opened = await menuOpen();
    run.openState = await state();
    if (!run.opened || run.openState.expanded !== 'true') fail('a press opens the host menu', {opened: run.opened, ...run.openState});
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    run.afterEscape = {open: await menuOpen(), ...(await state())};
    if (run.afterEscape.open || run.afterEscape.expanded !== 'false' || !run.afterEscape.focused) fail('Escape closes it, the focus back on the button', run.afterEscape);

    await page.click(target);
    await page.waitForTimeout(400);
    const item = page.locator('sf-menu-context#languages [role="menuitem"]', {hasText: 'Deutsch'}).first();
    if (await item.count()) await item.click();
    else fail('the menu lists «Deutsch»', null);
    await page.waitForFunction(() => window.__added === 'de', null, {timeout: 5000}).catch(() => {});
    await page.waitForTimeout(700);
    const after = await measure();
    run.after = after;
    if (!after.sections.some((text) => text.includes('Deutsch'))) fail('the added language is drawn as a section', after.sections);
    if (!after.inHead || after.height !== after.closeHeight) fail('after the render the button is still in the head, as tall as the close', after);
    const presses = await page.evaluate(() => window.__presses);
    await page.click(target);
    await page.waitForTimeout(400);
    run.reopened = await menuOpen();
    const pressesAfter = await page.evaluate(() => window.__presses);
    if (!run.reopened || pressesAfter !== presses + 1) fail('the same node opens the menu again after the render', {reopened: run.reopened, presses, pressesAfter});
    await page.keyboard.press('Escape');
    if (errors.length) fail('console clean', errors);
    results.push(run);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results.map(({scene, first, opened, reopened}) => ({scene, height: first.height, close: first.closeHeight,
  groupGap: first.groupGap, toNext: first.toNext, toMore: first.toMore, toStar: first.toStar, starToMore: first.starToMore, where: first.where, opened, reopened}))));
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('PROPERTY_VIEW_HEAD_ACTION_OK');
