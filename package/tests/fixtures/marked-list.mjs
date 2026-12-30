import * as barActions from '../../src/smart/bulk-actions/js/actions.js';
import * as cardParts from '../../src/smart/view-cards/js/cards.js';
import {fromSource, tableClass} from './class-harness.mjs';
import {loadPagination} from './pagination-harness.mjs';
import {connect, DataView, tick} from './view-harness.mjs';

// A list with marks: the real sf-view, table or cards, pagination and group
// actions bar over a host that keeps the records. read() turns the page.
const Bar = fromSource('src/smart/bulk-actions/index.js', 'SfBulkActions', {...barActions});
const Table = tableClass();
const {SfPagination} = await loadPagination();
const Cards = fromSource('src/smart/view-cards/index.js', 'SfViewCards', {...cardParts});
globalThis.SF = {...globalThis.SF, notify: () => ({close() {}}), Preferences: {read: () => null, write() {}, subscribe: () => () => {}}};
export const settle = async () => { for (let turn = 0; turn < 40; turn += 1) await tick(); };

export async function list({label = 'Отмечено:', total = 22, size = 20, place = 'row', answers = {answer: 'applied'}, kind = 'table', tree = null} = {}) {
  const host = new DataView();
  if (kind === 'cards') host.setAttribute('layout', 'cards');
  connect(host);
  // The footer needs the page's DOM and says nothing of the bar.
  host._drawFooter = () => {};
  const pagination = new SfPagination({...(label ? {'selected-label': label} : {}), actions: 'archive:В архив', 'page-size': String(size)});
  Object.assign(pagination, {isConnected: true, matches: (name) => name === 'sf-pagination', closest: () => host,
    sfEmit: (verb, detail) => host._onEvent({type: `sf-pagination-${verb}`, detail, target: pagination, currentTarget: null})});
  const setState = pagination.setState.bind(pagination);
  pagination.setState = (state) => {
    const before = pagination.getAttribute('selected-count');
    setState(state);
    const after = pagination.getAttribute('selected-count');
    if (before !== after) pagination.attributeChangedCallback('selected-count', before, after);
  };
  const table = new Table();
  // Its column of boxes is on, as sf-view sets it: a new row gets its box from the table.
  Object.assign(table, {_isMounted: true, getPropsContext: () => ({selectable: true}), matches: (name) => name === 'sf-view-table', closest: () => host, toggleAttribute() {},
    onEmit: (verb, detail) => host._onEvent({type: `sf-view-table-${verb}`, detail, target: table, currentTarget: null})});
  // The table tells of its marks after it has drawn.
  const set = table.set.bind(table);
  table.set = (...change) => { const done = set(...change); queueMicrotask(() => table.syncSelectionPort()); return done; };
  Object.defineProperty(host, 'table', {configurable: true, value: table});
  Object.defineProperty(host, 'pagination', {configurable: true, value: pagination});

  // The gallery stands in the content slot beside the table.
  const cards = kind === 'cards' ? new Cards() : null;
  if (cards) {
    Object.assign(cards, {localName: 'sf-view-cards', closest: () => cards, _say() {}, word: (key) => key, parseJsonAttribute: (_name, fallback) => fallback,
      toggleAttribute: (name, on) => (on ? cards.setAttribute(name, '') : cards.removeAttribute(name)),
      onEmit: (verb, detail) => host._onEvent({type: `sf-view-cards-${verb}`, detail, target: cards, currentTarget: null})});
    const query = host.querySelector.bind(host);
    host.querySelector = (selector) => (selector.includes('sf-view-cards') ? cards : query(selector));
  }

  const store = {ids: Array.from({length: total}, (_, index) => String(index + 1)), exact: true, asked: [], act: () => {}, revisions: new Map(), tree};
  host.setHostPort({version: '1.18.0', capabilities: ['row-actions', 'bulk-under-filter'], raise: async (intent, payload) => {
    if (intent === 'query.change') {
      const page = Number(payload.query.page) || 1;
      if (store.tree) return {answer: 'applied', sequence: payload.sequence, data: store.tree(payload.query)};
      return {answer: 'applied', sequence: payload.sequence, data: {total: store.ids.length, total_exact: store.exact, columns: [{key: 'title', role: 'title'}],
        records: store.ids.slice((page - 1) * size, page * size).map((id) => ({id, revision: store.revisions.get(id) ?? '1', title: `Запись ${id}`, actions: []}))}};
    }
    store.asked.push([intent, JSON.parse(JSON.stringify(payload))]);
    return store.act(payload) ?? answers;
  }});
  await settle();

  const bar = new Bar();
  const results = [];
  Object.assign(bar, {sfWord: (key, {count} = {}) => (count === undefined ? key : `${key} ${count}`), say() {},
    sfHostState() {}, hasSlotContent: () => false, getRootClass: () => '', getPropsContext: () => ({}), createTemplateContext: (context) => context, result: (one) => { results.push(one.ok); }});
  Object.defineProperty(bar, 'actionList', {get: () => bar.actions});
  bar.setAttribute('place', place);
  host._bulkBar = bar;
  host._placeBulkBar = () => {};
  host._renderBulkBand = () => {
    host._keepChoice?.();
    return host._renderBulkBar({pagination, selected: host._bulkIds(), actions: pagination.actions});
  };
  const mark = async (ids) => {
    const on = new Set(ids);
    table.updateRows((row) => {
      if (!on.has(String(row.id))) return row;
      const chosen = {...row, selected: true, checked: true};
      return {...chosen, select: table.getDefaultRowCell(table.TABLE_SELECT_COLUMN, chosen)};
    }, 'select');
    await settle();
  };
  // What the bar draws: whether it stands, its count line and its offer.
  const said = () => {
    const {shown, countText, offer} = bar.templateContext();
    return {shown, words: shown ? countText : '', offer: offer?.text ?? '', marks: host.markedIds.length};
  };
  const press = async (scope) => { await host._onBulkBarAction({detail: {id: 'archive', scope}}); await settle(); };
  const read = async (query = {}, reason = 'page-change') => { host.changeQuery(query, reason); await settle(); };
  return {host, table, cards, pagination, store, results, mark, said, press, read, page: Array.from({length: size}, (_, index) => String(index + 1))};
}
