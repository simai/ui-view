import assert from 'node:assert/strict';
import test from 'node:test';
import {tableClass} from './fixtures/class-harness.mjs';

// A field typed in says its last change while the render takes it off the page (Chrome):
// after the filter window was closed it made a new draft (sf-view-table 1.46.23).
function table() {
  let focused = null;
  const one = new (tableClass({render: (content) => { if (content === null) { const say = focused; focused = null; say?.(); } }}))();
  for (const quiet of ['stopContextMenuPositions', 'hidePortal', 'unbindContextEvent', 'unbindContextViewport']) one[quiet] = () => {};
  one.getPortalContainer = () => ({});
  one.setFilterFields([{key: 'title', label: 'Название', filter: {control: 'text'}}]);
  one.state.contextMenu = {open: true, menu: 'tag-settings'};
  one.type = (value) => { focused = () => one.patchTempFilterValue('title', {value, operator: 'contains'}); };
  return one;
}

test('a window closed by a press outside takes its last change with it', () => {
  const one = table();
  one.isContextMenuEvent = () => false;
  one.patchTempFilterValue('title', {value: 'not', operator: 'contains'});
  one.type('not applied');
  one.contextEvent({});
  assert.deepEqual([one.tempSettings, one.state.contextMenu.open], [null, false]);
});

test('so does one closed after its draft was dropped: «Reset», «Apply»', () => {
  const one = table();
  one.type('late');
  one.tempSettings = null;
  one.closeContextMenu();
  assert.equal(one.tempSettings, null);
});

test('a window that gives way to another one of the same filter keeps what was set in it', () => {
  const one = table();
  one.patchTempFilterValue('title', {value: 'set', operator: 'contains'});
  one.closeContextMenu(false);
  assert.equal(one.getPendingFilterState().values.title.value, 'set');
});

test('a table taken off the page with its window open keeps no condition of it', () => {
  const one = table();
  one.getPortalContainer = () => one._portalContainer;
  one._portalContainer = {remove() {}};
  one.type('not applied');
  for (const quiet of ['closeCellPopover', 'unbindWindowScroll', 'unbindPageScroll', 'clearSearchDebounce', 'unBindHoverEvent', 'unbindColumnResizeEvent', 'unbindColumnDragEvent']) one[quiet] = () => {};
  Object.getPrototypeOf(Object.getPrototypeOf(one)).disconnectedCallback ??= () => {};
  one.disconnectedCallback();
  assert.equal(one.tempSettings, null);
});
