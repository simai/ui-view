// A host that keeps one saved view and one saved filter, and pages with the real
// sf-view and its head opened over it one after another, as reloads are.
import {readFileSync} from 'node:fs';
import {connect, DataView, tick} from './view-harness.mjs';
import {headImports} from './head-imports.mjs';

const headSource = readFileSync(new URL('../../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, headImports);
const {ListHead} = await import(`data:text/javascript;base64,${Buffer.from(headSource).toString('base64')}`);
export const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const settle = async () => { for (let turn = 0; turn < 12; turn += 1) await tick(); };
const world = DataView.prototype.setHostPort.constructor('return globalThis')();
world.SF = {Preferences: {read: () => null, write: () => {}, subscribe: () => () => {}}};
export const NEW = {status: {operator: 'in', values: ['new']}};
export const OLD = {status: {operator: 'in', values: ['old']}};

/** A host that keeps one view and one filter, and pages opened over it in one history entry. */
export function site({level = 'shared', list = true, mute = false} = {}) {
  const views = [{key: 'A', label: 'A', level, revision: 1, query: {sort: [{key: 'name', direction: 'asc'}]}, settings: {layout: 'table', filter_fields: []}}];
  const filters = [{id: 'f', name: 'F', kind: 'personal', mine: true, revision: 1, fields: ['status'], filters: copy(NEW)}];
  const sent = [];
  const host = {};
  const history = {state: null, replaceState(state) { this.state = copy(state); }};
  world.history = history;
  const lists = () => ({saved_views: copy(views), saved_filters: copy(filters)});
  const write = (item, patch, revision) => {
    if (revision != null && revision !== item.revision) return {answer: 'conflict', ...(mute ? {} : {current_revision: item.revision})};
    Object.assign(item, patch, {revision: item.revision == null ? null : item.revision + 1});
    return {answer: 'applied', ...(list ? {data: lists()} : {})};
  };
  const page = async () => {
    const view = new DataView();
    view.notify = () => {};
    view.setAttribute('preferences-key', 'list');
    view._syncHead = () => {};
    connect(view);
    view.setAttribute('head', 'list');
    const head = new ListHead(view, {text: (key) => key, raise: (intent, payload) => view._raise(intent, payload)});
    head.render = () => {};
    head.description = {fields: [{key: 'status', label: 'Status', propertyType: 'choice'}], layouts: ['table'], permissions: {shared_settings: true}};
    view._head = head;
    view.setHostPort({version: '1.18.0', capabilities: ['saved-views', 'shared-saved-views', 'saved-filters'], raise: async (intent, payload) => {
      sent.push({intent, ...copy(payload)});
      await host.wait?.(intent, payload);
      if (intent === 'query.change') return {answer: 'applied', sequence: payload.sequence, data: {records: [], total: 0, ...lists(), echo: {filters: {}, filters_chosen: [], ...payload.query}}};
      if (intent === 'view.save' || intent === 'view.save_shared') return write(views[0], {settings: copy(payload.settings), query: copy(payload.query)}, payload.revision);
      if (intent === 'filter.update') return write(filters[0], {fields: copy(payload.fields), filters: copy(payload.filters)}, payload.revision);
      if (intent === 'filter.rename') return write(filters[0], {name: payload.name});
      return {answer: 'applied'};
    }});
    await settle();
    return {view, head, do: async (act) => { await act(); await settle(); }, state: () => [head.viewChanged, head.viewSavable]};
  };
  // wait(intent, payload), set by a test: what the host waits for before it answers.
  return Object.assign(host, {page, sent, views, filters, history, entry: () => history.state.sfView.list, last: (intent) => sent.filter((one) => one.intent === intent).at(-1)});
}
