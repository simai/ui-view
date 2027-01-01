#!/usr/bin/env node
// Usage: node this-file /absolute/path/to/output
// Build output root is required: the free output with the set laid into
// smart/smart (scripts/run-browser-probes.mjs makes it).
//
// The whole text of what a cell cuts (Larena on sf-view-table 1.46.20 of set
// 1.29.1: a status and a short text cut by a fitted column had it nowhere), at
// 1440 and 390, in three browsers:
// - a name, a status, a plain text and a first badge name the table's tooltip
//   exactly where they are cut, in a box made narrow, wide and narrow again,
//   and after a column is given a width and another one;
// - the pointer over a cut one shows its whole text, on two lines at most and
//   inside the window; over a whole one it shows nothing;
// - the focus on a cut name while the pointer rests on another cell: the tooltip stays at
//   the pointer's cell with its words, and goes with the pointer;
// - a name of 200 letters has its whole text in one title, and no tooltip;
// - what has a title or a tooltip of its own (a text over 80 letters, sf-tag)
//   has no second one;
// - rows drawn anew under a pointer that rests: the tooltip says the new text.
import {probe} from '../fixtures/probe-stand.mjs';

const BODY = `<main id="box"><sf-view id="v" aria-label="Заявки" preferences-key="clipped-text">
  <sf-view-table id="t" slot="content" layout="table" aria-label="Заявки"></sf-view-table>
</sf-view></main>
<script>
(function(){
  var STATES=[{value:'wait',label:'Ожидает подтверждения поставщика и бухгалтерии',status:'warning'},{value:'done',label:'Готово',status:'success'}];
  var KINDS=[{value:'long',label:'Закрыто пространством «Карьера и вакансии компании» до конца года',color:'warning'},{value:'short',label:'Да',color:'success'}];
  window.COLS=[{key:'title',label:'Название',role:'title'},{key:'state',label:'Состояние',list:'status',options:STATES},{key:'note',label:'Примечание'},
    {key:'kinds',label:'Доступ',property_type:'choices',template:'badges',options:KINDS},{key:'tags',label:'Метки',property_type:'choices',options:KINDS}];
  var row=function(i,long){return {id:'r'+i,revision:'1',actions:['view'],
    title:long?'Поставка оборудования для лаборатории контроля качества, договор № '+i:'Имя '+i,
    state:long?'wait':'done',
    // Eighty letters, the longest without a title of its own; the third row has more.
    note:i===3?'Перезвонить после двадцатого числа и уточнить сроки, адрес доставки, контактное лицо и порядок оплаты счёта':long?('Перезвонить после двадцатого числа и уточнить сроки, адрес доставки и контакты '+i).slice(0,80):'Нет',
    kinds:long?[{value:'long',text:KINDS[0].label},{value:'short',text:'Да'}]:[{value:'short',text:'Да'}],
    tags:long?[{value:'long',text:KINDS[0].label}]:[{value:'short',text:'Да'}]}};
  var ROWS=[row(1,true),row(2,false),row(3,true)];
  // Two hundred letters: more than the tooltip holds.
  ROWS[2].title=('Поставка, монтаж и пусконаладка оборудования для лаборатории контроля качества '.repeat(3)).slice(0,199)+'я';
  window.OTHER=[Object.assign({},row(1,true),{note:'Другая страница: согласовать спецификацию и получить подпись руководителя отдела'}),row(2,true),row(3,false)];
  var port={version:'1.18.0',capabilities:['row-actions'],describe:function(){return {fields:COLS}},
    raise:function(intent,p){return Promise.resolve(intent==='query.change'?{answer:'applied',sequence:p.sequence,data:{columns:COLS,records:ROWS,total:3,echo:{sort:[],per_page:20}}}:{answer:'applied'})}};
  customElements.whenDefined('sf-view').then(function(){document.getElementById('v').setHostPort(port)});
})();
</script>`;

