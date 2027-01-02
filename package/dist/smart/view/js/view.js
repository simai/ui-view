/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "d26573af0eef"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   isDestructiveAction: () => (/* binding */ isDestructiveAction),
/* harmony export */   orderActions: () => (/* binding */ orderActions)
/* harmony export */ });
// The one danger rule of the group actions (owner decision C295, defect BA-1:
// sf-pagination, sf-view, sf-view-table and sf-gallery each had a rule of
// their own, or none). An action is dangerous when it says so -- status
// "danger" (C13), or the danger flag of sf-pagination's markup -- or when its
// id deletes: delete, remove, destroy, trash, as a word at the start
// ("remove-all"), never inside another one ("deleted-view").
//
// A dangerous action is red, stands last after a line in the more menu and is
// asked about first (C39) unless it says confirm: false. sf-pagination
// re-exports this file, so a host that imported isDestructiveAction from it
// keeps the same answer.
const DELETING = /^(delete|remove|destroy|trash)\b/iu;
/** Whether an action deletes or cannot be undone. */

function isDestructiveAction(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.status === 'danger' || item.status === 'error' || item.danger === true) return true;
  return DELETING.test(String(item.id ?? item.value ?? ''));
}
/** The actions as listed: as written, the dangerous ones last. */

function orderActions(actions = []) {
  return [...actions].sort((a, b) => Number(isDestructiveAction(a)) - Number(isDestructiveAction(b)));
}

/***/ },

/***/ "36b027867bab"
(module, __webpack_exports__, __webpack_require__) {

__webpack_require__.a(module, async (__webpack_handle_async_dependencies__, __webpack_async_result__) => { try {
__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   "default": () => (__WEBPACK_DEFAULT_EXPORT__)
/* harmony export */ });
/* harmony import */ var _js_first_paint_css__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__("4d9330f13af8");
/* harmony import */ var _js_head_css__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__("13b5af82de47");
/* harmony import */ var _core_js_page_language__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__("43090d1c8307");
/* harmony import */ var _core_js_element_manifest__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__("5b7d7695b41b");
/* harmony import */ var _core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__("deb1a4d61565");
/* harmony import */ var _core_js_aliases_js__WEBPACK_IMPORTED_MODULE_5__ = __webpack_require__("892a0da25239");
/* harmony import */ var _bulk_actions_js_danger_js__WEBPACK_IMPORTED_MODULE_6__ = __webpack_require__("d26573af0eef");
/* harmony import */ var _core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7__ = __webpack_require__("d3818183b14c");
/* harmony import */ var _view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8__ = __webpack_require__("f17a957e50f6");
/* harmony import */ var _view_common_answer_warning_js__WEBPACK_IMPORTED_MODULE_9__ = __webpack_require__("9cfa361dcf18");
/* harmony import */ var _view_common_control_id_js__WEBPACK_IMPORTED_MODULE_10__ = __webpack_require__("af38b81e5cc3");
/* harmony import */ var _view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_11__ = __webpack_require__("5ccd44f050bf");
/* harmony import */ var _view_common_options_source_js__WEBPACK_IMPORTED_MODULE_12__ = __webpack_require__("1e76dec67e80");
/* harmony import */ var _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__ = __webpack_require__("d4a90f53d6e7");
/* harmony import */ var _view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14__ = __webpack_require__("30439455ef2f");
/* harmony import */ var _component_json__WEBPACK_IMPORTED_MODULE_15__ = __webpack_require__("7086146c00cc");
/* harmony import */ var _aliases_json__WEBPACK_IMPORTED_MODULE_16__ = __webpack_require__("80ad38cb6908");
/* harmony import */ var _lang_en_json__WEBPACK_IMPORTED_MODULE_17__ = __webpack_require__("ce0305e57fa5");
/* harmony import */ var _lang_ru_json__WEBPACK_IMPORTED_MODULE_18__ = __webpack_require__("3e9dffe84919");
/* harmony import */ var _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__ = __webpack_require__("cb7ac7caf6a5");
/* harmony import */ var _pagination_lang_en_json__WEBPACK_IMPORTED_MODULE_20__ = __webpack_require__("38d83a636029");
/* harmony import */ var _pagination_lang_ru_json__WEBPACK_IMPORTED_MODULE_21__ = __webpack_require__("96e8b718b20a");
/* harmony import */ var _view_common_preferences_js__WEBPACK_IMPORTED_MODULE_22__ = __webpack_require__("15cc710b6cd3");
/* harmony import */ var _js_tree_js__WEBPACK_IMPORTED_MODULE_23__ = __webpack_require__("29f88c884ba1");
/* harmony import */ var _js_head_js__WEBPACK_IMPORTED_MODULE_24__ = __webpack_require__("dc0227f16aec");
/* harmony import */ var _js_page_row_js__WEBPACK_IMPORTED_MODULE_25__ = __webpack_require__("d519a10f169a");
/* harmony import */ var _js_cards_js__WEBPACK_IMPORTED_MODULE_26__ = __webpack_require__("1caedc1977b8");
/* harmony import */ var _js_calendar_js__WEBPACK_IMPORTED_MODULE_27__ = __webpack_require__("d120fce454af");
var __webpack_async_dependencies__ = __webpack_handle_async_dependencies__([_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__, _core_js_element_manifest__WEBPACK_IMPORTED_MODULE_3__, _core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__, _core_js_aliases_js__WEBPACK_IMPORTED_MODULE_5__, _core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7__, _view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8__, _view_common_answer_warning_js__WEBPACK_IMPORTED_MODULE_9__, _view_common_control_id_js__WEBPACK_IMPORTED_MODULE_10__, _view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_11__, _view_common_options_source_js__WEBPACK_IMPORTED_MODULE_12__, _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__, _view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14__, _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__, _view_common_preferences_js__WEBPACK_IMPORTED_MODULE_22__, _js_head_js__WEBPACK_IMPORTED_MODULE_24__]);
([_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__, _core_js_element_manifest__WEBPACK_IMPORTED_MODULE_3__, _core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__, _core_js_aliases_js__WEBPACK_IMPORTED_MODULE_5__, _core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7__, _view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8__, _view_common_answer_warning_js__WEBPACK_IMPORTED_MODULE_9__, _view_common_control_id_js__WEBPACK_IMPORTED_MODULE_10__, _view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_11__, _view_common_options_source_js__WEBPACK_IMPORTED_MODULE_12__, _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__, _view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14__, _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__, _view_common_preferences_js__WEBPACK_IMPORTED_MODULE_22__, _js_head_js__WEBPACK_IMPORTED_MODULE_24__] = __webpack_async_dependencies__.then ? (await __webpack_async_dependencies__)() : __webpack_async_dependencies__);
/* harmony import */ var _core_js_page_language__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__);
/* harmony import */ var _core_js_element_manifest__WEBPACK_IMPORTED_MODULE_3___default = /*#__PURE__*/__webpack_require__.n(_core_js_element_manifest__WEBPACK_IMPORTED_MODULE_3__);
/* harmony import */ var _core_js_smart_base__WEBPACK_IMPORTED_MODULE_4___default = /*#__PURE__*/__webpack_require__.n(_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__);
/* harmony import */ var _core_js_aliases_js__WEBPACK_IMPORTED_MODULE_5___default = /*#__PURE__*/__webpack_require__.n(_core_js_aliases_js__WEBPACK_IMPORTED_MODULE_5__);
/* harmony import */ var _core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7___default = /*#__PURE__*/__webpack_require__.n(_core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7__);
/* harmony import */ var _view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8___default = /*#__PURE__*/__webpack_require__.n(_view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8__);
/* harmony import */ var _view_common_answer_warning_js__WEBPACK_IMPORTED_MODULE_9___default = /*#__PURE__*/__webpack_require__.n(_view_common_answer_warning_js__WEBPACK_IMPORTED_MODULE_9__);
/* harmony import */ var _view_common_control_id_js__WEBPACK_IMPORTED_MODULE_10___default = /*#__PURE__*/__webpack_require__.n(_view_common_control_id_js__WEBPACK_IMPORTED_MODULE_10__);
/* harmony import */ var _view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_11___default = /*#__PURE__*/__webpack_require__.n(_view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_11__);
/* harmony import */ var _view_common_options_source_js__WEBPACK_IMPORTED_MODULE_12___default = /*#__PURE__*/__webpack_require__.n(_view_common_options_source_js__WEBPACK_IMPORTED_MODULE_12__);
/* harmony import */ var _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13___default = /*#__PURE__*/__webpack_require__.n(_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__);
/* harmony import */ var _view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14___default = /*#__PURE__*/__webpack_require__.n(_view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14__);
/* harmony import */ var _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19___default = /*#__PURE__*/__webpack_require__.n(_view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__);
/* harmony import */ var _view_common_preferences_js__WEBPACK_IMPORTED_MODULE_22___default = /*#__PURE__*/__webpack_require__.n(_view_common_preferences_js__WEBPACK_IMPORTED_MODULE_22__);
// A composition shell. The host owns access, storage and query semantics;
// this element owns the browser lifecycle and projects answers into its slots.
// sf-view-table, sf-pagination and sf-toast are not imported: a package carries no
// element layer of its own, and an element that needs another asks for it by
// tag (ui-source docs/developer/shared-runtime.md). The rule's relations bring
// them (cl-view-table, cl-pagination, cl-toast lazy), and the view asks the Loader
// for any that is not defined yet (_askForParts). Imported, each was a second
// copy of the element in data-view.min.js (431 KB min; stand 25).
// The view's own first-paint styles, its skeleton, are its sheet.



 // The renamed tags (sf-view-table for sf-table, sf-view for sf-data-view until
// 2027-01-01): a lookup by name takes both through these, and the view defines
// its former tag beside its own (it is not a Smart base element).

























const LISTENED = Object.freeze(["sf-view-table-search-change", "sf-view-table-filter-change", "sf-view-table-sort-change", "sf-view-table-save", "sf-view-table-apply", "sf-view-table-refresh", "sf-view-table-select", "sf-view-table-column-settings-reset", "sf-view-table-expand", "sf-view-table-load-more", "sf-view-table-reference-open", "sf-view-table-cell-set", "sf-view-table-move", "sf-view-table-view-change", "sf-pagination-change", "sf-pagination-load-more", "sf-pagination-count", "sf-view-save", // Until 2027-01-31, for a page that calls its page row (the parts themselves are the list's). With them go
// the event and the two values the row keeps for the page: _setForAll, _putForAll, _countMarks.
"sf-pagination-size-change", "sf-pagination-apply", "sf-pagination-selection-clear", "sf-pagination-action-for-all-change", // The board's (sf-view-board, layout="board"; owner decisions C298, C304).
"sf-view-board-move", "sf-view-board-more", "sf-view-board-refresh", "sf-view-board-open", "sf-view-board-create", "sf-view-board-select", "sf-view-board-apply", "sf-view-board-save", // The cards' (sf-view-cards, layout="cards"; owner decisions C297, C306).
..._js_cards_js__WEBPACK_IMPORTED_MODULE_26__.CARDS_EVENTS, // The calendar's (sf-view-calendar, layout="calendar"; owner decision C307).
..._js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.CALENDAR_EVENTS]); // The layout registry (owner decision C298, BD-1): a layout name and the
// element that draws it. auto, table and list are the table's; board is
// sf-view-board, calendar is sf-view-calendar. Larena's word kanban reads as board. A name the registry does
// not hold warns once and draws the table, as before.

const LAYOUTS = new Map([["auto", "sf-view-table"], ["table", "sf-view-table"], ["list", "sf-view-table"], ["board", "sf-view-board"], ["cards", "sf-view-cards"], ["calendar", "sf-view-calendar"]]);
const LAYOUT_ALIASES = Object.freeze({
  kanban: "board"
});

const layoutName = value => {
  const name = String(value ?? "").trim().toLowerCase();
  return LAYOUT_ALIASES[name] ?? name;
};

const layoutsOfBoard = value => LAYOUTS.get(layoutName(value)) === "sf-view-board"; // The display kind of each layout element; every other element (the table) is
// named by the layout attribute itself (auto, table, list).
// The layouts that ask their own window instead of the list's page (cards:
// page and per_page 24; calendar: days).


const OWN_PAGING = new Set(["sf-view-cards", "sf-view-calendar"]); // The presentation a set of marks belongs to (C413): the table in any of its
// layouts (auto, table, list), the board, the cards, the calendar.

const marksKind = tag => tag === "sf-view-board" ? "board" : tag === "sf-view-cards" ? "cards" : tag === "sf-view-calendar" ? "calendar" : "table"; // The page of a page size that holds record number first (1-based, LV2-8).


function pageHolding(first, perPage) {
  const per = Number(perPage) || VIEW_DEFAULT_PAGE_SIZE;
  return Number.isSafeInteger(first) && first > 0 ? Math.floor((first - 1) / per) + 1 : 1;
}

const LAYOUT_KINDS = Object.freeze({
  "sf-view-board": "board",
  "sf-view-cards": "cards",
  "sf-view-calendar": "calendar"
}); // A layout of the table (auto, table, list): the page's own value kept over a switch.

const tableLayout = value => value !== null && value !== undefined && (LAYOUTS.get(layoutName(value)) ?? "sf-view-table") === "sf-view-table"; // The board's first paint: lanes of a head and cards (BD-2).


const FIRST_PAINT_LANES = 4;
const FIRST_PAINT_CARDS = 3; // The table's and the page row's events by their names since standard 1.3.8
// (vocabulary 1.1.5): the old names they still send until 2027-01-01 are not
// listened to, so each act is taken once.

const EVENTS = Object.freeze({
  "sf-view-table-query": "query.change",
  "sf-view-table-template-select": "view.open",
  "sf-view-table-template-save": "view.save",
  "sf-view-table-template-delete": "view.delete",
  "sf-view-table-create": "view.create_record"
});
let instanceNumber = 0; // Every port version this composite accepts, in one place. The list used to be
// written inline in the guard, and two versions were published — 1.3.0 for a
// host that does not count, 1.4.0 for personal pinning — while the guard still
// named 1.2.0 as the newest it would take. A host moving to either would have
// been refused outright by the component that asked it to move. The contract
// test beside this file now compares the list with the manifest.
// The port speaks snake_case and the table reads camelCase, and the translation
// is this view's job: a column that named its property_type reached the table
// under a name nothing read, so the cell drew the stored value. Both names are
// kept -- the port's, because that is what the host sent and what a consumer
// reading the DOM expects, and the component's, because that is what the shared
// renderer set asks for.

const COLUMN_PRESENTATION = {
  property_type: "propertyType",
  min_width: "minWidth"
}; // An answered lane by its value: of its own type, else the one that reads alike. No value is a value, and never the text "null".

const laneOf = (lanes = [], value) => lanes.find(lane => (lane.value ?? null) === value) ?? lanes.find(lane => value !== null && (lane.value ?? null) !== null && String(lane.value) === String(value)); // The sentence a host answer carries for a person (port answer `message`):
// a non-empty string, trimmed; anything else is no message.
// A chrome part the host turned off on its own table (selectable="false",
// settings="false") stays off. The view writes these attributes on every
// projection, so what the table carried before the view first touched it is
// kept aside, as data-sf-host-row-actions is, and read from there.


function hostWroteOff(table, name) {
  if (!table) return false;
  const marker = `data-sf-host-${name}`;
  if (!table.hasAttribute?.(marker)) table.setAttribute?.(marker, table.getAttribute?.(name) ?? "");
  return table.getAttribute?.(marker) === "false";
}

function hostMessage(answer) {
  return typeof answer?.message === "string" ? answer.message.trim() : "";
} // Whether a refused list was refused for access rather than for the query
// (Larena acceptance, 2026-10-22: a search longer than the host's limit,
// refused as query_invalid, drew «Нет доступа» and took the toolbar away, so
// the search could not be shortened without reloading). The port's reason is
// free text a host may extend (simai.dataview-port 1.12.0 answer.reason) and the
// contract names one access reason, `forbidden`; it has no class for the rest.
// Access is read from the code: `forbidden`, `access_denied`, `scope_denied`,
// and a host's own prefixed form of the last two (`storage_page_scope_denied`,
// `registered_list_access_denied`). A refusal without a reason stays a refusal
// of access, as every refused list was before. Any other reason is about the
// query: the person keeps the toolbar and the query to correct it.


const ACCESS_REFUSALS = new Set(["forbidden", "access_denied", "scope_denied"]);

function isAccessRefusal(reason) {
  if (reason == null || reason === "") return true; // Larena writes the codes with underscores; ui-admin's reference host with
  // hyphens (access-denied, stand 24 U2): both are the same refusal.

  const code = String(reason).replace(/-/gu, "_");
  return ACCESS_REFUSALS.has(code) || code.endsWith("_access_denied") || code.endsWith("_scope_denied");
}

function projectColumn(column) {
  const projected = copy(column);

  for (const [sent, read] of Object.entries(COLUMN_PRESENTATION)) {
    if (projected[sent] !== undefined && projected[read] === undefined) {
      projected[read] = projected[sent];
    }
  }

  return projected;
} // What names a record, a saved filter, a view or the columns of the list on screen:
// never sent for a list left (view.open: only where it names a view of that list).


const OF_THE_LIST = new Set(["record.mutate", "record.set", "record.reorder", "tree.expand", "node.targets", "node.move", "bulk.apply_selected", "bulk.apply_under_filter", "filter.save", "filter.update", "filter.rename", "filter.default", "filter.share", "filter.delete", "view.save", "view.save_shared", "view.delete", "settings.save", "settings.save_personal", "settings.save_shared"]);
const SUPPORTED_PORT_VERSIONS = ["1.0.0", "1.1.0", "1.2.0", "1.3.0", "1.4.0", "1.5.0", "1.6.0", "1.7.0", "1.8.0", "1.9.0", "1.10.0", "1.11.0", "1.12.0", "1.13.0", "1.14.0", "1.15.0", "1.16.0", "1.17.0", "1.18.0", "1.19.0", "1.20.0"]; // Creating a record and saving personal column settings became capabilities in
// port 1.10.0. A host that declares an earlier version was offered both without
// announcing them and keeps that; a host on 1.10.0 is offered them only when it
// announces them, so a page is never given a control nobody would answer.

const BASELINE_UNTIL_1_10 = new Set(["create-record", "personal-column-settings"]);

const portAtLeast = (version, minimum) => {
  const parts = value => String(value ?? "").split(".").map(part => Number.parseInt(part, 10) || 0);

  const [a, b] = [parts(version), parts(minimum)];

  for (let index = 0; index < 3; index += 1) {
    if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) > (b[index] ?? 0);
  }

  return true;
}; // The words are the language files' (lang/<locale>.json, standard 1.3.8 §11),
// read under the camelCase keys a product registers more languages by.


const camelWords = (words = {}) => Object.fromEntries(Object.entries(words).map(([key, word]) => [key.replace(/-([a-z0-9])/gu, (_, letter) => letter.toUpperCase()), word])); // The reason a confirmation asks for (port 1.17.0 data.confirm.reason): read
// only when offered; the longest reason the host keeps, 500 when absent.


const REASON_REFUSALS = new Set(["reason_required", "reason_invalid", "approval_reason_invalid"]);

function confirmReason(rule) {
  if (!rule || typeof rule !== "object" || rule.offered !== true) return null;
  const limit = Number(rule.max_length);
  return {
    required: rule.required === true,
    max_length: Number.isInteger(limit) && limit >= 1 && limit <= 500 ? limit : 500,
    hint: typeof rule.hint === "string" && rule.hint.trim() ? rule.hint : ""
  };
} // Trimmed, no control characters but a line feed (the port's pattern).


function reasonText(value) {
  return String(value ?? "").replace(/\r\n?/gu, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/gu, "").trim();
}

const DATA_VIEW_TEXT = {
  en: camelWords(_lang_en_json__WEBPACK_IMPORTED_MODULE_17__.runtime),
  ru: camelWords(_lang_ru_json__WEBPACK_IMPORTED_MODULE_18__.runtime)
}; // The table's own words for the toolbar it will draw: the skeleton writes the
// filter and create labels into their blocks, so each block is as wide as the
// button the table then draws (sf-view 1.11.1). Read under sf-view-table, so
// words a product registers for the table reach the skeleton too.

const TABLE_TOOLBAR_TEXT = {
  en: {
    filterText: _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__.en.runtime["filter-text"],
    createText: _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__.en.runtime["create-text"]
  },
  ru: {
    filterText: _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__.ru.runtime["filter-text"],
    createText: _view_common_table_words_js__WEBPACK_IMPORTED_MODULE_19__.ru.runtime["create-text"]
  }
}; // The table footer's range words are sf-pagination's (range, range-many): a
// board and cards say their count in the same words (view round 7), read
// under sf-pagination, so words a product registers for it reach them too.
// The name of the bulk bar was the page row's word too; the row drops it with its
// band, so the words stand in the view's own files.

const PAGINATION_RANGE_TEXT = {
  en: Object.fromEntries(["range", "range-many", "page-size-text", "page-size-label", "show-more-count", "show-more-text"].map(key => [key, _pagination_lang_en_json__WEBPACK_IMPORTED_MODULE_20__.runtime[key]]).concat([["actions-region-label", _lang_en_json__WEBPACK_IMPORTED_MODULE_17__.runtime["actions-region-label"]]])),
  ru: Object.fromEntries(["range", "range-many", "page-size-text", "page-size-label", "show-more-count", "show-more-text"].map(key => [key, _pagination_lang_ru_json__WEBPACK_IMPORTED_MODULE_21__.runtime[key]]).concat([["actions-region-label", _lang_ru_json__WEBPACK_IMPORTED_MODULE_18__.runtime["actions-region-label"]]]))
}; // How a table's list goes on past its first page (owner decision D1,
// 2026-11-21): «Страницами» (pages), «Показать ещё» alone (more), both --
// the button under the last row and the page numbers below it -- (both, the
// default), or by itself as the person scrolls (endless).

const VIEW_PAGING = ["pages", "more", "both", "endless"];
const VIEW_PAGING_DEFAULT = "both"; // The person's look of a display kind, for all their lists of it (C408).

const GENERAL_VIEW_PREFERENCE = "sf-view/*";
const KIND_LOOK_KEYS = Object.freeze({
  table: ["paging"],
  cards: ["size", "card_labels", "paging"],
  board: ["empty_lanes"],
  calendar: []
});

const escapeText = text => String(text).replace(/[&<>"]/gu, letter => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
})[letter]); // The parts this element draws itself and a consumer can leave out. `status` is
// absent on purpose and cannot be switched off: a list that could not say a load
// failed would be a list that looks empty when it is broken, and an embedded one
// with a row cap and no chrome is exactly where someone would be tempted to
// remove it. `bulk` and `notice` are host slots that render nothing when empty,
// so switching them would be theatre.
// `select` and `settings` are the table's two chrome columns rather than parts of
// this element, and they are named here because they are furniture of the same
// kind: a checkbox column exists to feed a bulk band and a gear column exists to
// reach column settings, and an embedded list has neither. Named explicitly
// instead of inferred from the toolbar, so a consumer who does want a selection
// in an embedded list can ask for it -- `chrome="select"` -- rather than having to
// turn the whole toolbar back on to get a checkbox.
// Words the view passes on to the table and the pagination it draws.


const TABLE_LABELS = ["column-search-placeholder", "column-search-empty-text", "column-move-label", "filter-apply-text"];
const PAGINATION_LABELS = ["show-more-text", "first-label", "previous-label", "page-label", "next-label", "last-label", "page-field-label"]; // The list's own words (js/page-row.js); the last five are read by nothing it draws now.

const LIST_LABELS = ["selected-label", "actions-region-label", "page-size-label", "total-label", "pages-label", "action-choose-label", "actions-label", "clear-selection-label"];
const LABEL_ATTRIBUTES = [...TABLE_LABELS, ...PAGINATION_LABELS, ...LIST_LABELS, "pagination-aria-label"]; // The parts of the list a host can switch off (VR5, owner: everything in
// the list can be set or switched off from the backend or by a call). The
// four old words name whole rows; the rest are parts inside them, each
// under its row (CHROME_WITHIN). A chrome that names none of the parts
// keeps every part, so chrome="toolbar pagination" of an older page draws
// what it drew; one that names a part is the whole list: a part it does
// not name is not drawn.

const CHROME_PARTS = ["toolbar", "pagination", "select", "settings", "search", "filter", "look", "page-size"];
const CHROME_WITHIN = {
  search: "toolbar",
  filter: "toolbar",
  look: "toolbar",
  "page-size": "pagination"
}; // Writes that cannot have changed a row, so the view does not re-query after
// them. Opening a record changes nothing either; the rest of the settings layer
// is the person's own view of the same rows.

const ANSWER_ONLY = new Set(["node.targets"]);
const TREE_INTENTS = new Set(["tree.expand", "node.targets", "node.move"]); // The list head's saved filters (Larena Z-032): the six intents a saved
// filter is written with. They reach the host only where it keeps saved
// filters (offersSavedFilters); elsewhere nothing offers them.

const SAVED_FILTER_INTENTS = new Set(["filter.save", "filter.update", "filter.rename", "filter.default", "filter.share", "filter.delete"]); // The saved filter a query names, as text, or null.

const filterId = query => query?.saved_filter === undefined || query.saved_filter === null || query.saved_filter === "" ? null : String(query.saved_filter); // The saved view a query names, as text; "" where it names none.
// What a listed view is made of, and what a person changes of a column, by the names a
// layout keeps (_sameSaved).


const VIEW_KEYS = ["key", "label", "name", "level", "kind", "mine", "revision", "query", "roles", "layout", "settings", "data"];
const COLUMN_LOOK = ["visible", "hidden", "order", "width", "min_width", "priority", "sticky", "pinned"];

const viewId = query => String(query?.view?.id ?? "");

const NO_REFRESH_AFTER = new Set(["record.open", "tree.expand", "node.targets", "settings.save_personal", "settings.save_shared", // The list head's «Настроить вид» (view round 13): a setting is shown at
// once by the part it belongs to, and one that needs other rows (a
// board's lanes, a calendar's date field) asks for them itself. Re-read
// after the save, the rows «Показать ещё» had added collapsed to the last
// page («41–48 из 48») when the person changed «Подгрузка».
"settings.save"]);

const copy = value => value == null ? value : JSON.parse(JSON.stringify(value)); // The query keys a history entry keeps for a list (view 1.26.1): the port's
// own names in query.change, so a later address form maps one to one.
// The view is not among them: it is the person's choice, kept per list (C464,
// _openLastView) and opened by view.open, which applies its own layout; the
// entry keeps the query asked inside it.


const HISTORY_KEYS = ["page", "per_page", "search", "sort", "filters", "filters_chosen", "saved_filter"];
const HISTORY_EMPTY = {
  page: 1,
  search: "",
  sort: [],
  filters: {}
}; // Whether a filter value holds anything: an empty string, list or object is
// no filter.
// SF.Preferences: the view's sort and page size are the person's (owner,
// 2026-10-14), kept under the same key as the table's arrangement.

const VIEW_PAGE_SIZES = "10,20,50,100"; // The page size of a view whose page sets none (owner decision 2026-11-20,
// view round 5 R5-3): 20, one of the sizes offered; it was 25, a size the
// menu of 10/20/50/100 could not name.

const VIEW_DEFAULT_PAGE_SIZE = 20;

const preferences = () => globalThis.SF?.Preferences || (_view_common_preferences_js__WEBPACK_IMPORTED_MODULE_22___default()); // The stored key keeps the former tag's spelling: it names what a person has
// already saved (SF.Preferences, a host's store), not the element.


const viewPreferenceKey = key => `sf-table/${String(key).replace(/[^\w.:-]+/gu, "-")}`; // The list of resources (owner decision C31): what the view passes to its
// table, and the columns' places in a list row.
// The saves of the columns: a failure of theirs has its own words.


const COLUMN_SAVES = new Set(["settings.save_personal", "settings.save_shared"]); // What the host-port request names besides the element (owner, record, group).

const PORT_CONTEXT = ["port-owner", "port-record", "port-group"];
const LIST_ATTRIBUTES = ["layout", "layout-switch", "list-below", "quick-actions", "row-open", "list-roles"];

function hasValue(value) {
  if (value === null || value === undefined || value === "" || value === false) return false;
  if (Array.isArray(value)) return value.some(hasValue);
  if (typeof value === "object") return Object.values(value).some(hasValue);
  return true;
} // sf-view from its component.json (standard simai.smart-component 1.3.8
// §3, §4, §8, §11): a leaf over plain HTMLElement (it draws into its own
// shadow root), its settings and values made by core/js/element-manifest.js,
// its actions answering outcomes (../table/js/manifest-actions.js), its events by the
// vocabulary's verbs with the old names as dated aliases (aliases.json).


class PlainElement extends HTMLElement {
  connectedCallback() {}

} // The words alone of its dictionaries: nothing on a page reads the labels of the events.


const DataViewElement = (0,_core_js_element_manifest__WEBPACK_IMPORTED_MODULE_3__.elementFromManifest)(_component_json__WEBPACK_IMPORTED_MODULE_15__, {
  base: PlainElement,
  lang: {
    en: {
      runtime: _lang_en_json__WEBPACK_IMPORTED_MODULE_17__.runtime
    },
    ru: {
      runtime: _lang_ru_json__WEBPACK_IMPORTED_MODULE_18__.runtime
    }
  },
  source: "ru",
  aliases: _aliases_json__WEBPACK_IMPORTED_MODULE_16__
}); // The first paint's rows when nothing says how many the page asks for (sf-view-table's
// page, its pagination-page-size default), how many fields a record of the
// compact list shows under its title (sf-view-table list-fields).

const FIRST_PAINT_ROWS = 10;
const FIRST_PAINT_LIST_FIELDS = 3; // The vocabulary's data state (§3) for the view's own words for it.

const DATA_STATES = {
  loading: "loading",
  populated: "ready",
  empty: "empty",
  error: "error",
  "no-access": "refused",
  unavailable: "unavailable"
}; // A value as text with its keys in order, so two answers that say the same
// thing compare equal whatever order a server wrote the keys in.

const canonical = value => JSON.stringify(value, (key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map(name => [name, item[name]])) : item); // Whether an answer is not said: every one (true), a conflict alone, or those a function names.


const quietAbout = (quiet, answer) => typeof quiet === "function" ? quiet(answer) : quiet === "conflict" ? answer.answer === "conflict" : quiet; // Every reason the list is read for: a change the person made to what is
// asked, and a read of the list's own. Only the first, once answered, takes
// away the message on a condition the host left out; a reason in neither
// leaves it standing. An act of the person's the list does by itself (the kept
// view opened on load) is _byItself.


const READS = Object.freeze({
  person: Object.freeze(["head", "search", "filter", "sort", "page-change", "page-size-change", "query-change", "history", "view-switch", "layout-change", "settings-change"]),
  // The same question again, or another part of it: «Бесконечно» asks the next
  // one alone, the calendar other days when it turns narrow.
  list: Object.freeze(["connected", "host-connected", "refresh", "retry", "after-write", "record-unknown", "show-more", "lane-more", "calendar-range", "undated", "table-context", "settings-late", "settings-conflict", "settings-reset"])
}); // What a port offers, as the projection drew it.

const capabilitiesKey = port => canonical([...(port?.capabilities ?? [])].map(String).sort()); // Whether the port's answer is the one the page printed: the same revision
// when both name one, else the same rows, count and columns.


function sameAnswer(printed, data) {
  if (printed.revision !== undefined && printed.revision !== null && data.revision !== undefined && data.revision !== null) {
    return String(printed.revision) === String(data.revision);
  }

  const shape = answer => canonical({
    records: answer.records ?? null,
    total: answer.total ?? null,
    has_next: answer.has_next ?? null,
    columns: answer.columns ?? null,
    tree: answer.tree ?? null
  });

  return shape(printed) === shape(data);
}

class SfDataView extends DataViewElement {
  constructor() {
    super();
    this.instanceId = `sf-view-${++instanceNumber}`;
    this.query = {
      filters: {},
      search: "",
      sort: [],
      page: 1,
      per_page: VIEW_DEFAULT_PAGE_SIZE
    };
    this.records = []; // All the records under the filter are chosen, not the marked ones alone.

    this._forAll = false; // The tree, when the host answers in levels (port 1.8.0): mode is
    // tree, flat or flattened as the last answer said, null before one.

    this.treeMode = null;
    this.tree = (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.createTree)();
    this._treeAppend = new Set();
    this.treeSequence = 0; // The host's labels and groups for its own action ids (row_actions).

    this.rowActionCatalog = [];
    this.continuing = false; // «Бесконечно» waits for a press after a part that did not come.

    this._moreWaits = false;
    this.appended = null;
    this.columns = [];
    this.total = 0; // Whether the host counts. It is answered by the answers themselves: a
    // total means there is a number, no total means there is a link. There
    // is no mode attribute, because a view whose host stops counting should
    // not need a host to be reconfigured as well.

    this.countKnown = true; // A host may answer an estimate (`total_exact: false`): the number is
    // shown, but as «~N», and nothing is applied under the filter on it.

    this.totalExact = true;
    this.hasNext = false;
    this.countedQuery = null;
    this.savedViews = []; // The list head's saved filters, the view's document and its locked
    // settings, as the host answers them (study section 7, draft
    // view-config/1); kept only while head="list" reads them.

    this.savedFilters = []; // Whether the host sent its saved filters at all (data.saved_filters,
    // an empty list too): the transition reading of offersSavedFilters.

    this._savedFiltersListed = false; // The saved filter the host has given, as it was opened -- {id, fields,
    // filters, revision} -- and the one it would not open
    // (_noteFilterAnswer): «Сохранить» writes over the first alone.

    this._openedFilter = null;
    this._unopenedFilter = null; // The view whose contents are on screen ("" none named and no list of
    // views known), and the one asked for that is not (_noteViewAsked).

    this._givenView = undefined; // How many times another view was asked for, and the views a save beside is on its way from.

    this._viewTurn = 0;
    this._besideAsked = new Set();
    this._awaitedView = null;
    this._awaitedOpening = false; // The view on screen as the table's own picker is told it, the name the
    // host gave last, the view the picker waits for, «Сохранить» meanwhile.

    this._shownView = null;
    this._namedView = "";
    this._tableOpening = null;
    this._unsavedPress = false;
    this._unnamedView = null; // That view as it was opened: {key, revision, fields, kind, order,
    // print}, and `from`, _notePlace's {sort, per_page}.

    this._openedLook = null;
    this._placeBefore = null;
    this.viewConfig = null;
    this.lockedSettings = [];
    this.columnSettings = null; // The host's personal column layer (_takeColumnSettings), null until
    // it sends one, and the saves of the view that is open.

    this._columnLayer = null;
    this._columnScope = {
      writes: 0,
      sending: false,
      next: null,
      idle: null
    };
    this.sequence = 0;
    this.epoch = 0;
    this.pending = null;
    this.hostPort = null; // Whether a projection has arrived. Until one has, the counts the host
    // wrote in the markup are left alone.

    this._answered = false;

    this._bound = event => this._onEvent(event);

    this._seenEvents = new WeakSet();
    this.attachShadow({
      mode: "open"
    });
    this.shadowRoot.innerHTML = `
          <style>
            :host { display: block; }
            [part="layout"] { display: grid; gap: var(--sf-data-view-gap, var(--sf-space-3)); }
            /* The list head holds the top while the list scrolls (C328; view
               round 13, VHF-15): the search, the filter fields and the view's
               strip stay, the title row leaves (--sf-view--head-offset is
               minus its height and the gap under it, measured by js/head.js).
               The table's head sticks right under it (--sf-view--stuck-head,
               the part of the head that stays). In the page or in a scrolling
               box around the view alike: a sticky part binds to the nearest
               scroll container. A view without the list head says 0, so a
               list inside another view's record card is not pushed down.
               Under a fixed bar of the page (AN-3, view round 15) both go
               down by --sf-admin-shell-stick, which the Admin set's
               sf-admin-shell writes (its bar and the phone top line); absent,
               it is 0 and nothing moves.
               Without the title row (no-heading, view round 34 D1; owner
               remark R13, VL-112) no row gap stays above the head row, so
               the stuck head holds the top one row gap lower
               (--sf-view--head-inset, the head's own row gap; 0 on a view
               with the title row and on a view inside another), and a strip
               of the head's surface fills that gap. The strip (the layout's
               ::before, drawn only while the head is) stands in the head's
               own cell, under the head, and sticks at the line itself: at
               rest the head covers it and nothing is added above the head;
               scrolled, the head stops first and the strip comes out above
               it. */
            :host { --sf-view--stuck-head: 0px; --sf-view--head-inset: 0px; }
            :host([head="list"][no-heading]:not([no-heading="false"])) { --sf-view--head-inset: var(--sf-space-1\\/2); }
            :host([head="list"]) [part="head"] {
              position: sticky;
              inset-block-start: calc(var(--sf-admin-shell-stick, 0px) + var(--sf-view--head-offset, 0px) + var(--sf-view--head-inset, 0px));
              z-index: 20;
              background-color: var(--sf-view-head--background-color, var(--sf-surface-page));
            }
            :host([head="list"][no-heading]:not([no-heading="false"])) [part="head"] { grid-column: 1; grid-row: 1; }
            :host([head="list"][no-heading]:not([no-heading="false"])) [part="layout"]:has(> [part="head"]:not([hidden]))::before {
              content: "";
              grid-column: 1;
              grid-row: 1;
              position: sticky;
              inset-block-start: var(--sf-admin-shell-stick, 0px);
              align-self: start;
              block-size: var(--sf-view--head-inset, 0px);
              z-index: 20;
              background-color: var(--sf-view-head--background-color, var(--sf-surface-page));
            }
            [part="toolbar"] { display: flex; flex-wrap: wrap; gap: var(--sf-data-view-toolbar-gap, var(--sf-space-2)); }
            /* Hidden means hidden: the toolbar's own display beat the hidden
               attribute, and a related list in a record panel (chrome="")
               showed the bare fallback search above its rows (Larena,
               2026-10-14). */
            [hidden] { display: none !important; }
            /* Files from the computer over a view that takes them (accept-files):
               a dashed zone over the list says where they go. */
            [part="drop"] {
              position: absolute; inset: 0; z-index: 20;
              display: grid; place-items: center;
              border: var(--sf-focus--width, 2px) dashed var(--sf-data-view-drop-border-color, var(--sf-primary));
              border-radius: var(--sf-radius--surface);
              background: var(--sf-data-view-drop-background-color, color-mix(in srgb, var(--sf-primary-container) 80%, transparent));
              color: var(--sf-data-view-drop-color, var(--sf-on-primary-container));
              font: var(--sf-weight--medium) var(--sf-text-size-1) / var(--sf-text-height-1) var(--sf-text--family);
              pointer-events: none;
            }
            /* What the view is doing is announced, not laid out. It used to be
               a line above the table, which said "No data" over a table
               whose own body says the same, and pushed everything down by its
               height every time a search found nothing. */
            [part="status"] {
              position: absolute;
              inline-size: var(--sf-px);
              block-size: var(--sf-px);
              margin: calc(var(--sf-px) * -1);
              padding: 0;
              overflow: hidden;
              clip-path: inset(50%);
              white-space: nowrap;
              border: 0;
            }
            /* A notice is a message about an action. It used to float over the
               top of the card, which moved nothing but covered the search, the
               create button and the filters -- the consumer was right that this
               is worse than a shifted table. It stands in the corner of the
               window now, over the page and over none of the controls, and it
               goes away by itself. Slotted from the light DOM because the
               Framework's styles -- sf-toast's among them -- do not cross a
               shadow boundary. */
            slot[name="notice"]::slotted(*) {
              position: fixed;
              inset-block-end: var(--sf-space-3);
              inset-inline-end: var(--sf-space-3);
              max-inline-size: var(--sf-measure-44, calc(44 * var(--sf-text--size-1) / 2));
              /* One above the menus: they share the top step, and a refusal
                 answering a menu choice opened under the menu that asked. */
              z-index: calc(var(--sf-layer--popover, 90) + 1);
            }
            /* The head's bar row (C453, R55): while it shows, the gap under
               the head is the head's row gap, so the views row, the bar and
               the table head stand --sf-space-1/2 apart. */
            :host([data-sf-view-bulk-row]) [part="head"] {
              margin-block-end: calc(var(--sf-space-1\\/2) - var(--sf-data-view-gap, var(--sf-space-3)));
            }
            /* The band of bulk controls is the last strip of the card and holds
               the bottom of the window while the card runs past it. It is
               slotted rather than built in here: the Framework's own styles do
               not cross a shadow boundary, so the band lives in the light DOM
               where they reach it, and this layout is what contains it. */
            slot[name="bulk"]::slotted(*) {
              position: sticky;
              inset-block-end: 0;
              z-index: 30;
            }
            /* The first paint (standard 1.3.8 §5.4): until the host's first
               answer the view is its skeleton, slotted from the light DOM
               where a server printed it (static/<template>/<example>.html)
               or where the view drew it, and the layout stands back. */
            :host([data-sf-awaiting]) [part="layout"] { display: none; }
            :host(:not([data-sf-awaiting])) slot[name="first-paint"] { display: none; }
            /* The list's footer (C97 (5)): "41–60 of 240 · 20 per page ▾ · ‹ [3] of 12 ›"
               in one row, as tall as the size ladder says -- the control height
               of the step, the row's padding above and below it and the line
               under it, the same sum sf-pagination publishes as
               --sf-pagination-block-size-<step>. The range and the page size
               (slot footer) take the room at the start, the page field stands
               last; where the two do not fit, the page field wraps to a line
               of its own and still ends there. */
            /* C404 (the list's look, owner 2026-11-21): the footer is the
               list's last band -- no gap above it and no line of its own --
               the range at the start, the page numbers in the centre, "20 per page"
               at the end (three columns, the outer two as wide as each
               other); under 37.5rem of the list two columns, the page numbers
               on a line of their own in the centre
               (data-sf-view-footer-narrow, written by the view). */
            [part="footer"] {
              --sf-view--footer-control-height: var(--sf-ui-1--control-height);
              display: grid;
              grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
              align-items: center;
              gap: var(--sf-space-1\\/2) var(--sf-space-1);
              box-sizing: border-box;
              min-block-size: calc(2 * var(--sf-space-1\\/2) + var(--sf-view--footer-control-height));
              margin-block-start: calc(-1 * var(--sf-data-view-gap, var(--sf-space-3)));
              padding-block: var(--sf-space-1\\/2);
            }
            :host([data-sf-view-footer-narrow]) [part="footer"] { grid-template-columns: minmax(0, 1fr) auto; }
            :host([size="1/2"]) [part="footer"] { --sf-view--footer-control-height: var(--sf-ui-1\\/2--control-height); }
            /* A footer with no page row in it (the page row hidden: a tree, a
               failed or refused list) draws nothing, not an empty line. */
            /* A board and cards have no page row but say their count
               (data-sf-view-footer-count, view round 7). */
            :host(:not([data-sf-view-footer-count])) [part="footer"]:has(> slot[name="pagination"][hidden]) { display: none; }
            slot[name="footer"]::slotted(*) { min-inline-size: 0; }
            /* "Show more" right under the last row, across the list (D1):
               12 under the rows, not the layout's gap -- half a space step
               with a floor of 12 (--sf-b2), as the fields' value inset (C77):
               the half step is 8 below 60rem, and the register's VL-12 asks
               12 at 768 too (view round 17, VN-3). The page numbers stay in
               the footer below it ("Together"), or go ("Show more",
               "Endless"). */
            slot[name="more"]::slotted(*) {
              margin-block-start: calc(-1 * var(--sf-data-view-gap, var(--sf-space-3)));
              padding-block: max(var(--sf-space-1\\/2), var(--sf-b2));
            }
            /* 8 under the rows on a phone (D1, VL-12). */
            :host([data-sf-view-footer-narrow]) slot[name="more"]::slotted(*) { padding-block: var(--sf-space-1\\/3); }
            slot[name="more"]::slotted([hidden]) { display: none; }
            slot[name="pagination"]::slotted([data-sf-view-paging-off]) { display: none; }
            /* The parts' places in the grid are the light DOM sheet's
               (js/first-paint.css): the hosts there are display: contents. */
          </style>
          <slot name="first-paint"></slot>
          <section part="layout" style="position: relative">
            <!-- The author's toolbar, or nothing (VF-3, set standard 7.9): the view
                 drew a raw search, view select and buttons with Russian words in
                 its shadow root when the slot was empty, which consumers hid with
                 an empty <span slot="toolbar">. The table draws the search and
                 the saved views itself, with SIMAI Framework controls. -->
            <!-- The list head (head="list", C297, C299-C301): the title row and
                 the head row, drawn in the light DOM by js/head.js. -->
            <div part="head" hidden><slot name="head"></slot></div>
            <div part="toolbar" hidden><slot name="toolbar"></slot></div>
            <div part="status" role="status" aria-live="polite" hidden></div>
            <div part="drop" hidden></div>
            <slot name="content"></slot>
            <slot name="show-all"></slot>
            <slot name="more"></slot>
            <div part="footer"><slot name="footer"></slot><slot name="pagination"></slot></div>
            <slot name="bulk"></slot>
            <slot name="notice"></slot>
            <slot name="dialog"></slot>
          </section>`;
  } // ---------- the manifest's values and settings (§4) ----------


  get total() {
    return this._total ?? 0;
  }

  set total(value) {
    this._total = value;
  } // The vocabulary's data state of the list (§3): ready for populated,
  // refused for no access.


  get state() {
    if (this._queryRefused) return "refused";
    return DATA_STATES[this._dataState] ?? "idle";
  } // The row the page has open, marked in the table (aria-current).


  get current() {
    return this._current ?? "";
  }

  set current(id) {
    this._current = id === null || id === undefined ? "" : String(id);
    if (this.table) this.table.current = this._current;
    if (this.layoutKind === "cards" && this.cards) this.cards.current = this._current;
    const calendar = this.layoutKind === "calendar" ? (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this) : null;
    if (calendar) calendar.current = this._current;
  }

  get selected() {
    return this._current || undefined;
  } // The record beside `id` in the order the view shows now (C305 (4)): the
  // record card asks the page for its neighbour (sf-view-properties-step)
  // and the page asks this, so the card never reads the list. Null at an end
  // or for a record the view does not show.


  recordBeside(id, direction = "next") {
    // A board's order is its lanes', left to right, top to bottom.
    const rows = this.layoutKind === "board" ? (this.board?.boardLanes ?? this.boardLanes ?? []).filter(lane => !lane.hidden).flatMap(lane => lane.records ?? []) : this.layoutKind === "calendar" ? (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOrder)(this) : this.cappedRecords ?? [];
    const at = rows.findIndex(record => String(record?.id) === String(id));
    if (at < 0) return null;
    const next = rows[at + (direction === "previous" ? -1 : 1)];
    return next ? String(next.id) : null;
  } // The record card beside the list (C305 (4), view round 2): record-card
  // names an sf-view-properties panel of the page by id. A record opened
  // from the table, the list or the board (sf-view-open, unless a listener
  // refused it) then opens in that card -- docked beside the list from 64rem
  // (the view marks itself data-sf-drawer-dock-host when the page marked
  // nothing), the row marked current -- instead of the host's record.open;
  // the card's steps (Alt+Down / Alt+Up) go to recordBeside, and its close
  // gives the focus back to the row. Without record-card nothing changes.


  get recordCard() {
    const id = this.getAttribute?.("record-card");
    if (!id) return null;
    const root = this.getRootNode?.();
    const card = root?.getElementById?.(id) ?? globalThis.document?.getElementById?.(id) ?? null;
    return (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.isTag)(card, "sf-view-properties") ? card : null;
  } // «Настройки полей записи» of the list head (C301) opens the first record
  // in its card, straight in the arranging mode (C311 (1), RC-4): one place
  // for the card's arrangement, one per entity whatever the layout (C311
  // (3)). It drew a fields panel of its own with entity.fields.save. A page
  // without a record card beside the list hears settings-open.
  // View round 35: settings-open {id: "record-fields"} is raised always and
  // first, and can be refused -- a host that keeps the entity's fields on a
  // page of its own calls preventDefault and goes there; the card then does
  // not enter its arranging mode. Not refused, everything is as it was.


  async openRecordSettings() {
    if (this.sfEmit("settings-open", {
      id: "record-fields"
    }, {
      cancelable: true
    }) === false) return null;
    const card = this.recordCard;
    const rows = this.layoutKind === "board" ? (this.board?.boardLanes ?? this.boardLanes ?? []).filter(lane => !lane.hidden).flatMap(lane => lane.records ?? []) : this.cappedRecords ?? [];
    const first = this._cardOpen ?? (rows[0]?.id != null ? String(rows[0].id) : null);
    if (!card || !first) return null;

    const ready = () => card.getAttribute("record-id") === first && card.getAttribute("data-state") === "ready" && card.record;

    const shown = ready() ? Promise.resolve() : new Promise(done => {
      const heard = event => {
        if (event.detail?.state !== "ready" || card.getAttribute("record-id") !== first) return;
        card.removeEventListener("sf-view-properties-state", heard);
        done();
      };

      card.addEventListener("sf-view-properties-state", heard);
    });
    if (this._cardOpen !== first) this._openRecord(first, {
      action_id: "view",
      record_ids: [first],
      record_id: first
    }, {}, {
      ask: false
    });
    await shown;
    return card.configuring ? true : card.startConfiguringView?.() ?? false;
  } // One way a record of the list opens (vocabulary §5 open {id}).
  // A card that browses its pictures says the one shown (C443): the page
  // that opens the record hears it on sf-view-open {id, picture, picture_src}.
  // A person's press on another record over unsaved work in that card is the
  // card's to answer first (since 1.54.0): until it lets go nothing is raised
  // and the current record stays marked. `ask` false: a script opens it.


  _openRecord(id, detail, shown = {}, {
    ask = true
  } = {}) {
    const card = this.recordCard;
    if (ask && card?._leaveFor?.(String(id), () => this.isConnected ? this._openRecord(id, detail, shown, {
      ask: false
    }) : null)) return null; // Without a card beside the list the page opens the record itself --
    // on sf-view-open (refusing it) or on record.open -- in a panel of its
    // own, whose close is watched for the focus.

    if (!card) this._watchHostRecordClose(String(id));
    const allowed = this.sfEmit("open", {
      id,
      ...shown
    }, {
      cancelable: true
    });
    if (!allowed) return null;
    if (!card) return this._raise("record.open", detail);
    return this._openBeside(card, String(id));
  } // A record the page or the host opened in a panel of its own (sf-view-open
  // refused, or record.open; no record-card): when that panel closes (sf-view-properties-close, Escape
  // or ×) and the host removes it, the focus fell to the page's body (view
  // round 5 R5-1, 12/12 runs). The focus goes back to the record's row, as
  // it does from the card beside the list -- only when it was lost, so a
  // host that placed it somewhere keeps its choice (WCAG 2.4.3).


  _watchHostRecordClose(id) {
    this._hostRecordOpen = id;
    const root = globalThis.document;
    if (!root?.addEventListener || this._onHostRecordClose) return;

    this._onHostRecordClose = event => {
      const open = this._hostRecordOpen;
      if (!open || !this.isConnected) return;
      const named = event.target?.getAttribute?.("record-id");
      if (named != null && named !== "" && String(named) !== open) return;
      this._hostRecordOpen = null;
      globalThis.setTimeout?.(() => {
        const active = root.activeElement;
        const lost = !active || active === root.body || active === root.documentElement || !active.isConnected;
        if (lost && this.isConnected) this._focusRecord(open);
      }, 0);
    };

    root.addEventListener("sf-view-properties-close", this._onHostRecordClose);
  } // The focus on a record of the list: its card on a board or in cards, its
  // day in a calendar, its row in the table.


  _focusRecord(id) {
    const board = this.layoutKind === "board" ? this.board : null;
    const cardOf = board?.querySelector?.(`.sf-view-board__card[data-id="${globalThis.CSS?.escape ? CSS.escape(id) : id}"]`);
    const cardsCard = this.layoutKind === "cards" ? this.cards?.querySelector?.(`.sf-view-cards__card[data-id="${globalThis.CSS?.escape ? CSS.escape(id) : id}"]`) : null;
    const calendar = this.layoutKind === "calendar" ? (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this) : null;
    if (cardOf ?? cardsCard) (cardOf ?? cardsCard).focus?.({
      preventScroll: true
    });else if (calendar) calendar.focusRecord?.(id);else this.table?.focusRow?.(id, {
      focus: true
    });
  }

  _openBeside(card, id) {
    if (!globalThis.document?.querySelector?.("[data-sf-drawer-dock-host]")) this.setAttribute("data-sf-drawer-dock-host", ""); // Decided as the card opens; a step to the next record keeps it.

    if (card.getAttribute("open") !== "true") card.toggleAttribute("data-sf-view-card-over", this._cardGoesOver(card));

    this._wireCard(card);

    this._cardOpen = id;
    this.current = id;
    card.setAttribute("record-id", id);
    card.removeAttribute("hidden");
    card.setAttribute("open", "true");
    return {
      answer: "applied",
      record_id: id
    };
  } // RV4-3 (DEV msg-1f111575, C399 allows both): opening a record must not
  // move the list. A card docked beside the list narrows it by the card's
  // width; where the list head would then wrap (its row to two rows, the
  // chips to a second line) or the table turn into phone rows, the list grew
  // by 44-150 px and its rows moved (+44 at 1440, +88 at 1280, phone rows at
  // 1100). There the card opens over the list instead; where the list keeps
  // its head on one row and its table, the card docks and reserves its width.


  _cardGoesOver(card) {
    const width = card.dockWidth?.() ?? 0;
    if (!(width > 0) || !card.docksBesideList?.()) return false;
    const room = this.getBoundingClientRect?.().width ?? 0;
    if (!(room > 0)) return false;
    const table = this._layoutTag() === "sf-view-table" ? this.table : null;
    const below = Number(table?.getProp?.("listBelow")) || 600;
    if (table && !table.isNarrow && room - width < below) return true;
    if (this.listHead && this._head && !this._head.fitsNarrower(width)) return true;
    return false;
  }

  _wireCard(card) {
    if (this._wiredCard === card) return;

    if (this._wiredCard) {
      this._wiredCard.removeEventListener("sf-view-properties-step", this._onCardStep);

      this._wiredCard.removeEventListener("sf-view-properties-close", this._onCardClose);
    }

    this._wiredCard = card;

    this._onCardStep ??= event => {
      if (event.defaultPrevented || event.currentTarget !== this._wiredCard) return;
      const detail = event.detail ?? {};
      const from = String(detail.record_id ?? this._cardOpen ?? ""); // A host that names the neighbour (record-neighbours) gave it: the
      // card opens it itself. Otherwise the view's order gives it.

      const next = detail.next_record_id ? String(detail.next_record_id) : this.recordBeside(from, detail.direction);
      if (!next) return;
      this._cardOpen = next;
      this.current = next;
      if (!detail.next_record_id) event.currentTarget.setAttribute("record-id", next); // A step taken from the list moves the list's place with it.

      if (this._stepFromList) {
        const board = this.layoutKind === "board" ? this.board : null;
        const cardOf = board?.querySelector?.(`.sf-view-board__card[data-id="${globalThis.CSS?.escape ? CSS.escape(next) : next}"]`);
        if (cardOf) cardOf.focus?.({
          preventScroll: false
        });else this.table?.focusRow?.(next, {
          focus: true,
          reveal: true
        });
      }
    };

    this._onCardClose ??= event => {
      if (event.defaultPrevented || event.currentTarget !== this._wiredCard) return;
      const id = this._cardOpen;
      this._cardOpen = null;
      this.current = ""; // The card asks its page to close it and never closes itself
      // (vocabulary §5 close): the view placed it, so the view closes it
      // (VR2-2: × and Escape gave the focus back and left the panel open).

      event.currentTarget.setAttribute("open", "false");
      if (!id) return; // The focus goes back to the record it was opened from.

      globalThis.setTimeout?.(() => this._focusRecord(id), 0);
    };

    card.addEventListener("sf-view-properties-step", this._onCardStep);
    card.addEventListener("sf-view-properties-close", this._onCardClose);
  } // The actions offered for the marked rows, [{id, label}] (component.json
  // settings.bulk-actions). A page writes them on its page row's markup
  // (actions="publish:Опубликовать|…"); an assembly that places the bare view
  // gives them here, their words from its language file (§11.3), and the view
  // hands them to its page row.


  get bulkActions() {
    return this._bulkActions ?? [];
  }

  set bulkActions(list) {
    this._bulkActions = Array.isArray(list) ? list.filter(item => item && (item.id ?? item.value)) : [];

    this._syncSelects(); // None left (LV4-3): no boxes, no bar, and the marks go with them;
    // the marks would otherwise keep «Выбрано N» with nothing to do.


    if (!this.hasBulkActions) {
      if (this.markedIds?.length || this.table?.getSelectedRecordIds?.()?.length) this.clearSelection?.();
      this._renderBulkBand?.();
    }
  } // Actions given or taken away bring or take the boxes (VHF-11), whether
  // they come as bulkActions or on the page row's actions attribute, now or
  // after the first draw.


  _syncSelects() {
    const selects = this.selects();
    const table = this.table;

    if (table && !hostWroteOff(table, "selectable")) {
      const on = selects && this._queryRefused !== true;
      table.setAttribute("selectable", on ? "true" : "false"); // Rows drawn before carry no box cell: the table writes them when
      // rows are set, so the rows it has are set again (the head showed
      // the box column over rows without boxes).

      const rows = on ? table.getTableData?.().rows ?? [] : [];
      if (rows.length && rows.some(row => row && typeof row === "object" && row.select === undefined)) table.setRows?.(rows.map(row => ({ ...row
      })));
    }

    if (this.layoutKind === "board") this._syncBoard?.();
    if (this.layoutKind === "cards") (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.syncCards)(this); // C454 (R46): bulk actions the page gives before the host's first
    // answer declare the boxes, so the first paint holds their column; it
    // was drawn without it, and the data moved every cell 50 px along.

    const skeleton = this.getAttribute("data-sf-awaiting") !== null ? this.querySelector?.(':scope > .sf-data-view-skeleton[slot="first-paint"]') : null;
    const held = selects && !(table && hostWroteOff(table, "selectable"));
    if (skeleton && skeleton.hasAttribute("data-select") !== held) skeleton.innerHTML = this._firstPaintMarkup(skeleton);
  } // C97-3 (Larena answers 2026-12-04, view round 26): the same list as a
  // JSON attribute, bulk-actions='[{"id":"publish","label":"Опубликовать"}]',
  // so markup a server writes (a lock that lists the view's attributes) can
  // carry it. Read when the view connects and whenever the attribute
  // changes; the property set later wins until the attribute changes again.
  // Not JSON or not a list: nothing is taken, and the console says why.
  // Removed: the actions it gave go.


  _readBulkActionsAttribute() {
    const raw = this.getAttribute("bulk-actions");
    if (raw === this._bulkAttributeRead) return;
    this._bulkAttributeRead = raw;

    if (raw === null) {
      if (this._bulkFromAttribute) {
        this._bulkFromAttribute = false;
        this.bulkActions = [];
      }

      return;
    }

    let list = null;

    try {
      list = JSON.parse(raw);
    } catch {
      list = null;
    }

    if (!Array.isArray(list)) {
      console.warn(`sf-view: bulk-actions is not a JSON list of {id, label} and is not taken: ${raw.slice(0, 80)}`);
      return;
    }

    this._bulkFromAttribute = true;
    this.bulkActions = list;
  }

  get selection() {
    return this._layoutTag() === "sf-view-table" ? this.table?.selection ?? [] : this._layoutSelection();
  } // The list and its page row when the author slots none: drawn in the light
  // DOM, assigned to the layout's slots, so the Framework's styles reach them
  // (VF-3). They were the slots' fallback content inside the shadow root, where
  // no stylesheet of the page arrives: the table's toolbar, rows and boxes and
  // the page row drew unstyled -- the search text 6 px from its icon, raw
  // checkboxes. An element the author slots later takes the place of the view's.


  _lightDefaults() {
    // A board (layout="board", BD-1) is its content and has no page row:
    // each lane has its own «Показать ещё» (C304).
    // Cards (layout="cards") too: «Показать ещё» is under their grid (C306);
    // and the calendar, whose period is its own window (C307).
    const board = this.layoutKind === "board" || this.layoutKind === "cards" || this.layoutKind === "calendar"; // The cards have the table's page row (list study v2, LV2-6): their
    // pages and «Показать ещё» are the list's, as D1 draws them.

    const noPageRow = this.layoutKind === "board" || this.layoutKind === "calendar";
    const defaults = [["content", "sf-view-table", {}], ["pagination", "sf-pagination", {
      appearance: "field"
    }]];
    if (board) defaults[0][1] = LAYOUTS.get(this.layoutKind);

    for (const [slot, tag, attributes] of defaults) {
      // A part the view does not draw (chrome without pagination, an
      // embedded list) gets no default element: it would print a page
      // row nobody sees into the first paint.
      if (slot === "pagination" && (noPageRow || !this.renders("pagination"))) {
        [...(this.children ?? [])].filter(child => child.getAttribute?.("slot") === slot && child.hasAttribute?.("data-sf-view-default")).forEach(child => child.remove());
        continue;
      } // The layout hold (VSA-5) stands in the list place only while the
      // layout's code loads; the layout's own element is made beside it.


      const own = [...(this.children ?? [])].filter(child => child.getAttribute?.("slot") === slot && !child.hasAttribute?.("data-sf-layout-hold"));
      const mine = own.filter(child => child.hasAttribute?.("data-sf-view-default"));

      if (own.length > mine.length) {
        mine.forEach(child => child.remove());
        continue;
      }

      if (mine.length) continue;
      const element = document.createElement(tag);
      element.setAttribute("slot", slot);
      element.setAttribute("data-sf-view-default", "");

      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);

      this.append(element);
    } // A host without MutationObserver (a server render, a test DOM) keeps the
    // defaults it was connected with.


    if (!this._defaultsWatch && typeof MutationObserver === "function") {
      this._defaultsWatch = new MutationObserver(() => this._lightDefaults());

      this._defaultsWatch.observe(this, {
        childList: true
      });
    }
  } // The layout the view draws (BD-1): the registry's name for its layout
  // attribute; an unknown one warns once and is the table.


  get layoutKind() {
    const written = this.getAttribute?.("layout");
    if (written === null || written === undefined || written === "") return "table";
    const name = layoutName(written);
    if (LAYOUTS.has(name)) return LAYOUT_KINDS[LAYOUTS.get(name)] ?? name;
    this._layoutWarned ??= new Set();

    if (!this._layoutWarned.has(name)) {
      this._layoutWarned.add(name);

      console.warn(`sf-view: layout "${written}" is not a layout of the view set; the table draws it (layouts: ${[...LAYOUTS.keys(), ...Object.keys(LAYOUT_ALIASES)].join(", ")})`);
    }

    return "table";
  } // The kind of the layout the page wrote when the view was connected (no
  // switch, no person's state): null before it is connected.


  get pageLayoutKind() {
    if (this._pageLayout === undefined) return null;
    const written = this._pageLayout;
    if (written === null || written === "") return "table";
    const name = layoutName(written);
    return LAYOUTS.has(name) ? LAYOUT_KINDS[LAYOUTS.get(name)] ?? name : "table";
  }

  static registerLayout(name, tag) {
    if (!/^[a-z][a-z0-9-]*$/u.test(String(name)) || !/^sf-[a-z0-9-]+$/u.test(String(tag))) throw new TypeError("A layout is a name and an sf- element");
    LAYOUTS.set(String(name), String(tag));
  }

  static get layouts() {
    return Object.fromEntries(LAYOUTS);
  } // Whether the view draws a display kind in this page (the layout
  // registry): table, list and auto are the table's; board, cards and
  // calendar are their elements', and a layout a product registers
  // (registerLayout) is its element's -- each only when that element is in
  // the running set: defined, or a rule the Loader can fetch (cl-<name>). A
  // kind that is not is hidden by the list head (VR3-1, DEV's decision).


  canDrawLayout(kind) {
    const tag = LAYOUTS.get(layoutName(kind));
    if (!tag) return false;
    if (tag === "sf-view-table") return true;
    return Boolean(globalThis.customElements?.get?.(tag) || globalThis.SF?.RuleLoader?.[tag.replace(/^sf-/u, "cl-")]);
  } // The display kind switched live (the list head's Таблица / Доска, or a
  // page): the content element is swapped for the layout's own, the marked
  // records and the open record card stay, what is already known is drawn at
  // once and the host is asked again with the new layout's query (a board's
  // lane window). Answers an outcome; a kind the registry does not hold is
  // refused and nothing changes.


  switchLayout(kind, {
    refresh = true
  } = {}) {
    const name = layoutName(kind);
    if (!LAYOUTS.has(name)) return {
      outcome: "refused",
      reason: "layout-unavailable"
    }; // A switch is a choice of the kind (the list head's switch, a saved
    // view opened, the page's or the host's call): the open view's stored
    // layout no longer opens over it (R19). Only that opening is not.

    if (!this._storedSwitch) this._kindChosen = true;

    const fromTag = this._layoutTag();

    const toTag = LAYOUTS.get(name); // The table's own layout (auto, list or table) as the page wrote it
    // before the first switch, given back when «Таблица» is chosen.

    if (this._tableLayout === undefined) this._tableLayout = fromTag === "sf-view-table" ? this.getAttribute("layout") : null; // What was marked under another query ends before the kind leaving keeps its own.

    if (fromTag !== toTag) {
      this._sameViewNamed();

      this._keepChoice();
    }

    const marked = this._layoutSelection(); // Back to the table: the layout the page wrote for it (auto, list or
    // table), or none -- the table's own default, as before the board.


    const own = tableLayout(this._tableLayout) ? this._tableLayout : null;
    const written = toTag === "sf-view-table" ? name === "table" ? own : name : LAYOUT_KINDS[toTag] ?? name;

    if (fromTag !== toTag) {
      // The record first on screen stays on screen (LV2-8): the new
      // kind opens on the page that holds it, in its own page size, so
      // the page row and the records never disagree. It is held over
      // switches back and forth until the person turns a page or asks
      // anything else: table page 2 -> cards 1-24 -> table page 2.
      const perBefore = Number(this.query?.per_page) || VIEW_DEFAULT_PAGE_SIZE;
      this._anchorFirst ??= ((Number(this._runStart ?? this.query?.page) || 1) - 1) * perBefore + 1;
      this._keepFirst = this._anchorFirst; // Marks belong to the presentation (owner decision C413, view
      // round 15m; it replaces the carry of C298 / LV2-2 and VR14-1):
      // the kind leaving keeps its own marks, the drawn ones as it
      // shows them, for its other pages and for when it comes back;
      // the kind coming in starts from its own, never from these. Its
      // «Выбраны все N» is its own too.

      this._noteMarks([...this._drawnIds(fromTag)], marked);

      (this._allMarkedOf ??= {})[marksKind(fromTag)] = this._keepChoice(); // The incoming kind's own marks are held until the switch's own
      // query answers: a table drawn with the records the other kind
      // showed, then cleared by its new result, says «none marked» for
      // rows that are its marks.

      const coming = this._marksOf?.[marksKind(toTag)]; // The board and the calendar hold theirs themselves, so the first time too: what is
      // marked on the way is looked at again with the answer's records (_onOwnMarked).

      this._ownHeld = coming && coming.key === this._markKey() && coming.ids.size ? [...coming.ids.values()] : toTag === "sf-view-board" || toTag === "sf-view-calendar" ? [] : null;
      this._ownHeldSequence = this.sequence;

      this._takeForAll(this._allMarkedOf?.[marksKind(toTag)]); // The cards ask their own page size (24, C306) and the calendar
      // asks days, not pages: the list's page size is kept while either
      // is on screen and comes back with the table or the board (the
      // calendar's query has none, and the page row's own default was
      // asked after it).


      if (OWN_PAGING.has(toTag)) this._perPageOfList ??= {
        value: this.query?.per_page
      };else if (this._perPageOfList) {
        if (this._perPageOfList.value === undefined) delete this.query.per_page;else this.query.per_page = this._perPageOfList.value;
        this._perPageOfList = null;
      }
      if (toTag === "sf-view-table") this.query.page = pageHolding(this._keepFirst, this.query.per_page);else if (!OWN_PAGING.has(toTag)) this.query.page = 1;
      if (toTag !== "sf-view-cards") this._keepFirst = null;
      if (this.query && typeof this.query === "object") delete this.query.window;
    }

    this._drawnTag ??= fromTag;
    if (written === null) this.removeAttribute("layout");else this.setAttribute("layout", written); // The query names the kind drawn (V5): a switch by a call left the
    // query, and the list head's switch, on the kind before.

    const drawnKind = this.layoutKind;
    if (this.query && typeof this.query === "object" && this.query.view && typeof this.query.view === "object" && this.query.view.type !== drawnKind) this.query = { ...this.query,
      view: { ...this.query.view,
        type: drawnKind
      }
    };
    if (fromTag !== toTag) this._countMarks(this.markedIds.length); // The list's bar follows the kind on screen at once (one bar).

    if (fromTag !== toTag && this._bulkBar) this._renderBulkBand(); // refresh: false is for a caller that asks the host itself next.

    if (refresh && this.isConnected) this.refresh("layout-change");
    return {
      outcome: "applied",
      layout: this.layoutKind
    };
  } // The element the current layout draws with: sf-view-table for auto,
  // table and list, else the registry's element.


  _layoutTag() {
    return LAYOUTS.get(this.layoutKind) ?? "sf-view-table";
  } // The marks of the presentation on screen (C413): each kind (table,
  // board, cards, calendar) keeps its own, kept as before by the search and
  // the filters they were made under (_markKey).


  get _marks() {
    return this._marksOf?.[marksKind(this._layoutTag())] ?? null;
  }

  set _marks(value) {
    (this._marksOf ??= {})[marksKind(this._layoutTag())] = value;
  } // The ids of the records a kind draws now.


  _drawnIds(tag) {
    const records = tag === "sf-view-board" ? (this.boardLanes ?? []).flatMap(lane => lane.records ?? []) : tag === "sf-view-calendar" ? [...(this._calendarRecords ?? []), ...(this._calendarUndated ?? [])] : tag === "sf-view-cards" ? this.records ?? [] : this.cappedRecords ?? [];
    return new Set(records.map(record => String(record?.id)));
  } // The marked records of the layout on screen (table, board, cards or
  // calendar), as ids.


  _layoutSelection() {
    const tag = this._layoutTag();

    if (tag === "sf-view-board") return this.board?.selected ?? [];
    if (tag === "sf-view-cards") return this.cards?.selected ?? [];
    if (tag === "sf-view-calendar") return (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this)?.selected ?? [];
    return this.table?.selection ?? [];
  } // The content element the layout draws with. A view-made table or board
  // of the other layout is replaced by the layout's own; the page's own
  // element of the other layout (a table it slotted with its filter fields
  // and create items) is parked -- kept, out of every slot, so it draws
  // nothing -- and comes back when its layout does. What is known is drawn
  // into the new element at once.


  _swapContent() {
    const want = this._layoutTag();

    const children = [...(this.children ?? [])];

    for (const child of children) {
      if (child.getAttribute?.("slot") !== "content" || (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.isTag)(child, want) || child.hasAttribute?.("data-sf-layout-hold")) continue;
      if (child.hasAttribute?.("data-sf-view-default") || child.hasAttribute?.("data-sf-view-made")) child.remove();else {
        child.setAttribute("slot", "sf-view-parked");
        child.toggleAttribute("data-sf-view-parked", true); // A page that wrote layout="board" over its own sf-view-table
        // (the markup a host with the list head writes) is told once
        // that the board draws and the table waits for «Таблица»
        // (VR2-5); a switch made by a person parks it silently.

        if (!this._answered && !this._parkedWarned && want !== "sf-view-table") {
          this._parkedWarned = true;
          console.warn(`sf-view: layout="${LAYOUT_KINDS[want] ?? this.layoutKind}" draws ${want}; the page's ${child.localName} in slot "content" is kept for its layout and shows when that layout is chosen`);
        }
      }
    }

    for (const child of children) {
      if (child.hasAttribute?.("data-sf-view-parked") && (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.isTag)(child, want)) {
        child.removeAttribute("data-sf-view-parked");
        child.setAttribute("slot", "content");
      }
    } // What the board knew becomes the list's records for the other layouts.


    if (this._drawnTag === "sf-view-board" && want !== "sf-view-board" && this.boardLanes?.length) {
      this.records = this.boardLanes.flatMap(lane => lane.records ?? []);
    }

    this._drawnTag = want;

    this._lightDefaults();

    if (want === "sf-view-board") {
      this._askForParts(["sf-view-board"]); // The lanes of the last answer, if the host sent any, draw now.


      this._boardFresh = Array.isArray(this.boardLanes) && this.boardLanes.length > 0;
    } else if (want === "sf-view-cards") {
      this._askForParts(["sf-view-cards"]);
    } else if (want === "sf-view-calendar") {
      this._askForParts(["sf-view-calendar"]); // The records known draw on their days at once; the host's answer
      // for the days on screen replaces them.


      if (this._answered && Array.isArray(this.records)) {
        this._calendarRecords = copy(this.records);
        this._calendarFresh = true;
      }
    } else {
      this._askForParts(["sf-view-table", "sf-pagination"]);
    }

    this._layRowsLeft();
  } // The kind's own marks (C413), given back to its element as it shows the
  // records they name: at once from what is known, and again over the
  // answer to the switch's own query (a new result clears a table's marks).


  _applyOwnMarks() {
    // The list's bar follows the kind on screen: the table's and the
    // cards' marks, none under the board or the calendar (they draw their
    // own), so a switch never leaves two bars (owner, 2026-11-22).
    if (this._bulkBar) this._renderBulkBand(); // What the person marked in this kind, on this page and others.

    const ids = [...new Set([...(this._ownHeld ?? []), ...this.markedIds].map(String))];

    const tag = this._layoutTag();

    const returning = Boolean(this._ownHeld); // Once the switch's query answered, what was held is the kind's marks
    // again (a table drawn with the other kind's records, then cleared by
    // its new result, took them for unmarked), and its «Выбраны все N».

    if (this._ownHeld && this.pending === null && this.sequence > (this._ownHeldSequence ?? 0)) {
      const held = this._ownHeld;
      this._ownHeld = null;
      if (held.length) this._noteMarks([], held);

      this._takeForAll(this._allMarkedOf?.[marksKind(tag)]);

      this._countMarks(this.markedIds.length);

      if (this._bulkBar) this._renderBulkBand();
    } // Boxes taken away by the chrome: the marks stay kept, not shown (VL-71).


    if (!this.renders("select")) return;
    const allMarked = this._forAll; // One bar: the list's stands for the cards (owner, 2026-11-22), with
    // marks or without.

    if (tag === "sf-view-cards") this.cards?.setAttribute?.("bulk-bar", "false");

    if (tag === "sf-view-board" || tag === "sf-view-calendar") {
      // They hold their marks themselves: given back once, as the kind comes back,
      // or a list read again undid what the person marked since.
      const part = returning && this._ownMarker();

      const shown = this._drawnIds(tag); // A record the answer does not have is not marked; before the answer, and in a
      // refused list, no records is no word about them.


      const said = !this._ownHeld && !this._queryRefused;
      if (part && (said || shown.size && ids.length)) part.selected = (ids.length ? ids : part.selected ?? []).filter(id => shown.has(String(id)));
      return;
    }

    if (!ids.length && !(allMarked && tag === "sf-view-cards")) return;

    if (tag === "sf-view-cards") {
      const element = this.cards;
      if (!element || !this.records?.length) return; // The cards keep the marks of other pages (keep-selection),
      // and their own «Выбраны все N» marks every card (LV2-7).

      element.setAttribute("keep-selection", ""); // One bar: the list's stands for the cards (owner, 2026-11-22).

      element.setAttribute("bulk-bar", "false");
      element.toggleAttribute("all-selected", allMarked);
      element.selected = ids;
      this._cardsSelection = element.selected;
    } else {
      const table = this.table;
      if (typeof table?.applyRowSelection !== "function" || !this.cappedRecords?.length) return;
      const shown = new Set(this.cappedRecords.map(record => String(record?.id)));
      const marked = new Set((table.getSelectedRecordIds?.() ?? []).map(String)); // All under the filter chosen: every row of it is drawn marked.

      for (const id of allMarked ? shown : ids) if (shown.has(id) && !marked.has(id)) table.applyRowSelection(id, true);
    }
  } // The board or the calendar on screen: the two that hold their marks themselves.


  _ownMarker() {
    return this._layoutTag() === "sf-view-board" ? this.board : (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this);
  } // Marked or taken off on it while the answer to the switch is on its way: the
  // person's word goes into what is held for that answer.


  _onOwnMarked(event) {
    if (event.target !== this._ownMarker()) return;
    const shown = [...this._drawnIds(this._layoutTag())];

    this._takenOff(shown, event.detail?.ids);

    if (!this._ownHeld) return;

    this._noteMarks(shown, event.detail?.ids);

    this._ownHeld = this.markedIds;
  } // The page's own table come back to with the rows it holds: they are not given again,
  // so its boxes are what is marked, a change made on the way included.


  _takeOwnRows(table) {
    if (this.renders("select")) {
      const rows = this.cappedRecords.map(record => record?.id);
      const on = table.getSelectedRecordIds?.() ?? [];

      this._noteMarks(rows, on);

      this._ownHeld = this.markedIds;

      this._takenOff(rows, on);
    }

    this._applyOwnMarks();
  } // The same rows set again (a part switched, the host port or a setting
  // changed) keep their marks (LV4-21): the table clears its marks as it
  // takes rows, and that clear was taken for the person's; it is not heard
  // until the marks are back. VL-37: a new page of the same search keeps its
  // marks too. Both are done in this call, so what is heard after it, before
  // the next frame too, is the person's: a row taken off then was marked again.


  _seatRows(draw) {
    const reseat = this.markedIds.length > 0;
    if (reseat) this._holdMarks = (this._holdMarks ?? 0) + 1;

    try {
      draw();

      this._applyOwnMarks();
    } finally {
      if (reseat) this._holdMarks -= 1;
    }

    if (!reseat) return;

    const back = () => {
      if (this._holdMarks) return;

      this._applyOwnMarks();

      this._countMarks(this._bulkIds().length);

      this._renderBulkBand();
    };

    const frame = globalThis.requestAnimationFrame ?? (callback => setTimeout(callback, 16));

    frame(() => setTimeout(back, 0));
  } // What the person changed in «Настроить вид» for a board, the cards or
  // the calendar (the list head's own settings, saved for them at once,
  // C298): laid over the layout's options the host answers, so they show
  // at once and stay through the next answer that does not echo them yet
  // (view round 13, VHF-13).


  ownLayoutSettings(kind) {
    const own = this._head?._settings?.[kind]; // What the person set for every list of the kind (C408) under what
    // they set here.

    return { ...this.kindPreferences(kind),
      ...(own && typeof own === "object" ? copy(own) : {})
    };
  } // A layout setting changed in «Настроить вид» (VHF-13): drawn at once. A
  // board's lane field and a calendar's date field change what is asked, so
  // the list is asked again; the rest (card fields, empty lanes, the card
  // size, the colour field) is drawn from what is on screen.


  applyLayoutSettings(kind, patch = {}) {
    if (!["board", "cards", "calendar"].includes(kind) || !patch || typeof patch !== "object") return;
    if (kind !== this.layoutKind) return; // The board asks with its new lane field and draws the lanes when they
    // come; the calendar takes its new date field first, since the days
    // it asks for are its own window.

    if (kind === "board" && "lane_field" in patch) {
      this.refresh("settings-change");
      return;
    }

    this._renderProjection();

    if (kind === "calendar" && "date_field" in patch) this.refresh("settings-change");
  }

  get board() {
    const slot = this.shadowRoot?.querySelector('slot[name="content"]');
    return slot?.assignedElements?.().find(element => (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.isTag)(element, "sf-view-board")) ?? this.querySelector?.(':scope > sf-view-board[slot="content"]') ?? null;
  }

  get cards() {
    return (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.cardsOf)(this);
  }

  get table() {
    const slot = this.shadowRoot.querySelector('slot[name="content"]');
    return slot.assignedElements().find(element => (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.isTag)(element, "sf-view-table")) ?? slot.querySelector((0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view-table"));
  } // The show-all row, in the light DOM for the same reason the group bar and the
  // notice are: the Framework's stylesheets do not cross a shadow boundary, so a
  // control drawn inside the shadow comes out as a native grey button. A consumer
  // reported exactly that beside «5 of 61», and it is the same trap that had an
  // embedded table showing its icon ligatures as text.


  get showAllBand() {
    if (this._showAll?.isConnected) return this._showAll;
    const existing = this.querySelector(':scope > [slot="show-all"]');
    this._showAll = existing ?? document.createElement("div");

    this._showAll.setAttribute("slot", "show-all");

    this._showAll.classList.add("flex", "items-cross-center", "gap-1/3"); // The click is listened for on the band rather than on this element. A
    // listener on the element would see every click inside it, and the handler
    // below branches on [data-save] and [data-delete] as well -- a row that
    // happened to carry one of those would have reached the wrong branch.


    if (this._showAll.getAttribute("data-sf-bound") !== "1") {
      this._showAll.setAttribute("data-sf-bound", "1");

      this._showAll.addEventListener("click", this._bound);
    }

    if (!this._showAll.isConnected) this.append(this._showAll);
    return this._showAll;
  } // The notice: one alert at a time, in the light DOM so the Framework's own
  // styles reach it, assigned to the layout's slot so the card holds it.


  get noticeBand() {
    if (this._notice?.isConnected) return this._notice;
    const existing = this.querySelector(':scope > [slot="notice"]');
    this._notice = existing ?? document.createElement("div");

    this._notice.setAttribute("slot", "notice");

    if (!this._notice.isConnected) this.append(this._notice);
    return this._notice;
  } // What a reason code says to a person. A host that sends its own `message`
  // is believed; a reason this component knows is translated; anything else
  // is a plain sentence, with the code kept in the title for the people who
  // read codes. A code is never the message: the consumer saw
  // `minimal_cms_action_rejected` where a sentence belonged.


  _noticeText(answer = {}, {
    filterGone = false,
    intent = "",
    words = null
  } = {}) {
    const message = hostMessage(answer);
    if (message) return message; // A saved filter deleted meanwhile: there is nothing to repeat the
    // action on, whatever the reason code of the conflict says.

    if (filterGone) return (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeFilterGone", this);
    const own = words?.(answer);
    if (own) return own; // The host's own sentence wins; these are what to say when it sent
    // none. They follow the page's language like every other word.

    const keys = {
      "action-not-allowed": "noticeActionNotAllowed",
      "capability-not-provided": "noticeCapabilityNotProvided",
      "port-not-connected": "noticePortNotConnected",
      "saved-view-levels-require-port-1.1.0": "noticeSavedViewLevels",
      // The rest of the reasons simai.dataview-port 1.12.0 lists: each
      // has its own words rather than the answer's general one.
      "confirm_required": "noticeConfirmRequired",
      "not-confirmed": "noticeNotConfirmed",
      "no-base-revision": "noticeNoBaseRevision",
      "record_invalid": "noticeRecordInvalid",
      "forbidden": "noticeForbidden",
      "stale-revision": "noticeStaleRevision"
    };
    if (keys[answer.reason]) return (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, keys[answer.reason], this); // The columns stay on screen as the person set them: that they are not
    // kept is what has to be said, not that some action is unavailable.

    if (COLUMN_SAVES.has(intent) && answer.answer !== "conflict") return (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeColumnsNotSaved", this);
    const byAnswer = {
      conflict: "noticeConflict",
      refused: "noticeRefused",
      unavailable: "noticeUnavailable"
    }[answer.answer];
    return (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, byAnswer ?? "noticeFailed", this);
  } // Shown over the card, not in it. `role` follows what happened: an error is
  // an alert, a refusal is a message.


  notify(text, {
    kind = "error",
    code = "",
    duration = 7000
  } = {}) {
    // The page's one notification area (SF.notify, Framework
    // ui-82fc0ba882ba): the view's messages go where every other message
    // goes, and a notification centre records them from sf-notification
    // (owner, 2026-10-13). A clear closes the view's last message there.
    // A Framework without SF.notify keeps the band over the card.
    if (typeof globalThis.SF?.notify === "function") {
      if (!text) {
        this._notifyHandle?.close?.();
        this._notifyHandle = null;
        return this;
      }

      this._notifyHandle = globalThis.SF.notify({
        status: kind === "error" ? "error" : "warning",
        title: text,
        // Long enough to read a sentence, as the band's was.
        duration,
        source: code ? `sf-view:${code}` : "sf-view",
        key: code ? `sf-view:${code}` : undefined
      });
      return this;
    } // The one on a condition left out goes by _closeRefused.


    if (!text && this._notice && this._refusedNotice?.parentNode === this._notice) return this;
    const band = this.noticeBand;
    band.replaceChildren();

    if (!text) {
      band.remove();
      this._notice = null;
      return this;
    }

    this._askForParts(["sf-toast"]);

    const toast = document.createElement("sf-toast");
    toast.setAttribute("status", kind === "error" ? "error" : "warning");
    toast.setAttribute("closable", "true");
    toast.setAttribute("close-label", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "closeNoticeLabel", this));
    toast.setAttribute("role", kind === "error" ? "alert" : "status");
    toast.setAttribute("heading", text); // Long enough to read a sentence, and it can be closed at once. A
    // message that stays until it is dismissed ends up covering something,
    // which is how the overlay before it went wrong.

    toast.setAttribute("duration", String(duration)); // The code is for the people who read codes, and they read it in the
    // inspector: shown as a second line it was a raw identifier under a
    // sentence, which the owner read as noise (2026-10-12).

    if (code) toast.setAttribute("data-sf-code", code); // Closed, not asked to close: sf-toast-close is the cancelable request now.

    toast.addEventListener("sf-toast-closed", () => {
      if (toast === this._refusedNotice) this._refusedNotice = null;
      this.notify("");
    });
    band.append(toast);
    return this;
  } // Closes the view's own notice of a filter.update conflict, and only that
  // one: the head calls it when «Сохранить фильтр» opens (desk B1 of sf-view
  // 1.53.1). The notice has said its word by then -- the person chose the
  // way on -- and a warning stays until closed, so on a phone it covered the
  // sheet's «Сохранить». Another message of the view, or of anyone else, is
  // left as it is.


  _closeFilterConflictNotice() {
    const notice = this._filterConflictNotice;
    this._filterConflictNotice = null;
    if (!notice) return;
    if (notice === this._notifyHandle || this._notice && notice.parentNode === this._notice) this.notify("");else notice.close?.();
  }

  get pagination() {
    const slot = this.shadowRoot.querySelector('slot[name="pagination"]');
    return slot.assignedElements().find(element => element.matches("sf-pagination")) ?? slot.querySelector("sf-pagination");
  } // ---------- the footer (owner decision C97 (5)) ----------
  // One row: «41–60 из 240 · По 20 ▾ · ‹ [3] из 12 ›». The range and the page
  // size are the view's own; the page row is sf-pagination with an explicit
  // appearance, field, which draws the navigation only. Without an
  // appearance sf-pagination drew all three as its compatible footer, which
  // retires on 2027-01-01 (ui-source change journal
  // value-pagination-footer-parts-to-view). The state stays the page row's:
  // the view writes it there (setState) as it always did and reads it back
  // here; a page that set page-sizes or its own words on the page row keeps
  // them (js/page-row.js), and the words are sf-pagination's (range,
  // range-many, page-size-text: one language file for the row).
  // The page row in the field appearance. A row the page gave without one is
  // given it (C97 handoff 1); an appearance the page chose is kept.


  _paginationAppearance(pagination = this.pagination) {
    if (!pagination?.setAttribute || pagination.hasAttribute?.("appearance")) return;
    pagination.setAttribute("appearance", "field");
    pagination.setAttribute("data-sf-view-appearance", "");
  } // The footer under 37.5rem of the list (C404): two columns, the page
  // numbers on a line of their own (data-sf-view-footer-narrow). The list's
  // own width -- the content box: a record card docked beside it pads the
  // view by its own width (VHF-5).


  _watchFooterWidth() {
    if (this._footerWidth || typeof ResizeObserver !== "function") return;

    const mark = () => {
      const style = globalThis.getComputedStyle?.(this);
      const pad = style ? (Number.parseFloat(style.paddingInlineStart) || 0) + (Number.parseFloat(style.paddingInlineEnd) || 0) : 0;
      const width = this.getBoundingClientRect().width - pad;
      const rem = Number.parseFloat(globalThis.getComputedStyle?.(document.documentElement)?.fontSize) || 16;
      const narrow = width > 0 && width < 37.5 * rem;
      if (narrow !== this.hasAttribute("data-sf-view-footer-narrow")) this.toggleAttribute("data-sf-view-footer-narrow", narrow);
    }; // The mark is written in the next frame (VR14-6): written in the
    // observer's own callback it moved the footer, which resized the
    // view in the same frame («ResizeObserver loop completed»).


    let queued = 0;
    this._footerWidth = new ResizeObserver(() => {
      if (queued) return;
      queued = (globalThis.requestAnimationFrame ?? globalThis.setTimeout)(() => {
        queued = 0;
        mark();
      });
    });

    this._footerWidth.observe(this);

    mark();
  } // The start of the footer: the range (and the offer to count), then the
  // page size. In the light DOM, slotted, so the Framework's styles reach
  // the buttons and the menu (the band of bulk controls is placed so too).


  get footerStart() {
    if (this._footerStart?.isConnected && this._footerParts) return this._footerStart;
    const existing = this.querySelector(':scope > [slot="footer"][data-sf-view-made]');
    const start = existing ?? document.createElement("div");
    start.setAttribute("slot", "footer");
    start.setAttribute("data-sf-view-made", ""); // A printed start is adopted: its parts are drawn anew below.

    start.removeAttribute?.("data-sf-static");
    start.classList.add("sf-view-footer-start"); // The parts are kept by reference: a Smart button moves the data-*
    // attributes of its host onto the <button> it draws, so a query by
    // attribute finds the inner button once the element is defined.

    start.innerHTML = '<span class="sf-view-footer-total">' + '<span class="sf-view-footer-range" role="status"></span>' + '<sf-button class="sf-view-footer-count" appearance="ghost" scheme="primary" hidden></sf-button>' + '<sf-spinner class="sf-view-footer-counting" hidden></sf-spinner></span>' + '<sf-button class="sf-view-footer-size" appearance="ghost" scheme="on-surface" icon-end="arrow_drop_down" aria-haspopup="menu"></sf-button>';
    const parts = {
      range: start.querySelector(".sf-view-footer-range"),
      count: start.querySelector(".sf-view-footer-count"),
      counting: start.querySelector(".sf-view-footer-counting"),
      size: start.querySelector(".sf-view-footer-size")
    };
    parts.count?.addEventListener("click", () => this.pagination?.requestCount?.("total"));
    parts.size?.addEventListener("click", () => this._togglePageSizeMenu(parts.size));
    if (!start.isConnected) this.append(start);
    this._footerStart = start;
    this._footerParts = parts;
    return start;
  } // The page row's attributes are its state: whatever writes them -- this
  // view's projection, a count, the person paging -- the footer is drawn
  // again, once per task.


  _watchPagination() {
    const pagination = this.pagination;
    if (!pagination || this._watchedPagination === pagination || typeof MutationObserver === "undefined") return;
    this._paginationObserver?.disconnect();
    this._watchedPagination = pagination;
    this._paginationObserver = new MutationObserver(records => {
      this._queueFooter();

      if (records.some(record => record.attributeName === "actions")) this._syncSelects();
    });

    this._paginationObserver.observe(pagination, {
      attributes: true
    }); // Its words change without an attribute (a language chosen on the
    // page): it says so with sf-updated, once per draw of its own.


    this._paginationUpdates?.abort();
    this._paginationUpdates = new AbortController();
    pagination.addEventListener("sf-updated", event => {
      if (event.target === pagination) this._queueFooter();
    }, {
      signal: this._paginationUpdates.signal
    });

    if (!globalThis.customElements?.get?.("sf-pagination")) {
      globalThis.customElements?.whenDefined?.("sf-pagination")?.then?.(() => this._queueFooter());
    }
  }

  _queueFooter() {
    if (this._footerQueued) return;
    this._footerQueued = true;
    Promise.resolve().then(() => {
      this._footerQueued = false;
      if (this.isConnected) this._drawFooter();
    });
  }

  _drawFooter() {
    if (this._drawCountFooter()) return this._drawMore(null);
    const pagination = this.pagination; // Drawn from the page row's own reading of its state, so not before
    // the row is an sf-pagination (its module may still be on the way).

    if (!pagination || typeof pagination.setState !== "function" || typeof pagination.requestCount !== "function" || !this.renders("pagination")) return this._drawMore(null);
    if (!this.footerStart) return this._drawMore(null);
    this._footerStart.hidden = false;

    const part = name => this._footerParts?.[name] ?? null;

    const size = this.controlSize;

    const sized = element => {
      if (!element) return;
      if (size) element.setAttribute("size", size);else element.removeAttribute("size");
    };

    const write = (element, name, value) => {
      if (element && element.getAttribute(name) !== value) element.setAttribute(name, value);
    };

    const range = part("range"); // The «Показать ещё» look grows the list page by page: the range is
    // all the rows on screen, «1–12 из 12», not the page that came last
    // («11–12 из 12» beside «Показано 12 из 12», view round 5 R5-4).

    const paging = this._viewPaging();

    const growing = (pagination.getAttribute?.("appearance") === "more" || paging !== null && paging !== "pages") && (this.records ?? []).length > 0;
    const text = growing ? this._shownRangeText(paging === null ? 1 : this._runFrom()) : pagination.rangeText ?? ""; // The page numbers go where the list goes on by «Показать ещё» alone
    // or by itself (D1); «Вместе» and «Страницами» keep them.

    const off = paging === "more" || paging === "endless";
    if (pagination.hasAttribute("data-sf-view-paging-off") !== off) pagination.toggleAttribute("data-sf-view-paging-off", off);

    this._drawMore(paging);

    if (range && range.textContent !== text) range.textContent = text; // «41–60 из ~450» or «из многих»: the offer to count, where the host
    // counts on request, and a short wait while it does (as the
    // compatible footer offered it).

    const exact = pagination.countKnown !== false && pagination.totalExact !== false;
    const counting = Boolean(pagination.counting);
    const count = part("count");
    sized(count);
    write(count, "text", pagination.showCountLabel ?? "");
    if (count) count.hidden = exact || counting || !pagination.canCount;
    const spinner = part("counting");
    sized(spinner);
    write(spinner, "aria-label", pagination.countingLabel ?? "");
    if (spinner) spinner.hidden = exact || !counting; // The page size: a quiet button «По 20 ▾» that opens a menu of the
    // sizes offered (C97 (3)); named «На странице: 20».

    const pageSize = pagination.pageSize;
    const hasPages = pagination.countKnown === false || Number(pagination.total) > 0;
    const button = part("size");
    sized(button);
    write(button, "text", this._sizeWord("text", pageSize));
    write(button, "aria-label", `${this._sizeWord("label")} ${pageSize}`.trim()); // A host that names the footer's parts without page-size (VR5-6)
    // keeps the range and the pages, not the size choice.

    if (button) button.hidden = !(0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowFlag)(pagination, "show-page-size", true) || !hasPages || !this.renders("page-size");
  } // A board and cards (view round 7, C388): no page row -- each lane and the
  // cards' grid end in their own «Показать ещё» (C304, C306) -- yet the
  // footer says how many, as the table's does: «1–16 из 60», the records on
  // screen of all the host counted, in the table footer's words. Nothing
  // before the first answer, for an empty, failed or refused list, or where
  // the page turned the page row off. True when the view draws such a kind.


  _drawCountFooter() {
    const kind = this.layoutKind; // Cards with a page row draw the table's footer (LV2-6); without
    // one they say their count as the board does.

    if (kind !== "board" && !(kind === "cards" && !this.pagination)) {
      // Back to a table or on to a calendar: the mark goes with the kind.
      this.removeAttribute?.("data-sf-view-footer-count");
      return false;
    }

    const shown = (this.records ?? []).length;
    const show = this.renders("pagination") && this._answered && !this._queryRefused && !["error", "no-access"].includes(this.getAttribute("data-state") ?? "") && shown > 0;
    this.toggleAttribute("data-sf-view-footer-count", show);

    if (!show) {
      if (this._footerStart) this._footerStart.hidden = true;
      return true;
    }

    const start = this.footerStart;
    start.hidden = false;
    const parts = this._footerParts ?? {};

    const text = this._shownRangeText();

    if (parts.range && parts.range.textContent !== text) parts.range.textContent = text;

    for (const name of ["count", "counting", "size"]) if (parts[name]) parts[name].hidden = true; // The page size is not offered here (each portion is the lane's or the
    // grid's own); its hidden button still carries its words, so it is
    // never a button without a name.


    const size = Number(this.query.per_page) || "";

    if (parts.size && !parts.size.getAttribute("text")) {
      parts.size.setAttribute("text", this._sizeWord("text", size));
      parts.size.setAttribute("aria-label", `${this._sizeWord("label")} ${size}`.trim());
    }

    return true;
  } // «1–N из M»: the records on screen of all the host counted, in the
  // page row's words (a board, cards, and the «Показать ещё» look).


  _shownRangeText(from = 1) {
    const shown = (this.records ?? []).length;
    const to = from - 1 + shown;
    const words = {
      component: "sf-pagination"
    };
    const known = this.countKnown !== false && Number.isSafeInteger(this.total);
    return known ? (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageWord)(PAGINATION_RANGE_TEXT, "range", this, { ...words,
      vars: {
        from,
        to,
        total: this._shownTotal(Math.max(this.total, to))
      }
    }) : (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageWord)(PAGINATION_RANGE_TEXT, "range-many", this, { ...words,
      vars: {
        from,
        to
      }
    });
  } // ---------- going on past the first page (owner decision D1) ----------
  // How the list goes on: the table's and, since view round 14, the
  // cards' own (D1 for the cards, DEV r13 answer). The person's choice in
  // «Вид» (layouts.<kind>.paging, saved for them), else theirs for every
  // list of the kind (C408), else the view's document, else what this
  // browser kept for the list, else the page's paging attribute, else
  // «Вместе».


  pagingOf(kind = "table") {
    const own = kind === "cards" ? "cards" : "table";

    const valid = value => VIEW_PAGING.includes(String(value)) ? String(value) : null;

    return valid(this._head?._settings?.[own]?.paging) ?? valid(this.kindPreferences(own).paging) ?? valid(this.viewConfig?.layouts?.[own]?.paging) ?? valid(this.preferencesKey ? preferences()?.read(this.preferencesKey)?.[own === "cards" ? "cardsPaging" : "paging"] : null) ?? valid(this.getAttribute("paging")) ?? VIEW_PAGING_DEFAULT;
  } // The paging of the kind on screen (a table list, or the cards).


  get paging() {
    return this.pagingOf(this.layoutKind === "cards" ? "cards" : "table");
  } // What a person set for how a kind looks, kept for all their lists of
  // that kind (owner decision C408, «похожие списки» = the lists of the
  // same kind, C410): SF.Preferences sf-view/* {kinds: {<kind>: {...}}}.
  // Only the look of the kind travels -- the paging, the card size and
  // labels, the empty lanes; fields (card fields, a lane or a date field)
  // belong to a list's own data and stay that list's.


  kindPreferences(kind) {
    let kept = null;

    try {
      kept = preferences()?.read(GENERAL_VIEW_PREFERENCE)?.kinds?.[kind];
    } catch {
      kept = null;
    }

    if (!kept || typeof kept !== "object") return {};
    const keys = KIND_LOOK_KEYS[kind] ?? [];
    return Object.fromEntries(Object.entries(kept).filter(([key]) => keys.includes(key)));
  }

  keepKindSetting(kind, key, value) {
    if (!(KIND_LOOK_KEYS[kind] ?? []).includes(key)) return;

    try {
      const stored = preferences()?.read(GENERAL_VIEW_PREFERENCE) ?? {};
      const kinds = { ...(stored.kinds ?? {})
      };
      kinds[kind] = { ...(kinds[kind] ?? {}),
        [key]: copy(value)
      };
      preferences()?.write(GENERAL_VIEW_PREFERENCE, { ...stored,
        v: 1,
        kinds
      });
    } catch {// No store (a page without SF.Preferences): the choice holds for this list.
    }
  } // Whether the view chooses how the table goes on: its own page row, or
  // one the page wrote without an appearance. A page row the page gave an
  // appearance of its own is the page's choice, and the view leaves it.


  get pagingOffered() {
    const row = this.pagination;
    if (!row || !["table", "cards"].includes(this.layoutKind)) return false;
    return !row.hasAttribute("appearance") || row.hasAttribute("data-sf-view-appearance") || row.hasAttribute("data-sf-view-made") || row.hasAttribute("data-sf-view-default");
  } // The paging in force on a table list, or null where the page row is the
  // page's own (or there is no table list: a tree has no pages).


  _viewPaging() {
    if (!this.pagingOffered || this.treeMode === "tree") return null;
    return this.paging;
  } // The first record's number on screen: the page the rows start from.


  _runFrom() {
    const size = Number(this.query.per_page) || VIEW_DEFAULT_PAGE_SIZE;
    return ((Number(this._runStart) || 1) - 1) * size + 1;
  } // Whether the host has more past the rows on screen.


  _hasMoreRows() {
    const shown = this._runFrom() - 1 + (this.records ?? []).length;
    if (this.countKnown !== false && Number.isSafeInteger(this.total)) return shown < this.total;
    return this.hasNext === true;
  } // A paging the person chose (D1): kept in this browser for the first
  // paint (the view's document comes with the answer), then drawn. The
  // cards keep theirs apart (view round 14).


  applyPaging(value, kind = "table") {
    if (!VIEW_PAGING.includes(String(value))) return;
    if (this.preferencesKey) this._keepPreference({
      [kind === "cards" ? "cardsPaging" : "paging"]: String(value)
    });

    this._queueFooter();

    if (kind === "cards") this._renderProjection?.();
  } // «Показать ещё N» across the list, right under its last row (D1): in
  // «Вместе» above the page numbers, alone in «Показать ещё», and in
  // «Бесконечно» the button the list loads by itself from as a person's
  // scroll brings it into view (never on load by itself), kept for the
  // keyboard. The next page is asked with the reason show-more and appended
  // to the rows (the view has always appended it).


  _drawMore(paging = this._viewPaging()) {
    const existing = this.querySelector(':scope > [slot="more"][data-sf-view-made]');
    const state = this.getAttribute("data-state") ?? "";

    const show = paging !== null && paging !== "pages" && this._answered && !this._queryRefused && !["error", "no-access"].includes(state) && (this.records ?? []).length > 0 && this._hasMoreRows();

    if (!show) {
      if (existing) existing.hidden = true;
      return;
    }

    let holder = existing;

    if (!holder) {
      holder = document.createElement("div");
      holder.setAttribute("slot", "more");
      holder.setAttribute("data-sf-view-made", "");
      holder.className = "sf-view-more";
      holder.innerHTML = '<sf-button class="sf-view-more-button" full-width appearance="outline" scheme="on-surface"></sf-button>';
      holder.firstElementChild.addEventListener("click", () => this._showMore());
      this.append(holder);
    }

    holder.hidden = false;
    const button = holder.firstElementChild;
    const size = this.controlSize;
    if (size) button.setAttribute("size", size);else button.removeAttribute("size");
    const perPage = Number(this.query.per_page) || VIEW_DEFAULT_PAGE_SIZE;
    const known = this.countKnown !== false && Number.isSafeInteger(this.total);
    const left = known ? this.total - (this._runFrom() - 1 + (this.records ?? []).length) : perPage;
    const words = {
      component: "sf-pagination"
    };
    const text = (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageWord)(PAGINATION_RANGE_TEXT, "show-more-count", this, { ...words,
      vars: {
        count: Math.max(1, Math.min(perPage, left))
      }
    });
    if (button.getAttribute("text") !== text) button.setAttribute("text", text);
    const busy = this.continuing && this.pending !== null;
    button.toggleAttribute("loading", busy);
    button.toggleAttribute("disabled", busy);
    if (paging === "endless") this._watchEndless(holder);
  }

  _showMore() {
    if (this.continuing && this.pending !== null) return;
    this.changeQuery({
      page: (Number(this.query.page) || 1) + 1
    }, "show-more");

    this._queueFooter();
  } // «Бесконечно»: the next page when a scroll of the person's brings the
  // button into view (or finds it there) -- a list that fits the window
  // does not load page after page by itself, and one page at a time.


  _watchEndless(holder) {
    this._endlessWatched = holder;
    if (this._endlessScroll) return;

    this._endlessScroll = () => {
      if (this._endlessFrame) return;
      this._endlessFrame = requestAnimationFrame(() => {
        this._endlessFrame = 0;
        const watched = this._endlessWatched;
        if (!watched?.isConnected || watched.hidden || this._viewPaging() !== "endless") return;
        if (this.continuing && this.pending !== null) return;
        if (this._moreWaits) return;
        const box = watched.getBoundingClientRect();
        if (box.height && box.top < (globalThis.innerHeight ?? 0) && box.bottom > 0) this._showMore();
      });
    };

    globalThis.addEventListener?.("scroll", this._endlessScroll, {
      capture: true,
      passive: true
    });
  } // The sizes are the page's one menu of actions (SF.menu.open), as the list
  // head's menus are: beside its button on a phone too, closed by a second
  // press, by Escape or a press outside, the focus back on the button.


  async _togglePageSizeMenu(button) {
    const pagination = this.pagination;
    if (!pagination || !this.footerStart) return;
    const choice = await (0,_view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_11__.menuOpen)({
      // sf-button's host is display: contents: the menu is placed against
      // the button it draws.
      anchor: button?.querySelector?.("button") ?? button,
      align: "end",
      label: this._sizeWord("label"),
      size: this.controlSize ?? "",
      entries: this._pageSizes.map(size => ({
        id: String(size),
        text: this._sizeWord("text", size),
        kind: "radio",
        checked: size === pagination.pageSize
      }))
    });
    if (choice && this.isConnected) this._setPageSize(choice.id ?? choice.entry?.id);
  } // «По 20» and «На странице:», the page row's words.


  _sizeWord(name, size) {
    return name === "label" && (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowWord)(this, "page-size-label") || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageWord)(PAGINATION_RANGE_TEXT, `page-size-${name}`, this, {
      component: "sf-pagination",
      vars: {
        size
      }
    });
  } // The sizes offered: the page row's own page-sizes, else the view's, and
  // every size the list was read by.


  get _pageSizes() {
    const own = (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.sizesOf)(this.pagination?.getAttribute?.("page-sizes"));
    const sizes = own.length ? own : (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.sizesOf)(this.offeredPageSizes);
    const more = [...(this._sizesRead ?? [])].filter(size => !sizes.includes(size));
    return more.length ? [...sizes, ...more].sort((a, b) => a - b) : sizes;
  } // Another page size reads the list from its first page; the person keeps
  // it (SF.Preferences, as the sort). The row shows the size at once.


  _setPageSize(value) {
    const size = Math.trunc(Number(value));
    if (!Number.isInteger(size) || size <= 0) return undefined;
    if (size === Number(this.query.per_page) && this.pagination?.pageSize === size) return undefined;
    this.pagination?.setState?.({
      pageSize: size,
      current: 1
    });

    this._notePlace({
      per_page: size
    });

    this._keepPreference({
      pageSize: size
    });

    return this.changeQuery({
      per_page: size,
      page: 1
    }, "page-size-change");
  } // Files from the computer dropped on the view (accept-files, owner
  // 2026-10-15, the file manager) are the host's to upload: the view says
  // so with sf-data-view-files-drop {files}. They do not go through the
  // port, whose payloads are JSON.


  _bindFileDrop() {
    if (this._fileDropBound) return;
    this._fileDropBound = true;

    const zone = () => this.shadowRoot.querySelector('[part="drop"]');

    const carriesFiles = event => this.hasAttribute("accept-files") && [...(event.dataTransfer?.types ?? [])].includes("Files");

    const show = on => {
      const node = zone();
      if (!node) return;
      node.textContent = (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "dropFiles", this);
      node.hidden = !on;
    };

    this.addEventListener("dragover", event => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      show(true);
    });
    this.addEventListener("dragleave", event => {
      if (!this.contains(event.relatedTarget) && !this.shadowRoot.contains(event.relatedTarget)) show(false);
    });
    this.addEventListener("drop", event => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      show(false);
      const files = [...event.dataTransfer.files];
      if (files.length) this.dispatchEvent(new CustomEvent("sf-view-files-drop", {
        bubbles: true,
        composed: true,
        detail: {
          files
        }
      }));
    });
  } // A view placed with no table and no page row of the page's own (an
  // assembly places the bare tag) makes them as its light children, slotted,
  // where the page's stylesheets reach them: the fallbacks inside the shadow
  // root are drawn without the table's sheet. The documented markup gives
  // them, and then nothing is made.


  _ownParts() {
    // A board (layout="board"): sf-view-board in the content slot, and no
    // page row -- each lane has its own «Показать ещё» (C304).
    if (this.layoutKind === "board" || this.layoutKind === "cards" || this.layoutKind === "calendar") {
      const tag = LAYOUTS.get(this.layoutKind);

      if (!this.querySelector(':scope > [slot="content"]:not([data-sf-layout-hold])')) {
        const board = document.createElement(tag);
        board.slot = "content";
        board.toggleAttribute("data-sf-view-made", true);
        this.append(board);
      }

      globalThis.SF?.Loader?.ensure?.([tag]);
      if (this.layoutKind === "cards") this._ownPageRow();

      this._applyForAll();

      return;
    }

    if (!this.querySelector(`:scope > ${(0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view-table")}[slot="content"], :scope > [slot="content"]:not([data-sf-layout-hold])`)) {
      const table = document.createElement("sf-view-table");
      table.slot = "content";
      table.setAttribute("aria-label", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "recordsLabel", this));
      table.toggleAttribute("data-sf-view-made", true);
      this.append(table);
    }

    this._ownPageRow();

    this._applyForAll();
  }

  _ownPageRow() {
    if (this.querySelector(':scope > [slot="pagination"]') || !this.renders("pagination")) return;
    const pagination = document.createElement("sf-pagination");
    pagination.slot = "pagination";
    pagination.setAttribute("appearance", "field");
    pagination.toggleAttribute("data-sf-view-made", true);
    this.append(pagination);
  }

  connectedCallback() {
    // The layout the page wrote, before any switch (view round 11): the
    // kind a stored view that names none stands for (head.js storedKind).
    if (this._pageLayout === undefined) this._pageLayout = this.getAttribute("layout");

    this._lightDefaults();

    this._readPrintedPageSize();

    this._readBulkActionsAttribute();

    super.connectedCallback(); // The page's words come in files of their own, after the first draw.

    this._languageOff ??= globalThis.SF?.language?.onChange?.(() => {
      this._head?.wordsChanged?.();

      this._sayRefusedAgain();
    }); // Alt+Down / Alt+Up from the list while a record card is open beside it
    // (C305 (4), VR2-3): the card steps to the next or the previous record
    // as it does with the focus inside it, and the list's place follows.

    if (!this._onStepKey) {
      this._onStepKey = event => {
        if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const card = this._cardOpen ? this.recordCard : null;
        if (!card || card !== this._wiredCard || !card.panelOpen || typeof card.step !== "function") return;
        event.preventDefault();
        this._stepFromList = true;
        Promise.resolve(card.step(event.key === "ArrowDown" ? "next" : "previous")).finally(() => {
          this._stepFromList = false;
        });
      };

      this.addEventListener("keydown", this._onStepKey);
    }

    if (this.getAttribute("data-sf-instance")) this._ownParts();

    this._watchFooterWidth(); // The current layout's element only: the table is a lazy relation now
    // (view modular step 1), so a list that shows only the board, the cards
    // or the calendar never fetches it; a switch to the table asks for it
    // then (_swapContent's _askForParts).


    this._askForParts([this._layoutTag(), "sf-pagination"]); // Dated aliases (§16.20), installed once per element as the Smart base does.


    if (!this.__sfAliases) {
      this.__sfAliases = (0,_core_js_aliases_js__WEBPACK_IMPORTED_MODULE_5__.installAliases)(this, _aliases_json__WEBPACK_IMPORTED_MODULE_16__, {
        tag: this.localName,
        adapters: {}
      }); // A page's save under a former name is promoted by the alias shim:
      // sf-view-save arrives first with the detail as it was, without
      // kind, exactly like the new name sent without kind. Only the call
      // that sent the former name can tell them apart, so the view counts
      // the dispatches of the former save names on itself (reading the
      // event's type is not a use of it) and notes a kind-less save only
      // inside one of them (D1).

      const SAVE_FORMER = new Set(["sf-view-saved-view-intent", "sf-data-view-saved-view-intent"]);
      const aliased = this.dispatchEvent;
      this._saveByFormerName = 0;
      Object.defineProperty(this, "dispatchEvent", {
        configurable: true,
        writable: true,
        value: event => {
          if (!SAVE_FORMER.has(event?.type)) return aliased.call(this, event);
          this._saveByFormerName += 1;

          try {
            return aliased.call(this, event);
          } finally {
            this._saveByFormerName -= 1;
          }
        }
      });
    }

    this._bindFileDrop();

    this.epoch += 1;
    this._unnamedView = null;
    this._shownView = null;
    this._namedView = "";
    this._tableOpening = null;
    this._unsavedPress = false;
    this._openedLook = null;
    this._placeBefore = null;
    this._openedFilter = null; // The key reaches the table before its first paint.

    this._applyPreferences();

    this._controller = new AbortController();
    const events = [...Object.keys(EVENTS), ...LISTENED];

    for (const name of events) this.shadowRoot.addEventListener(name, this._bound);

    for (const name of events) this.addEventListener(name, this._bound); // The reset of an empty table or of empty cards goes with the press: heard before
    // they take it, while the focus still stands on it.


    this._onEmptyReset ??= event => {
      if (["reset", "reset-query"].includes(event.detail?.id) && event.target?.contains?.(globalThis.document?.activeElement)) this._head?.waitReset?.();
    };

    this.addEventListener("sf-empty-state-action", this._onEmptyReset, true);

    this._readDeclaredPort(); // The list's state kept in this history entry (Back, Forward, a
    // reload of the entry): it wins over the printed defaults and the
    // person's kept preferences, as it is where the person left this
    // very entry (Larena msg-1334f95e).


    this._historyQuery = this._readHistoryQuery();

    this._seedPageSize();

    this._seedPrintedQuery();

    this._applyHistoryQuery();

    globalThis.addEventListener?.("popstate", () => this._followHistory(), {
      signal: this._controller.signal
    });

    this._renderProjection();

    this._firstPaintReady = true;

    this._drawFirstAnswer();

    this._startFirstPaint();

    if (this.hostPort) this.refresh("connected");else this._requestHostPort();
  } // ---------- the first paint (standard 1.3.8 §5.4) ----------
  // The rows the skeleton holds: the page the query asks for (a kept page
  // size, else the page size the page printed on its page row), no more than
  // the cap of an embedded list; else the cap; else a page of the table's
  // (sf-view-table pagination-page-size, 10). A skeleton of 10 rows over a page
  // of 20 grows the list when the rows come (stand 25 D1).
  // When the page row says how many records there are (its total, as the
  // host printed it), the page the list will show holds no more than what is
  // left from its current page (view round 11, R9-1: a one-page list of 10
  // under a page of 12 drew 12 skeleton rows, and the footer moved up by
  // 300 px at 390 when the answer came).


  get firstPaintRows() {
    const asked = this._declaredPageSize();

    const cap = this.rowCap;
    const rows = asked && cap ? Math.min(asked, cap) : asked || cap || FIRST_PAINT_ROWS;

    const left = this._printedRecordsLeft(asked || FIRST_PAINT_ROWS);

    return left === null ? rows : Math.max(1, Math.min(rows, left));
  } // The records from the current page on, by the page row's printed total;
  // null when the page row says no total. A printed total of 0 is a page
  // row's placeholder before the first answer (it is how a server page
  // prints an unknown count), not a count: it does not size the skeleton.


  _printedRecordsLeft(size) {
    const row = this.querySelector?.(':scope > sf-pagination[slot="pagination"]');
    const total = Number.parseInt(row?.getAttribute?.("total") ?? "", 10);
    if (!Number.isInteger(total) || total < 1) return null;
    const current = Number.parseInt(row.getAttribute("current") ?? "", 10);
    const page = Number.isInteger(current) && current > 1 ? current : 1;
    return total - (page - 1) * size;
  } // The host's hint of a record's shape in the compact list (view round 11,
  // R9-1, DEV decision msg-2e226e69): list-shape on the view (or its table)
  // names the lines of each part of a record on a phone, the title first --
  // "1 1 2 1" is a title of one line and three fields, the third value
  // taking two lines. The skeleton draws that shape, so the list does not
  // move when the records come. Without it the skeleton keeps a title and
  // list-fields fields of one line each (109 px at 390). Up to 12 parts of
  // 1 to 8 lines; "resource" is the row of a list of resources (C31 roles:
  // the title's line and the supporting line under it, 52 px); anything
  // else is no hint.


  get listShape() {
    const table = this.querySelector?.(`:scope > ${(0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view-table")}[slot="content"]`);
    const written = this.getAttribute?.("list-shape") ?? table?.getAttribute?.("list-shape") ?? "";
    if (written.trim() === "resource") return "resource";
    if (!/^\s*\d+(?:[\s,]+\d+)*\s*$/u.test(written)) return null;
    const parts = written.trim().split(/[\s,]+/u).map(Number);
    return parts.length <= 12 && parts.every(lines => Number.isInteger(lines) && lines >= 1 && lines <= 8) ? parts : null;
  } // Whether the page row draws its navigation before the host's first
  // answer: the rule of sf-pagination 1.10.0 (singlePage: no page before
  // and none after) over what the page wrote on its page row -- a current
  // page past the first, has-next, or a total over one page. A page row
  // that says nothing of its count draws no arrows, so the skeleton prints
  // none either; a list of several pages the page wrote the count of keeps
  // their line from the first paint.
  // The paging the first paint draws (D1): as the live footer will, for
  // the page row the page wrote (or the view's own), null where the page
  // gave its row an appearance of its own.


  _firstPaintPaging() {
    const row = this.querySelector?.(':scope > sf-pagination[slot="pagination"]');

    const has = name => (row?.getAttribute?.(name) ?? null) !== null;

    if (row && has("appearance") && !has("data-sf-view-appearance") && !has("data-sf-view-made") && !has("data-sf-view-default")) return null;
    return this.paging;
  }

  get firstPaintHasPages() {
    const row = this.querySelector?.(':scope > sf-pagination[slot="pagination"]');
    if (!row) return false;

    const number = name => Number.parseInt(row.getAttribute(name) ?? "", 10);

    const current = number("current");
    if (Number.isInteger(current) && current > 1) return true;
    const next = row.getAttribute("has-next");
    if (next !== null && next !== "false") return true;
    const total = number("total");
    const size = number("page-size") || this._declaredPageSize() || 20;
    return Number.isInteger(total) && total > size;
  } // The page size somebody declared: the person's kept one, a first answer's
  // echo, or the page row's page-size as the page printed it. Zero when
  // nobody did -- the query's own 20 is the view's default, not a request.


  _declaredPageSize() {
    if (this._pageSizeDeclared) return Number(this.query.per_page) || 0;
    return this._printedPageSize || 0;
  } // The page size the page printed on its page row, read once, before
  // anything of the view's writes its own page size there (the page row's
  // state, from the first projection on).


  _readPrintedPageSize() {
    if (this._printedPageSize !== undefined) return;
    const row = this.querySelector?.(':scope > sf-pagination[slot="pagination"]');
    if (!row) return;
    const printed = Number.parseInt(row.getAttribute("page-size") ?? "", 10);
    this._printedPageSize = Number.isInteger(printed) && printed > 0 ? printed : 0;
  } // The page sizes the view offers (C388): its page-sizes attribute (C97-2,
  // view round 26), comma- or space-separated whole numbers above zero,
  // in rising order; anything else, or none, is 10, 20, 50 and 100.


  get offeredPageSizes() {
    const raw = this.getAttribute("page-sizes");
    if (raw === null) return VIEW_PAGE_SIZES;
    const sizes = [...new Set(raw.split(/[\s,]+/u).filter(Boolean).map(Number))];
    if (!sizes.length || sizes.some(size => !Number.isInteger(size) || size <= 0)) return VIEW_PAGE_SIZES;
    return sizes.sort((a, b) => a - b).join(",");
  } // The first query asks for the page the page printed (its page row's
  // page-size), unless the person kept another: the skeleton, the request
  // and the page row then agree on one number before the host answers.


  _seedPageSize() {
    if (this._pageSizeDeclared || this._answered) return;

    const size = this._declaredPageSize();

    if (!size) return;
    this.query.per_page = size;
    this._pageSizeDeclared = true;
  } // The host's first answer printed with the page (settings.first-answer,
  // a data-sf-settings island): the shape of query.change's applied data --
  // records (each with its revision), total or has_next, echo, columns. The
  // view draws it at once, as if the host had answered, so rows the server
  // already has are usable before the port; the port then answers the same
  // query in the background (refresh "connected", no loading state) and its
  // answer replaces this one. Taken once: a later answer is the port's.


  get firstAnswer() {
    return this._firstAnswer ?? null;
  }

  set firstAnswer(data) {
    this._firstAnswer = data && typeof data === "object" && !Array.isArray(data) && Array.isArray(data.records) ? copy(data) : null; // Set after the view connected (not from its island, which is read
    // before the view is ready to draw): drawn now.

    if (this._firstPaintReady && this.isConnected && this._firstAnswer && !this._answered) {
      this._drawFirstAnswer();

      if (this.hostPort) this.refresh("connected");
    }
  }

  _drawFirstAnswer() {
    const data = this._firstAnswer;
    if (!data || this._answered) return false;
    this._firstAnswer = null; // A printed answer to another query than the person's saved state is
    // not drawn: the skeleton stays and the view asks its own query.

    if (!this._printedAnswerFits(data)) return false;
    if (data.echo && Number.isInteger(data.echo.per_page) && data.echo.per_page > 0) this._pageSizeDeclared = true;
    this._revalidate = true; // Kept to compare the port's answer to the same query with.

    this._printedAnswer = copy(data); // The capabilities the page printed with its answer, when it did not
    // declare its port: known before the first draw (§18.4).

    if (!this._declaredPort && Array.isArray(data.capabilities)) {
      this._declaredPort = {
        version: data.version ?? null,
        capabilities: data.capabilities.map(String)
      };
    }

    const asked = copy(this.query);
    this.applyProjection(data); // The revalidation asks the query the page printed, not the answer's
    // echo: a host whose default (a sort) is echoed differently would
    // otherwise be asked another question (stand 27 D2). Without a printed
    // query it asks what the view would have asked.

    if (!this._seedPrintedQuery({
      answer: data
    })) this.query = asked; // What it says was not applied is not asked again, nor shown as chosen.

    this._dropRefused(data.echo); // A printed skeleton the server sent as well goes with the first
    // answer, in the same frame.


    this._dropFirstPaint();

    return true;
  } // The port the page declared in the element (standard §4.9, stand 27 c):
  // <script type="application/json" data-sf-port> with port, version, url,
  // capabilities and first {intent, payload}. Core may take it out and
  // connect the port itself; read here, it is what the view knows of its
  // port before the port: its capabilities, so the first draw is final
  // (the toolbar and the row actions drawn once), and its first query.


  _readDeclaredPort() {
    if (this._declaredPort !== undefined) return;
    const island = Array.from(this.children ?? []).find(child => child.localName === "script" && child.hasAttribute?.("data-sf-port") && /^application\/json$/iu.test(child.type));
    this._declaredPort = null;
    if (!island) return;

    try {
      const declared = JSON.parse(island.textContent || "{}");
      if (!declared || typeof declared !== "object") return;
      this._declaredPort = {
        version: declared.version ?? null,
        capabilities: Array.isArray(declared.capabilities) ? declared.capabilities.map(String) : [],
        first: declared.first && typeof declared.first === "object" ? copy(declared.first) : null
      };
    } catch (error) {
      console.warn("[sf-view] the data-sf-port island is not JSON", error);
    }
  } // The port as the view knows it: the connected one, else the one the page
  // declared (or printed beside its first answer).


  get knownPort() {
    return this.hostPort ?? this._declaredPort ?? null;
  }

  knownCapability(capability) {
    return Boolean(this.knownPort?.capabilities?.includes?.(capability));
  } // A known host that offers no row actions: its rows have no menu
  // (VR5-10, data-sf-row-menu-off on the table).


  _rowMenuOff() {
    return Boolean(this.knownPort) && !this.knownCapability("row-actions");
  } // The table's «≡» column has nothing to open: no row menu, no column
  // gear (personal-column-settings outside the list head), no reordering.
  // Since C406 the column always holds the gear in its head, so the view
  // never leaves it out on its own (VR5-10 stays for a table whose host
  // writes settings-menu="false" itself, and chrome without settings).


  _settingsColumnUnused() {
    return false;
  } // The query the page printed: the first answer's own (first-answer.query),
  // else the declared port's first query.change. The view asks exactly that,
  // so an early call the page started is the view's own (one request) and
  // the revalidation of a printed answer asks what was printed.


  _seedPrintedQuery({
    answer = null
  } = {}) {
    const declared = this._declaredPort?.first;
    const printed = answer?.query && typeof answer.query === "object" ? answer.query : declared?.intent === "query.change" && declared.payload?.query && typeof declared.payload.query === "object" ? declared.payload.query : null;
    if (!printed) return false; // The printed query is the defaults; what the person saved in this
    // browser goes over it. The view asks its real state: an early call
    // started with the printed query is then taken only when it matches
    // (the adapter compares), otherwise the view's own query is asked.

    this.query = { ...this.query,
      ...copy(printed),
      ...copy(this._keptState ?? {}),
      ...copy(this._historyQuery ?? {})
    }; // A kind the page printed in its query (its address) is chosen; the one
    // in the answer's echo only says what was drawn.

    if (printed.view?.type) this._kindChosen = true;
    if (Number.isInteger(this.query.per_page) && this.query.per_page > 0) this._pageSizeDeclared = true;
    return true;
  } // Whether a printed answer answers the view's real query: not when the
  // person saved a page size or a sort in this browser that the printed
  // query (or the answer's echo) does not have. Drawn anyway, its rows
  // would show and then be replaced by the real query's (25 rows, then 50).


  _printedAnswerFits(data) {
    const entry = this._historyQuery;

    if (entry) {
      const printed = data?.query && typeof data.query === "object" ? data.query : data?.echo ?? {};

      const differs = key => entry[key] !== undefined && canonical(entry[key] ?? null) !== canonical(printed[key] ?? HISTORY_EMPTY[key] ?? null);

      if (HISTORY_KEYS.some(differs)) return false;
    }

    const kept = this._keptState ?? {};
    if (!Object.keys(kept).length) return true;
    const printed = data?.query && typeof data.query === "object" ? data.query : data?.echo ?? {};
    if (kept.per_page !== undefined && Number(printed.per_page) !== kept.per_page) return false;
    if (kept.sort !== undefined && canonical(printed.sort ?? []) !== canonical(kept.sort)) return false;
    return true;
  } // How many columns the skeleton stands for (expected-columns): the shape
  // of the first paint, never a limit -- the host's answer brings its own
  // columns. The page or server that renders a collection knows them.


  get expectedColumns() {
    const declared = Number.parseInt(this.getAttribute("expected-columns") ?? "", 10);
    return Number.isFinite(declared) && declared > 0 ? declared : 4;
  } // Until the host's first answer the view shows its skeleton: the shape the
  // list will have once the answer comes, so nothing moves when it does
  // (standard 1.3.8 §5.4, gate 24). The toolbar and the page row as the data
  // draws them; the table's head and a row per row it will draw (row-cap,
  // else a page of 10), a cell per expected column, with the chrome columns
  // (select, settings) the table will have; and the compact list the table
  // turns into below its list-below width. The table chooses that in code,
  // by measuring its container; a printed skeleton cannot measure, so the
  // choice is the sheet's: a container query at the same width (sf-view-table's
  // sheet, .sf-data-view-skeleton). It is light DOM, so a server prints it
  // as the view's static markup and the page draws it before any code; the
  // view adopts what was printed (its data-sf-static mark goes) rather than
  // drawing a second one beside it.


  _startFirstPaint() {
    if (this._answered) return;
    this.setAttribute("data-sf-awaiting", "");
    if (this.getAttribute("aria-busy") === null) this.setAttribute("aria-busy", "true");

    const printed = this._firstPaintNodes();

    if (printed.length) {
      for (const node of printed) node.removeAttribute?.("data-sf-static");

      return;
    }

    if (typeof document === "undefined") return;
    const skeleton = document.createElement("div");
    skeleton.setAttribute("slot", "first-paint");
    skeleton.setAttribute("aria-hidden", "true");
    skeleton.className = "sf-data-view-skeleton sf-skeleton sf-skeleton--animation-pulse";
    skeleton.setAttribute("data-size", this.size);
    skeleton.innerHTML = this._firstPaintMarkup(skeleton);
    this.append(skeleton);
  } // The layout the data will draw (C31): the host's on its table, else the
  // view's, else auto for a page's list; with the switch, the person's
  // choice -- a list is a list, a table is a table only where there is room
  // (auto), as the table resolves it.


  _firstPaintLayout(table) {
    if (this.layoutKind === "board") return "board";
    if (this.layoutKind === "cards") return "cards";
    if (this.layoutKind === "calendar") return "calendar";
    const written = table?.getAttribute?.("data-sf-host-layout") || table?.getAttribute?.("layout") || this.getAttribute?.("layout"); // The head's parts never decide the rows (RV4-12): without the head a
    // list is auto too, a table where there is room and rows on a phone.

    const own = ["auto", "table", "list"].includes(written) ? written : "auto";
    const value = this.getAttribute?.("layout-switch");
    const switched = value !== null && value !== undefined && value !== "false" && this.renders("toolbar");
    if (!switched) return own;
    const key = this.preferencesKey;
    const chosen = key ? preferences()?.read(key)?.layout : null;
    if (chosen === "list") return "list";
    if (chosen === "table") return "auto";
    return own === "table" ? "auto" : own;
  } // The skeleton's markup, kept small (it is printed in every page that
  // shows the view): a bar is an <i class="sf-skeleton-text">, a control
  // block one marked data-control; the lengths and the bars' widths are the
  // sheet's (sf-view-table's sheet, .sf-data-view-skeleton).


  _firstPaintMarkup(skeleton) {
    const table = this.querySelector(`:scope > ${(0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view-table")}[slot="content"]`);
    const bar = '<i class="sf-skeleton-text"></i>';

    const control = (kind = "") => `<i class="sf-skeleton-text" data-control${kind ? `="${kind}"` : ""}></i>`; // What the data will draw: the table's toolbar unless the page turned
    // it off (without a table of the page's, the view's own as its chrome
    // asks), the chrome columns, and a table or the compact list.


    const toolbar = !this.listHead && (table ? table.getAttribute("toolbar") !== "false" : this.renders("toolbar"));
    const headRows = this.listHead && this.renders("toolbar");
    const kept = this.keptShape;

    const tall = value => Number.isFinite(value) && value > 0 && value < 2000 ? ` data-kept style="block-size: ${Math.round(value)}px"` : ""; // The head row holds «Фильтр» and the search; a part the page
    // switched off by its chrome (VR5) holds no place (head.chrome of
    // the view document comes with the answer).


    const filterHeld = this.renders("filter");
    const searchHeld = this.renders("search");
    const headRow = filterHeld || searchHeld ? (filterHeld ? control() : "<span></span>") + (searchHeld ? control() : "") : "";
    const ownToolbar = Boolean(table) && this.renders("toolbar") && Boolean(this.querySelector(':scope > [slot="toolbar"]')); // The host's word is read before the view writes its own (round 12): a
    // list drawn before its bulk actions arrive writes selectable="false",
    // which read later as the host's would keep the boxes off for good.

    const hostOffSelect = hostWroteOff(table, "selectable");
    const select = !hostOffSelect && this.selects();
    const hostOffSettings = hostWroteOff(table, "settings");
    const settings = !hostOffSettings && this.renders("settings"); // The «≡» column goes where the known host gives it nothing to open
    // (VR5-10), as the table will draw it.

    const settingsColumn = settings && !this._settingsColumnUnused();

    const layout = this._firstPaintLayout(table); // The saved-views control (the filter's bookmark segment), when the
    // page declared it before the first answer -- a data-sf-port that
    // lists saved-views, or a port already given: its place is held from
    // the first paint, a control of the step, and the search field stands
    // where it will stand (DEV decision msg-e39bb812, 2026-11-09). Not
    // declared, the control comes when a port brings it, as before.


    const views = toolbar && this.hostOffers("saved-views"); // The toolbar the table draws (sf-view 1.11.1, view161 acceptance O1,
    // O2): the filter button, then the search field and the create button
    // at the end; in the compact list the field first and the two as
    // icons after it. The labels are the table's words, so the blocks are
    // as wide as the buttons; the sheet orders and sizes them for each.
    // The compact list's settings button (sf-view-table 1.26.0, LV-6)
    // stands after the filter whenever the table offers settings; the
    // table's own toolbar has no such control (the gear is in its head).

    const creatable = this.hostOffers("create-record");

    const word = (key, attribute) => escapeText(table?.getAttribute?.(attribute) || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(TABLE_TOOLBAR_TEXT, key, table ?? this, "sf-view-table"));

    const label = (kind, text) => `<i class="sf-skeleton-text" data-control="${kind}">${text}</i>`; // The optional controls (sf-view 1.12.0, msg-8c5606e7): each is drawn
    // when what draws it is known before the answer -- the layout switch
    // from the view's layout-switch, and the table's create kinds
    // (createItems: the split arrow) and its toolbar actions (the «more»
    // button) when the page gave them to its table before the first
    // paint. A control the page gives later still comes with the answer,
    // as before. The list's sort button is not held: it comes with a
    // sortable column, and the columns are the port's answer.


    const switchValue = this.getAttribute?.("layout-switch");
    const layoutSwitch = switchValue !== null && switchValue !== undefined && switchValue !== "false" && this.renders("toolbar");

    const known = read => {
      try {
        return read();
      } catch {
        return undefined;
      }
    };

    const createSplit = creatable && (known(() => table?.createItems?.length) ?? 0) > 1;
    const toolbarActions = settings && (known(() => table?.toolbarActions?.length) ?? 0) > 0;
    const createMarkup = creatable ? createSplit ? `<span data-part="create">${label("create", word("createText", "create-text"))}${control("split")}</span>` : label("create", word("createText", "create-text")) : "";
    const toolbarMarkup = '<div class="sf-data-view-skeleton-toolbar">' + `<div data-part="start">${label("filter", word("filterText", "filter-text"))}${views ? control("segment") : ""}${settings ? control("settings") : ""}</div>` + `<div data-part="end">${control("field")}${layoutSwitch ? control("switch") : ""}${createMarkup}${toolbarActions ? control("actions") : ""}</div>` + "</div>";
    if (layoutSwitch) skeleton.setAttribute("data-layout-switch", "");else skeleton.removeAttribute?.("data-layout-switch"); // Whether the box column is held (C454): _syncSelects draws the
    // skeleton again when the page declares selection before the answer.

    if (select) skeleton.setAttribute("data-select", "");else skeleton.removeAttribute?.("data-select");
    skeleton.setAttribute("data-layout", ["auto", "table", "list", "board", "cards", "calendar"].includes(layout) ? layout : "table"); // The cards' shape (CD-2): a grid of cards, no table and no page row.

    if (layout === "cards") return (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.cardsSkeleton)(this, bar); // The board's shape (BD-2): lanes of a head and cards, no table and no
    // page row, so nothing flashes a table before the lanes come.
    // The calendar's (CL-2): its bar and the month grid of six weeks.

    if (layout === "calendar") return (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarSkeleton)();

    if (layout === "board") {
      const lane = `<div><div data-part="head">${bar}</div>${'<div data-part="card"><i class="sf-skeleton-text"></i><i class="sf-skeleton-text"></i></div>'.repeat(FIRST_PAINT_CARDS)}</div>`; // On a phone the lane switcher's row stands above (the sheet shows it).

      return `<div class="sf-data-view-skeleton-switch">${bar}</div><div class="sf-data-view-skeleton-board">${lane.repeat(FIRST_PAINT_LANES)}</div>`;
    }

    const columns = this.expectedColumns;
    const rows = this.firstPaintRows;
    const listFields = Number.parseInt(table?.getAttribute("list-fields") ?? "", 10); // The phone row's shape the list was last drawn in (keptShape), where
    // the page wrote neither list-shape nor list-fields.

    const keptList = kept?.list;
    const fields = Math.min(columns - 1, Number.isFinite(listFields) && listFields >= 0 ? listFields : Number.isInteger(keptList) && keptList >= 0 ? keptList : FIRST_PAINT_LIST_FIELDS); // The head is a row like the others (sf-view-table 1.17.1).
    // C454 (R46): the box's and the «≡»'s cells are named, so the sheet
    // gives each piece its part's size and place (the 24 box, the 24
    // glyph, centred in a cell as wide as the table's).
    // The box and the glyph are the skeleton's icon piece (sf-skeleton-icon:
    // a square of the icon's size), not a text bar, whose height is the
    // capitals' of its text (C136 (1)).

    const piece = '<i class="sf-skeleton-text sf-skeleton-icon"></i>';

    const row = () => `<div>${select ? `<span data-chrome="select">${piece}</span>` : ""}${settingsColumn ? `<span data-chrome="menu">${piece}</span>` : ""}${`<span>${bar}</span>`.repeat(columns)}</div>`; // A part of more than one line is its lines with no gap between them,
    // as a wrapped value is (list-shape).


    const shape = this.listShape ?? (keptList === "resource" ? "resource" : null);
    const parts = shape === "resource" ? `${bar}<i class="sf-skeleton-text" data-supporting></i>` : shape ? shape.map(lines => lines === 1 ? bar : `<span data-lines="${lines}">${bar.repeat(lines)}</span>`).join("") : bar.repeat(fields + 1);
    const record = `<div${shape === "resource" ? " data-resource" : ""}>${select ? bar : "<span></span>"}<div${shape ? " data-shape" : ""}>${parts}</div>${settings ? control() : "<span></span>"}</div>`; // The footer as the view draws it (C97 (5)): the range at the start,
    // the page-size button, and the page row in the field appearance --
    // the arrows to the first and the previous page, the page field with
    // «из N», the arrows to the next and the last. The view's sheet lays
    // it out as the live row is laid out, so it wraps where the row does.
    // The page row's arrows and field only where the page row the page
    // wrote draws them: since sf-pagination 1.10.0 (pair ui-b654460cad2a,
    // C97, C167 (1), Larena LF-11) a page row with no page before and none
    // after draws no navigation, and before the host's first answer the
    // count is what the page wrote (firstPaintHasPages). Printed for a
    // one-page list, the arrows' line stood 48px under the range at 390
    // and went when the answer came (gate 24, view/reference @390).
    // «Показать ещё» across the list under its last row (D1), where the
    // list goes on past this page and the paging draws the button; the
    // page numbers only where the paging keeps them.

    const paging = this._firstPaintPaging();

    const goesOn = this.firstPaintHasPages;
    const moreRow = goesOn && paging !== null && paging !== "pages" ? `<div class="sf-data-view-skeleton-more" data-size="${this.size}">${control("more")}</div>` : "";
    const pages = goesOn && paging !== "more" && paging !== "endless";
    const pageRow = moreRow + `<div class="sf-data-view-skeleton-footer" data-size="${this.size}">` + `<div class="sf-data-view-skeleton-footer-start"><span>${bar}</span>${control("size")}</div>` + (pages ? `<div class="sf-data-view-skeleton-footer-pages">${control()}${control()}${control("page")}${control()}${control()}</div>` : "") + "</div>";
    return [// An own toolbar slot is a row of the view's layout, even empty.
    ownToolbar ? '<div class="sf-data-view-skeleton-own-toolbar"></div>' : "", // The list head's two rows hold their height from the first paint.
    // A view zone the person left open (VZ-1) holds its framed row too.
    headRows ? `<div class="sf-view-head-skeleton" data-size="${this.size}"${kept?.row > 0 || kept?.fields > 0 ? " data-kept" : ""}>${this.noHeading ? "" : `<div>${bar}</div>`}${headRow ? `<div${tall(kept?.row)}>${headRow}</div>` : ""}${kept?.fields > 0 ? `<div${tall(kept.fields)}>${control()}</div>` : ""}${this.keptPreferences?.viewZone === true ? `<div data-zone>${control()}${control()}</div>` : ""}</div>` : "", '<div class="sf-data-view-skeleton-records">', toolbar ? toolbarMarkup : "", `<div class="sf-data-view-skeleton-table">${row()}${Array.from({
      length: rows
    }, () => row()).join("")}</div>`, // The list's page box over its records (sf-view-table 1.24.0, VT-2).
    `<div class="sf-data-view-skeleton-list">${select ? `<div data-list-head>${bar}${bar}</div>` : ""}${record.repeat(rows)}</div>`, "</div>", this.renders("pagination") ? pageRow : ""].join("");
  } // The first paint's memory (view round 23 phase B, R46 rest; DEV: the
  // first row moved down 80 px at 1440 and 72 at 768 when the data came,
  // and the phone record skeleton was 109 tall over 52 rows). What the
  // head and the phone list look like is the host's answer -- the chips
  // the list keeps, whether the search took its own line, whether a phone
  // row is a title over one supporting line or a field list -- so the
  // skeleton cannot know it before that answer, and a reserve guessed for
  // every list would be wrong for most. The view keeps, in this browser
  // under preferences-key, the shape this list was last drawn in at this
  // width and size: the head row's and the phone fields line's height and
  // the phone row's shape. The next first paint draws that shape, so the
  // rows stand where the data will draw them. Nothing is kept without a
  // preferences-key; a page that knows the shape still says it
  // (list-shape), and that wins.


  _shapeBucket() {
    return `${this.size || "1/2"}@${Math.round((globalThis.innerWidth || 0) / 32) * 32}`;
  }

  get keptShape() {
    const all = this.preferencesKey ? this.keptPreferences?.firstPaint : null;
    const shape = all && typeof all === "object" ? all[this._shapeBucket()] : null;
    return shape && typeof shape === "object" ? shape : null;
  }

  _scheduleShape() {
    if (!this.preferencesKey || typeof globalThis.setTimeout !== "function") return;
    globalThis.clearTimeout?.(this._shapeTimer);
    this._shapeTimer = globalThis.setTimeout(() => this._keepShape(), 600);
  }

  _keepShape() {
    const key = this.preferencesKey;
    if (!key || !this.isConnected || this.getAttribute("data-sf-awaiting") !== null) return;

    const shown = node => Boolean(node?.getClientRects?.().length);

    const height = node => Math.round(node.getBoundingClientRect().height);

    const shape = {};
    const head = this.querySelector?.(":scope > .sf-view-head");

    if (shown(head)) {
      const row = head.querySelector(":scope > .sf-view-head-row");
      const fields = head.querySelector(":scope > .sf-view-head-fields");
      if (shown(row)) shape.row = height(row);
      if (shown(fields)) shape.fields = height(fields);
    }

    const list = this.table?.querySelector?.(":scope .sf-table-list");

    if (shown(list)) {
      const items = [...list.querySelectorAll(":scope > li.sf-table-list-item")].slice(0, 5);
      if (items.some(item => item.classList.contains("sf-table-resource"))) shape.list = "resource";else if (items.length) shape.list = Math.max(...items.map(item => item.querySelectorAll(".sf-table-list-field").length));
    }

    const stored = preferences()?.read(key) ?? {};
    const all = stored.firstPaint && typeof stored.firstPaint === "object" ? stored.firstPaint : {};

    const bucket = this._shapeBucket();

    if (JSON.stringify(all[bucket] ?? null) === JSON.stringify(shape)) return; // A few widths at most: the newest six.

    const kept = Object.fromEntries([...Object.entries(all).filter(([name]) => name !== bucket), [bucket, shape]].slice(-6));
    preferences()?.write(key, { ...stored,
      v: 1,
      firstPaint: kept
    });
  } // The host answered (a list, an empty one, a refusal or a failure): the
  // skeleton goes and the layout comes, in one frame.


  _endFirstPaint() {
    if (this.getAttribute("data-sf-awaiting") === null) return; // The stored kind is still to open (_openStoredLayout).

    if (this._storedLayoutWait) return; // So is the kept view, the one the person opened last (_openKeptView).

    if (this._keptViewWait) return;

    this._dropFirstPaint();

    this._scheduleShape(); // The bar for marked rows is made with the list (V10-1, _renderBulkBar).


    if (!this._bulkBar) this._renderBulkBand();
  } // The skeleton goes when the layout can draw: a board's code comes by the
  // Loader after the view's, so its skeleton stays until sf-view-board is
  // defined and has drawn its lanes (BD-2: no empty frame, no jump).


  _dropFirstPaint() {
    const drop = () => {
      this.removeAttribute?.("data-sf-awaiting");

      for (const node of this._firstPaintNodes()) node.remove?.();
    };

    const registry = globalThis.customElements;
    if (this.layoutKind === "cards" && typeof registry?.whenDefined === "function") return this._dropCardsFirstPaint(drop);

    if (this.layoutKind === "calendar" && typeof registry?.whenDefined === "function") {
      // The calendar draws its days at once from its first render.
      if (registry.get("sf-view-calendar") && (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this)?.querySelector?.(".sf-view-calendar__main")) return drop();
      if (this._firstPaintWait) return;
      const wait = registry.whenDefined("sf-view-calendar").then(async () => {
        (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.syncCalendar)(this);
        await (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this)?.whenRendered?.();
      });
      this._firstPaintWait = Promise.race([wait, this._kindGivesUp("sf-view-calendar")]).catch(() => {}).then(() => {
        this._firstPaintWait = null;
        drop();
      });
      return;
    }

    if (this._layoutTag() === "sf-view-table" && typeof registry?.whenDefined === "function") return this._dropTableFirstPaint(drop);
    if (this.layoutKind !== "board" || typeof registry?.whenDefined !== "function") return drop();
    if (registry.get("sf-view-board") && this.board?.querySelector?.(".sf-view-board__lanes > *")) return drop();
    if (this._firstPaintWait) return;

    const frame = () => new Promise(done => (globalThis.requestAnimationFrame ?? globalThis.setTimeout)(() => done()));

    const wait = registry.whenDefined("sf-view-board").then(async () => {
      this._syncBoard?.();

      for (let tries = 0; tries < 120; tries += 1) {
        await this.board?.whenRendered?.();
        if (this.board?.querySelector?.(".sf-view-board__lanes > *") || !this.board?.lanes?.length) return;
        await frame();
      }
    });
    this._firstPaintWait = Promise.race([wait, this._kindGivesUp("sf-view-board")]).catch(() => {}).then(() => {
      this._firstPaintWait = null;
      drop();
    });
  } // MOD1-1 (acceptance of view modular step 1): since sf-view-table is a
  // lazy relation, the view may be defined and have its host's answer long
  // before the table's code is in (on a slow line, or a list added after
  // the page loaded, MOD1-5). The skeleton stays until sf-view-table is
  // defined and has drawn, as the board's and the cards' do; before, the
  // view dropped it at the answer and drew «Показать ещё» and the footer
  // where the rows would be, then moved them down when the table came.


  _dropTableFirstPaint(drop) {
    const registry = globalThis.customElements;
    if (registry.get("sf-view-table")) return drop();
    if (this._firstPaintWait) return undefined;
    const wait = registry.whenDefined("sf-view-table").then(async () => {
      await this.table?.whenRendered?.();
    });
    this._firstPaintWait = Promise.race([wait, this._kindGivesUp("sf-view-table")]).catch(() => {}).then(() => {
      this._firstPaintWait = null;
      drop();
    });
    return undefined;
  } // When the view stops waiting for a display kind's code that is not
  // defined yet (MOD1-1). With the Loader bringing it (a rule claims the
  // tag), only when the Loader says the module failed to load: a time bound
  // would end the wait on a slow line and the list would move when the code
  // came. The Loader's word is its public call SF.Loader.settled(tag)
  // ("defined" or "failed", never rejects; core.runtime 1.67.0, group build
  // 17 L2), the same read as sf-view-table's _waitsForView; it replaced the
  // read of the core's internal pending tags (view round 17). Without the
  // Loader, or a tag no rule claims (bundles included by hand), after 3 s as
  // before.


  _kindGivesUp(tag) {
    const loader = globalThis.SF?.Loader;
    const claimed = Boolean(loader?.getCustomElementRules?.()?.[tag]);
    if (typeof loader?.settled !== "function" || !claimed) return new Promise(done => globalThis.setTimeout(done, 3000));
    return Promise.resolve(loader.settled(tag)).then(state => state === "failed" ? state : new Promise(() => {}));
  } // The cards' skeleton stays until sf-view-cards is defined and has drawn
  // its grid (CD-2), as the board's does.


  _dropCardsFirstPaint(drop) {
    if ((0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.cardsDrawn)(this)) return drop();
    if (this._firstPaintWait) return undefined;

    const frame = () => new Promise(done => (globalThis.requestAnimationFrame ?? globalThis.setTimeout)(() => done()));

    const wait = globalThis.customElements.whenDefined("sf-view-cards").then(async () => {
      (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.syncCards)(this);

      for (let tries = 0; tries < 120 && !(0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.cardsDrawn)(this); tries += 1) {
        await this.cards?.whenRendered?.();
        if ((0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.cardsDrawn)(this)) return;
        await frame();
      }
    });
    this._firstPaintWait = Promise.race([wait, this._kindGivesUp("sf-view-cards")]).catch(() => {}).then(() => {
      this._firstPaintWait = null;
      drop();
    });
    return undefined;
  }

  _firstPaintNodes() {
    return Array.from(this.children ?? []).filter(child => child.getAttribute?.("slot") === "first-paint");
  } // A component that takes a host port can also ask for one, so a consumer who
  // composes it inside something else does not have to find the element and call
  // a method on it. Raised once per connection and only while there is no port;
  // `setHostPort` is what answers it, synchronously or later. The name is the
  // shared convention rather than one of this element's own: the next composite
  // that takes a host port raises the same event, and a host answers them all
  // the same way.


  _requestHostPort() {
    if (this.hostPort || this._portRequested) return false;
    this._portRequested = true;
    this.dispatchEvent(new CustomEvent("sf-host-port-request", {
      bubbles: true,
      composed: true,
      detail: {
        component: this,
        context: {
          owner: this.portOwner,
          record: this.portRecord,
          group: this.portGroup
        }
      }
    }));
    return true;
  } // The port this list was given answers for the owner, record and group it
  // was asked with. A composite that keeps the element and writes another
  // record or group on it (lit reuses an element in the same template spot)
  // would go on listing the old group through the old port, and «Показать
  // все» would open the old group. So the port goes, every answer still on
  // the way is stale, and the list asks for its port again with the new
  // context, as a list connected with it would.
  // The old group's page, search, sort and filters are not the new one's:
  // the query starts from the empty one with the new group's own history
  // entry over it, as at connection.


  _askPortAgain() {
    this._leaveList();

    this.epoch += 1;
    this._unnamedView = null;
    this._shownView = null;
    this._namedView = "";
    this._tableOpening = null;
    this._unsavedPress = false;
    this._openedLook = null;
    this._placeBefore = null;
    this._openedFilter = null;
    this.hostPort = null;
    this._seenRecords = null;

    this._leaveColumns();

    this._portRequested = false;
    const query = { ...this.query,
      ...copy(HISTORY_EMPTY)
    };
    delete query.filters_chosen;
    delete query.saved_filter;
    this.query = query;
    this._historyQuery = this._readHistoryQuery();

    this._applyHistoryQuery(); // The search box shows the new group's search, not the old one's,
    // also while the person's focus is still in it (1.51.3, desk R2-a):
    // the text there was typed for the old group.


    this._syncSearchBoxes(this.query.search ?? "", {
      focused: true
    });

    this._setState("loading", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateLoading", this));

    this._requestHostPort();
  } // What a host needs to know to answer: which composite is asking and about
  // what. Set by whatever embedded this element; absent on a page list, which is
  // asking about nothing but itself.


  get portOwner() {
    return this.getAttribute("port-owner") || null;
  }

  get portRecord() {
    return this.getAttribute("port-record") || null;
  }

  get portGroup() {
    return this.getAttribute("port-group") || null;
  }

  disconnectedCallback() {
    // The message on a condition left out goes with the list; an element
    // moved in the page is connected again by then.
    Promise.resolve().then(() => {
      if (this.isConnected) return;

      this._closeRefused();

      this._refusedSaid = "";
    });
    this._languageOff?.();
    this._languageOff = null;
    this._footerWidth?.disconnect();
    this._footerWidth = null;
    this.epoch += 1;
    this._openedFilter = null;
    this._endlessWatched = null;
    globalThis.cancelAnimationFrame?.(this._endlessFrame ?? 0);
    this._endlessFrame = 0;
    if (this._endlessScroll) globalThis.removeEventListener?.("scroll", this._endlessScroll, {
      capture: true
    });
    this._endlessScroll = null; // Once per connection, so an element moved in the DOM asks again. Without
    // this reset a list re-attached into a different host would sit portless
    // and silent, which looks exactly like a host that chose not to answer.

    this._portRequested = false;
    this._controller?.abort();
    this._controller = null;

    if (this._onHostRecordClose) {
      globalThis.document?.removeEventListener?.("sf-view-properties-close", this._onHostRecordClose);
      this._onHostRecordClose = null;
      this._hostRecordOpen = null;
    }

    const events = [...Object.keys(EVENTS), ...LISTENED];

    for (const name of events) this.shadowRoot.removeEventListener(name, this._bound);

    for (const name of events) this.removeEventListener(name, this._bound);

    this.pending = null;
  } // A host adapter exposes raise(intent, payload, {signal}). No transport is implied.
  // Which of this element's own parts render. A list and not a boolean, because
  // a boolean would have to mean «all of it or none», and an embedded list wants
  // its rows without a search box while a page list wants both. The names are
  // the ones this element already publishes as parts and slots, so nothing here
  // gives an existing thing a second name -- `sf-view-table` keeps its own `toolbar`
  // and `sf-pagination` keeps `top`/`bottom`.


  get chrome() {
    const declared = this.getAttribute("chrome");
    if (declared === null) return [...CHROME_PARTS];
    return declared.split(/\s+/u).filter(part => CHROME_PARTS.includes(part));
  } // The same list as a call (VR5): view.chrome = ["toolbar", "search"]
  // writes the attribute; null or undefined removes it (every part).


  set chrome(parts) {
    if (parts === null || parts === undefined) this.removeAttribute("chrome");else this.setAttribute("chrome", (Array.isArray(parts) ? parts : String(parts).split(/\s+/u)).map(String).join(" ").trim());
  }

  setChrome(parts) {
    this.chrome = parts;
  } // The rows of «Настроить вид» a person sees (VR5-5): head.look of the
  // view document, or view.look set by a call; null shows every row.
  // locked still disables a row it does not hide.


  get look() {
    const own = this._look ?? this.viewConfig?.head?.look;
    return Array.isArray(own) ? own.map(String) : null;
  }

  set look(rows) {
    this._look = Array.isArray(rows) ? rows.map(String) : null;

    this._renderProjection();
  }

  renders(part) {
    const row = CHROME_WITHIN[part];
    if (!row) return this.chrome.includes(part);
    if (!this.renders(row)) return false;
    const chrome = this.chrome;
    if (this.getAttribute("chrome") !== null && chrome.some(word => CHROME_WITHIN[word]) && !chrome.includes(part)) return false; // The view document's own list (head.chrome): the parts shown; a
    // part it does not name is not drawn.

    const shown = this.viewConfig?.head?.chrome;
    if (Array.isArray(shown) && !shown.map(String).includes(part)) return false;
    return true;
  } // Whether the list offers anything to do with marked rows: bulk actions
  // given to the view (bulkActions) or written on its page row (actions).


  get hasBulkActions() {
    if (this._bulkActions?.length) return true;
    let pagination = null;

    try {
      pagination = this.pagination;
    } catch {
      pagination = null;
    }

    return (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowActions)(pagination ?? this.querySelector?.(":scope > sf-pagination")).length > 0;
  } // Whether the rows, cards and events carry boxes (view round 12, VHF-11,
  // owner remark via DEV msg-c31ccebd): a box is there to mark records for
  // a bulk action, so without one there is none -- the table drew boxes that
  // did nothing and the cards a bar «Выбрано 1 ×», the same in every layout
  // now. A host that names select in its own chrome keeps the boxes (it does
  // something with the selection itself).


  selects() {
    if (!this.renders("select")) return false;
    if (this.getAttribute("chrome") !== null) return true;
    return this.hasBulkActions;
  } // How many rows an embedded list draws at most. Zero is no cap, which is what
  // a page list is. Not `limit`, which reads like a query limit the host owns,
  // and not `page-size`, which the pagination and the table already use for the
  // host's paging -- a cap is what this element shows of a page it already has.


  get rowCap() {
    const declared = Number.parseInt(this.getAttribute("row-cap") ?? "", 10);
    return Number.isFinite(declared) && declared > 0 ? declared : 0;
  }

  get cappedRecords() {
    // A tree is drawn whole, as far as it is open: the cap is a list's.
    if (this.treeMode === "tree") return (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.visibleRows)(this.tree);
    const cap = this.rowCap;
    return cap ? this.records.slice(0, cap) : this.records;
  }

  get capHidesRows() {
    const cap = this.rowCap;
    return Boolean(cap) && (this.records.length > cap || this.hasNext === true);
  } // The whole list is the host's to open. The component has no address to build
  // one from, and a route it guessed would send a person to a page the product
  // may not have. The query travels so the full view opens on the records the
  // person was looking at rather than on an unfiltered collection.


  openList(reason = "row-cap") {
    if (!this.hostPort) return Promise.resolve({
      answer: "unavailable",
      reason: "port-not-connected"
    });
    return this._raise("list.open", {
      reason,
      query: {
        search: this.query.search ?? "",
        filters: { ...(this.query.filters ?? {})
        }
      }
    });
  } // The presentation attributes are observed, because they are read when the
  // projection runs and nothing re-ran it. A consumer rendering this element
  // through a template sets its attributes after it is in the document, so the
  // first projection saw no `chrome` at all and drew the full page chrome -- a
  // consumer reported the fallback «Поиск / Сохранить вид» form standing inside a
  // group that had asked for no chrome, until data arrived and projected again.
  // The step of the size ladder the view's controls take, handed to the table,
  // the page row and the selection band: 1, or the admin's dense 1/2, where the
  // view stands beside the admin menu's 32px rows (owner, 2026-10-13).


  get size() {
    return this.getAttribute("size") === "1/2" ? "1/2" : "1";
  } // The size written on the controls the view makes and on its table: the
  // view's own when it has one, none when it has not, so page density moves
  // them with the page (C22). A table given size 1 by a view without one
  // stayed 40 under compact density, beside the page's 32 (Larena,
  // 2026-11-10).


  get controlSize() {
    const size = this.getAttribute("size");
    return size === "1/2" || size === "1" ? size : null;
  }

  static get observedAttributes() {
    return ["chrome", "row-cap", "aria-label", "size", "preferences-key", "head", "heading", "no-heading", "paging", "bulk-actions", "page-sizes", ...PORT_CONTEXT, ...LIST_ATTRIBUTES, ...LABEL_ATTRIBUTES];
  } // The words of the table and the pagination the view draws itself, written
  // on the view and passed on: a host that let the view draw its own table
  // had no way to word it, so a list inside the CMS settings spoke the
  // fallback words (Larena, 2026-10-13). A word the view is not given is left
  // to the part's own default; one that is removed is removed there too.


  _forwardLabels() {
    this._forwarded ??= new Set();

    const pass = (target, from, to = from) => {
      if (!target?.setAttribute) return;
      const value = this.getAttribute(from);
      const key = `${target.localName}:${to}`;

      if (value === null) {
        if (this._forwarded.delete(key)) target.removeAttribute(to);
        return;
      }

      target.setAttribute(to, value);

      this._forwarded.add(key);
    };

    for (const name of TABLE_LABELS) pass(this.table, name);

    for (const name of PAGINATION_LABELS) pass(this.pagination, name);

    pass(this.pagination, "pagination-aria-label", "aria-label");
  }

  attributeChangedCallback(name, previous, next) {
    if (previous === next || !this.isConnected) return; // Another record or group of the composite this list stands in: the
    // port answered for the last one is not this one's (Larena, record
    // card tabs: «Сайты» kept the licences and «Показать все» opened them).
    // Not while the element upgrades: its attributes are read before
    // connectedCallback, which asks once for all of them.

    if (PORT_CONTEXT.includes(name) && this._controller) this._askPortAgain();
    if (name === "preferences-key") this._applyPreferences();
    if (name === "chrome") this._lightDefaults();
    if (name === "bulk-actions") this._readBulkActionsAttribute(); // The sizes offered are the attribute's again, with the one in force.

    if (name === "page-sizes") this._sizesRead = null; // A layout written after the view drew (switchLayout, or a page):
    // the content element becomes the layout's own.

    if (name === "layout") {
      this._swapContent();

      this._holdLayoutLoad();
    }

    this._renderProjection();

    if (name === "chrome") this._syncSelectMarks();
  } // The row boxes taken away by the chrome (select off) with rows marked
  // (register VL-71, LV4-3): the marks are not shown and the bar goes with
  // them -- a bar would act on rows whose marks nobody sees. They are kept,
  // and the boxes back bring them back with their bar (VL-30).


  _syncSelectMarks() {
    const on = this.renders("select");

    if (on) {
      if (!this._marksHidden) return;
      this._marksHidden = false;

      this._applyOwnMarks();

      this._countMarks(this._bulkIds().length);

      this._renderBulkBand();

      return;
    }

    if (this._marksHidden) return;
    const table = this.table;
    if (!this.markedIds.length && !(table?.getSelectedRecordIds?.() ?? []).length) return;
    this._marksHidden = true; // The table's own clear is not the person's: the marks stay kept.

    this._holdMarks = (this._holdMarks ?? 0) + 1;
    table?.clearSelection?.();
    if (this.layoutKind === "cards") this.cards?.clearSelection?.();

    this._countMarks(0);

    this._renderBulkBand();

    const release = () => {
      this._holdMarks = Math.max(0, (this._holdMarks ?? 1) - 1);
    };

    const frame = globalThis.requestAnimationFrame ?? (callback => setTimeout(callback, 16));

    frame(() => setTimeout(release, 0));
  } // A layout switched to after the first paint whose code is still on the
  // way (the Loader brings sf-view-board, -cards, -calendar when first
  // used): the head, the marks and the footer stay; only the list's place
  // shows the layout's skeleton, until the element is defined and has drawn
  // (view site acceptance VSA-5: the example went blank for 0.6-3.8 s).


  _holdLayoutLoad() {
    const registry = globalThis.customElements;

    const tag = this._layoutTag();

    this._layoutHold?.remove?.();
    this._layoutHold = null;
    this.removeAttribute?.("data-sf-layout-loading");
    if (!this._answered || this.getAttribute("data-sf-awaiting") !== null || typeof document === "undefined" || typeof registry?.get !== "function" || registry.get(tag)) return;
    const hold = document.createElement("div");
    hold.setAttribute("slot", "content");
    hold.setAttribute("aria-hidden", "true");
    hold.setAttribute("data-sf-layout-hold", "");
    hold.className = "sf-data-view-skeleton sf-skeleton sf-skeleton--animation-pulse";
    hold.setAttribute("data-size", this.size);
    hold.innerHTML = this._firstPaintMarkup(hold);
    this.append(hold);
    this._layoutHold = hold;
    this.setAttribute("data-sf-layout-loading", "");
    const token = this._layoutHoldToken = (this._layoutHoldToken ?? 0) + 1;

    const frame = () => new Promise(done => (globalThis.requestAnimationFrame ?? globalThis.setTimeout)(() => done()));

    const drawn = () => {
      const element = this.querySelector?.(`:scope > ${(0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)(tag)}[slot="content"]`); // A layout element may draw as display: contents (sf-view-board):
      // then its own box is empty and its children carry the height.

      const boxes = element ? [element, ...(element.children ?? []), ...(element.shadowRoot?.children ?? [])] : [];
      return boxes.some(box => box.getBoundingClientRect?.().height > 0);
    };

    const wait = registry.whenDefined(tag).then(async () => {
      for (let tries = 0; tries < 120 && !drawn(); tries += 1) await frame();
    }); // Until the kind's code is in, or the Loader says it failed (MOD1-1;
    // an 8 s bound moved the list on a slow line).

    Promise.race([wait, this._kindGivesUp(tag)]).catch(() => {}).then(() => {
      if (token !== this._layoutHoldToken) return;
      hold.remove();
      if (this._layoutHold === hold) this._layoutHold = null;
      this.removeAttribute("data-sf-layout-loading");
    });
  } // The list head (head="list"; owner decisions C297, C299, C300, C301): the
  // title row and the head row above the list, drawn by js/head.js in the
  // light DOM (slot head) where the Framework's styles reach them. Without
  // it the table draws its own toolbar, as before.


  get listHead() {
    return this.getAttribute("head") === "list";
  } // no-heading (1.49.0): the list head without its title row, for a page
  // whose own head (sf-header-page) already says the name. A boolean
  // attribute, not a chrome word: a chrome that names parts would lose the
  // title on every page written before. "false" reads as absent. The
  // list's name stays the view's aria-label (accessibility.name).


  get noHeading() {
    return this.hasAttribute("no-heading") && this.getAttribute("no-heading") !== "false";
  } // «Вид» of the list head (head="list", C405: the drill menu of the shown
  // display kind), opened from outside the head. Answers an outcome;
  // without the list head nothing opens. The table's «Все колонки…» opens
  // its own column window since C406 (the gear is always there).


  openCustomize() {
    if (!this.listHead || !this._head) return {
      outcome: "refused",
      reason: "no-list-head"
    };
    return this._head.openLook() ? {
      outcome: "applied"
    } : {
      outcome: "refused",
      reason: "look-off"
    };
  }

  _syncHead() {
    const part = this.shadowRoot?.querySelector('[part="head"]');

    if (!this.listHead) {
      if (this._head) {
        this._head.detach();

        this._head = null;
        this.removeAttribute("data-display");
      }

      if (part) part.hidden = true;
      return;
    }

    if (!this._head) {
      this._head = new _js_head_js__WEBPACK_IMPORTED_MODULE_24__.ListHead(this, {
        text: key => (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, key, this),
        raise: (intent, payload) => this._raise(intent, payload),
        OptionNames: _view_common_options_source_js__WEBPACK_IMPORTED_MODULE_12__.OptionNames
      });
      this._ensureElements(["sf-button", "sf-button-icon", "sf-segmented", "sf-badge", "sf-input", "sf-popover", "sf-drawer", "sf-tabs", "sf-checkbox", "sf-radio", "sf-icon", "sf-menu-context", "sf-settings"])?.catch?.(() => {});
    }

    if (!this.isConnected) return;

    this._head.attach();

    if (part) part.hidden = !this.renders("toolbar");
    if (this.hostPort) this._head.describe(this.hostPort);

    this._head.render();
  } // The columns, their revision and a save still waiting are the old list's:
  // none of it goes to another port, nor holds its answer back. The person
  // whose change was waiting is told (_columnsLeft).


  _leaveColumns() {
    this._columnScope.gone = true;
    this._columnScope = {
      writes: 0,
      sending: false,
      next: null,
      idle: null
    };
    this.columnSettings = null;
    this._columnLayer = null;
    this._columnLayerGiven = null;
  } // Whether the views on screen, of the list left, have this one.


  _viewOfList(key) {
    return (this.savedViews ?? []).some(view => String(view?.key ?? view?.id ?? "") === String(key ?? ""));
  } // What names the list: the host's collection, and the owner, record and group
  // a list inside a card was asked for. Empty where the page names none.


  _listName() {
    const parts = [this.getAttribute("collection"), this.portOwner, this.portRecord, this.portGroup].map(one => one || "");
    return parts[0] || parts[3] ? JSON.stringify(parts) : "";
  } // The list under the view becomes another one: its records may have the same
  // numbers. What was marked and what stands open was meant for the records
  // before, so it goes, and nothing of it is sent. _rowsLeft is the one answer
  // to whether the list on screen is still the one before: set here, taken
  // back by the first applied answer (_takeList) and by nothing else. What it
  // forbids is worked out from it wherever it is needed, never kept apart:
  // the sending (OF_THE_LIST in _raise), the presses (_layRowsLeft), and a
  // part asks for it (left), also one put aside meanwhile.


  _leaveList() {
    // What was said of the old list goes with the first answer of the new one.
    this._byPerson = true;
    this._listsAsked = null;
    this._ownKeys = null;
    if (!this.hostPort) return;
    this._rowsLeft = true;

    this._letGo();

    this._layRowsLeft();
  } // The first answer of the new list. What was opened over the old rows while
  // it was on its way goes as well: from here on its record would be found in
  // the new list by its number, with the new revision.


  _takeList() {
    this._rowsLeft = false;

    this._letGo();

    this._layRowsLeft();
  }

  _letGo() {
    for (const close of [...(this._listWindows ?? [])]) close();

    const left = () => this._rowsLeft === true;

    for (const part of new Set([this._head, this.table, ...this._partsInside("sf-view-table"), ...this._otherParts()])) part?._leaveList?.({
      left
    });

    this._marksOf = null;
    this._allMarkedOf = null;
    this._acted = null;
    this._seenRecords = null;

    this._clearMarks();

    this._takeForAll(null);

    this._allLeft = null;
  } // The page's own elements of a kind, the one put aside by _swapContent too.


  _partsInside(tag) {
    return [...(this.children ?? [])].filter(child => (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.isTag)(child, tag));
  } // The page's own table while another kind is on screen: its rows stay, their boxes with them.


  _tablesAside() {
    return this._partsInside("sf-view-table").filter(table => table !== this.table);
  }

  _otherParts() {
    const kinds = ["sf-view-cards", "sf-view-board", "sf-view-calendar"];
    return [...new Set([this.cards, this.board, this.querySelector((0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view-calendar")), ...kinds.flatMap(tag => this._partsInside(tag))])].filter(Boolean);
  } // The presses are held while the new list is read, and only then: a read
  // that ended without it leaves the person a way on -- «Try again», the
  // search and the filters. The table holds its own rows; its toolbar goes on.


  _listHeld() {
    return this._rowsLeft === true && this._dataState === "loading";
  }

  _layRowsLeft() {
    for (const part of this._otherParts()) (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.holdPresses)(part, this._listHeld());

    this._head?._layListLeft?.();
  }

  setHostPort(host) {
    if (!host || typeof host.raise !== "function" || !SUPPORTED_PORT_VERSIONS.includes(host.version)) {
      throw new TypeError(`sf-view requires a declared dataview host port: ${SUPPORTED_PORT_VERSIONS.join(", ")}`);
    } // Another list is told by its name, not by the host object: a host may give
    // a new one for the same list. A list without a name is known by nothing
    // else, so there another object is another list: a mark lost can be set
    // again, a record of another list deleted cannot be brought back.
    // The same object after the list is given its first name is the same list.


    const name = this._listName();

    const another = name && this._namedList ? name !== this._namedList : this.hostPort !== host;

    if (this.hostPort && another) {
      this._leaveList();

      this._leaveColumns();

      this.epoch += 1;
    }

    this._namedList = name;
    this.hostPort = host;

    this._applyForAll();

    if (this.isConnected) this.refresh("host-connected");
    return this;
  } // An action under the filter carries the search since port 1.20.0. A host of an
  // earlier edition would act on the filters alone, on records the search hides.


  get searchHidesForAll() {
    return String(this.query?.search ?? "") !== "" && !portAtLeast(this.hostPort?.version, "1.20.0");
  } // «Выбрать все N» is offered when the host can act on all (bulk-under-filter);
  // a page that writes show-action-for-all on its page row decides (stand 24 P2).
  // Under a search only a host that reads the search is asked (searchHidesForAll).


  get _offersForAll() {
    return !this.searchHidesForAll && (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowFlag)(this.pagination, "show-action-for-all", this.hostOffers("bulk-under-filter"));
  }

  _applyForAll() {
    if (this.searchHidesForAll) this._putForAll(false);
    const offers = this._offersForAll;
    if (offers && !this._offeredForAll) queueMicrotask(() => this._askCountForAll());
    this._offeredForAll = offers;
  } // All the records under the filter, or the marked ones again. The action is
  // applied against a confirmed number, so it is asked for here where the list
  // has none: the person sees what the action touches before pressing it.


  _setForAll(on) {
    const next = Boolean(on);
    if (next === this._forAll || next && !this.pagination) return;
    this._forAll = next; // «All» chosen now is of the query as it is now.

    if (next) this._allOf = null;

    this._keepChoice();

    this._renderBulkBand(); // Until 2027-01-31: the page row sends sf-pagination-action-for-all-change to a
    // page that listens there, once, since the row says nothing it says already.


    this.pagination?.setActionForAll?.(this._forAll);
    if (this._forAll) this.pagination?.requestCount?.("action-for-all");
  } // A record taken off ends the choice of all for good: it does not come back with the
  // answer to a switch, nor through a question still open over it.


  _endForAll() {
    this._setForAll(false);

    if (this._allMarkedOf) this._allMarkedOf[marksKind(this._layoutTag())] = null;
    this._allOf = this._allLeft = null;
  } // `shown` are on screen and `on` of them are marked. While a kind waits for the answer
  // to its switch, its choice of all is not shown, and any record not marked ends it.


  _takenOff(shown, on) {
    if (!this._forAll && !this._ownHeld) return;
    const marked = new Set((on ?? []).map(String));
    if (shown.some(id => !marked.has(String(id)))) this._endForAll();
  } // The choice of all where nobody chose anything: no event. Until 2027-01-31 a page
  // may read it on its page row (actionForAll), which SIMAI Framework drops then.


  _putForAll(on) {
    this._forAll = on;
    const row = this.pagination;
    if (row && (row.actionForAll ?? on) !== on) row.setState?.({
      actionForAll: on
    });
  } // How many rows are marked. «All» lasts while the marks do (C295, BA-3): another
  // number takes it back, so an action after it no longer goes to all N.


  _countMarks(count) {
    const row = this.pagination;
    const before = this._marksCounted?.row === row ? this._marksCounted.count : count;
    const first = this._marksCounted?.row !== row;
    this._marksCounted = {
      row,
      count
    };
    this._rowSaidAll = false; // Until 2027-01-31 the page row keeps the number and the choice for a page that
    // reads them there; a number that changes under «all» it takes back and says itself.

    this._putForAll(this._forAll);

    if (row?.selectedCount !== undefined) row.setState?.({
      selectedCount: count
    });
    if (before !== count && !this._rowSaidAll) this._setForAll(false);
    if (first || before !== count) queueMicrotask(() => this._askCountForAll());
  } // The bar offers «Выбрать все N» once the whole page is marked: a list
  // without its number asks for it then.


  _askCountForAll() {
    const row = this.pagination;
    const count = this._marksCounted?.count ?? 0;
    if (row?.isConnected && this._offersForAll && count > 0 && count >= (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.pageCount)(row)) row.requestCount?.("action-for-all");
  } // `message` is for the live region only: it is announced, never laid out.


  _setState(state, message = "") {
    // A view asked for waits for a save of the columns (_raise): another
    // answer in between -- that save refused, a list read -- does not end
    // the loading. What it says is said all the same.
    if (this._columnScope?.opens && ["populated", "empty"].includes(state)) {
      state = "loading";
      message ||= (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateLoading", this);
    }

    this._dataState = state;
    if (state !== "loading") this._endFirstPaint();

    this._layRowsLeft();

    this.setAttribute("data-state", state);
    this.setAttribute("aria-busy", state === "loading" ? "true" : "false");
    if (this.table && state === "empty") this.table.emptyContext = this._emptyContext(); // A load the person caused -- a search or a filter they set -- that
    // fails is an alert; any other failed load is said politely.

    if (this.table && state === "error") {
      this.table.emptyContext = {
        caused: ["search", "filter"].includes(this._queryReason),
        ...this._errorContext()
      };
    }

    this.table?.setDataState?.(state);
    if (this.layoutKind === "cards") (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.syncCardsState)(this, state);

    this._syncLayoutBrick(); // A failed or refused list has nothing to count: the page row goes with
    // it until a list comes back (docs trial 4: «Всего: 10» over an error).


    const pageRow = this.shadowRoot.querySelector('slot[name="pagination"]');
    if (pageRow && ["error", "no-access"].includes(state)) pageRow.hidden = true; // A board's or the cards' count follows the state (view round 7).

    if (this.layoutKind === "board" || this.layoutKind === "cards") this._queueFooter();
    const status = this.shadowRoot.querySelector('[part="status"]');
    status.hidden = !message;
    status.textContent = message;
    this.dispatchEvent(new CustomEvent("sf-view-state", {
      bubbles: true,
      composed: true,
      detail: {
        state,
        message,
        instance_id: this.instanceId
      }
    }));
  } // What a list that could not come says: the host's sentence, and for a
  // refused query what can help instead of a retry -- the same question
  // brings the same refusal (Larena, 2026-12-23). A real failure
  // (unavailable, a broken call) carries no hint and keeps «Повторить».


  _errorContext() {
    const message = this._queryMessage ? {
      message: this._queryMessage
    } : {};
    if (!this._queryDeclined) return message;
    const narrowed = String(this.query.search ?? "").trim() !== "" || hasValue(this.query.filters) || Boolean(this.query.saved_filter);
    return { ...message,
      refused: true,
      hint: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, narrowed ? "stateRefusedChange" : "stateRefusedAsk", this)
    };
  } // What the board and the calendar draw in place of their records, in the
  // table's words: the host refused the query (for access, or as asked), or
  // the load failed. A failure stands over records too, as in the table: they
  // are kept, not drawn, and come back while the list is asked again. null is
  // nothing to say; undefined, while a query runs with no records to draw,
  // leaves what stands.


  _layoutBrick() {
    if (this._queryRefused) return this._emptyContext();
    if (this._queryDeclined) return {
      kind: "error",
      ...this._errorContext()
    };

    if (this._dataState === "loading") {
      return (this.records ?? []).length || (this.boardLanes ?? []).some(lane => lane.records?.length) ? null : undefined;
    }

    if (this._dataState === "error") return {
      kind: "error",
      ...this._errorContext()
    };
    return null;
  }

  _syncLayoutBrick() {
    const element = this.layoutKind === "board" ? this.board : this.layoutKind === "calendar" ? (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarOf)(this) : null;
    const brick = element ? this._layoutBrick() : undefined;
    if (brick !== undefined) element.emptyContext = brick;
  } // What an intent carries, copied, with its conditions as the host takes
  // them (hostFilters): in the query, on its own or in a saved filter.


  _forHost(payload) {
    const sent = copy(payload);
    const fields = [...(this._head?.description?.fields ?? []), ...(this.table?.filterFields ?? []), ...(this.columns ?? [])];

    for (const part of [sent, sent?.query, sent?.filter]) {
      if (part?.filters && typeof part.filters === "object" && !Array.isArray(part.filters)) part.filters = (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.hostFilters)(part.filters, fields);
    }

    return sent;
  } // The conditions of an answer: one that comes back as it was sent is the
  // person's own again, the rest are read in the present names.


  _readFilters(echoed) {
    const asked = this.query.filters ?? {};
    return (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.normalFilters)(Object.fromEntries(Object.entries(copy(echoed) ?? {}).map(([key, entry]) => [key, Object.hasOwn(asked, key) && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.conditionActive)(entry) && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.sameFilters)({
      [key]: entry
    }, {
      [key]: asked[key]
    }) ? asked[key] : entry])));
  } // The conditions the host did not apply (echo.filters_rejected): it answered
  // with the rows as if they were not there, and may send them back as chosen.
  // They leave the query, and the history entry still to be asked, so no field,
  // chip or saved filter shows them applied; the sentence that names them is
  // the answer, or the host's own where it sent one (_queryApplied).


  _dropRefused(echo, asked = this.query.filters) {
    const chosen = { ...asked,
      ...this.query.filters
    };
    const refused = (Array.isArray(echo?.filters_rejected) ? echo.filters_rejected : []).map(String).filter((key, at, all) => all.indexOf(key) === at && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.conditionActive)(chosen[key]));
    if (!refused.length) return "";
    const own = this._queryApplied; // Over a read of the list's own, what was left out before stays named.

    const left = this._refusedLeft = { ...(this._refusedSaid && !this._byPerson ? this._refusedLeft : {}),
      ...Object.fromEntries(refused.map(key => [key, chosen[key]]))
    }; // Said again when the renderers or the language come (_sayRefusedAgain).

    this._refusedWords = () => {
      const named = Object.keys(left).map(key => {
        const field = this._head?.field?.(key);
        const label = field?.label ?? (this.columns ?? []).find(one => one?.key === key)?.label ?? key;
        const words = field ? this._head._conditionWords(field, left[key]) : "";
        return `«${words ? `${label}: ${words}` : label}»`;
      });
      return own || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageWord)(DATA_VIEW_TEXT, named.length > 1 ? "noticeFiltersLeftOut" : "noticeFilterLeftOut", this, {
        vars: {
          filters: named.join(", ")
        }
      });
    };

    const filters = { ...this.query.filters
    };

    for (const key of refused) delete filters[key];

    this.query = { ...this.query,
      filters
    };

    for (const key of refused) delete this._historyQuery?.filters?.[key];

    this.table?._dropFilterValues?.(refused);
    return this._refusedWords();
  } // Said until the person changes what is asked or closes it: the condition
  // is out of the query, so no later read would name it again.


  _tellRefused(text) {
    const stands = this._refusedSaid && !this._byPerson && (!text || text === this._refusedSaid);
    this._byPerson = false;

    if (stands) {
      this._setState(this._dataState, this._refusedSaid);

      return;
    }

    this._closeRefused();

    this._refusedSaid = text;
    if (!text) return;

    this._setState(this._dataState, text);

    this._noticeRefused();
  } // A notice of its own: another message of the view does not take its place.


  _noticeRefused() {
    this.notify(this._refusedSaid, {
      kind: "warning",
      duration: 0
    });
    this._refusedNotice = this._notifyHandle ?? this._notice?.firstElementChild ?? null;
    this._notifyHandle = null;
  } // Whether there was one to close: the person may have closed it.


  _closeRefused() {
    const notice = this._refusedNotice;
    this._refusedNotice = null;
    if (!notice) return false;
    if (!this._notice || notice.parentNode !== this._notice) return notice.close?.() !== false;
    this.notify("");
    return true;
  } // The same sentence once its words are here: a list opened by a reload is
  // answered before the renderers and the page's language have come.


  _sayRefusedAgain() {
    const was = this._refusedSaid;
    if (!was || !this.isConnected) return;

    const text = this._refusedSaid = this._refusedWords();

    if (text === was) return;
    const status = this.shadowRoot?.querySelector('[part="status"]');
    if (status?.textContent === was) status.textContent = text;
    if (this._closeRefused()) this._noticeRefused();
  } // What the list does with no press of the person's (READS).


  _byItself(act) {
    const held = this._ownAct;
    this._ownAct = true;

    try {
      return act();
    } finally {
      this._ownAct = held;
    }
  } // A refused query leaves no record of the last answer on screen, in any
  // layout: the board and the calendar hold copies of their own.


  _dropRecords() {
    this.records = [];
    this.appended = null;
    this.total = 0;
    this.countKnown = false;
    this.boardLanes = [];
    this._boardFresh = true;
    (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.dropCalendar)(this);
  } // Why the list is empty, from what the view already knows (owner,
  // 2026-10-14): the host refused the query -- no access; a search or a
  // filter is on -- nothing found, and what a reset would clear; otherwise
  // no data. The table draws it.


  _emptyContext() {
    if (this._queryRefused) return this._queryMessage ? {
      kind: "no-access",
      message: this._queryMessage
    } : {
      kind: "no-access"
    };
    const search = String(this.query.search ?? "").trim() !== "";
    const filters = hasValue(this.query.filters);
    if (search || filters) return {
      kind: "nothing-found",
      reset: search && filters ? "both" : search ? "search" : "filters"
    };
    return {
      kind: "no-data"
    };
  } // Whether the host offers a capability: announced, or -- for the two that
  // were baseline before port 1.10.0 -- implied by an earlier version.


  hostOffers(capability) {
    // The connected port, else the one the page declared (knownPort).
    const port = this.hostPort ?? this._declaredPort ?? null;
    if (!port) return false;
    if (port.capabilities?.includes?.(capability)) return true;
    return BASELINE_UNTIL_1_10.has(capability) && !portAtLeast(port.version, "1.10.0");
  } // Whether the host keeps saved filters (Larena Z-032): it announces
  // saved-filters (simai.dataview-port 1.18.0 names the capability), or it
  // sends its list of saved filters (data.saved_filters, an empty list too).
  // A host with neither has nowhere to keep a filter: the head offers no
  // «Сохранить фильтр», no «Сохранить» into a set and no tab of saved
  // filters, and raises no filter.* (it answered «Хост не поддерживает это
  // действие» before).
  // COMPAT until 2027-02-01: the second reading -- a sent saved_filters list
  // counts as the capability saved-filters -- is a transition rule, stage
  // compat in ui-source contracts/changes/journal.json, record
  // behaviour-dataview-saved-filters-list-as-capability (port 1.18.0
  // compatibility.deprecated, read_until 2027-02-01). The sweep removes
  // `|| this._savedFiltersListed === true` here, and the flag, on that day;
  // a host announces saved-filters before it.


  offersSavedFilters() {
    return this.hostOffers("saved-filters") || this._savedFiltersListed === true;
  } // Whether the host can take the default mark off a saved filter:
  // filter.default {id, default: false}, simai.dataview-port 1.19.0. The
  // payload of an earlier edition is closed, and a host that left the key
  // unread would make the filter the default again.


  clearsDefaultFilter() {
    return portAtLeast(this.hostPort?.version, "1.19.0");
  } // The host's latest word on one saved filter after a conflict on
  // filter.update: the list it sent with the answer (data.saved_filters), or
  // else the current_revision it named, written into that filter (ids
  // compared as strings, port 1.18.0). Nothing else is redrawn: the notice
  // of the conflict stays, and «Сохранить» beside the set stays, so a press
  // again writes over the revision the host holds now.
  // A sent list without that filter (deleted meanwhile; desk note N3 of
  // view 1.28.2) is the host's word that the set is gone: the list is taken
  // as it is, current_revision is not written into a set the host no longer
  // lists, and the head is drawn again, so «Сохранить» beside the set goes
  // and nothing is written into it -- the conditions stay on screen and
  // «Сохранить фильтр» offers them as a new set. The notice stays.


  _takeSavedFilterRevision(id, answer) {
    // The open one goes on as it was opened, at the revision the host holds
    // now: the person was told (_toldOf).
    const find = () => this.savedFilters.find(one => String(one?.id) === String(id));

    const told = listed => {
      if (this._openedFilter?.id === String(id)) this._openedFilter = this._toldOf(this._openedFilter, listed, find(), answer, _js_head_js__WEBPACK_IMPORTED_MODULE_24__.setPrint);
    };

    if (Array.isArray(answer?.data?.saved_filters)) {
      this._takeSavedFilters(answer.data.saved_filters);

      const item = find();
      if (item) told(item);else if (id != null) this._head?.render?.();
      return;
    }

    const current = answer?.current_revision ?? answer?.data?.current_revision;
    if (id == null) return;
    told();
    if (current == null) return;
    const list = Array.isArray(this.savedFilters) ? this.savedFilters : [];
    if (!list.some(item => String(item?.id) === String(id))) return;
    this.savedFilters = list.map(item => String(item?.id) === String(id) ? { ...item,
      revision: current
    } : item);
  } // Which saved view is asked for and not on screen yet: until view.open is
  // applied and a query that names the view is answered, the columns on
  // screen are the ones of the view before, and saving would write them
  // over this one. A host that will not open it leaves it so.
  // _awaitedOpening: true while view.open is not applied, "opened" once it
  // is, false when the view is asked for by the query alone.


  _noteViewAsked(intent, payload) {
    if (intent === "view.open") {
      this._viewTurn += 1;
      this._awaitedView = String(payload?.key ?? "");
      this._awaitedOpening = true;
      return;
    }

    if (intent !== "query.change" || this._givenView === undefined) return;
    const key = viewId(payload.query);
    const first = String(this.savedViews?.[0]?.key ?? "");
    if (key === "" || key === this._givenView || key === this._awaitedView || this._givenView === "" && key === first) return;
    this._viewTurn += 1;
    this._awaitedView = key;
    this._awaitedOpening = false;
  } // The view an answered query gave: the one the host names in its echo,
  // the one asked for, the one view.open opened (a page's openView() names
  // it in no query), else the first of the list the host sent then: when it
  // is gone, the next one in its place was not given.


  _noteViewGiven(intent, payload, data) {
    if (intent === "view.open") {
      this._showInTable(String(payload?.key ?? ""));

      if (String(payload?.key ?? "") === this._awaitedView) this._awaitedOpening = "opened";
      this._openedLook = null;
      this._placeBefore = null;
      return;
    }

    if (intent !== "query.change") return;
    const views = Array.isArray(data?.saved_views) ? data.saved_views : this.savedViews;
    const named = viewId(data?.echo) || viewId(payload.query); // Only a name that changed: a host may go on naming the view before
    // the one opened in the table's picker.

    if (named !== "" && named !== this._namedView) this._showInTable(named);
    this._namedView = named;
    if (named !== "") this._unnamedView = null;else if (this._awaitedOpening === "opened") this._unnamedView = this._awaitedView;else this._unnamedView ||= String(views?.[0]?.key ?? "");
    const key = named || this._unnamedView;

    if (key !== "" && key === this._awaitedView) {
      if (this._awaitedOpening === true) return;
      this._awaitedView = null;
      this._awaitedOpening = false;
    }

    this._givenView = key;
    if (this._openedLook?.key === key) return; // As it was picked, from the list the person had; after a reload as
    // the history entry kept it, when the fields on screen are its own;
    // after a write here as the host lists it now.

    const find = list => Array.isArray(list) ? list.find(one => String(one?.key) === key) : undefined;

    const listed = find(data?.saved_views);
    const view = this._lookWritten ? listed ?? find(this.savedViews) : find(this.savedViews) ?? listed;
    const back = this._historyLook?.key === key && canonical(this._historyChosen ?? null) === canonical(this.query.filters_chosen ?? null) ? this._historyLook : null;
    this._historyLook = back ? null : this._historyLook;
    this._openedLook = back ?? (view ? { ...(0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(view),
      ...(this._placeBefore ? {
        from: this._placeBefore
      } : {})
    } : null);
    this._placeBefore = null;
    if (listed) this._lookWritten = false;
    if (this._openedLook && !this.continuing) this._writeHistory();
  } // The order or the page size as it was before the person's first press in
  // the open view: what the head compares with (ListHead placeChanges). A
  // press before the view's rows are in is kept until they are.


  _notePlace(patch, before = this.query) {
    const from = { ...(this._openedLook ? this._openedLook.from : this._placeBefore)
    };
    if (patch.sort) from.sort ??= (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.orderOf)(before.sort);
    if (patch.per_page) from.per_page ??= Number(before.per_page) || VIEW_DEFAULT_PAGE_SIZE;
    if (this._openedLook) this._openedLook = { ...this._openedLook,
      from
    };else this._placeBefore = from;
  } // The table's own views picker names the view on screen, whoever opened it
  // (the picker, openView() of a page, the view kept from the last visit):
  // its «Сохранить» writes the screen into the view it names.


  _showInTable(key) {
    if (key === "") return;
    this._shownView = key;

    this._syncTableView();
  }

  _syncTableView() {
    if (this.listHead || this._shownView == null || this._tableOpening != null) return;
    this.table?._showTemplate?.(this._shownView);
  } // The host's list of saved views: the open one with the same contents
  // under another revision is the same view.


  _takeSavedViews(list) {
    this.savedViews = copy(list);

    for (const [from, own] of this._ownKeys ?? []) if (list.some(one => String(one?.key) === own)) this._ownKeys.delete(from);

    const opened = this._openedLook;
    const item = opened ? this.savedViews.find(one => String(one?.key) === opened.key) : null;
    if (!item) return;
    const now = (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(item);
    if (now.print !== opened.print) return; // What was saved of it in the person's own (_noteBeside) stays saved.

    const {
      told,
      ...kept
    } = opened;
    this._openedLook = { ...kept,
      revision: now.revision
    };
  } // A write of the open view: applied, it is opened anew as the host lists
  // it; a conflict moves it on to the revision the host holds now, and the
  // next press writes over that one: the person was told.


  _noteViewWritten(payload, answer) {
    const views = answer.data?.saved_views;
    const opened = this._openedLook;
    const kept = answer.answer === "applied" && !Array.isArray(views) ? this._noteViewStored(payload, answer) : null;
    const named = answer.revision ?? answer.data?.revision;
    if (answer.answer === "applied") this._placeBefore = null;

    if (opened && opened.key === String(payload?.key)) {
      const listed = Array.isArray(views) ? views.find(one => String(one?.key) === opened.key) : null;

      if (answer.answer === "applied") {
        // Not listed, but its revision named: opened anew as it was sent.
        const now = listed ?? (named != null ? kept : null);
        this._openedLook = now ? (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(now) : null;
        this._lookWritten = !now;

        this._placeWritten(payload.query);
      } else if (answer.answer === "conflict") {
        this._openedLook = this._toldOf(opened, listed, this.savedViews.find(one => String(one?.key) === opened.key), answer, one => (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(one).print);
      }
    }

    if (answer.answer !== "conflict") return; // Any view, not the open one alone: the next press goes over what the host holds now.

    if (Array.isArray(views)) this._takeSavedViews(views);else this._askListsAgain()?.then?.(read => this._tellOpened(String(payload.key), read));
  } // The list read after a conflict that named no revision: the table's next
  // press goes over what the host holds now, or over whatever it is where the
  // host lists no views. The head says it once more itself (quietlyMoved).


  _tellOpened(key, read) {
    const opened = this._openedLook;
    if (this.listHead || read === null || opened?.key !== key || opened.told !== "unnamed") return;
    const item = read ? this.savedViews.find(one => String(one?.key) === key) : null;
    this._openedLook = { ...opened,
      revision: item?.revision ?? null,
      told: item ? (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(item).print : true
    };
  } // Written, and not listed with the answer: the page holds it as it was sent. The
  // revision is the one the answer names, else the last one known till the host lists
  // the views: it is refused then, and without one another person's change was written
  // over (2027-01-02).


  _noteViewStored(payload, answer) {
    const {
      label,
      query,
      roles,
      layout,
      settings
    } = payload;
    const written = Object.fromEntries(Object.entries({
      label,
      query,
      roles,
      layout,
      settings,
      level: payload.target === "shared" ? "shared" : undefined
    }).filter(([, value]) => value !== undefined));

    const same = one => String(one?.key) === String(payload.key);

    this.savedViews = this.savedViews.map(one => same(one) ? { ...one,
      ...copy(written),
      revision: answer.revision ?? answer.data?.revision ?? one.revision
    } : one);
    return this.savedViews.find(same);
  } // A conflict of the host over the open filter or view: what the person is
  // told of by it (told, ListHead quietlyMoved), and the revision the next
  // press goes over. The contents where they are known -- listed with the
  // answer, or on the page already under another revision -- else the revision
  // the host named, else neither: the lists are asked for, and what they
  // bring is told of before it is written over.


  _toldOf(opened, listed, known, answer, print) {
    const named = answer.current_revision ?? answer.data?.current_revision ?? null;
    const item = listed ?? (named === null && known && String(known.revision ?? "") !== String(opened.revision ?? "") ? known : null);
    if (item) return { ...opened,
      revision: item.revision ?? named,
      told: print(item)
    };
    if (named !== null) return { ...opened,
      revision: named,
      told: true
    };

    this._askListsAgain();

    return { ...opened,
      told: "unnamed"
    };
  } // The saved views and filters as the host has them now, without the rows:
  // those on screen, the page and «Показать ещё» stay as they are.


  _askListsAgain() {
    if (this._listsAsked) return this._listsAsked;

    const asked = this._listsAsked = this._readLists().finally(() => {
      if (this._listsAsked === asked) this._listsAsked = null;
    }); // Kept past its end: the form asks what came of it (_formAnswer).


    this._listsRead = asked;
    return asked;
  } // Answers whether the views came; null, there was no answer to take. always:
  // also when the list was asked for something else meanwhile.


  async _readLists(always = false) {
    const {
      epoch,
      sequence
    } = this;
    let data = null;

    try {
      data = (await this.hostPort.raise("query.change", this._forHost({
        sequence,
        query: this._layoutQuery(),
        reason: "refresh"
      }), {
        signal: this._controller?.signal
      }))?.data;
    } catch {// The next conflict asks again.
    }

    if (!this.isConnected || epoch !== this.epoch || !always && sequence !== this.sequence || !data) return null;
    const views = Array.isArray(data?.saved_views);
    if (views) this._takeSavedViews(data.saved_views);
    if (!Array.isArray(data?.saved_filters)) return views;

    this._takeSavedFilters(data.saved_filters); // Deleted meanwhile: «Сохранить» beside it goes (_takeSavedFilterRevision).


    const opened = this._openedFilter?.id;
    if (opened != null && !this.savedFilters.some(one => String(one?.id) === opened)) this._head?.render?.();
    return views;
  } // The conflict the host cannot answer: the open filter or view changed
  // elsewhere and no revision tells the two apart. Said as the host's one
  // is, and the next press writes over what it was said of (item).


  _sayMoved(intent, payload, item) {
    const answer = {
      answer: "conflict",
      reason: "changed-elsewhere"
    };
    const revision = item.revision ?? null;
    if (intent === "filter.update") this._openedFilter = { ...this._openedFilter,
      revision,
      told: (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.setPrint)(item)
    };else this._openedLook = { ...this._openedLook,
      revision,
      told: (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(item).print
    };

    this._showAnswer(intent, answer);

    return Promise.resolve({ ...answer,
      ...payload
    });
  } // Which saved filter the host has really given (owner's rule by the
  // coordinator, 2026-12-23: a filter that was refused could be written over
  // with an empty set). An applied answer to a query that holds the
  // conditions of the filter gives it, and it is kept as it was opened
  // (_openedFilter): its fields, conditions and revision, which «Сохранить»
  // compares with and sends (desk, 2026-12-23: what another tab wrote was
  // written over at the new revision). Not when the host left out a
  // condition of the filter (echo.filters_rejected, or none in the echo).
  // A filter with no fields and no conditions is one like any other: a host
  // that lists so a filter the person may not use refuses to open it, or
  // names none in its echo; when it lists the contents with the answer to
  // the opening, the filter is opened again with them. One not given stays unopened while the
  // person changes the conditions; one given stays given over an answer
  // that failed, a reload and a return in the history (_writeHistory).


  _noteFilterAnswer(asked, answer) {
    const applied = answer?.answer === "applied";
    const echo = answer?.data?.echo;
    const id = applied && echo?.saved_filter !== undefined ? filterId(echo) : filterId(asked);

    if (id === null) {
      this._openedFilter = null;
      return;
    }

    const kept = this._openedFilter?.id === id ? this._openedFilter : null;

    if (!applied) {
      // One brought back by the history is asked for anew: refused, the
      // host no longer gives it.
      if (kept && !(kept.returned && answer?.answer === "refused")) return;
      this._openedFilter = null;
      this._unopenedFilter = id;
      return;
    }

    const find = list => Array.isArray(list) ? list.find(one => String(one?.id) === id) : undefined;

    const known = find(this.savedFilters);
    const item = Array.isArray(answer.data?.saved_filters) ? find(answer.data.saved_filters) : known;
    const drawn = echo ? (Array.isArray(echo.filters_chosen) ? echo.filters : echo.filters_chosen ?? echo.filters) ?? {} : null; // The host opened its own default: what it answered is what is asked.

    const filters = (filterId(asked) === id ? asked.filters : drawn) ?? {};

    const blank = set => set && Object.keys(set.filters ?? {}).length === 0 && !set.fields?.length;

    if (!kept && blank(known) && item && !blank(item)) {
      this._openedFilter = null;
      this._unopenedFilter = id;
      this._reopenFilter = id;
      return;
    }

    const holds = set => set && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.sameFilters)(set.filters, Object.fromEntries(Object.entries(filters).filter(([key]) => Object.hasOwn(set.filters ?? {}, key)))); // As it was picked, from the list the person had, else as answered.
    // Opened by the host or the page with a condition already changed, it
    // is the filter still; not after a refusal, where the conditions on
    // screen may be the person's alone.


    const names = set => id !== this._unopenedFilter && set && Object.keys(set.filters ?? {}).every(key => !(0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.conditionActive)(set.filters[key]) || (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.conditionActive)(filters[key]));

    const from = [known, item].find(holds) ?? [known, item].find(names);
    let opened = kept ?? (from ? (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedSet)(from) : null); // What is asked is what the host holds now: nothing is changed.

    if (kept && item && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.sameSet)(item, {
      fields: asked?.filters_chosen,
      filters
    })) opened = (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedSet)(item);
    const rejected = Array.isArray(echo?.filters_rejected) ? echo.filters_rejected.map(String) : [];
    if (opened && Object.keys(opened.filters).some(key => rejected.includes(key) || drawn && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.conditionActive)(filters[key]) && !(0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.conditionActive)(drawn[key]))) opened = null;
    this._openedFilter = opened ? { ...opened,
      returned: false
    } : null;
    this._unopenedFilter = opened ? null : id;
    if (opened && !this.continuing) this._writeHistory();
  } // The host's list of saved filters. The open one with the same contents
  // under another revision (renamed, shared, written by the person here) is
  // the same set: its new revision is the one to write over.


  _takeSavedFilters(list) {
    this.savedFilters = copy(list);
    const opened = this._openedFilter;
    const item = opened ? this.savedFilters.find(one => String(one?.id) === opened.id) : null;
    if (item && (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.sameSet)(item, opened)) this._openedFilter = { ...opened,
      revision: item.revision ?? null,
      told: false
    };
  } // «Сохранить» applied: the open saved filter is what was written, as the
  // host's list has it, else as it was sent.


  _noteFilterWritten(payload, answer) {
    const id = String(payload?.id);
    const written = {
      fields: copy(payload.fields),
      filters: copy(payload.filters)
    };
    const listed = Array.isArray(answer.data?.saved_filters) ? answer.data.saved_filters.find(one => String(one?.id) === id) : null;

    if (!Array.isArray(answer.data?.saved_filters)) {
      this.savedFilters = this.savedFilters.map(item => String(item?.id) === id ? { ...item,
        ...written
      } : item);
    }

    if (this._openedFilter?.id !== id) return;
    this._openedFilter = listed ? (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedSet)(listed) : { ...this._openedFilter,
      ...written,
      told: false
    };

    this._writeHistory();
  } // `still`: whether what an action over several records was pressed for is chosen yet.


  async _raise(intent, payload, {
    query = false,
    quiet = false,
    words = null,
    reads = true,
    still = () => true
  } = {}) {
    // A column change still waiting for the save before it belongs to the
    // view being left: it goes first, while that view is the open one.
    // The list is loading meanwhile: the head names the view asked for, and
    // the rows and columns under it are still those of the view left. No
    // limit: it ends when the host answers or the connection breaks.
    if (intent === "view.open") this._sendHeldColumns(this._columnScope);

    while (intent === "view.open" && (this._columnScope.next || this._columnScope.reading)) {
      const left = this._columnScope;
      left.opens = (left.opens ?? 0) + 1;

      this._setState("loading", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateLoading", this));

      await left.idle;
      left.opens -= 1; // The list itself changed meanwhile (_askPortAgain): the view asked for was the old one's.

      if (left.gone) return null;
    } // Another view is asked for: nothing marked goes over to it.


    if (intent === "view.open") this._endChoice();
    const columnScope = this._columnScope;
    const columnWrites = columnScope.writes;

    if (!this.hostPort) {
      if (query) this._queryMessage = "";
      if (query) this._queryDeclined = false;

      this._setState("error", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "statePortNotConnected", this));

      this.notify((0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticePortNotConnected", this));
      return {
        answer: "unavailable",
        reason: "port-not-connected"
      };
    }

    const capability = {
      "view.open": "saved-views",
      "view.save": "saved-views",
      "view.delete": "saved-views",
      "view.save_shared": "shared-saved-views",
      "settings.save_shared": "shared-column-settings",
      "bulk.apply_under_filter": "bulk-under-filter",
      "record.open": "row-actions",
      "record.mutate": "row-actions",
      "tree.expand": "tree",
      "node.targets": "tree-move",
      "node.move": "tree-move",
      "view.create_record": "create-record",
      "settings.save_personal": "personal-column-settings",
      "record.reorder": "row-reorder",
      "record.set": "inline-edit"
    }[intent]; // A saved filter's intents ask the host's filter store (Larena Z-032).

    if (SAVED_FILTER_INTENTS.has(intent) && !this.offersSavedFilters()) {
      const answer = {
        answer: "unavailable",
        reason: "capability-not-provided"
      };

      this._showAnswer(intent, answer);

      return answer;
    }

    if (capability && !this.hostOffers(capability)) {
      const answer = {
        answer: "unavailable",
        reason: "capability-not-provided"
      };

      this._showAnswer(intent, answer);

      return answer;
    } // Asked of the list before, while the new one is on its way.


    if (this._rowsLeft && (OF_THE_LIST.has(intent) || intent === "view.open" && this._viewOfList(payload.key))) {
      const answer = {
        answer: "unavailable",
        reason: "list-loading"
      };

      this._showAnswer(intent, answer);

      return answer;
    } // The tree's intents are announced as the one event the port names
    // for them, so a page can watch them without standing in the way.


    if (TREE_INTENTS.has(intent)) {
      // sf-data-view-tree; the old sf-table-tree-intent follows once (aliases.json).
      this.sfEmit("tree", {
        intent,
        payload: copy(payload)
      });
    }

    const epoch = this.epoch; // «Показать ещё» of the list, or of one lane of the board: what is on
    // screen answers the query still, so only a refusal of access takes it.

    const lane = intent === "query.change" && payload.reason === "lane-more";
    const more = lane || query && this.continuing;
    const sequence = query || lane ? payload.sequence : null; // Another saved filter is asked for: the one before is left.

    if (query && filterId(payload.query) !== this._openedFilter?.id) this._openedFilter = null;

    this._noteViewAsked(intent, payload); // The marked rows an action goes to, and the list's number before it.


    const acted = this._markedActed(intent, payload);

    try {
      const answer = await this.hostPort.raise(intent, this._forHost(payload), {
        signal: this._controller?.signal
      }); // Before the checks under it: a write already done is told of even
      // when the person has left this list. The view's own messages are
      // cleared by the next answer; this one is not among them.

      if (quiet !== true) (0,_view_common_answer_warning_js__WEBPACK_IMPORTED_MODULE_9__.warnOfAnswer)(intent, answer, "sf-view");
      if (!this.isConnected || epoch !== this.epoch || sequence !== null && sequence !== this.sequence) return null;

      if (!answer || !["applied", "conflict", "refused", "unavailable"].includes(answer.answer)) {
        throw new TypeError("Host answer is not a declared port answer");
      }

      if (query && answer.sequence != null && answer.sequence !== sequence) return null;
      if (query) this.pending = null; // Opened or marked over the old rows while the new list was on its way.

      if (this._rowsLeft && answer.answer === "applied" && (query || intent === "view.open" && Array.isArray(answer.data?.records))) this._takeList();
      if (query) this._noteFilterAnswer(payload.query, answer);
      if (acted && answer.answer === "applied") this._acted = acted;
      if (answer.answer === "applied") this._noteViewGiven(intent, payload, answer.data);
      if (intent === "filter.update" && answer.answer === "applied") this._noteFilterWritten(payload, answer);
      if (intent === "view.save" || intent === "view.save_shared") this._noteViewWritten(payload, answer); // Refused for access: «no access», without the toolbar. Refused for
      // the query: the query stays on screen to be corrected (isAccessRefusal).

      const noAccess = answer.answer === "refused" && isAccessRefusal(answer.reason);
      const asList = query || lane && noAccess;
      if (asList) this._queryRefused = noAccess;
      if (query) this._queryDeclined = answer.answer === "refused" && !noAccess && !more;
      if (query && more && answer.answer !== "applied") this.query.page = this._pageBefore; // The host's own sentence for a list it cannot give or will not
      // give (Larena, 2026-10-21: «Список готовится…» while a large
      // storage's read model is built). It is shown as the state's own
      // words, as text: it is the host's, and never markup.

      if (asList) this._queryMessage = ["refused", "unavailable"].includes(answer.answer) && (noAccess || !more) ? hostMessage(answer) : ""; // A write the host confirms first (port 1.8.0): it answered with what
      // it is about to do and a digest of it. The person reads it; if they
      // confirm, the same intent goes again with the digest, which the
      // host checks against the write it described.

      if (!query && answer.answer === "refused" && answer.reason === "confirm_required" && answer.data?.confirm?.digest && !payload?.confirm) {
        // The code of the window first: the choice is looked at as it opens.
        const rule = confirmReason(answer.data.confirm.reason);
        await this._ensureElements(["sf-button", "sf-modal", ...(rule ? ["sf-confirm", "sf-input-textarea"] : [])]);
        if (epoch !== this.epoch) return null; // A record taken off while the question was on its way or open is not
        // what the host described: nothing goes, and the person is told.

        const ended = () => {
          const over = {
            answer: "refused",
            reason: "not-confirmed"
          };

          this._showAnswer(intent, over);

          return over;
        };

        if (!still()) return ended(); // A confirmation that asks why (port 1.17.0 data.confirm.reason,
        // owner decision C460) is the C39 question window (_askConfirm);
        // a plain one stays the view's own window.

        if (rule) return this._askConfirm(intent, payload, answer.data.confirm, rule, {
          still,
          ended
        });
        const confirmed = await this._dialog({
          title: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "confirmTitle", this),
          text: String(answer.data.confirm.summary ?? ""),
          apply: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "confirmApply", this)
        });
        if (!confirmed) return {
          answer: "refused",
          reason: "not-confirmed"
        };
        if (!still()) return ended();
        return this._raise(intent, { ...payload,
          confirm: String(answer.data.confirm.digest)
        }, {
          words,
          reads
        });
      } // A saved filter written over a revision the host has moved on
      // (desk note N4 of simai.dataview-port 1.18.0): the conflict
      // carries the host's current revision, so the next «Сохранить»
      // sends that one and not the stale one of the list again.


      if (intent === "filter.update" && answer.answer === "conflict") this._takeSavedFilterRevision(payload?.id, answer);

      if (answer.answer === "applied") {
        // Another view is here: what was marked while it was on its way goes, and
        // the name it brings, now or with the list read after it, is not the old one's.
        if (intent === "view.open") {
          this._endChoice();

          this._viewOpened = true;
          if (quiet !== true) this._byPerson = true;
        }

        const given = this._ownColumns(intent, answer.data, columnScope, columnWrites); // Where a node may go is an answer to a question, not a view of
        // the list: it is read by the move dialog and changes no rows.


        if (ANSWER_ONLY.has(intent)) {// nothing to project
        } else if (!query && this._isRecordPatch(answer.data)) {
          // Written in place: no list is read after it.
          this._acted = null;

          this._applyRecordPatch(answer.data.records);
        } else if (answer.data) {
          this._laneMore = lane ? {
            value: payload.query.window.lane ?? null
          } : null;
          this._queryApplied = query ? hostMessage(answer) : "";
          this.applyProjection(given);
          this._queryApplied = "";
          if (query) this._viewOpened = false;
        }

        if (this._reopenFilter) {
          const id = this._reopenFilter;
          this._reopenFilter = null;
          if (filterId(this.query) === id) this._byItself(() => this._head?._useSaved?.(id, {
            quiet: true
          }));
        }

        if (query && !answer.data) throw new TypeError("Applied query has no data"); // What a write changed of the open view or filter -- its contents,
        // its revision -- goes into the history entry as well: a reload
        // compared the list with the view as it was before «Сохранить»,
        // showed the save again and sent it over the old revision.

        if (!query && !lane) this._writeHistory();
        if (intent === "view.open") this._byItself(() => this.refresh("view-switch")); // A write that changed no record cannot have changed the rows.
        // Column settings — order, width, visibility, pinning — used to
        // fall into this branch and re-query the whole page, so moving a
        // column reloaded the view and flashed a loader at the person.

        if (!query && reads && !answer.data && !NO_REFRESH_AFTER.has(intent)) this.refresh("after-write"); // What the write changed for the rest of the page goes out on
        // the page host's outputs (simai.interface-fragment, effects);
        // the page's routes take it to whoever listens.

        if (Array.isArray(answer.effects) && answer.effects.length) globalThis.SF?.Composition?.publishEffects?.(answer.effects, {
          origin: this
        });
      } else if (more && !noAccess) {
        this._moreFailed(answer, "noticeFetchFailed");
      } else if (query && answer.answer === "refused" && !this._queryRefused) {
        // A query the host would not answer as asked -- a search
        // longer than it takes, a filter it does not allow. The rows of
        // the last answer do not answer this query, so they go; the
        // toolbar, the search the person typed and the filters stay,
        // and the state says what went wrong: the host's sentence as
        // text, or the view's own words. No notice over it: the state
        // and the live region already say it.
        this._dropRecords();

        this._renderProjection(); // The brick's title as well as the live region: the table's own
        // «could not load» would say the wrong thing about a query.


        if (!this._queryMessage) this._queryMessage = (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateQueryFailed", this);

        this._setState("error", this._queryMessage);

        this._showAnswer(intent, answer, {
          stated: true
        });

        return answer;
      } else if (asList && answer.answer === "refused") {
        // A refused list shows nothing it had: the rows of the last
        // allowed answer stayed under «no access» (docs trial 4).
        this._dropRecords();

        this._renderProjection();
      } else if (query && answer.answer === "unavailable") {
        // A host that says why the list is not there is believed, and
        // its sentence is the state: the error brick and the live
        // region say it, and no error notice says something else over
        // it. Without one, the general words and the notice as before.
        this._setState("error", this._queryMessage || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateUnavailable", this));

        if (!this._queryMessage) this.notify((0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeFetchFailed", this), {
          code: answer.reason || ""
        });
      } // The list a conflict on filter.update carries no longer holds the
      // filter written into (_takeSavedFilterRevision).


      const listed = intent === "filter.update" && answer.answer === "conflict" ? answer.data?.saved_filters : null;
      const filterGone = Array.isArray(listed) && !listed.some(one => String(one?.id) === String(payload?.id));

      this._showAnswer(intent, answer, {
        filterGone,
        quiet: quietAbout(quiet, answer),
        words
      });

      return answer;
    } catch (error) {
      if (!this.isConnected || epoch !== this.epoch || more && sequence !== this.sequence) return null;
      const answer = {
        answer: "unavailable",
        reason: error?.message || "port-error"
      };

      if (more) {
        if (query) {
          this.pending = null;
          this.query.page = this._pageBefore;
        }

        this._moreFailed(answer, "noticeLoadFailed");
      } else if (query) {
        // A broken call of a query already left says nothing of this one.
        if (sequence === this.sequence) this._noteFilterAnswer(payload.query, answer);
        this._queryMessage = "";
        this._queryDeclined = false;

        this._setState("error", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateLoadFailed", this));

        this.notify((0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeLoadFailed", this), {
          code: answer.reason || ""
        });
      }

      quiet = quietAbout(quiet, answer);

      this._showAnswer(intent, answer, {
        quiet
      });

      return answer;
    }
  } // The next part did not come: the button is given back and asks for the
  // same part again. A refusal is said by _showAnswer, as any is.


  _moreFailed(answer, word) {
    this._moreWaits = true;
    this.pagination?.setState?.({
      showMoreBusy: false
    });

    this._queueFooter();

    if (answer.answer !== "unavailable") return;
    const text = hostMessage(answer) || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, word, this);

    this._setState(this.records.length ? "populated" : "empty", text);

    this.notify(text, {
      code: answer.reason || ""
    });
  } // quiet: nothing is said to the person (the kept view a host will not
  // open on load, R5); the page still gets sf-view-answer.


  _showAnswer(intent, answer, {
    stated = false,
    quiet = false,
    filterGone = false,
    words = null
  } = {}) {
    // A refused batch raised from the group actions bar is said in the
    // bar's result line, next to the rows it names: a notice in the
    // corner said it a second time and, on a phone, covered the bar's
    // «Подробнее» and «Повторить» (L-2).
    // The kept view that waited (_raise) and will not open: nothing is
    // said, but the list is not loading any more.
    if (quiet && intent === "view.open" && answer.answer !== "applied" && this._dataState === "loading" && this.pending === null) {
      this._setState(this.records.length ? "populated" : "empty");
    }

    const inBar = intent === "bulk.apply_selected" && this._bulkBarRaising === true && answer.reason !== "not-confirmed" && typeof this._bulkBar?.result === "function"; // A refusal the C39 reason window states under its field, or a new
    // confirmation it asks in place (C460), is not said again in the
    // corner: on a phone the notice covered the window's answers.

    const inWindow = this._reasonWindowRaising === true && answer.answer === "refused" && (REASON_REFUSALS.has(String(answer.reason ?? "")) || answer.reason === "confirm_required");

    if (!quiet && !inBar && !inWindow && (!stated && ["conflict", "refused"].includes(answer.answer) || answer.answer === "unavailable" && intent !== "query.change")) {
      const text = this._noticeText(answer, {
        filterGone,
        intent,
        words
      });

      this._setState(this.records.length ? "populated" : "empty", text);

      this.notify(text, {
        kind: answer.answer === "conflict" ? "warning" : "error",
        code: answer.reason || ""
      }); // The notice of a conflict on a saved filter is remembered as the
      // view's own, so «Сохранить фильтр» can close it (desk B1 of
      // sf-view 1.53.1): a warning stays until it is closed, and on a
      // phone it stood over the foot of the save sheet.

      if (intent === "filter.update" && answer.answer === "conflict") this._filterConflictNotice = this._notifyHandle ?? this._notice?.firstElementChild ?? null;
    }

    this.dispatchEvent(new CustomEvent("sf-view-answer", {
      bubbles: true,
      composed: true,
      detail: {
        intent,
        ...copy(answer),
        instance_id: this.instanceId
      }
    }));
  } // The key the person's view of this list is kept under: the host names
  // it (preferences-key, e.g. the collection). The table takes the same.


  get preferencesKey() {
    const key = this.getAttribute("preferences-key") || "";
    return key ? viewPreferenceKey(key) : "";
  } // Before the first query: the person's sort and page size, so the rows
  // come in their order the first time rather than after a click.
  // A list page scrolls as a page (owner, 2026-10-15): the view's table is in
  // page mode unless the host chose its mode itself.


  _tableScrollMode(table) {
    if (typeof table?.hasAttribute !== "function" || typeof table.setAttribute !== "function") return;

    if (!table.hasAttribute("data-sf-host-vertical-scroll")) {
      table.setAttribute("data-sf-host-vertical-scroll", table.getAttribute("vertical-scroll") ?? "");
    }

    if (!table.getAttribute("data-sf-host-vertical-scroll")) table.setAttribute("vertical-scroll", "page");
  } // ---------- the list's state in the history entry (view 1.26.1) ----------
  // Larena msg-1334f95e: Back from a record, or from another address,
  // showed page 1 and no search, and the page field could say 2 over the
  // rows of page 1. The query the view asks -- the port's own keys, as
  // they go in query.change -- is kept in the current history entry
  // (history.state.sfView[<list key>]), replaced at every query, never
  // pushed: the address is the host's and is not touched, so a server
  // that prints its first query from its own parameters is not contradicted.
  // A new visit (a link, a new entry) starts from the host's defaults.


  get historyKey() {
    const own = this.getAttribute("preferences-key") || this.getAttribute("collection") || this.id || ""; // A list embedded in a composite is that composite's group: two groups
    // drawn in turn in one place (a record card's tabs) are two lists, and
    // one's page or search is not the other's. The group wins over the
    // list's own name (1.51.2): a composer whose sf-view carries an id,
    // a preferences-key or a collection and is given another group kept
    // one entry for both, and the new group opened on the old one's page.

    const port = this.portGroup ? `port:${this.portOwner ?? ""}:${this.portRecord ?? ""}:${this.portGroup}` : "";
    if (own) return port ? `${own}|${port}` : own;
    if (port) return port;
    const all = Array.from(globalThis.document?.querySelectorAll?.(this.localName) ?? []);
    return `#${Math.max(0, all.indexOf(this))}`;
  }

  _readHistoryQuery() {
    let kept = null;

    try {
      kept = globalThis.history?.state?.sfView?.[this.historyKey] ?? null;
    } catch {
      kept = null;
    }

    if (!kept || typeof kept !== "object" || Array.isArray(kept)) return null;
    this._historyLook = kept.opened_view && typeof kept.opened_view === "object" ? copy(kept.opened_view) : null;
    this._historyChosen = kept.filters_chosen;
    this._historyFilter = kept.opened_filter && typeof kept.opened_filter === "object" ? copy(kept.opened_filter) : null; // An entry of a version before may hold it (_writeHistory).

    for (const one of [this._historyLook, this._historyFilter]) delete one?.told;

    const out = {};

    for (const key of HISTORY_KEYS) if (kept[key] !== undefined) out[key] = copy(kept[key]);

    if (out.page !== undefined && !(Number.isInteger(out.page) && out.page >= 1)) delete out.page;
    if (out.per_page !== undefined && !(Number.isInteger(out.per_page) && out.per_page > 0)) delete out.per_page;
    return Object.keys(out).length ? out : null;
  }

  _applyHistoryQuery() {
    const entry = this._historyQuery;
    if (!entry) return;
    this.query = { ...this.query,
      ...copy(entry)
    };

    this._openHistoryFilter();

    if (entry.view?.type) this._kindChosen = true;
    if (entry.per_page) this._pageSizeDeclared = true;
  } // The saved filter of the entry as it was opened. The copy here is the
  // newer one when it is of the same filter.


  _openHistoryFilter() {
    const id = filterId(this.query);
    const kept = this._historyFilter;
    if (this._openedFilter?.id === id) return;
    this._openedFilter = id !== null && kept?.id === id && kept.filters && typeof kept.filters === "object" ? { ...copy(kept),
      revision: kept.revision ?? null,
      returned: true
    } : null;
  } // A part of the query as the history entry keeps it: the conditions as the
  // host takes them, since a reload asks before the list has said its fields.


  _kept(key) {
    return key === "filters" ? this._forHost({
      filters: this.query.filters
    }).filters : this.query[key];
  }

  _writeHistory() {
    const history = globalThis.history;
    if (!history?.replaceState || !this.isConnected) return;
    const query = {};

    for (const key of HISTORY_KEYS) if (this.query[key] !== undefined) query[key] = copy(this._kept(key)); // Beside the query, what the open saved filter was opened with: after a
    // reload it tells the person's change from the filter's own contents.


    if (this._openedFilter && this._openedFilter.id === filterId(this.query)) query.opened_filter = copy(this._openedFilter);
    if (this._openedLook ?? this._historyLook) query.opened_view = copy(this._openedLook ?? this._historyLook); // That the person was told of a conflict is not kept: what changed since
    // would be written over in silence. After a reload it is said again.

    for (const one of [query.opened_filter, query.opened_view]) delete one?.told;

    try {
      const state = history.state && typeof history.state === "object" ? history.state : {};
      const lists = state.sfView && typeof state.sfView === "object" ? state.sfView : {};
      const key = this.historyKey; // «Показать ещё» goes on with the list: the entry keeps the page
      // it began at, which a reload opens.

      if (this.continuing) query.page = lists[key]?.page ?? this._runStart ?? 1;
      if (canonical(lists[key] ?? null) === canonical(query)) return;
      history.replaceState({ ...state,
        sfView: { ...lists,
          [key]: query
        }
      }, "");
    } catch {// A browser that limits history writes keeps the list as it is.
    }
  } // Back or Forward inside the same document (a host that pushed its own
  // entry for a record): the entry's state comes back and is asked for,
  // when it differs from what the list shows. An entry without the list's
  // state (one the host pushed) changes nothing.
  // The kept view opened over a history entry answers with the view's own
  // query; the entry's page, search, sort and filters, asked inside that
  // view when it was left, are asked again once.


  _askHistoryAgain() {
    const entry = this._historyQuery;
    this._historyQuery = null;
    if (!entry) return;
    const differs = Object.keys(entry).some(key => canonical(entry[key]) !== canonical(this._kept(key)));
    if (!differs) return;
    this.query = { ...this.query,
      ...copy(entry)
    };

    this._openHistoryFilter();

    if (this._historyLook && this._historyLook.key === this._openedLook?.key) this._openedLook = this._historyLook;
    this._historyLook = null;
    this._syncSearchBoxes?.(this.query.search ?? "");

    this._byItself(() => this.refresh("history"));
  }

  _followHistory() {
    if (!this.isConnected) return;

    const entry = this._readHistoryQuery();

    if (!entry) return;
    const now = {};

    for (const key of Object.keys(entry)) now[key] = this._kept(key);

    if (canonical(now) === canonical(entry)) return;
    this._historyQuery = entry;

    this._applyHistoryQuery();

    this._syncSearchBoxes(this.query.search ?? "");

    this.refresh("history");
  }

  _applyPreferences() {
    this._tableScrollMode(this.table);

    const key = this.preferencesKey;
    if (key === this._preferencesApplied) return;
    this._preferencesApplied = key;
    const table = this.table;
    if (table && key && !table.getAttribute("preferences-key")) table.setAttribute("preferences-key", this.getAttribute("preferences-key"));
    const kept = key ? preferences()?.read(key) : null; // What the person saved in this browser: it wins over anything the
    // page printed (a declared port's first query, a printed answer's
    // query), which the page wrote without knowing it (standard §4.9:
    // the page must not guess).

    this._keptState = { ...(Array.isArray(kept?.sort) && kept.sort.length ? {
        sort: copy(kept.sort)
      } : {}),
      ...(Number.isInteger(kept?.pageSize) && kept.pageSize > 0 ? {
        per_page: kept.pageSize
      } : {})
    };
    if (!kept) return;
    if (Array.isArray(kept.sort) && !this.query.sort?.length) this.query.sort = copy(kept.sort);

    if (Number.isInteger(kept.pageSize) && kept.pageSize > 0) {
      this.query.per_page = kept.pageSize;
      this._pageSizeDeclared = true;
    }
  } // What this person keeps for the list: the sort, the page size and
  // whether the list head's view zone is open (VZ-1). In this browser
  // (SF.Preferences under preferences-key; empty without a key), and where
  // the host keeps the person's own layer (simai.dataview-port 1.16.0,
  // personal-preferences: a signed-in person) its page size and zone state
  // win once its answer has come. The browser copy stays as the first
  // paint's guess before that answer.


  get keptPreferences() {
    const key = this.preferencesKey;
    const kept = key ? preferences()?.read(key) ?? {} : {};
    const layer = this.personalLayer;
    if (!layer) return kept;
    return { ...kept,
      ...(Number.isInteger(layer.page_size) && layer.page_size > 0 ? {
        pageSize: layer.page_size
      } : {}),
      ...(layer.view_zone === "open" || layer.view_zone === "closed" ? {
        viewZone: layer.view_zone === "open"
      } : {})
    };
  } // Whether the host keeps this person's own layer: port 1.16.0 or later
  // with personal-preferences (a signed-in person). Any earlier port, or a
  // guest's page, keeps the state in the browser as before.


  _personalOffered() {
    const port = this.hostPort ?? this._declaredPort ?? null;
    return Boolean(port) && portAtLeast(port.version, "1.16.0") && this.hostOffers("personal-preferences");
  } // The host's layer of this person's view state, where it offers one.


  get personalLayer() {
    return this._personalLayer && this._personalOffered() ? this._personalLayer : null;
  } // What the list keeps under its key, as the object it is: a stored value
  // of another type (a string, a list) is never spread into the next write.


  _storedPreferences(key) {
    let stored = null;

    try {
      stored = key ? preferences()?.read(key) : null;
    } catch {
      stored = null;
    }

    return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  }

  _keepPreference(patch) {
    const key = this.preferencesKey;
    if (key) preferences()?.write(key, { ...this._storedPreferences(key),
      v: 1,
      ...patch
    }); // The page size and the zone go to the person's layer too, where the
    // host keeps one; the sort stays the browser's (the layer has no sort).

    const fields = { ...(Number.isInteger(patch.pageSize) ? {
        page_size: patch.pageSize
      } : {}),
      ...(typeof patch.viewZone === "boolean" ? {
        view_zone: patch.viewZone ? "open" : "closed"
      } : {})
    };
    if (Object.keys(fields).length) this._savePersonal(fields);
  } // preferences.save (port 1.16.0): only the fields that changed, against
  // the layer's revision. A conflict names the current revision and the
  // same change goes again against it: the layer is the person's own (two
  // tabs of theirs), so the newest change wins. Quiet: a failed write of a
  // preference says nothing to the person, the browser copy stays.


  async _savePersonal(fields) {
    if (!this.hostPort || !this._personalOffered() || !this._personalLayer) return;
    const base = this._personalLayer.revision;
    if (base === undefined || base === null) return;
    this._personalLayer = { ...this._personalLayer,
      ...fields
    };

    const send = async (revision, again) => {
      let answer = null;

      try {
        answer = await this.hostPort.raise("preferences.save", {
          preferences: copy(fields),
          base_revision: revision
        });
      } catch {
        return;
      }

      if (answer?.answer === "applied" && answer.data?.preferences && typeof answer.data.preferences === "object") {
        this._personalLayer = copy(answer.data.preferences);
      } else if (answer?.answer === "conflict" && answer.current_revision != null && again) {
        await send(answer.current_revision, false);
      }
    };

    await send(base, true);
  } // The person's layer in an answer (port 1.16.0: required in the first
  // answer of a host with personal-preferences). The zone follows it; a
  // page size other than the one the first query asked with asks once more
  // with it; the view the person opened last (layer.view, a saved view's
  // key) opens by itself, with that page size. The browser copy is brought
  // in line for the next first paint.


  _acceptPersonal(layer) {
    if (!layer || typeof layer !== "object" || !this._personalOffered()) return; // The first layer the connected port answers is the one acted on. A
    // layer the page printed with its first answer is read (the zone,
    // the browser's copy), but nothing can be asked by it yet: the view
    // opened last and another page size wait for the port (R2).

    const first = Boolean(this.hostPort) && !this._layerActed;
    if (first) this._layerActed = true;
    this._personalLayer = copy(layer);

    const opened = first && this._openLastView();

    const key = this.preferencesKey;
    const kept = this.keptPreferences;

    if (key) {
      const stored = this._storedPreferences(key);

      preferences()?.write(key, { ...stored,
        v: 1,
        ...(Number.isInteger(kept.pageSize) ? {
          pageSize: kept.pageSize
        } : {}),
        ...(typeof kept.viewZone === "boolean" ? {
          viewZone: kept.viewZone
        } : {})
      });
    }

    this._head?.keptChanged?.();
    const size = layer.page_size;

    if (first && !opened && Number.isInteger(size) && size > 0 && size !== Number(this.query.per_page)) {
      this._pageSizeDeclared = true;
      Promise.resolve().then(() => {
        if (this.isConnected && size !== Number(this.query.per_page)) this._byItself(() => this.changeQuery({
          per_page: size,
          page: 1
        }, "page-size-change"));
      });
    }
  }

  refresh(reason = "refresh") {
    if (!this.isConnected) return Promise.resolve(null);

    this._keepChoice();

    this._applyPreferences();

    const sequence = ++this.sequence;
    this.pending = sequence;
    this._queryReason = reason;
    if (!this._ownAct && READS.person.includes(reason)) this._byPerson = true; // Show more continues the list; every other reason replaces it. The
    // answer carries no reason of its own, so it is remembered here.

    this.continuing = reason === "show-more";
    this._moreWaits = false; // The page the rows on screen start from: «1–40 из 48» after two
    // pages, «41–48» after a jump to page 3 (D1).

    if (!this.continuing) this._runStart = Number(this.query.page) || 1;
    if (!this.continuing) this._writeHistory(); // The port's first answer over a first answer the page printed is a
    // revalidation: the rows stay as they are, usable, until it comes.

    const revalidating = this._revalidate === true && ["connected", "host-connected"].includes(reason);
    this._revalidate = false;
    this._revalidating = revalidating;
    const quiet = this._quietQuery === true && this._dataState === "populated";
    this._quietQuery = false; // Continuing the list is answered inside the button that asked for it.
    // The table is not loading — the rows on screen stay exactly as they
    // are — so it neither dims them nor replaces them with a loader.

    if (this.continuing) {
      this.pagination?.setState?.({
        showMoreBusy: true
      });
    } else if (!revalidating && !quiet) {
      this._setState("loading", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "stateLoading", this));
    }

    return this._raise("query.change", {
      sequence,
      query: this._layoutQuery(),
      reason
    }, {
      query: true
    });
  } // A box the person is typing in is left alone (the text is theirs), unless
  // focused is asked: the group changed under it.


  _syncSearchBoxes(value, {
    focused = false
  } = {}) {
    const text = String(value ?? "");
    const table = this.table;

    if (table?.updateSearchState && (table.state?.search?.value ?? "") !== text && (focused || !table.contains(document.activeElement))) {
      table.updateSearchState({
        value: text
      }, false);
    }

    if (focused) for (const part of [this._head, table]) part?._leaveSearch?.(text);
  }

  changeQuery(patch, reason = "query-change") {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new TypeError("Query patch must be an object"); // V-R53 (2) (owner R53): a change of the chosen filter fields alone
    // -- a field added or taken away with no condition -- asks for the
    // rows already on screen. It is asked in the background: the rows
    // are not dimmed under a loader while it goes (that state, and its
    // end, each drew the whole table again).

    const before = this.query;

    this._keepChoice();

    this._leaveSettingsFor(patch); // The page the list goes back to if the next one does not come.


    if (reason === "show-more" && !(this.continuing && this.pending !== null)) this._pageBefore = before.page;
    this._quietQuery = Object.hasOwn(patch, "filters_chosen") && (Number(before.page) || 1) === 1 && Object.keys(patch).every(key => key === "filters_chosen" || canonical(patch[key]) === canonical(before[key]));
    this.query = { ...this.query,
      ...copy(patch)
    };
    this._anchorFirst = null;
    if (patch.filters && !Array.isArray(patch.filters)) this.query.filters = (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.normalFilters)(this.query.filters); // A kind the page or the host asks for is chosen (R19).

    if (patch.view && typeof patch.view === "object" && patch.view.type) this._kindChosen = true;
    if (!["page-change", "page-size-change", "show-more"].includes(reason)) this.query.page = 1;
    if (reason === "page-size-change" && this.layoutKind === "cards" && Number.isSafeInteger(Number(patch.per_page))) this._cardsPageSize = Number(patch.per_page);
    return this.refresh(reason);
  }

  applyProjection(data) {
    if (!data || typeof data !== "object") throw new TypeError("Port data must be an object"); // The port's answer to the query a printed first answer already
    // answered (stand 25, Larena's storage page: the printed list was drawn
    // and then drawn again, CLS 0.13 -> 0.32). The same answer -- the same
    // revision, or the same rows, count and columns -- changes nothing on
    // the page; a different one is taken in place: the rows keyed by id,
    // only the changed ones redrawn, in one render, no skeleton between.

    let inPlace = false;
    let refused = "";

    if (this._revalidating) {
      this._revalidating = false;
      const printed = this._printedAnswer;
      this._printedAnswer = null;

      if (printed && sameAnswer(printed, data)) {
        // Only what the port itself brings is drawn: its capabilities
        // (row actions, settings), when they differ from the ones the
        // printed answer was drawn without.
        if (this._capabilitiesKey !== capabilitiesKey(this.knownPort)) this._renderProjection(); // The rows are the printed ones, but the view the person
        // opened last is still to open: the port's views and the
        // person's layer are read whatever the rows say (round 33
        // returns R2, R3).

        this._takeColumnSettings(data.column_settings);

        this._giveColumnLayer(this.table);

        if (Array.isArray(data.saved_views)) {
          this._takeSavedViews(data.saved_views);

          this._viewsArrived = true;
        }

        if (data.preferences && typeof data.preferences === "object") this._acceptPersonal(data.preferences); // Else the default view opens in the kind kept for it.

        if (!this._openLastView()) this._openStoredLayout();

        const refused = this._dropRefused(data.echo);

        if (refused) {
          this._writeHistory();

          this._head?.render?.();
        }

        this._tellRefused(refused);

        return;
      }

      inPlace = Boolean(printed);
    }

    if (Array.isArray(data.row_actions)) this.rowActionCatalog = copy(data.row_actions); // One node's children: they go under it, and nothing else about the
    // view changes -- not the query, not the count, not the columns.

    const tree = data.tree && typeof data.tree === "object" ? data.tree : null;

    if (tree?.mode === "tree" && tree.parent !== null && tree.parent !== undefined && Array.isArray(data.records)) {
      const parent = String(tree.parent);
      (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.acceptLevel)(this.tree, {
        parent,
        records: copy(data.records),
        hasNext: tree.has_next === true,
        cursor: tree.cursor ?? null,
        append: this._treeAppend.delete(parent)
      });
      this.records = (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.knownRecords)(this.tree);

      this._noteSeen(data.records);

      this._renderProjection(); // A branch that was open inside this one before the list was read
      // again (view round 35): the re-read asked only for the open
      // roots' children, so a second level came back marked open and
      // empty. Its children are asked for as its own level arrives.


      for (const record of data.records) {
        const id = String(record?.id);
        if (this.tree.expanded.has(id) && record?.has_children === true && !(0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.hasLevel)(this.tree, id)) this.expandNode(id);
      }

      return;
    } // An answer without records is no new shape of the list (a settings
    // write, a saved view): the mode stays what the last list said.


    if (tree) this.treeMode = tree.mode ?? null;else if (Array.isArray(data.records)) this.treeMode = null;

    if (this.treeMode === "tree" && Array.isArray(data.records)) {
      const reopen = [...this.tree.expanded];
      (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.acceptLevel)(this.tree, {
        records: copy(data.records),
        hasNext: tree.has_next === true,
        cursor: tree.cursor ?? null,
        append: this.continuing && this.records.length > 0
      });
      this.records = (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.knownRecords)(this.tree);
      this.appended = null; // Branches a person had open stay open: their children are asked
      // for again, since a re-read may have changed them.

      for (const id of reopen) {
        if (this.tree.nodes.get(id)?.has_children === true && !(0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.hasLevel)(this.tree, id)) this.expandNode(id);
      }
    } else if (Array.isArray(data.records)) {
      const next = copy(data.records); // A continuation keeps what is already shown and adds to it, and
      // keeps it by identity: a record the port repeats is not duplicated.

      if (this.continuing && this.records.length) {
        const known = new Set(this.records.map(record => record.id));
        this.appended = next.filter(record => !known.has(record.id));
        this.records = [...this.records, ...this.appended];
      } else {
        this.appended = null;
        this.records = next; // A new result set: the table draws it as new rows where a
        // kept one would move (sf-view-table setRows "result"). A
        // revalidation of the printed answer is the same result.

        this._newResult = !inPlace;
      }
    } // The same columns are not given again: the table would take them as
    // new and measure its widths again.


    if (Array.isArray(data.columns) && !(inPlace && canonical(data.columns) === this._columnsKey)) {
      this.columns = data.columns.map(projectColumn);
      this._columnsKey = canonical(data.columns);
    }

    if (Number.isSafeInteger(data.total) && data.total >= 0) {
      this.total = data.total;
      this.countKnown = true;
    } else if (typeof data.has_next === "boolean") {
      this.hasNext = data.has_next; // A number already answered for this very query stays on screen.
      // Paging and Show more do not take it away — only a query that
      // changes what is being counted does.

      this.countKnown = this.countedQuery !== null && this.countedQuery === this._countKey();
    }

    if (Number.isSafeInteger(data.total)) this.totalExact = data.total_exact !== false; // Only a number that came with this answer: one counted before stays on screen.

    if (Array.isArray(data.records)) this._dropGoneMarks(Number.isSafeInteger(data.total) && this.totalExact ? data.total : null, data.records);

    this._acceptBoard(data);

    this._noteSeen(this.records);

    (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.acceptCards)(this, data);
    (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.acceptCalendar)(this, data);
    this._answered = true;

    if (Array.isArray(data.saved_views)) {
      this._takeSavedViews(data.saved_views);

      this._openStoredLayout();

      this._viewsArrived = true;
    }

    if (data.preferences && typeof data.preferences === "object") this._acceptPersonal(data.preferences); // Once the port, the host's views and (where the host keeps one) the
    // person's layer are all here, the view they opened last opens.

    this._openLastView();

    if (Array.isArray(data.saved_filters)) {
      this._takeSavedFilters(data.saved_filters);

      this._savedFiltersListed = true;
    }

    if (data.view_config && typeof data.view_config === "object") this.viewConfig = copy(data.view_config);
    if (Array.isArray(data.locked)) this.lockedSettings = copy(data.locked);

    this._takeColumnSettings(data.column_settings); // A list given another port (_askPortAgain) whose host names no
    // columns: they are the browser's again.


    if (this._columnLayer === null) this.table?._releaseHostColumns?.();

    if (data.echo) {
      const echo = data.echo; // filters_chosen is two things: the conditions as chosen (port
      // 1.x, an object) or, for the list head, the keys of the chosen
      // filter fields (study section 7, a list) beside filters.

      const chosenKeys = Array.isArray(echo.filters_chosen) ? echo.filters_chosen : null;
      const askedFilters = this.query.filters;
      this.query = { ...this.query,
        filters: this._readFilters((chosenKeys ? echo.filters : echo.filters_chosen ?? echo.filters) ?? {}),
        search: echo.search ?? "",
        sort: copy(echo.sort ?? []),
        page: echo.page ?? 1,
        per_page: echo.per_page ?? VIEW_DEFAULT_PAGE_SIZE,
        ...(chosenKeys ? {
          filters_chosen: copy(chosenKeys)
        } : {}),
        ...(echo.saved_filter !== undefined ? {
          saved_filter: echo.saved_filter
        } : {}),
        ...(echo.view && typeof echo.view === "object" ? {
          view: copy(echo.view)
        } : {})
      };
      refused = this._dropRefused(echo, askedFilters); // The entry keeps the query as the host answered it: a view opened
      // after the first answer (the kept one, C464) is what Back or a
      // reload of this entry brings back, not the one asked first.

      if (!this.continuing) this._writeHistory();
      if (!this._viewOpened) this._sameViewNamed(true);
    }

    if (Number.isSafeInteger(data.total)) this._totalOf = this._markKey(); // The rows on screen are of this query from here on: what was marked over
    // those of another one, while this was on its way, goes with them.

    if (Array.isArray(data.records)) {
      const listOf = this._markKey();

      if (this._listOf !== undefined && this._listOf !== listOf) this._endChoice();
      this._listOf = listOf;
    }

    this._keepChoice(); // The search box says what the list is searched for, whoever set it: a
    // changeQuery({search}) from page code filtered the rows and left the
    // box empty (docs trial 5). Written silently -- it is not a new search.


    this._syncSearchBoxes(this.query.search ?? "");

    this._renderProjection();

    this._restoreOpenedView(); // The empty result is shown by the table, in its own body. The view only
    // announces it, so a search that finds nothing moves nothing.


    this._setState(this.records.length ? "populated" : "empty", this.records.length ? "" : (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "emptyText", this));

    this.notify("");

    this._tellRefused(refused);
  } // What a count belongs to. Search, filters and page size change what the
  // number would be; a page does not.


  _countKey() {
    return JSON.stringify([this.query.search ?? "", this.query.filters ?? {}, this.query.per_page ?? VIEW_DEFAULT_PAGE_SIZE]);
  } // Ids of their own for the controls of the head's windows and the bulk row (control-id.js).


  _nameControls(root, key) {
    (0,_view_common_control_id_js__WEBPACK_IMPORTED_MODULE_10__.nameControls)(root, this.instanceId, key);
  } // The list's bar over the marks of the kind on screen.


  _renderBulkBand() {
    this._keepChoice(); // The board and the calendar draw their own bar; the list's bar
    // stands for the table and the cards (one bar, owner 2026-11-22).


    const kind = this._layoutTag();

    return this._renderBulkBar(kind === "sf-view-table" || kind === "sf-view-cards" ? this._bulkIds() : []);
  } // Row selection through the group actions bar (Larena L-2, C295): while
  // rows are marked, sf-bulk-actions stands in the slot bulk (
  // the last strip of the card, sticking to the bottom of the window) with
  // «Выбрано N», the actions as buttons (up to three, the rest and a deleting
  // one in «⋯»), «Выбрать все N» where the host acts under the filter, and
  // the cross. The words and the actions stay the host's, set on the page
  // row (actions, selected-label, actions-region-label) or given as
  // bulkActions; the view keeps the for-all state. An action on the marked rows is bulk.apply_selected,
  // on all under the filter bulk.apply_under_filter; the cross and Escape
  // drop the selection. The host's answer is the bar's result line: done,
  // or «Готово 0 из 3 · 3 не удалось» with «Подробнее» and «Повторить для 3»
  // while the refused rows stay marked.


  _bulkBarActions() {
    const own = this._bulkActions?.length ? this._bulkActions : null;
    return (own ?? (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowActions)(this.pagination)).map(item => {
      const id = String(item.id ?? item.value);
      const done = item.doneText ?? item.done_text;
      return {
        id,
        text: String(item.label ?? item.text ?? id),
        disabled: !own && item.disabled,
        status: (0,_bulk_actions_js_danger_js__WEBPACK_IMPORTED_MODULE_6__.isDestructiveAction)(own ? {
          id
        } : item) ? "danger" : "",
        confirm: false,
        ...(item.icon ? {
          icon: item.icon
        } : {}),
        ...(typeof done === "string" && done ? {
          doneText: done
        } : {})
      };
    });
  }

  _renderBulkBar(selected) {
    const pagination = this.pagination;

    const list = this._bulkBarActions();

    let bar = this._bulkBar?.isConnected ? this._bulkBar : null; // The bar is made as soon as the view has actions for it, not at the
    // first marked row (view round 10, V10-1): its words are a language
    // part the page fetches when the bar first looks one up, and a bar made
    // at the first mark said its first count in the built-in English («1
    // selected») before the Russian part came. With no row marked it draws
    // nothing and says nothing.

    if (!list.length) {
      bar?.remove();
      this._bulkRowObserver?.disconnect();
      this._bulkRowObserver = null;
      this._bulkBar = null;

      this._syncBulkRow(null);

      return this;
    }

    const chosen = (name, value) => {
      if (value == null || value === false || value === "") bar.removeAttribute(name);else bar.setAttribute(name, value === true ? "" : String(value));
    };

    if (!bar) {
      bar = document.createElement("sf-bulk-actions");
      bar.dataset.sfBulk = "bar";
      bar.addEventListener("sf-bulk-actions-action", event => this._onBulkBarAction(event));
      bar.addEventListener("sf-bulk-actions-select-all", () => this._setBulkForAll(true));
      bar.addEventListener("sf-bulk-actions-select-page", () => this._setBulkForAll(false));
      bar.addEventListener("sf-bulk-actions-clear", () => this._clearMarks()); // The bar says what it shows in its host state data-state after
      // its own drawing, a turn after count changes (× sets count 0 here
      // while the bar still reads "shown"): the head's row follows it.

      this._bulkRowObserver?.disconnect();
      this._bulkRowObserver = new MutationObserver(() => this._syncBulkRow());

      this._bulkRowObserver.observe(bar, {
        attributes: true,
        attributeFilter: ["data-state", "count", "place"]
      });

      if (!globalThis.customElements?.get?.("sf-bulk-actions")) this._ensureElements(["sf-bulk-actions"]);
    }

    this._placeBulkBar(bar);

    this._bulkBar = bar;
    const forAll = this._offersForAll && pagination?.countKnown !== false && Number(pagination?.total) > 0; // The bar at the list head controls' size (view round 15, DEV): the
    // head draws its buttons at the list's size, else 1/2 (js/head.js
    // ListHead.size), and the bar is the same size, so where the head's
    // buttons are 32 the bar is the 32 row. A fixed 1 drew a 50 px bar
    // with 40 px buttons under a 32 px head. The bar's own layout is
    // SIMAI Framework's.

    chosen("size", this.controlSize || "1/2"); // As it was named: a view with no page row leaves the bar its own word.

    chosen("label", (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowWord)(this, "actions-region-label") || pagination && (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageWord)(PAGINATION_RANGE_TEXT, "actions-region-label", this, {
      component: "sf-pagination"
    })); // The host's word for the count (selected-label) says how many rows are
    // marked, by the count the bar has. All under the filter is another
    // thing, said in the bar's own words, «Выбраны все 22» (C441): the
    // host's stood over them with the number of the page's rows.

    const all = forAll && this._forAll;
    const counted = selected.length && !all && (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.rowWord)(this, "selected-label");
    chosen("count-text", counted ? `${counted} ${selected.length}` : "");
    chosen("page-count", (0,_js_page_row_js__WEBPACK_IMPORTED_MODULE_25__.pageCount)(pagination) ?? this.records.length);
    chosen("total", forAll ? pagination.total : null);
    chosen("all-selected", all);
    chosen("count", String(selected.length)); // The bar is drawn with every answer: the same actions are not given again,
    // so its open «⋯» and the focus on a button stay where they are.

    if (canonical(bar.actions ?? []) !== canonical(list)) bar.actions = list;

    this._syncBulkRow(bar);

    return this;
  } // Where the list's bar stands (C441, C453; view round 23 V3, VL-110,
  // VL-126, R55): with the list head (head="list") it is the head's own row
  // under the views row, sf-bulk-actions place="row" -- the last row of the
  // head, so it takes the head's row gap above it, holds the top with the
  // head while the page scrolls, and the table's head sticks under it (the
  // head's height is what --sf-view--stuck-head measures). The view's own
  // gap under the head becomes the head's row gap while the row shows (the
  // views row, the bar and the table head each --sf-space-1/2 apart,
  // data-sf-view-bulk-row). Without the list head the bar keeps the dock at
  // the card's bottom edge, as before.


  _placeBulkBar(bar) {
    const head = this.listHead && this._head?.root?.isConnected ? this._head.root : null;
    const place = head ? "row" : "dock";
    if (bar.getAttribute("place") !== place) bar.setAttribute("place", place);

    if (head) {
      if (bar.hasAttribute("slot")) bar.removeAttribute("slot");
      if (bar.parentElement !== head || bar.nextElementSibling) head.append(bar);
    } else {
      if (bar.getAttribute("slot") !== "bulk") bar.setAttribute("slot", "bulk");
      if (bar.parentElement !== this) this.append(bar);
    }

    this._syncBulkRow(bar);
  } // Whether the head's bar row shows (marked rows, a run or a result): the
  // view's gap under the head follows it (the shadow sheet).
  // It shows while rows are marked, or while the bar runs or says a result
  // or a done line (its host state); "shown" with no marks is the state of
  // before the bar's next drawing, which the observer catches.


  _syncBulkRow(bar = this._bulkBar) {
    const state = bar?.getAttribute("data-state");
    const shows = Boolean(bar?.isConnected && bar.getAttribute("place") === "row" && (Number(bar.getAttribute("count")) > 0 || state === "running" || state === "result" || state === "done"));
    if (shows !== this.hasAttribute("data-sf-view-bulk-row")) this.toggleAttribute("data-sf-view-bulk-row", shows);
  }

  _setBulkForAll(on) {
    if (on) this._setForAll(true);else this._endForAll();

    this._keepChoice(); // «Выбрать все N» on the list's bar marks every card too (LV2-7), unless
    // the page took the choice back as it heard of it.


    if (this._layoutTag() === "sf-view-cards" && (!this.pagination || this._forAll === Boolean(on))) this.cards?.selectAll?.(Boolean(on));

    this._renderBulkBand();
  }

  async _onBulkBarAction(event) {
    const id = event.detail?.id;
    if (id === undefined || id === null || id === "") return undefined;
    const scope = event.detail?.scope === "all" ? "all" : "selection";

    const ids = this._bulkIds(); // The bar may ask before it says so, with the filter or the number
    // changing under its question: what was agreed to is acted on.


    const of = scope === "all" ? this._allOf ?? this._allLeft : null;
    if (scope === "all" && !of) return undefined; // The number confirmed: the list read after the action has another.

    const said = event.detail.count;
    const total = !of ? this.total : Number.isSafeInteger(said) ? said : of.total;
    let answer;
    if (of) answer = await this.applyUnderFilter(String(id), total, of);else {
      this._bulkBarRaising = true;

      try {
        answer = await this._action({
          action_id: String(id),
          record_ids: ids
        }, {
          selectedBulk: true
        });
      } finally {
        this._bulkBarRaising = false;
      }
    }

    this._bulkResult(answer, {
      ids,
      scope,
      id: String(id),
      total
    });

    return answer;
  } // The host's answer, said in the bar. A batch is applied or refused as a
  // whole (simai.dataview-port): applied is «Готово N из N» in the live
  // region and the bar goes back, or nothing where the host sent its own
  // message; refused or a conflict names every marked
  // row with the reason (the stale ones the conflict lists say so), keeps
  // them marked and offers to try again. A question not confirmed, an
  // estimate counted first or an action under the filter the host refused
  // says nothing here: the notice of the view says it.


  _bulkResult(answer, {
    ids,
    scope,
    id,
    total
  }) {
    const bar = this._bulkBar;
    if (!answer || !bar?.isConnected || typeof bar.result !== "function") return;

    if (answer.answer === "applied") {
      // The marks go with an applied delete, before the result is said
      // (view round 10, V10-1): they went with the list the host sent
      // after it, and the bar's «Выбор снят» for that came after «Готово
      // 2 из 2» and replaced it in the live region. Cleared first, the
      // result is the bar's last word. Any other action keeps them
      // (C441, view round 23 V3): the person may act on the same rows
      // again; the row says what was done in a notice and the count
      // stays (sf-bulk-actions place="row").
      const ok = scope === "all" ? total : ids.length;
      const action = (bar.actions ?? []).find(item => String(item?.id) === String(id));
      if (!bar.getAttribute?.("place") || bar.getAttribute("place") !== "row" || (0,_bulk_actions_js_danger_js__WEBPACK_IMPORTED_MODULE_6__.isDestructiveAction)(action ?? {
        id
      })) this._clearMarks(); // The host's own words are the only ones said (Larena, 2026-12-27): the
      // page says them, or the view those of a warning (answer-warning.js).
      // «Готово: N» beside them was a second message, and N, the number of
      // the marked rows, is false when the host did some of them. The bar
      // waits for nothing: it runs only between progress() calls, which
      // the view never makes.

      if (hostMessage(answer)) return;
      bar.result({
        id,
        ok,
        failed: []
      });
      return;
    }

    if (scope === "all" || !ids.length || ["not-confirmed", "total-counted"].includes(answer.reason)) return;
    if (!["refused", "conflict", "unavailable"].includes(answer.answer)) return;

    const reason = this._noticeText(answer);

    const stale = new Set((answer.conflicts ?? answer.data?.conflicts ?? []).map(entry => String(entry?.id)));
    const staleText = (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeStaleRevision", this);
    bar.result({
      ok: 0,
      failed: ids.map(key => ({
        id: String(key),
        text: this._recordText(key),
        reason: stale.has(String(key)) ? staleText : reason
      }))
    });
  } // A record's name for a line that lists it: its title column's value, or its id.


  _recordText(id) {
    const record = this.records.find(item => String(item?.id) === String(id));
    return (record ? this._recordName(record) : this._seenRecords?.get(String(id))?.name) ?? String(id);
  }

  _recordName(record) {
    const title = (this.columns ?? []).find(column => column?.role === "title");
    const value = title && !(0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__.isSecret)(title) ? record[title.key] : undefined;
    return value === undefined || value === null || typeof value === "object" ? undefined : String(value);
  } // Nothing is marked in any kind, on any page, and not all under the filter: for
  // the page that holds the list. A question still open over a choice asks in vain.


  clearSelection() {
    this._allOf = null;
    this._allMarkedOf = null;

    this._putForAll(false); // The kinds not on screen as well: each part holds its own marks.


    for (const part of [...this._tablesAside(), ...this._otherParts()]) part.clearSelection?.();

    this._marksOf = null;

    this._clearMarks();

    this._allLeft = null;
  } // The marks of the kind on screen alone (C413): × of the bar, a delete done.


  _clearMarks() {
    this.table?.clearSelection?.();
    this._marks = null;
    this._ownHeld = null;

    if (this.layoutKind === "cards") {
      const cards = this.cards;
      cards?.removeAttribute?.("all-selected");
      cards?.clearSelection?.();
    }

    this._countMarks(0);

    return this._renderBulkBand();
  } // The marks kept across pages (C295; list study v2 LV2-2), each kind its
  // own (C413): the records a person marked on one page stay marked on the
  // others of that kind and when the list comes back to it, while the
  // search and the filters stay
  // the same; a new search or filter, a bulk action done, or «Снять
  // выделение» clears them. Kept as the host's own ids, by their text.


  _markKey() {
    const {
      search,
      filters,
      saved_filter: saved,
      view
    } = this.query ?? {};
    return JSON.stringify([search ?? "", filters ?? {}, String(saved ?? ""), String(view?.id ?? "")]);
  } // What is marked, one by one, by the page or «Выбраны все N», belongs to the
  // search, the filters, the saved filter and the view it was marked under
  // (_markKey): all 150 of a filter became all 450 when it was cleared (desk,
  // 2026-12-30). Asked wherever the query may have changed: another one ends
  // it all, of every kind, and it does not come back with the query; sorting
  // and paging keep it. Answers the choice of all, its query and number with
  // it, or null.
  // The number is the one all were chosen with: another one is not agreed to
  // before it is said (applyUnderFilter), or asked for by the person (count).


  _keepChoice(counted = false) {
    const key = this._markKey();

    const other = this._choiceKey !== undefined && this._choiceKey !== key;
    this._choiceKey = key;
    if (other) this._endChoice();

    if (!this._forAll) {
      // Kept for a question still open over it (_onBulkBarAction).
      this._allLeft = this._allOf ?? this._allLeft;
      return this._allOf = null;
    }

    const of = this._allOf ??= {
      key,
      search: this.query?.search ?? "",
      filters: copy(this.query?.filters ?? {})
    };
    const total = this._knownTotal;
    if (counted || of.total === undefined) Object.assign(of, {
      total: total ?? undefined,
      exact: total !== null
    });
    return of;
  } // The view on screen gets its name in the query with the first change of the kind; the
  // host's answer may name it, and the saved filter, or leave the name out: the list is
  // the same, so what is marked stays (C413).


  _sameViewNamed(byHost = false) {
    const was = this._choiceKey;

    const key = this._markKey();

    if (was === undefined || was === key) return;
    const [before, now] = [JSON.parse(was), JSON.parse(key)];

    for (const at of byHost ? [2, 3] : [3]) if (!before[at] || !now[at]) before[at] = now[at] = "";

    if (JSON.stringify(before) === JSON.stringify(now)) this._renameChoice(was, key);
  }

  _renameChoice(was, key) {
    for (const kept of [this._allOf, this._allLeft, this._acted, ...Object.values(this._allMarkedOf ?? {}), ...Object.values(this._marksOf ?? {})]) if (kept?.key === was) kept.key = key;

    if (this._totalOf === was) this._totalOf = key;
    if (this._listOf === was) this._listOf = key;
    this._choiceKey = key;
  } // Nothing is marked any more, in no kind.


  _endChoice() {
    // A question open over the choice acts on what was agreed to: the parts cleared
    // here say their marks are off, and that is not the person's word.
    const left = this._allOf ?? this._allLeft;

    this._endKinds();

    this._allLeft = left;
  }

  _endKinds() {
    // The board, the calendar, the cards and a table put aside hold marks of their
    // own while another kind is on screen, and the view may have none of them.
    for (const kind of this._otherParts()) if (kind.selected?.length) kind.clearSelection?.();

    for (const table of this._tablesAside()) if (table.getSelectedRecordIds?.().length) table.clearSelection?.();

    if (!this._forAll && !this._marksOf && !this.table?.getSelectedRecordIds?.()?.length) return;
    this._marksOf = null;
    this._allMarkedOf = null;

    this._putForAll(false);

    this._clearMarks();
  } // The choice a kind left with (C413) comes back under the same query only.


  _takeForAll(of) {
    this._allLeft = this._allOf ?? this._allLeft;

    const all = of?.key === this._markKey();

    this._allOf = all ? of : null;

    this._putForAll(all && Boolean(this.pagination));
  } // The action over the choice: its own query and number, whatever is on screen.


  _applyToAll(action, total = this.total) {
    const of = this._allOf;
    return this.applyUnderFilter(action, of?.total ?? total, of);
  }

  _noteMarks(shown, marked) {
    const key = this._markKey();

    if (!this._marks || this._marks.key !== key) this._marks = {
      key,
      ids: new Map()
    };
    const on = new Map((Array.isArray(marked) ? marked : []).map(id => [String(id), id]));

    for (const id of Array.isArray(shown) ? shown : []) {
      const text = String(id);
      if (on.has(text)) this._marks.ids.set(text, on.get(text));else this._marks.ids.delete(text);
    }

    for (const [text, id] of on) this._marks.ids.set(text, id);
  } // What the browser last saw of every record of this list: its own id, its
  // revision and its name. The marks are kept over the pages, and an action
  // over them names each with its revision (simai.dataview-port,
  // bulk.apply_selected: «the revision the browser last saw»), also of a page
  // not shown any more. A record changed since is the host's conflict to say.


  _noteSeen(records) {
    const seen = this._seenRecords ??= new Map();

    for (const record of records ?? []) {
      if (record?.id == null) continue;
      const key = String(record.id);
      seen.set(key, {
        id: record.id,
        revision: record.revision,
        name: this._recordName(record) ?? seen.get(key)?.name
      });
    }
  }

  get markedIds() {
    if (!this._marks || this._marks.key !== this._markKey()) return [];
    return [...this._marks.ids.values()];
  } // The marked rows an action goes to and the list's number before it, for
  // _dropGoneMarks; null where nothing marked is acted on or no exact number
  // is known. A tree counts its own levels: left out.
  // The number of the list on screen, null where the host has not said it.


  get _knownTotal() {
    return this.countKnown !== false && this.totalExact && (this._totalOf ?? this._markKey()) === this._markKey() ? this.total : null;
  }

  _markedActed(intent, payload) {
    if (!["bulk.apply_selected", "bulk.apply_under_filter", "record.mutate"].includes(intent)) return null;
    if (!this.markedIds.length || this.treeMode === "tree") return null;
    const on = intent === "record.mutate" ? new Set((payload?.record_ids ?? []).map(String)) : null;
    const ids = this.markedIds.map(String).filter(id => !on || on.has(id));
    return ids.length ? {
      ids,
      total: this._knownTotal,
      key: this._markKey()
    } : null;
  } // An action keeps the marks (C441), for the person to act on the same rows
  // again; not those of rows it took out of the list. Archived, they stayed
  // marked with no row to show it, and the bar stood over an empty list
  // (Larena, 2026-12-27). With the number of the first list read after it as it
  // was, every mark stays. Where a group action made it smaller, nothing says
  // which of the records of the pages not shown are there still: their marks go,
  // those of the rows shown stay (one rule with Pro, 2026-12-30); so where the
  // number is not known, before the action or after it. An action over one row takes the mark of that row alone.
  // A list with nothing in it has no marked rows, whoever emptied it: an
  // action the host does in the background ends after that first read.


  _dropGoneMarks(total, records) {
    const acted = this._acted;
    this._acted = null;
    let gone = [];
    if (total === 0 && !this.records.length) gone = this.markedIds.map(String);else if (acted?.key === this._markKey()) {
      const here = new Set(this.records.map(record => String(record?.id)));
      if (total === null || acted.total === null || total < acted.total) gone = acted.ids.filter(id => !here.has(id));
    }
    if (this.treeMode !== "tree") gone = [...gone, ...this._unfound(records, total)];
    if (!gone.length) return;

    this._noteMarks(gone, []);

    if (this._ownHeld) this._ownHeld = this.markedIds; // The cards hold their own list of marks, of every page, and their own
    // «Выбраны все N»: left on, it marks every card that comes later.

    if (this._layoutTag() === "sf-view-cards" && this.cards) {
      this.cards.removeAttribute("all-selected");
      this.cards.selected = this.markedIds.map(String);
      this._cardsSelection = this.cards.selected;
    }

    this._countMarks(this.markedIds.length);

    if (this._bulkBar) this._renderBulkBand();
  } // The marked records no page of the list holds any more, whoever took them out.
  // Only the pages tell it: one missed where it stood last may have moved, so it
  // is gone when every page was read since and none brought it. `total` is the
  // number that came with this answer, null without one.


  _unfound(records, total) {
    const key = JSON.stringify([this._markKey(), this.query.sort ?? [], this.query.per_page]);
    if (this._walk?.key !== key) this._walk = {
      key,
      at: 0,
      pages: new Map(),
      seen: new Map()
    };
    const {
      pages,
      seen
    } = this._walk;
    const at = this._walk.at += 1;
    const page = Number(this.query.page) || 1;
    pages.set(page, {
      at,
      rows: records.length
    });

    for (const record of records) seen.set(String(record?.id), {
      page
    });

    const marked = this.markedIds.map(String);

    for (const id of marked) {
      const last = seen.get(id);
      if (last?.page === page && !records.some(record => String(record?.id) === id)) last.missed ??= at;
    }

    if (total === null) return [];
    let since = Infinity;
    let rows = 0;

    for (let next = 1; rows < total; next += 1) {
      const read = pages.get(next);
      if (!read?.rows) return [];
      rows += read.rows;
      since = Math.min(since, read.at);
    }

    return marked.filter(id => (seen.has(id) ? seen.get(id).missed : 0) <= since);
  } // The records a bulk action is for: every marked one, else the table's
  // own marks (a page that drives the table itself).


  _bulkIds() {
    // The boxes taken away by the chrome: nothing marked to act on (VL-71).
    if (!this.renders("select")) return [];
    const kept = this.markedIds;
    return kept.length ? kept : this.table?.getSelectedRecordIds?.() ?? [];
  } // The marks of the kind on screen: the board and the calendar hold their own.


  _markedNow() {
    const own = ["sf-view-board", "sf-view-calendar"].includes(this._layoutTag());
    return new Set((own ? this._ownMarker()?.selected ?? [] : this._bulkIds()).map(String));
  } // One record, changed in place. A write that touches a row does not need
  // the page re-queried and the body rebuilt: the host answers with the
  // record it changed, or the page calls this itself, and only that row is
  // written. A full projection is still a full projection.


  updateRecord(id, patch = {}) {
    const key = String(id);

    if (this.treeMode === "tree") {
      const known = this.tree.nodes.get(key);
      if (!known || !patch || typeof patch !== "object") return false;
      this.tree.nodes.set(key, { ...known,
        ...copy(patch),
        id: known.id
      });

      this._noteSeen([this.tree.nodes.get(key)]);

      this.records = (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.knownRecords)(this.tree);
      this.table?.setRows?.((0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.visibleRows)(this.tree));

      this._renderBulkBand();

      return true;
    }

    const index = this.records.findIndex(record => String(record?.id) === key);
    if (index < 0 || !patch || typeof patch !== "object") return false;
    const next = { ...this.records[index],
      ...copy(patch),
      id: this.records[index].id
    };

    this._noteSeen([next]);

    this.records = [...this.records.slice(0, index), next, ...this.records.slice(index + 1)];
    this.table?.updateRowByKey?.("id", this.records[index].id, { ...next
    }, "record-update");

    this._renderBulkBand();

    return true;
  } // The records are nodes of a tree: its levels, or a search or a filter over
  // it ("flattened", each record with its path). A flat list ("flat") is not.


  get _ofTree() {
    return this.treeMode === "tree" || this.treeMode === "flattened";
  } // ─── the tree (port 1.8.0) ───────────────────────────────────────────────
  // Opening a node shows the children the view already has, or asks the host
  // for them; closing it is the view's own business. A node is opened only
  // when the host said it has children.


  expandNode(id) {
    const key = String(id);
    const node = this.tree.nodes.get(key);
    if (!node || node.has_children !== true) return null;

    if ((0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.hasLevel)(this.tree, key)) {
      (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.expandKnown)(this.tree, key);

      this._renderTreeRows();

      return null;
    }

    (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.markLoading)(this.tree, key);

    this._renderTreeRows();

    return this._raise("tree.expand", {
      id: node.id,
      cursor: null,
      sequence: ++this.treeSequence
    });
  }

  collapseNode(id) {
    (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.collapse)(this.tree, id);

    this._renderTreeRows();
  } // The next page of one level: of the roots through the query, as a list
  // pages, and of a node's children through tree.expand with its cursor.


  loadMoreNodes(parent, cursor) {
    if (parent === null || parent === undefined || parent === "") {
      return this.changeQuery({
        page: this.query.page + 1
      }, "show-more");
    }

    const key = String(parent);

    this._treeAppend.add(key);

    const node = this.tree.nodes.get(key);
    return this._raise("tree.expand", {
      id: node?.id ?? parent,
      cursor: cursor ?? null,
      sequence: ++this.treeSequence
    }).then(answer => {
      if (answer?.answer !== "applied") this._treeAppend.delete(key);
      return answer;
    });
  } // Where a node may go is the host's: it is asked first, and only the places
  // it names are offered -- the top level when it allows that, and the first
  // or last place among the new siblings when it allows reordering.


  async openMoveDialog(record) {
    const answer = await this._raise("node.targets", {
      id: record.id
    });
    if (answer?.answer !== "applied") return answer;
    const targets = answer.data?.move_targets ?? {};
    const parents = Array.isArray(targets.parents) ? targets.parents : [];
    const options = [...(targets.root ? [{
      id: null,
      label: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "moveRoot", this),
      path: []
    }] : []), ...parents.filter(parent => String(parent.id) !== String(record.id))];

    if (!options.length) {
      this.notify((0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "moveNoTargets", this), {
        kind: "warning"
      });
      return {
        answer: "refused",
        reason: "no-targets"
      };
    } // Named by its title, label, name or id, the first it has; a password column may have any of these names.


    const columns = this.columns ?? [];
    const label = String((0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__.titleValue)({
      title: record.title
    }, "title", columns) ?? (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_13__.titleValue)({ ...record,
      title: undefined
    }, "label", columns)); // The choices are sf-input-choice, which nothing else on the page may have
    // asked for: a Loader that scans the light DOM never meets the
    // dialog's (Larena: an empty choice list, 2026-10-12). _dialog asks
    // for it with the window, and waits briefly.

    const chosen = await this._dialog({
      title: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "moveTitle", this).replace("{label}", label),
      apply: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "moveApply", this),
      options,
      reorder: targets.reorder === true
    });
    if (!chosen) return null;
    return this._raise("node.move", {
      id: record.id,
      parent: chosen.parent,
      index: chosen.index,
      ...(record.revision !== undefined ? {
        revision: record.revision
      } : {})
    });
  } // The elements the view composes, asked for by tag: the Loader defines each
  // from its own bundle (the rule's relations usually have already), and the
  // view projects again once they are, so an answer that came before them is
  // not lost on an element that could not take it yet.


  _askForParts(tags) {
    const registry = globalThis.customElements;
    if (typeof registry?.get !== "function" || typeof registry.whenDefined !== "function") return;
    const missing = tags.filter(tag => !registry.get(tag));
    if (!missing.length) return;
    const key = missing.join(",");
    this._partsAsked ??= new Set();
    if (this._partsAsked.has(key)) return;

    this._partsAsked.add(key);

    globalThis.SF?.Loader?.ensure?.(missing, {
      timeout: Infinity
    }).then(() => {
      this._partsAsked.delete(key);

      if (this.isConnected && missing.some(tag => tag !== "sf-toast")) this._renderProjection();
    });
  }

  async _ensureElements(tags) {
    return globalThis.SF?.Loader?.ensure?.(tags);
  } // The C39 question window of a confirmation that asks why (owner decision
  // C460, study 2026-12-04 §7, §8; port 1.17.0 data.confirm.reason):
  // sf-modal size="question" with sf-confirm appearance="window", the host's
  // words on the plate, the reason field in the options, the main answer
  // first and the focus on «Отмена». A press holds the window (pending, the
  // field read-only) until the host answers: applied closes it; a refusal
  // for the reason (reason_required, reason_invalid, Larena's
  // approval_reason_invalid) keeps it with the host's words under the field
  // and what was written; a new confirmation is asked in the same window.
  // Resolves with the host's last answer, or not-confirmed.


  async _askConfirm(intent, payload, confirm, rule, {
    still,
    ended
  }) {
    const epoch = this.epoch;
    await this._ensureElements(["sf-modal", "sf-confirm", "sf-input-textarea"]);
    if (epoch !== this.epoch) return {
      answer: "refused",
      reason: "not-confirmed"
    };
    const registry = globalThis.customElements;

    if (!registry?.get?.("sf-modal") || !registry?.get?.("sf-confirm")) {
      this.notify((0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeUnavailable", this));
      return {
        answer: "refused",
        reason: "not-confirmed"
      };
    }

    const word = key => (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, key, this);

    const question = word("confirmTitle");
    let current = String(confirm.digest);
    let limit = rule.max_length;
    const modal = document.createElement("sf-modal");
    modal.slot = "dialog";
    modal.className = "sf-data-view-dialog sf-data-view-confirm-window";
    modal.setAttribute("heading", question);
    modal.setAttribute("size", "question");
    const ask = document.createElement("sf-confirm");
    ask.slot = "content";
    ask.setAttribute("appearance", "window");
    if (/delete|remove|destroy|trash/iu.test(String(intent))) ask.setAttribute("status", "danger");
    ask.setAttribute("question", question);
    ask.setAttribute("confirm-id", `confirm-${this.instanceId}`);
    ask.setAttribute("accept-text", word("confirmApply"));
    const description = document.createElement("p");
    description.slot = "description";

    const describe = text => {
      description.textContent = text;
      if (text && !description.isConnected) ask.prepend(description);
      if (!text) description.remove();
    };

    describe(String(confirm.summary ?? ""));
    const options = document.createElement("div");
    options.slot = "options";
    const input = document.createElement("sf-input-textarea");
    input.dataset.reason = "confirm";
    input.setAttribute("name", "reason");
    input.setAttribute("label", word("reasonText"));
    input.addEventListener("input", () => {
      input.removeAttribute("invalid");
      input.removeAttribute("error-message");
    });

    const drawRule = () => {
      input.setAttribute("hint", rule.hint || word("reasonHintText"));
      input.setAttribute("maxlength", String(rule.max_length));
      input.toggleAttribute("required", rule.required);
      limit = rule.max_length;
    };

    drawRule();
    options.append(input);
    ask.append(options);
    modal.append(ask);
    this.append(modal);

    const fieldError = message => {
      input.setAttribute("error-message", message);
      input.setAttribute("invalid", "");
      requestAnimationFrame(() => (input.querySelector("textarea") ?? input).focus?.());
    };

    return new Promise(resolve => {
      let settled = false;

      const finish = answer => {
        if (settled) return;
        settled = true;

        this._listWindows.delete(leave);

        setTimeout(() => modal.remove(), 400);
        resolve(answer);
      };

      const leave = () => {
        modal.close?.();
        finish({
          answer: "refused",
          reason: "not-confirmed"
        });
      };

      (this._listWindows ??= new Set()).add(leave);
      modal.addEventListener("sf-modal-closed", () => finish({
        answer: "refused",
        reason: "not-confirmed"
      }));
      ask.addEventListener("sf-confirm-answer", async event => {
        if (settled || event.target !== ask || !event.detail?.accepted) return;

        if (!still()) {
          finish(ended());
          modal.close?.();
          return;
        }

        const written = reasonText(input.value);

        if (written.length > limit) {
          event.preventDefault();
          fieldError(word("reasonTooLongText").replace("{n}", String(limit)));
          return;
        }

        if (rule.required && !written) {
          event.preventDefault();
          fieldError(word("reasonRequiredText"));
          return;
        }

        input.setAttribute("readonly", ""); // What the window says itself (a refusal for the reason, a new
        // confirmation) is not said again in a notice over it.

        this._reasonWindowRaising = true;
        let next = null;

        try {
          next = await this._raise(intent, { ...payload,
            confirm: current,
            ...(written ? {
              reason: written
            } : {})
          });
        } finally {
          this._reasonWindowRaising = false;
        }

        input.removeAttribute("readonly");

        if (!next) {
          ask.state = "open";
          return;
        }

        const again = next.answer === "refused" && next.reason === "confirm_required" ? next.data?.confirm : null;

        if (again && typeof again.digest === "string" && again.digest) {
          // Something moved: the person confirms what will happen now.
          current = again.digest;
          describe(String(again.summary || next.message || ""));
          const moved = confirmReason(again.reason);

          if (moved) {
            rule = moved;
            drawRule();
          }

          ask.state = "open";
          return;
        }

        if (next.answer === "refused" && REASON_REFUSALS.has(String(next.reason ?? ""))) {
          ask.state = "open";
          fieldError(next.message || word(next.reason === "reason_required" ? "reasonRequiredText" : "reasonInvalidText"));
          return;
        }

        ask.state = next.answer === "applied" ? "accepted" : "declined";
        modal.close?.();
        finish(next);
      });
      requestAnimationFrame(() => {
        if (!settled) modal.open?.();
      });
    });
  } // One small window for both the move and the confirmation: the
  // Framework's sf-modal, a modal layer of the one document stack (core
  // layer-stack.js) with the shared scrim, Escape, a press on the scrim and
  // the focus kept inside and given back. It was a native <dialog> shown with
  // showModal(), outside the stack and over the browser's own backdrop, so a
  // drawer or a modal opened from it, or under it, did not know it was there
  // (reuse audit 2026-11-02, findings 1 and 2). The window stands in this
  // element (slot dialog) and draws in its portal at the end of the body, in
  // this element's language and theme. Resolves with what was chosen, true
  // for a plain confirmation, or null.


  async _dialog({
    title,
    text = "",
    apply,
    options = null,
    reorder = false
  }) {
    const epoch = this.epoch;
    await this._ensureElements(["sf-modal", "sf-button", ...(options ? ["sf-input-choice"] : [])]);

    if (!globalThis.customElements?.get("sf-modal")) {
      this.notify((0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeUnavailable", this));
      return null;
    }

    if (epoch !== this.epoch) return null;
    const modal = document.createElement("sf-modal");
    modal.slot = "dialog";
    modal.className = "sf-data-view-dialog";
    modal.setAttribute("heading", title);
    modal.setAttribute("aria-label", title);
    modal.setAttribute("width", "min(var(--sf-measure-52, calc(52 * var(--sf-text--size-1) / 2)), calc(100vw - 2 * var(--sf-space-3)))"); // The places can be many; the list scrolls and the title and the
    // buttons stay where they are.

    const content = document.createElement("div");
    content.slot = "content";
    content.className = "flex flex-col gap-3";

    if (text) {
      const body = document.createElement("p");
      body.className = "sf-text-1 m-0";
      body.textContent = text;
      content.append(body);
    }

    const name = `${this.instanceId}-move`; // The choices are SIMAI Framework sf-input-choice in its list look
    // (C165 (1), VF-5): the group, its name, the arrows and the form value
    // are the Framework's, not a radiogroup the view assembled from radios.

    let parentChoice = null;
    let placeChoice = null;

    if (options) {
      parentChoice = document.createElement("sf-input-choice");
      parentChoice.setAttribute("appearance", "list");
      parentChoice.setAttribute("name", name);
      parentChoice.setAttribute("aria-label", title);
      parentChoice.style.cssText = "overflow-y: auto; min-block-size: 0; flex: 1 1 auto;"; // A place is named by its number in the list (view round 35):
      // the top level was the value "", which sf-input-choice does not
      // draw, so «На верхний уровень» was chosen by default and never
      // shown -- «Переместить» pressed without a choice moved the node
      // to the top level. No place is chosen for the person, not even
      // the only one: a chance press would move the record (Larena,
      // 2026-12-26).

      parentChoice.items = options.map((option, index) => ({
        value: String(index),
        label: String(option.label),
        ...(Array.isArray(option.path) && option.path.length ? {
          caption: option.path.join(" / ")
        } : {})
      }));
      content.append(parentChoice);

      if (reorder) {
        placeChoice = document.createElement("sf-input-choice");
        placeChoice.setAttribute("appearance", "list");
        placeChoice.setAttribute("name", `${name}-place`);
        placeChoice.setAttribute("label", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "movePlace", this));
        placeChoice.items = [["last", "moveLast"], ["first", "moveFirst"]].map(([value, key]) => ({
          value,
          label: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, key, this)
        }));
        placeChoice.value = "last";
        content.append(placeChoice);
      }
    } // The footer of every window (C159 (4), C144): the main action first at
    // the start, the quiet «Отмена» last, --sf-space-1/3 apart (8, compact
    // 4). It was an outline «Отмена» first and the main button last at the
    // end, 20 apart (modal study MD-2).


    const footer = document.createElement("div");
    footer.slot = "footer";
    footer.className = "sf-data-view-dialog-actions flex items-cross-center gap-1/3 flex-wrap";
    const confirm = document.createElement("sf-button");
    confirm.setAttribute("text", apply);
    confirm.dataset.apply = "";
    const cancel = document.createElement("sf-button");
    cancel.setAttribute("appearance", "ghost");
    cancel.setAttribute("scheme", "on-surface");
    cancel.setAttribute("text", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "cancel", this));
    footer.append(confirm, cancel);
    modal.append(content, footer);
    this.append(modal); // The nodes are the page's own, drawn in the window's portal: they are
    // read where they are.

    const chosenValue = (choice, fallback) => {
      const value = Array.isArray(choice?.value) ? choice.value[0] : choice?.value;
      return value === undefined || value === null ? fallback : String(value);
    }; // The place the person chose, or null. The empty value is no place:
    // Number("") is 0, the first one.


    const chosenPlace = () => {
      const value = chosenValue(parentChoice, "");
      return value === "" ? null : options[Number(value)] ?? null;
    }; // The main button is off until a place is chosen; Enter in the window
    // presses this same button, so it is off with it.


    if (options) {
      const follow = () => confirm.toggleAttribute("disabled", chosenPlace() === null);

      follow();
      parentChoice.addEventListener("change", follow);
    }

    let chosen = null;
    cancel.addEventListener("click", () => modal.close({
      reason: "cancelled"
    }));
    confirm.addEventListener("click", () => {
      if (!options) {
        chosen = true;
      } else {
        const option = chosenPlace();
        if (!option) return;
        const place = reorder ? chosenValue(placeChoice, "last") : "last";
        chosen = {
          parent: option.id,
          index: place === "first" ? 0 : null
        };
      }

      modal.confirm();
    }); // Asked with a signal, open() answers when the window closes (§19.4):
    // accepted through confirm(), else closed by Escape, the scrim, the
    // close button or «Отмена».

    const scope = new AbortController();

    const leave = () => modal.close({
      reason: "cancelled"
    });

    (this._listWindows ??= new Set()).add(leave);
    const answer = await modal.open({}, {
      signal: scope.signal
    });

    this._listWindows.delete(leave);

    modal.remove();
    return epoch === this.epoch && answer?.outcome === "applied" && answer.value?.accepted === true ? chosen : null;
  }

  _renderTreeRows() {
    this.records = (0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.knownRecords)(this.tree);
    this.table?.setRows?.((0,_js_tree_js__WEBPACK_IMPORTED_MODULE_23__.visibleRows)(this.tree));
  } // An answer that carries records and nothing else is a patch of those
  // records, not a new page: it has no echo of the query, no total and no
  // columns, so there is nothing to lay out again.


  _isRecordPatch(data) {
    return Boolean(data) && Array.isArray(data.records) && !data.echo && data.total == null && !data.columns && !data.saved_views && !data.column_settings && !data.tree;
  } // A checkable cell (record.set, capability inline-edit): the host answers
  // with the record as it now is, asks to confirm first (a change that
  // rewrites records), or refuses; the row is then drawn from what it said.


  async setCell({
    id,
    key,
    value,
    revision
  } = {}) {
    if (id == null || !key) return null;

    const byKey = entry => String(entry.id ?? entry.value) === String(id);

    const record = this.records.find(byKey);
    const answer = await this._raise("record.set", {
      record_id: id,
      key,
      value,
      revision: revision ?? record?._revision ?? record?.revision ?? null
    });
    this.table?.clearCellPending?.(String(id), key); // Anything but applied leaves the record as it was, and the box shows
    // the value the host still holds.

    if (answer?.answer !== "applied") {
      const held = this.records.find(byKey);
      this.table?.resetCellControl?.(String(id), key, held?.[key]);
    }

    return answer;
  } // Rows dragged into another order (record.reorder, capability
  // row-reorder). Shown in the new order at once; a refusal or a conflict
  // puts the old order back.


  async reorderRows({
    ids = [],
    before = null,
    order = null
  } = {}) {
    if (!ids.length) return null;
    const previous = this.records;

    if (Array.isArray(order)) {
      const byId = new Map(this.records.map(record => [String(record.id), record]));
      const placed = order.map(key => byId.get(String(key))).filter(Boolean);

      if (placed.length === this.records.length) {
        this.records = placed;

        this._renderProjection();
      }
    }

    const first = previous.find(record => ids.map(String).includes(String(record.id)));
    const epoch = this.epoch;
    const answer = await this._raise("record.reorder", {
      record_ids: [...ids],
      before,
      revision: first?._revision ?? first?.revision ?? null
    });

    if (answer?.answer !== "applied" && epoch === this.epoch) {
      this.records = previous;

      this._renderProjection();
    }

    return answer;
  }

  _applyRecordPatch(records = []) {
    let applied = 0;

    for (const record of records) {
      if (!record || record.id == null) continue; // A marked row of another page the write changed: its new revision.

      if (record.revision !== undefined && this._seenRecords?.has(String(record.id))) this._noteSeen([record]);
      if (this.updateRecord(record.id, record)) applied += 1;
    } // A record the page does not hold cannot be patched into it; that is a
    // new row, and only a query knows where it belongs.


    if (applied !== records.length) this.refresh("record-unknown");else this.notify("");
    return applied;
  } // The catalogue of row actions the table names in its own constructor --
  // the eye for «view», the pencil for «edit». It is captured once and kept,
  // because the projection writes its own narrowed list onto the very same
  // property: reading that list back would make the narrowed list the
  // catalogue, which is what the single read guarded against.
  //
  // The capture used to be one `??=` read of the table's own property with an
  // empty list behind it, which is where the defect was.
  // A list the view draws itself stands in the shadow template, so it is in
  // the tree before sf-view-table is defined, and an element that has not upgraded
  // carries no ACTIONS_SETTINGS_ROW at all: `[]` was cached, and `??=` never
  // looked again, because `[]` is not nullish. From then on every id was
  // unknown -- the warning below fired and «view» came out as a generic word
  // instead of the eye, on every list (Larena storage QA, 2026-10-22). So the
  // capture looks again while it holds nothing, and the list this view wrote
  // is remembered so it is never taken for the table's own.


  _captureRowActions(table) {
    if (this._knownRowActions?.length) return this._knownRowActions;
    const own = table?.ACTIONS_SETTINGS_ROW;

    const named = Array.isArray(own) && own.length > 0 && own !== this._projectedRowActions;

    this._knownRowActions = named ? own : [];
    if (!named) this._awaitRowActions();
    return this._knownRowActions;
  } // Waited for once, and the projection drawn again when the definition
  // lands: on a page whose list has settled nothing else would make the view
  // draw, and the catalogue can only be read from an upgraded element. The
  // Loader is told which tag is wanted, as it is for the move dialog's own
  // elements.


  _awaitRowActions() {
    if (this._awaitingRowActions) return;
    this._awaitingRowActions = true;
    globalThis.SF?.Loader?.ensure?.(["sf-view-table"]); // Read off globalThis and asked for softly: a stand that renders this
    // view over a document of its own need not keep a registry, and a view
    // that cannot wait simply keeps the fallback words.

    const defined = globalThis.customElements?.whenDefined?.("sf-view-table");
    defined?.then?.(() => {
      if (this.isConnected) this._renderProjection();
    });
  }

  _renderProjection() {
    this._capabilitiesKey = capabilitiesKey(this.knownPort);

    this._syncHead();

    this._scheduleShape();

    this._readPrintedPageSize();

    this._applyForAll();

    if (this._current !== undefined && this.table && this.table.current !== this._current) this.table.current = this._current;

    this._paginationAppearance();

    this._watchPagination();

    this._queueFooter();

    this.pagination?.setState?.({
      showMoreBusy: false
    });
    if (this.controlSize) this.pagination?.setAttribute?.("size", this.controlSize);else this.pagination?.removeAttribute?.("size");

    this._forwardLabels();

    this._syncBoard();

    if (this.layoutKind === "cards") (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.syncCards)(this);
    (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.syncCalendar)(this); // The kind's own marks (C413), on the cards or the calendar as they draw.

    if (this.layoutKind === "cards" || this.layoutKind === "calendar") this._applyOwnMarks();
    const table = this.table;

    if (table) {
      // The two chrome columns. Written as attributes rather than left to the
      // table's own defaults, which are both on: an embedded list rendered a
      // checkbox column with «select all rows» and a gear column, and both
      // read as leftovers from a page table -- there is no bulk band and no
      // toolbar in an embedded list for either of them to lead to.
      // A refused list offers nothing to do with it: no selection, no
      // «Создать», no search or filter over rows the person may not see
      // (docs trial 5: they stayed active under «no access»). The
      // author's own toolbar setting comes back with the access.
      const refused = this._queryRefused === true;
      if (!table.hasAttribute?.("data-sf-host-toolbar")) table.setAttribute("data-sf-host-toolbar", table.getAttribute?.("toolbar") ?? "");
      const authorToolbar = table.getAttribute?.("data-sf-host-toolbar"); // The list head draws the search, the filter and Create (C296, C301):
      // the table draws no toolbar of its own under it.

      if (refused || this.listHead) table.setAttribute("toolbar", "false");else if (authorToolbar) table.setAttribute("toolbar", authorToolbar);else table.removeAttribute?.("toolbar"); // The row boxes and the gear column are the view's chrome, unless the
      // host wrote them off on its table: what the table carried before the
      // view first touched it is the host's word, as for row-actions below.
      // A table written selectable="false" came back selectable="true" and
      // drew a box in every row of a list that has no bulk actions (Larena,
      // the sites list, 2026-11-05).

      const hostOffSelect = hostWroteOff(table, "selectable");
      table.setAttribute("selectable", !hostOffSelect && this.selects() && !refused ? "true" : "false"); // A page's list becomes the compact list on a narrow container; an
      // embedded one (no toolbar) stays a table, and a layout the host
      // wrote on its table is the host's.

      if (!table.hasAttribute?.("data-sf-host-layout")) {
        table.setAttribute("data-sf-host-layout", table.getAttribute?.("layout") ?? "");
      } // The view's own layout is passed on (owner decision C31): auto
      // unless the view says list or table.


      if (!table.getAttribute?.("data-sf-host-layout")) {
        const own = this.getAttribute("layout"); // RV4-12: auto whether or not the head is drawn; with the head
        // off a phone drew a desktop table squeezed into 390 px.

        table.setAttribute("layout", ["auto", "table", "list"].includes(own) ? own : "auto");
      } // The list of resources (C31): the switch (where there is a
      // toolbar to hold it), the threshold, the quick actions and what a
      // press on a row opens go to the table as the view has them.


      this._forwardListSettings(table, refused);

      if (this.controlSize) table.setAttribute("size", this.controlSize);else table.removeAttribute?.("size");

      this._tableScrollMode(table);

      const hostOffSettings = hostWroteOff(table, "settings");
      table.setAttribute("settings", !hostOffSettings && this.renders("settings") ? "true" : "false"); // The gear in the table's header row is always there (owner
      // decision C406): a bare table switches its columns on and off,
      // and under the list head it duplicates «Колонки» -- the columns
      // alone (data-sf-columns-only), the look being the head's «Вид».
      // Where the host keeps no personal column settings a change holds
      // for the page (the table's session), as before on a bare table.

      table.setAttribute("settings-menu", "true");
      table.toggleAttribute?.("data-sf-columns-only", this.listHead); // «Все колонки…» of the column head menu opens the same column
      // window at the gear (C406); it opened «Настроить вид» before.

      table.removeAttribute?.("data-sf-view-columns");
      table.setAttribute("creatable", this.hostOffers("create-record") && !refused ? "true" : "false");
      table.setAttribute("row-reorder", this.hostOffers("row-reorder") && !this._ofTree ? "true" : "false");
      table.setAttribute("inline-edit", this.hostOffers("inline-edit") ? "true" : "false"); // A filter template is a saved view the table keeps by itself; in a
      // view it went nowhere, so it is offered where the host keeps views.

      table.setAttribute("filter-templates", this.hostOffers("saved-views") ? "true" : "false");
      table._setSharesViews?.(this._tableSharesViews()); // Row actions are the host's to claim. The intent was already
      // refused without the capability -- answered «unavailable» without
      // the host being called -- but the column and its buttons were drawn
      // all the same, so a person could press an action nothing would ever
      // apply. A view does not show a control the host has not claimed,
      // which is the same rule the saved-view controls already follow
      // (admin polygon, 2026-10-10).
      // A table the host wrote row-actions="false" on keeps it: the host has
      // put every action in its own row menu and still claims the
      // capability, because its menu raises record.open and record.mutate
      // through the port (Larena, 2026-10-12). What the table carried
      // before the view first touched it is the host's word.

      if (!table.hasAttribute?.("data-sf-host-row-actions")) {
        table.setAttribute("data-sf-host-row-actions", table.getAttribute?.("row-actions") ?? "");
      }

      const hostSaysNo = table.getAttribute?.("data-sf-host-row-actions") === "false";
      table.setAttribute("row-actions", !hostSaysNo && this.knownCapability("row-actions") ? "true" : "false"); // A host without row actions has no row menu at all (VR5-10): the
      // table is told so apart from row-actions="false", which also
      // means «every action in the row menu» -- without it the «≡»
      // column stood empty, 57 px, at the start of every row.
      // Only once the host is known: before it, the column holds its
      // place as the first paint drew it.

      if (this._rowMenuOff()) table.setAttribute("data-sf-row-menu-off", "");else table.removeAttribute?.("data-sf-row-menu-off"); // The accessible name of a list the host did not slot in. The fallback
      // table carries a name of its own, which is right for a page list and
      // wrong inside a group called «Счета»: it would announce «Записи».
      // Only the fallback is renamed -- a table a host slotted in keeps the
      // name the host gave it.

      const slot = this.shadowRoot.querySelector('slot[name="content"]');
      const own = this.getAttribute("aria-label");
      if (own && slot && !slot.assignedElements().length) table.setAttribute("aria-label", own);
      const allowed = new Set(this.records.flatMap(record => Array.isArray(record.actions) ? record.actions : [])); // The catalogue is read once and kept, from an element that has
      // upgraded: narrowing the table's own list in place is destructive,
      // and so is capturing from an element that has nothing to read yet.
      // Both left the catalogue empty, and from then on every id the host
      // named was unknown -- «view» came out as a link labelled "view"
      // instead of the eye, and in a narrow column the label broke
      // mid-word and set the row height. _captureRowActions above.

      const known = this._captureRowActions(table); // The host's own actions are named by its catalogue (row_actions,
      // port 1.8.0); an action the catalogue groups is offered once, as
      // the group, with a submenu of the members a record allows. Which
      // members a row shows is still that record's actions alone.


      const catalog = new Map(this.rowActionCatalog.map(entry => [entry.id, entry])); // In a tree, and in a search over it, move and create are the
      // view's own actions and named by it, unless the host's catalogue names them.

      const treeActions = this._ofTree ? {
        move: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "moveAction", this),
        ...(this.hostOffers("create-record") ? {
          create: (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "createChildAction", this)
        } : {})
      } : {};

      const single = id => {
        const entry = catalog.get(id) ?? (treeActions[id] ? {
          id,
          label: treeActions[id]
        } : null);

        if (entry) {
          return {
            id,
            name: entry.label,
            danger: entry.danger === true,
            inline: false,
            component: {
              type: "button",
              props: {
                text: entry.label,
                appearance: "ghost",
                ...(entry.icon ? {
                  icon: entry.icon
                } : {})
              }
            }
          };
        } // An id the host's catalogue does not name gets a word, not its
        // raw id clipped in the column, and the host is told (docs trial 4).


        const found = known.find(action => action.id === id);
        if (found) return found; // Before sf-view-table is defined its catalogue cannot be read
        // (_captureRowActions): the projection is drawn again once it
        // is, and only then is an id it does not name the host's to fix.
        // The table is a lazy relation since view modular step 1, so it
        // is often defined after the first answer.

        if (globalThis.customElements?.get?.("sf-view-table")) {
          console.warn(`[sf-view] row action «${id}» has no row_actions entry; name it in the host's catalogue.`);
        }

        const label = (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "unnamedAction", this);
        return {
          id,
          name: label,
          inline: false,
          component: {
            type: "button",
            props: {
              text: label,
              appearance: "ghost",
              title: id
            }
          }
        };
      };

      const groups = new Map();
      const listed = [];

      for (const id of allowed) {
        const group = catalog.get(id)?.group;

        if (!group) {
          listed.push(single(id));
          continue;
        }

        if (!groups.has(group)) {
          const label = catalog.get(id).group_label ?? group;
          const entry = {
            id: `group:${group}`,
            name: label,
            members: [],
            inline: false,
            component: {
              type: "button",
              props: {
                text: label,
                appearance: "ghost"
              }
            }
          };
          groups.set(group, entry);
          listed.push(entry);
        }

        groups.get(group).members.push(single(id));
      }

      table.ACTIONS_SETTINGS_ROW = listed; // Remembered by identity, so the capture never reads this narrowed
      // list back as the table's own catalogue.

      this._projectedRowActions = listed; // The port the list is holding, handed to the table for one thing:
      // the renderer set asks a host how to format a value, and a cell had
      // no host to ask. Only the formatting is read from it -- the table
      // raises its intents as it always has and the view re-raises them.

      table.cellHost = this.hostPort ?? null; // V-R53 (2) (owner R53): an answer that brings the rows (by id and
      // content) and the columns the table already holds -- a filter
      // field added with no condition, a settings write -- is not given
      // to the table again. It drew the whole table and measured every
      // width once more (fitCellValues, longTextFloor: 300-360 ms of
      // forced layout on the stand) for the same picture.

      const listColumns = this._listColumns(this.columns);

      const given = Array.isArray(this.appended) ? null : canonical({
        columns: listColumns,
        rows: this.cappedRecords
      }); // Only while the table still holds those rows: a table emptied or
      // given other rows since (a part switched) takes them again.

      const held = table.getTableData?.()?.rows ?? [];
      const unchanged = given !== null && table._sfViewGiven === given && held.length === this.cappedRecords.length && held.every((row, index) => String(row?.id) === String(this.cappedRecords[index]?.id));
      table._sfViewGiven = given; // Before the columns: the table reads no width of the browser's then.

      this._giveColumnLayer(table);

      if (!unchanged) table.setColumns?.(listColumns);

      if (unchanged) {
        this._newResult = false;
        if (this._ownHeld && this._layoutTag() === "sf-view-table") this._takeOwnRows(table);
      } else if (Array.isArray(this.appended)) {
        // Appending leaves the rows already on screen untouched, so a
        // row that was checked stays checked: the checkbox state lives
        // on the row itself.
        if (this._forAll) this._seatRows(() => table.addRows?.(this.appended));else table.addRows?.(this.appended);
      } else {
        // The count under the filter (VR2-8): the grid's aria-rowcount is
        // total + 1 and each row's aria-rowindex its place in the list.
        // A tree counts its own levels; it is left out.
        const known = this._answered && this.treeMode !== "tree" && this.countKnown !== false && this.totalExact !== false && Number.isSafeInteger(this.total) && this.total > 0;

        if (known) {
          table.setAttribute("total", String(this.total)); // Page 2 and on starts further down the list; «Показать ещё»
          // keeps every page from the first, so it starts at 0.

          const page = Number(this.query.page),
                per = Number(this.query.per_page);
          const offset = Number.isInteger(page) && page > 1 && Number.isInteger(per) && per > 0 && this.records.length <= per ? (page - 1) * per : 0;
          table.setAttribute("row-offset", String(offset));
        } else if (table.hasAttribute?.("data-sf-view-total")) {
          table.removeAttribute("total");
          table.removeAttribute("row-offset");
        }

        table.toggleAttribute?.("data-sf-view-total", known);

        this._seatRows(() => table.setRows?.(this.cappedRecords, this._newResult ? "result" : "rows"));

        this._newResult = false;
      }

      const first = this.query.sort[0]; // The same sort and the same saved views are not set again (each
      // set drew the table).

      const sort = table.state?.sort ?? {};

      if ((sort.key ?? null) !== (first?.key ?? null) || (sort.direction ?? null) !== (first?.direction ?? null)) {
        table.setSort?.(first?.key ?? null, first?.direction ?? null);
      }

      const templates = canonical(this.savedViews);

      if (table._sfViewTemplates !== templates) {
        table._sfViewTemplates = templates;
        table.setTemplates?.(Object.fromEntries(this.savedViews.map(view => [view.key, view])));

        this._syncTableView();
      }
    }

    const pagination = this.pagination; // Before the first answer there is no count to write. Writing one anyway
    // put «Всего: 0» under a heading that already said 450: the host's own
    // total in the markup was overwritten with this element's initial zero.

    const counted = this._answered ? {
      total: this.total,
      countKnown: this.countKnown,
      totalExact: this.totalExact,
      hasNext: this.hasNext
    } : {}; // The page size in force is one of the sizes offered: 25 by default
    // against the pager's 10/20/30/40 showed a size the select could not
    // name (docs trial 4). Only a size in force: the view's own default before
    // the page's printed page-size is read is not one (LV-12).

    const perPage = Number(this.query.per_page);
    if (Number.isInteger(perPage) && perPage > 0 && (this._pageSizeDeclared || this._answered)) (this._sizesRead ??= new Set()).add(perPage);
    pagination?.setState?.({
      current: this.query.page,
      pageSize: this.query.per_page,
      ...counted,
      canCount: this.knownCapability("count-on-request"),
      counting: false
    }); // «Выбраны все N» says the number the list has now, also where the rows
    // of the page stayed the same and drew no bar.

    const said = this._bulkBar?.getAttribute?.("total");
    if (said && said !== String(pagination?.total)) this._renderBulkBand(); // The parts a consumer left out. Hidden rather than removed, so turning one
    // back on does not rebuild the shadow tree and lose what a host slotted
    // into it.
    // The shadow template is written once and cannot carry a language: it
    // is built before the element is anywhere. These two are named here,
    // where the page is readable.

    const layout = this.shadowRoot.querySelector('[part="layout"]'); // The author's name for the view, when it has one: the generic «Представление
    // данных» replaced it (docs trial 4).
    // Then the list head's name (heading): a page that kept it and took
    // the title row away (no-heading) wrote the name, and nothing said it.

    if (layout) layout.setAttribute("aria-label", this.getAttribute("aria-label") || this.getAttribute("heading") || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "layoutLabel", this));
    const fallbackTable = this.querySelector(`:scope > ${(0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view-table")}[data-sf-view-default]`);

    if (fallbackTable && !fallbackTable.getAttribute("aria-label")) {
      fallbackTable.setAttribute("aria-label", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "recordsLabel", this));
    }

    const toolbar = this.shadowRoot.querySelector('[part="toolbar"]');
    const ownToolbar = this.querySelector(':scope > [slot="toolbar"]'); // Only the author's own toolbar is drawn here; without one the part
    // takes no room (VF-3).

    if (toolbar) toolbar.hidden = !ownToolbar || !this.renders("toolbar") || this._queryRefused === true;
    const pageRow = this.shadowRoot.querySelector('slot[name="pagination"]'); // A tree has no pages: a level that is long ends in Show more, and the
    // host gives no total for the page row to count. Nor is there a page
    // row before the first answer or when there is no list to page: it
    // said «Всего: 10» over a loading, failed or refused list (docs trial 4).
    // A board has none either: each lane has its own «Показать ещё» (C304).

    const nothingToCount = !this._answered || this._queryRefused || ["error", "no-access"].includes(this.getAttribute("data-state"));
    if (pageRow) pageRow.hidden = !this.renders("pagination") || this.treeMode === "tree" || this.layoutKind === "board" || this.layoutKind === "calendar" || nothingToCount;

    if (!this.capHidesRows) {
      if (this._showAll?.isConnected) this._showAll.remove();
      this._showAll = null;
    } else {
      const band = this.showAllBand;
      let button = band.querySelector("[data-show-all]");

      if (!button) {
        button = document.createElement("sf-button");
        button.setAttribute("data-show-all", "");
        button.setAttribute("appearance", "ghost");
        if (this.controlSize) button.setAttribute("size", this.controlSize);
        band.append(button);
      }

      button.setAttribute("text", (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "showAll", this));
      let count = band.querySelector("[data-show-count]");

      if (!count) {
        count = document.createElement("span");
        count.setAttribute("data-show-count", "");
        band.append(count);
      } // «N of M» only when the host has already said M. A count fetched to
      // decide what a link says would spend the host's query on this
      // element's own layout.


      count.textContent = this.countKnown ? (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "ofTotal", this).replace("{shown}", String(this.cappedRecords.length)).replace("{total}", this._shownTotal(this.total)) : "";
    }
  }

  saveView({
    key,
    label,
    level = "personal",
    revision,
    roles,
    layout,
    settings
  } = {}, {
    words = null,
    from = null,
    taken = [],
    opens = false,
    opened = null
  } = {}) {
    if (!key || !label) throw new TypeError("Saved view needs key and label");
    if (!["personal", "shared"].includes(level)) throw new TypeError("Only personal and shared views can be written"); // Shared views came with port 1.1.0 and stay in every later edition: the
    // test was for 1.1.0 exactly, so 1.2.0 onwards refused them.

    const [major, minor] = String(this.hostPort?.version ?? "0.0.0").split(".").map(Number);

    if (level === "shared" && !(major > 1 || major === 1 && minor >= 1)) {
      return Promise.resolve({
        answer: "unavailable",
        reason: "saved-view-levels-require-port-1.1.0"
      });
    } // A view keeps how to show, never what (owner decision C414,
    // view-config 1.1.0): the query it is saved with has no conditions,
    // no saved filter, no search and no page -- the order and the page
    // size stay. A saved filter is its own object (filter.save).
    // What the host holds of the view and the screen does not show goes back
    // as it is: its roles, the other fields of its layout and its query.
    // Left out, they were written over with nothing.
    // from: the view this one is made beside of, while the host lists none under the key.


    const held = this.savedViews.find(view => String(view?.key) === String(key)) ?? from;
    const how = { ...copy(held?.query ?? {}),
      ...copy(this.query ?? {})
    }; // A view that did not open is not on screen: the columns there are
    // another view's, so it is written with its own, or with none.

    if (layout === undefined && String(key) === this._awaitedView) {
      layout = held?.layout ?? {};
    }

    for (const key of ["filters", "filters_chosen", "saved_filter", "search", "page"]) delete how[key]; // Under another view than the open one: not with the name of the open one in it.


    if (opens && how.view) how.view = { ...how.view,
      id: key
    };
    const sent = {
      key,
      label,
      revision,
      query: how,
      roles: copy(roles ?? held?.roles ?? {}),
      // Under another view than the open one, the columns as the table shows them:
      // a host need not bring the person's changes back in the columns it lists.
      layout: opens ? { ...copy(layout ?? held?.layout ?? {}),
        columns: this._shownColumns()
      } : copy(layout ?? { ...(held?.layout && typeof held.layout === "object" ? held.layout : {}),
        columns: this.columns
      }),
      // With the layout switch the view's list or table rides with it (C31).
      settings: copy(settings ?? { ...(this.columnSettings ?? {}),
        ...(this.table?.hasLayoutSwitch && this.table.chosenLayout ? {
          layout: this.table.chosenLayout
        } : {})
      }),
      ...(level === "shared" ? {
        target: "shared"
      } : {})
    }; // The person has this very view already: it is opened, nothing is written.

    const same = taken.find(one => this._sameSaved(one, sent));
    const writing = same ? Promise.resolve({
      answer: "applied",
      key: same.key,
      data: {
        saved_views: this.savedViews
      }
    }) : this._raise(level === "shared" ? "view.save_shared" : "view.save", sent, {
      words,
      reads: !opens
    });
    if (!opens) return writing;
    const asked = from ? String(from.key) : null;
    if (asked !== null) this._besideAsked.add(asked); // What the person changes of the columns from here on is the new view's: it waits.

    const scope = this._columnScope;
    scope.saving = (scope.saving ?? 0) + 1;
    return this._openSaved(writing, {
      from,
      sent,
      opened
    }).finally(() => {
      this._besideAsked.delete(asked);

      if (scope.saving) scope.saving -= 1;
      if (!scope.saving) this._sendHeldColumns(scope);
    });
  }

  _shownColumns() {
    const settings = this.table?.getColumnSettings?.() ?? {};
    return copy(this.columns).map(column => ({ ...column,
      ...copy(settings[column.key] ?? {})
    }));
  } // Where a view for everyone, or a system one, is saved as the person's own: always
  // a new view, never over another of theirs. Its name taken, it goes with the first
  // number free. The key stays the same until the host lists the view. taken: their
  // views under the names before it, one of which may be this very view (_sameSaved).


  _ownBeside(view) {
    this._ownKeys ??= new Map();
    const from = String(view.key);
    if (!this._ownKeys.has(from)) this._ownKeys.set(from, `view-${Date.now().toString(36)}-${this._ownKeys.size + 1}`);

    const key = this._ownKeys.get(from);

    const own = this.savedViews.filter(one => ["personal", ""].includes((0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.viewLevel)(one)) && ![from, key].includes(String(one?.key)));
    return {
      key,
      ...(0,_view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14__.freeViewName)((0,_view_common_view_names_js__WEBPACK_IMPORTED_MODULE_14__.viewName)(view), own)
    };
  } // Whether a view the host lists is the one about to be written: its query but the
  // page and what names the view, the roles, the settings, the columns and the rest of
  // the layout. One that keeps a condition, a search or the archived records is another:
  // View writes none of them. A host may keep less of a column than it is sent; whatever
  // is not known to be the same, a key unknown here with anything in it too, is another.


  _sameSaved(view, sent) {
    // Empty and absent are one.
    const holds = value => value != null && value !== "" && !(typeof value === "object" && !Object.keys(value).length);

    const rest = (object, known) => Object.entries(object ?? {}).filter(([name, value]) => !known.includes(name) && holds(value)).sort();

    if (rest(view, VIEW_KEYS).length || rest(view.data, ["template_default", "template_save_for_all"]).length) return false;

    const query = ({
      query,
      layout
    }) => canonical([(0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.orderOf)(query?.sort), Number(query?.per_page) || 0, rest(query, ["sort", "per_page", "page", "view", "filters_chosen"]), rest(layout, ["columns"])]);

    const kept = ({
      roles,
      settings
    }) => canonical([Object.entries(roles ?? {}).sort(), { ...settings,
      filter_fields: [...(settings?.filter_fields ?? [])].sort()
    }]);

    const [mine, now] = [view, sent].map(({
      layout
    }) => Array.isArray(layout?.columns) ? layout.columns.map(projectColumn) : null);
    if (query(view) !== query(sent) || kept(view) !== kept(sent) || !mine || !now || mine.length !== now.length) return false;
    return mine.every((column, at) => column?.key === now[at]?.key && Object.entries(column).every(([name, value]) => canonical(value ?? null) === canonical(now[at][name] ?? null)) && COLUMN_LOOK.every(name => (now[at][name] ?? null) === null || Object.hasOwn(column, name)));
  } // The screen was saved under another view than the open one: that view is the
  // open one from then on (desk, 2026-12-31: the screen stayed on the view it was
  // made from, and a reload brought its old look back). It is what is on screen,
  // so nothing is drawn or read anew: the rows, the scroll and the marks stay.
  // The list of views is read without the rows, and the host is told what is
  // open. Not saved, not listed by the host, not opened by it, or another view
  // asked for meanwhile: the list stays where it is, with what is changed in it.


  async _openSaved(writing, {
    from,
    sent,
    opened
  }) {
    const {
      epoch
    } = this;
    const turn = this._viewTurn;

    const here = () => this.isConnected && epoch === this.epoch && !this._rowsLeft && turn === this._viewTurn;

    const held = key => this.savedViews.find(one => String(one?.key) === String(key));

    const answer = await writing; // The host has a view there that this list does not: the next press makes another.

    if (from && answer?.answer === "conflict") this._ownKeys?.delete(String(from.key));
    if (answer?.answer !== "applied" || !this.isConnected || epoch !== this.epoch) return answer;
    const listed = Array.isArray(answer.data?.saved_views) || (await this._readLists(true)); // The host may keep the view under a key of its own, and says which.

    const named = answer.key ?? answer.data?.key;
    const key = named ?? sent.key; // A host that lists its views with the first answer alone: as it was sent.

    if (named != null && listed === false && !held(key)) {
      const {
        target,
        ...view
      } = copy(sent);
      this.savedViews = [...this.savedViews, { ...view,
        key,
        level: target ?? "personal",
        revision: answer.revision ?? answer.data?.revision
      }];
    }

    if (from && held(key)) this._ownKeys?.delete(String(from.key));
    if (!here() || !held(key)) return answer;
    const told = await this._tellOpen(key);
    const view = held(key);
    if (!told || !here() || !view) return answer;

    this._openAsShown(view, sent, told);

    opened?.();

    this._writeHistory();

    this._head?.render?.();
    return answer;
  } // view.open for a view that is on screen already: of the answer only the
  // columns' settings are taken. null, it is not opened.


  async _tellOpen(key) {
    if (!this.hostOffers("saved-views")) return {};

    while (this._columnScope.next || this._columnScope.reading) await this._columnScope.idle;

    try {
      const answer = await this.hostPort.raise("view.open", {
        key
      }, {
        signal: this._controller?.signal
      });
      return answer?.answer === "applied" ? answer.data ?? {} : null;
    } catch {
      return null;
    }
  }

  _openAsShown(view, sent, {
    column_settings: settings
  }) {
    const key = String(view.key);

    const was = this._markKey(); // Named in the query where the list names its view there; the table's own picker does not.


    if (this.listHead || viewId(this.query) !== "") this.query = { ...this.query,
      view: {
        type: this.layoutKind,
        ...this.query.view,
        id: view.key
      }
    };
    if (this._choiceKey === was) this._renameChoice(was, this._markKey());
    this._givenView = this._unnamedView = key;
    this._openedLook = (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.openedLook)(view);
    this._placeBefore = null;

    this._placeWritten(sent.query);

    const {
      held
    } = this._columnScope;
    this._columnScope.held = null;
    this._columnScope = {
      writes: 0,
      sending: false,
      next: null,
      idle: null
    };

    this._takeColumnSettings(settings); // Changed since the press: over the columns of the new view, and written there.


    const own = held && settings ? this.table?._overHostColumns?.(this._columnLayer, held.columnSettings) : null;
    if (own) this._columnLayerGiven = this.table;

    this._giveColumnLayer(this.table);

    if (held) held.answer(this._saveOwnColumns(own ?? held.columnSettings, held.options));

    this._keepOpened(key);

    this._shownView = key;
    const {
      table
    } = this;

    if (table && !this.listHead) {
      // The table keeps the fields and the conditions on screen with the view chosen in it.
      const shown = {
        tags: table.getCurrentFilterTags?.(),
        values: table.getCurrentFilterValues?.()
      };
      table._sfViewTemplates = canonical(this.savedViews);
      table.setTemplates?.(Object.fromEntries(this.savedViews.map(one => [one.key, one])));

      this._syncTableView();

      if (shown.tags) table.set(state => ({
        filter: table.patchFilterTemplateData(state.filter ?? {}, shown)
      }));
    } // A read of the list on its way names the view before: asked again under this one.


    if (this.pending !== null) this._byItself(() => this.refresh(this._queryReason));
  } // Pressed again while the save was on its way: still to save.


  _placeWritten({
    sort,
    per_page: size
  } = {}) {
    if (sort && canonical((0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.orderOf)(sort)) !== canonical((0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.orderOf)(this.query.sort))) this._notePlace({
      sort
    }, {
      sort,
      per_page: size
    });
    if (size && Number(size) !== Number(this.query.per_page)) this._notePlace({
      per_page: size
    }, {
      sort,
      per_page: size
    });
  } // A new name for a saved view: it goes back as the host holds it. What the
  // host did not list is left out, not filled in from the screen.


  _renameView(stored, label, level) {
    if (!label) throw new TypeError("Saved view needs key and label");
    if (!["personal", "shared"].includes(level)) throw new TypeError("Only personal and shared views can be written");
    const {
      key,
      revision,
      query,
      roles,
      layout,
      settings
    } = stored;
    const own = Object.fromEntries(Object.entries({
      query,
      roles,
      layout,
      settings
    }).filter(([, value]) => value != null));
    return this._raise(level === "shared" ? "view.save_shared" : "view.save", {
      key,
      label,
      revision,
      ...copy(own),
      ...(level === "shared" ? {
        target: "shared"
      } : {})
    });
  } // «Сохранить для всех» of the table's window «Сохранить»: by the right and the
  // capability the list's head asks for (ListHead sharesViews). Without a head
  // nothing has asked the host for the rights: once per port, and only of a
  // host that declares the write. Until it answers the tick is not there.


  _tableSharesViews() {
    const port = this.hostPort;
    if (this.listHead || !port || !this.hostOffers("shared-saved-views")) return false;

    if (this._rightsPort !== port) {
      this._rightsPort = port;
      this._rights = null;

      this._readRights(port);
    }

    return Boolean(this._rights?.shared_settings || this._rights?.share_views);
  } // The host said that the person may not write a view for everyone, or
  // declares no such write. Not said, it is asked and answers itself.


  _sharesRefused() {
    if (this.listHead) return !this._head?.sharesViews;
    return !this._tableSharesViews() && !(this.hostOffers("shared-saved-views") && this._rights === null);
  }

  async _readRights(port) {
    try {
      const described = typeof port.describe === "function" ? await port.describe() : port.describe;
      if (this._rightsPort !== port) return;
      this._rights = copy(described?.permissions ?? null);
      this.table?._setSharesViews?.(this._tableSharesViews());
    } catch (error) {
      globalThis.console?.warn?.(`sf-view: the host's describe() failed; a view is saved for the person alone (${error?.message ?? error}).`);
    }
  } // What the table's «template-save» asks for. A press on «Сохранить» writes
  // the screen. The other saves do not (`changed`): Apply on the templates
  // tab changes the choice, the order, the pin and the default mark, which
  // view.save carries no field for, so nothing is written; a new name goes
  // with what the host holds of the view. Choosing view B wrote the screen
  // over both A and B (2026-12-26).


  _saveTemplates(templates, changed, table = null) {
    if (changed === "marks") return Promise.resolve([]);
    return Promise.all(templates.map(view => {
      const label = view.label ?? view.name ?? view.key;
      const form = changed === "form";
      const named = (0,_js_head_js__WEBPACK_IMPORTED_MODULE_24__.viewLevel)(view) || "personal";
      const level = form ? view.data?.template_save_for_all ? "shared" : "personal" : named === "system" ? "personal" : named;
      const key = String(view.key);
      const stored = this.savedViews.find(one => String(one?.key) === key);
      if (changed === "name" && stored) return this._renameView(stored, label, level); // Its opening is not answered yet: the screen is another view's.

      if (stored && this._tableOpening === key) {
        this._unsavedPress = true;
        return null;
      } // A system view is never written, a shared one not without the right:
      // the person's own beside it, with what the host holds of it.


      if (!form && (named === "system" || named === "shared" && this._sharesRefused())) {
        // Pressed again while the first is on its way: what was changed since waits.
        const unsaved = () => this.table?.set?.({
          filterDataDirty: true
        });

        if (this._besideAsked.has(key)) return void unsaved();

        const {
          key: own,
          label: name,
          taken
        } = this._ownBeside(view);

        const held = stored ?? view;
        const fields = view.settings?.filter_fields;
        let moved = false;
        const turn = this._viewTurn;
        return this.saveView({
          key: own,
          label: name,
          level: "personal",
          roles: held.roles,
          layout: view.layout,
          settings: { ...held.settings,
            ...(fields ? {
              filter_fields: fields
            } : {})
          }
        }, {
          from: held,
          taken,
          opens: true,
          opened: () => {
            moved = true;
          }
        }).then(answer => {
          if (!moved && turn === this._viewTurn) unsaved();
          return answer;
        });
      }

      const revision = this._savedRevision(view, stored, form);

      const opens = form && key !== (this._openedLook?.key ?? this._givenView); // Saved by the window under another view: what is changed after the press alone is still to save.

      const dirty = opens && table?.state?.filterDataDirty === true;
      let moved = false;
      if (dirty) table.set({
        filterDataDirty: false
      });
      const saving = this.saveView({
        key: view.key,
        label,
        revision,
        level,
        roles: view.roles,
        layout: view.layout,
        // The form knows the fields of the filter; the rest of what the
        // host keeps with the view goes back as it is, as «Сохранить» sends it.
        settings: form && stored?.settings ? { ...copy(stored.settings),
          ...view.settings
        } : view.settings
      }, form ? {
        words: this._formWords(label, key, revision, table),
        taken: table?._saveForm?.taken?.map(one => this.savedViews.find(({
          key: own
        }) => String(own) === String(one.key))).filter(Boolean),
        opens,
        opened: () => {
          moved = true;
        }
      } : {});
      return dirty ? saving.finally(() => {
        if (!moved && this.table === table) table.set({
          filterDataDirty: true
        });
      }) : saving;
    }));
  } // A view there goes over the revision it was opened at, not one the list
  // brought since; one not on screen, over the one listed. After a conflict
  // that is the one the person was told of: the open view keeps it
  // (_noteViewWritten), the form names it (view.revision). The form knows a new
  // name alone, which has none.


  _savedRevision(view, stored, form) {
    if (form && stored && Object.hasOwn(view, "revision")) return view.revision ?? undefined;
    if (!stored) return form ? undefined : view.revision;
    const opened = this._openedLook?.key === String(view.key) ? this._openedLook : null;
    return (opened ? opened.revision : stored.revision) ?? undefined;
  } // What the form says of a view another person changed: which one, and what
  // the next press does. Only where the answer shows that: the conflict is over
  // the revision and names another than was sent, or says so by its reason. A
  // view gone since, or a form closed meanwhile, has nothing to press again.


  _formWords(name, key, sent, table) {
    const form = table?._saveForm;
    return answer => {
      const reason = String(answer.reason ?? "");
      if (!form || table._saveForm !== form || answer.answer !== "conflict" || !["", "stale-revision", "changed-elsewhere"].includes(reason)) return "";
      const views = answer.data?.saved_views;
      const listed = Array.isArray(views) ? views.find(one => String(one?.key) === key) : null;
      const now = answer.current_revision ?? answer.data?.current_revision ?? listed?.revision ?? null;
      if (Array.isArray(views) && !listed) return "";
      if (now === null ? !reason : sent === undefined || String(now) === String(sent)) return "";
      return (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "noticeViewChanged", this).replace("{apply}", () => table.text("applyText")).replace("{name}", () => name);
    };
  } // What the form waits for: whether it is saved, and after a conflict the
  // revision the host holds now, once the list of views has it.


  async _formAnswer(view, saving) {
    const [answer] = await saving;
    if (answer?.answer !== "conflict") return {
      saved: answer?.answer === "applied"
    }; // The list just read, else what the host named. A host that gives neither
    // leaves no revision to go over: told, the person may save without one.
    // A read that failed is made again by the next press.

    const read = Array.isArray(answer.data?.saved_views) || (await this._listsRead);
    const held = this.savedViews.find(one => String(one?.key) === String(view.key))?.revision;
    const named = answer.current_revision ?? answer.data?.current_revision;
    return {
      key: String(view.key),
      revision: read === true ? held : named ?? (read === false ? undefined : held)
    };
  } // The view chosen in the table's picker. Until the host opens it the rows,
  // the order and the columns are those of the view left; not opened, the
  // picker goes back to that one, and «Сохранить» writes into it.


  async _openTemplate(detail) {
    const key = String(detail.key ?? "");

    this._leaveSettings();

    if (this._tableOpening == null) this._shownView ??= this.table?._leftTemplateKey ?? null;
    this._tableOpening = key;

    this._keepView(detail.key);

    const answer = await this._raise("view.open", detail);
    if (this._tableOpening !== key) return answer;
    this._tableOpening = null;
    const pressed = this._unsavedPress;
    this._unsavedPress = false;

    this._syncTableView();

    if (pressed && answer && answer.answer !== "applied") this.table?.set?.({
      filterDataDirty: true
    });
    if (answer?.answer === "applied") this.table?._takeOffFields?.();
    return answer;
  }

  deleteView(key) {
    this._forgetView(key);

    return this._raise("view.delete", {
      key
    });
  } // The settings changed in the list head and not saved belong to the view
  // being left, whoever opens another: the head's menu, the table's picker, a
  // page (openView, a query that names a view). They are dropped as the menu
  // does it (ListHead _dropPending); kept, they were laid over the view
  // opened and written into it with its next change (desk D4b, 2026-12-27).


  _leaveSettings() {
    if (this._head?._dropPending?.()) this._head.render?.();
  } // The same where the view is asked for by the query: only another one.


  _leaveSettingsFor(query) {
    const key = viewId(query);
    const open = this._head?.currentView?.key;
    if (key !== "" && open != null && key !== String(open)) this._leaveSettings();
  } // Which view was opened, so its own settings can be put back when the
  // answer arrives: the fields the filter was showing are saved with it.
  // Where the host keeps the person's layer (port 1.16.0) the view opened
  // goes to it (preferences.save {view}), so the next visit opens it again;
  // the browser keeps it too (_keepView), for a host with no such layer.


  openView(key) {
    // A view of the list left: nothing of it is opened or kept (_raise says so).
    if (this._rowsLeft && this._viewOfList(key)) return this._raise("view.open", {
      key
    });

    this._leaveSettings();

    this._openedView = key;

    this._keepOpened(key); // The kept view opened on load is not the person's press: a host
    // that will not open it is not reported to them (_openKeptView, R5).


    const quiet = this._keptOpening != null && String(this._keptOpening) === String(key);
    this._keptOpening = null;
    this._viewOpening = this._raise("view.open", {
      key
    }, {
      quiet
    });
    return this._viewOpening;
  }

  _keepOpened(key) {
    this._keepView(key);

    if (this.personalLayer && key != null && String(this._personalLayer.view ?? "") !== String(key)) {
      this._savePersonal({
        view: String(key)
      });
    }
  } // The view the person opened last, kept for this list (view round 33,
  // owner 2026-12-04: after a reload the list opens the view the person
  // worked with, not the default one; per person and per list). It is one
  // more field, lastView, of what the list already keeps under
  // preferences-key (SF.Preferences: this browser, and the person's own
  // store where the host plugs one in), beside the sort and the page size;
  // no key, nothing kept. The field `view` there is the table's own look
  // (sf-view-table tableView: density, lines), an object, and is not
  // touched (R1). A host with the person's layer (port 1.16.0) keeps the
  // view there as well and its answer is the one read on load.


  _keepView(key) {
    const kept = this.preferencesKey;
    if (!kept || key == null || key === "") return;

    const stored = this._storedPreferences(kept);

    if (stored.lastView === String(key)) return;
    preferences()?.write(kept, { ...stored,
      v: 1,
      lastView: String(key)
    });
  } // A view deleted is no longer the one to open next time.


  _forgetView(key) {
    const kept = this.preferencesKey;
    if (!kept || key == null) return;

    const stored = this._storedPreferences(kept);

    if (stored.lastView !== String(key)) return;
    const {
      lastView: gone,
      ...rest
    } = stored;
    preferences()?.write(kept, rest);
  } // On load: the view the person opened last opens, once, when a connected
  // port has answered the host's views. Where the host keeps the person's
  // layer (port 1.16.0) the layer says which, never the browser (the
  // browser may be another person's); any other host, the browser's own
  // copy (lastView). Before the port is connected nothing can be opened: a
  // page that prints its first answer draws it, and the kept view opens
  // when the port answers, whether its rows are the printed ones or not
  // (R2, R3). Answers whether a view was opened.


  _openLastView() {
    if (this._lastViewDone || !this.hostPort || !this._viewsArrived) return false;
    let layer = null;

    if (this._personalOffered()) {
      // The layer is still to come (a later answer).
      if (!this._personalLayer) return false;
      layer = this._personalLayer;
    } else {
      const kept = this._storedPreferences(this.preferencesKey).lastView;

      if (typeof kept === "string" && kept !== "") layer = {
        view: kept
      };
    }

    this._lastViewDone = true;
    return layer ? this._openKeptView(layer) : false;
  } // The kept view the host lists but will not open (refused, or the call
  // failed) ends like a view no longer listed (R5): the list stays on the
  // view it showed, named as such, nothing is said, and the view is no
  // longer kept, so the next load does not try it again.


  _dropKeptView(key, before) {
    this._openedView = null;

    this._forgetView(key);

    if (this.personalLayer && String(this._personalLayer.view ?? "") === String(key)) this._savePersonal({
      view: null
    });
    const {
      filters_chosen: chosen,
      view: named,
      ...rest
    } = this.query;
    this.query = { ...rest,
      ...(before.query.filters_chosen !== undefined ? {
        filters_chosen: copy(before.query.filters_chosen)
      } : {}),
      ...(before.query.view !== undefined ? {
        view: copy(before.query.view)
      } : {})
    };
    if (before.kind !== this.layoutKind) this._byItself(() => this.switchLayout?.(before.kind));
    this._head?.render?.();
  } // R19 (VL-115, view round 24): the open view's own display kind. A view
  // the host hands with a stored layout («Канбан» saved) opens in it the
  // first time the saved views arrive -- the list opened as a table and
  // read the view as changed after a reload. Only where the page wrote no
  // layout of its own and nobody chose a kind yet; a later choice (the
  // person's, a kept view, the page's switch) is never undone. The kind
  // the query names is not such a choice: the first draw writes the drawn
  // kind into it (V5) and the host's echo repeats it, so a choice is the
  // flag _kindChosen, set only by a switch, the page's printed query and
  // a query patch naming a kind (round 24 integration, R19-save-kind).
  // Under a list head it waits for the port: before it the head knows no
  // kinds but the table, and a printed answer's view was given up for good.


  _openStoredLayout() {
    if (this._storedLayoutDone || this._head && !this.hostPort) return;
    this._storedLayoutDone = true;
    if (this._pageLayout != null && this._pageLayout !== "") return;
    if (this._kindChosen) return;
    const views = Array.isArray(this.savedViews) ? this.savedViews : [];
    const id = this.query.view?.id;
    const view = (id != null && id !== "" ? views.find(one => String(one?.key) === String(id)) : null) ?? views.find(one => one?.default === true || one?.is_default === true) ?? views[0];
    const layout = view?.settings?.layout ?? view?.layout;
    if (typeof layout !== "string" || !layout || layout === this.layoutKind) return; // After the rest of this answer is read and the host's description
    // (the layouts the view may open in) is in, asked for here when nothing
    // drew the head since the port came.

    const opening = Promise.resolve().then(() => this._head?.describe(this.hostPort)).catch(() => {}).then(() => {
      if (!this.isConnected || this._kindChosen || layout === this.layoutKind) return;
      const kinds = this._head?.kinds;
      if (Array.isArray(kinds) && kinds.length && !kinds.includes(layout)) return;
      if (!this.canDrawLayout(layout)) return;
      this.setAttribute("data-display", layout);
      this.query = { ...this.query,
        view: {
          id: view.key ?? null,
          type: layout
        }
      };
      this._storedSwitch = true;

      try {
        this._byItself(() => this.switchLayout(layout));
      } finally {
        this._storedSwitch = false;
      } // The skeleton still up takes the stored kind's shape.


      this._reshapeFirstPaint();
    }); // View round 26 (r25 acceptance O2): the first paint waits for the
    // stored kind. The skeleton went at the first answer, the table's
    // place showed the kind's own loading skeleton, and the board drew
    // above it for a frame before it went: CLS 0.15-0.30 on every cold
    // load of a list whose default view is a board. Held here, the first
    // paint ends once, on the stored kind (_dropFirstPaint waits for the
    // board's lanes, BD-2), as the table's does.

    if (this.getAttribute("data-sf-awaiting") === null) return;
    const held = opening.catch(() => {}).then(() => {
      if (this._storedLayoutWait === held) this._storedLayoutWait = null; // The switch's own query, if one went, ends the first paint when
      // it answers; else the answer already in does now.

      if (this.isConnected && this._dataState && this._dataState !== "loading") this._endFirstPaint();
    });
    this._storedLayoutWait = held;
  } // The first-paint skeleton drawn again for the kind now on screen.


  _reshapeFirstPaint() {
    if (this.getAttribute("data-sf-awaiting") === null) return;
    const skeleton = this.querySelector?.(':scope > .sf-data-view-skeleton[slot="first-paint"]');
    if (skeleton) skeleton.innerHTML = this._firstPaintMarkup(skeleton);
  } // The view the person opened last, from their layer (port 1.16.0
  // data.preferences.view) or, where the host keeps none, from the browser
  // (_openLastView): opened on load as if they had chosen it in the
  // views menu, when the host lists it and the list is not already showing
  // it. A view the host no longer lists (deleted, no longer permitted) is
  // not opened and nothing is said: the default view stays; the same for a
  // view it lists but will not open (_dropKeptView). The person's view
  // wins over a view the page names itself (the printed query, the
  // declared port's first query, a query asked before the first answer):
  // owner decision C464, as since 1.27.0. The layer's page size rides with
  // it. Answers whether a view was opened.


  _openKeptView(layer) {
    const key = typeof layer.view === "string" && layer.view !== "" ? layer.view : null;
    if (key === null) return false; // Opened by view.open where the host offers saved-views, else by the
    // query alone, which the list head asks (round 26, O1).

    const offered = this.hostOffers("saved-views");
    if (!offered && typeof this._head?._openSavedView !== "function") return false;
    const views = Array.isArray(this.savedViews) ? this.savedViews : [];
    if (!views.some(view => String(view?.key) === key)) return false;
    const size = layer.page_size;
    const sized = Number.isInteger(size) && size > 0; // After the rest of this answer (its echo writes the query) is read,
    // and after the host's description (the layouts the view may open in).

    const opening = Promise.resolve().then(() => this._head?.described).catch(() => {}).then(() => {
      if (!this.isConnected || !this.hostPort) return;
      const shown = this.query.view?.id;
      const fallback = views.find(view => view?.default === true || view?.is_default === true) ?? views[0];
      const showing = shown != null && shown !== "" ? String(shown) === key : String(fallback?.key) === key;

      if (sized && size !== Number(this.query.per_page)) {
        this._pageSizeDeclared = true; // The list already shows the view: only the size is asked again.

        if (showing) return this._byItself(() => this.changeQuery({
          per_page: size,
          page: 1
        }, "page-size-change"));
        this.query = { ...this.query,
          per_page: size,
          page: 1
        };
      }

      if (showing) return;
      this._viewOpening = null;
      const before = {
        query: copy(this.query),
        kind: this.layoutKind
      }; // view.open for this key is asked quietly (openView).

      this._keptOpening = offered ? key : null;
      if (typeof this._head?._openSavedView === "function") this._byItself(() => this._head._openSavedView(key));else if (offered) this.openView(key);
      this._keptOpening = null; // The view's own answer (view.open; the head's query where the
      // host has no view.open puts the list in loading by itself).

      return this._viewOpening?.then(answer => {
        if (answer && answer.answer !== "applied" && this.isConnected) this._dropKeptView(key, before);else if (this.isConnected) this._askHistoryAgain();
        return answer;
      });
    }); // The first paint waits for the kept view, as it does for a stored
    // kind (_openStoredLayout): the skeleton goes once, on the view the
    // person opened last, never on the default one for a frame first.

    if (this.getAttribute("data-sf-awaiting") === null) return true;
    const held = opening.catch(() => {}).then(() => {
      if (this._keptViewWait === held) this._keptViewWait = null;
      if (this.isConnected && this._dataState && this._dataState !== "loading") this._endFirstPaint();
    });
    this._keptViewWait = held;
    return true;
  } // The part of a saved view that belongs to the table rather than to the
  // query: which filter fields it was showing.


  _restoreOpenedView() {
    const key = this._openedView;
    if (!key) return this;
    const view = this.savedViews.find(candidate => candidate?.key === key);
    if (!view) return this;
    this._openedView = null;
    const fields = view.settings?.filter_fields;

    if (Array.isArray(fields)) {
      this.table?.setActiveFilterFields?.(fields.filter(item => typeof item === "string"));
    } // The list or the table it was saved as (C31), for this person now.


    const layout = view.settings?.layout;

    if ((layout === "list" || layout === "table") && this.table?.hasLayoutSwitch) {
      this.table.setLayoutChoice?.(layout, {
        emit: false
      });
    }

    return this;
  } // The settings of the list of resources the view passes to its table
  // (C31). layout-switch only where the table draws its toolbar; a refused
  // list offers no switch either.


  _forwardListSettings(table, refused = false) {
    if (!table?.setAttribute) return;
    this._listForwarded ??= new Set();

    for (const name of LIST_ATTRIBUTES) {
      if (name === "layout" || name === "list-roles") continue;
      let value = this.getAttribute(name);
      if (name === "layout-switch" && value !== null && (value === "false" || refused || !this.renders("toolbar"))) value = null;

      if (value === null) {
        if (this._listForwarded.delete(name)) table.removeAttribute(name);
        continue;
      }

      table.setAttribute(name, value);

      this._listForwarded.add(name);
    }
  } // The columns with their places in a list row (columns[].list, C31):
  // the host's own -- simai.dataview-port 1.15.0 carries columns[].list,
  // passed on as the port sent it -- else what list-roles on the view names
  // ("state:status, name:title, domain:supporting, ssl:fact"). list-roles
  // is a dated alias of the port field until 2027-01-01 (aliases.json),
  // noted in SF.deprecations once per view.


  _listColumns(columns = []) {
    const written = String(this.getAttribute("list-roles") ?? "").trim();
    if (!written) return columns;

    if (!this._listRolesNoted) {
      this._listRolesNoted = true;
      (0,_core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7__.noteDeprecated)({
        component: "sf-view",
        tag: "sf-view",
        kind: "attribute",
        attribute: "list-roles",
        from: "list-roles",
        to: "columns[].list",
        since: "2026-11-10",
        remove_after: "2027-01-01"
      });
    }

    const roles = new Map(written.split(/[\s,]+/u).filter(Boolean).map(pair => pair.split(":").map(part => part.trim())));

    if (this._listRolesKey !== written || this._listRolesFrom !== columns) {
      this._listRolesKey = written;
      this._listRolesFrom = columns;
      this._listRolesColumns = columns.map(column => column?.list || !roles.has(column?.key) ? column : { ...column,
        list: roles.get(column.key)
      });
    }

    return this._listRolesColumns;
  } // Whether the host keeps this person's columns: it offers to
  // (personal-column-settings) and has sent column_settings.


  get _hostKeepsColumns() {
    return this._columnLayer !== null && this.hostOffers("personal-column-settings");
  } // The columns of an answer, or the answer without them where they are not
  // of the view that is open: a save answered after another view opened, or
  // a list read before a change of the columns that has been sent since.


  _ownColumns(intent, data, scope, writes) {
    if (intent === "view.open") {
      // Another view, so other columns and another revision. The port
      // lists column_settings in the answer to view.open: without them
      // the view has no layer the host names, and the one of the view
      // left is not its own.
      this._columnScope = {
        writes: 0,
        sending: false,
        next: null,
        idle: null
      };
      if (this._hostKeepsColumns && !data?.column_settings) this._takeColumnSettings({});
      return data;
    }

    if (!data || !this._hostKeepsColumns || !data.column_settings && !data.columns) return data;
    const left = scope !== this._columnScope;
    const save = intent === "settings.save_personal" || intent === "settings.save_shared";
    if (!left && (intent === "settings.save_personal" || !scope.sending && scope.writes === writes)) return data;
    const {
      column_settings: settings,
      columns,
      ...rest
    } = data; // The view was left and opened again meanwhile, and read before this
    // save: the list is read once more.

    const [saved, open] = [settings?.target, this.columnSettings?.target];
    if (left && save && saved && open && saved.kind === open.kind && (saved.key ?? null) === (open.key ?? null) && saved.revision !== open.revision) this.refresh("settings-late"); // The columns a list came with are drawn under the person's change.

    return columns && !(left && save) ? { ...rest,
      columns
    } : rest;
  } // An answer's column_settings. The personal layer in it is the whole of
  // what the person set in the view that is open; an empty object (PHP sends
  // an empty list) says there is none. Not sent: nothing is said, the layer
  // stays -- the port names them in no answer to query.change or to a save.


  _takeColumnSettings(settings) {
    if (!settings) return;
    const before = this.columnSettings?.target;
    this.columnSettings = copy(settings); // The revision is told: a conflict from here on is somebody else's change.

    this._columnScope.bare = null;
    const layers = settings.layers; // Of another shape than the port's: taken as before, no layer read.

    if (typeof settings !== "object" || !layers && Object.keys(settings).length) return;
    const target = settings.target;

    if (before && target && (before.kind !== target.kind || (before.key ?? null) !== (target.key ?? null))) {
      this._columnScope = {
        writes: 0,
        sending: false,
        next: null,
        idle: null
      };
    } // A newer change of the person's waits to be saved: it stays on screen.


    if (this._columnScope.next || this._columnScope.held) return; // A layer named without its columns (the port requires them) says nothing of them.

    if (layers?.personal && !layers.personal.columns) return;
    const columns = layers?.personal?.columns;
    this._columnLayer = columns && typeof columns === "object" && !Array.isArray(columns) ? copy(columns) : {};
    this._columnLayerGiven = null;
  } // The layer goes to the table once per answer: what the person changes
  // after it is the table's.


  _giveColumnLayer(table) {
    if (!this._hostKeepsColumns || this._columnLayerGiven === table || typeof table?._takeHostColumns !== "function") return;
    this._columnLayerGiven = table;

    table._takeHostColumns(this._columnLayer);

    this._head?._showPendingColumns?.();
  } // One save of the person's columns at a time, each against the revision
  // the one before was answered with. A change made meanwhile waits; only
  // the newest does, each being the whole layer.


  _saveOwnColumns(columnSettings, options, queued = false) {
    const scope = this._columnScope; // The screen is on its way into another view (saveView): not written into this
    // one; it goes with the screen, or here when that view is not opened. One queued
    // before the press is this view's.

    if (scope.saving && !queued) {
      if (!scope.held) {
        const held = scope.held = {};
        held.answered = new Promise(resolve => {
          held.answer = resolve;
        });
      }

      Object.assign(scope.held, {
        columnSettings: copy(columnSettings),
        options
      });
      return scope.held.answered;
    }

    if (scope.sending) {
      const waiting = scope.next ?? {};

      if (!scope.next) {
        waiting.answered = new Promise(resolve => {
          waiting.answer = resolve;
        });
        scope.next = waiting;
        scope.idle = waiting.answered.catch(() => {});
      }

      Object.assign(waiting, {
        columnSettings: copy(columnSettings),
        options
      });
      return waiting.answered;
    }

    scope.sending = true;
    scope.writes += 1;

    const send = async () => {
      // The save before was answered «applied» alone, as the port
      // allows: the revision it made is not known here, and the conflict
      // may be this view's own doing. It is only when it names the next
      // revision and the very columns that save sent: then nothing of
      // anybody's is written over, and the change goes once more. The
      // number alone does not tell: a host may answer «applied» and make
      // no revision (the same columns again), and the next one is then
      // another tab's. Any other conflict is said, not written over.
      // So the list is read first (_readColumnsHeld), and only a host
      // whose list does not say comes to the test above.
      if (scope.bare && !scope.unsaid) {
        scope.reading = true;
        const stop = await this._readColumnsHeld(scope, options).finally(() => {
          scope.reading = false;
        });
        if (stop) return stop;
      }

      const {
        bare
      } = scope;

      const ours = answer => {
        if (!bare || answer?.answer !== "conflict") return false;
        const current = answer.current_revision ?? answer.data?.current_revision;
        const held = answer.columns ?? answer.data?.columns ?? answer.data?.column_settings?.layers?.personal?.columns;
        return Number.isInteger(bare.revision) && current === bare.revision + 1 && canonical(held) === canonical(bare.columns);
      };

      let answer = await this._sendColumnSettings(columnSettings, { ...options,
        quiet: options.quiet || ours
      });

      if (ours(answer)) {
        if (scope === this._columnScope) answer = await this._sendColumnSettings(columnSettings, options);else if (!options.quiet) this._showAnswer("settings.save_personal", answer);
      }

      if (answer?.answer === "conflict") scope.bare = null;

      if (answer?.answer === "applied") {
        scope.bare = answer.data?.column_settings ? null : {
          revision: this.columnSettings?.layers?.personal?.revision ?? this.columnSettings?.target?.revision,
          columns: copy(columnSettings)
        };
      }

      return answer;
    };

    const sent = send(); // Another view asked for during that read waits for this change (_raise).

    if (scope.reading) scope.idle = sent.catch(() => {});
    return sent.finally(() => {
      scope.sending = false;
      scope.writes += 1;
      const waiting = scope.next;
      scope.next = null;
      if (!waiting) return;
      if (scope === this._columnScope) return void waiting.answer(this._saveOwnColumns(waiting.columnSettings, waiting.options, true));
      waiting.answer(this._columnsLeft(scope));
    });
  }

  _sendHeldColumns(scope) {
    const {
      held
    } = scope;
    scope.saving = 0;
    scope.held = null;
    if (held) held.answer(scope === this._columnScope ? this._saveOwnColumns(held.columnSettings, held.options) : this._columnsLeft(scope));
  } // Changed after the other view was already asked for: that view's columns
  // are not written with this one's, and the person is told.


  _columnsLeft(scope) {
    const answer = {
      answer: "unavailable",
      reason: "view-changed"
    }; // Of a list that is gone: said without a word on the state of the new one.

    if (scope.gone) this.notify(this._noticeText(answer, {
      intent: "settings.save_personal"
    }), {
      kind: "error",
      code: answer.reason
    });else this._showAnswer("settings.save_personal", answer);
    return answer;
  } // What the host holds of the person's columns now, after a save answered
  // «applied» alone: the ordinary read of the list as it is on screen, of
  // which nothing but column_settings is taken -- no rows drawn, no loading
  // state, no window or focus touched. The columns that save sent: the next
  // one goes against the revision named here (null). Any others are somebody
  // else's change: a conflict, said as one, and drawn as one that names its
  // columns, the person's change over them (_overConflict). A read that is refused or fails says nothing and stops nothing:
  // the save goes as before it, by the rule above (_saveOwnColumns), and the
  // next change reads anew. A list that does not name the layer is not asked twice.


  async _readColumnsHeld(scope, {
    quiet = false
  } = {}) {
    const {
      bare
    } = scope;
    const asked = this.columnSettings?.target;
    let answer = null;

    try {
      answer = await this.hostPort.raise("query.change", this._forHost({
        sequence: this.sequence,
        query: this._layoutQuery(),
        reason: "settings-late"
      }), {
        signal: this._controller?.signal
      });
    } catch {// As a refused one.
    } // The view or the list was left: a newer change waiting says it for both.


    if (scope !== this._columnScope) return scope.next ? {
      answer: "unavailable",
      reason: "view-changed"
    } : this._columnsLeft(scope);
    if (answer?.answer !== "applied") return null;
    const settings = answer.data?.column_settings;
    const layer = settings?.layers?.personal;
    const target = settings?.target;
    const revision = layer?.revision ?? target?.revision;

    if (!layer?.columns || revision == null) {
      scope.unsaid = true;
      return null;
    }

    if (asked && target && (asked.kind !== target.kind || (asked.key ?? null) !== (target.key ?? null))) return this._columnsLeft(scope);
    this.columnSettings = copy(settings);
    scope.bare = null; // An empty layer may come as an empty list (PHP).

    const plain = columns => canonical(Array.isArray(columns) ? {} : columns);

    if (plain(layer.columns) === plain(bare.columns)) return null;

    this._overConflict(settings);

    const conflict = {
      answer: "conflict",
      current_revision: revision,
      columns: copy(layer.columns)
    };

    this._showAnswer("settings.save_personal", conflict, {
      quiet: quietAbout(quiet, conflict)
    });

    return conflict;
  }

  saveColumnSettings(columnSettings, options = {}) {
    return !options.shared && options.base_revision == null && this._hostKeepsColumns ? this._saveOwnColumns(columnSettings, options) : this._sendColumnSettings(columnSettings, options);
  }

  _sendColumnSettings(columnSettings, {
    shared = false,
    base_revision,
    quiet = false
  } = {}) {
    const scope = this._columnScope;
    const layer = shared ? "shared" : "personal"; // The port's target.revision is the base when the host sent no layer of
    // that kind yet: the first personal save had none, and a column drag
    // threw an uncaught TypeError that never reached the host (docs trial 4).

    const target = this.columnSettings?.target;
    const targetRevision = target && (target.kind ?? target.target ?? target) === layer ? target.revision : target?.revision ?? null;
    const revision = base_revision ?? this.columnSettings?.layers?.[layer]?.revision ?? targetRevision; // A host that does not keep a person's columns (no
    // personal-column-settings): the change holds on screen for the
    // session, as in 1.11.0, and nothing is said -- a red notice on every
    // column hidden in «Колонки» told the person of a save nobody asked
    // for (view site guide, DEV 2026-11-24). The save runs only when the
    // host offers it.

    if (!shared && !this.hostOffers("personal-column-settings")) {
      return Promise.resolve({
        answer: "unavailable",
        reason: "capability-not-provided",
        session: true
      });
    }

    if (revision == null) {
      this._showAnswer(shared ? "settings.save_shared" : "settings.save_personal", {
        answer: "unavailable",
        reason: "no-base-revision"
      });

      return Promise.resolve({
        answer: "unavailable",
        reason: "no-base-revision"
      });
    }

    return this._raise(shared ? "settings.save_shared" : "settings.save_personal", {
      columnSettings: copy(columnSettings),
      base_revision: revision,
      ...(shared ? {
        target: "shared"
      } : {})
    }, {
      quiet
    }).then(answer => {
      // What the host holds now: a later change is what differs from it.
      if (answer?.answer === "applied" && !shared && scope === this._columnScope) {
        this.table?._columnsSaved?.(answer.data?.column_settings?.layers?.personal?.columns ?? columnSettings);
      } // A conflict means the layer moved on: the revision this view holds
      // is stale, and every later change conflicted with it until a reload
      // (docs trial 5). The view takes the layer's current revision when
      // the host names it, and otherwise reads the list again, whose
      // answer carries the column settings as they are now.
      // The conflict carries current_revision (and the layer's columns)
      // beside answer, as port 1.12.0 states and every host gives it;
      // data.* is read too, for a host that followed 1.10.0's words.
      // Of a view already left: its revision is not the open one's.


      if (answer?.answer === "conflict" && !(this._hostKeepsColumns && scope !== this._columnScope)) {
        const current = answer.current_revision ?? answer.data?.current_revision;
        const columns = answer.columns ?? answer.data?.columns;

        if (answer.data?.column_settings) {
          if (!shared) this._overConflict(answer.data.column_settings);
          this.columnSettings = copy(answer.data.column_settings);
        } else if (current != null) {
          const layers = { ...(this.columnSettings?.layers ?? {})
          };
          layers[layer] = { ...(layers[layer] ?? {}),
            revision: current,
            ...(columns ? {
              columns: copy(columns)
            } : {})
          };
          this.columnSettings = { ...(this.columnSettings ?? {}),
            layers
          };
        } else this.refresh("settings-conflict");
      }

      return answer;
    });
  } // The layer a conflict names, of the view that is open: the table shows it
  // with the person's own change over it, and so goes the change that waits.


  _overConflict({
    layers,
    target
  }) {
    const asked = this.columnSettings?.target;
    if (!this._hostKeepsColumns || !layers || layers.personal && !layers.personal.columns || asked && target && (asked.kind !== target.kind || (asked.key ?? null) !== (target.key ?? null))) return;
    const {
      next
    } = this._columnScope;
    this._columnLayer = copy(layers.personal?.columns ?? {});
    const own = this.table?._overHostColumns?.(this._columnLayer, next?.columnSettings);
    if (own) next.columnSettings = own;
  } // Resetting the person's layer is a write of nothing against its revision,
  // which is exactly what the port calls a reset: "a write against its
  // revision, never a deletion". The empty object matters — the host owns the
  // defaults, and writing this component's idea of them (everything visible,
  // no widths, nothing pinned) would overwrite them.
  // The table forgets what the person did to its columns first, here and in
  // SF.Preferences: kept there, they came back over the host's on a reload
  // (Larena, msg-e2cef5ce). The host's answer brings the columns without the
  // person's layer; a host that answers without them is asked for the list.


  async resetColumnSettings() {
    this.table?.forgetColumnSettings?.(); // The layer may have moved on since the list was read (each change of
    // a column does it): empty is empty whatever it held, so the current
    // revision the conflict named is used once, without a word. Sent the
    // second time is what the table holds by then: nothing, or the change
    // made since the press, which an empty layer wrote over in silence
    // (desk D8). Another view opened meanwhile is not reset: it is said.

    const scope = this._columnScope;
    let answer = await this.saveColumnSettings({}, {
      quiet: "conflict"
    });

    if (answer?.answer === "conflict") {
      if (scope === this._columnScope) answer = await this.saveColumnSettings(this.table?.getColumnSettings?.() ?? {}, {});else this._showAnswer("settings.save_personal", answer);
    }

    if (answer?.answer === "applied" && !Array.isArray(answer.data?.columns)) this.refresh("settings-reset");
    return answer;
  } // An estimate reads «~N» wherever this element writes the number itself.


  _shownTotal(total) {
    return this.totalExact ? String(total) : `~${total}`;
  } // `of`: the choice of all the action is over (_keepChoice). Its query is sent
  // with the number agreed to; the host answers a moved one with a conflict.


  applyUnderFilter(actionId, confirmedTotal, of = null) {
    // An estimate is not a number anyone can confirm: count first, show the
    // exact number and stop. The person confirmed «~N», not this number,
    // so nothing is written until they confirm it (standard 1.3.8 §19.4;
    // stand 24 S15: the counted number went to the host at once, more
    // records than the person agreed to when the estimate was low). The
    // answer is the conflict a moved count gives: current_total is the
    // number to confirm.
    // So is a number of another query: the list of the one on screen is not here yet.
    const reads = portAtLeast(this.hostPort?.version, "1.20.0");

    if (this.searchHidesForAll || of?.search && !reads) {
      const answer = {
        answer: "unavailable",
        reason: "search-not-read"
      };

      this._showAnswer("bulk.apply_under_filter", answer);

      return Promise.resolve(answer);
    }

    const asked = this._markKey();

    if (of ? !of.exact : !this.totalExact || (this._totalOf ?? asked) !== asked) {
      return this.count("action-for-all").then(answer => {
        if (!(this.totalExact && answer?.answer === "applied")) return answer;

        this._renderBulkBand();

        return {
          answer: "conflict",
          reason: "total-counted",
          current_total: this.total
        };
      });
    }

    if (!Number.isSafeInteger(confirmedTotal) || !of && confirmedTotal !== this.total) {
      throw new TypeError("Confirm the current total before a filter-wide action");
    } // All were chosen of another number than the list has now: records came or
    // went since. Nothing is sent; the new number is said, to be agreed to
    // (one rule with Pro, 2026-12-30: chosen 450, sent 460).


    const now = this._knownTotal;

    if (of?.key === asked && now !== null && (of.total !== now || confirmedTotal !== now)) {
      of.total = now;
      const answer = {
        answer: "conflict",
        reason: "total-changed",
        current_total: now
      };

      this._showAnswer("bulk.apply_under_filter", answer);

      this._renderBulkBand();

      return Promise.resolve(answer);
    } // A count that moved meanwhile is a conflict carrying the current total
    // (vocabulary §3.1): the page row shows that number at once, so the
    // person confirms what is there now, not what was.


    const {
      filters,
      search
    } = of ?? this.query; // The very choice of all, which a record taken off and another filter end.

    const all = of ?? this._allOf;

    const still = () => !all || this._forAll && this._allOf === all;

    return this._raise("bulk.apply_under_filter", {
      action_id: actionId,
      filters: copy(filters),
      confirmed_total: confirmedTotal,
      ...(reads ? {
        search: search ?? ""
      } : {})
    }, {
      still
    }).then(answer => {
      const current = answer?.current_total ?? answer?.data?.total;

      if (answer?.answer === "conflict" && asked === this._markKey() && (!of || of.key === asked) && Number.isSafeInteger(current) && current >= 0) {
        this.total = current;
        this.totalExact = true;
        if (of) of.total = current;
        this.pagination?.setState?.({
          total: current,
          countKnown: true,
          totalExact: true
        });

        this._renderBulkBand();
      }

      return answer;
    });
  } // The number, asked for on its own. The view resumes whatever wanted it:
  // showing it, jumping to the last page, or an action under the filter that
  // has to name a confirmed total. A refusal puts the view back where it was
  // and says so — a for-all box left ticked over a number nobody has would be
  // a promise the view cannot keep.


  async count(reason = "total") {
    const requested = this._countKey();

    const answer = await this._raise("query.count", {
      query: {
        search: this.query.search ?? "",
        filters: copy(this.query.filters ?? {})
      },
      reason
    });
    const total = answer?.data?.total;

    if (answer?.answer !== "applied" || !Number.isSafeInteger(total) || total < 0) {
      this.pagination?.setState?.({
        counting: false
      });
      if (reason === "action-for-all") this._putForAll(false);
      return answer;
    } // The query may have moved on while the host was counting; a number
    // belonging to a query nobody is looking at any more is not shown.


    if (requested !== this._countKey()) {
      this.pagination?.setState?.({
        counting: false
      });
      return answer;
    }

    this.total = total;
    this.countKnown = true;
    this.totalExact = answer.data.total_exact !== false;
    this.countedQuery = requested;
    this._totalOf = this._markKey();

    this._keepChoice(true);

    this.pagination?.setState?.({
      counting: false,
      countKnown: true,
      totalExact: this.totalExact,
      total
    });
    if (reason === "last-page") this.pagination?.lastPage?.();
    return answer;
  }

  _action(detail, {
    selectedBulk = false
  } = {}) {
    const ids = detail?.record_ids;
    if (!Array.isArray(ids) || !ids.length || typeof detail.action_id !== "string") return; // An action over several records goes to every marked one, of the pages
    // not shown too: those by what the browser last saw of them.

    const bulk = selectedBulk || ids.length > 1;
    const chosen = ids.map(id => this.records.find(record => record.id === id) ?? (bulk ? this._seenRecords?.get(String(id)) : undefined)); // In a tree, and in a search over it (where «Переместить…» went to the
    // host as a plain record.mutate and was refused, Larena 2026-12-27),
    // two of a record's actions are the view's own: move opens
    // the choice of the places the host offers, create makes a node under
    // it. Each is offered only when the record lists it.

    if (this._ofTree && !selectedBulk && ids.length === 1 && chosen[0]?.actions?.includes(detail.action_id)) {
      if (detail.action_id === "move") return this.openMoveDialog(chosen[0]);
      if (detail.action_id === "create") return this._raise("view.create_record", {
        item: null,
        parent: chosen[0].id
      });
    } // A selected-bulk action has its own ID and permission in the host, even
    // when just one row is selected. The host checks the whole batch.


    if (chosen.some(record => !record) || !selectedBulk && ids.length === 1 && !chosen[0].actions?.includes(detail.action_id)) {
      this._showAnswer("record.mutate", {
        answer: "refused",
        reason: "action-not-allowed"
      });

      return;
    } // Opening a record is a request a page or an assembly takes
    // (vocabulary §5 open {id}): sf-data-view-open, then the host's
    // record.open unless a listener refused it (preventDefault).


    if (!selectedBulk && ids.length === 1 && detail.action_id === "view") return this._openRecord(ids[0], detail);
    const revisions = Object.fromEntries(chosen.map(record => [String(record.id), record.revision])); // Every record of the action that was marked as it was pressed is marked yet.

    const before = bulk ? this._markedNow() : new Set();

    const still = () => {
      const now = this._markedNow();

      return ids.every(id => now.has(String(id)) || !before.has(String(id)));
    };

    const written = this._raise(bulk ? "bulk.apply_selected" : "record.mutate", { ...detail,
      record_ids: chosen.map(record => record.id),
      revisions
    }, {
      still
    }); // The fact a screen closes a deleted record on (vocabulary §4: a
    // fact after applied): sf-data-view-deleted {ids}.


    if (detail.action_id === "delete") {
      return Promise.resolve(written).then(answer => {
        if (answer?.answer === "applied") this.sfEmit("deleted", {
          ids: [...ids]
        });
        return answer;
      });
    }

    return written;
  } // A value pointing at another record opens it in the host's panel without
  // loading a page (owner, 2026-10-14). Taken only when the host opens
  // records. A refusal is its answer: _raise says its words, as for the title,
  // and the list stays. When it could not be asked (unavailable, no answer, a
  // broken call) the address is followed, so the click still goes somewhere.


  _openReference(event) {
    if (!this.hostPort || !this.hostOffers("row-actions")) return;
    event.preventDefault(); // The table's detail is camelCase on the element (standard 1.3.8 §3.2);
    // the port's payload is snake_case.

    const {
      href,
      recordId,
      record_id: recordIdBefore,
      ...detail
    } = event.detail ?? {};
    return this._raise("record.open", { ...detail,
      record_id: recordId ?? recordIdBefore ?? null,
      href
    }).then(answer => {
      if (!["applied", "accepted", "opened", "refused"].includes(answer?.answer) && href) globalThis.location?.assign?.(href);
    });
  } // ── the board (layout="board", sf-view-board; owner decisions C298, C304) ──
  // The query a layout asks: the board's window is the first per_lane
  // records of every lane by its lane field, and the totals of all lanes, in
  // one request (BD-4; draft view-config/1, open point 1).


  _layoutQuery(extra = null) {
    const query = copy(this.query);
    if (this.layoutKind === "cards") return (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.cardsQuery)(this, query);
    if (this.layoutKind === "calendar") return (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.calendarQuery)(this, query, extra);
    if (this.layoutKind !== "board") return query;

    const options = this._boardOptions(); // One request (owner decision C304, VR2-9): the first cards of every
    // lane and every lane's totals -- the count and the sums the board
    // shows (layouts.board totals) -- come in the same answer.


    query.window = {
      lanes: options.lane_field ?? null,
      per_lane: options.per_lane ?? 20,
      totals: ["count", ...this._boardSumTotals().map(copy)],
      ...(extra ?? {})
    };
    return query;
  } // The fields whose sums the board shows (layouts.board totals: {sum}).


  _boardSumTotals() {
    const totals = this._boardOptions().totals;

    return Array.isArray(totals) ? totals.filter(entry => entry && typeof entry === "object" && entry.sum) : [];
  } // layouts.board as the host's view answers it (view_config), else as the
  // page gave it on the board.


  _boardOptions() {
    const fromHost = this._boardHostOptions;
    const fromPage = this.board?.options;
    return { ...(fromPage && typeof fromPage === "object" ? fromPage : {}),
      ...(fromHost ?? {}),
      ...this.ownLayoutSettings("board")
    };
  } // The board's part of an answer: the lanes (a continuation of one lane
  // after «Показать ещё»), the move rules and the order field.


  _acceptBoard(data) {
    const layouts = data.view_config?.layouts ?? data.layouts;
    if (layouts?.board && typeof layouts.board === "object") this._boardHostOptions = copy(layouts.board);

    if (data.board && typeof data.board === "object") {
      if (data.board.moves && typeof data.board.moves === "object") this._boardMoves = copy(data.board.moves);
      if (data.board.order_field !== undefined) this._boardOrderField = data.board.order_field ?? "";
    }

    const more = this._laneMore;
    this._laneMore = null;
    if (!Array.isArray(data.lanes)) return;

    if (more) {
      const lane = laneOf(data.lanes, more.value) ?? {
        records: []
      };
      const known = laneOf(this.boardLanes ?? [], more.value);

      if (known) {
        const shown = new Set((known.records ?? []).map(record => String(record.id)));
        known.records = [...(known.records ?? []), ...copy(lane.records ?? []).filter(record => !shown.has(String(record.id)))];
        known.cursor = lane.cursor ?? null;
      }

      this.board?.appendLane?.(this.board._laneKey?.(more) ?? String(more.value), {
        records: lane.records ?? [],
        cursor: lane.cursor ?? null,
        total: lane.total,
        totals: lane.totals
      });
    } else {
      this.boardLanes = copy(data.lanes);
      this._boardFresh = true;
    } // The records on screen are the lanes' records: a write's answer
    // patches them as it patches a table's rows.


    this.records = (this.boardLanes ?? []).flatMap(lane => lane.records ?? []);
  }

  _syncBoard() {
    const board = this.board;
    if (!board || this.layoutKind !== "board") return;
    board.fields = this.columns ?? [];
    const own = this.ownLayoutSettings("board");
    if (this._boardHostOptions || Object.keys(own).length) board.options = { ...(board.options ?? {}),
      ...(this._boardHostOptions ?? {}),
      ...own
    };
    board.moves = this._boardMoves ?? {};

    if (this._boardFresh) {
      this._boardFresh = false; // The sums came with the cards (C304): nothing is held for them.

      board.removeAttribute("sums-pending");
      board.lanes = this.boardLanes ?? [];

      this._applyOwnMarks();
    }

    this._syncLayoutBrick();

    const refused = this._queryRefused === true;
    board.setAttribute("order-field", this._boardOrderField ?? "");
    board.toggleAttribute("sort-active", Array.isArray(this.query.sort) && this.query.sort.length > 0);
    board.setAttribute("selectable", this.selects() && !refused ? "true" : "false");
    board.setAttribute("creatable", this.hostOffers("create-record") && !refused ? "true" : "false"); // A move is a change of the lane field: the host's record.set (BD-5).

    board.setAttribute("movable", this.hostOffers("inline-edit") && !refused ? "true" : "false");
    if (this.controlSize) board.setAttribute("size", this.controlSize);
    if (!board.hasAttribute("aria-label")) board.setAttribute("aria-label", this.getAttribute("aria-label") || this.getAttribute("heading") || (0,_core_js_page_language__WEBPACK_IMPORTED_MODULE_2__.pageText)(DATA_VIEW_TEXT, "recordsLabel", this));
  }

  async _onBoardEvent(event) {
    const board = event.target?.closest?.("sf-view-board");
    if (!board || board !== this.board) return;
    const detail = event.detail ?? {}; // The board's events name a lane by its key; the host is told its value.

    const valueOf = key => board._laneValue ? board._laneValue(key) : key;

    if (event.type === "sf-view-board-move") {
      const answer = await this._raise("record.set", {
        record_id: detail.id,
        key: detail.field,
        value: valueOf(detail.to),
        before: detail.before ?? null,
        revision: detail.revision ?? null
      });
      const record = answer?.data?.records?.find?.(entry => String(entry.id) === String(detail.id));
      board.settleMove(detail.id, answer?.answer === "applied" ? {
        answer: "applied",
        ...(record ? {
          record
        } : {})
      } : {
        answer: answer?.answer ?? "refused",
        reason: answer?.reason ?? "",
        message: hostMessage(answer ?? {})
      });
      return;
    }

    if (event.type === "sf-view-board-more") {
      const answer = await this._raise("query.change", {
        sequence: this.sequence,
        reason: "lane-more",
        query: this._layoutQuery({
          lane: valueOf(detail.lane),
          cursor: detail.cursor ?? null,
          offset: detail.offset ?? 0
        })
      }); // The lane gives its button back, and keeps the place it goes on from.

      if (answer?.answer !== "applied" || !Array.isArray(answer.data?.lanes)) {
        const known = laneOf(this.boardLanes ?? [], valueOf(detail.lane));
        board.appendLane(detail.lane, {
          records: [],
          cursor: (known ?? detail).cursor ?? null
        });
      }

      return;
    }

    if (event.type === "sf-view-board-open") {
      await this._openRecord(detail.id, {
        action_id: "view",
        record_ids: [detail.id],
        record_id: detail.id
      });
      return;
    }

    if (event.type === "sf-view-board-refresh") {
      await this.refresh("retry");
      return;
    }

    if (event.type === "sf-view-board-create") {
      await this._raise("view.create_record", {
        item: null,
        values: {
          [detail.field]: valueOf(detail.value)
        }
      });
      return;
    }

    if (event.type === "sf-view-board-apply") {
      await this._action({
        action_id: detail.action,
        record_ids: detail.ids ?? []
      }, {
        selectedBulk: true
      });
    } // A lane folded, hidden or brought back: «Вид» lists the lanes as
    // they are now.


    if (event.type === "sf-view-board-save") this._head?.render?.();
  }

  _onEvent(event) {
    if (this._seenEvents.has(event)) return;

    this._seenEvents.add(event);

    if (event.type === "sf-view-board-select" || event.type === "sf-view-calendar-select") return this._onOwnMarked(event);
    if (event.type.startsWith("sf-view-board-")) return this._onBoardEvent(event);
    if (event.type.startsWith("sf-view-cards-")) return (0,_js_cards_js__WEBPACK_IMPORTED_MODULE_26__.onCardsEvent)(this, event);
    if (event.type.startsWith("sf-view-calendar-")) return (0,_js_calendar_js__WEBPACK_IMPORTED_MODULE_27__.onCalendarEvent)(this, event); // The port's event for a shared saved view (view.save_shared): a page
    // raises save {kind: "view", key, label} on the view itself (vocabulary
    // 1.1.5 §9; sf-view 1.12.0), so it is taken before the rule that
    // ignores the view's own events. The former name
    // sf-view-saved-view-intent arrives here through the alias shim as
    // sf-view-save with its detail as it was, without kind: that is read
    // as a view, and noted only when it came under the former name (the
    // new name without kind is a view too, and is not noted). A save of
    // another kind is not the view's.

    if (event.type === "sf-view-save") {
      if (event.currentTarget !== this) return;
      const view = event.detail ?? {};
      if (view.kind !== undefined && view.kind !== "view") return;
      if (view.kind === undefined && this._saveByFormerName > 0) (0,_core_js_deprecations_js__WEBPACK_IMPORTED_MODULE_7__.noteDeprecated)({
        component: "sf-view",
        tag: "sf-view",
        kind: "event",
        from: "sf-view-saved-view-intent",
        to: "sf-view-save",
        since: "2026-11-10",
        remove_after: "2027-01-01"
      });
      return this.saveView({
        key: view.key,
        label: view.label ?? view.key,
        revision: view.revision,
        level: "shared",
        roles: view.roles
      });
    }

    if (event.target === this || event.target?.closest?.((0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.tagSelector)("sf-view")) !== this && !this.shadowRoot.contains(event.target)) return; // An event crossing the shadow boundary is observed once, at the shadow root.

    if (event.currentTarget === this && this.shadowRoot.contains(event.target)) return;
    if (event.type === "click" && event.target.matches?.("[data-show-all]")) return this.openList("row-cap"); // VL-76: the table's look changed by a call (a page's own density
    // switch, setTableView): «Вид» names what the table shows now.

    if (event.type === "sf-view-table-view-change") return this._head?.render?.();
    if (event.type === "sf-view-table-cell-set") return this.setCell(event.detail ?? {});
    if (event.type === "sf-view-table-move") return this.reorderRows(event.detail ?? {});

    if (event.type === "sf-view-table-search-change") {
      const search = typeof event.detail === "object" && event.detail !== null ? event.detail.search : event.detail;
      return this.changeQuery({
        search: String(search ?? "")
      }, "search");
    }

    if (event.type === "sf-view-table-filter-change") {
      const filters = copy(event.detail?.filters ?? event.detail?.values ?? event.detail ?? {}); // V-R54-2: one reset path. A table left with no condition (its
      // «Сбросить фильтры», its last tag taken off) leaves the saved
      // filter as the head's «Очистить» does; it stayed chosen.

      const none = !filters || typeof filters !== "object" || Object.keys(filters).length === 0;
      return this.changeQuery(none && this.query.saved_filter != null ? {
        filters,
        saved_filter: null
      } : {
        filters
      }, "filter");
    }

    if (event.type === "sf-view-table-sort-change") {
      const sort = event.detail?.direction ? [copy(event.detail)] : [];

      this._notePlace({
        sort
      });

      this._keepPreference({
        sort
      });

      return this.changeQuery({
        sort
      }, "sort");
    }

    if (event.type === "sf-pagination-change") return this.changeQuery({
      page: event.detail?.current
    }, "page-change");
    if (event.type === "sf-pagination-size-change") return this._setPageSize(event.detail?.["page-size"]);
    if (event.type === "sf-pagination-load-more") return this.changeQuery({
      page: this.query.page + 1
    }, "show-more");
    if (event.type === "sf-pagination-count") return this.count(event.detail?.reason ?? "total");

    if (event.type === "sf-view-table-column-settings-reset") {
      // Without a reason it is a page that called the table's
      // requestColumnSettingsReset(): the person's layer alone.
      return event.detail?.reason === "columns" ? this.resetColumnSettings() : this.saveColumnSettings({}, {});
    } // The panel's cross says the selection is over. The rows hold it, so
    // the view passes the word on rather than tracking a copy of its own.


    if (event.type === "sf-pagination-selection-clear") return this._clearMarks();

    if (event.type === "sf-pagination-action-for-all-change") {
      // As the row stands: a page may have answered with another choice already.
      this._rowSaidAll = true;
      return this._setForAll(this.pagination?.actionForAll ?? event.detail?.["action-for-all"]);
    }

    if (event.type === "sf-view-table-refresh") return this.refresh("retry");
    if (event.type === "sf-view-table-reference-open") return this._openReference(event);

    if (event.type === "sf-view-table-expand") {
      const id = event.detail?.id;
      return event.detail?.expanded ? this.collapseNode(id) : this.expandNode(id);
    }

    if (event.type === "sf-view-table-load-more") return this.loadMoreNodes(event.detail?.parent, event.detail?.cursor);

    if (event.type === "sf-view-table-apply") {
      // A bulk action names every marked record, of every page (LV2-2);
      // a row's own action names its row.
      const bulk = event.detail?.scope === "selection";
      return this._action({
        action_id: event.detail?.action,
        record_ids: bulk && this._bulkIds().length ? this._bulkIds() : event.detail?.ids
      }, {
        selectedBulk: bulk
      });
    }

    if (event.type === "sf-view-table-save") {
      return this.saveColumnSettings(event.detail?.columnSettings ?? event.detail, {
        shared: event.detail?.target === "shared",
        base_revision: event.detail?.base_revision
      });
    }

    if (event.type === "sf-pagination-apply") {
      if (event.detail?.scope === "filter") return this._applyToAll(event.detail.action, event.detail.total);
      return this._action({
        action_id: event.detail?.action,
        record_ids: this._bulkIds()
      }, {
        selectedBulk: true
      });
    }

    if (event.type === "sf-view-table-select") {
      // Rows set again with their marks held (LV4-21): the table's own
      // clear is not the person's.
      if (this._holdMarks) return; // What a table put aside says is no word of the kind on screen.

      if (this._tablesAside().includes(event.target)) return; // The rows the table holds now: their marks are what it says,
      // the marks of other pages stay (LV2-2).
      // The records the view gave it, not its own rows: a table answering a
      // new page clears its marks while it still holds the old rows,
      // and those were taken for unmarked.
      // A table made anew says «none» before it has any: of those alone it speaks.

      const held = this.table?.getTableData?.()?.rows;
      const there = held && new Set(held.map(row => String(row?.id)));
      const rows = (this.cappedRecords ?? held ?? []).map(row => row?.id).filter(id => !there || there.has(String(id)));
      const marked = event.detail?.ids ?? []; // A row taken off ends «all», whatever the number of marks: the rows of a
      // later page were drawn marked with their marks held, so taking all of
      // them off left the number as it was, and all went to the action.

      this._takenOff(rows, marked);

      this._noteMarks(rows, marked); // While a switch back to the table waits for its own answer, the person's
      // mark goes into what is held for it (C413); the table's own clears come
      // with its rows, under _holdMarks.


      if (this._ownHeld) this._ownHeld = this.markedIds;

      this._countMarks(this._bulkIds().length);

      this._renderBulkBand();

      return;
    }

    const intent = EVENTS[event.type];
    if (intent === "query.change") return this.refresh("table-context");

    if (intent === "view.save") {
      // Reordering or pinning on the templates tab sends every changed
      // template at once, as an array: each one is its own save (it threw
      // «Saved view needs key and label» on the array itself).
      // sf-view-table 1.16.0 carries {templates}; a bare template or an
      // array of them, from a table before it, is read until 2027-01-01.
      const detail = event.detail ?? {};
      const templates = Array.isArray(detail.templates) ? detail.templates : detail;
      const changed = event.target?._templateChange;
      const given = (Array.isArray(templates) ? templates : [templates]).filter(view => view?.key);

      const saving = this._saveTemplates(given, changed, event.target);

      if (changed === "form" && given.length) event.target._templateAnswer = this._formAnswer(given[0], saving);
      return saving;
    } // The table's own views picker: the view opened is kept, a deleted one forgotten.


    if (intent === "view.open") return this._openTemplate(copy(event.detail ?? {}));
    if (intent === "view.delete") this._forgetView(event.detail?.key);
    if (intent) return this._raise(intent, copy(event.detail ?? {}));
  }

} // Not a Smart base element, so it carries the same brand by hand: quiet when
// the component arrives twice, loud when something else holds the tag.


SfDataView.sfElementBrand = "simai.smart-base.v1";
(0,_view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8__.answerActions)(SfDataView, _component_json__WEBPACK_IMPORTED_MODULE_15__);
(0,_view_common_manifest_actions_js__WEBPACK_IMPORTED_MODULE_8__.settingSetters)(SfDataView, _component_json__WEBPACK_IMPORTED_MODULE_15__);

function defineDataView() {
  const definedDataView = customElements.get("sf-view");

  if (!definedDataView) {
    customElements.define("sf-view", SfDataView); // sf-data-view, the former tag, is a subclass defined beside it until
    // 2027-01-01 (aliases.json, ui-source change journal tag-sf-data-view-to-sf-view).

    (0,_core_js_smart_base__WEBPACK_IMPORTED_MODULE_4__.defineTagAliases)(SfDataView, "sf-view");
  } else if (definedDataView.sfElementBrand !== SfDataView.sfElementBrand) {
    console.warn("SfDataView.define(): sf-view is already defined", definedDataView);
  }
} // View modular step 1: sf-view relates to the table lazily, so the Loader no
// longer runs the table's script before this one. A list on the page that
// draws the table (no layout, or auto, table, list) would then draw first
// with an undefined table and move when the table came (first paint of the
// view examples, gate 24). Where such a list is on the page and the Loader
// is there, the view is defined once sf-view-table is (asked for now, as the
// eager relation asked for it), or after 3 s, the table's own bound for the
// view (D2). A page of boards, cards or calendars defines it at once and
// never fetches the table; so does a page without the Loader.


function waitsForTable() {
  if (typeof globalThis.SF?.Loader?.ensure !== "function" || customElements.get("sf-view-table")) return false;
  const lists = globalThis.document?.querySelectorAll?.("sf-view, sf-data-view") ?? [];
  return [...lists].some(node => {
    const written = node.getAttribute("layout");
    return !written || tableLayout(written);
  });
}

if (waitsForTable()) globalThis.SF.Loader.ensure(["sf-view-table"], {
  timeout: 3000
}).then(defineDataView, defineDataView);else defineDataView();
/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = (SfDataView);
__webpack_async_result__();
} catch(e) { __webpack_async_result__(e); } });

/***/ },

/***/ "d120fce454af"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   CALENDAR_EVENTS: () => (/* binding */ CALENDAR_EVENTS),
/* harmony export */   acceptCalendar: () => (/* binding */ acceptCalendar),
/* harmony export */   calendarOf: () => (/* binding */ calendarOf),
/* harmony export */   calendarOrder: () => (/* binding */ calendarOrder),
/* harmony export */   calendarQuery: () => (/* binding */ calendarQuery),
/* harmony export */   calendarSkeleton: () => (/* binding */ calendarSkeleton),
/* harmony export */   dropCalendar: () => (/* binding */ dropCalendar),
/* harmony export */   onCalendarEvent: () => (/* binding */ onCalendarEvent),
/* harmony export */   syncCalendar: () => (/* binding */ syncCalendar)
/* harmony export */ });
// sf-view's side of the calendar layout (layout="calendar", sf-view-calendar;
// owner decision C307; study ui-control control/research/2026-11-18-calendar-view,
// section 5). Kept apart from index.js so the view's own file only names the
// layout and calls in here at the same points the board uses.
//
// The query of a calendar carries the days on screen, window {range: [from,
// to), date_field, end_field}, and the request's context {timeZone, weekStart,
// locale} (C293); the host answers the records of those days (up to 1000,
// truncated past them). The undated records are a query of their own,
// window {undated: date_field, page, per_page}, asked after the first one. A
// move is record.set of the date field with the whole patch; the host's
// answer settles it on the calendar.
const CALENDAR_EVENTS = Object.freeze(["sf-view-calendar-move", "sf-view-calendar-open", "sf-view-calendar-create", "sf-view-calendar-range", "sf-view-calendar-save", "sf-view-calendar-select", "sf-view-calendar-apply", "sf-view-calendar-refresh"]);

const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));

const UNDATED_PAGE = 50;
function calendarOf(view) {
  const slot = view.shadowRoot?.querySelector?.('slot[name="content"]');
  return slot?.assignedElements?.().find(element => element.localName === "sf-view-calendar") ?? view.querySelector?.(':scope > sf-view-calendar[slot="content"]') ?? null;
} // layouts.calendar as the host's view answers it, else as the page gave it.

function calendarOptionsOf(view) {
  const fromPage = calendarOf(view)?.options;
  return { ...(fromPage && typeof fromPage === "object" ? fromPage : {}),
    ...(view._calendarHostOptions ?? {}),
    ...(view.ownLayoutSettings?.("calendar") ?? {})
  };
} // The window before the calendar has drawn (its code comes after the view's):
// the month around today, Monday first unless the page says otherwise.


function defaultWindow(view) {
  const options = calendarOptionsOf(view);
  const fields = view.columns ?? [];

  const dated = list => (Array.isArray(list) ? list : []).find(field => ["date", "datetime"].includes(String(field?.propertyType ?? field?.property_type ?? field?.type ?? "")))?.key ?? null; // layouts.calendar, else the first date field of the columns, else of the
  // host's description (VCL-2: the first range query went out with null).


  const dateField = options.date_field ?? dated(fields) ?? dated(view._head?.description?.fields);
  const today = new Date();
  const first = new Date(Date.UTC(today.getFullYear(), today.getMonth(), 1));
  const start = Number(view.getAttribute?.("week-start") ?? 1) % 7;
  const from = new Date(first);
  from.setUTCDate(first.getUTCDate() - (first.getUTCDay() - start + 7) % 7);
  const to = new Date(from);
  to.setUTCDate(from.getUTCDate() + 42);

  const iso = date => date.toISOString().slice(0, 10);

  return {
    range: [iso(from), iso(to)],
    ...(dateField ? {
      date_field: dateField
    } : {}),
    ...(options.end_field ? {
      end_field: options.end_field
    } : {})
  };
}

function contextOf(view) {
  const calendar = calendarOf(view);
  if (calendar && typeof calendar.context === "object" && calendar.context) return copy(calendar.context);
  const given = view._calendarContext ?? {};
  let zone = "UTC";

  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    /* UTC */
  }

  return {
    timeZone: given.timeZone ?? zone,
    ...(Number.isInteger(given.weekStart) ? {
      weekStart: given.weekStart
    } : {}),
    locale: view.closest?.("[lang]")?.getAttribute("lang") || globalThis.document?.documentElement?.lang || "ru"
  };
}
/** The calendar's query: the view's, with the date window and the request's context. */


function calendarQuery(view, query, extra = null) {
  const calendar = calendarOf(view);
  const window = calendar && typeof calendar.window === "object" && calendar.window?.date_field ? copy(calendar.window) : defaultWindow(view);
  query.window = { ...window,
    ...(extra ?? {})
  }; // Never a null date field (VCL-2): before the field is known the range
  // goes without it and the host answers by its own (layouts.calendar).
  // That answer stands: one query, not two (view round 5, B2).

  if (!query.window.date_field) delete query.window.date_field;
  query.context = contextOf(view);
  delete query.page;
  delete query.per_page;
  return query;
}
/** The calendar's part of an answer: layouts.calendar, the rules of the date field, the request's context, the records. */

function acceptCalendar(view, data) {
  if (view.layoutKind !== "calendar") return;
  const layouts = data.view_config?.layouts ?? data.layouts;
  if (layouts?.calendar && typeof layouts.calendar === "object") view._calendarHostOptions = copy(layouts.calendar);
  if (data.context && typeof data.context === "object") view._calendarContext = copy(data.context);

  if (data.rules && typeof data.rules === "object") {
    const dateField = calendarOptionsOf(view).date_field;
    const rules = Array.isArray(data.rules) ? data.rules : data.rules[dateField];
    if (Array.isArray(rules)) view._calendarRules = copy(rules);
  }

  if (view._calendarUndatedAsk) {
    // The answer to the undated query: the column's records and their count.
    view._calendarUndatedAsk = false;
    view._calendarUndated = Array.isArray(data.records) ? copy(data.records) : [];
    view._calendarUndatedTotal = Number.isSafeInteger(data.total) ? data.total : view._calendarUndated.length;
    view._calendarUndatedFresh = true;
    return true;
  }

  if (Array.isArray(data.records)) {
    view._calendarRecords = copy(data.records);
    view._calendarTruncated = data.truncated === true;
    view._calendarFresh = true;
    view._calendarUndatedWanted = true;
  }

  return false;
}
/** The records the calendar holds go with a refused query, those without a date too. */

function dropCalendar(view) {
  view._calendarRecords = [];
  view._calendarTruncated = false;
  view._calendarFresh = true;
  view._calendarUndatedWanted = false;
  dropUndated(view);
}

function dropUndated(view) {
  view._calendarUndated = [];
  view._calendarUndatedTotal = 0;
  view._calendarUndatedFresh = true;
}
/** The view's state given to the calendar after each answer. */


function syncCalendar(view) {
  const calendar = calendarOf(view);
  if (!calendar || view.layoutKind !== "calendar") return;
  calendar.fields = view.columns ?? [];
  const own = view.ownLayoutSettings?.("calendar") ?? {};
  if (view._calendarHostOptions || Object.keys(own).length) calendar.options = { ...(calendar.options ?? {}),
    ...(view._calendarHostOptions ?? {}),
    ...own
  };
  if (view._calendarRules) calendar.rules = view._calendarRules;
  const context = view._calendarContext;
  if (context?.timeZone && calendar.getAttribute("time-zone") !== context.timeZone) calendar.setAttribute("time-zone", String(context.timeZone));
  if (Number.isInteger(context?.weekStart)) calendar.setAttribute("week-start", String(context.weekStart));

  if (view._calendarFresh) {
    view._calendarFresh = false;
    calendar.records = view._calendarRecords ?? [];
    calendar.toggleAttribute("truncated", view._calendarTruncated === true);
  }

  if (view._calendarUndatedFresh) {
    view._calendarUndatedFresh = false;
    calendar.undated = view._calendarUndated ?? [];
    calendar.setAttribute("undated-total", String(view._calendarUndatedTotal ?? 0));
  }

  view._syncLayoutBrick?.();
  const refused = view._queryRefused === true;
  calendar.setAttribute("selectable", view.selects() && !refused ? "true" : "false");
  calendar.setAttribute("creatable", view.hostOffers("create-record") && !refused ? "true" : "false");
  calendar.setAttribute("movable", view.hostOffers("inline-edit") && !refused ? "true" : "false");
  if (view._current !== undefined) calendar.current = view._current;
  if (view.controlSize) calendar.setAttribute("size", view.controlSize);
  if (!calendar.hasAttribute("aria-label") && view.getAttribute("aria-label")) calendar.setAttribute("aria-label", view.getAttribute("aria-label"));

  if (view._calendarUndatedWanted) {
    view._calendarUndatedWanted = false;
    askUndated(view, view.sequence, calendar);
  }
} // The undated records, a query of their own after the records of the days.

async function askUndated(view, sequence, calendar) {
  const options = calendarOptionsOf(view);
  if (options.undated === "none" || !view.hostPort) return;
  const dateField = calendar.window?.date_field ?? options.date_field;
  if (!dateField) return;
  const query = copy(view.query);
  delete query.page;
  delete query.per_page;
  query.window = {
    undated: dateField,
    page: 1,
    per_page: UNDATED_PAGE
  };
  query.context = contextOf(view);
  let answer = null;

  try {
    answer = await view.hostPort.raise("query.change", view._forHost({
      sequence,
      reason: "undated",
      query
    }), {
      signal: view._controller?.signal
    });
  } catch {
    answer = null;
  }

  if (!view.isConnected || sequence !== view.sequence || calendar !== calendarOf(view)) return;

  if (answer?.answer === "refused") {
    // The records without a date were the last query's.
    dropUndated(view);
    syncCalendar(view);
    return;
  }

  if (answer?.answer !== "applied" || !answer.data) return;
  view._calendarUndatedAsk = true;
  acceptCalendar(view, answer.data);
  syncCalendar(view);
}
/** The order of records for the record card's steps (C305 (4)): by day and time. */


function calendarOrder(view) {
  const calendar = calendarOf(view);
  return (calendar?.events ?? []).map(event => event.record);
}
/** The calendar's events answered through the port. */

async function onCalendarEvent(view, event) {
  const calendar = event.target?.closest?.("sf-view-calendar");
  if (!calendar || calendar !== calendarOf(view)) return;
  const detail = event.detail ?? {};

  if (event.type === "sf-view-calendar-move") {
    const options = calendarOptionsOf(view);
    const key = options.date_field ?? Object.keys(detail.patch ?? {})[0];
    const answer = await view._raise("record.set", {
      record_id: detail.id,
      key,
      value: detail.patch?.[key] ?? null,
      patch: copy(detail.patch ?? {}),
      revision: detail.revision ?? null
    }, {
      quiet: given => given.reason === "cancelled" && !given.message
    });
    const record = answer?.data?.records?.find?.(entry => String(entry.id) === String(detail.id));
    const message = answer?.message ?? answer?.data?.message ?? "";
    calendar.settleMove(detail.id, answer?.answer === "applied" ? {
      answer: "applied",
      ...(record ? {
        record
      } : {})
    } // The port's reason is a code: the calendar has its own words for it.
    : {
      answer: answer?.answer ?? "refused",
      code: answer?.code ?? answer?.data?.code ?? answer?.reason ?? "",
      message: typeof message === "string" ? message : ""
    });
    return;
  }

  if (event.type === "sf-view-calendar-range") {
    await view.refresh?.("calendar-range");
    return;
  }

  if (event.type === "sf-view-calendar-refresh") {
    await view.refresh?.("retry");
    return;
  }

  if (event.type === "sf-view-calendar-open") {
    await view._openRecord(detail.id, {
      action_id: "view",
      record_ids: [detail.id],
      record_id: detail.id
    });
    return;
  }

  if (event.type === "sf-view-calendar-create") {
    const value = detail.time ? `${detail.date}T${detail.time}` : detail.date;
    await view._raise("view.create_record", {
      item: null,
      values: {
        [detail.field ?? calendarOptionsOf(view).date_field]: value
      }
    });
    return;
  }

  if (event.type === "sf-view-calendar-apply") {
    await view._action({
      action_id: detail.action,
      record_ids: detail.ids ?? []
    }, {
      selectedBulk: true
    });
  }
}
/** The calendar's first paint (CL-2): its bar and the month grid of six weeks, the size the calendar draws. */

function calendarSkeleton() {
  const bar = '<i class="sf-skeleton-text"></i>';
  const control = '<i class="sf-skeleton-text" data-control></i>';
  const week = `<div>${"<span><i class=\"sf-skeleton-text\"></i></span>".repeat(7)}</div>`;
  return '<div class="sf-data-view-skeleton-calendar">' + `<div data-part="bar">${control}${control}${bar}${control}${control}</div>` + `<div data-part="weekdays">${"<span><i class=\"sf-skeleton-text\"></i></span>".repeat(7)}</div>` + `<div data-part="month">${week.repeat(6)}</div>` + "</div>";
}

/***/ },

/***/ "1caedc1977b8"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   CARDS_EVENTS: () => (/* binding */ CARDS_EVENTS),
/* harmony export */   CARDS_PER_PAGE: () => (/* binding */ CARDS_PER_PAGE),
/* harmony export */   CARDS_TAG: () => (/* binding */ CARDS_TAG),
/* harmony export */   FIRST_PAINT_CARDS: () => (/* binding */ FIRST_PAINT_CARDS),
/* harmony export */   acceptCards: () => (/* binding */ acceptCards),
/* harmony export */   cardsDrawn: () => (/* binding */ cardsDrawn),
/* harmony export */   cardsOf: () => (/* binding */ cardsOf),
/* harmony export */   cardsOptions: () => (/* binding */ cardsOptions),
/* harmony export */   cardsQuery: () => (/* binding */ cardsQuery),
/* harmony export */   cardsSkeleton: () => (/* binding */ cardsSkeleton),
/* harmony export */   onCardsEvent: () => (/* binding */ onCardsEvent),
/* harmony export */   syncCards: () => (/* binding */ syncCards),
/* harmony export */   syncCardsState: () => (/* binding */ syncCardsState)
/* harmony export */ });
// sf-view's side of the cards layout (sf-view-cards, layout="cards"; owner
// decisions C297, C306; ui-control control/research/2026-11-18-cards-view).
// Kept out of index.js so the view's own file only names the layout and
// calls these at its hook points (the board, the calendar and the layout
// switch edit the same file).
//
// The cards ask a window {page, per_page: 24}; the answer's records are the
// view's records (a «Показать ещё» continues the list, as the page row's
// Show more does); a press opens the record as the table's row does (the
// record card beside the list, C305); the marks go to the cards' bulk bar
// with the view's bulk actions.
const CARDS_TAG = "sf-view-cards";
const CARDS_PER_PAGE = 24; // The first paint: as many cards as two rows of the widest grid hold.

const FIRST_PAINT_CARDS = 8;
const CARDS_EVENTS = Object.freeze(["sf-view-cards-open", "sf-view-cards-select", "sf-view-cards-more", "sf-view-cards-apply", "sf-view-cards-create", "sf-view-cards-reset", "sf-view-cards-refresh"]);

const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
/** The cards element in the view's content slot. */


function cardsOf(view) {
  const slot = view.shadowRoot?.querySelector?.('slot[name="content"]');
  return slot?.assignedElements?.().find(element => element.localName === CARDS_TAG) ?? view.querySelector?.(`:scope > ${CARDS_TAG}[slot="content"]`) ?? null;
}
/** layouts.cards as the host's view answers it, else as the page gave it on the cards. */

function cardsOptions(view) {
  const fromPage = cardsOf(view)?.options;
  return { ...(fromPage && typeof fromPage === "object" ? fromPage : {}),
    ...(view._cardsHostOptions ?? {}),
    ...(view.ownLayoutSettings?.("cards") ?? {})
  };
}
/** The query the cards ask (CD-4): the page and window {page, per_page}. */

function cardsQuery(view, query) {
  // A page size the person chose in the footer (LV2-6: the cards have the
  // list's page row) goes over the cards' own 24.
  const asked = Number(cardsOptions(view).per_page ?? view._cardsPageSize);
  const perPage = Number.isSafeInteger(asked) && asked > 0 ? asked : CARDS_PER_PAGE;
  view.query.per_page = perPage;
  query.per_page = perPage; // Switched in from another kind (LV2-8): the page holding the record that
  // was first on screen, in the cards' page size.

  if (Number.isSafeInteger(view._keepFirst)) {
    query.page = view.query.page = Math.floor((view._keepFirst - 1) / perPage) + 1; // The rows on screen start from this page («1–24 из 48»).

    if (!view.continuing) view._runStart = query.page;
    view._keepFirst = null;
  }

  query.window = {
    page: Number.isSafeInteger(query.page) && query.page > 0 ? query.page : 1,
    per_page: perPage
  };
  return query;
}
/** The cards' part of an answer: layouts.cards of the view's settings. */

function acceptCards(view, data) {
  const layouts = data?.view_config?.layouts ?? data?.layouts;
  if (layouts?.cards && typeof layouts.cards === "object") view._cardsHostOptions = copy(layouts.cards);
}
/** What the view knows, given to the cards (after every answer and state). */

function syncCards(view) {
  const cards = cardsOf(view);
  if (!cards) return;
  cards.fields = view.columns ?? [];
  const own = view.ownLayoutSettings?.("cards") ?? {};
  if (view._cardsHostOptions || Object.keys(own).length) cards.options = { ...(cards.options ?? {}),
    ...(view._cardsHostOptions ?? {}),
    ...own
  };
  if (view._answered) cards.records = view.records ?? [];
  const refused = view._queryRefused === true;
  if (view.countKnown !== false && Number.isSafeInteger(view.total)) cards.setAttribute("total", String(view.total));else cards.removeAttribute("total");
  cards.setAttribute("count-known", view.countKnown === false ? "false" : "true"); // The list's paging (D1, LV2-6) draws «Показать ещё» and the pages
  // under the cards; the grid draws no button of its own then.

  if (view._viewPaging?.() != null) cards.setAttribute("has-next", "false");else if (typeof view.hasNext === "boolean" && !(view.countKnown !== false && Number.isSafeInteger(view.total))) cards.setAttribute("has-next", view.hasNext ? "true" : "false");else cards.removeAttribute("has-next");
  syncCardsState(view, view.getAttribute?.("data-state") ?? "");
  cards.setAttribute("selectable", view.selects() && !refused ? "true" : "false");
  cards.setAttribute("creatable", view.hostOffers("create-record") && !refused ? "true" : "false");
  cards.actions = (view.bulkActions ?? []).map(item => ({
    id: item.id ?? item.value,
    text: item.label ?? item.text ?? item.id ?? item.value,
    icon: item.icon
  }));
  cards.current = view._current ?? "";
  if (view.controlSize) cards.setAttribute("size", view.controlSize);
  if (!cards.hasAttribute("aria-label") && view.getAttribute("aria-label")) cards.setAttribute("aria-label", view.getAttribute("aria-label"));
}
/** The view's data state on the cards: loading, empty (and why), error, no-access. */

function syncCardsState(view, state) {
  const cards = cardsOf(view);
  if (!cards || !state) return;
  if (state === "empty") cards.emptyContext = view._emptyContext();else if (state === "error") cards.emptyContext = {
    kind: "error",
    ...view._errorContext()
  };else if (view._queryRefused) cards.emptyContext = {
    kind: "no-access",
    ...(view._queryMessage ? {
      message: view._queryMessage
    } : {})
  }; // A «Показать ещё» that failed gives its button back.

  if (state !== "loading" && cards._loadingMore && view._answered) cards.records = view.records ?? [];
  const kind = view._queryRefused && state !== "loading" ? "no-access" : state;
  if (cards.getAttribute("data-state") !== kind) cards.setAttribute("data-state", kind);
}
/** The cards' events, answered as the table's are. */

function onCardsEvent(view, event) {
  const cards = event.target?.closest?.(CARDS_TAG);
  if (!cards || cards !== cardsOf(view)) return undefined;
  const detail = event.detail ?? {};

  switch (event.type) {
    case "sf-view-cards-open":
      return view._openRecord(String(detail.id), {
        action_id: "view",
        record_ids: [String(detail.id)],
        record_id: String(detail.id)
      }, Number.isInteger(detail.picture) ? {
        picture: detail.picture,
        picture_src: String(detail.picture_src ?? "")
      } : {}, {
        ask: detail.trigger !== "api"
      });

    case "sf-view-cards-more":
      return view.changeQuery({
        page: (Number(view.query.page) || 1) + 1
      }, "show-more");

    case "sf-view-cards-select":
      {
        view._cardsSelection = Array.isArray(detail.ids) ? detail.ids.map(String) : []; // The cards keep every page's marks (keep-selection): their list is
        // the person's marks (LV2-2); «Выбрать все N» on their bar is the
        // list's «for all» (LV2-7), as on the table's.

        const known = new Map([...(view.markedIds ?? []).map(id => [String(id), id]), ...(view.records ?? []).map(record => [String(record.id), record.id])]);
        view._marks = null;
        view._noteMarks?.([], view._cardsSelection.map(id => known.has(id) ? known.get(id) : id)); // While the answer to the switch is on its way, this is what is held for it.

        if (view._ownHeld) view._ownHeld = view.markedIds;
        if (detail.all === true) view._setForAll?.(true);else if (detail.all === false) view._endForAll?.(); // Under their own «all» the cards not in the list are marked too.
        else if (!cards.allSelected) view._takenOff?.((view.records ?? []).map(record => record.id), view._cardsSelection);
        view._countMarks?.(view._cardsSelection.length);
        view._renderBulkBand?.();
        return undefined;
      }

    case "sf-view-cards-apply":
      {
        // The cards say ids as text; the records keep the host's own.
        const ids = (detail.ids ?? []).map(id => (view.records ?? []).find(record => String(record.id) === String(id))?.id ?? id); // «Выбраны все N» (LV2-7): the action under the filter, as the table's bar asks it.

        if (detail.scope === "all") return view._applyToAll(String(detail.action));
        const kept = new Map(view.markedIds.map(id => [String(id), id]));
        return view._action({
          action_id: String(detail.action),
          record_ids: ids.map(id => kept.get(String(id)) ?? id)
        }, {
          selectedBulk: detail.scope !== "record"
        });
      }

    case "sf-view-cards-create":
      return view._raise("view.create_record", {
        item: null
      });

    case "sf-view-cards-reset":
      return view.changeQuery({
        search: "",
        filters: {}
      }, "filter");

    case "sf-view-cards-refresh":
      return view.refresh("retry");

    default:
      return undefined;
  }
}
/** Whether the cards have drawn (the first paint stays until they have). */

function cardsDrawn(view) {
  const cards = cardsOf(view);
  return Boolean(globalThis.customElements?.get?.(CARDS_TAG) && cards?.querySelector?.(".sf-view-cards > *"));
}
/**
 * The cards' first paint (CD-2): a grid of cards of the cards' own lengths,
 * a cover frame where the options give one, no table and no page row.
 */

function cardsSkeleton(view, bar) {
  const cards = cardsOf(view);
  const options = cardsOptions(view);
  const size = ["s", "m", "l"].includes(cards?.getAttribute?.("card-size")) ? cards.getAttribute("card-size") : ["s", "m", "l"].includes(options.size) ? options.size : "m";
  const cover = options.cover_field !== null; // The title, then the fields one under the other, each its label over its
  // value (D3): as many as the view names (four at most), else two.

  const count = Array.isArray(options.card_fields) ? Math.min(4, options.card_fields.length) : 2;
  const label = options.card_labels === false ? "" : '<i class="sf-skeleton-text" data-part="label"></i>';
  const fields = count ? `<span data-part="fields">${`<span>${label}${bar}</span>`.repeat(count)}</span>` : "";
  const card = `<div>${cover ? '<span data-part="cover"></span>' : ""}${bar}${fields}</div>`;
  return `<div class="sf-data-view-skeleton-cards" data-card-size="${size}"${cover ? "" : " data-flat"}>${card.repeat(FIRST_PAINT_CARDS)}</div>`;
}

/***/ },

/***/ "dc0227f16aec"
(module, __webpack_exports__, __webpack_require__) {

__webpack_require__.a(module, async (__webpack_handle_async_dependencies__, __webpack_async_result__) => { try {
__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ListHead: () => (/* binding */ ListHead),
/* harmony export */   conditionActive: () => (/* binding */ conditionActive),
/* harmony export */   conditionCount: () => (/* binding */ conditionCount),
/* harmony export */   holdPresses: () => (/* binding */ holdPresses),
/* harmony export */   hostFilters: () => (/* binding */ hostFilters),
/* harmony export */   normalFilters: () => (/* binding */ normalFilters),
/* harmony export */   openedLook: () => (/* binding */ openedLook),
/* harmony export */   openedSet: () => (/* binding */ openedSet),
/* harmony export */   orderOf: () => (/* binding */ orderOf),
/* harmony export */   sameCondition: () => (/* binding */ sameCondition),
/* harmony export */   sameFilters: () => (/* binding */ sameFilters),
/* harmony export */   sameSet: () => (/* binding */ sameSet),
/* harmony export */   setPrint: () => (/* binding */ setPrint),
/* harmony export */   viewLevel: () => (/* binding */ viewLevel)
/* harmony export */ });
/* harmony import */ var _view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__("5ccd44f050bf");
/* harmony import */ var _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__("d4a90f53d6e7");
var __webpack_async_dependencies__ = __webpack_handle_async_dependencies__([_view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_0__, _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__]);
([_view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_0__, _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__] = __webpack_async_dependencies__.then ? (await __webpack_async_dependencies__)() : __webpack_async_dependencies__);
/* harmony import */ var _view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(_view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_0__);
/* harmony import */ var _view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__);
// The list head of sf-view (head="list"; owner decisions C297, C299, C300,
// C301; ui-control research 2026-11-17-list-head-filters, sections 5-7).
//
// The head by zones (owner C393, C394; ui-control views-switcher study,
// option D, VZ-1):
//   the title row  -- the list name only (the favourites star is the page
//                     header's, VS-10; the number of records is the footer's,
//                     C388);
//   the head row   -- what to do: the view toggle (a quiet view_quilt icon,
//                     first), «Filter» with its bookmark, the filter fields,
//                     «Clear», the search (up to 20rem), «Create» and the list
//                     menu «⋯» (only for those the host allows);
//   the view zone  -- below the head row in its own frame, opened and closed
//                     by the view toggle and remembered per person: the open
//                     view's name and menu (by level), the display kind,
//                     «Customize view» and «Changed» with save and reset.
// The toggle's name and tooltip say «View: <name>»; a dot says the view has
// changes not saved for everyone; it is tinted while a view other than the
// default is open; pressed while the zone is open.
// On a phone (the view narrower than 600 px, where the table turns into the
// compact list) the head row is the view toggle, «Filter», the search, «+»
// and «⋯»; the zone holds the name, a display-kind icon and «Customize view»;
// the filter fields are one row that scrolls sideways; every window is a
// bottom sheet (sf-drawer).
//
// Everything drawn is a SIMAI Framework part: sf-button, sf-button-icon,
// sf-segmented, sf-badge, sf-input, sf-popover, sf-drawer, sf-tabs,
// sf-checkbox, sf-radio, sf-icon and the shared menu (SF.menu.open). A filter
// field's window is the Framework's own filter template
// (SF.fieldRenderers.renderFilterField): the conditions of each type -- the
// date periods of C293, the money conditions of C294 -- are the pair's, not
// this file's.
//
// The state is the view's query: which fields are chosen
// (query.filters_chosen), their conditions (query.filters), the open saved
// filter (query.saved_filter), the view and its display kind (query.view) and
// the search. The head draws it and changes it through view.changeQuery; the
// host's echo is what the head shows next. The writes are the study's server
// objects (section 7) raised through the view's port -- filter.save,
// filter.update, filter.rename, filter.share, filter.default, filter.delete,
// settings.save -- a draft until the joint view-config/1
// contract settles the wire format (ui-control research
// 2026-11-17-views-architecture/view-config-1-draft.md).

 // The prefix of a host action's row in «⋯» (view round 35).

const HOST_ACTION = "host:";
const PHONE_WIDTH = 600; // An element's content box width: its border box less its inline padding and
// borders (0 where it draws no box, display: contents).

function contentWidth(element) {
  const width = element?.getBoundingClientRect?.().width || 0;
  if (!width) return 0;
  const style = globalThis.getComputedStyle?.(element);
  if (!style) return width;
  const less = ["paddingInlineStart", "paddingInlineEnd", "borderInlineStartWidth", "borderInlineEndWidth"].reduce((sum, key) => sum + (Number.parseFloat(style[key]) || 0), 0);
  return Math.max(0, width - less);
} // The width a head part takes on one line (view round 12, VHF-3 refined): a
// box laid out by itself is read as drawn; a display: contents host (every
// sf-button, sf-button-icon, sf-popover) has no box of its own, so its laid
// children are summed -- the hosts measured 0 and the one-row test came out
// about 200 px short. A line of parts is the parts and the gaps between them;
// the search counts at its 20rem (C297), whatever it is stretched to.


function lineWidth(container, search) {
  if (!container) return 0;
  const style = globalThis.getComputedStyle?.(container);
  const gap = Number.parseFloat(style?.columnGap) || 0;
  const items = [];

  const collect = node => {
    for (const child of node.children) {
      if (child.hidden) continue;
      const look = globalThis.getComputedStyle?.(child);
      if (!look || look.display === "none" || look.position === "absolute" || look.position === "fixed") continue;

      if (look.display === "contents") {
        collect(child);
        continue;
      }

      items.push(child);
    }
  };

  collect(container);
  let sum = 0;
  let count = 0;

  for (const item of items) {
    const width = item.matches?.(".sf-view-head-search") ? search : item.matches?.(".sf-view-head-start, .sf-view-head-end, .sf-view-head-fields") ? lineWidth(item, search) : item.getBoundingClientRect().width;
    if (!(width > 0)) continue;
    sum += width;
    count += 1;
  }

  return sum + gap * Math.max(0, count - 1);
} // One part's width on its line: its box, or its laid children where it draws
// none (display: contents).


function partWidth(node) {
  if (!node || node.hidden) return 0;
  const look = globalThis.getComputedStyle?.(node); // Out of the line: not drawn, or laid over it (a folded sf-segmented
  // keeps its buttons' group absolute beside the select it shows).

  if (look?.display === "none" || look?.position === "absolute" || look?.position === "fixed") return 0;
  if (look?.display !== "contents") return node.getBoundingClientRect().width;
  let sum = 0;
  let count = 0;

  for (const child of node.children) {
    const width = partWidth(child);

    if (width > 0) {
      sum += width;
      count += 1;
    }
  }

  const gap = Number.parseFloat(look?.columnGap) || 0;
  return sum + gap * Math.max(0, count - 1);
} // The display kinds' width on one line. sf-segmented folds itself into a
// select where its line has no room (data-sf-folded, its buttons still laid
// out, inert): the strip reads the buttons' line then, so the kinds fold into
// the strip's kind menu instead (VM-1) and do not squeeze the views button.


function kindsLineWidth(kinds) {
  if (!kinds?.hasAttribute?.("data-sf-folded")) return partWidth(kinds);
  const group = kinds.querySelector(".sf-button-group");
  const buttons = group ? [...group.querySelectorAll(":scope > button")].map(node => node.getBoundingClientRect()).filter(box => box.width > 0) : [];
  if (!buttons.length) return partWidth(kinds);
  const look = globalThis.getComputedStyle?.(group);
  const edges = ["paddingInlineStart", "paddingInlineEnd", "borderInlineStartWidth", "borderInlineEndWidth"].reduce((sum, key) => sum + (Number.parseFloat(look?.[key]) || 0), 0);
  return Math.max(...buttons.map(box => box.right)) - Math.min(...buttons.map(box => box.left)) + edges;
} // Whether the page's sheets hold the Framework's toggle look (see
// ListHead.toggleAppearance). Found once, it stays found; not found, it is
// asked again only when the page has more sheets than at the last look.


let toggleFound = false;
let toggleSheets = -1;

function frameworkToggle() {
  if (toggleFound) return true;
  const sheets = globalThis.document?.styleSheets;
  if (!sheets || sheets.length === toggleSheets) return false;
  toggleSheets = sheets.length;

  const holds = rules => {
    for (const rule of rules ?? []) {
      if (rule.selectorText?.includes("sf-icon-button--toggle")) return true;
      if (rule.cssRules && holds(rule.cssRules)) return true;
    }

    return false;
  };

  for (const sheet of sheets) {
    let rules = null;

    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }

    if (holds(rules)) return toggleFound = true;
  }

  return false;
}

let ZONE_IDS = 0;
const KINDS = {
  table: "table_rows",
  board: "view_kanban",
  cards: "grid_view",
  calendar: "calendar_month",
  list: "view_list",
  tree: "account_tree"
};
const LIST_TYPES = new Set(["choice", "choices", "multi-select", "single-select", "user", "boolean", "record", "relation", "lookup", "entity-multi-select", "entity-single-select", "file", "color"]); // The person themself: the Framework gives this value its row and its word.

const ME = "@me"; // The conditions of one value a list holds, and its own names of them.

const LISTED = new Map([["eq", "in"], ["neq", "not_in"], ["ne", "not_in"], ["not_eq", "not_in"]]);
const DATE_TYPES = new Set(["date", "datetime", "date-range", "period"]);

const esc = text => String(text ?? "").replace(/[&<>"']/gu, letter => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[letter]);

const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null); // A field's type, from any of the names a host writes it under.


function fieldType(field) {
  if ((0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.isSecret)(field)) return "password";
  return String(field?.filter?.control || field?.propertyType || field?.property_type || field?.type || field?.dataType || "text");
} // The conditions that are whole without a value, the former ones included.


const WHOLE_CONDITIONS = new Set(["empty", "not_empty", "not-empty", "today", "week", "month"]); // Whether a condition picks anything: a list with values, a value that is not
// empty, or an operator that needs none (a period carries its name; empty and
// not empty carry true).

function conditionActive(entry) {
  if (!entry || typeof entry !== "object") return false;
  if (Array.isArray(entry.values)) return entry.values.length > 0;
  if (WHOLE_CONDITIONS.has(entry.operator)) return true;
  const value = entry.value;
  if (Array.isArray(value)) return value.some(item => item !== "" && item != null);
  if (value === true || value === false) return true;
  return value !== undefined && value !== null && String(value).trim() !== "";
} // How many values a filter field has chosen (C300): the number of a list's
// values, else one.

function conditionCount(entry) {
  if (!conditionActive(entry)) return 0;
  return Array.isArray(entry.values) ? entry.values.length : 1;
} // A condition as text that reads the same however a host wrote it back: the
// order of its keys, a number for its digits, the order of a list's values.

function conditionText(value, key = "") {
  if (Array.isArray(value)) {
    const parts = value.map(item => conditionText(item));
    return `[${(key === "values" ? parts.sort() : parts).join()}]`;
  }

  if (value && typeof value === "object") {
    return `{${Object.keys(value).filter(name => value[name] !== undefined).sort().map(name => `${JSON.stringify(name)}:${conditionText(value[name], name)}`).join()}}`;
  }

  return JSON.stringify(typeof value === "number" ? String(value) : value ?? null);
}

const sameCondition = (a, b) => conditionText(a) === conditionText(b); // A condition as the Framework names it now: today, week and month are periods
// by name, not-empty is not_empty (view-common/present-names.js). As it is where the
// renderers are not loaded, or are of an edition that knows the former names alone.

const normalEntry = entry => (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.pageKnows)() ? (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.presentEntry)(entry) : entry; // A field and its condition on their way to the page's renderers.
// A password is said as one to every edition.


const givenField = field => (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.pageKnows)() || (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.isSecret)(field) ? (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.presentFilter)(field) : field;

const givenEntry = (field, entry) => (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.pageKnows)() ? (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.presentEntry)(entry, field) : entry;

const normalFilters = filters => Object.fromEntries(Object.entries(filters ?? {}).map(([key, entry]) => [key, normalEntry(entry)])); // A condition as the host takes it: by filter.operators of its field. A host
// that names a former condition and not the present one is sent the former; one
// that names eq and not in is sent «yes» or «no» as eq. Without the list, or
// where the list has no word for it, the condition goes as it is.

function hostEntry(entry, field) {
  const operators = field?.filter?.operators;
  const now = normalEntry(entry);
  if (!Array.isArray(operators) || !now || typeof now !== "object" || Array.isArray(now) || operators.includes(now.operator)) return now;

  for (const operator of operators) {
    const read = normalEntry({
      operator
    });
    if (read.operator !== now.operator || read.value !== undefined && read.value !== now.value) continue;
    return { ...now,
      operator,
      ...(read.value === undefined ? {} : {
        value: null
      })
    };
  }

  const [only, ...more] = now.operator === "in" && Array.isArray(now.values) ? now.values : [];
  return typeof only === "boolean" && !more.length && operators.includes("eq") ? {
    operator: "eq",
    value: only
  } : now;
}

const hostFilters = (filters, fields) => Object.fromEntries(Object.entries(filters ?? {}).map(([key, entry]) => {
  const own = fields.filter(one => one?.key === key);
  return [key, own.length ? hostEntry(entry, own.find(one => Array.isArray(one.filter?.operators))) : entry];
})); // Two conditions compared: in the present names, «yes» as eq the same as in.

function comparable(entry) {
  const now = normalEntry(entry);
  if (now?.operator === "eq" && typeof now.value === "boolean") return {
    operator: "in",
    values: [now.value]
  };
  return WHOLE_CONDITIONS.has(now?.operator) ? {
    operator: now.operator
  } : now;
} // A saved filter's fields, and whether two sets hold the same: the same
// fields and the same conditions that pick anything.


const setFields = set => Array.isArray(set?.fields) ? set.fields.map(String) : Object.keys(set?.filters ?? {});

const activeOnly = filters => Object.fromEntries(Object.entries(filters ?? {}).filter(([, entry]) => conditionActive(entry)).map(([key, entry]) => [key, comparable(entry)]));

const sameFilters = (a, b) => sameCondition(activeOnly(a), activeOnly(b));
const sameSet = (a, b) => sameFilters(a?.filters, b?.filters) && same(setFields(a).sort(), setFields(b).sort()); // The copy of a saved filter as it was opened (sf-view _openedFilter).

const setPrint = set => conditionText({
  fields: setFields(set).sort(),
  filters: activeOnly(set?.filters)
});
const openedSet = item => ({
  id: String(item.id),
  fields: setFields(item),
  filters: copy(item.filters ?? {}),
  revision: item.revision ?? null
}); // An order as {key, direction}, by the port's names or view-config's (field,
// dir).

const orderOf = sort => (Array.isArray(sort) ? sort : []).filter(one => one && (one.key ?? one.field) != null).map(one => ({
  key: String(one.key ?? one.field),
  direction: String(one.direction ?? one.dir ?? "asc").toLowerCase()
})); // The copy of a saved view as it was opened (sf-view _openedLook): its filter
// fields and display kind, which «Изменено» compares with, its order, null
// where it keeps none, its revision, and a print of its contents, which tells
// whether it was changed elsewhere.

const keptFields = view => Array.isArray(view?.settings?.filter_fields) ? view.settings.filter_fields.filter(key => typeof key === "string") : null;

const openedLook = view => {
  const kind = view?.settings?.layout ?? view?.layout;
  const order = orderOf(view?.query?.sort);
  let print = 5381;

  for (const letter of conditionText({
    settings: view?.settings ?? {},
    layout: view?.layout ?? {},
    ...(order.length ? {
      order
    } : {})
  })) print = (print * 33 + letter.codePointAt(0)) % 4294967296;

  return {
    key: String(view.key),
    revision: view.revision ?? null,
    print,
    fields: keptFields(view),
    order: order.length ? order : null,
    kind: typeof kind === "string" && kind ? kind : null
  };
}; // The level of a saved view: system, shared, personal, or "" where it names none.

const viewLevel = view => {
  const level = String(view?.level ?? view?.kind ?? ""); // package is simai.dataview-port 1.15.0's name of system, read as
  // system until 2027-01-01 (port 1.16.0, journal
  // value-dataview-saved-view-level-package-to-system).

  if (level === "system" || level === "package") return "system";
  if (level === "personal" || level === "own" || view?.mine === true) return "personal";
  return level === "shared" || level === "all" ? "shared" : "";
}; // Whether a set or a view changed elsewhere since it was opened and no other
// revision says so: the host cannot answer a conflict, so the view does.
// told is what the person was told of (sf-view _toldOf): the contents, by their
// print, so other contents are told of again; true, the revision the host named,
// which it checks itself; "unnamed", a conflict that named neither.

const quietlyMoved = (opened, item, differs, print) => differs && opened.told !== true && opened.told !== print && (opened.told === "unnamed" || opened.revision === null || String(item.revision ?? "") === String(opened.revision)); // The head over a list left (_layListLeft): what is shut while the new list is
// read, and what stays shut until it has answered -- the views and the saves.


const LIST_READ = "[data-filter-group], .sf-view-head-filter-icon, [data-fields], [data-filter-undo-line], [data-zone]";
const LIST_KEPT = "[data-views], [data-filter-save], .sf-view-head-changed"; // Takes the presses off a node and gives them back. An inert the page wrote is
// the page's own and stays.

const HELD = new WeakSet();
function holdPresses(node, on) {
  if (on && !node.hasAttribute?.("inert")) {
    HELD.add(node);
    node.setAttribute?.("inert", "");
  } else if (!on && HELD.delete(node)) node.removeAttribute?.("inert");
}
class ListHead {
  // view: the sf-view; text(key): its words; raise(intent, payload): its port;
  // OptionNames: the names of fields whose options are at an address
  // (view-common/options-source.js).
  constructor(view, {
    text,
    raise,
    OptionNames = null
  }) {
    this.view = view;
    this.text = text;
    this.raise = raise;
    this.names = OptionNames && new OptionNames({
      values: field => this._unlisted(field, this.filters[field.key]),
      language: () => String((this.view.closest?.("[lang]") ?? globalThis.document?.documentElement)?.getAttribute?.("lang") ?? ""),
      said: () => this._sayNames(),
      unavailable: () => this.text("headUnavailable"),
      searchable: (field, on) => this._setSearchRow(field, on)
    });
    this.description = null;
    this.mode = null;
    this.open = null;
    this.temp = {};
    this.optionSearch = {};
    this.tab = {
      filter: "saved"
    };
    this.root = null; // The view's width crossing the phone line rebuilds the head, which
    // changes the view's height inside its own observer: the rebuild waits
    // for the next frame, and the window said «ResizeObserver loop
    // completed with undelivered notifications» at every crossing (V5
    // note, review page 2026-11-24). The row is laid at once otherwise.

    this._onResize = () => {
      if (this._modeOf() === this.mode) return this._layRow();
      if (this._measureFrame) return;

      const later = globalThis.requestAnimationFrame ?? (run => globalThis.setTimeout(run, 16));

      this._measureFrame = later(() => {
        this._measureFrame = null;
        if (this.root?.isConnected) this._measure();
      });
    };

    this._onPartsResize = () => this._layRow();

    this._onHeadResize = () => this._layStick();
  } // ---------- lifecycle ----------


  attach() {
    if (this.root?.isConnected) return this;
    const root = this.view.querySelector(':scope > [slot="head"][data-sf-view-head]') ?? document.createElement("div");
    root.setAttribute("slot", "head");
    root.setAttribute("data-sf-view-head", "");
    root.className = "sf-view-head";
    if (!root.isConnected) this.view.prepend(root);
    this.root = root;
    root.addEventListener("click", event => this._onClick(event));
    root.addEventListener("input", event => this._onInput(event));
    root.addEventListener("keydown", event => this._onKey(event));
    root.addEventListener("change", event => this._onChange(event));
    root.addEventListener("sf-input-field-reset", event => this._onSearchReset(event));
    root.addEventListener("sf-popover-open", event => this._onPopoverOpen(event));
    root.addEventListener("sf-popover-closed", event => this._onPopoverClosed(event));
    root.addEventListener("sf-button-select", event => this._onCreateSelect(event));
    root.addEventListener("sf-button-press", event => this._onCreatePress(event)); // VL-89: on the phone the chip row scrolls sideways by touch; a mouse
    // wheel over it (a narrow desktop window) turns into the same sideways
    // scroll while the row has more to show, so every chip is reachable.

    root.addEventListener("wheel", event => this._onFieldsWheel(event), {
      passive: false
    });
    this._resize = typeof ResizeObserver === "function" ? new ResizeObserver(this._onResize) : null;
    this._resize?.observe(this.view);
    this._parts = typeof ResizeObserver === "function" ? new ResizeObserver(this._onPartsResize) : null;
    this._partsSeen = null;
    this._stick = typeof ResizeObserver === "function" ? new ResizeObserver(this._onHeadResize) : null;
    this._stick?.observe(root);

    this._measure();

    return this;
  } // What of the head holds the top while the list scrolls (C328, VHF-15):
  // all of it but the title row, which leaves. Written on the view's layout
  // in its shadow (the light DOM keeps its markup): the head part's sticky
  // offset, minus the title row and the gap under it, and the height that
  // stays, under which the table's head sticks. Read when the head changes
  // size, never while the list scrolls.


  _layStick() {
    const root = this.root;
    const layout = this.view.shadowRoot?.querySelector?.('[part="layout"]');
    if (!root || !layout) return;
    const title = root.querySelector(":scope > .sf-view-head-title");
    const titleHeight = title ? title.getBoundingClientRect().height : 0; // R13 (VL-112, view round 23 V2): the stuck head keeps an inset above
    // the search, the head's own row gap (the room between the search
    // and the chips): only the title row leaves, the gap under it stays,
    // painted by the head's own surface.

    const away = titleHeight > 0 ? Math.round(titleHeight) : 0;
    const stays = Math.max(0, Math.round(root.getBoundingClientRect().height) - away);

    const set = (name, value) => {
      if (layout.style.getPropertyValue(name) !== value) layout.style.setProperty(name, value);
    };

    set("--sf-view--head-offset", `${-away}px`); // Under the page's fixed bar, where the Admin set's shell has one
    // (AN-3): the table's head sticks below it as the list head does.
    // Without the title row (no-heading) the stuck head stands one row
    // gap lower (--sf-view--head-inset, the view's sheet; 0 otherwise).

    set("--sf-view--stuck-head", `calc(var(--sf-admin-shell-stick, 0px) + var(--sf-view--head-inset, 0px) + ${stays}px)`);
  }

  detach() {
    if (this._measureFrame) (globalThis.cancelAnimationFrame ?? globalThis.clearTimeout)(this._measureFrame);
    this._measureFrame = null;
    if (this._rowFrame) (globalThis.cancelAnimationFrame ?? globalThis.clearTimeout)(this._rowFrame);
    this._rowFrame = null;
    this._resize?.disconnect();
    this._kindsWatch?.disconnect();
    this._kindsWatched = null;
    this._resize = null;
    this._parts?.disconnect();
    this._parts = null;
    this._partsSeen = null;
    this._stick?.disconnect();
    this._stick = null;
    this._listsWatch?.disconnect();
    this._listsWatch = null;
    const layout = this.view.shadowRoot?.querySelector?.('[part="layout"]');
    layout?.style.removeProperty("--sf-view--head-offset");
    layout?.style.removeProperty("--sf-view--stuck-head");

    this._waitFocus(null);

    this.names?.clear();
    this.root?.remove();
    this.root = null;
    this.mode = null;
  } // The host's description of the list (the adapter's describe(), draft
  // view-config/1 section 2): fields, layouts, permissions; asked once per port.
  // The answer's promise is kept (described) for whoever needs the layouts
  // before acting: the view opening the person's last view.


  describe(port) {
    if (!port || this._describedPort === port) return this.described ?? Promise.resolve();
    this._describedPort = port;
    this.described = this._describe(port);
    return this.described;
  }

  async _describe(port) {
    let described = null;

    try {
      described = typeof port.describe === "function" ? await port.describe() : port.describe ?? null;
    } catch (error) {
      globalThis.console?.warn?.(`sf-view: the host's describe() failed; the head shows what the answers give (${error?.message ?? error}).`);
    }

    if (described && typeof described === "object") {
      this.description = copy(described);
      this.render();
    }
  } // The head answers to the width the list has, not to the view's box: a
  // record card docked beside the list pads the view by its own width
  // (data-sf-drawer-dock-host), and the head measured the whole box -- a
  // desktop head over a list the table had already turned into rows, in
  // what the card left of it (view round 12, VHF-5). The view's content
  // box is the list's own width, the one sf-view-table measures too.


  _modeOf() {
    const width = contentWidth(this.view) || globalThis.innerWidth || 0;
    return width > 0 && width < PHONE_WIDTH ? "phone" : "desktop";
  }

  _measure() {
    const mode = this._modeOf();

    if (mode !== this.mode) {
      this.mode = mode;

      this._build();
    }

    this._layRow();
  } // The head row has two states only (view round 12, VHF-3 refined, owner
  // remark via DEV msg-c31ccebd): everything on one row while «Filter», its
  // fields, the search at 20rem, «Create» and the menu fit; else two rows,
  // the search across the width on top with «Create» and the menu at its
  // end, «Filter» and the fields wrapping below. No third state (the search
  // alone at the end of a second row). The parts are watched, so a field
  // added or closed decides it again.


  _layRow() {
    const root = this.root;
    if (!root?.isConnected) return;
    const row = root.querySelector(":scope > .sf-view-head-row");
    const start = row?.querySelector(":scope > .sf-view-head-start");
    const end = row?.querySelector(":scope > .sf-view-head-end");

    if (this.mode !== "desktop" || !row || !start || !end) {
      root.removeAttribute("data-stacked");

      this._layZone();

      return;
    } // Each part is observed once (LV4-2): observing it again in the
    // observer's own callback fired the callback again at once, and the
    // head ran this ~57 times a second with "ResizeObserver loop" errors.


    if (this._parts) {
      const now = new Set([...row.querySelectorAll(".sf-view-head-join, .sf-view-head-fields > *, .sf-view-head-zone-toggle > *, .sf-view-head-create > *, .sf-view-head-more > *"), ...root.querySelectorAll(":scope > [data-zone] > .sf-view-head-zone-end, :scope > [data-zone] > :not(.sf-view-head-zone-end) button")]);
      const seen = this._partsSeen ??= new Set();

      for (const part of seen) if (!now.has(part)) {
        this._parts.unobserve(part);

        seen.delete(part);
      }

      for (const part of now) if (!seen.has(part)) {
        this._parts.observe(part);

        seen.add(part);
      }
    }

    const room = contentWidth(row);
    if (!(room > 0)) return;
    const rem = Number.parseFloat(globalThis.getComputedStyle?.(document.documentElement)?.fontSize) || 16;
    const search = 20 * rem;
    const gap = Number.parseFloat(globalThis.getComputedStyle?.(row)?.columnGap) || 0;
    const startWidth = lineWidth(start, search);
    const need = (startWidth > 0 ? startWidth + gap : 0) + lineWidth(end, search); // Half a pixel of rounding is not a reason to fold the row.

    const stacked = need > room + 0.5;
    if (stacked !== root.hasAttribute("data-stacked")) root.toggleAttribute("data-stacked", stacked);

    this._layZone();

    this.view?._scheduleShape?.();
  } // The row laid once more at the start of the next frame (view round 25,
  // DEV r24 acceptance N4). render() lays it at once, but the parts drawn
  // by SIMAI Framework (the chips' sf-button, the view toggle's and the
  // menu's sf-button-icon, «Создать») draw their buttons after it, and a
  // part not drawn yet measures 0 and is left out: on a cold load the row
  // read as fitting, the first frame was painted on one line with the end
  // wrapped under it, and the row stacked a frame later -- start and end
  // traded places once (CLS 0.09 at 1440, 0.04 at 768 on the polygon). A
  // frame callback runs before that frame's layout and paint, and by then
  // the parts are drawn, so the first frame painted has the row's final
  // state.


  _layRowNextFrame() {
    if (this._rowFrame) return;

    const next = globalThis.requestAnimationFrame ?? (fn => globalThis.setTimeout(fn, 16));

    this._rowFrame = next(() => {
      this._rowFrame = null;
      if (this.root?.isConnected) this._layRow();
    });
  } // The view strip is one line (VM-1, view round 15): a record docked
  // beside the list narrows it, and the strip wrapped «Колонки» and «Вид»
  // to a second line, moving every row of the list down 40 px. Where the
  // display kinds no longer fit beside the rest, they fold into the strip's
  // kind menu (the icon of the kind shown, the kinds in its menu); they come
  // back once the strip has their room again. The strip keeps one line's
  // height either way (head.css, no wrap), so folding changes nothing
  // outside it. Only a strip that does not fit even folded may wrap.
  // Laid in the next frame (VM-2): folded inside the observers, the kinds'
  // sf-segmented answered being hidden in the same frame and the browser
  // reported a «ResizeObserver loop». The strip keeps its one line's height
  // meanwhile, so the frame between moves nothing below it.


  _layZone() {
    if (this._zoneFrame) return;

    const next = globalThis.requestAnimationFrame ?? (fn => globalThis.setTimeout(fn, 16));

    this._zoneFrame = next(() => {
      this._zoneFrame = null;
      if (this.root?.isConnected) this._layZoneNow();
    });
  }

  _layZoneNow() {
    const root = this.root;
    const zone = root?.querySelector?.(":scope > [data-zone]");
    if (!zone) return;
    const kinds = zone.querySelector(":scope > [data-kinds]");
    const menu = zone.querySelector(":scope > sf-button-icon.sf-view-head-kind-menu");
    const many = this.kinds.length > 1; // sf-segmented folds itself into a select a frame later, which no
    // size observed here shows: its mark (data-sf-folded) is watched.

    if (kinds && this._kindsWatched !== kinds && typeof MutationObserver === "function") {
      this._kindsWatch ??= new MutationObserver(() => this._layZone());

      this._kindsWatch.disconnect();

      this._kindsWatch.observe(kinds, {
        attributes: true,
        attributeFilter: ["data-sf-folded"]
      });

      this._kindsWatched = kinds;
    }

    if (this.mode !== "desktop" || !kinds || !menu || !many || zone.hidden) {
      zone.removeAttribute("data-wrap");
      if (this.mode !== "desktop" && this._kindsFolded) this._kindsFolded = false;
      return;
    }

    const room = contentWidth(zone);
    if (!(room > 0)) return;
    const gap = Number.parseFloat(globalThis.getComputedStyle?.(zone)?.columnGap) || 0; // The kinds' own width, read while they are drawn (shown for the read
    // where they are folded; no frame is drawn in between).

    const folded = this._kindsFolded === true; // The parts are read at their own widths: on one line the strip
    // shrinks them (the views button truncates) and the line would seem
    // to fit until sf-segmented folded itself a frame later, inside the
    // observers, in a loop (VM-2). The strip is laid at max-content for
    // the read and put back before anything is drawn or observed.

    const style = zone.getAttribute("style");
    zone.style.setProperty("contain", "none");
    zone.style.setProperty("inline-size", "max-content");
    zone.style.setProperty("max-inline-size", "none");
    if (folded) kinds.hidden = false;
    const kindsWidth = kindsLineWidth(kinds);
    if (folded) kinds.hidden = true;
    const line = lineWidth(zone, 0);
    const menuWidth = partWidth(menu); // Unfolded, the line holds the kinds as drawn (a select, where
    // sf-segmented folded itself): their own line replaces that.

    const drawn = folded ? 0 : partWidth(kinds);
    if (style === null) zone.removeAttribute("style");else zone.setAttribute("style", style);
    const open = folded ? line - menuWidth + kindsWidth : line - drawn + kindsWidth;
    const shut = folded ? line : line - drawn + menuWidth; // sf-segmented folding itself says the kinds do not fit (it keeps
    // a margin of its own); folded, they come back only with a margin
    // of a space step, so the two never hand the line back and forth.

    const selfFolded = !folded && kinds.hasAttribute("data-sf-folded");
    const fold = selfFolded || (folded ? open > room - 16 : open > room + 0.5);

    if (fold !== folded) {
      this._kindsFolded = fold;
      kinds.hidden = fold;
      menu.hidden = !fold;
    }

    const wrap = fold && shut > room + 0.5;
    if (wrap !== zone.hasAttribute("data-wrap")) zone.toggleAttribute("data-wrap", wrap);
  } // Whether the head row stays one row in a list `less` px narrower than
  // now (RV4-3: a record card docked beside the list takes its width). False
  // when the row is already two rows, or on a phone head.


  fitsNarrower(less) {
    const row = this.root?.querySelector?.(":scope > .sf-view-head-row");
    const start = row?.querySelector(":scope > .sf-view-head-start");
    const end = row?.querySelector(":scope > .sf-view-head-end");
    if (this.mode !== "desktop" || !row || !start || !end || this.root.hasAttribute("data-stacked")) return false;
    const room = contentWidth(row) - less;
    const rem = Number.parseFloat(globalThis.getComputedStyle?.(document.documentElement)?.fontSize) || 16;
    const gap = Number.parseFloat(globalThis.getComputedStyle?.(row)?.columnGap) || 0;
    const startWidth = lineWidth(start, 20 * rem);
    const need = (startWidth > 0 ? startWidth + gap : 0) + lineWidth(end, 20 * rem);
    return room > 0 && need <= room + 0.5;
  } // ---------- what the head knows ----------


  get size() {
    return this.view.controlSize || "1/2";
  }

  get query() {
    return this.view.query ?? {};
  }

  get permissions() {
    return this.description?.permissions ?? {};
  } // The fields a filter can use: the host's description, else the fields the
  // host gave its table (sf-view-table filterFields), else nothing.


  get fields() {
    const described = Array.isArray(this.description?.fields) ? this.description.fields : null;
    const list = described ?? this.table?.filterFields ?? [];
    return list.filter(field => field && field.key && field.filter !== false && field.filter?.enabled !== false && this._offered(field)).map(field => ({ ...(0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.offeredField)(field),
      label: field.label ?? field.name ?? field.key
    }));
  } // VL-146 (C444 (3), view-filtering §4.7): a list offers only the fields
  // the filter standard searches -- a password only when the host turns
  // presence on (filter.presence), a compound never. The Framework's
  // filterWindow.offered says it (group build 23); a pair without it offers
  // every other field, as before.


  _offered(field) {
    if ((0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.isSecret)(field) && field.filter?.presence !== true) return false;
    const offered = globalThis.SF?.fieldRenderers?.filterWindow?.offered;
    if (typeof offered !== "function") return true;

    try {
      return offered(givenField(field)) !== false;
    } catch {
      return true;
    }
  }

  field(key) {
    return this.fields.find(field => field.key === key) ?? null;
  } // The list's table: the one the view draws, or the page's own while a
  // board is drawn instead (sf-view parks it with its filter fields and
  // create items).


  get table() {
    return this.view.table ?? this.view.querySelector?.(":scope > sf-view-table[data-sf-view-parked]") ?? null;
  } // The display kinds the host enables (describe().layouts), table first;
  // a kind whose layout is not in the running set is hidden, not shown
  // disabled (VR3-1, DEV's decision).


  get kinds() {
    const asked = Array.isArray(this.description?.layouts) ? this.description.layouts.map(String) : [];
    const kinds = asked.filter(kind => Object.hasOwn(KINDS, kind) && this.drawable(kind));
    return kinds.length ? kinds : ["table"];
  } // The kind on screen: what the view draws, however it got there -- a page
  // that wrote layout="board", view.switchLayout(), a press here (V5, DEV
  // 2026-11-24: layout="board" drew the board with «Таблица» checked, and
  // pressing «Таблица» did nothing). The query's kind only when the view
  // draws none the head offers.


  get kind() {
    const drawn = this.view.layoutKind;
    if (this.kinds.includes(drawn)) return drawn;
    const asked = this.query.view?.type;
    return this.kinds.includes(asked) ? asked : this.kinds[0];
  } // Whether the view draws a kind in this page (its layout in the running set).


  drawable(kind) {
    return typeof this.view.canDrawLayout !== "function" || this.view.canDrawLayout(kind);
  }

  kindLabel(kind) {
    return this.text(`headKind${kind[0].toUpperCase()}${kind.slice(1)}`);
  }

  get savedFilters() {
    return Array.isArray(this.view.savedFilters) ? this.view.savedFilters : [];
  } // Whether the host keeps saved filters (Larena Z-032, sf-view
  // offersSavedFilters): without it there is no «Сохранить фильтр», no
  // «Сохранить» into a set and no «Сохранённые» tab, so nothing is offered
  // that could only end in «Хост не поддерживает это действие».


  get keepsFilters() {
    return typeof this.view.offersSavedFilters === "function" ? this.view.offersSavedFilters() : true;
  }

  get savedViews() {
    return Array.isArray(this.view.savedViews) ? this.view.savedViews : [];
  }

  savedFilter(id) {
    return this.savedFilters.find(item => String(item?.id) === String(id)) ?? null;
  }

  get openFilter() {
    return this.query.saved_filter ? this.savedFilter(this.query.saved_filter) : null;
  }

  get defaultFilterId() {
    const marked = this.savedFilters.find(item => item?.default_for || item?.default === true);
    return marked ? String(marked.id) : null;
  } // The filter fields on screen: the query's (the host's echo, or the
  // person's choice), else the open view's own set (VS-8: a view keeps its
  // filter fields, settings.filter_fields; views study head.filter_fields)
  // with every field a condition is set on, else the fields with a condition.


  get chosen() {
    return this.allChosen.filter(key => this.field(key));
  } // The same with the fields the list does not describe: a saved filter's
  // own, which must not be lost where the query or the filter is written.


  get allChosen() {
    const asked = Array.isArray(this.query.filters_chosen) ? this.query.filters_chosen.map(String) : null;
    const set = Object.keys(this.query.filters ?? {});
    const saved = this.viewFilterFields(this.openView);
    return asked ?? (saved ? [...saved, ...set.filter(key => !saved.includes(key))] : set);
  } // The view on screen: the query's, else the default one.


  get openView() {
    return this.query.view?.id ? this.currentView : this.defaultView;
  } // The view on screen as it was opened (sf-view _openedLook), or null.


  lookOf(view) {
    const opened = this.view._openedLook;
    return opened && view && opened.key === String(view.key) ? opened : null;
  } // A view's own filter fields (settings.filter_fields), or null where it
  // keeps none; the open view's as it was opened.


  viewFilterFields(view) {
    const opened = this.lookOf(view);
    return opened ? opened.fields : keptFields(view);
  }

  get filters() {
    return this.query.filters ?? {};
  }

  get anyCondition() {
    return this.chosen.some(key => this._active(key, this.filters[key]));
  } // The conditions the row has no field for: on a field the list does not
  // describe or offer. A saved filter may bring one (Larena, 2026-12-23: the
  // host refused it for the right to that field, and nothing was left to
  // press). None before the list has said its fields.


  get strayConditions() {
    if (!this.fields.length) return [];
    return Object.keys(this.filters).filter(key => !this.field(key) && conditionActive(this.filters[key]));
  } // Whether «Очистить» has something to take off: a condition on screen, an
  // open saved filter (it leaves the filter, C440, VL-119), or a condition
  // that is not on screen.


  get clearable() {
    return this.anyCondition || Boolean(this.query.saved_filter) || this.strayConditions.length > 0;
  } // The Framework's filter window (C310, FO-5): SF.fieldRenderers.filterWindow
  // {open, summary} where the pair carries it; without it the head's own
  // window (the filter template in a popover) as before.


  get filterWindow() {
    const api = globalThis.SF?.fieldRenderers?.filterWindow;
    return typeof api?.open === "function" && typeof api?.summary === "function" ? api : null;
  } // Whether a field's options are asked from an address of the host.


  _addressed(field) {
    return this.names?.has(field) === true;
  } // Whether a field's condition is a list: options at an address or its own.


  _isList(field) {
    const type = fieldType(field);
    return this._addressed(field) || LIST_TYPES.has(type) && type !== "boolean" && type !== "file" && this._ownOptions(field).length > 0;
  } // A condition of one value on such a field, in the form of a list, which has
  // no word for «equals»: any of, none of. No value key is left beside the
  // values: a host may read it first. «Not equal» to several is none of too.


  _listedEntry(field, entry) {
    const value = entry?.value;
    const one = typeof value === "number" || typeof value === "string" && value.trim() !== "";
    const operator = entry?.operator ? LISTED.get(entry.operator) : null;
    const several = Array.isArray(entry?.values);
    if ((several ? operator !== "not_in" : !one) || operator === undefined || !this._isList(field)) return entry;
    if (several) return { ...entry,
      operator
    };
    const {
      value: _value,
      ...rest
    } = entry;
    return { ...rest,
      ...(operator ? {
        operator
      } : {}),
      values: [String(value)]
    };
  } // The window's answer over the condition it was given: the kept one itself
  // where nothing was changed, one value in its form, more as the list names
  // them where the field takes that.


  _givenEntry(field, entry) {
    const kept = this.filters[field?.key];

    const listed = this._listedEntry(field, kept);

    if (listed === kept || !Array.isArray(entry?.values) || entry.operator !== listed.operator) return entry;
    if (sameCondition(entry, listed)) return kept;

    if (entry.values.length === 1) {
      const {
        values: _values,
        ...rest
      } = kept;
      return { ...rest,
        value: entry.values[0]
      };
    }

    const takes = field.filter?.operators;
    const taken = !kept.operator || !Array.isArray(takes) || takes.some(name => String(name).replace("-", "_") === entry.operator);
    return taken ? entry : { ...entry,
      operator: kept.operator
    };
  } // The values of a condition that only the address can name.


  _unlisted(field, entry) {
    if (!this._addressed(field)) return [];
    const own = new Set(this._ownOptions(field).map(option => String(option.value)));
    const values = this._listedEntry(field, entry)?.values;
    return [...new Set((Array.isArray(values) ? values : []).filter(value => typeof value === "string" && value !== "" || typeof value === "number").map(String))].filter(value => value !== ME && !own.has(value));
  } // Whether a condition holds a value whose name has not come: its number is
  // not said.


  _nameless(field, entry) {
    return this._unlisted(field, entry).some(value => this.names.name(field, value) === null && !this.names.unavailable(field, value));
  } // Names have come. They are only in the tooltips, the name offered for a
  // filter and the message on a condition left out: the buttons stay as they
  // are, one may hold the focus or an open window.


  _sayNames() {
    if (!this.root) return;

    const said = this._saidFields();

    if (this._fieldsKey !== null && this._fieldsLook(said, false) === this._fieldsBare) {
      for (const inner of this.root.querySelector("[data-fields]")?.querySelectorAll("[data-field]") ?? []) {
        const node = inner.closest("sf-button") ?? inner;

        const title = this._fieldTitle(inner.getAttribute("data-field"), said);

        if (title) node.setAttribute("title", title);else node.removeAttribute("title");
      }

      if (!this._fieldsDirty) this._fieldsKey = this._fieldsLook(said);
    }

    this._sayName();

    this.view._sayRefusedAgain?.(); // The head's own window of a field, where it is the one drawn.

    if (this.open?.end) this._renderOpen();
  } // The search row of the open window, once the host has said whether it
  // searches.


  _setSearchRow(field, on) {
    const filter = this._windowGiven?.key === field.key ? this._windowGiven.filter : null;
    if (!filter || !this._maySearch(field)) return;
    filter.searchable = on;

    for (const node of globalThis.document?.querySelectorAll?.("[data-sf-filter-window] sf-input-choice") ?? []) {
      if (node.closest("[data-sf-filter-window]").getAttribute("data-sf-filter-window") === field.key) node.toggleAttribute("searchable", on);
    }
  }

  _maySearch(field) {
    return field.filter?.searchable !== false && field.filter?.search !== "off";
  } // A field with an address as its window is opened: the names known in hand,
  // the rest a page at a time. The search row is there only where the host has
  // said that it searches.


  _pagedField(field) {
    if (!this._addressed(field) || typeof field.filter.provider === "function") return this._windowField(field);

    const options = this._options(field).filter(option => !this.names.unavailable(field, String(option.value)));

    return { ...field,
      filter: { ...field.filter,
        options,
        provider: this.names.provider(field),
        searchable: this._maySearch(field) && this.names.searchable(field)
      }
    };
  } // A field as the filter window reads it: a list's options in filter.options.


  _windowField(field, entry = this.filters[field.key]) {
    if (this._addressed(field)) return { ...field,
      filter: { ...field.filter,
        options: this._options(field, entry)
      }
    };
    return LIST_TYPES.has(fieldType(field)) && !field.filter?.options && !field.options && !field.filter?.optionsSource?.items ? { ...field,
      filter: { ...(field.filter ?? {}),
        options: this._options(field)
      }
    } : field;
  } // The window's summary of a condition, in the language of the view's place;
  // null where the pair has none.


  _windowSummary(field, entry) {
    const api = field ? this.filterWindow : null;

    try {
      const listed = this._listedEntry(field, entry);

      const answer = api?.summary(givenField(this._windowField(field, listed)), givenEntry(field, listed) ?? {}, this.view);
      if (!answer || typeof answer !== "object") return null;
      const count = Number.isSafeInteger(answer.count) && answer.count > 0 ? answer.count : 0;
      return {
        active: answer.active === true,
        count,
        words: this._nameless(field, listed) ? "" : String(answer.words ?? "")
      };
    } catch {
      return null; // the summary is the pair's; the head's own words follow
    }
  } // Whether the pair's summary says this very condition. In place of one a field does
  // not have it says the field's first («содержит» for «не содержит»), of a yes-or-no
  // field the values alone. An early pair (before filterWindow.searchType) has no words
  // for a date there and reads one value of yes or no.


  _summaryKnows(field, entry) {
    const api = this.filterWindow;
    if (!api) return true;
    const recent = typeof api.searchType === "function";
    const type = fieldType(field);
    if (DATE_TYPES.has(type)) return recent;

    const listed = this._listedEntry(field, entry);

    const {
      operator,
      values
    } = givenEntry(field, listed) ?? {}; // Of a password whether it is set, and nothing a condition holds.

    if ((0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.isSecret)(field) && !["empty", "not_empty"].includes(operator)) return false;

    if (type === "boolean") {
      return (!operator || ["eq", "in", "empty", "not_empty"].includes(operator)) && (recent || !Array.isArray(values) || values.length === 1 && typeof values[0] === "boolean");
    }

    if (!operator || type === "time") return true;
    const known = api.conditions?.(givenField(this._windowField(field, listed)));
    if (!known?.length) return api.operatorLabel?.(operator) !== operator;
    return known.includes(operator) || known[0] === "in" && ["eq", "any"].includes(operator) || known[0] === "kind_in" && operator === "in";
  } // What a filter field button shows (C300, C310): the window's summary where
  // the pair has it -- colour while active, the number only above 0, the
  // words in the tooltip, where it has them for this condition -- else the head's own count and words.


  _summary(key, entry) {
    const field = this.field(key);

    const own = this._windowSummary(field, entry);

    if (own) return !own.words || this._summaryKnows(field, entry) ? own : { ...own,
      words: this._conditionWords(field, entry)
    };
    const count = conditionCount(entry);
    return {
      active: count > 0,
      count,
      words: count ? this._conditionWords(field, entry) : ""
    };
  }

  _active(key, entry) {
    return this.filterWindow ? this._summary(key, entry).active : conditionActive(entry);
  } // The open saved filter as it was opened (sf-view _openedFilter), or null
  // when the host has not given it.


  get openedFilter() {
    const opened = this.view._openedFilter;
    return opened && this.openFilter && opened.id === String(this.openFilter.id) ? opened : null;
  } // What of the query is the saved filter's: the fields and conditions the
  // person sees and its own ones. A condition the page or the host added on
  // a field the list does not describe is not. An own condition still in
  // the query stays with its field: a view opened over the filter hides the
  // chip, not the condition.


  _setOnScreen(set) {
    const own = new Set([...setFields(set), ...Object.keys(set?.filters ?? {})]);
    const chosen = this.allChosen.filter(key => own.has(key) || this.field(key));
    const filters = Object.fromEntries(Object.entries(this.filters).filter(([key, entry]) => (own.has(key) || chosen.includes(key)) && conditionActive(entry)));
    return {
      fields: [...chosen, ...Object.keys(filters).filter(key => !chosen.includes(key))],
      filters
    };
  } // What is on screen differs from the open saved filter as it was opened:
  // what another tab wrote into it meanwhile is not the person's change.


  get changed() {
    const set = this.openedFilter ?? this.openFilter;
    if (!set) return false;

    const shown = this._setOnScreen(set);

    return !sameFilters(set.filters, shown.filters) || !same(setFields(set), shown.fields);
  } // Whether «Сохранить» may write over a saved filter: it is the open one,
  // the host gave its contents (openedFilter), the list is not refused now,
  // the person changed it, and its conditions on fields the list does not
  // describe, which they cannot see, are still in the query. Changed
  // elsewhere since, it is written with the revision it was opened at, and
  // the host answers a conflict (_writeFilter).


  savable(item) {
    const opened = this.openedFilter;
    if (!item || !opened || String(item.id) !== opened.id || this.view._queryRefused === true) return false;
    if (!this.fields.length) return false;
    if (Object.keys(opened.filters).some(key => !this.field(key) && !sameCondition(comparable(opened.filters[key]), comparable(this.filters[key])))) return false;
    return this.changed;
  } // The only way over a saved filter: «Сохранить» of the row and of the
  // phone's strip, «Обновить» of its menu and of the phone's sheet.


  _writeFilter(id) {
    const item = this.savedFilter(id);
    if (!this.savable(item)) return undefined;
    const opened = this.openedFilter;
    if (quietlyMoved(opened, item, !sameSet(item, opened), setPrint(item))) return this.view._sayMoved("filter.update", {
      id: item.id
    }, item);

    const {
      fields,
      filters
    } = this._setOnScreen(opened); // Written over what another tab wrote, after the conflict was said:
    // its conditions the person cannot see stay.


    if (opened.told) {
      for (const [key, entry] of Object.entries(item.filters ?? {})) {
        if (this.field(key) || Object.hasOwn(filters, key)) continue;
        filters[key] = entry;
        if (!fields.includes(key)) fields.push(key);
      }
    }

    const kept = Object.fromEntries(Object.entries(filters).filter(([key, entry]) => !this.field(key) || this._active(key, entry)));
    return this.raise("filter.update", {
      id: item.id,
      fields,
      filters: copy(kept),
      ...(opened.revision !== null ? {
        revision: opened.revision
      } : {})
    });
  }

  get currentView() {
    const id = this.query.view?.id;
    return this.savedViews.find(view => view?.key === id) ?? this.savedViews[0] ?? null;
  }

  get createItems() {
    const items = this.table?.createItems;
    return Array.isArray(items) ? items : [];
  }

  get creatable() {
    return this.view.hostOffers("create-record") && this.view._queryRefused !== true;
  }

  get listMenu() {
    const allowed = this.permissions;
    return [allowed.record_fields ? {
      id: "record-fields",
      text: this.text("headRecordFields"),
      icon: "list_alt"
    } : null, allowed.rights ? {
      id: "rights",
      text: this.text("headRights"),
      icon: "lock"
    } : null, allowed.export ? {
      id: "export",
      text: this.text("headExport"),
      icon: "download"
    } : null].filter(Boolean);
  } // The page's own actions (view round 35): what the host gave its table
  // with setToolbarActions([{id, label, icon?, href?}]). Under head="list"
  // the table draws no toolbar, so its «⋯» was never drawn and the actions
  // were kept and never shown; the head's «⋯» shows them. The table drawn
  // or the page's own one parked beside a board, the cards, the calendar.


  get hostActions() {
    let items = null;

    try {
      items = this.table?.toolbarActions;
    } catch {
      items = null;
    }

    return Array.isArray(items) ? items.filter(item => item && item.id != null) : [];
  } // The rows of «⋯»: the host's first, a divider, then the list's own
  // three. A host row's id is prefixed, so a host action named as one of
  // the three is still the host's; one with an href is a link row.


  get listEntries() {
    const host = this.hostActions.map(item => ({
      id: `${HOST_ACTION}${item.id}`,
      text: String(item.label ?? item.id),
      ...(item.icon ? {
        icon: String(item.icon)
      } : {}),
      ...(item.href ? {
        href: String(item.href)
      } : {})
    }));
    const own = this.listMenu;
    return [...host, ...(host.length && own.length ? [{
      type: "separator"
    }] : []), ...own];
  } // The table tells the head when its host gave it other actions or create
  // items after the head was drawn (view round 35): «⋯» and the «Создать»
  // split follow at once, not at the next answer.


  _watchTable() {
    const table = this.table;

    this._tableChanged ??= () => {
      if (this.root && this.table?._listHeadChanged === this._tableChanged) this.render();
    };

    if (table && table._listHeadChanged !== this._tableChanged) table._listHeadChanged = this._tableChanged;
  } // ---------- drawing ----------
  // The rows, once per mode; render() fills them.


  _build() {
    if (!this.root) return;

    this._closeAll();

    const size = esc(this.size);
    const phone = this.mode === "phone";
    const outline = 'appearance="outline" scheme="on-surface"';

    const pop = (name, placement, trigger) => `<sf-popover data-pop="${name}" placement="${placement}" width="22rem" offset="var(--sf-space-1\\/4)">${trigger}<div slot="content" data-body></div></sf-popover>`;

    this.root.toggleAttribute("data-phone", phone); // The view zone's place in the head is one block (zone below the head
    // row); its toggle is the first part of the head row. Option D's
    // placement waits one owner confirmation: moving the toggle to the end
    // of the row is the order of these two strings.

    const toggle = `<sf-button-icon class="sf-view-head-zone-toggle" data-zone-toggle size="${size}" appearance="ghost" scheme="on-surface" icon="view_quilt" aria-controls="" hidden></sf-button-icon>`; // The owner's data menu is «⋯» (C407), not more_vert.

    const more = `<sf-button-icon class="sf-view-head-more" data-list-menu size="${size}" appearance="outline" scheme="on-surface" icon="more_horiz" aria-haspopup="menu" hidden></sf-button-icon>`; // R6 / C440 (VL-105, view round 24): a view that differs from what is
    // saved shows «Сохранить», which saves it at once -- no list behind it
    // (VL-80 and VL-99 superseded) -- and «Сбросить изменения», its own
    // small button beside it. A new view is the «+» of the views list.
    // The popover stays as the place that list's naming window opens at.
    // Nothing is shown while the view is as saved.

    const reset = `<sf-button-icon class="sf-view-head-reset" data-view-reset size="${size}" appearance="ghost" scheme="on-surface" icon="undo" hidden></sf-button-icon>`;
    const changed = pop("state", "bottom-start", `<sf-button slot="trigger" class="sf-view-head-changed" size="${size}" appearance="outline" scheme="primary" icon-start="save"></sf-button>`) + reset;
    this.root.innerHTML = phone ? `<div class="sf-view-head-title" data-title>
                 <h2 class="sf-view-head-name"><span data-name></span></h2>
               </div>
               <div class="sf-view-head-row">
                 ${toggle}
                 <sf-button-icon class="sf-view-head-filter-icon" data-head-open="filter" size="${size}" icon="filter_list"></sf-button-icon>
                 <div class="sf-view-head-search"><sf-input data-search appearance="bordered" size="${size}" icon-start="search" input-type="search" clearable></sf-input></div>
                 <sf-button-icon class="sf-view-head-create" data-create size="${size}" icon="add" aria-haspopup="menu" hidden></sf-button-icon>
                 ${more}
               </div>
               <div class="sf-view-head-fields" data-fields hidden></div>
               <div class="sf-view-head-zone" data-zone hidden>
                 <sf-button class="sf-view-head-views" data-views size="${size}" appearance="ghost" scheme="on-surface" icon-start="bookmarks" icon-end="expand_more" aria-haspopup="menu"></sf-button>
                 <sf-button-icon class="sf-view-head-kind-menu" data-kind-menu size="${size}" appearance="ghost" scheme="on-surface" icon="table_rows" aria-haspopup="menu"></sf-button-icon>
                 <sf-button-icon class="sf-view-head-tune sf-view-head-look" data-look size="${size}" appearance="ghost" scheme="on-surface" icon="tune" aria-haspopup="menu"></sf-button-icon>
                 <sf-button-icon class="sf-view-head-columns" data-columns size="${size}" appearance="ghost" scheme="on-surface" icon="view_column" aria-haspopup="dialog"></sf-button-icon>
                 <sf-button class="sf-view-head-changed" data-state-menu size="${size}" appearance="outline" scheme="primary" icon-start="save" hidden></sf-button>
                 ${reset}
               </div>
               <sf-drawer data-sheet data-sf-role="head-sheet" placement="bottom"><div slot="content" data-body></div></sf-drawer>` : `<div class="sf-view-head-title" data-title>
                 <h2 class="sf-view-head-name"><span data-name></span></h2>
               </div>
               <div class="sf-view-head-row">
                 <div class="sf-view-head-start">
                   ${toggle}
                   <div class="sf-view-head-join" data-filter-group>
                     ${pop("filter", "bottom-start", `<sf-button slot="trigger" class="sf-view-head-filter" size="${size}" icon-start="filter_list" aria-haspopup="dialog"></sf-button>`)}
                   </div>
                   <div class="sf-view-head-fields" data-fields></div>
                   <div class="sf-view-head-filter-save" data-filter-save>
                     <sf-button class="sf-view-head-filter-update" data-filter-update size="${size}" appearance="outline" scheme="primary" icon-start="save" hidden></sf-button>
                     <sf-button-icon class="sf-view-head-filter-revert" data-filter-revert size="${size}" appearance="ghost" scheme="on-surface" icon="undo" hidden></sf-button-icon>
                     ${pop("save", "bottom-start", `<sf-button slot="trigger" class="sf-view-head-save" size="${size}" appearance="outline" scheme="primary" icon-start="save" aria-haspopup="dialog"></sf-button>`)}
                   </div>
                 </div>
                 <div class="sf-view-head-end">
                   <div class="sf-view-head-search"><sf-input data-search appearance="bordered" size="${size}" icon-start="search" input-type="search" clearable></sf-input></div>
                   <sf-button class="sf-view-head-create" size="${size}" icon-start="add" hidden></sf-button>
                   ${more}
                 </div>
               </div>
               <div class="sf-view-head-zone" data-zone hidden>
                 <sf-button class="sf-view-head-views" data-views size="${size}" appearance="ghost" scheme="on-surface" icon-start="bookmarks" icon-end="expand_more" aria-haspopup="menu"></sf-button>
                 <span class="sf-view-head-zone-line" data-zone-line aria-hidden="true"></span>
                 <sf-segmented data-kinds size="${size}" hidden></sf-segmented>
                 <sf-button-icon class="sf-view-head-kind-menu" data-kind-menu size="${size}" appearance="ghost" scheme="on-surface" icon="table_rows" aria-haspopup="menu" hidden></sf-button-icon>
                 ${changed}
                 <div class="sf-view-head-zone-end" data-zone-end>
                   <sf-button class="sf-view-head-columns" data-columns size="${size}" appearance="ghost" scheme="on-surface" icon-start="view_column" aria-haspopup="dialog"></sf-button>
                   <sf-button class="sf-view-head-look" data-look size="${size}" appearance="ghost" scheme="on-surface" icon-start="tune" aria-haspopup="menu"></sf-button>
                 </div>
               </div>`;
    const zone = this.root.querySelector("[data-zone]"); // R17 / C440 (VL-119): «Несохранённые условия убраны · Вернуть», under
    // the head row for 10 s after a saved set replaced conditions that
    // were not saved.

    const undoLine = document.createElement("div");
    undoLine.className = "sf-view-head-filter-undo";
    undoLine.setAttribute("data-filter-undo-line", "");
    undoLine.setAttribute("role", "status");
    undoLine.hidden = true;
    this.root.querySelector(".sf-view-head-row")?.after(undoLine);
    zone.id = `sf-view-head-zone-${++ZONE_IDS}`; // «Вид» (C405): SIMAI Framework sf-settings in its drill look, the
    // shown display kind's own rows, each applied at once. It opens
    // against the «Вид» button (for=), in the head's light DOM.

    const lookTrigger = this.root.querySelector(".sf-view-head-look");
    if (lookTrigger) lookTrigger.id = `sf-view-head-look-${ZONE_IDS}`;
    const lookMenu = document.createElement("sf-settings");
    lookMenu.setAttribute("look", "drill");
    lookMenu.setAttribute("data-look-menu", "");
    lookMenu.setAttribute("size", this.size);
    if (lookTrigger) lookMenu.setAttribute("for", lookTrigger.id);
    lookMenu.addEventListener("sf-settings-changed", event => this._onLookChanged(event));

    for (const name of ["sf-settings-change", "sf-settings-open", "sf-settings-opened", "sf-settings-close", "sf-settings-closed"]) {
      lookMenu.addEventListener(name, event => event.stopPropagation());
    }

    this.root.append(lookMenu);
    this._lookMenu = lookMenu;
    this._lookKey = null; // «Поля» of a board, the cards and the calendar (owner R10, VL-109):
    // the record fields the kind draws, in the Framework's panel with its
    // search -- the panel the table's column window is -- bound to the
    // same head button the table's «Колонки» is. The table keeps its own
    // column window. Without a kind to serve it is bound to no button (an
    // sf-settings without a trigger would stand inline).

    const columnsTrigger = this.root.querySelector(".sf-view-head-columns");
    if (columnsTrigger) columnsTrigger.id = `sf-view-head-columns-${ZONE_IDS}`;
    const fieldsMenu = document.createElement("sf-settings");
    fieldsMenu.setAttribute("look", "panel");
    fieldsMenu.setAttribute("search", "");
    fieldsMenu.setAttribute("data-fields-menu", "");
    fieldsMenu.setAttribute("size", this.size);
    fieldsMenu.setAttribute("for", `sf-view-head-columns-${ZONE_IDS}-off`);
    fieldsMenu.addEventListener("sf-settings-changed", event => this._onRecordFieldsChanged(event)); // «Сбросить» brings back the fields as they were when the panel opened,
    // as the table's column window does (restoreColumnSettingsOnOpen).

    fieldsMenu.addEventListener("sf-settings-opened", () => {
      this._recordFieldsAtOpen = this._recordFieldsNow();
    });
    fieldsMenu.addEventListener("sf-settings-reset", event => {
      event.preventDefault();
      const was = this._recordFieldsAtOpen;
      if (was && was.kind === this.kind) this._applySetting(was.kind, was.key, was.value);
    });

    for (const name of ["sf-settings-change", "sf-settings-open", "sf-settings-opened", "sf-settings-close", "sf-settings-closed", "sf-settings-reset"]) {
      fieldsMenu.addEventListener(name, event => event.stopPropagation());
    }

    this.root.append(fieldsMenu);
    this._recordFieldsMenu = fieldsMenu;
    this._recordFieldsKey = null;
    this.root.querySelector("sf-button-icon.sf-view-head-zone-toggle")?.setAttribute("aria-controls", zone.id); // The windows' drawers carry a role (data-sf-role): their path ids are
    // then sf-view's own (…/head-sheet). Counted among the
    // page's drawers by document order, the head's first drawer took the
    // id sf-drawer-1 that the record card's drawer already had, and the two
    // shared a portal -- with a record card on the page every head window
    // drew inside the head (VR2-4).
    // A body moves with its window (sf-drawer takes its content out of the
    // host), so each body listens for itself.

    for (const body of this.root.querySelectorAll("[data-body]")) this._bindBody(body); // sf-drawer renders its content into a portal: keep the bodies now.


    this._sheetBody = this.root.querySelector("sf-drawer[data-sheet] [data-body]");
    this._fieldsKey = null; // The list's bar row is the head's last row (C453): a rebuilt head
    // takes it back.

    if (this.view._bulkBar) this.view._placeBulkBar?.(this.view._bulkBar);
    this.render();
  }

  render() {
    const root = this.root;
    if (!root || !this.mode) return;
    const phone = this.mode === "phone";
    const refused = this.view._queryRefused === true;
    root.hidden = !this.view.renders("toolbar");

    this._layListLeft();

    const one = selector => root.querySelector(selector);

    const set = (node, name, value) => {
      if (!node) return;
      if (value === null || value === undefined || value === false) node.removeAttribute(name);else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value));
    }; // The title row: the name only (the count is the footer's, C388).
    // no-heading (sf-view 1.49.0): a page that already draws the name
    // (sf-header-page) takes the row away. Its node leaves the tree (no
    // heading left for a screen reader to read twice, no gap where it
    // stood) and is kept, so the attribute taken off puts the same row
    // back first; the view's aria-label stays the list's name.


    const titleRow = root.querySelector(":scope > [data-title]");

    if (this.view.noHeading) {
      if (titleRow) {
        this._titleRow = titleRow;
        titleRow.remove();
      }
    } else if (!titleRow && this._titleRow) {
      root.prepend(this._titleRow);
      this._titleRow = null;
    }

    const name = this.view.getAttribute("heading") || this.view.getAttribute("aria-label") || "";
    const nameNode = one("[data-name]");
    if (nameNode && nameNode.textContent !== name) nameNode.textContent = name;
    const listMenu = one(".sf-view-head-more");

    this._watchTable();

    set(listMenu, "hidden", this.listEntries.length ? null : "");
    set(listMenu, "aria-label", this.text("headListMenu"));

    this._renderZone(one, set); // The head row.


    const open = this.openFilter;
    const dot = this.changed ? " •" : ""; // C301 (2), VL-49: the open saved filter is named, the default one too.

    const filterName = open ? String(open.name ?? "") : "";
    const filterText = filterName ? this.text("headFilterNamed").replace("{name}", filterName) : this.text("headFilter");
    const filterTitle = filterName ? `${filterText}${dot ? ` ${this.text("headFilterChanged")}` : ""}` : null; // «Filter» is outline; with conditions set it is toned (C301 (3)).

    const look = this.anyCondition ? {
      appearance: "tonal",
      scheme: "primary"
    } : {
      appearance: "outline",
      scheme: "on-surface"
    }; // «Сохранить фильтр» is no longer the filter's split half (C440): it keeps its own look.

    for (const node of [one(".sf-view-head-filter"), one(".sf-view-head-filter-icon")]) {
      set(node, "appearance", look.appearance);
      set(node, "scheme", look.scheme);
    }

    const filterButton = one(".sf-view-head-filter");

    this._truncate(filterButton, "min(22rem, 40vw)");

    set(filterButton, "text", `${filterText}${dot}`);
    set(filterButton, "title", filterTitle);
    set(one(".sf-view-head-filter-icon"), "aria-label", filterName ? filterText : this.text("headFilter")); // R17 / C440 (VL-119): a chosen set that differs -> «Сохранить» (writes
    // into that set) and «Сбросить изменения»; no set and some conditions
    // -> «Сохранить фильтр» (its window asks the name); nothing else. On a
    // phone the same buttons stand in the fields strip (_renderFields).
    // Larena Z-032: only where the host keeps saved filters.

    const keeps = this.keepsFilters;
    const writes = keeps && this.savable(open);
    const differs = keeps && Boolean(open) && this.changed;
    const fresh = keeps && !open && this.anyCondition;
    const update = one(".sf-view-head-filter-update");
    set(update, "hidden", !phone && writes ? null : "");
    set(update, "text", this.text("headSave"));
    set(update, "title", open ? this.text("headUpdateFilter").replace("{name}", open.name ?? open.id) : null);
    const revert = one(".sf-view-head-filter-revert");
    set(revert, "hidden", !phone && differs ? null : "");
    set(revert, "aria-label", this.text("headViewReset"));
    set(revert, "tooltip", this.text("headViewReset"));
    set(one('sf-popover[data-pop="save"]'), "hidden", !phone && fresh ? null : "");
    set(one(".sf-view-head-save"), "text", this.text("headSaveFilter"));

    this._markOpenTriggers();

    for (const node of root.querySelectorAll(".sf-view-head-filter, .sf-view-head-save, .sf-view-head-filter-icon, .sf-view-head-filter-update, .sf-view-head-filter-revert")) set(node, "disabled", refused ? "" : null);

    const search = one("[data-search]");
    set(search, "placeholder", this.text("headSearch"));
    const listName = this.view.getAttribute("aria-label") || this.view.getAttribute("heading");
    set(search, "aria-label", listName ? `${this.text("headSearch")}: ${listName}` : this.text("headSearch"));
    set(search, "disabled", refused ? "" : null);
    const typed = String(this.query.search ?? "");
    if (search && !search.contains(document.activeElement) && (search.value ?? "") !== typed) search.value = typed; // The data menu's look (LV3-9): outline by default, the height and
    // frame of the search and «Создать»; the view's head.menu tonal or ghost.

    const menuLook = String(this.view.viewConfig?.head?.menu ?? "").trim();
    set(one(".sf-view-head-more"), "appearance", ["outline", "tonal", "ghost"].includes(menuLook) ? menuLook : "outline");
    const create = one(".sf-view-head-create");
    set(create, "hidden", this.creatable ? null : "");
    set(create, phone ? "aria-label" : "text", this.text("headCreate"));

    if (!phone) {
      // Only «Create» is filled (C301 (3)); its other items are its split menu.
      const items = this.createItems;
      const menu = items.map(item => ({
        id: String(item.id),
        text: String(item.name ?? item.label ?? item.id),
        icon: item.icon ?? "add"
      }));
      set(create, "split", menu.length > 1 ? "" : null);
      set(create, "menu", menu.length > 1 ? JSON.stringify(menu.slice(1)) : null);
    } // The parts a host switched off (VR5): search, «Фильтр» with its
    // bookmark and fields, «Настроить вид». A row left with nothing in
    // it goes too, so no empty band stays (no gap).


    const filterShown = this.filterShown;
    set(one(".sf-view-head-search"), "hidden", this.view.renders("search") ? null : "");
    set(one("[data-filter-group]"), "hidden", filterShown ? null : "");
    set(one("[data-filter-save]"), "hidden", filterShown ? null : "");
    set(one(".sf-view-head-filter-icon"), "hidden", filterShown ? null : "");
    const lookShown = this.view.renders("look");

    for (const node of root.querySelectorAll(".sf-view-head-look")) set(node, "hidden", lookShown ? null : "");

    if (!lookShown) this._lookMenu?.close?.();

    this._renderLook(one, set, lookShown);

    this._renderFields();

    const row = one(":scope > .sf-view-head-row");

    if (row) {
      const parts = [...row.querySelectorAll(".sf-view-head-zone-toggle, [data-filter-group], .sf-view-head-filter-icon, .sf-view-head-fields, .sf-view-head-search, .sf-view-head-create, .sf-view-head-more")];
      const filled = parts.some(node => !node.hidden && !(node.matches(".sf-view-head-fields") && !node.firstElementChild));
      set(row, "hidden", filled ? null : "");
    }

    this._layRow();

    this._layRowNextFrame(); // An open window shows the state it was opened over.


    if (this.open && !this.open.kind.startsWith("value:") && this.open.kind !== "save" && !this.open.kind.startsWith("rename:")) this._renderOpen();
  } // ---------- the view zone (VZ-1, option D) ----------
  // Whether the zone has anything to show: saved views, more than one
  // display kind, or a view the person can customize (always: «Customize
  // view» is there for every kind).


  get zoneOpen() {
    if (this._zoneOpen === undefined) this._zoneOpen = this.view.keptPreferences?.viewZone === true;
    return this._zoneOpen;
  } // The person's layer arrived from the host (port 1.16.0 preferences): the
  // zone follows it, unless the person has already opened or closed it here.


  keptChanged() {
    if (this._zoneTouched) return;
    this._zoneOpen = undefined;
    this.render();
  }

  _setZoneOpen(open) {
    this._zoneTouched = true;
    this._zoneOpen = Boolean(open); // Remembered per person the way the page size is: the host's
    // personal layer where it offers one (port 1.16.0,
    // personal-preferences), else SF.Preferences under preferences-key.

    this.view._keepPreference?.({
      viewZone: this._zoneOpen
    });
    if (!this._zoneOpen && this.open?.kind === "state") this._closeOpen();
    if (!this._zoneOpen) this._lookMenu?.close?.();
    this.render();
    if (this._zoneOpen) this.root?.querySelector("[data-zone]")?.focus?.({
      preventScroll: true
    });
  } // The view the list opened with: the one the host marks default, else the first.


  get defaultView() {
    return this.savedViews.find(view => view?.default === true || view?.is_default === true) ?? this.savedViews[0] ?? null;
  } // The open view: the query's, else the default (currentView keeps the
  // first view when none is named, as the views menu always did).


  get openViewIsDefault() {
    const id = this.query.view?.id;
    return id === null || id === undefined || id === "" || String(id) === String(this.defaultView?.key ?? "");
  }

  viewLevel(view) {
    return viewLevel(view);
  } // The order and the page size the person changed in the open view, each
  // with what «Сбросить изменения» brings back. A view keeps its order
  // (C414), so another one is a change to save, in a personal view too
  // (Larena, 2026-12-27). It is compared with the view's own order, and
  // where the view keeps none, with the one before the person's first press
  // (sf-view _notePlace); the page size, a preference of the person's, with
  // the one before that press alone. So nothing is a change that nobody
  // pressed: an order the page or the browser opened the list with. Where
  // no save is possible there is nothing to wait for.


  get placeChanges() {
    const opened = this.lookOf(this.currentView);
    const from = opened?.from;
    if (!from || this.saveLevel === null) return {};
    const sort = opened.order ?? from.sort;
    return { ...(from.sort && !same(orderOf(this.query.sort), sort) ? {
        sort: copy(sort)
      } : {}),
      ...(from.per_page && Number(this.query.per_page) !== from.per_page ? {
        per_page: from.per_page
      } : {})
    };
  } // The open view differs from what is saved for everyone: its filter
  // fields, its display kind, its order, the page size, or a setting the
  // person changed here and has not saved yet (R19: a change shows at once
  // and waits for «Сохранить»). A personal view too, by any of them: a
  // filter field added to it or another kind could be saved nowhere, at any
  // width (Larena, 2026-12-27; VL-115).


  get viewChanged() {
    const view = this.currentView;
    if (!view) return false;
    return Object.keys(this.placeChanges).length > 0 || this.lookChanged;
  } // The same without the order and the page size.


  get lookChanged() {
    const view = this.currentView; // R19: a setting waiting for «Сохранить» is a change in every view, a
    // personal one too (it saved at once before, C298).

    if (this._settings && Object.values(this._settings).some(entry => entry && Object.keys(entry).length)) return true; // The conditions are not the view's (owner decision C414): a view
    // keeps the look, the conditions are the filter's, so choosing a
    // saved filter or a condition leaves the view as it is (it showed
    // «Изменено», and saving then stored the view without them).
    // Its filter fields: a field added or taken away is a change (VS-8).
    // The fields of a saved filter that did not open are no change of it.

    const fields = this._filterUnopened ? null : this.viewFilterFields(view);
    if (fields && !same(fields.filter(key => this.field(key)).sort(), [...this.chosen].sort())) return true;
    const layout = this.lookOf(view)?.kind ?? this.viewKind(view);
    return typeof layout === "string" && this.kinds.includes(layout) && layout !== this.kind;
  } // Whether «Сохранить» may write the open view: changed, a level to write
  // it at, and the view itself on screen (sf-view _noteViewAsked): one the
  // host did not open would take the columns of the view before, and the
  // first view, drawn in place of one that is gone, those of the gone one.


  get viewSavable() {
    const view = this.currentView;
    return Boolean(view) && this._viewGiven(String(view.key)) && this.viewChanged && this.saveLevel !== null;
  }

  _viewGiven(key) {
    const named = this.query.view?.id;
    const given = this.view._givenView;
    return key !== this.view._awaitedView && (named == null || named === "" || String(named) === key) && (!given || given === key);
  }

  get _filterUnopened() {
    const id = this.query.saved_filter;
    return id != null && id !== "" && this.view._unopenedFilter === String(id);
  } // The filter fields a view is written with: the chosen ones, and its own
  // that the list does not describe, which the person cannot see. Under a
  // saved filter that did not open, its own as they are.


  _viewFields(view) {
    const own = keptFields(view);
    if (this._filterUnopened) return own ? {
      filter_fields: own
    } : {};
    return {
      filter_fields: [...this.chosen, ...(own ?? []).filter(key => !this.field(key))]
    };
  } // Whether the person may save a view for everyone here: the right to
  // (shared_settings or share_views) and a host that declares the write
  // (shared-saved-views, view.save_shared). The default polygon gives the
  // right but not the capability, and «Сохранить» of a shared view ended in
  // «Хост не поддерживает это действие» (view round 25, DEV msg-49f34c84).


  get sharesViews() {
    return Boolean(this.permissions.shared_settings || this.permissions.share_views) && this.view.hostOffers("shared-saved-views");
  } // The level «Сохранить» writes the open view at, or null when the host
  // declares no write for it (view round 25): a shared view is saved for
  // everyone where the person may and the host can (sharesViews); a system
  // view, a shared one without the right or without the host's write, or a
  // personal one as the person's own version (view.save personal, the
  // capability saved-views). With neither, there is no «Сохранить».


  get saveLevel() {
    const view = this.currentView;
    if (!view) return null;
    if (this.viewLevel(view) === "shared" && this.sharesViews) return "shared";
    return this.view.hostOffers("saved-views") ? "personal" : null;
  } // The display kind a view stands for: the one it was saved with, else the
  // kind of the list as stored -- the layout the page wrote on the view, else
  // the first the host names (view round 10, V10-3: a system view that names
  // no layout got «Изменено» after a filter change and not after a change of
  // the display kind). View round 11: not the kind the list showed when the
  // head first looked at it -- a personal state restored before that (the
  // host's echo of the person's last kind, a kept layer) became the
  // baseline, and a list the person had turned into a board read as the
  // stored view.


  viewKind(view) {
    const own = view?.settings?.layout ?? view?.layout;
    if (typeof own === "string" && own) return own;
    return this.storedKind;
  }

  get storedKind() {
    const written = this.view.pageLayoutKind ?? this.view.layoutKind;
    return this.kinds.includes(written) ? written : this.kinds[0];
  }

  get zoneUseful() {
    // «Настроить вид» (a described list) and the column settings live
    // in the zone: switched off by chrome (look, VR5-5), they keep no
    // toggle that would open an empty zone.
    const look = this.view.renders("look");
    return this.savedViews.length > 0 || this.view.hostOffers("saved-views") || this.kinds.length > 1 || look && (this.view.hostOffers("personal-column-settings") || Boolean(this.description));
  } // The toggle look of SIMAI Framework (TG-1, C393: the background and a
  // 1 px ring, the icon outline): sf-button-icon appearance="toggle"
  // (sf-button-icon 1.14.0, icon-buttons 1.20.0, class sf-icon-button--toggle).
  // A pair without it would draw the unknown look as the default fill, so
  // the head asks the page's sheets for the class rule; without it the head
  // draws the same look with the same tokens itself (head.css,
  // .sf-view-head-zone-toggle--own, to be removed once every supported pair
  // carries the toggle look).
  // R1 / C439 (VL-100, view round 23 V2): the toggle is outline in both
  // states, framed like the head's other buttons when off; on, the pair's
  // pressed outline look (sf-button-icon 1.14.3, icon-buttons 1.22.0: the
  // --sf-primary-container plate, the --sf-primary frame, the glyph
  // outlined). The pair's toggle rules are what is looked for, as before.


  get toggleAppearance() {
    return frameworkToggle() ? "outline" : null;
  }

  _renderZone(one, set) {
    // sf-button-icon hands its data-* to the button it draws: the host by its class.
    const toggle = one("sf-button-icon.sf-view-head-zone-toggle");
    const zone = one("[data-zone]");
    const useful = this.zoneUseful;
    const open = useful && this.zoneOpen;
    const current = this.currentView;
    const viewName = String(current?.label ?? current?.name ?? "");
    const changed = this.viewChanged;

    if (toggle) {
      set(toggle, "hidden", useful ? null : "");
      const label = viewName ? this.text("headViewZone").replace("{name}", viewName) : this.text("headViewZoneNone"); // The dot's words are said by the badge (badge-label) after the name.

      set(toggle, "aria-label", label);
      const framework = this.toggleAppearance; // Over a pair without the toggle look the button is a disclosure
      // (aria-expanded) and draws its open look itself (head.css
      // --open): a pressed sf-button-icon fills its glyph, and an icon
      // font subset without the filled view_quilt (the Docara site's
      // icon catalogue) drew an empty tinted square (R8-3). The glyph
      // stays outlined in both states, as TG-1 asks.

      set(toggle, "label-pressed", framework ? label : null);
      set(toggle, "pressed", framework ? open ? "true" : "false" : null);
      set(toggle, "aria-expanded", open ? "true" : "false");
      toggle.classList.toggle("sf-view-head-zone-toggle--open", Boolean(open && !framework));
      set(toggle, "badge-dot", changed ? "" : null);
      set(toggle, "badge-label", changed ? this.text("headViewUnsaved") : null); // Tinted while a view other than the default is open: the glyph
      // in primary (head.css). The scheme stays on-surface: the pressed
      // look is a neutral toggle's only (C211 (1)).

      toggle.classList.toggle("sf-view-head-zone-toggle--tinted", !this.openViewIsDefault);
      set(toggle, "appearance", framework ?? "ghost");
      toggle.classList.toggle("sf-view-head-zone-toggle--own", !framework);
    }

    if (!zone) return;
    set(zone, "hidden", open ? null : "");
    set(zone, "role", "group");
    set(zone, "tabindex", "-1");
    set(zone, "aria-label", viewName ? this.text("headViewZone").replace("{name}", viewName) : this.text("headViewZoneNone"));
    const views = one(".sf-view-head-views");
    set(views, "hidden", this.savedViews.length || this.view.hostOffers("saved-views") ? null : "");
    set(views, "text", viewName || this.text("headViews"));
    set(views, "title", viewName ? this.text("headViewZone").replace("{name}", viewName) : this.text("headViews"));
    set(views, "icon-start", {
      system: "bookmarks",
      shared: "group",
      personal: "person"
    }[this.viewLevel(current)] ?? "bookmarks");

    this._truncate(views, "min(22rem, 40vw)");

    const kinds = one("[data-kinds]");

    if (kinds) {
      const items = this.kinds.map(kind => ({
        id: kind,
        value: kind,
        label: this.kindLabel(kind),
        icon: KINDS[kind]
      })); // Folded into the kind menu where the strip has no room (VM-1).

      set(kinds, "hidden", items.length > 1 && !(this.mode === "desktop" && this._kindsFolded) ? null : "");
      set(kinds, "items", JSON.stringify(items));
      set(kinds, "value", this.kind);
      set(kinds, "aria-label", this.text("headDisplay"));
    }

    const kindMenu = one(".sf-view-head-kind-menu");
    set(kindMenu, "icon", KINDS[this.kind]);
    set(kindMenu, "hidden", this.kinds.length > 1 && (this.mode !== "desktop" || this._kindsFolded) ? null : "");
    const kindsShown = kinds && !kinds.hasAttribute("hidden") || kindMenu && !kindMenu.hasAttribute("hidden");
    set(one("[data-zone-line]"), "hidden", views?.hasAttribute("hidden") || !kindsShown ? "" : null);
    set(kindMenu, "aria-label", `${this.text("headDisplay")}: ${this.kindLabel(this.kind)}`); // «Сохранить» only where the host declares the write it would make
    // (view round 25, saveLevel); «Сбросить изменения» writes nothing and
    // stays with every change.

    const saves = this.viewSavable;

    for (const node of this.root.querySelectorAll(".sf-view-head-changed")) {
      const host = node.closest("sf-popover[data-pop]") ?? node;
      set(host, "hidden", saves ? null : "");
      set(node, "text", this.text("headViewChanged"));
      set(node, "title", this.text("headViewChanged"));
    }

    for (const node of this.root.querySelectorAll(".sf-view-head-reset")) {
      set(node, "hidden", changed ? null : "");
      set(node, "aria-label", this.text("headViewReset"));
      set(node, "tooltip", this.text("headViewReset"));
    }
  } // The filter fields (C300): a joined sf-button + sf-button-icon per chosen
  // field -- the name, colour when a condition is set, the number of values
  // chosen; the condition in words only in its tooltip and its window.
  // Whether «Фильтр» is drawn (VR5-2): the host can switch it off (chrome
  // or head.chrome without filter), and it goes by itself when the host
  // describes no field to filter by -- the button opened an empty window.


  get filterShown() {
    return this.view.renders("filter") && this.fields.length > 0;
  }

  _renderFields() {
    const box = this.root?.querySelector("[data-fields]");
    if (!box) return; // A list that named no fields (refused at its first answer) still
    // lets the person out of the saved filter it was asked with.

    if (!this.filterShown && !(this.view.renders("filter") && this.query.saved_filter)) {
      box.hidden = true;
      if (box.firstChild) box.replaceChildren();
      this._fieldsKey = null;
      return;
    }

    const phone = this.mode === "phone";
    const size = esc(this.size);
    const open = this.openFilter; // C301 (2), VL-49: the open saved filter is named, the default one too.

    const filterName = open ? String(open.name ?? "") : "";
    const api = this.filterWindow; // The Framework's filter window comes with the field renderers, which
    // may load after the head: the fields are drawn again once they are in.

    if (!api && !this._renderersAsked && typeof globalThis.SF?.whenFieldRenderers === "function") {
      this._renderersAsked = true;
      Promise.resolve(globalThis.SF.whenFieldRenderers()).then(() => {
        if (!this.filterWindow) return;
        if (this.root?.isConnected) this._renderFields();
        this.view._sayRefusedAgain?.();
      }).catch(() => {});
    }

    for (const name of this.chosen) {
      const field = this.field(name);
      if (this._addressed(field)) this.names.want(field);
    }

    const said = this._saidFields();

    const key = this._fieldsLook(said);

    if (key === this._fieldsKey) return; // A field's window that is open stays open: it is redrawn when it closes.

    if (this.open?.kind?.startsWith("value:") && !phone) {
      this._fieldsDirty = true;
      return;
    }

    this._fieldsKey = key;
    this._fieldsBare = this._fieldsLook(said, false);
    this._fieldsDirty = false;
    const parts = [];

    if (phone && filterName) {
      const dot = this.changed ? " •" : "";
      parts.push(`<sf-button class="sf-view-head-filter-name" data-head-open="filter" size="${size}" appearance="ghost" scheme="primary" icon-start="bookmark" text="${esc(filterName + dot)}" title="${esc(this.text("headFilterNamed").replace("{name}", filterName))}"></sf-button>`);
    }

    for (const name of this.chosen) {
      const field = this.field(name);
      const {
        active,
        count
      } = said.get(name);
      const look = `appearance="tonal" scheme="${active ? "primary" : "on-surface"}"`;

      const title = this._fieldTitle(name, said); // With the Framework's window the button opens it itself (on the
      // body, a bottom sheet on a phone); else the head's own popover.


      const own = phone || api;
      const button = `<sf-button ${own ? "" : 'slot="trigger" '}data-field="${esc(name)}" size="${size}" segment="start" ${look} text="${esc(count ? `${field.label} ${count}` : field.label)}"${title ? ` title="${esc(title)}"` : ""}${api ? ' aria-haspopup="dialog"' : ""}></sf-button>`;
      const remove = `<sf-button-icon data-unchoose="${esc(name)}" size="${size}" segment="end" icon="close" ${look} aria-label="${esc(this.text("headRemoveField").replace("{name}", field.label))}"></sf-button-icon>`;
      parts.push(`<div class="sf-view-head-join">${own ? button : `<sf-popover data-pop="value:${esc(name)}" placement="bottom-start" width="20rem" offset="var(--sf-space-1\\/4)">${button}<div slot="content" data-body></div></sf-popover>`}${remove}</div>`);
    }

    if (this.clearable) parts.push(`<sf-button data-clear size="${size}" appearance="outline" scheme="on-surface" text="${esc(this.text("headClear"))}"></sf-button>`); // R17 / C440 (VL-119): the phone's strip carries the same saves as the desktop row.

    const writes = this.savable(open) ? `<sf-button data-filter-update size="${size}" appearance="outline" scheme="primary" icon-start="save" text="${esc(this.text("headSave"))}"></sf-button>` : "";
    if (phone && this.keepsFilters && open && this.changed) parts.push(`${writes}<sf-button-icon data-filter-revert size="${size}" icon="undo" appearance="ghost" scheme="on-surface" aria-label="${esc(this.text("headViewReset"))}"></sf-button-icon>`);else if (phone && this.keepsFilters && !open && this.anyCondition) parts.push(`<sf-button data-head-open="save" size="${size}" appearance="outline" scheme="primary" icon-start="save" text="${esc(this.text("headSaveFilter"))}"></sf-button>`);
    box.innerHTML = parts.join("");

    for (const node of box.querySelectorAll(".sf-view-head-filter-name")) this._truncate(node, "14rem");

    box.hidden = phone ? parts.length === 0 : false;

    for (const body of box.querySelectorAll("[data-body]")) this._bindBody(body);

    for (const popover of box.querySelectorAll("sf-popover")) {
      const field = this.field(popover.getAttribute("data-pop").slice(6));
      if (field) popover.setAttribute("label", field.label);
    }
  }

  _saidFields() {
    return new Map(this.chosen.map(name => [name, this._summary(name, this.filters[name])]));
  } // What the fields' buttons are drawn from. The words are in it: they change
  // with the language, which comes in a file of its own after the first draw
  // («this week», «на этой неделе»).


  _fieldsLook(said, words = true) {
    const open = this.openFilter;
    return JSON.stringify([Boolean(this.filterWindow), this.chosen, [...said].map(([name, one]) => [name, words ? one : { ...one,
      words: ""
    }]), this.chosen.map(name => this.filters[name] ?? null), open ? String(open.name ?? "") : "", this.changed, this.savable(open), this.mode, this.clearable, this.text("headClear")]);
  }

  _fieldTitle(name, said) {
    const {
      active,
      words
    } = said.get(name) ?? {};
    return active && words ? `${this.field(name).label}: ${words}` : "";
  } // The condition in words (C293, C294, C300): the Framework's own chip words
  // where the pair has them, a list's labels, else what the button's tooltip
  // says («нет или не задано»). Before the renderers are here the operator and
  // the value; a condition nobody has a word for is not said by its name in
  // the query («period this-week»), nor as a gap.


  _conditionWords(field, entry) {
    // Of a password set or not set alone: the ways below print the value.
    if ((0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.isSecret)(field)) return this._summaryKnows(field, entry) && this._windowSummary(field, entry)?.words || "";
    const own = globalThis.SF?.fieldRenderers?.dateFilter?.chipText;

    if (typeof own === "function" && DATE_TYPES.has(fieldType(field))) {
      try {
        // «Срок: на этой неделе»: the head says the field itself.
        const words = String(own(givenField({ ...field,
          label: ""
        }), givenEntry(field, entry), this.view) ?? "").replace(/^\s*:\s*/u, "");
        if (words) return words;
      } catch {// the pair's words are an extra; the plain words follow
      }
    }

    entry = this._listedEntry(field, entry); // A value is not said by its number while its name is on the way.

    if (this._nameless(field, entry)) return "";

    const options = this._options(field, entry);

    const listed = Array.isArray(entry?.values) && !entry.values.includes(ME) && !entry.values.some(value => value === null || typeof value === "boolean");

    if (!listed || !["in", "any", "eq", undefined].includes(entry.operator)) {
      const words = this._summaryKnows(field, entry) ? this._windowSummary(field, entry)?.words : "";
      if (words) return words;
    }

    if (Array.isArray(entry?.values)) {
      if (!listed || String(entry.operator).startsWith("not")) return "";
      return entry.values.map(value => options.find(option => String(option.value) === String(value))?.label ?? value).join(", ");
    }

    const value = Array.isArray(entry?.value) ? entry.value.filter(item => item !== "").join(" – ") : entry?.value === true ? "" : String(entry?.value ?? "");
    if (typeof entry?.value === "boolean" && LISTED.has(entry.operator)) return "";
    const operator = entry?.operator && entry.operator !== "eq" ? this._operator(entry.operator, field) : "";
    if (operator && operator === entry.operator) return "";
    return [operator, value].filter(Boolean).join(" ");
  } // The operator words are the table's (its lang: Позже, Не раньше...).


  _operator(operator, field) {
    return this.table?.getFilterOperatorLabel?.(operator, field) ?? String(operator);
  } // A field's options; of one with an address, the host's own and the names
  // known of the values the condition holds.


  _options(field, entry = this.filters[field?.key]) {
    const own = this._ownOptions(field);

    const more = this._unlisted(field, entry).map(value => ({
      value,
      label: this.names.unavailable(field, value) ? this.text("headUnavailable") : this.names.name(field, value)
    }));

    return [...own, ...more.filter(option => option.label !== null)];
  }

  _ownOptions(field) {
    const options = (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.offeredOptions)(field, field?.filter?.options ?? field?.options ?? field?.filter?.optionsSource?.items ?? []);
    return Array.isArray(options) ? options.map(option => typeof option === "object" ? { ...option,
      value: option.value ?? option.id ?? option.key,
      label: option.label ?? option.title ?? option.name ?? String(option.value ?? option.id ?? "")
    } : {
      value: option,
      label: String(option)
    }) : [];
  } // A long saved filter name is cut with «…» and said whole in the tooltip
  // (C301 (2)). The cut is sf-button's own (overflow="truncate" with
  // max-width, SIMAI Framework FW-LH-1); a pair whose sf-button does not
  // declare it draws the whole name, with the same tooltip.


  _onFieldsWheel(event) {
    const row = event.target?.closest?.(".sf-view-head-fields");
    if (!row || this.mode !== "phone" || event.ctrlKey) return;
    const room = row.scrollWidth - row.clientWidth;
    if (room <= 0) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const step = event.deltaMode === 1 ? delta * 16 : event.deltaMode === 2 ? delta * row.clientWidth : delta;
    const next = Math.max(0, Math.min(room, row.scrollLeft + step));
    if (next === row.scrollLeft) return;
    event.preventDefault();
    row.scrollLeft = next;
  }

  _truncate(node, width) {
    const Button = globalThis.customElements?.get?.("sf-button");
    if (!node || !Button?.observedAttributes?.includes?.("overflow")) return;
    if (node.getAttribute("overflow") !== "truncate") node.setAttribute("overflow", "truncate");
    if (node.getAttribute("max-width") !== width) node.setAttribute("max-width", width);
  } // ---------- windows ----------
  // Another list under the view: a window that names a filter or a view, the
  // conditions typed in it and the menu of a filter were of the list before.


  _leaveList() {
    this._listTurns = (this._listTurns ?? 0) + 1;
    if (this._menuOpened) globalThis.document?.querySelector?.("[data-sf-menu-shared]")?.close?.({
      reason: "api",
      restoreFocus: false
    });

    this._closeAll();

    this.temp = {};

    this._hideUndo();
  } // The saved filters, the fields and the views are of the list left. A read
  // that ended without the new list opens the filters: a host may have
  // refused the query for them. The search and the list's menu are never shut.


  _layListLeft() {
    const lay = (selector, on) => {
      for (const node of this.root?.querySelectorAll?.(selector) ?? []) holdPresses(node, on);
    };

    lay(LIST_READ, this.view._listHeld?.() === true);
    lay(LIST_KEPT, this.view._rowsLeft === true);

    this._returnFocus();
  } // A press that changes the filter. Its button is drawn anew with the
  // conditions, or shut while the list is read, so the focus is lost with it.
  // Once the read has ended it goes to the same field's button, or to the
  // filter's where the field is gone. A focus that stands anywhere is left, and
  // so is one lost under another window of the head. A button still shut over a
  // list left takes none: what opens it tries again (_watchShut).


  _queryFrom(key, patch) {
    this._waitFocus({
      key,
      tries: 20
    });

    this._query(patch);
  } // The reset of the empty state, pressed with the focus on it: the same.


  waitReset() {
    this._waitFocus({
      key: "",
      tries: 20
    });
  }

  _returnFocus() {
    const back = this._focusBack;
    const page = globalThis.document;
    if (!back || back.waits || !page || this.view._dataState === "loading") return; // The window closes and the buttons draw over a few frames.

    const again = () => {
      if (this._focusBack !== back) return;
      back.waits = false;
      if (!this.root?.isConnected || (back.tries -= 1) < 0) this._waitFocus(null);else this._returnFocus();
    };

    const lost = () => !page.activeElement || page.activeElement === page.body;

    if (back.shut && !lost()) {
      this._waitFocus(null);

      return;
    }

    if (!this.open && lost()) {
      const field = back.key && [...(this.root?.querySelectorAll?.("[data-fields] [data-field]") ?? [])].find(node => node.getAttribute("data-field") === back.key); // A head that offers no filter has the search.

      const node = field || this.root?.querySelector?.(this.filterShown ? ".sf-view-head-filter, .sf-view-head-filter-icon" : ".sf-view-head-search:not([hidden]) input"); // A drawn sf-button carries its data attributes on the button inside.

      const button = node?.matches?.("button, input") ? node : node?.querySelector?.("button");

      if (button?.getClientRects().length) {
        button.focus({
          preventScroll: true
        });
        back.shut = lost();
        if (!back.shut) this._waitFocus(null);else this._watchShut(back);
        return;
      }
    }

    back.waits = true;
    globalThis.setTimeout(again, 50);
  } // A drawn button lets go of its host's inert or disabled with a render of its own,
  // after the head's last one. It is waited for until the person goes on.


  _watchShut(back) {
    const page = globalThis.document;
    if (back.stop || typeof globalThis.MutationObserver !== "function") return;
    const watch = new globalThis.MutationObserver(() => this._returnFocus());

    const end = () => this._waitFocus(null);

    back.stop = () => {
      watch.disconnect();

      for (const type of ["focusin", "pointerdown"]) page.removeEventListener(type, end, true);
    };

    for (const type of ["focusin", "pointerdown"]) page.addEventListener(type, end, true);

    watch.observe(this.root, {
      attributes: true,
      attributeFilter: ["inert", "disabled"],
      subtree: true,
      childList: true
    });
  } // A key pressed with the focus nowhere is the person reading on, also while a read
  // hangs. The press that chose is over by now; held down, it only repeats.


  _waitFocus(back) {
    const page = globalThis.document;
    this._focusBack?.stop?.();
    this._focusBack = back;

    this._keyEnds ??= event => {
      if (!event.repeat && event.target === page.body) this._waitFocus(null);
    };

    page?.[back ? "addEventListener" : "removeEventListener"]?.("keydown", this._keyEnds, true);
  }

  _closeAll() {
    this.open = null;

    for (const popover of this.root?.querySelectorAll("sf-popover") ?? []) {
      if (popover.open || popover.hasAttribute("open")) popover.close?.("api");
    }

    for (const drawer of [...(this.root?.querySelectorAll("sf-drawer") ?? []), ...this._drawers()]) {
      // sf-drawer's open is its method, never false: its state is openState.
      if (drawer.openState === true || drawer.hasAttribute("open")) drawer.close?.({
        reason: "api"
      });
    }
  }

  _drawers() {
    return [this._sheet].filter(Boolean);
  }

  get _sheet() {
    return this._sheetNode?.isConnected ? this._sheetNode : this._sheetNode = this.root?.querySelector("sf-drawer[data-sheet]") ?? this._sheetNode;
  }

  _bindBody(body) {
    if (body.__sfViewHead) return;
    body.__sfViewHead = true;
    body.addEventListener("click", event => this._onPanelClick(event, body));
    body.addEventListener("change", event => this._onPanelChange(event, body));
    body.addEventListener("input", event => this._onPanelInput(event, body));
    body.addEventListener("sf-tabs-change", event => this._onTabs(event, body)); // Enter in a name field is the window's first action (save, rename).

    body.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || !event.target?.closest?.("[data-name]")) return;
      const act = body.querySelector(".sf-view-head-foot [data-act]");
      if (!act) return;
      event.preventDefault();
      (act.matches("button") ? act : act.querySelector("button") ?? act).click();
    });
  }

  _onPopoverOpen(event) {
    const popover = event.target?.closest?.("sf-popover[data-pop]");
    if (!popover || !this.root?.contains(popover)) return; // A window opened in another's popover (a new view, a rename) keeps
    // its own kind: the popover's open event named the popover's, so
    // «Сохранить представление» opened the filter window (VL-48).

    const borrowed = popover.__sfViewHeadKind;
    popover.__sfViewHeadKind = null; // A press on «Сохранить» saves the view at once (R6, C440): no window.

    if (!borrowed && popover.getAttribute("data-pop") === "state") {
      event.preventDefault?.();

      this._saveOpenView();

      return;
    }

    const kind = borrowed ?? popover.getAttribute("data-pop");
    if (["filter", "save", "state", "view-new"].includes(kind) || kind.startsWith("rename:")) popover.setAttribute("label", this._title(kind));

    this._show(kind, popover, popover.querySelector("[data-body]")); // C440 (VL-119): one window at a time; its trigger shows it is open.


    for (const other of this.root?.querySelectorAll("sf-popover[data-pop]") ?? []) {
      if (other !== popover && (other.open || other.hasAttribute("open"))) other.close?.("api");
    }

    this._markTrigger(popover, true);
  }

  _onPopoverClosed(event) {
    const popover = event.target?.closest?.("sf-popover[data-pop]"); // C440: the trigger stops looking pressed with its window closed.

    if (popover && this.root?.contains(popover)) this._markTrigger(popover, false);
    if (!popover || this.open?.host !== popover) return;
    this.open = null;
    this.temp = {};
    if (this._fieldsDirty) this._renderFields();
  } // A window by kind: on the phone the bottom sheet, on a desktop the
  // popover of the button that opened it.


  async _openKind(kind) {
    if (this.mode === "phone") {
      const sheet = this._sheet;
      if (!sheet) return;
      await this.view._ensureElements?.(["sf-drawer"]);
      sheet.setAttribute("heading", this._title(kind));

      const body = sheet.querySelector("[data-body]") ?? this._sheetBody;

      this._sheetBody = body;

      this._show(kind, sheet, body); // open() is the drawer's method (a function, always truthy): it was
      // read as the open state, so the sheet never opened (VR2-4). It
      // brings an open sheet to the front and opens a closed one.


      sheet.open?.();
      return;
    } // A window without its own button opens in its zone's: a new view in
    // «Customize view»'s, a rename in the filter's.
    // A new view opens in «Изменено»'s window where it is drawn (the
    // window it is asked from), else in the filter's (C405: «Вид» is a
    // menu, it holds no window).


    const state = this.root?.querySelector('sf-popover[data-pop="state"]');
    const popover = this.root?.querySelector(`sf-popover[data-pop="${CSS.escape(kind)}"]`) ?? (kind === "view-new" && state && !state.hidden ? state : null) ?? this.root?.querySelector('sf-popover[data-pop="filter"]');
    if (!popover) return;

    if (popover.getAttribute("data-pop") !== kind) {
      // a window without its own button (rename) opens in the filter's
      this._show(kind, popover, popover.querySelector("[data-body]"));

      popover.setAttribute("label", this._title(kind));
      popover.__sfViewHeadKind = kind;
    }

    if (!(popover.open || popover.hasAttribute("open"))) popover.show?.();else {
      popover.__sfViewHeadKind = null;
      if (popover.getAttribute("data-pop") === kind) this._renderOpen();
    }
  }

  _show(kind, host, body) {
    if (!body) return;
    if (this.open?.kind !== kind) this.temp = {};
    this.open = {
      kind,
      host,
      body
    }; // «Сохранить фильтр» opens: the view's own conflict notice goes (desk B1
    // of sf-view 1.53.1), so it cannot stand over the sheet's foot.

    if (kind === "save") this.view?._closeFilterConflictNotice?.();
    if (kind.startsWith("value:")) this.temp = copy(this._listedEntry(this.field(kind.slice(6)), this.filters[kind.slice(6)]) ?? {});

    this._renderOpen();
  }

  _closeOpen() {
    const host = this.open?.host;
    this.open = null;
    this.temp = {};
    if (!host) return;
    host.close?.("api");
    if (this._fieldsDirty) this._renderFields();
  }

  _title(kind) {
    if (kind === "filter") return this.text("headFilter");
    if (kind === "save") return this.text("headSaveFilter");
    if (kind === "state") return this.text("headViewState");
    if (kind === "view-new") return this.text("headViewNew");
    if (kind.startsWith("rename:")) return this.text("headRename");
    if (kind.startsWith("saved:")) return String(this.savedFilter(kind.slice(6))?.name ?? "");
    if (kind.startsWith("value:")) return this.field(kind.slice(6))?.label ?? "";
    return "";
  }

  _renderOpen() {
    const open = this.open;
    if (!open?.body) return;
    const kind = open.kind; // A field's window scrolls its rows alone, in the phone's sheet too.

    open.body.toggleAttribute("data-sf-drawer-fill", kind.startsWith("value:"));

    if (kind.startsWith("value:")) {
      this._renderValue(kind.slice(6), open.body);

      return;
    }

    open.body.className = "sf-view-head-panel";
    open.body.setAttribute("data-kind", kind);
    open.body.innerHTML = this._panel(kind);
    this.view._nameControls?.(open.body, "head");

    this._fitLists(open.body); // A window that asks for a name takes the typing at once (VL-48:
    // «Сохранить представление» drew its name field without the focus,
    // so the name typed went nowhere).


    if (open.body.querySelector("[data-name]")) this._focusName(open.body);
  } // R41 (VL-124, view round 23 V2): a window's list scrolls up to the
  // window's inner edge, its scroll bar there as in every Framework popup
  // (sf-input-choice, sf-dropdown, sf-settings): the list takes the
  // window's end inset into itself (head.css: a negative end margin), and
  // its end padding is that inset less the scroll bar's gutter, so the rows
  // end where the footer's buttons end with a bar and without one (0 for an
  // overlay bar). The gutter is read after layout (a ResizeObserver), only
  // for the lists the open window holds.


  _fitLists(body) {
    if (typeof ResizeObserver !== "function") return;

    const fit = list => {
      if (!list.isConnected) return;
      const panel = list.closest(".sf-view-head-panel[data-kind]") ?? list.parentElement;
      const inset = Number.parseFloat(globalThis.getComputedStyle?.(panel)?.paddingInlineEnd) || 0;
      const gutter = list.offsetWidth - list.clientWidth;
      const want = `${Math.max(0, inset - gutter)}px`;
      if (list.style.paddingInlineEnd !== want) list.style.paddingInlineEnd = want;
    };

    this._listsWatch ??= new ResizeObserver(entries => {
      for (const entry of entries) fit(entry.target);
    });

    for (const list of body.querySelectorAll(".sf-view-head-list")) this._listsWatch.observe(list);
  } // The name field of a window gets the focus once the window and the field
  // have drawn (a few frames at most).


  _focusName(body, tries = 8) {
    const next = globalThis.requestAnimationFrame ?? (fn => globalThis.setTimeout(fn, 16));

    next(() => {
      if (this.open?.body !== body) return;
      const input = body.querySelector("[data-name] input");

      if (input && input.getClientRects().length) {
        if (!input.matches(":focus")) input.focus({
          preventScroll: true
        });
        return;
      }

      if (tries > 0) this._focusName(body, tries - 1);
    });
  }

  _foot(apply, reset) {
    const size = esc(this.size); // Apply first, then Reset (the set's window footers, view round 1 D3).

    return `<div class="sf-view-head-foot"><sf-button data-act="${esc(apply[0])}" size="${size}" text="${esc(apply[1])}"></sf-button><sf-button data-act="${esc(reset[0])}" size="${size}" appearance="outline" scheme="on-surface" text="${esc(reset[1])}"></sf-button></div>`;
  }

  _note(text) {
    return `<p class="sf-view-head-note">${esc(text)}</p>`;
  }

  _panel(kind) {
    const size = esc(this.size);

    if (kind === "filter") {
      // Larena Z-032: a host that keeps no saved filters gets the
      // fields alone, without the «Сохранённые / Поля» bar.
      if (!this.keepsFilters) return `<div class="sf-view-head-panel" data-tab-body>${this._panel("filter:fields")}</div>`;
      const items = [{
        id: "saved",
        label: this.text("headSavedTab")
      }, {
        id: "fields",
        label: this.text("headFieldsTab")
      }]; // R40 (VL-123, owner decision C447): «Сохранённые / Поля» are the
      // window's header bar (core .sf-bar): one line across the window,
      // the tabs fill the bar and lay their selected line on it.

      return `<div class="sf-bar" data-tabs-bar><sf-tabs data-tabs="filter" type="underline" size="${size}" fit="always" active-index="${this.tab.filter === "fields" ? 1 : 0}" items="${esc(JSON.stringify(items))}"></sf-tabs></div>` + `<div class="sf-view-head-panel" data-tab-body>${this._panel(this.tab.filter === "fields" ? "filter:fields" : "filter:saved")}</div>`;
    }

    if (kind === "filter:saved") {
      // R17 / C440 (VL-119): a new set is made here, from the conditions
      // on screen; off without conditions, and says why.
      const any = this.anyCondition;
      const plus = `<div class="sf-view-head-saved-new"><sf-button data-act="filter-new" size="${size}" appearance="ghost" scheme="primary" icon-start="add" text="${esc(this.text("headSaveCurrentNew"))}"${any ? "" : " disabled"}></sf-button>${any ? "" : this._note(this.text("headSaveNeedConditions"))}</div>`;
      if (!this.savedFilters.length) return this._note(this.text("headNoSaved")) + plus;
      const open = this.query.saved_filter == null ? null : String(this.query.saved_filter);
      return `<div class="sf-view-head-list" role="radiogroup" aria-label="${esc(this.text("headSavedTab"))}">${this.savedFilters.map(item => {
        const id = String(item.id);
        const label = `${item.name ?? id}${id === open && this.changed ? " •" : ""}`; // The marks on the UI ladder of the row's size, as the «⋯»
        // icon beside them (register VL-74, remark 7): 24, 20 compact.

        const marks = [id === this.defaultFilterId ? `<sf-icon icon="push_pin" size="${size}" data-sf-icon-scale="ladder" aria-label="${esc(this.text("headDefaultMark"))}" title="${esc(this.text("headDefaultMark"))}"></sf-icon>` : "", item.shared || item.kind === "shared" ? `<sf-icon icon="group" size="${size}" data-sf-icon-scale="ladder" aria-label="${esc(this.text("headSharedMark"))}" title="${esc(item.owner_name ? `${this.text("headSharedMark")}: ${item.owner_name}` : this.text("headSharedMark"))}"></sf-icon>` : ""].join("");
        return `<div class="sf-view-head-saved"><sf-radio data-saved="${esc(id)}" size="${size}" name="${this.view.instanceId}-saved" value="${esc(id)}" label="${esc(label)}"${id === open ? " checked" : ""}></sf-radio><span class="sf-view-head-saved-end">${marks}` + `<sf-button-icon data-saved-menu="${esc(id)}" size="${size}" icon="more_horiz" appearance="ghost" scheme="on-surface" aria-haspopup="menu" aria-label="${esc(this.text("headFilterActions").replace("{name}", item.name ?? id))}"></sf-button-icon></span></div>`;
      }).join("")}</div>${plus}`;
    }

    if (kind === "filter:fields") {
      const chosen = new Set(this.chosen);
      return `<div class="sf-view-head-list">${this.fields.map(field => `<sf-checkbox data-choose="${esc(field.key)}" size="${size}" label="${esc(field.label)}"${chosen.has(field.key) ? " checked" : ""}></sf-checkbox>`).join("")}</div>` + this._foot(["fields-apply", this.text("headApply")], ["fields-reset", this.text("headReset")]);
    }

    if (kind === "save") {
      // C440: the name is asked at save and suggested from the
      // conditions; «Сохранить» in the row writes into a chosen set.
      return this._note(this.text("headSaveNote")) + `<sf-input data-name size="${size}" label="${esc(this.text("headSaveName"))}" value="${esc(this._suggestName())}"></sf-input>` + `<sf-checkbox data-default size="${size}" label="${esc(this.text("headSaveDefault"))}"></sf-checkbox>` + (this.permissions.share_filters ? `<sf-checkbox data-shared size="${size}" label="${esc(this.text("headSaveShared"))}" description="${esc(this.text("headSaveSharedHint"))}"></sf-checkbox>` : "") + this._foot(["filter-save", this.text("headSave")], ["close", this.text("headCancel")]);
    }

    if (kind.startsWith("rename:")) {
      const item = this.savedFilter(kind.slice(7));
      return `<sf-input data-name size="${size}" label="${esc(this.text("headSaveName"))}" value="${esc(item?.name ?? "")}"></sf-input>` + this._foot(["filter-rename", this.text("headSave")], ["close", this.text("headCancel")]);
    }

    if (kind.startsWith("saved:")) {
      const item = this.savedFilter(kind.slice(6));
      return `<div class="sf-view-head-actions">${this._savedMenu(item).filter(entry => !entry.kind).map(entry => `<sf-button data-saved-act="${esc(entry.id)}" data-saved-id="${esc(item.id)}" size="${size}"${entry.disabled ? " disabled" : ""} appearance="ghost" scheme="${entry.status === "danger" ? "primary" : "on-surface"}"${entry.status === "danger" ? ' status="danger"' : ""} icon-start="${esc(entry.icon)}" text="${esc(entry.text)}"></sf-button>`).join("")}</div>`;
    }

    if (kind === "view-new") {
      // «Для всех» only where the host can write a shared view (view round 25).
      const shared = this.sharesViews;
      return this._note(this.text("headSaveViewNote")) + `<sf-input data-name size="${size}" label="${esc(this.text("headSaveName"))}"></sf-input>` + (shared ? `<sf-checkbox data-shared size="${size}" label="${esc(this.text("headSaveShared"))}" description="${esc(this.text("headSaveSharedHint"))}"></sf-checkbox>` : "") + this._foot(["view-save-new", this.text("headSave")], ["close", this.text("headCancel")]);
    }

    return "";
  } // «Вид» (owner decisions C405, C404; LH-7 and C298 before): the drill
  // menu of SIMAI Framework (sf-settings look="drill") with the shown
  // display kind's own rows -- each kind its own set -- every choice
  // applied at once and saved for the person (settings.save personal). A
  // locked row is drawn disabled; a row head.look leaves out is not drawn
  // (VR5-5). The columns are «Колонки» beside it (the table's own window,
  // C406), not rows here. Saving for everyone and resetting go through
  // «Изменено» (the state window).


  _lookItems() {
    const kind = this.kind;

    const settings = this._kindSettings(kind);

    const locked = new Set(this._locked());

    const off = key => locked.has(key) || locked.has(`layouts.${kind}.${key}`);

    const look = this.view.look;

    const shows = key => !look || look.includes(key);

    const lockText = this.text("headLocked");

    const caption = key => off(key) ? {
      caption: lockText
    } : {};

    const choice = (key, word, list, current) => ({
      id: key,
      type: "choice",
      text: this.text(word),
      value: String(current ?? ""),
      ...(off(key) ? {
        disabled: true
      } : {}),
      ...caption(key),
      options: list.map(([value, label]) => ({
        id: String(value),
        text: String(label)
      }))
    });

    const toggle = (key, word, value) => ({
      id: key,
      type: "switch",
      text: this.text(word),
      value: Boolean(value),
      ...(off(key) ? {
        disabled: true
      } : {}),
      ...caption(key)
    }); // A list of several (card fields, row actions) is a group of
    // switches, one per entry (the drill look has no multi-choice row).


    const switches = (key, word, list, current) => ({
      type: "group",
      text: this.text(word),
      items: list.map(([value, label]) => ({
        id: `${key}:${value}`,
        type: "switch",
        text: String(label),
        value: current.includes(String(value)),
        ...(off(key) ? {
          disabled: true
        } : {})
      }))
    }); // The view's own fields (VHF-13): the record fields the list draws
    // (its columns), not the filter's. The title is the card's own line,
    // never a field of it. A field of a type a row needs (a lane, a date)
    // the columns do not say is looked up among the host's described fields.


    const described = Array.isArray(this.description?.fields) ? this.description.fields : this.fields;
    const columns = (this.view.columns ?? []).filter(column => column?.key !== undefined && column?.key !== null && !column.system && !["select", "settings"].includes(String(column.key)));
    const record = columns.length ? columns : described;

    const pairs = list => list.map(field => [field.key, field.label ?? field.key]);

    const fieldsOf = test => {
      const own = record.filter(field => test(fieldType(field)));
      const known = new Set(own.map(field => String(field.key)));
      return pairs([...own, ...described.filter(field => !known.has(String(field.key)) && test(fieldType(field)))]);
    }; // How the list goes on past its first page (owner decision D1), the
    // table's and the cards' (view round 14): «Вместе» by default.


    const paging = [["pages", "headPagingPages"], ["more", "headPagingMore"], ["both", "headPagingBoth"], ["endless", "headPagingEndless"]].map(([value, word]) => [value, this.text(word)]);
    const items = [];

    const add = (key, item) => {
      if (shows(key) && item) items.push(item);
    };

    if (kind === "table") {
      const actions = (this.view.rowActionCatalog ?? []).map(action => [action.id, action.label ?? action.id]); // The table's own look (VR12A-1, D4, D5): under the list head the
      // gear holds the columns only (C406), so the density, the lines
      // and «Текст в одну строку» are set here.

      if (this.view.table) {
        // «Строки» (C446): Компактные / Обычные / Широкие, in that order.
        add("density", choice("density", "headDensity", [["compact", this.text("headDensityCompact")], ["normal", this.text("headDensityNormal")], ["wide", this.text("headDensityWide")]], settings.density)); // S-A 1 (VL-84, view part): a phone draws the table as a list,
        // where one line and the lines between columns do nothing:
        // hidden there, not disabled (a layout scope; the Framework's
        // item scope waits).

        if (this.mode !== "phone") {
          add("single_line", toggle("single_line", "headSingleLine", settings.single_line));
          add("lines", toggle("lines", "headLines", settings.lines));
        }
      }

      if (this.view.pagingOffered) add("paging", choice("paging", "headPaging", paging, settings.paging));
      if (actions.length) add("row_actions", switches("row_actions", "headRowActions", actions, settings.row_actions));
    } else if (kind === "board") {
      add("lane_field", choice("lane_field", "headLaneField", fieldsOf(type => LIST_TYPES.has(type)), settings.lane_field));
      add("empty_lanes", toggle("empty_lanes", "headEmptyLanes", settings.empty_lanes)); // The board's lanes, each with its switch, before the long list
      // of card fields: a lane hidden by its own «Скрыть» comes back
      // here (DEV 2026-11-24; the board's message names «Вид»).

      const lanes = this.view.board?.laneChoices ?? [];
      if (lanes.length) add("lanes", {
        type: "group",
        text: this.text("headLanes"),
        items: lanes.map(lane => ({
          id: `lane:${lane.value}`,
          type: "switch",
          text: String(lane.label),
          value: lane.shown === true
        }))
      }); // The card fields are «Поля» (R10, VL-109), not rows of «Вид».
    } else if (kind === "cards") {
      add("size", choice("size", "headCardSize", [["s", this.text("headSizeS")], ["m", this.text("headSizeM")], ["l", this.text("headSizeL")]], settings.size));
      add("card_labels", toggle("card_labels", "headCardLabels", settings.card_labels)); // C443 (R15, VL-114): browsing the pictures is the view's setting,
      // off unless the view or the person turns it on; offered where
      // the cards have a cover.

      if (this.view.cards?.cardsOptions?.coverField) add("cover_browse", toggle("cover_browse", "headCoverBrowse", settings.cover_browse));
      if (this.view.pagingOffered) add("paging", choice("paging", "headPaging", paging, settings.paging));
    } else if (kind === "calendar") {
      // The week start and the time zone are the request's (C293), never the view's.
      add("date_field", choice("date_field", "headDateField", fieldsOf(type => DATE_TYPES.has(type)), settings.date_field));
      add("color_field", choice("color_field", "headColourField", [...fieldsOf(type => LIST_TYPES.has(type)), ["", this.text("headColourNone")]], settings.color_field ?? ""));
    }

    return items;
  } // «Поля» of a board, the cards and the calendar (owner R10, VL-109): the
  // one list of the record's fields the kind draws -- the card's fields, the
  // calendar entry's -- as a fields list of the Framework's panel, ticked as
  // the kind draws them now. The title is the card's own line, never a field.


  _recordFieldsItems() {
    const kind = this.kind;
    if (!["board", "cards", "calendar"].includes(kind)) return [];
    const described = Array.isArray(this.description?.fields) ? this.description.fields : this.fields;
    const columns = (this.view.columns ?? []).filter(column => column?.key !== undefined && column?.key !== null && !column.system && !["select", "settings"].includes(String(column.key)));
    const record = (columns.length ? columns : described).filter(field => field.role !== "title" && field.title !== true && String(field.key) !== "title");
    if (!record.length) return [];
    const key = kind === "calendar" ? "event_fields" : "card_fields";

    const settings = this._kindSettings(kind);

    const current = (Array.isArray(settings[key]) ? settings[key] : []).map(String);
    const locked = new Set(this._locked());
    const off = locked.has(key) || locked.has(`layouts.${kind}.${key}`);
    return [{
      id: key,
      type: "fields",
      text: this.text("headFieldsTab"),
      ...(off ? {
        disabled: true
      } : {}),
      options: record.map(field => ({
        id: String(field.key),
        text: String(field.label ?? field.key),
        checked: current.includes(String(field.key))
      }))
    }];
  } // The kind's record fields now: {kind, key, value}.


  _recordFieldsNow() {
    const kind = this.kind;
    const key = kind === "calendar" ? "event_fields" : "card_fields";

    const value = this._kindSettings(kind)[key];

    return {
      kind,
      key,
      value: Array.isArray(value) ? value.map(String) : []
    };
  } // A field ticked or unticked in «Поля»: the kind's setting, applied at
  // once and kept for the person as «Вид»'s rows are (C298, C408).


  _onRecordFieldsChanged(event) {
    event.stopPropagation();
    const {
      id,
      value
    } = event.detail ?? {};
    if (!["card_fields", "event_fields"].includes(id) || !Array.isArray(value)) return;

    this._applySetting(this.kind, id, value.filter(one => one?.checked).map(one => String(one.id)));
  } // «Вид» and «Колонки» as the shown kind has them: «Колонки» for a table
  // only (the table's column window); the drill menu given its rows, anew
  // only when they change.


  _renderLook(one, set, lookShown) {
    const columns = one(".sf-view-head-columns");
    const table = this.view.table;
    const look = this.view.look; // R10 (VL-109): a board, the cards and the calendar have «Поля» at the
    // same place, opening their record fields (_recordFieldsItems).

    const tableColumns = this.kind === "table" && typeof table?.openColumnSettings === "function" && this.view.renders("settings");
    const fieldsItems = lookShown && this.kind !== "table" ? this._recordFieldsItems() : [];
    const columnsShown = lookShown && (!look || look.includes("columns")) && (tableColumns || fieldsItems.length > 0);
    set(columns, "hidden", columnsShown ? null : ""); // VL-83: the phone's zone has «Колонки» too (an icon beside «Вид»):
    // the column window was out of reach at 390.

    const columnsWord = this.text(this.kind === "table" ? "headColumns" : "headFieldsTab");
    if (columns?.localName === "sf-button-icon") set(columns, "aria-label", columnsWord);else set(columns, "text", columnsWord);
    set(columns, "title", columnsWord);
    const fieldsMenu = this._recordFieldsMenu;

    if (fieldsMenu && columns) {
      set(fieldsMenu, "for", this.kind !== "table" && columnsShown ? columns.id : `${columns.id}-off`);
      set(fieldsMenu, "size", this.size);
      set(fieldsMenu, "label", columnsWord);
      const fieldsKey = JSON.stringify([this.kind, fieldsItems]);

      if (this._recordFieldsKey !== fieldsKey) {
        this._recordFieldsKey = fieldsKey;
        fieldsMenu.items = fieldsItems;
      }
    }

    for (const node of this.root.querySelectorAll(".sf-view-head-look")) {
      if (node.localName === "sf-button") {
        set(node, "text", this.text("headLook"));
        set(node, "title", this.text("headLook"));
      } else set(node, "aria-label", this.text("headLook"));
    }

    const menu = this._lookMenu;
    if (!menu) return;
    set(menu, "label", this.text("headLook"));
    set(menu, "size", this.size);
    const items = lookShown ? this._lookItems() : [];
    const key = JSON.stringify([this.kind, items]);

    if (this._lookKey !== key) {
      this._lookKey = key;
      menu.items = items;
    }
  } // «Вид» opened by a call (sf-view openCustomize): the menu against its button.


  openLook() {
    const menu = this._lookMenu;
    const trigger = [...(this.root?.querySelectorAll(".sf-view-head-look") ?? [])].find(node => !node.hidden);
    if (!menu || !trigger || !this.view.renders("look")) return false;
    this._lookKey = null;
    this.render();
    if (typeof menu.open === "function") menu.open();else menu.toggle?.(trigger);
    return true;
  } // A row of «Вид» changed (sf-settings changed: {id, value}): a list of
  // switches (card fields, row actions) is one setting, the rest their own.


  _onLookChanged(event) {
    event.stopPropagation();
    const {
      id,
      value
    } = event.detail ?? {};
    if (typeof id !== "string" || !id) return;
    const kind = this.kind;

    const current = this._kindSettings(kind);

    const at = id.indexOf(":"); // A board lane shown or hidden: the board's own (it says so and
    // keeps it), not a setting of the kind.

    if (at > 0 && id.slice(0, at) === "lane") {
      const board = this.view.board;
      const entry = id.slice(at + 1);
      if (value === true) board?.showLane?.(entry);else board?.hideLane?.(entry);
      this.render();
      return;
    }

    if (at > 0) {
      const key = id.slice(0, at);
      const entry = id.slice(at + 1);
      const now = Array.isArray(current[key]) ? current[key].map(String) : [];
      const next = value === true ? now.includes(entry) ? now : [...now, entry] : now.filter(one => one !== entry);

      this._applySetting(kind, key, next);

      return;
    }

    this._applySetting(kind, id, typeof value === "boolean" ? value : String(value ?? ""));
  }

  _locked() {
    const config = this.view.viewConfig;
    return [...(Array.isArray(config?.locked) ? config.locked : []), ...(Array.isArray(this.view.lockedSettings) ? this.view.lockedSettings : [])].map(String);
  } // What a display kind's settings are now: the view's document
  // (view-config/1 layouts.<kind>), what the person changed here, else what
  // the list shows.


  _kindSettings(kind) {
    const config = this.view.viewConfig?.layouts?.[kind] ?? {};
    const own = this._settings?.[kind] ?? {}; // The person's look of the kind in all their lists (C408) over the
    // view's document, what they set here over both.

    const merged = { ...copy(config),
      ...copy(this.view.kindPreferences?.(kind) ?? {}),
      ...copy(own)
    };

    if (kind === "table") {
      const visible = this.view.viewConfig?.fields?.visible;
      merged.columns ??= (Array.isArray(visible) ? visible : (this.view.columns ?? []).filter(column => column.visible !== false).map(column => column.key)).map(String);
      merged.row_actions ??= (this.view.rowActionCatalog ?? []).map(action => String(action.id));
      merged.paging ??= this.view.pagingOf?.("table") ?? "both"; // The density and one line as the table shows them (VR12A-1).
      // VL-76: the table's look is the truth once it is drawn -- a page
      // that moves it by a call (setTableView) is not outvoted by the
      // choice the person once made here, which the table applied.

      const table = this.view.table;

      if (table?.tableView) {
        merged.density = ["compact", "wide"].includes(table.shownViewDensity) ? table.shownViewDensity : "normal";
        merged.single_line = table.tableView.singleLine === true;
        merged.lines = table.tableView.lines === true;
      } else {
        merged.density ??= "normal";
        merged.single_line ??= false;
        merged.lines ??= false;
      }
    } // The card fields a board or the cards draw now (their own defaults
    // when the view names none), so the window ticks what is on the cards.


    const drawn = (kind === "board" ? this.view.board?.boardOptions : kind === "cards" ? this.view.cards?.cardsOptions : null)?.cardFields;

    if (kind === "board") {
      merged.card_fields ??= Array.isArray(drawn) ? [...drawn] : [];
      merged.empty_lanes ??= true;
    } // Cards S, M, L; M by default (C306). The calendar's week start comes
    // from the request context, never from a stored view (CA-2).
    // The fields a calendar entry shows now, so «Поля» ticks them (R10).


    if (kind === "calendar") {
      const calendar = this.view.querySelector?.("sf-view-calendar") ?? this.view.shadowRoot?.querySelector?.("sf-view-calendar");
      const shown = calendar?.calendarOptions?.eventFields;
      merged.event_fields ??= Array.isArray(shown) ? [...shown] : [];
    }

    if (kind === "cards") {
      merged.size ??= "m";
      merged.card_fields ??= Array.isArray(drawn) ? [...drawn] : []; // Labels over the values by default (D3); the cards' own paging (view round 14).

      merged.card_labels ??= this.view.cards?.cardsOptions?.cardLabels !== false; // Browsing the pictures as the cards do it now (C443): off by default.

      merged.cover_browse ??= this.view.cards?.cardsOptions?.browse === "scrub";
      merged.paging ??= this.view.pagingOf?.("cards") ?? "both";
    }

    for (const key of ["columns", "row_actions", "card_fields", "event_fields"]) if (Array.isArray(merged[key])) merged[key] = merged[key].map(String);

    return merged;
  } // A field's window from the Framework (C310, FO-5): it picks its width,
  // its conditions, its bottom sheet under 600 px and «Применить (N)», and
  // settles {action: apply | reset, value} or null (closed without either).
  // The window composition («Выбрано» line, footer) is the Framework's and
  // waits the owner's answer; the head only opens it and takes the answer.


  async _openWindow(key, anchor) {
    const api = this.filterWindow;
    const field = this.field(key);
    if (!api || !field || !anchor) return null;
    let answer = null;
    const given = this._windowGiven = givenField(this._pagedField(field));

    try {
      answer = await api.open({
        anchor,
        field: given,
        value: copy(givenEntry(field, this._listedEntry(field, this.filters[key])) ?? {}),
        size: this.size
      });
    } catch {
      answer = null;
    }

    if (this._windowGiven === given) this._windowGiven = null;
    if (!answer || answer.action !== "apply" && answer.action !== "reset") return answer;
    const filters = { ...this.filters
    };
    if (answer.action === "apply" && answer.value && typeof answer.value === "object" && this._active(key, answer.value)) filters[key] = copy(this._givenEntry(field, answer.value));else delete filters[key];
    if (same(filters, this.filters)) return answer;

    this._queryFrom(key, {
      filters
    });

    return answer;
  } // A field's window: the Framework's filter template for the field's type,
  // over a pending copy of its condition, with Apply and Reset.


  async _renderValue(key, body) {
    const field = this.field(key);
    if (!field || !body) return;
    body.className = "sf-view-head-panel";
    body.setAttribute("data-kind", `value:${key}`);
    const open = this.open;
    let renderers = globalThis.SF?.fieldRenderers;

    if (!renderers?.renderFilterField) {
      // Pressed before the field renderers are here: the window says so and
      // fills when they come.
      body.innerHTML = this._note(this.text("stateLoading"));
      renderers = await globalThis.SF?.whenFieldRenderers?.().catch(() => null);
    }

    if (this.open !== open || open?.body !== body) return;
    const render = globalThis.SF?.render;
    const html = globalThis.SF?.html;

    if (!renderers?.renderFilterField || !render || !html) {
      body.innerHTML = this._note(this.text("stateLoadFailed"));
      return;
    } // The body may hold another window's markup or the line above.


    if (open.end?.parentNode !== body) {
      open.end = globalThis.document.createComment("");
      body.replaceChildren(open.end);
    } // The step of the Framework's own filter window, rows and buttons alike.


    const size = "1";
    const host = {
      size,
      getFieldText: () => null,
      getFilterControlValue: () => ({ ...this.temp
      }),
      patchTempFilterValue: (_key, patch) => {
        this.temp = { ...this.temp,
          ...patch
        };

        this._renderValue(key, body);
      },
      getFilterOperatorLabel: operator => this._operator(operator, field),
      getFilterOptionSearch: () => this.optionSearch[key] ?? "",
      patchTempFilterOptionSearch: (_key, search) => {
        this.optionSearch[key] = search;

        this._renderValue(key, body);
      },
      getVisibleFilterOptions: () => {
        const search = String(this.optionSearch[key] ?? "").trim().toLowerCase();
        return this._options(field).filter(option => !search || String(option.label).toLowerCase().includes(search));
      },
      renderFilterOption: (_field, option, selected) => html`<sf-checkbox size=${size} label=${option.label}
                ?checked=${[...selected].some(one => one !== null && String(one) === String(option.value))}
                @change=${event => {
        const values = new Set((this.temp.values ?? []).filter(one => one === null || String(one) !== String(option.value)));
        if (event.target?.checked ?? event.detail?.checked) values.add(option.value);
        this.temp = { ...this.temp,
          operator: this.temp.operator ?? field.filter?.defaultOperator ?? "in",
          values: [...values]
        };
      }}></sf-checkbox>`,
      getEndpointFilterPage: () => null,
      loadEndpointFilterPage: () => null
    };

    const options = this._pagedField(field); // The Framework's own list asks for the pages.


    if (options.filter?.provider) {
      delete host.renderFilterOption; // Its rows scroll under the search, over the buttons.

      host.filterWindow = true;
    }

    const words = this.temp && conditionActive(this.temp) ? this._conditionWords(field, this.temp) : "";
    render(html`
            <div class="sf-view-head-value">${(0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.pageKnows)() || (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.isSecret)(field) ? (0,_view_common_present_names_js__WEBPACK_IMPORTED_MODULE_1__.presentFilterField)(renderers.renderFilterField, options, host) : renderers.renderFilterField(options, host)}</div>
            ${words ? html`<p class="sf-view-head-note">${words}</p>` : ""}
            <div class="sf-view-head-foot">
                <sf-button data-act="value-apply" size=${size} text=${this.text("headApply")}></sf-button>
                <sf-button data-act="value-reset" size=${size} appearance="outline" scheme="on-surface" text=${this.text("headReset")}></sf-button>
            </div>`, body, {
      renderBefore: open.end
    });
    this.view._nameControls?.(body, "head");
  } // ---------- the menus ----------


  _savedMenu(item) {
    if (!item) return [];
    const id = String(item.id);
    const mine = item.kind === "own" || item.mine === true;
    const entries = [];

    if (mine) {
      entries.push({
        id: "rename",
        text: this.text("headRename"),
        icon: "edit"
      });
      entries.push({
        id: "update",
        text: this.text("headUpdate"),
        icon: "sync",
        disabled: !this.savable(item)
      });
    } // The default one says how to stop that where the host can (port 1.19.0);
    // elsewhere it says what it is, and only another one takes its mark.


    if (id === this.defaultFilterId && this.view.clearsDefaultFilter?.()) entries.push({
      id: "default-off",
      text: this.text("headClearDefault"),
      icon: "push_pin"
    });else entries.push({
      id: "default",
      text: id === this.defaultFilterId ? this.text("headDefaultMark") : this.text("headMakeDefault"),
      icon: "push_pin",
      disabled: id === this.defaultFilterId
    });
    if (mine && (item.may_share || this.permissions.share_filters)) entries.push({
      id: "share",
      text: item.shared ? this.text("headUnshare") : this.text("headShare"),
      icon: item.shared ? "lock" : "group"
    });
    if (!mine && item.kind !== "system") entries.push({
      id: "copy",
      text: this.text("headCopy"),
      icon: "content_copy"
    });

    if (mine) {
      entries.push({
        type: "separator"
      });
      entries.push({
        id: "delete",
        text: this.text("headDelete"),
        icon: "delete",
        status: "danger"
      });
    }

    return entries;
  }

  async _menu(anchor, label, entries) {
    const button = anchor?.querySelector?.("button") ?? anchor;
    const turn = this._listTurns;
    this._menuOpened = true;
    const choice = await (0,_view_common_menu_open_js__WEBPACK_IMPORTED_MODULE_0__.menuOpen)({
      anchor: button,
      label,
      entries,
      size: this.size
    });
    this._menuOpened = false;
    return turn === this._listTurns ? choice?.id ?? null : null;
  } // ---------- events ----------


  _onClick(event) {
    const target = event.target;
    if (!target?.closest) return; // R17 / C440 (VL-119): «Сохранить» writes the chosen set at once;
    // «Сбросить изменения» puts it back on screen; «Вернуть» brings back
    // the conditions a set replaced.

    if (target.closest("[data-filter-update]")) {
      this._writeFilter(this.query.saved_filter);

      return;
    }

    if (target.closest("[data-filter-revert]")) {
      const open = this.openFilter;
      if (open) this._useSaved(open.id, {
        quiet: true
      });
      return;
    }

    if (target.closest("[data-filter-undo]")) {
      const kept = this._undoKept;

      this._hideUndo();

      if (kept) {
        // The set comes back as it was opened, with its revision.
        const {
          opened,
          ...patch
        } = kept;
        this.view._openedFilter = opened;

        this._query(patch);
      }

      return;
    } // R6 / C440 (VL-105): the view's own reset, beside «Сохранить».


    if (target.closest("[data-view-reset]")) {
      this._resetView();

      return;
    }

    const unchoose = target.closest("[data-unchoose]");

    if (unchoose) {
      const key = unchoose.getAttribute("data-unchoose");
      const filters = { ...this.filters
      };
      delete filters[key];

      this._queryFrom("", {
        filters_chosen: this.allChosen.filter(name => name !== key),
        filters
      });

      return;
    }

    if (target.closest("[data-clear]")) {
      const filters = { ...this.filters
      };

      for (const key of [...this.chosen, ...this.strayConditions]) delete filters[key]; // A field the list does not describe leaves the chosen ones as
      // well: the host would be asked for it again.


      const asked = this.query.filters_chosen;
      const strays = Array.isArray(asked) && this.fields.length > 0 && asked.some(key => !this.field(String(key))); // V-R54-2: one reset path -- clearing the conditions leaves the
      // saved filter too (the table's «Сбросить фильтры» does the same).

      this._queryFrom("", {
        filters,
        saved_filter: null,
        ...(strays ? {
          filters_chosen: this.chosen
        } : {})
      });

      return;
    }

    const field = target.closest("[data-field]");

    if (field && this.filterWindow) {
      this._openWindow(field.getAttribute("data-field"), field);

      return;
    }

    if (field && this.mode === "phone") {
      this._openKind(`value:${field.getAttribute("data-field")}`);

      return;
    }

    const opener = target.closest("[data-head-open]");

    if (opener) {
      this._openKind(opener.getAttribute("data-head-open"));

      return;
    } // «Колонки» (C404, C406): the table's own column window, against it.


    const columns = target.closest(".sf-view-head-columns, [data-columns]"); // «Поля» of a board, the cards, the calendar: sf-settings' own trigger (for=).

    if (columns && this.kind !== "table") return;

    if (columns) {
      // After this click has gone by: the window opened during it took
      // the same click for one outside it and closed at once.
      const anchor = columns.closest(".sf-view-head-columns") ?? columns;
      setTimeout(() => this.view.table?.openColumnSettings?.(anchor), 0);
      return;
    }

    if (target.closest("[data-zone-toggle]")) {
      this._setZoneOpen(!this.zoneOpen);

      return;
    }

    const views = target.closest("[data-views], [data-kind-menu]");

    if (views) {
      this._viewsMenu(views);

      return;
    }

    const listMenu = target.closest("[data-list-menu]");

    if (listMenu) {
      this._listMenu(listMenu);

      return;
    } // The phone zone's «Сохранить» saves at once too (R6, C440).


    if (target.closest("[data-state-menu]")) {
      this._saveOpenView();

      return;
    }

    const create = target.closest("[data-create]");

    if (create && this.mode === "phone") {
      const items = this.createItems;

      if (items.length > 1) {
        this._menu(create, this.text("headCreate"), items.map(item => ({
          id: String(item.id),
          text: String(item.name ?? item.id),
          icon: item.icon ?? "add"
        }))).then(id => {
          if (id !== null) this._create(id);
        });
      } else this._create(items[0]?.id ?? null);
    }
  }

  _onCreatePress(event) {
    if (this.mode === "phone" || !event.target?.closest?.(".sf-view-head-create")) return;

    this._create(this.createItems[0]?.id ?? null);
  }

  _onCreateSelect(event) {
    if (!event.target?.closest?.(".sf-view-head-create")) return;
    const id = event.detail?.id;
    if (id !== null && id !== undefined) this._create(String(id));
  }

  _create(id) {
    this.raise("view.create_record", {
      item: id === null || id === undefined ? null : String(id)
    });
  } // The views menu (VS-3): the saved views by level -- system, for everyone,
  // mine -- the open one checked, then «Save as a new view». The phone's
  // display-kind icon opens the kinds alone.


  async _viewsMenu(anchor) {
    const kindsOnly = Boolean(anchor?.closest?.("[data-kind-menu]"));
    const current = this.currentView;
    const entries = [];

    if (kindsOnly) {
      for (const kind of this.kinds) {
        // A pick-one list: the current kind is a checked menuitemradio
        // (aria-checked, the chosen row's fill), each with its own glyph.
        entries.push({
          id: `kind:${kind}`,
          text: this.kindLabel(kind),
          icon: KINDS[kind],
          kind: "radio",
          checked: kind === this.kind
        });
      }
    } else {
      const levels = ["system", "shared", "personal", ""];
      const leveled = this.savedViews.some(view => this.viewLevel(view));

      for (const level of levels) {
        const list = this.savedViews.filter(view => this.viewLevel(view) === level);
        if (!list.length) continue;
        if (entries.length) entries.push({
          type: "separator"
        });
        if (leveled && level) entries.push({
          type: "heading",
          text: this.text(`headLevel${level[0].toUpperCase()}${level.slice(1)}`)
        });

        for (const view of list) {
          const own = {
            system: "bookmarks",
            shared: "group",
            personal: "person"
          }[level] ?? "bookmarks";
          entries.push({
            id: `view:${view.key}`,
            text: String(view.label ?? view.name ?? view.key),
            icon: view === current ? "check" : own
          });
        }
      }

      if (this.view.hostOffers("saved-views")) {
        if (entries.length) entries.push({
          type: "separator"
        });
        entries.push({
          id: "view:new",
          text: this.text("headViewNew"),
          icon: "add"
        });
      }
    }

    if (!entries.length) return;
    const id = await this._menu(anchor, this.text(kindsOnly ? "headDisplay" : "headViews"), entries);
    if (!id) return;
    if (id.startsWith("kind:")) return this._setKind(id.slice(5));
    if (id === "view:new") return this._openKind("view-new");

    this._openSavedView(id.slice(5));
  }

  _openSavedView(key) {
    const view = this.savedViews.find(item => String(item.key) === String(key));
    const type = view?.settings?.layout && this.kinds.includes(view.settings.layout) && this.drawable(view.settings.layout) ? view.settings.layout : this.kind; // Another view starts from what is saved for it: no change of the
    // person's carries over from the view they left; a change waiting for
    // «Сохранить» (R19) is dropped and the saved look drawn again.

    this._dropPending(); // A host that lists its views without saved-views has no view.open
    // (view round 26, r25 acceptance O1): the view is opened by the query
    // alone, which names it -- one query.change, after the kind is
    // switched without a query of its own. view.open went unanswered
    // there, the kind's query still named the view left, and the list
    // kept «Все заказы» under the picked view's kind.


    const opens = this.view.hostOffers("saved-views"); // A view saved as a board opens as one (and a table view as a table):
    // the layout's own query first, then the view.

    if (type !== this.view.layoutKind && this.drawable(type)) this.view.switchLayout?.(type, {
      refresh: opens
    }); // Its filter fields come with it (VS-8): the ones it keeps, else none
    // chosen (the fields of its conditions, as the host answers them).

    const query = { ...(this.view.query ?? {})
    };
    delete query.filters_chosen;
    const fields = keptFields(view);
    this.view.query = { ...query,
      ...(fields ? {
        filters_chosen: fields
      } : {}),
      view: {
        id: key,
        type
      }
    }; // No view.open to keep it by: kept here for the next visit (round 33).

    if (!opens) this.view._keepView?.(key);
    if (!opens) this.view._openedLook = null;
    if (opens) this.view.openView?.(key);else this.view.refresh?.("view-switch");
    this.render();
  } // «Сохранить» of a changed view (R6 / C440, VL-105; VL-80 and VL-99
  // superseded): the open view saved as it is shown, at once, at the level
  // the person may write -- a shared view with the right to change shared
  // views for everyone; a shared one without the right, or a system one, as
  // the person's own beside it (_saveBeside); a personal one with view.save
  // under its key. The settings changed here and waiting for this press go
  // with it (R19, _commitSettings). A new view is the views list's «+».


  _saveOpenView() {
    if (!this.viewChanged) return;
    const view = this.currentView;
    const level = this.saveLevel;
    if (!view || !level) return;
    if (!this.viewSavable) return;
    if (level === "shared") return this._saveViewForAll();
    if (["shared", "system"].includes(this.viewLevel(view))) return this._saveBeside(view);
    if (this._viewMoved(view, "view.save")) return;
    const pending = this._settings;

    this._commitSettings();

    this._keepPending(pending, view, this.view.saveView?.({
      key: view.key,
      label: view.label ?? view.name ?? view.key,
      revision: this._viewRevision(view),
      level: "personal",
      settings: { ...(view.settings ?? {}),
        ...this._viewFields(view),
        layout: this.kind
      }
    }));

    this._settings = null;
    this.render();
  } // A view for everyone the person may not change: never written under its
  // key, a host might take it for the person's and everyone would lose it; a
  // system one no host writes. The
  // list goes over to the person's own (sf-view _openSaved).


  _saveBeside(view) {
    // Pressed again while the first is on its way: what was changed since waits.
    if (this.view._besideAsked.has(String(view.key))) return;

    const {
      key,
      label,
      taken
    } = this.view._ownBeside(view);

    const pending = copy(this._settings ?? {});
    const layouts = { ...view.settings?.layouts
    };

    for (const [kind, entry] of Object.entries(pending)) layouts[kind] = { ...layouts[kind],
      ...entry
    };

    this.view.saveView({
      key,
      label,
      level: "personal",
      settings: { ...(view.settings ?? {}),
        ...(Object.keys(layouts).length ? {
          layouts
        } : {}),
        ...this._viewFields(view),
        layout: this.kind
      }
    }, {
      from: view,
      taken,
      opens: true,
      opened: () => this._settingsSaved(pending)
    });
  } // The settings that went into the view just opened are the person's (R19, as a
  // new view's); one changed while it was on its way still waits.


  _settingsSaved(pending) {
    for (const [kind, entry] of Object.entries(pending)) {
      for (const [key, value] of Object.entries(entry)) this.view.keepKindSetting?.(kind, key, value);
    }

    if (!same(this._settings ?? {}, pending)) return;
    this.view.table?.commitPendingView?.();
    this._settings = null;
    this._baseline = null;
  } // The revision a view is written over: the one it was opened at, so a
  // view changed elsewhere since answers a conflict.


  _viewRevision(view) {
    const opened = this.lookOf(view);
    return opened ? opened.revision ?? undefined : view.revision;
  }

  _viewMoved(view, intent) {
    const opened = this.lookOf(view);
    if (!opened) return false;
    const now = openedLook(view);
    if (!quietlyMoved(opened, view, now.kind !== opened.kind || !same(now.fields, opened.fields) || opened.order !== undefined && !same(now.order, opened.order), now.print)) return false;

    this.view._sayMoved(intent, {
      key: view.key
    }, view);

    return true;
  } // After a conflict the settings changed here still wait for «Сохранить»,
  // so it can be pressed again.
  // Not once the view was left or reset meanwhile (_dropPending).


  _keepPending(pending, view, writing) {
    const drops = this._drops;
    Promise.resolve(writing).then(answer => {
      if (answer?.answer !== "conflict") return;
      if (pending && drops === this._drops && !this._settings && String(this.currentView?.key) === String(view.key)) this._settings = pending;
      this.render();
    });
  }

  async _listMenu(anchor) {
    // A host row with an href is a real link (view round 35): a press
    // with a modifier key, or the middle button, is the browser's own --
    // a new tab or window, nothing raised, this page stays. A plain press
    // or Enter is held back here, so the host can refuse the event below
    // and route the page itself.
    let browsers = false;
    const doc = globalThis.document;

    const onPress = event => {
      const path = event.composedPath?.() ?? [];
      const link = path.find(node => node?.localName === "a" && node.hasAttribute?.("href"));
      if (!link || !path.some(node => node?.localName === "sf-menu-context")) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) browsers = true;else event.preventDefault();
    };

    doc?.addEventListener?.("click", onPress, true);
    let id = null;

    try {
      id = await this._menu(anchor, this.text("headListMenu"), this.listEntries);
    } finally {
      doc?.removeEventListener?.("click", onPress, true);
    }

    if (!id) return;

    if (String(id).startsWith(HOST_ACTION)) {
      const action = String(id).slice(HOST_ACTION.length); // Taken away by the host while the menu stood open: nothing to ask.

      if (browsers || !this.hostActions.some(item => String(item.id) === action)) return; // The table's own request: sf-view-table-toolbar-action {action,
      // href}, cancelable; not refused, an href is followed.

      return this.table?.requestToolbarAction?.(action);
    } // The card's own arranging mode (C311 (1), RC-4).


    if (id === "record-fields") return this.view.openRecordSettings?.(); // Rights and export are the host's pages: the view says which was asked.

    this.view.sfEmit?.("settings-open", {
      id
    });
  } // The display kind: the view swaps its layout live (table <-> board,
  // keeping the marks and the record card beside), then asks the host with
  // the new layout's query. A kind the view cannot draw is not offered.


  _setKind(kind) {
    if (!this.kinds.includes(kind) || kind === this.kind) return;
    if (!this.drawable(kind)) return this.render();
    const allowed = this.view.sfEmit?.("display-change", {
      kind,
      previous: this.kind
    }, {
      cancelable: true
    });
    if (allowed === false) return this.render();
    this.view.setAttribute("data-display", kind); // A view that is gone keeps its name in the query: the first one drawn
    // in its place is not opened by a change of the kind. With none named the
    // default view is on screen, wherever it stands in the list.

    const view = {
      id: this.query.view?.id || (this.openView?.key ?? null),
      type: kind
    };
    if (typeof this.view.switchLayout !== "function") return this._query({
      view
    }); // The query names the kind, then the view swaps its layout and asks
    // the host once, with the layout's own query (a board's lane window).
    // The page is the view's to keep (LV2-8): the record first on screen
    // stays on screen in the new kind.

    this.view.query = { ...this.view.query,
      view
    };
    this.view.switchLayout(kind);
  }

  _onChange(event) {
    const kinds = event.target?.closest?.("[data-kinds]");

    if (kinds && event.target === kinds) {
      const value = event.detail?.value;
      if (value) this._setKind(String(value));
    }
  }

  _onInput(event) {
    const search = event.target?.closest?.("[data-search]");
    if (!search) return;
    clearTimeout(this._searchTimer); // The search text is never saved: it goes with the query only (C297).

    this._searchTimer = setTimeout(() => {
      this._searchTimer = null;

      this._query({
        search: String(search.value ?? "")
      });
    }, 300);
  }

  _onKey(event) {
    const search = event.target?.closest?.("[data-search]"); // Enter says the search at once (DEV r26 acceptance O1, as the table's
    // own search does since round 26, Larena 9b): what waits for the
    // pause goes now; a text already said is not said twice.

    if (search && event.key === "Enter" && !event.isComposing && this._searchTimer) {
      clearTimeout(this._searchTimer);
      this._searchTimer = null;

      this._query({
        search: String(search.value ?? "")
      });

      return;
    }

    if (!search || event.key !== "Escape" || !search.value) return;
    search.value = "";
    clearTimeout(this._searchTimer);

    this._query({
      search: ""
    });
  } // The search typed for the list before does not wait for the next one.


  _leaveSearch(text) {
    clearTimeout(this._searchTimer);
    this._searchTimer = null;
    const search = this.root?.querySelector("[data-search]");
    if (search) search.value = text;
  }

  _onSearchReset(event) {
    if (!event.target?.closest?.("[data-search]")) return;
    clearTimeout(this._searchTimer);

    this._query({
      search: ""
    });
  }

  _onTabs(event, body) {
    const tabs = event.target?.closest?.("[data-tabs]");
    if (!tabs) return;
    const name = tabs.getAttribute("data-tabs");
    const detail = event.detail ?? {};
    let id = detail.item?.id ?? detail.selected ?? detail.value ?? detail.index;

    if (name === "filter") {
      if (typeof id === "number" || /^\d+$/u.test(String(id))) id = ["saved", "fields"][Number(id)];
      if (!id) return;
      this.tab.filter = id;
      const target = body.querySelector("[data-tab-body]");
      if (target) target.innerHTML = this._panel(`filter:${id}`);
      if (target) this.view._nameControls?.(target, "head");
      if (target) this._fitLists(target);
    }
  }

  _onPanelInput() {}

  _onPanelChange(event, body) {
    const target = event.target;
    const saved = target?.closest?.("[data-saved]");

    if (saved && body.contains(saved)) {
      const checked = target.checked ?? saved.querySelector("input")?.checked;
      if (checked === false) return;

      this._useSaved(saved.getAttribute("data-saved"));

      return;
    }
  }

  _checked(node) {
    if (!node) return false;
    if (node.tagName === "INPUT") return node.checked;
    const input = node.querySelector?.("input");
    return input ? input.checked : node.hasAttribute("checked");
  }

  _value(node) {
    const input = node?.querySelector?.("input");
    return input?.value ?? node?.value ?? "";
  } // R19 (VL-115, view round 24; owner 2026-11-29 «Сбросить изменения не
  // сбрасывает, а Сохранить не сохраняет»): a setting changed in «Вид» or
  // «Поля» shows at once (C298) and waits for «Сохранить»
  // (_commitSettings); «Сбросить изменения» draws again the value it had
  // before the first change, kept here (_dropPending). Nothing is written
  // before the save. Once saved, what a person sets for how a kind looks
  // holds in all their lists of that kind (owner decision C408).


  _applySetting(kind, key, value) {
    const current = this._kindSettings(kind);

    if (same(current[key], value)) return;
    this._baseline ??= {};
    this._baseline[kind] ??= {};
    if (!Object.hasOwn(this._baseline[kind], key)) this._baseline[kind][key] = copy(current[key]);
    this._settings ??= {};
    this._settings[kind] = { ...(this._settings[kind] ?? {}),
      [key]: value
    };

    this._showSetting(kind, key, value); // A host that hands no saved view has no «Сохранить» to wait for
    // (viewChanged needs a view): the setting is the person's at once, as
    // before R19 (C298, C408), or it would be lost on the next load.
    // The same where the host declares no write for the open view
    // (view round 25: no «Сохранить» is drawn there, saveLevel).


    if (!this.currentView || this.saveLevel === null) {
      this._commitSettings();

      this._settings = null;
    }

    this.render();
  } // What a setting looks like on screen, without keeping it: the table's
  // rows, one line and lines go to the table as a pending look
  // (setTableView keep: false); the rest as they always showed.


  _showSetting(kind, key, value) {
    const table = this.view.table;
    if (kind === "table" && key === "columns") this._showColumns(value);else if (kind === "table" && key === "paging") this.view.applyPaging?.(value);else if (kind === "table" && key === "density") table?.setTableView?.({
      density: value
    }, {
      keep: false
    });else if (kind === "table" && key === "single_line") table?.setTableView?.({
      singleLine: value === true
    }, {
      keep: false
    });else if (kind === "table" && key === "lines") table?.setTableView?.({
      lines: value === true
    }, {
      keep: false
    }); // The cards' paging (view round 14, D1 for the cards) shows at once too.
    else if (kind === "cards" && key === "paging") this.view.applyPaging?.(value, "cards"); // A board's, the cards' and the calendar's settings show at once too
    // (VHF-13, C298): they only went to the host and showed after a reload.
    else if (kind !== "table") this.view.applyLayoutSettings?.(kind, {
      [key]: value
    });
  } // «Сохранить» (R19): the pending settings become the person's -- the
  // table's look in their tables (C408), the kind's look in their lists of
  // the kind -- and settings.save personal per kind to the host.


  _commitSettings() {
    const pending = this._settings;
    this.view.table?.commitPendingView?.();
    this._baseline = null;
    if (!pending) return;
    const config = this.view.viewConfig;

    for (const [kind, entry] of Object.entries(pending)) {
      if (!entry || !Object.keys(entry).length) continue;

      for (const [key, value] of Object.entries(entry)) this.view.keepKindSetting?.(kind, key, value);

      this.raise("settings.save", {
        layer: "personal",
        view: this.currentView?.key ?? null,
        type: kind,
        patch: copy(entry),
        ...(config?.revision != null ? {
          base_revision: config.revision
        } : {})
      });
    }
  } // The pending settings dropped (R19): the table's pending look goes, and
  // every other changed setting is drawn again with the value kept before
  // its first change. Nothing is written.


  _dropPending() {
    const baseline = this._baseline ?? {};
    const had = Boolean(this._settings || this._baseline);
    this._settings = null;
    this._baseline = null;
    this._drops = (this._drops ?? 0) + 1;
    this.view.table?.clearPendingView?.();

    for (const [kind, entry] of Object.entries(baseline)) {
      for (const [key, value] of Object.entries(entry)) {
        if (kind === "table" && ["density", "single_line", "lines"].includes(key)) continue;

        this._showSetting(kind, key, value);
      }
    }

    return had;
  } // The table's columns as «Настроить вид» says (view round 10, V10-2): a
  // column switched off there stayed in the table -- the setting went to the
  // host (settings.save) and nothing changed on screen. The table's own
  // column settings take it, without the table's own save (the head's
  // settings.save is the one write).


  _showColumns(keys) {
    const table = this.view.table;
    if (!Array.isArray(keys) || typeof table?.setColumnSettings !== "function") return;
    const on = new Set(keys.map(String));
    const columns = (this.view.columns ?? []).filter(column => column?.key !== undefined && column?.key !== null);
    table.setColumnSettings(current => {
      const next = { ...(current ?? {})
      };

      for (const column of columns) {
        const key = String(column.key);
        next[key] = { ...(next[key] ?? {}),
          visible: on.has(key)
        };
      }

      return next;
    }, "view-customize", false);
  } // The host's columns were given to the table: the ones chosen in «Вид» and
  // not saved yet show over them again.


  _showPendingColumns() {
    const keys = this._settings?.table?.columns;
    if (keys) this._showColumns(keys);
  }

  _saveSettings(layer, patch) {
    const view = this.currentView?.key ?? null;
    const config = this.view.viewConfig;
    this.raise("settings.save", {
      layer,
      view,
      type: this.kind,
      patch,
      ...(config?.revision != null ? {
        base_revision: config.revision
      } : {})
    });
  } // The menu of a saved filter closed without a choice, and the panel was drawn
  // anew under it: the focus goes to the same filter's «⋯» that stands now,
  // unless the person is somewhere already.


  _returnToSaved(id, body) {
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) return;
      const again = [...body.querySelectorAll("[data-saved-menu]")].find(node => node.getAttribute("data-saved-menu") === String(id));
      (again?.querySelector?.("button") ?? again)?.focus?.();
    });
  }

  _onPanelClick(event, body) {
    const target = event.target;
    if (!target?.closest) return;
    const menu = target.closest("[data-saved-menu]");

    if (menu) {
      const item = this.savedFilter(menu.getAttribute("data-saved-menu"));
      if (!item) return;
      if (this.mode === "phone") return this._openKind(`saved:${item.id}`); // The shared menu is not a layer of the filter window, so a press
      // on its item closed the window (LV4-7): the window opens again on
      // its saved sets, and shows the answer there (the pin after «по
      // умолчанию»). A rename opens its own window.

      this._menu(menu, this.text("headFilterActions").replace("{name}", item.name ?? item.id), this._savedMenu(item)).then(id => {
        if (!id && !menu.isConnected) this._returnToSaved(item.id, body);
        if (id) this._savedAction(id, item);

        if (id && id !== "rename" && !this.open) {
          this.tab.filter = "saved";

          this._openKind("filter");
        }
      });

      return;
    }

    const savedAct = target.closest("[data-saved-act]");

    if (savedAct) {
      this._savedAction(savedAct.getAttribute("data-saved-act"), this.savedFilter(savedAct.getAttribute("data-saved-id")));

      return;
    }

    const action = target.closest("[data-act]");
    if (!action) return;
    const act = action.getAttribute("data-act");

    const value = selector => this._value(body.querySelector(selector));

    switch (act) {
      case "close":
        this._closeOpen();

        return;

      case "filter-new":
        {
          // R17 / C440 (VL-119): the name window opens in the window «+»
          // was pressed in, at the same trigger.
          if (!this.anyCondition) return;
          const host = this.open?.host;

          this._show("save", host, body);

          if (host?.localName === "sf-drawer") host.setAttribute("heading", this._title("save"));else host?.setAttribute?.("label", this._title("save"));
          return;
        }

      case "fields-reset":
        {
          const open = this.openFilter;
          const keep = new Set(open?.fields ?? []);

          for (const box of body.querySelectorAll("sf-checkbox[data-choose]")) {
            const input = box.querySelector("input");
            if (input) input.checked = keep.has(box.getAttribute("data-choose"));
          }

          return;
        }

      case "fields-apply":
        {
          const keys = [...body.querySelectorAll("sf-checkbox[data-choose]")].filter(box => this._checked(box)).map(box => box.getAttribute("data-choose")); // What the window does not list is not taken off by it.

          keys.push(...this.allChosen.filter(key => !this.field(key)));
          const filters = Object.fromEntries(Object.entries(this.filters).filter(([key]) => keys.includes(key) || !this.field(key)));

          this._closeOpen();

          this._queryFrom("", {
            filters_chosen: keys,
            filters
          });

          return;
        }

      case "value-reset":
        {
          const key = this.open.kind.slice(6);
          const filters = { ...this.filters
          };
          delete filters[key];

          this._closeOpen();

          this._queryFrom(key, {
            filters
          });

          return;
        }

      case "value-apply":
        {
          const key = this.open.kind.slice(6);
          const filters = { ...this.filters
          };
          if (conditionActive(this.temp)) filters[key] = copy(this._givenEntry(this.field(key), this.temp));else delete filters[key];

          this._closeOpen();

          if (same(filters, this.filters)) return;

          this._queryFrom(key, {
            filters
          });

          return;
        }

      case "filter-save":
        {
          const name = value("[data-name]").trim();

          if (!name) {
            body.querySelector("[data-name]")?.setAttribute("status", "error");
            body.querySelector("[data-name] input")?.focus?.();
            return;
          }

          const filter = {
            name,
            fields: this.chosen,
            filters: this._activeFilters(),
            shared: this._checked(body.querySelector("[data-shared]")),
            default: this._checked(body.querySelector("[data-default]"))
          };

          this._closeOpen(); // C440: the new set is the chosen one at once (its conditions are
          // the ones on screen), so its «Сохранить» writes into it next.
          // Not when the person has gone on meanwhile: another filter opened
          // or conditions changed would become the new set's, and the next
          // «Сохранить» would write them over it.


          const at = JSON.stringify([this.query.saved_filter ?? null, this.chosen, this._activeFilters()]);
          Promise.resolve(this.raise("filter.save", {
            filter
          })).then(answer => {
            if (answer?.answer !== "applied") return;
            if (at !== JSON.stringify([this.query.saved_filter ?? null, this.chosen, this._activeFilters()])) return;
            const made = [...this.savedFilters].reverse().find(item => item?.name === name);
            if (made) this._query({
              saved_filter: String(made.id)
            });
          });
          return;
        }

      case "filter-update":
        {
          this._closeOpen();

          this._writeFilter(this.query.saved_filter);

          return;
        }

      case "filter-rename":
        {
          const id = this.open.kind.slice(7);
          const name = value("[data-name]").trim();
          if (!name) return;

          this._closeOpen();

          this.raise("filter.rename", {
            id,
            name
          });
          return;
        }

      case "view-save-new":
        {
          const label = value("[data-name]").trim();

          if (!label) {
            body.querySelector("[data-name]")?.setAttribute("status", "error");
            body.querySelector("[data-name] input")?.focus?.();
            return;
          }

          const level = this._checked(body.querySelector("[data-shared]")) ? "shared" : "personal";

          this._closeOpen();

          this.view.saveView?.({
            key: `view-${Date.now().toString(36)}`,
            label,
            level,
            settings: {
              filter_fields: this.chosen,
              layout: this.kind,
              ...(this._settings?.[this.kind] ? {
                layouts: {
                  [this.kind]: copy(this._settings[this.kind])
                }
              } : {})
            }
          }); // R19: the look waiting for «Сохранить» went into the new view;
          // the table keeps it as the person's, nothing waits any more.

          this.view.table?.commitPendingView?.();
          this._settings = null;
          this._baseline = null;
          return;
        }

      default:
    }
  }

  _saveViewForAll() {
    const view = this.currentView;
    if (!view || !this.viewSavable) return;
    if (this._viewMoved(view, "view.save_shared")) return;
    const pending = this._settings;
    if (this._settings?.[this.kind]) this._saveSettings("shared", this._kindSettings(this.kind)); // R19: the table's pending look becomes the person's too.

    this.view.table?.commitPendingView?.();
    this._baseline = null;

    this._keepPending(pending, view, this.view.saveView?.({
      key: view.key,
      label: view.label ?? view.name ?? view.key,
      revision: this._viewRevision(view),
      level: "shared",
      roles: view.roles,
      settings: { ...(view.settings ?? {}),
        ...this._viewFields(view),
        layout: this.kind
      }
    }));

    this._settings = null;
  }

  _resetView() {
    const view = this.currentView;
    if (!view) return; // Left as it was saved: a save beside it on its way opens nothing.

    this.view._viewTurn += 1;
    const place = this.placeChanges;
    const look = this.lookChanged; // R19 (VL-115): nothing was written before «Сохранить», so the reset
    // writes nothing either; the saved state is drawn again.

    if (this._dropPending()) this.render(); // Drawn again, it is opened anew, with what the list holds now.

    if (this.lookOf(view)) this.view._openedLook = openedLook(view); // The order and the page size are kept for the person's next visit as
    // they are pressed; so are the ones brought back.

    if (place.sort) this.view._keepPreference?.({
      sort: place.sort
    });
    if (place.per_page) this.view._keepPreference?.({
      pageSize: place.per_page
    }); // Nothing else was changed: the conditions are not the view's (C414)
    // and stay as they are.

    if (!look && Object.keys(place).length) return this._query({ ...place,
      page: 1
    });
    const filters = copy(view.query?.filters ?? view.filters ?? {}); // R6: a view that keeps no filter fields of its own leaves the
    // person's fields as they are (they were never its change, VS-8): the
    // reset took every chip away on the default view.

    const fields = Array.isArray(view.settings?.filter_fields) ? view.settings.filter_fields.map(String) : [...new Set([...this.chosen, ...Object.keys(filters)])];
    const layout = this.viewKind(view);
    if (typeof layout === "string" && layout !== this.kind && this.kinds.includes(layout)) this._setKind(layout);

    this._query({
      filters,
      filters_chosen: fields,
      ...place
    });
  } // The words changed (a language came): everything said again, and the name
  // offered in the window where the person has not written their own.


  wordsChanged() {
    this.render();

    this._sayName();
  }

  _sayName() {
    const input = this.open?.kind === "save" ? this.open.body?.querySelector?.("[data-name]") : null;
    if (!input || (input.value ?? input.getAttribute("value")) !== this._suggested) return;

    const name = this._suggestName();

    input.setAttribute("value", name);
    if (input.value !== name) input.value = name;
  } // C440 (VL-119): the name a new set is offered -- its conditions in
  // words («Срочность: Срочно, Состояние: Новый»).


  _suggestName() {
    this._suggested = this.chosen.filter(key => this._active(key, this.filters[key])).map(key => {
      const field = this.field(key);

      const words = this._conditionWords(field, this.filters[key]);

      return words ? `${field?.label ?? key}: ${words}` : String(field?.label ?? key);
    }).join(", ");
    return this._suggested;
  }

  _showUndo(kept) {
    const line = this.root?.querySelector("[data-filter-undo-line]");
    if (!line) return;
    this._undoKept = kept;
    const size = esc(this.size);
    line.innerHTML = `<span class="sf-view-head-filter-undo-text">${esc(this.text("headFilterUndoNote"))}</span><sf-button data-filter-undo size="${size}" appearance="ghost" scheme="primary" text="${esc(this.text("headFilterUndo"))}"></sf-button>`;
    line.hidden = false;
    clearTimeout(this._undoTimer);
    this._undoTimer = setTimeout(() => this._hideUndo(), 10000);
  }

  _hideUndo() {
    clearTimeout(this._undoTimer);
    this._undoKept = null;
    const line = this.root?.querySelector("[data-filter-undo-line]");

    if (line) {
      line.hidden = true;
      line.replaceChildren();
    }
  } // C440 (VL-119): a window's trigger shows that its window is open -- the
  // Framework's pressed look (.active), with aria-expanded from sf-popover
  // -- so the window reads as that button's.


  _markTrigger(popover, on) {
    if (!popover) return;
    popover.toggleAttribute("data-sf-view-head-open", on);
    popover.querySelector(':scope > [slot="trigger"] button')?.classList.toggle("active", on);
  }

  _markOpenTriggers() {
    for (const popover of this.root?.querySelectorAll("sf-popover[data-pop]") ?? []) {
      const on = Boolean(popover.open || popover.hasAttribute("open"));
      if (on !== popover.hasAttribute("data-sf-view-head-open")) this._markTrigger(popover, on);else if (on) popover.querySelector(':scope > [slot="trigger"] button')?.classList.add("active");
    }
  }

  _activeFilters() {
    return Object.fromEntries(this.chosen.filter(key => this._active(key, this.filters[key])).map(key => [key, copy(this.filters[key])]));
  } // Opening a saved filter puts its fields and conditions on screen; it
  // keeps the search (search AND filters).


  _useSaved(id, {
    quiet = false
  } = {}) {
    const item = this.savedFilter(id);
    if (!item) return; // C440 (VL-119): conditions that were not saved are replaced without
    // a question, and can come back («Несохранённые условия убраны · Вернуть»).

    const open = this.openFilter;
    const unsaved = open ? this.changed : this.anyCondition;

    if (!quiet && unsaved && String(open?.id ?? "") !== String(item.id)) {
      this._showUndo({
        opened: this.openedFilter,
        saved_filter: open ? String(open.id) : null,
        filters_chosen: [...this.allChosen],
        filters: copy(this.filters)
      });
    } // Chosen again, it is opened anew, with what the list holds now.


    if (this.openedFilter && !sameSet(item, this.openedFilter)) this.view._openedFilter = null;

    this._query({
      saved_filter: String(item.id),
      filters_chosen: Array.isArray(item.fields) ? item.fields.map(String) : Object.keys(item.filters ?? {}),
      filters: copy(item.filters ?? {})
    });

    if (this.open?.kind === "filter") this._renderOpen();
  }

  _savedAction(id, item) {
    if (!item) return;
    if (id === "rename") return this._openKind(`rename:${item.id}`);
    if (this.mode === "phone" && this.open?.kind?.startsWith("saved:")) this._closeOpen();
    if (id === "update") return this._writeFilter(item.id);
    if (id === "default") return this.raise("filter.default", {
      id: item.id
    });
    if (id === "default-off") return this.raise("filter.default", {
      id: item.id,
      default: false
    });
    if (id === "share") return this.raise("filter.share", {
      id: item.id,
      shared: !item.shared
    });
    if (id === "copy") return this.raise("filter.save", {
      filter: {
        name: `${item.name ?? item.id} ${this.text("headCopySuffix")}`,
        fields: item.fields ?? [],
        filters: copy(item.filters ?? {}),
        shared: false,
        default: false
      }
    });
    if (id === "delete") return this.raise("filter.delete", {
      id: item.id
    });
  }

  _query(patch) {
    this.view.changeQuery(patch, "head"); // V-R53 (1) (owner R53): the head draws what was chosen at once -- a
    // field added with no condition is its chip now; it waited for the
    // host's echo (0.9-1.0 s from the press on the stand). The echo draws
    // the head again with the host's word.

    this.render();
  }

}
__webpack_async_result__();
} catch(e) { __webpack_async_result__(e); } });

/***/ },

/***/ "d519a10f169a"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   pageCount: () => (/* binding */ pageCount),
/* harmony export */   rowActions: () => (/* binding */ rowActions),
/* harmony export */   rowFlag: () => (/* binding */ rowFlag),
/* harmony export */   rowWord: () => (/* binding */ rowWord),
/* harmony export */   sizesOf: () => (/* binding */ sizesOf)
/* harmony export */ });
// What a page writes on its page row for the list. sf-pagination draws the page
// numbers alone; the sizes, the actions and «all N» are the list's own (SIMAI
// Framework journal, setting-pagination-band-to-view and
// value-pagination-footer-parts-to-view, removed after 2027-01-31).

/** A word written on the view, else on its page row. */
const rowWord = (view, name) => view.getAttribute?.(name) || view.pagination?.getAttribute?.(name) || "";
/** A yes or no written on the page row, else `fallback`. */

function rowFlag(row, name, fallback) {
  const value = row?.getAttribute?.(name) ?? null;
  return value === null ? fallback : /^(|1|true|yes|on)$/iu.test(value);
}
/** The whole numbers above zero of a list. */

const sizesOf = text => String(text ?? "").split(/[\s,]+/u).map(Number).filter(size => Number.isInteger(size) && size > 0);
/** The actions of the page row's markup: "archive:To archive|delete:Delete::danger,disabled". */

function rowActions(row) {
  return String(row?.getAttribute?.("actions") ?? "").split("|").map(entry => {
    const [named, flags = ""] = entry.split("::");
    const [id, ...text] = named.split(":");
    const says = flags.toLowerCase().split(",").map(flag => flag.trim());
    return {
      id: id.trim(),
      text: text.join(":").trim(),
      disabled: says.includes("disabled"),
      danger: says.includes("danger")
    };
  }).filter(item => item.id || item.text).map((item, index) => ({ ...item,
    id: item.id || `action-${index + 1}`,
    text: item.text || item.id
  }));
}
/** The rows of the page on screen: the page size, or what is left on the last page of a known count. */

function pageCount(row) {
  const size = row?.pageSize;
  if (!(size > 0)) return undefined;
  if (row.countKnown === false || row.totalExact === false) return size;
  return Math.max(0, Math.min(size, row.total - (row.current - 1) * size));
}

/***/ },

/***/ "29f88c884ba1"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ROOT: () => (/* binding */ ROOT),
/* harmony export */   acceptLevel: () => (/* binding */ acceptLevel),
/* harmony export */   collapse: () => (/* binding */ collapse),
/* harmony export */   createTree: () => (/* binding */ createTree),
/* harmony export */   dropLevel: () => (/* binding */ dropLevel),
/* harmony export */   expandKnown: () => (/* binding */ expandKnown),
/* harmony export */   hasLevel: () => (/* binding */ hasLevel),
/* harmony export */   knownRecords: () => (/* binding */ knownRecords),
/* harmony export */   markLoading: () => (/* binding */ markLoading),
/* harmony export */   visibleRows: () => (/* binding */ visibleRows)
/* harmony export */ });
// The tree a data view shows when its host answers in levels (data view port
// 1.8.0). The host answers one level at a time -- the roots, or one node's
// children after tree.expand -- and the view keeps what it has been told and
// which nodes are open. The rows the table draws are a walk of that, in order,
// each row knowing its level and its place among its siblings; nothing here
// builds a tree out of a flat dump or decides where a node may go.
const ROOT = "\u0000root";

const keyOf = parent => parent === null || parent === undefined ? ROOT : String(parent);

function createTree() {
  return {
    nodes: new Map(),
    children: new Map(),
    expanded: new Set(),
    loading: new Set()
  };
}
/**
 * One level the host answered: the roots (parent null) or a node's children.
 * `append` keeps the children already known and adds the next page of them.
 */

function acceptLevel(tree, {
  parent = null,
  records = [],
  hasNext = false,
  cursor = null,
  append = false
} = {}) {
  const key = keyOf(parent);

  if (key === ROOT && !append) {
    tree.nodes.clear();
    tree.children.clear();
    tree.loading.clear(); // Open nodes stay open across a re-read: a person who opened a branch
    // and saved a row does not want it closed under them. They are dropped
    // when the node is gone, by the walk, which never reaches them.
  }

  for (const record of records) tree.nodes.set(String(record.id), record);

  const before = append ? tree.children.get(key)?.ids ?? [] : [];
  const seen = new Set(before);
  const ids = [...before, ...records.map(record => String(record.id)).filter(id => !seen.has(id))];
  tree.children.set(key, {
    ids,
    hasNext: Boolean(hasNext),
    cursor: cursor ?? null
  });

  if (key !== ROOT) {
    tree.expanded.add(key);
    tree.loading.delete(key);
  }

  return tree;
}
/** Whether a node's children are already known, so opening it needs no host. */

function hasLevel(tree, id) {
  return tree.children.has(keyOf(id));
}
function collapse(tree, id) {
  tree.expanded.delete(String(id));
  return tree;
}
function expandKnown(tree, id) {
  tree.expanded.add(String(id));
  return tree;
}
function markLoading(tree, id) {
  tree.loading.add(String(id));
  return tree;
}
/** Forget a node's children, so the next opening asks the host again. */

function dropLevel(tree, id) {
  tree.children.delete(keyOf(id));
  tree.expanded.delete(String(id));
  return tree;
}
/**
 * The rows to draw: the known tree walked from the roots through every open
 * node. A row is the record with `__tree` beside it -- the level from 0, whether
 * it has children and is open, and its place among its siblings for
 * aria-setsize and aria-posinset. A level with more to come ends in a row of
 * its own, `__tree.more`, which asks for the next page.
 */

function visibleRows(tree) {
  const rows = [];

  const walk = (key, level) => {
    const entry = tree.children.get(key);
    if (!entry) return;
    entry.ids.forEach((id, index) => {
      const record = tree.nodes.get(id);
      if (!record) return;
      const expanded = tree.expanded.has(id) && tree.children.has(id);
      rows.push({ ...record,
        __tree: {
          level: Number.isInteger(record.level) ? record.level : level,
          hasChildren: record.has_children === true,
          expanded,
          loading: tree.loading.has(id),
          setsize: entry.ids.length,
          posinset: index + 1
        }
      });
      if (expanded) walk(id, level + 1);
    });

    if (entry.hasNext) {
      rows.push({
        id: `__more:${key === ROOT ? "" : key}`,
        __tree: {
          level,
          more: true,
          parent: key === ROOT ? null : key,
          cursor: entry.cursor
        }
      });
    }
  };

  walk(ROOT, 0);
  return rows;
}
/** Every record the tree knows, open or not: what an action is checked against. */

function knownRecords(tree) {
  return [...tree.nodes.values()];
}

/***/ },

/***/ "4d9330f13af8"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
// extracted by mini-css-extract-plugin


/***/ },

/***/ "13b5af82de47"
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
// extracted by mini-css-extract-plugin


/***/ },

/***/ "892a0da25239"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("aliases", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("aliases", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "d3818183b14c"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("deprecations", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("deprecations", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "5b7d7695b41b"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("element-manifest", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("element-manifest", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "43090d1c8307"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("page-language", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("page-language", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "deb1a4d61565"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("smart-base", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("smart-base", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "9cfa361dcf18"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/answer-warning", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/answer-warning", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "af38b81e5cc3"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/control-id", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/control-id", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "f17a957e50f6"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/manifest-actions", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/manifest-actions", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "5ccd44f050bf"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/menu-open", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/menu-open", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "1e76dec67e80"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/options-source", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/options-source", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "15cc710b6cd3"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/preferences", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/preferences", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "d4a90f53d6e7"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/present-names", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/present-names", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "cb7ac7caf6a5"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/table-words", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/table-words", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "30439455ef2f"
(module) {

module.exports = (globalThis.SF && globalThis.SF.runtimeModule ? globalThis.SF.runtimeModule("view/view-names", 1) : new Promise((resolve, reject) => globalThis.addEventListener("sf-runtime-ready", () => globalThis.SF.runtimeModule("view/view-names", 1).then(resolve, reject), { once: true })));

/***/ },

/***/ "38d83a636029"
(module) {

module.exports = /*#__PURE__*/JSON.parse('{"title":"Pagination","runtime":{"action-apply-text":"Apply","action-choose-label":"Choose an action","action-for-all-label":"For all","actions-label":"Action for the selected records","actions-region-label":"Actions for the selected","aria-label":"Result pages","clear-selection-label":"Clear the selection","counting-label":"Counting","cursor-next-text":"Next","first-label":"First","last-label":"Last","next-label":"Next page","next-text":"Next","of-pages":"{page} of {count}","page-field-label":"Page:","page-label":"Page","page-size-label":"Per page:","page-size-text":"{size} per page","pages-label":"Pages:","previous-label":"Previous page","previous-text":"Back","range":"{from}–{to} of {total}","range-many":"{from}–{to} of many","selected-label":"Selected:","show-count-label":"count","show-more-count":"Show {count} more","show-more-text":"Show more","shown":"Showing {shown} of {total}","title-page":"Page {page}","total-label":"Total:"},"events":{"selection-clear":{"label":"Selection cleared"}}}');

/***/ },

/***/ "96e8b718b20a"
(module) {

module.exports = /*#__PURE__*/JSON.parse('{"title":"Пагинация","events":{"selection-clear":{"label":"Выделение снято"}},"runtime":{"action-apply-text":"Применить","action-choose-label":"Выберите действие","action-for-all-label":"Для всех","actions-label":"Действие с выбранными элементами","actions-region-label":"Действия с отмеченными","aria-label":"Страницы результатов","clear-selection-label":"Снять выделение","counting-label":"Считаем","cursor-next-text":"Дальше","first-label":"В начало","last-label":"Последняя","next-label":"Следующая страница","next-text":"Далее","of-pages":"{page} из {count}","page-field-label":"Страница:","page-label":"Страница","page-size-label":"На странице:","page-size-text":"По {size}","pages-label":"Страницы:","previous-label":"Предыдущая страница","previous-text":"Назад","range":"{from}–{to} из {total}","range-many":"{from}–{to} из многих","selected-label":"Отмечено:","show-count-label":"посчитать","show-more-count":"Показать ещё {count}","show-more-text":"Показать ещё","shown":"Показано {shown} из {total}","title-page":"Страница {page}","total-label":"Всего:"}}');

/***/ },

/***/ "80ad38cb6908"
(module) {

module.exports = /*#__PURE__*/JSON.parse('{"$comment":"Dated aliases of sf-view for the shim (core/js/aliases.js, standard §16 item 20).","component":"sf-view","since":"2026-10-27","remove_after":"2027-01-01","aliases":[{"from":"aria-label","to":null,"kind":"attribute","component":"sf-view","since":"2026-10-27","remove_after":"2027-01-01","mode":"host-attribute","section":"§3.1, §4.8","note":"stays a host attribute, read for the accessible name; no shim"},{"from":"sf-table-tree-intent","to":"sf-data-view-tree","kind":"event","component":"sf-view","since":"2026-10-27","remove_after":"2027-01-01","mode":"same-detail","cancelable":false,"section":"§8, vocabulary §9","note":"the view\'s announcement of the tree\'s port intents carried a table name; the detail {intent, payload} is unchanged"},{"from":"sf-data-view","to":"sf-view","kind":"tag","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","section":"rename plan R2 (ui-control RENAME-PLAN-2026-11-03), naming decision 2026-11-02","note":"the element is sf-view; sf-data-view is a subclass defined beside it until the date"},{"from":"list-roles","to":null,"kind":"attribute","component":"sf-view","since":"2026-11-10","remove_after":"2027-01-01","mode":"host-attribute","section":"simai.dataview-port 1.15.0 columns[].list (C31)","note":"the host sends each column\'s list role through the port (columns[].list); list-roles still names them for a host on 1.14.0 or earlier, noted in SF.deprecations, until the date"},{"from":"sf-data-view-open","to":"sf-view-open","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-data-view-deleted","to":"sf-view-deleted","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-data-view-answer","to":"sf-view-answer","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-data-view-state","to":"sf-view-state","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-data-view-tree","to":"sf-view-tree","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-data-view-files-drop","to":"sf-view-files-drop","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-data-view-saved-view-intent","to":"sf-view-save","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"},{"from":"sf-view-saved-view-intent","to":"sf-view-save","kind":"event","component":"sf-view","since":"2026-11-10","remove_after":"2027-01-01","mode":"same-detail","section":"vocabulary 1.1.5 §9 (save, kind view)","note":"a page\'s request to the view to save a shared saved view; the new detail adds kind: \\"view\\", and a detail without kind is read as a view"},{"from":"sf-data-view-list-open","to":"sf-view-list-open","kind":"event","component":"sf-view","since":"2026-11-03","remove_after":"2027-01-01","mode":"same-detail","section":"§8","note":"the event name carries the tag"}]}');

/***/ },

/***/ "7086146c00cc"
(module) {

module.exports = /*#__PURE__*/JSON.parse('{"id":"smart.view","tag":"sf-view","version":"1.57.22","kind":"leaf","settings":{"chrome":{"type":"string","default":"toolbar pagination select settings"},"head":{"type":"enum","values":["","list"],"default":""},"heading":{"type":"string","default":""},"no-heading":{"type":"boolean","default":false},"row-cap":{"type":"number","default":0,"integer":true,"min":0},"expected-columns":{"type":"number","default":4,"integer":true,"min":1},"list-shape":{"type":"string","default":""},"port-owner":{"type":"string","default":""},"port-record":{"type":"string","default":""},"port-group":{"type":"string","default":""},"size":{"type":"enum","values":["1/2","1"],"default":"1"},"layout":{"type":"enum","values":["auto","table","list","board","cards","calendar"],"default":"auto"},"layout-switch":{"type":"boolean","default":false},"list-below":{"type":"number","default":600},"quick-actions":{"type":"string","default":""},"row-open":{"type":"enum","values":["title","row"],"default":"title"},"list-roles":{"type":"string","default":""},"column-search-placeholder":{"type":"string"},"column-search-empty-text":{"type":"string"},"column-move-label":{"type":"string"},"filter-apply-text":{"type":"string"},"show-more-text":{"type":"string"},"selected-label":{"type":"string"},"total-label":{"type":"string"},"pages-label":{"type":"string"},"first-label":{"type":"string"},"previous-label":{"type":"string"},"page-label":{"type":"string"},"next-label":{"type":"string"},"last-label":{"type":"string"},"page-field-label":{"type":"string"},"action-choose-label":{"type":"string"},"actions-label":{"type":"string"},"actions-region-label":{"type":"string"},"clear-selection-label":{"type":"string"},"page-size-label":{"type":"string"},"pagination-aria-label":{"type":"string"},"paging":{"type":"enum","values":["pages","more","both","endless"],"default":"both"},"preferences-key":{"type":"string","default":""},"accept-files":{"type":"boolean","default":false},"collection":{"type":"string","default":""},"current":{"type":"string","default":""},"record-card":{"type":"string","default":""},"bulk-actions":{"type":"list","of":{"id":"string","label":"string","icon":{"type":"icon","optional":true}}},"page-sizes":{"type":"string","default":""},"first-answer":{"type":"object","optional":true}},"values":{"state":{"type":"state"},"total":{"type":"number","nullable":true},"selected":{"type":"id","optional":true},"selection":{"type":"list"}},"events":{"open":{"carries":{"id":"id","picture":"number","picture_src":"string"},"cancelable":true},"deleted":{"carries":{"ids":"list"}},"answer":{"carries":{"intent":{"type":"string"},"answer":{"type":"enum","values":["applied","conflict","refused","unavailable"],"schema":{"type":"string"}},"reason":{"type":"string","optional":true},"message":{"type":"string","optional":true},"data":{"type":"object","optional":true},"sequence":{"type":"number","integer":true,"optional":true},"effects":{"type":"list","optional":true},"instance_id":{"type":"string"}},"own-verb":true},"state":{"carries":{"state":{"type":"enum","values":["loading","populated","empty","error","no-access"],"schema":{"type":"string"}},"message":{"type":"string"},"instance_id":{"type":"string"}},"own-verb":true},"tree":{"carries":{"intent":"string","payload":{"type":"object","optional":true}},"own-verb":true},"files-drop":{"carries":{"files":{"type":"list","schema":{"items":{"type":"object"},"minItems":1}}},"own-verb":true},"pagination-count":{"shared":"count-on-request@1","carries":{"component":{"type":"object"},"tagName":{"type":"string"},"template":{"type":"string"},"reason":{"type":"enum","values":["total","last-page","action-for-all"],"schema":{"type":"string"}},"current":{"type":"number","integer":true},"pageSize":{"type":"number","integer":true}}},"save":{"carries":{"kind":{"type":"enum","values":["view"],"optional":true},"key":{"type":"string"},"label":{"type":"string"},"revision":{"type":"string","schema":{"type":["string","integer"]},"optional":true},"roles":{"type":"object","optional":true}}},"table-action-intent":{"shared":"table-intents@1","carries":{"action_id":{"type":"string","schema":{"minLength":1}},"record_ids":{"type":"list","schema":{"items":{"type":["string","integer"]},"minItems":1}}}},"table-column-settings-change":{"shared":"table-intents@1","carries":{"reason":{"type":"string"},"columnSettings":{"type":"object"},"tableSettingsKey":{"type":"string"},"target":{"type":"enum","values":["personal","shared"],"schema":{"type":"string"},"optional":true},"base_revision":{"type":"string","schema":{"type":["string","number"]},"optional":true}}},"table-column-settings-reset":{"shared":"table-intents@1","carries":{"target":{"type":"enum","values":["personal"],"schema":{"type":"string"}},"tableSettingsKey":{"type":"string","schema":{"type":["string","null"]}},"reason":{"type":"string","schema":{"type":"string"},"optional":true}}},"table-create-intent":{"shared":"table-intents@1","carries":{"item":{"type":"string","schema":{"type":["string","null"]}}}},"table-query-intent":{"shared":"table-intents@1","carries":{"reason":{"type":"enum","values":["context"]},"context":{"type":"object"},"sequence":{"type":"number","integer":true,"schema":{"minimum":1}}}},"table-template-delete":{"shared":"table-intents@1","carries":{"key":{"type":"string","schema":{"minLength":1}}}},"table-template-save":{"shared":"table-intents@1","carries":{"templates":{"type":"list","of":{"key":"string","label":"string","selected":"boolean","data":"object","settings":"object"},"schema":{"items":{"type":"object","required":["key","label","settings"],"properties":{"key":{"type":"string"},"label":{"type":"string"},"selected":{"type":"boolean"},"data":{"type":"object"},"settings":{"type":"object","properties":{"filter_fields":{"type":"array","items":{"type":"string"}}}}}},"minItems":1}}},"x-decision":"Event detail that is not a flat object (decision 2026-11-09, control/evidence/2026-11-09-pro-queue): a non-flat detail is a flat carries map whose fields carry the nesting -- §4.2 types, `of` for a list\'s entries and `schema` for what the manifest checks; a detail that is not an object (§8) is carried in a named field, and its old shape stays on the dated alias names with mode split and the element\'s adapter. template-save carries templates, a list of one or more templates; sf-table-template-save and onTemplateSave keep the 1.3 detail (the template object, or the array of them) through sfAliasAdapters. sf-view reads detail.templates and, until 2027-01-01, a bare template or array from a table before sf-view-table 1.16.0."},"table-template-select":{"shared":"table-intents@1","carries":{"key":{"type":"string","schema":{"minLength":1}}}},"host-port-request":{"shared":"host-port@1","carries":{"component":{"type":"object","optional":true},"context":{"type":"object","optional":true}}},"list-open":{"carries":{"reason":{"type":"id","schema":{"enum":["row-cap"]}},"query":{"type":"object"}}},"table-cell-set":{"shared":"table-intents@1","carries":{"id":{"type":"string","schema":{"type":["string","integer"]}},"key":{"type":"string"},"value":{"type":"id"},"revision":{"type":"string","schema":{"type":["string","integer","null"]}}}},"table-rows-reorder":{"shared":"table-intents@1","carries":{"ids":{"type":"list","schema":{"items":{"type":"string"},"minItems":1}},"before":{"type":"string","schema":{"type":["string","null"]}},"order":{"type":"list","schema":{"items":{"type":"string"}}}}},"display-change":{"carries":{"kind":{"type":"enum","values":["table","board","cards","calendar","list","tree"]},"previous":{"type":"string"}},"cancelable":true},"settings-open":{"carries":{"id":{"type":"enum","values":["record-fields","rights","export","record-field-add"]}},"cancelable":true}},"actions":{"refresh":{"with":{"reason":{"type":"string","optional":true}}},"change-query":{"with":{"patch":"object","reason":{"type":"string","optional":true}},"concurrency":"latest"},"open-view":{"with":{"key":"string"}},"save-view":{"with":{"view":{"type":"object"}},"concurrency":"drop"},"delete-view":{"with":{"key":"string"},"concurrency":"drop"},"apply-under-filter":{"with":{"action-id":"string","confirmed-total":"number"},"concurrency":"drop"},"reset-column-settings":{},"clear-selection":{},"notify":{"with":{"text":"string","options":{"type":"object","optional":true}}}},"port":{"id":"simai.dataview-port","version":"1.15.0","contract":"src/core/contracts/ports/simai.dataview-port/1.15.0/port.json"},"presentation":{"skeleton":{"late":[]}},"css-variables":{"--sf-data-view-gap":{"type":"length","state":"default"},"--sf-data-view-drop-border-color":{"type":"color","state":"dragged-over"},"--sf-data-view-drop-background-color":{"type":"color","state":"dragged-over"},"--sf-data-view-drop-color":{"type":"color","state":"dragged-over"},"--sf-data-view-toolbar-gap":{"type":"length","state":"default"}},"host-states":{"data-state":"string","aria-busy":"string"}}');

/***/ },

/***/ "ce0305e57fa5"
(module) {

module.exports = /*#__PURE__*/JSON.parse('{"title":"Data view","events":{"answer":{"label":"The host answered"},"state":{"label":"List state"},"tree":{"label":"Tree request"},"files-drop":{"label":"Files dropped on the list"},"display-change":{"label":"Display kind changed"},"settings-open":{"label":"List setting asked"}},"runtime":{"actions-region-label":"Actions for the selected","cancel":"Cancel","close-notice-label":"Close the message","confirm-apply":"Confirm","confirm-title":"Confirm the change","create-child-action":"Add a nested one","drop-files":"Drop the files here to upload them","empty-text":"No data","head-apply":"Apply","head-cancel":"Cancel","head-card-fields":"Card fields","head-card-labels":"Field labels","head-clear-default":"Don\'t open by default","head-cover-browse":"Browse photos on hover","head-card-size":"Card size","head-clear":"Clear","head-colour-field":"Record colour by field","head-colour-none":"No colour","head-columns":"Fields","head-copy":"Duplicate","head-copy-suffix":"(copy)","head-count":"Records: {count}","head-create":"Create","head-date-field":"Date that places a record","head-default-mark":"Default","head-delete":"Delete","head-density":"Rows","head-density-compact":"Compact","head-density-normal":"Normal","head-density-wide":"Wide","head-display":"Display","head-display-menu":"Display and views","head-empty-lanes":"Show empty lanes","head-lanes":"Lanes on the board","head-export":"Export","head-favorite-add":"Add to favourites","head-favorite-remove":"Remove from favourites","head-fields-tab":"Fields","head-filter":"Filter","head-filter-actions":"Actions on the filter «{name}»","head-filter-changed":"(changed, not saved)","head-filter-undo":"Undo","head-filter-undo-note":"Unsaved conditions removed.","head-filter-named":"Filter: {name}","head-kind-board":"Kanban","head-kind-calendar":"Calendar","head-kind-cards":"Cards","head-kind-list":"List","head-kind-table":"Table","head-kind-tree":"Tree","head-lane-field":"Board lanes by field","head-level-personal":"Mine","head-level-shared":"For everyone","head-level-system":"System","head-lines":"Lines between columns","head-list-menu":"More: list settings","head-locked":"Locked by the administrator","head-look":"View","head-make-default":"Make default","head-no-saved":"No saved filters yet.","head-paging":"Loading","head-paging-both":"Both","head-paging-endless":"Endless","head-paging-more":"«Show more»","head-paging-pages":"By pages","head-record-fields":"Record field settings","head-remove-field":"Remove the field «{name}»","head-rename":"Rename","head-reset":"Reset","head-rights":"Access rights","head-row-actions":"Row actions","head-save":"Save","head-save-default":"Make default","head-save-filter":"Save filter","head-save-current-new":"Save current as new","head-save-need-conditions":"Choose conditions first.","head-save-name":"Name","head-save-note":"The fields and their values are saved, without the search text.","head-save-shared":"Save for everyone","head-save-shared-hint":"Everyone with access to the list will see it","head-save-view-note":"The presentation, columns, sort order and page size are saved, without the filter conditions or the search.","head-saved-tab":"Saved","head-search":"Search","head-share":"Share with everyone","head-shared-mark":"Shared","head-single-line":"Text on one line","head-size-l":"Large","head-size-m":"Medium","head-size-s":"Small","head-unavailable":"unavailable","head-unshare":"Only for me","head-update":"Update","head-update-filter":"Update «{name}»","head-view-changed":"Save","head-view-new":"Save the view","head-view-new-name":"New view","head-view-reset":"Reset changes","head-view-save-all":"Save for everyone","head-view-save-mine":"Save as mine","head-view-save-new":"Save as new","head-view-state":"View state","head-view-state-mine":"Changed. Saved only for you; everyone else sees «{name}» as it was.","head-view-state-none":"«{name}»: no changes.","head-view-state-unsaved":"Changed, not saved: everyone still sees «{name}» as it was.","head-view-unsaved":"changed, not saved","head-view-zone":"View: {name}","head-view-zone-none":"View","head-views":"Views","layout-label":"Data view","move-action":"Move…","move-apply":"Move","move-first":"First","move-last":"Last","move-no-targets":"There is nowhere this record can be moved.","move-place":"Place","move-root":"To the top level","move-title":"Move «{label}»","notice-action-not-allowed":"That action is not available for the chosen record.","notice-capability-not-provided":"The host does not support that action.","notice-columns-not-saved":"The columns were not saved.","notice-confirm-required":"The action has to be confirmed first.","notice-conflict":"The data changed. Read the view again and repeat the action.","notice-failed":"The action was not carried out.","notice-fetch-failed":"The data could not be fetched. Try again.","notice-filter-left-out":"The filter {filters} was not applied. The records are shown without it.","notice-filters-left-out":"Filters not applied: {filters}. The records are shown without them.","notice-filter-gone":"This filter has been deleted. Its conditions are still on screen: save them as a new filter.","notice-forbidden":"You may not do this.","notice-load-failed":"The data could not be loaded.","notice-no-base-revision":"The settings cannot be saved yet: the view has no current version of them. Read the view again.","notice-not-confirmed":"The action was cancelled.","notice-port-not-connected":"The data source is not connected.","notice-record-invalid":"The record was not found.","notice-refused":"The action was refused.","notice-saved-view-levels":"Shared views need a newer port.","notice-stale-revision":"Someone changed this in the meantime. Read the view again and repeat the action.","notice-unavailable":"The action is unavailable.","notice-view-changed":"Another person changed the view «{name}». Press «{apply}» again to replace it with yours, or enter another name.","of-total":"{shown} of {total}","records-label":"Records","show-all":"Show all","state-load-failed":"The data could not be loaded","state-loading":"Loading","state-port-not-connected":"The data port is not connected","state-query-failed":"The request could not be completed","state-refused-ask":"Contact your administrator","state-refused-change":"Change the search or the filters","state-unavailable":"The data is temporarily unavailable","unnamed-action":"Action","reason-text":"Reason for the change","reason-hint-text":"It goes into the record\'s history","reason-required-text":"Give the reason for the change","reason-too-long-text":"Shorten the reason to {n} characters","reason-invalid-text":"The reason was not accepted: put it another way"}}');

/***/ },

/***/ "3e9dffe84919"
(module) {

module.exports = /*#__PURE__*/JSON.parse('{"title":"Представление данных","events":{"answer":{"label":"Ответ хоста"},"state":{"label":"Состояние списка"},"tree":{"label":"Запрос ветви дерева"},"files-drop":{"label":"Файлы брошены на список"},"display-change":{"label":"Сменён вид показа"},"settings-open":{"label":"Запрошена настройка списка"}},"runtime":{"actions-region-label":"Действия с отмеченными","cancel":"Отмена","close-notice-label":"Закрыть сообщение","confirm-apply":"Подтвердить","confirm-title":"Подтвердите изменение","create-child-action":"Добавить вложенную","drop-files":"Отпустите, чтобы загрузить файлы сюда","empty-text":"Нет данных","head-apply":"Применить","head-cancel":"Отменить","head-card-fields":"Поля на карточке","head-card-labels":"Подписи полей","head-clear-default":"Не открывать по умолчанию","head-cover-browse":"Листать фото при наведении","head-card-size":"Размер карточек","head-clear":"Очистить","head-colour-field":"Цвет записи — по полю","head-colour-none":"Без цвета","head-columns":"Поля","head-copy":"Дублировать","head-copy-suffix":"(копия)","head-count":"Записей: {count}","head-create":"Создать","head-date-field":"Дата, по которой стоит запись","head-default-mark":"По умолчанию","head-delete":"Удалить","head-density":"Строки","head-density-compact":"Компактные","head-density-normal":"Обычные","head-density-wide":"Широкие","head-display":"Вид показа","head-display-menu":"Вид показа и представления","head-empty-lanes":"Показывать пустые колонки","head-lanes":"Колонки на доске","head-export":"Экспорт","head-favorite-add":"Добавить в избранное","head-favorite-remove":"Убрать из избранного","head-fields-tab":"Поля","head-filter":"Фильтр","head-filter-actions":"Действия с фильтром «{name}»","head-filter-changed":"(изменён, не сохранён)","head-filter-undo":"Вернуть","head-filter-undo-note":"Несохранённые условия убраны.","head-filter-named":"Фильтр: {name}","head-kind-board":"Канбан","head-kind-calendar":"Календарь","head-kind-cards":"Карточки","head-kind-list":"Список","head-kind-table":"Таблица","head-kind-tree":"Дерево","head-lane-field":"Колонки доски — по полю","head-level-personal":"Мои","head-level-shared":"Для всех","head-level-system":"Системные","head-lines":"Линии между столбцами","head-list-menu":"Ещё: настройки списка","head-locked":"Закрыл администратор","head-look":"Вид","head-make-default":"Сделать по умолчанию","head-no-saved":"Сохранённых фильтров пока нет.","head-paging":"Подгрузка","head-paging-both":"Вместе","head-paging-endless":"Бесконечно","head-paging-more":"«Показать ещё»","head-paging-pages":"Страницами","head-record-fields":"Настройки полей записи","head-remove-field":"Убрать поле «{name}»","head-rename":"Переименовать","head-reset":"Сбросить","head-rights":"Права доступа","head-row-actions":"Действия в строке","head-save":"Сохранить","head-save-default":"Сделать по умолчанию","head-save-filter":"Сохранить фильтр","head-save-current-new":"Сохранить текущий как новый","head-save-need-conditions":"Сначала выберите условия.","head-save-name":"Название","head-save-note":"Сохранятся поля и их значения, без текста поиска.","head-save-shared":"Сохранить для всех","head-save-shared-hint":"Увидят все, у кого есть доступ к списку","head-save-view-note":"Сохранятся вид, колонки, сортировка и число строк на странице, без условий фильтра и поиска.","head-saved-tab":"Сохранённые","head-search":"Поиск","head-share":"Поделиться со всеми","head-shared-mark":"Общий","head-single-line":"Текст в одну строку","head-size-l":"Крупные","head-size-m":"Средние","head-size-s":"Малые","head-unavailable":"недоступно","head-unshare":"Только для меня","head-update":"Обновить","head-update-filter":"Обновить «{name}»","head-view-changed":"Сохранить","head-view-new":"Сохранить представление","head-view-new-name":"Новое представление","head-view-reset":"Сбросить изменения","head-view-save-all":"Сохранить для всех","head-view-save-mine":"Сохранить как моё","head-view-save-new":"Сохранить как новое","head-view-state":"Состояние представления","head-view-state-mine":"Изменено. Сохранено только для вас; остальные видят «{name}» как было.","head-view-state-none":"«{name}»: изменений нет.","head-view-state-unsaved":"Изменено и не сохранено: у всех «{name}» остаётся как было.","head-view-unsaved":"изменено, не сохранено","head-view-zone":"Представление: {name}","head-view-zone-none":"Представление","head-views":"Представления","layout-label":"Представление данных","move-action":"Переместить…","move-apply":"Переместить","move-first":"Первым","move-last":"Последним","move-no-targets":"Эту запись некуда переместить.","move-place":"Место","move-root":"На верхний уровень","move-title":"Переместить «{label}»","notice-action-not-allowed":"Это действие недоступно для выбранной записи.","notice-capability-not-provided":"Хост не поддерживает это действие.","notice-columns-not-saved":"Столбцы не сохранены.","notice-confirm-required":"Действие нужно сначала подтвердить.","notice-conflict":"Данные изменились. Обновите представление и повторите действие.","notice-failed":"Действие не выполнено.","notice-fetch-failed":"Не удалось получить данные. Повторите попытку.","notice-filter-left-out":"Фильтр {filters} не применён. Показаны записи без него.","notice-filters-left-out":"Не применены фильтры: {filters}. Показаны записи без них.","notice-filter-gone":"Этот фильтр уже удалён. Условия остались на экране: сохраните их как новый фильтр.","notice-forbidden":"Недостаточно прав для этого действия.","notice-load-failed":"Не удалось загрузить данные.","notice-no-base-revision":"Настройки пока нельзя сохранить: у представления нет их текущей версии. Обновите представление.","notice-not-confirmed":"Действие отменено.","notice-port-not-connected":"Источник данных не подключён.","notice-record-invalid":"Запись не найдена.","notice-refused":"Действие отклонено.","notice-saved-view-levels":"Общие виды требуют более новой версии порта.","notice-stale-revision":"Данные успели изменить. Обновите представление и повторите действие.","notice-unavailable":"Действие недоступно.","notice-view-changed":"Вид «{name}» изменил другой человек. Нажмите «{apply}» ещё раз, чтобы заменить его своим, или введите другое имя.","of-total":"{shown} из {total}","records-label":"Записи","show-all":"Показать все","state-load-failed":"Не удалось загрузить данные","state-loading":"Загрузка данных","state-port-not-connected":"Порт данных не подключён","state-query-failed":"Запрос не выполнен","state-refused-ask":"Обратитесь к администратору","state-refused-change":"Измените поиск или фильтры","state-unavailable":"Данные временно недоступны","unnamed-action":"Действие","reason-text":"Причина изменения","reason-hint-text":"Попадёт в историю записи","reason-required-text":"Укажите причину изменения","reason-too-long-text":"Сократите причину до {n} знаков","reason-invalid-text":"Причину не приняли: опишите её иначе"}}');

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	const __webpack_module_cache__ = {};
/******/
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		const cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		const module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/
/******/ 		// Execute the module function
/******/ 		if (!(moduleId in __webpack_modules__)) {
/******/ 			delete __webpack_module_cache__[moduleId];
/******/ 			const e = new Error("Cannot find module '" + moduleId + "'");
/******/ 			e.code = 'MODULE_NOT_FOUND';
/******/ 			throw e;
/******/ 		}
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/
/************************************************************************/
/******/ 	/* webpack/runtime/async module */
/******/ 	(() => {
/******/ 		const hasSymbol = typeof Symbol === "function";
/******/ 		const webpackQueues = hasSymbol ? Symbol("webpack queues") : "__webpack_queues__";
/******/ 		const webpackExports = hasSymbol ? Symbol("webpack exports") : "__webpack_exports__";
/******/ 		const webpackError = hasSymbol ? Symbol("webpack error") : "__webpack_error__";
/******/
/******/ 		const resolveQueue = (queue) => {
/******/ 			if(queue?.d < 1) {
/******/ 				queue.d = 1;
/******/ 				queue.forEach((fn) => (fn.r--));
/******/ 				queue.forEach((fn) => (fn.r-- ? fn.r++ : fn()));
/******/ 			}
/******/ 		}
/******/ 		const wrapDeps = (deps) => (deps.map((dep) => {
/******/ 			if(dep !== null && typeof dep === "object") {
/******/
/******/ 				if(dep[webpackQueues]) return dep;
/******/ 				if(dep.then) {
/******/ 					const queue = [];
/******/ 					queue.d = 0;
/******/ 					dep.then((r) => {
/******/ 						obj[webpackExports] = r;
/******/ 						resolveQueue(queue);
/******/ 					}, (e) => {
/******/ 						obj[webpackError] = e;
/******/ 						resolveQueue(queue);
/******/ 					});
/******/ 					const obj = {};
/******/
/******/ 					obj[webpackQueues] = (fn) => (fn(queue));
/******/ 					return obj;
/******/ 				}
/******/ 			}
/******/ 			const ret = {};
/******/ 			ret[webpackQueues] = x => {};
/******/ 			ret[webpackExports] = dep;
/******/ 			return ret;
/******/ 		}));
/******/ 		__webpack_require__.a = (module, body, hasAwait) => {
/******/ 			let queue;
/******/ 			hasAwait && ((queue = []).d = -1);
/******/ 			const depQueues = new Set();
/******/ 			const exports = module.exports;
/******/ 			let currentDeps;
/******/ 			let outerResolve;
/******/ 			let reject;
/******/ 			const promise = new Promise((resolve, rej) => {
/******/ 				reject = rej;
/******/ 				outerResolve = resolve;
/******/ 			});
/******/ 			promise[webpackExports] = exports;
/******/ 			promise[webpackQueues] = (fn) => (queue && fn(queue), depQueues.forEach(fn), promise["catch"](x => {}));
/******/ 			module.exports = promise;
/******/ 			const handle = (deps) => {
/******/ 				currentDeps = wrapDeps(deps);
/******/ 				let fn;
/******/ 				const getResult = () => (currentDeps.map((d) => {
/******/
/******/ 					if(d[webpackError]) throw d[webpackError];
/******/ 					return d[webpackExports];
/******/ 				}))
/******/ 				const promise = new Promise((resolve) => {
/******/ 					fn = () => (resolve(getResult));
/******/ 					fn.r = 0;
/******/ 					const fnQueue = (q) => (q !== queue && !depQueues.has(q) && (depQueues.add(q), q && !q.d && (fn.r++, q.push(fn))));
/******/ 					currentDeps.map((dep) => (dep[webpackQueues](fnQueue)));
/******/ 				});
/******/ 				return fn.r ? promise : getResult();
/******/ 			}
/******/ 			const done = (err) => ((err ? reject(promise[webpackError] = err) : outerResolve(exports)), resolveQueue(queue))
/******/ 			body(handle, done);
/******/ 			queue?.d < 0 && (queue.d = 0);
/******/ 		};
/******/ 	})();
/******/
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	(() => {
/******/ 		// getDefaultExport function for compatibility with non-harmony modules
/******/ 		__webpack_require__.n = (module) => {
/******/ 			const getter = module && module.__esModule ?
/******/ 				() => (module['default']) :
/******/ 				() => (module);
/******/ 			__webpack_require__.d(getter, { a: getter });
/******/ 			return getter;
/******/ 		};
/******/ 	})();
/******/
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter/value functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			if(Array.isArray(definition)) {
/******/ 				var i = 0;
/******/ 				while(i < definition.length) {
/******/ 					var key = definition[i++];
/******/ 					var binding = definition[i++];
/******/ 					if(!__webpack_require__.o(exports, key)) {
/******/ 						if(binding === 0) {
/******/ 							Object.defineProperty(exports, key, { enumerable: true, value: definition[i++] });
/******/ 						} else {
/******/ 							Object.defineProperty(exports, key, { enumerable: true, get: binding });
/******/ 						}
/******/ 					} else if(binding === 0) { i++; }
/******/ 				}
/******/ 			} else {
/******/ 				for(var key in definition) {
/******/ 					if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 						Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 					}
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/
/************************************************************************/
/******/
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module used 'module' so it can't be inlined
/******/ 	let __webpack_exports__ = __webpack_require__("36b027867bab");
/******/
/******/ })()
;