await probe({ok: 'TABLE_CLIPPED_TEXT_OK', body: BODY, engines: ['chromium', 'firefox', 'webkit'],
  scenes: [{width: 1440, theme: 'light', loads: 3}, {width: 390, theme: 'light', loads: 3}], steps: async ({page, scene, want}) => {
    const settle = () => page.waitForTimeout(700);
    const innerWidth_ = scene.width;
    await page.locator('#t').getByText('Имя 2').first().waitFor({state: 'visible', timeout: 20000});
    await page.evaluate(() => document.fonts.ready);
    await settle();
    // Every text a cell may cut: whether it is cut, and whether it names the table's tooltip.
    const look = () => page.evaluate(() => [...document.querySelectorAll('#t tbody tr[data-row-id]')].flatMap((row) => [...row.querySelectorAll('td[data-key]')].flatMap((cell) => {
      const key = cell.dataset.key;
      const surface = [...document.querySelectorAll('#t thead .sf-tooltip')].at(-1)?.id;
      const text = {title: '.sf-table-cell-text', state: '.sf-table-status > :last-child', note: '.sf-table-cell-text', kinds: '.sf-badge-text', tags: '.sf-tag-container'}[key];
      const inner = text && cell.querySelector(text);
      if (!inner) return [];
      return [{at: `${row.dataset.rowId} ${key}`, key, cut: inner.scrollWidth > inner.clientWidth + 1 || inner.scrollHeight > inner.clientHeight + 1,
        tip: Boolean(surface) && [...cell.querySelectorAll('[data-tooltip]')].some((one) => one.getAttribute('data-tooltip') === surface),
        title: Boolean(inner.closest('[title]')), text: inner.textContent.trim()}];
    })));
    const right = async (when) => {
      const seen = await look();
      want(seen.length === 15, `${when}: not every cell is found`, seen.length);
      for (const one of seen) want(one.tip === (one.cut && !one.title && one.key !== 'tags'), `${when}: ${one.at}: the tooltip is not where the text is cut`, one);
      return seen;
    };
    const shown = () => page.evaluate(() => {
      const open = [...document.querySelectorAll('.sf-tooltip')].filter((one) => !one.hidden && one.getClientRects().length);
      return open.map((one) => { const text = one.querySelector('.sf-tooltip-text'); const box = one.getBoundingClientRect();
        return {x: box.left + box.width / 2, top: box.top, bottom: box.bottom, text: text.textContent.trim(), whole: text.scrollHeight <= text.clientHeight + 1, inside: box.left >= -0.5 && box.right <= innerWidth + 0.5}; });
    });
    const target = (one) => { const [id, key] = one.at.split(' '); return page.locator(`#t tbody tr[data-row-id="${id}"] td[data-key="${key}"] ${{title: '.sf-table-cell-text', state: '.sf-table-status > :last-child', note: '.sf-table-cell-text', kinds: '.sf-badge-text'}[key]}`).first(); };
    const away = async () => { await page.mouse.move(2, 2); await page.waitForTimeout(500); };
    // The middle of what is in sight of a text, and whether the pointer meets the text there.
    const spot = (one) => target(one).evaluate((node) => {
      const own = node.getBoundingClientRect(); let {left, right} = own;
      for (let up = node.parentElement; up; up = up.parentElement) { if (getComputedStyle(up).overflowX === 'visible') continue; const box = up.getBoundingClientRect(); left = Math.max(left, box.left); right = Math.min(right, box.right); }
      // Under the cells held at the start nothing is in sight.
      const row = node.closest('tr'), held = Math.max(0, ...[...row.children].filter((cell) => cell.hasAttribute('data-sf-pinned') && !cell.contains(node)).map((cell) => cell.getBoundingClientRect().right));
      left = Math.max(left, held, 0); right = Math.min(right, innerWidth);
      const x = (left + right) / 2, y = (own.top + own.bottom) / 2, met = document.elementFromPoint(x, y);
      return {x, y, by: own.left - held - 4, met: right - left > 20 && Boolean(met && (node.contains(met) || met.contains(node) && met.closest('td') === node.closest('td')))};
    });
    const over = async (one) => {
      let at = await spot(one);
      // A wide table moves sideways under a wheel over its rows, as a person moves it.
      if (!at.met) {
        if (scene.engine === 'webkit') await page.evaluate((by) => { document.querySelector('#t .sf-table-rail').scrollLeft += by; }, at.by); // a phone's WebKit has no wheel: by the rail
        else { await page.mouse.move(innerWidth_ / 2, at.y); await page.mouse.wheel(at.by, 0); }
        await page.waitForTimeout(500); at = await spot(one);
      }
      want(at.met, `${one.at}: the pointer cannot reach the text`, at);
      await page.mouse.move(at.x, at.y); await page.waitForTimeout(900); return shown(); };
    const box = (width) => page.evaluate((to) => { document.getElementById('box').style.inlineSize = to; }, width).then(settle);

    // On a phone the cells held at the start, 52 and 320, are wider than the box
    // of 358: no other column is ever in sight. A narrower name lets them be read.
    if (scene.width === 390) await page.evaluate(() => { document.getElementById('t').patchColumnSettingsBatch({title: {width: '140px'}}); }).then(settle);
    const first = await right('at first');
    want(first.some((one) => one.tip), 'nothing is cut: the scene shows nothing', first);
    if (scene.width === 1440) {
      await box('820px');
      const narrow = await right('a narrow box');
      want(['title', 'state', 'note', 'kinds'].every((key) => [...first, ...narrow].some((one) => one.key === key && one.tip)), 'neither box cuts each kind', {first, narrow});
      await box('');
      await right('wide again');
      await box('820px');
      await right('narrow again');
    }
    // The person's own width, and another.
    const width = (to) => page.evaluate((size) => { document.getElementById('t').patchColumnSettingsBatch({note: {width: size}}); }, to).then(settle);
    await width('120px');
    const small = await right('the text column at 120');
    want(small.some((one) => one.at === 'r1 note' && one.tip), 'the text in 120 px is not cut', small);
    await width('900px');
    const large = await right('the text column at 900');
    want(large.some((one) => one.at === 'r1 note' && !one.cut), 'the text in 900 px is cut', large);
    want((await over(large.find((one) => one.at === 'r1 note'))).length === 0, 'a text that fits shows a tooltip');
    await away();
    await width('120px');

    const seen = await look();
    for (const key of ['title', 'state', 'note', 'kinds']) {
      const one = seen.find((each) => each.key === key && each.tip);
      if (!one) { want(scene.width !== 1440, `no cut ${key} to point at`, seen); continue; }
      const open = await over(one);
      want(open.length === 1 && open[0].text === one.text, `${one.at}: the pointer does not show the whole text`, {open, text: one.text});
      want(open.every((each) => each.whole && each.inside), `${one.at}: the tooltip is cut or leaves the window`, open);
      await away();
      want((await shown()).length === 0, `${one.at}: the tooltip stays after the pointer`, await shown());
    }
    const long = seen.find((one) => one.at === 'r3 title');
    want(long.cut && long.title && !long.tip && long.text.length === 200, 'the name of 200 letters has not one title alone', long);
    want(await target(long).evaluate((node) => node.closest('[title]').getAttribute('title')) === long.text, 'the title is not the whole name');
    want((await over(long)).length === 0, 'the name of 200 letters shows a tooltip beside its title');
    await away();
    // The pointer rests on one cell, the focus is on the name of a row.
    const rested = seen.find((one) => one.at === 'r1 note');
    await over(rested);
    await page.keyboard.press('Tab');
    await page.locator('#t tbody tr[data-row-id="r1"] .sf-table-title-link').focus();
    await page.waitForTimeout(500);
    const both = await shown();
    const place = await target(rested).boundingBox();
    want(both.length === 1 && both[0].text === rested.text, 'the focus on a name changed the words of the tooltip', both);
    want(both.every((one) => Math.min(Math.abs(one.bottom - place.y), Math.abs(one.top - place.y - place.height)) < 24), 'the tooltip does not stand at its cell', {both, place});
    await away();
    want((await shown()).length === 0, 'the tooltip stays after the pointer', await shown());
    await page.evaluate(() => document.activeElement.blur());
    // Other rows under a pointer that rests on the text.
    await over({at: 'r1 note'});
    await page.evaluate(() => document.getElementById('t').setRows(window.OTHER));
    await settle();
    const after = await right('other rows');
    const text = after.find((one) => one.at === 'r1 note').text;
    want(/^Другая страница/u.test(text), 'the rows are not the new ones', text);
    const open = await shown();
    want(open.every((one) => one.text === text), 'the tooltip says the text of the row before', open);
    await away();
    want((await over({at: 'r1 note'}))[0]?.text === text, 'the pointer does not show the new text');
  }});
