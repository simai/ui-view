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
import {menuOpen} from "../../view-common/menu-open.js";
import {isSecret, offeredField, offeredOptions, pageKnows, presentEntry, presentFilter, presentFilterField} from "../../view-common/present-names.js";

// The prefix of a host action's row in «⋯» (view round 35).
const HOST_ACTION = "host:";

const PHONE_WIDTH = 600;

// An element's content box width: its border box less its inline padding and
// borders (0 where it draws no box, display: contents).
function contentWidth(element) {
    const width = element?.getBoundingClientRect?.().width || 0;
    if (!width) return 0;
    const style = globalThis.getComputedStyle?.(element);
    if (!style) return width;
    const less = ["paddingInlineStart", "paddingInlineEnd", "borderInlineStartWidth", "borderInlineEndWidth"]
        .reduce((sum, key) => sum + (Number.parseFloat(style[key]) || 0), 0);
    return Math.max(0, width - less);
}

// The width a head part takes on one line (view round 12, VHF-3 refined): a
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
    const collect = (node) => {
        for (const child of node.children) {
            if (child.hidden) continue;
            const look = globalThis.getComputedStyle?.(child);
            if (!look || look.display === "none" || look.position === "absolute" || look.position === "fixed") continue;
            if (look.display === "contents") { collect(child); continue; }
            items.push(child);
        }
    };
    collect(container);
    let sum = 0;
    let count = 0;
    for (const item of items) {
        const width = item.matches?.(".sf-view-head-search") ? search
            : item.matches?.(".sf-view-head-start, .sf-view-head-end, .sf-view-head-fields") ? lineWidth(item, search)
                : item.getBoundingClientRect().width;
        if (!(width > 0)) continue;
        sum += width;
        count += 1;
    }
    return sum + gap * Math.max(0, count - 1);
}

// One part's width on its line: its box, or its laid children where it draws
// none (display: contents).
function partWidth(node) {
    if (!node || node.hidden) return 0;
    const look = globalThis.getComputedStyle?.(node);
    // Out of the line: not drawn, or laid over it (a folded sf-segmented
    // keeps its buttons' group absolute beside the select it shows).
    if (look?.display === "none" || look?.position === "absolute" || look?.position === "fixed") return 0;
    if (look?.display !== "contents") return node.getBoundingClientRect().width;
    let sum = 0;
    let count = 0;
    for (const child of node.children) {
        const width = partWidth(child);
        if (width > 0) { sum += width; count += 1; }
    }
    const gap = Number.parseFloat(look?.columnGap) || 0;
    return sum + gap * Math.max(0, count - 1);
}

// The display kinds' width on one line. sf-segmented folds itself into a
// select where its line has no room (data-sf-folded, its buttons still laid
// out, inert): the strip reads the buttons' line then, so the kinds fold into
// the strip's kind menu instead (VM-1) and do not squeeze the views button.
function kindsLineWidth(kinds) {
    if (!kinds?.hasAttribute?.("data-sf-folded")) return partWidth(kinds);
    const group = kinds.querySelector(".sf-button-group");
    const buttons = group ? [...group.querySelectorAll(":scope > button")].map((node) => node.getBoundingClientRect()).filter((box) => box.width > 0) : [];
    if (!buttons.length) return partWidth(kinds);
    const look = globalThis.getComputedStyle?.(group);
    const edges = ["paddingInlineStart", "paddingInlineEnd", "borderInlineStartWidth", "borderInlineEndWidth"]
        .reduce((sum, key) => sum + (Number.parseFloat(look?.[key]) || 0), 0);
    return Math.max(...buttons.map((box) => box.right)) - Math.min(...buttons.map((box) => box.left)) + edges;
}

// Whether the page's sheets hold the Framework's toggle look (see
// ListHead.toggleAppearance). Found once, it stays found; not found, it is
// asked again only when the page has more sheets than at the last look.
let toggleFound = false;
let toggleSheets = -1;
function frameworkToggle() {
    if (toggleFound) return true;
    const sheets = globalThis.document?.styleSheets;
    if (!sheets || sheets.length === toggleSheets) return false;
    toggleSheets = sheets.length;
    const holds = (rules) => {
        for (const rule of rules ?? []) {
            if (rule.selectorText?.includes("sf-icon-button--toggle")) return true;
            if (rule.cssRules && holds(rule.cssRules)) return true;
        }
        return false;
    };
    for (const sheet of sheets) {
        let rules = null;
        try { rules = sheet.cssRules; } catch { continue; }
        if (holds(rules)) return (toggleFound = true);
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
    tree: "account_tree",
};
const LIST_TYPES = new Set(["choice", "choices", "multi-select", "single-select", "user", "boolean", "record",
    "relation", "lookup", "entity-multi-select", "entity-single-select", "file", "color"]);
// The person themself: the Framework gives this value its row and its word.
const ME = "@me";
// The conditions of one value a list holds, and its own names of them.
const LISTED = new Map([["eq", "in"], ["neq", "not_in"], ["ne", "not_in"], ["not_eq", "not_in"]]);
const DATE_TYPES = new Set(["date", "datetime", "date-range", "period"]);
const esc = (text) => String(text ?? "").replace(/[&<>"']/gu, (letter) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[letter]);
const copy = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)));
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// A field's type, from any of the names a host writes it under.
function fieldType(field) {
    if (isSecret(field)) return "password";
    return String(field?.filter?.control || field?.propertyType || field?.property_type || field?.type || field?.dataType || "text");
}

// The conditions that are whole without a value, the former ones included.
const WHOLE_CONDITIONS = new Set(["empty", "not_empty", "not-empty", "today", "week", "month"]);

// Whether a condition picks anything: a list with values, a value that is not
// empty, or an operator that needs none (a period carries its name; empty and
// not empty carry true).
export function conditionActive(entry) {
    if (!entry || typeof entry !== "object") return false;
    if (Array.isArray(entry.values)) return entry.values.length > 0;
    if (WHOLE_CONDITIONS.has(entry.operator)) return true;
    const value = entry.value;
    if (Array.isArray(value)) return value.some((item) => item !== "" && item != null);
    if (value === true || value === false) return true;
    return value !== undefined && value !== null && String(value).trim() !== "";
}

// How many values a filter field has chosen (C300): the number of a list's
// values, else one.
export function conditionCount(entry) {
    if (!conditionActive(entry)) return 0;
    return Array.isArray(entry.values) ? entry.values.length : 1;
}

// A condition as text that reads the same however a host wrote it back: the
// order of its keys, a number for its digits, the order of a list's values.
function conditionText(value, key = "") {
    if (Array.isArray(value)) {
        const parts = value.map((item) => conditionText(item));
        return `[${(key === "values" ? parts.sort() : parts).join()}]`;
    }
    if (value && typeof value === "object") {
        return `{${Object.keys(value).filter((name) => value[name] !== undefined).sort().map((name) => `${JSON.stringify(name)}:${conditionText(value[name], name)}`).join()}}`;
    }
    return JSON.stringify(typeof value === "number" ? String(value) : value ?? null);
}
export const sameCondition = (a, b) => conditionText(a) === conditionText(b);

// A condition as the Framework names it now: today, week and month are periods
// by name, not-empty is not_empty (view-common/present-names.js). As it is where the
// renderers are not loaded, or are of an edition that knows the former names alone.
const normalEntry = (entry) => (pageKnows() ? presentEntry(entry) : entry);
// A field and its condition on their way to the page's renderers.
// A password is said as one to every edition.
const givenField = (field) => (pageKnows() || isSecret(field) ? presentFilter(field) : field);
const givenEntry = (field, entry) => (pageKnows() ? presentEntry(entry, field) : entry);
export const normalFilters = (filters) => Object.fromEntries(Object.entries(filters ?? {}).map(([key, entry]) => [key, normalEntry(entry)]));

// A condition as the host takes it: by filter.operators of its field. A host
// that names a former condition and not the present one is sent the former; one
// that names eq and not in is sent «yes» or «no» as eq. Without the list, or
// where the list has no word for it, the condition goes as it is.
function hostEntry(entry, field) {
    const operators = field?.filter?.operators;
    const now = normalEntry(entry);
    if (!Array.isArray(operators) || !now || typeof now !== "object" || Array.isArray(now) || operators.includes(now.operator)) return now;
    for (const operator of operators) {
        const read = normalEntry({operator});
        if (read.operator !== now.operator || (read.value !== undefined && read.value !== now.value)) continue;
        return {...now, operator, ...(read.value === undefined ? {} : {value: null})};
    }
    const [only, ...more] = now.operator === "in" && Array.isArray(now.values) ? now.values : [];
    return typeof only === "boolean" && !more.length && operators.includes("eq") ? {operator: "eq", value: only} : now;
}
export const hostFilters = (filters, fields) => Object.fromEntries(Object.entries(filters ?? {})
    .map(([key, entry]) => {
        const own = fields.filter((one) => one?.key === key);
        return [key, own.length ? hostEntry(entry, own.find((one) => Array.isArray(one.filter?.operators))) : entry];
    }));

// Two conditions compared: in the present names, «yes» as eq the same as in.
function comparable(entry) {
    const now = normalEntry(entry);
    if (now?.operator === "eq" && typeof now.value === "boolean") return {operator: "in", values: [now.value]};
    return WHOLE_CONDITIONS.has(now?.operator) ? {operator: now.operator} : now;
}

// A saved filter's fields, and whether two sets hold the same: the same
// fields and the same conditions that pick anything.
const setFields = (set) => (Array.isArray(set?.fields) ? set.fields.map(String) : Object.keys(set?.filters ?? {}));
const activeOnly = (filters) => Object.fromEntries(Object.entries(filters ?? {}).filter(([, entry]) => conditionActive(entry)).map(([key, entry]) => [key, comparable(entry)]));
export const sameFilters = (a, b) => sameCondition(activeOnly(a), activeOnly(b));
export const sameSet = (a, b) => sameFilters(a?.filters, b?.filters) && same(setFields(a).sort(), setFields(b).sort());

// The copy of a saved filter as it was opened (sf-view _openedFilter).
export const setPrint = (set) => conditionText({fields: setFields(set).sort(), filters: activeOnly(set?.filters)});
export const openedSet = (item) => ({id: String(item.id), fields: setFields(item), filters: copy(item.filters ?? {}), revision: item.revision ?? null});

// An order as {key, direction}, by the port's names or view-config's (field,
// dir).
export const orderOf = (sort) => (Array.isArray(sort) ? sort : [])
    .filter((one) => one && (one.key ?? one.field) != null)
    .map((one) => ({key: String(one.key ?? one.field), direction: String(one.direction ?? one.dir ?? "asc").toLowerCase()}));

// The copy of a saved view as it was opened (sf-view _openedLook): its filter
// fields and display kind, which «Изменено» compares with, its order, null
// where it keeps none, its revision, and a print of its contents, which tells
// whether it was changed elsewhere.
const keptFields = (view) => (Array.isArray(view?.settings?.filter_fields) ? view.settings.filter_fields.filter((key) => typeof key === "string") : null);
export const openedLook = (view) => {
    const kind = view?.settings?.layout ?? view?.layout;
    const order = orderOf(view?.query?.sort);
    let print = 5381;
    for (const letter of conditionText({settings: view?.settings ?? {}, layout: view?.layout ?? {}, ...(order.length ? {order} : {})})) print = (print * 33 + letter.codePointAt(0)) % 4294967296;
    return {key: String(view.key), revision: view.revision ?? null, print,
        fields: keptFields(view),
        order: order.length ? order : null,
        kind: typeof kind === "string" && kind ? kind : null};
};

// The level of a saved view: system, shared, personal, or "" where it names none.
export const viewLevel = (view) => {
    const level = String(view?.level ?? view?.kind ?? "");
    // package is simai.dataview-port 1.15.0's name of system, read as
    // system until 2027-01-01 (port 1.16.0, journal
    // value-dataview-saved-view-level-package-to-system).
    if (level === "system" || level === "package") return "system";
    if (level === "personal" || level === "own" || view?.mine === true) return "personal";
    return level === "shared" || level === "all" ? "shared" : "";
};

// Whether a set or a view changed elsewhere since it was opened and no other
// revision says so: the host cannot answer a conflict, so the view does.
// told is what the person was told of (sf-view _toldOf): the contents, by their
// print, so other contents are told of again; true, the revision the host named,
// which it checks itself; "unnamed", a conflict that named neither.
const quietlyMoved = (opened, item, differs, print) => differs && opened.told !== true && opened.told !== print
    && (opened.told === "unnamed" || opened.revision === null || String(item.revision ?? "") === String(opened.revision));

// The head over a list left (_layListLeft): what is shut while the new list is
// read, and what stays shut until it has answered -- the views and the saves.
const LIST_READ = "[data-filter-group], .sf-view-head-filter-icon, [data-fields], [data-filter-undo-line], [data-zone]";
const LIST_KEPT = "[data-views], [data-filter-save], .sf-view-head-changed";

// Takes the presses off a node and gives them back. An inert the page wrote is
// the page's own and stays.
const HELD = new WeakSet();
export function holdPresses(node, on) {
    if (on && !node.hasAttribute?.("inert")) {
        HELD.add(node);
        node.setAttribute?.("inert", "");
    } else if (!on && HELD.delete(node)) node.removeAttribute?.("inert");
}

export class ListHead {
    // view: the sf-view; text(key): its words; raise(intent, payload): its port;
    // OptionNames: the names of fields whose options are at an address
    // (view-common/options-source.js).
    constructor(view, {text, raise, OptionNames = null}) {
        this.view = view;
        this.text = text;
        this.raise = raise;
        this.names = OptionNames && new OptionNames({
            values: (field) => this._unlisted(field, this.filters[field.key]),
            language: () => String((this.view.closest?.("[lang]") ?? globalThis.document?.documentElement)?.getAttribute?.("lang") ?? ""),
            said: () => this._sayNames(),
            unavailable: () => this.text("headUnavailable"),
            searchable: (field, on) => this._setSearchRow(field, on),
        });
        this.description = null;
        this.mode = null;
        this.open = null;
        this.temp = {};
        this.optionSearch = {};
        this.tab = {filter: "saved"};
        this.root = null;
        // The view's width crossing the phone line rebuilds the head, which
        // changes the view's height inside its own observer: the rebuild waits
        // for the next frame, and the window said «ResizeObserver loop
        // completed with undelivered notifications» at every crossing (V5
        // note, review page 2026-11-24). The row is laid at once otherwise.
        this._onResize = () => {
            if (this._modeOf() === this.mode) return this._layRow();
            if (this._measureFrame) return;
            const later = globalThis.requestAnimationFrame ?? ((run) => globalThis.setTimeout(run, 16));
            this._measureFrame = later(() => {
                this._measureFrame = null;
                if (this.root?.isConnected) this._measure();
            });
        };
        this._onPartsResize = () => this._layRow();
        this._onHeadResize = () => this._layStick();
    }

    // ---------- lifecycle ----------

    attach() {
        if (this.root?.isConnected) return this;
        const root = this.view.querySelector(':scope > [slot="head"][data-sf-view-head]') ?? document.createElement("div");
        root.setAttribute("slot", "head");
        root.setAttribute("data-sf-view-head", "");
        root.className = "sf-view-head";
        if (!root.isConnected) this.view.prepend(root);
        this.root = root;
        root.addEventListener("click", (event) => this._onClick(event));
        root.addEventListener("input", (event) => this._onInput(event));
        root.addEventListener("keydown", (event) => this._onKey(event));
        root.addEventListener("change", (event) => this._onChange(event));
        root.addEventListener("sf-input-field-reset", (event) => this._onSearchReset(event));
        root.addEventListener("sf-popover-open", (event) => this._onPopoverOpen(event));
        root.addEventListener("sf-popover-closed", (event) => this._onPopoverClosed(event));
        root.addEventListener("sf-button-select", (event) => this._onCreateSelect(event));
        root.addEventListener("sf-button-press", (event) => this._onCreatePress(event));
        // VL-89: on the phone the chip row scrolls sideways by touch; a mouse
        // wheel over it (a narrow desktop window) turns into the same sideways
        // scroll while the row has more to show, so every chip is reachable.
        root.addEventListener("wheel", (event) => this._onFieldsWheel(event), {passive: false});
        this._resize = typeof ResizeObserver === "function" ? new ResizeObserver(this._onResize) : null;
        this._resize?.observe(this.view);
        this._parts = typeof ResizeObserver === "function" ? new ResizeObserver(this._onPartsResize) : null;
        this._partsSeen = null;
        this._stick = typeof ResizeObserver === "function" ? new ResizeObserver(this._onHeadResize) : null;
        this._stick?.observe(root);
        this._measure();
        return this;
    }

    // What of the head holds the top while the list scrolls (C328, VHF-15):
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
        const titleHeight = title ? title.getBoundingClientRect().height : 0;
        // R13 (VL-112, view round 23 V2): the stuck head keeps an inset above
        // the search, the head's own row gap (the room between the search
        // and the chips): only the title row leaves, the gap under it stays,
        // painted by the head's own surface.
        const away = titleHeight > 0 ? Math.round(titleHeight) : 0;
        const stays = Math.max(0, Math.round(root.getBoundingClientRect().height) - away);
        const set = (name, value) => {
            if (layout.style.getPropertyValue(name) !== value) layout.style.setProperty(name, value);
        };
        set("--sf-view--head-offset", `${-away}px`);
        // Under the page's fixed bar, where the Admin set's shell has one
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
    }

    // The host's description of the list (the adapter's describe(), draft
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
    }

    // The head answers to the width the list has, not to the view's box: a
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
    }

    // The head row has two states only (view round 12, VHF-3 refined, owner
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
        }
        // Each part is observed once (LV4-2): observing it again in the
        // observer's own callback fired the callback again at once, and the
        // head ran this ~57 times a second with "ResizeObserver loop" errors.
        if (this._parts) {
            const now = new Set([...row.querySelectorAll(".sf-view-head-join, .sf-view-head-fields > *, .sf-view-head-zone-toggle > *, .sf-view-head-create > *, .sf-view-head-more > *"),
                ...root.querySelectorAll(":scope > [data-zone] > .sf-view-head-zone-end, :scope > [data-zone] > :not(.sf-view-head-zone-end) button")]);
            const seen = this._partsSeen ??= new Set();
            for (const part of seen) if (!now.has(part)) { this._parts.unobserve(part); seen.delete(part); }
            for (const part of now) if (!seen.has(part)) { this._parts.observe(part); seen.add(part); }
        }
        const room = contentWidth(row);
        if (!(room > 0)) return;
        const rem = Number.parseFloat(globalThis.getComputedStyle?.(document.documentElement)?.fontSize) || 16;
        const search = 20 * rem;
        const gap = Number.parseFloat(globalThis.getComputedStyle?.(row)?.columnGap) || 0;
        const startWidth = lineWidth(start, search);
        const need = (startWidth > 0 ? startWidth + gap : 0) + lineWidth(end, search);
        // Half a pixel of rounding is not a reason to fold the row.
        const stacked = need > room + 0.5;
        if (stacked !== root.hasAttribute("data-stacked")) root.toggleAttribute("data-stacked", stacked);
        this._layZone();
        this.view?._scheduleShape?.();
    }

    // The row laid once more at the start of the next frame (view round 25,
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
        const next = globalThis.requestAnimationFrame ?? ((fn) => globalThis.setTimeout(fn, 16));
        this._rowFrame = next(() => {
            this._rowFrame = null;
            if (this.root?.isConnected) this._layRow();
        });
    }

    // The view strip is one line (VM-1, view round 15): a record docked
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
        const next = globalThis.requestAnimationFrame ?? ((fn) => globalThis.setTimeout(fn, 16));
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
        const many = this.kinds.length > 1;
        // sf-segmented folds itself into a select a frame later, which no
        // size observed here shows: its mark (data-sf-folded) is watched.
        if (kinds && this._kindsWatched !== kinds && typeof MutationObserver === "function") {
            this._kindsWatch ??= new MutationObserver(() => this._layZone());
            this._kindsWatch.disconnect();
            this._kindsWatch.observe(kinds, {attributes: true, attributeFilter: ["data-sf-folded"]});
            this._kindsWatched = kinds;
        }
        if (this.mode !== "desktop" || !kinds || !menu || !many || zone.hidden) {
            zone.removeAttribute("data-wrap");
            if (this.mode !== "desktop" && this._kindsFolded) this._kindsFolded = false;
            return;
        }
        const room = contentWidth(zone);
        if (!(room > 0)) return;
        const gap = Number.parseFloat(globalThis.getComputedStyle?.(zone)?.columnGap) || 0;
        // The kinds' own width, read while they are drawn (shown for the read
        // where they are folded; no frame is drawn in between).
        const folded = this._kindsFolded === true;
        // The parts are read at their own widths: on one line the strip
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
        const menuWidth = partWidth(menu);
        // Unfolded, the line holds the kinds as drawn (a select, where
        // sf-segmented folded itself): their own line replaces that.
        const drawn = folded ? 0 : partWidth(kinds);
        if (style === null) zone.removeAttribute("style");
        else zone.setAttribute("style", style);
        const open = folded ? line - menuWidth + kindsWidth : line - drawn + kindsWidth;
        const shut = folded ? line : line - drawn + menuWidth;
        // sf-segmented folding itself says the kinds do not fit (it keeps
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
    }

    // Whether the head row stays one row in a list `less` px narrower than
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
    }

    // ---------- what the head knows ----------

    get size() { return this.view.controlSize || "1/2"; }

    get query() { return this.view.query ?? {}; }

    get permissions() { return this.description?.permissions ?? {}; }

    // The fields a filter can use: the host's description, else the fields the
    // host gave its table (sf-view-table filterFields), else nothing.
    get fields() {
        const described = Array.isArray(this.description?.fields) ? this.description.fields : null;
        const list = described ?? (this.table?.filterFields ?? []);
        return list.filter((field) => field && field.key && field.filter !== false && field.filter?.enabled !== false && this._offered(field))
            .map((field) => ({...offeredField(field), label: field.label ?? field.name ?? field.key}));
    }

    // VL-146 (C444 (3), view-filtering §4.7): a list offers only the fields
    // the filter standard searches -- a password only when the host turns
    // presence on (filter.presence), a compound never. The Framework's
    // filterWindow.offered says it (group build 23); a pair without it offers
    // every other field, as before.
    _offered(field) {
        if (isSecret(field) && field.filter?.presence !== true) return false;
        const offered = globalThis.SF?.fieldRenderers?.filterWindow?.offered;
        if (typeof offered !== "function") return true;
        try {
            return offered(givenField(field)) !== false;
        } catch {
            return true;
        }
    }

    field(key) { return this.fields.find((field) => field.key === key) ?? null; }

    // The list's table: the one the view draws, or the page's own while a
    // board is drawn instead (sf-view parks it with its filter fields and
    // create items).
    get table() {
        return this.view.table ?? this.view.querySelector?.(":scope > sf-view-table[data-sf-view-parked]") ?? null;
    }

    // The display kinds the host enables (describe().layouts), table first;
    // a kind whose layout is not in the running set is hidden, not shown
    // disabled (VR3-1, DEV's decision).
    get kinds() {
        const asked = Array.isArray(this.description?.layouts) ? this.description.layouts.map(String) : [];
        const kinds = asked.filter((kind) => Object.hasOwn(KINDS, kind) && this.drawable(kind));
        return kinds.length ? kinds : ["table"];
    }

    // The kind on screen: what the view draws, however it got there -- a page
    // that wrote layout="board", view.switchLayout(), a press here (V5, DEV
    // 2026-11-24: layout="board" drew the board with «Таблица» checked, and
    // pressing «Таблица» did nothing). The query's kind only when the view
    // draws none the head offers.
    get kind() {
        const drawn = this.view.layoutKind;
        if (this.kinds.includes(drawn)) return drawn;
        const asked = this.query.view?.type;
        return this.kinds.includes(asked) ? asked : this.kinds[0];
    }

    // Whether the view draws a kind in this page (its layout in the running set).
    drawable(kind) {
        return typeof this.view.canDrawLayout !== "function" || this.view.canDrawLayout(kind);
    }

    kindLabel(kind) {
        return this.text(`headKind${kind[0].toUpperCase()}${kind.slice(1)}`);
    }

    get savedFilters() { return Array.isArray(this.view.savedFilters) ? this.view.savedFilters : []; }

    // Whether the host keeps saved filters (Larena Z-032, sf-view
    // offersSavedFilters): without it there is no «Сохранить фильтр», no
    // «Сохранить» into a set and no «Сохранённые» tab, so nothing is offered
    // that could only end in «Хост не поддерживает это действие».
    get keepsFilters() {
        return typeof this.view.offersSavedFilters === "function" ? this.view.offersSavedFilters() : true;
    }

    get savedViews() { return Array.isArray(this.view.savedViews) ? this.view.savedViews : []; }

    savedFilter(id) { return this.savedFilters.find((item) => String(item?.id) === String(id)) ?? null; }

    get openFilter() { return this.query.saved_filter ? this.savedFilter(this.query.saved_filter) : null; }

    get defaultFilterId() {
        const marked = this.savedFilters.find((item) => item?.default_for || item?.default === true);
        return marked ? String(marked.id) : null;
    }

    // The filter fields on screen: the query's (the host's echo, or the
    // person's choice), else the open view's own set (VS-8: a view keeps its
    // filter fields, settings.filter_fields; views study head.filter_fields)
    // with every field a condition is set on, else the fields with a condition.
    get chosen() { return this.allChosen.filter((key) => this.field(key)); }

    // The same with the fields the list does not describe: a saved filter's
    // own, which must not be lost where the query or the filter is written.
    get allChosen() {
        const asked = Array.isArray(this.query.filters_chosen) ? this.query.filters_chosen.map(String) : null;
        const set = Object.keys(this.query.filters ?? {});
        const saved = this.viewFilterFields(this.openView);
        return asked ?? (saved ? [...saved, ...set.filter((key) => !saved.includes(key))] : set);
    }

    // The view on screen: the query's, else the default one.
    get openView() {
        return this.query.view?.id ? this.currentView : this.defaultView;
    }

    // The view on screen as it was opened (sf-view _openedLook), or null.
    lookOf(view) {
        const opened = this.view._openedLook;
        return opened && view && opened.key === String(view.key) ? opened : null;
    }

    // A view's own filter fields (settings.filter_fields), or null where it
    // keeps none; the open view's as it was opened.
    viewFilterFields(view) {
        const opened = this.lookOf(view);
        return opened ? opened.fields : keptFields(view);
    }

    get filters() { return this.query.filters ?? {}; }

    get anyCondition() { return this.chosen.some((key) => this._active(key, this.filters[key])); }

    // The conditions the row has no field for: on a field the list does not
    // describe or offer. A saved filter may bring one (Larena, 2026-12-23: the
    // host refused it for the right to that field, and nothing was left to
    // press). None before the list has said its fields.
    get strayConditions() {
        if (!this.fields.length) return [];
        return Object.keys(this.filters).filter((key) => !this.field(key) && conditionActive(this.filters[key]));
    }

    // Whether «Очистить» has something to take off: a condition on screen, an
    // open saved filter (it leaves the filter, C440, VL-119), or a condition
    // that is not on screen.
    get clearable() { return this.anyCondition || Boolean(this.query.saved_filter) || this.strayConditions.length > 0; }

    // The Framework's filter window (C310, FO-5): SF.fieldRenderers.filterWindow
    // {open, summary} where the pair carries it; without it the head's own
    // window (the filter template in a popover) as before.
    get filterWindow() {
        const api = globalThis.SF?.fieldRenderers?.filterWindow;
        return typeof api?.open === "function" && typeof api?.summary === "function" ? api : null;
    }

    // Whether a field's options are asked from an address of the host.
    _addressed(field) { return this.names?.has(field) === true; }

    // Whether a field's condition is a list: options at an address or its own.
    _isList(field) {
        const type = fieldType(field);
        return this._addressed(field) || (LIST_TYPES.has(type) && type !== "boolean" && type !== "file" && this._ownOptions(field).length > 0);
    }

    // A condition of one value on such a field, in the form of a list, which has
    // no word for «equals»: any of, none of. No value key is left beside the
    // values: a host may read it first. «Not equal» to several is none of too.
    _listedEntry(field, entry) {
        const value = entry?.value;
        const one = typeof value === "number" || (typeof value === "string" && value.trim() !== "");
        const operator = entry?.operator ? LISTED.get(entry.operator) : null;
        const several = Array.isArray(entry?.values);
        if ((several ? operator !== "not_in" : !one) || operator === undefined || !this._isList(field)) return entry;
        if (several) return {...entry, operator};
        const {value: _value, ...rest} = entry;
        return {...rest, ...(operator ? {operator} : {}), values: [String(value)]};
    }

    // The window's answer over the condition it was given: the kept one itself
    // where nothing was changed, one value in its form, more as the list names
    // them where the field takes that.
    _givenEntry(field, entry) {
        const kept = this.filters[field?.key];
        const listed = this._listedEntry(field, kept);
        if (listed === kept || !Array.isArray(entry?.values) || entry.operator !== listed.operator) return entry;
        if (sameCondition(entry, listed)) return kept;
        if (entry.values.length === 1) {
            const {values: _values, ...rest} = kept;
            return {...rest, value: entry.values[0]};
        }
        const takes = field.filter?.operators;
        const taken = !kept.operator || !Array.isArray(takes) || takes.some((name) => String(name).replace("-", "_") === entry.operator);
        return taken ? entry : {...entry, operator: kept.operator};
    }

    // The values of a condition that only the address can name.
    _unlisted(field, entry) {
        if (!this._addressed(field)) return [];
        const own = new Set(this._ownOptions(field).map((option) => String(option.value)));
        const values = this._listedEntry(field, entry)?.values;
        return [...new Set((Array.isArray(values) ? values : []).filter((value) => (typeof value === "string" && value !== "") || typeof value === "number").map(String))]
            .filter((value) => value !== ME && !own.has(value));
    }

    // Whether a condition holds a value whose name has not come: its number is
    // not said.
    _nameless(field, entry) {
        return this._unlisted(field, entry).some((value) => this.names.name(field, value) === null && !this.names.unavailable(field, value));
    }

    // Names have come. They are only in the tooltips, the name offered for a
    // filter and the message on a condition left out: the buttons stay as they
    // are, one may hold the focus or an open window.
    _sayNames() {
        if (!this.root) return;
        const said = this._saidFields();
        if (this._fieldsKey !== null && this._fieldsLook(said, false) === this._fieldsBare) {
            for (const inner of this.root.querySelector("[data-fields]")?.querySelectorAll("[data-field]") ?? []) {
                const node = inner.closest("sf-button") ?? inner;
                const title = this._fieldTitle(inner.getAttribute("data-field"), said);
                if (title) node.setAttribute("title", title);
                else node.removeAttribute("title");
            }
            if (!this._fieldsDirty) this._fieldsKey = this._fieldsLook(said);
        }
        this._sayName();
        this.view._sayRefusedAgain?.();
        // The head's own window of a field, where it is the one drawn.
        if (this.open?.end) this._renderOpen();
    }

    // The search row of the open window, once the host has said whether it
    // searches.
    _setSearchRow(field, on) {
        const filter = this._windowGiven?.key === field.key ? this._windowGiven.filter : null;
        if (!filter || !this._maySearch(field)) return;
        filter.searchable = on;
        for (const node of globalThis.document?.querySelectorAll?.("[data-sf-filter-window] sf-input-choice") ?? []) {
            if (node.closest("[data-sf-filter-window]").getAttribute("data-sf-filter-window") === field.key) node.toggleAttribute("searchable", on);
        }
    }

    _maySearch(field) { return field.filter?.searchable !== false && field.filter?.search !== "off"; }

    // A field with an address as its window is opened: the names known in hand,
    // the rest a page at a time. The search row is there only where the host has
    // said that it searches.
    _pagedField(field) {
        if (!this._addressed(field) || typeof field.filter.provider === "function") return this._windowField(field);
        const options = this._options(field).filter((option) => !this.names.unavailable(field, String(option.value)));
        return {...field, filter: {...field.filter, options, provider: this.names.provider(field), searchable: this._maySearch(field) && this.names.searchable(field)}};
    }

    // A field as the filter window reads it: a list's options in filter.options.
    _windowField(field, entry = this.filters[field.key]) {
        if (this._addressed(field)) return {...field, filter: {...field.filter, options: this._options(field, entry)}};
        return LIST_TYPES.has(fieldType(field)) && !field.filter?.options && !field.options && !field.filter?.optionsSource?.items
            ? {...field, filter: {...(field.filter ?? {}), options: this._options(field)}} : field;
    }

    // The window's summary of a condition, in the language of the view's place;
    // null where the pair has none.
    _windowSummary(field, entry) {
        const api = field ? this.filterWindow : null;
        try {
            const listed = this._listedEntry(field, entry);
            const answer = api?.summary(givenField(this._windowField(field, listed)), givenEntry(field, listed) ?? {}, this.view);
            if (!answer || typeof answer !== "object") return null;
            const count = Number.isSafeInteger(answer.count) && answer.count > 0 ? answer.count : 0;
            return {active: answer.active === true, count, words: this._nameless(field, listed) ? "" : String(answer.words ?? "")};
        } catch {
            return null; // the summary is the pair's; the head's own words follow
        }
    }

    // Whether the pair's summary says this very condition. In place of one a field does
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
        const {operator, values} = givenEntry(field, listed) ?? {};
        // Of a password whether it is set, and nothing a condition holds.
        if (isSecret(field) && !["empty", "not_empty"].includes(operator)) return false;
        if (type === "boolean") {
            return (!operator || ["eq", "in", "empty", "not_empty"].includes(operator))
                && (recent || !Array.isArray(values) || (values.length === 1 && typeof values[0] === "boolean"));
        }
        if (!operator || type === "time") return true;
        const known = api.conditions?.(givenField(this._windowField(field, listed)));
        if (!known?.length) return api.operatorLabel?.(operator) !== operator;
        return known.includes(operator) || (known[0] === "in" && ["eq", "any"].includes(operator)) || (known[0] === "kind_in" && operator === "in");
    }

    // What a filter field button shows (C300, C310): the window's summary where
    // the pair has it -- colour while active, the number only above 0, the
    // words in the tooltip, where it has them for this condition -- else the head's own count and words.
    _summary(key, entry) {
        const field = this.field(key);
        const own = this._windowSummary(field, entry);
        if (own) return !own.words || this._summaryKnows(field, entry) ? own : {...own, words: this._conditionWords(field, entry)};
        const count = conditionCount(entry);
        return {active: count > 0, count, words: count ? this._conditionWords(field, entry) : ""};
    }

    _active(key, entry) {
        return this.filterWindow ? this._summary(key, entry).active : conditionActive(entry);
    }

    // The open saved filter as it was opened (sf-view _openedFilter), or null
    // when the host has not given it.
    get openedFilter() {
        const opened = this.view._openedFilter;
        return opened && this.openFilter && opened.id === String(this.openFilter.id) ? opened : null;
    }

    // What of the query is the saved filter's: the fields and conditions the
    // person sees and its own ones. A condition the page or the host added on
    // a field the list does not describe is not. An own condition still in
    // the query stays with its field: a view opened over the filter hides the
    // chip, not the condition.
    _setOnScreen(set) {
        const own = new Set([...setFields(set), ...Object.keys(set?.filters ?? {})]);
        const chosen = this.allChosen.filter((key) => own.has(key) || this.field(key));
        const filters = Object.fromEntries(Object.entries(this.filters).filter(([key, entry]) => (own.has(key) || chosen.includes(key)) && conditionActive(entry)));
        return {fields: [...chosen, ...Object.keys(filters).filter((key) => !chosen.includes(key))], filters};
    }

    // What is on screen differs from the open saved filter as it was opened:
    // what another tab wrote into it meanwhile is not the person's change.
    get changed() {
        const set = this.openedFilter ?? this.openFilter;
        if (!set) return false;
        const shown = this._setOnScreen(set);
        return !sameFilters(set.filters, shown.filters) || !same(setFields(set), shown.fields);
    }

    // Whether «Сохранить» may write over a saved filter: it is the open one,
    // the host gave its contents (openedFilter), the list is not refused now,
    // the person changed it, and its conditions on fields the list does not
    // describe, which they cannot see, are still in the query. Changed
    // elsewhere since, it is written with the revision it was opened at, and
    // the host answers a conflict (_writeFilter).
    savable(item) {
        const opened = this.openedFilter;
        if (!item || !opened || String(item.id) !== opened.id || this.view._queryRefused === true) return false;
        if (!this.fields.length) return false;
        if (Object.keys(opened.filters).some((key) => !this.field(key) && !sameCondition(comparable(opened.filters[key]), comparable(this.filters[key])))) return false;
        return this.changed;
    }

    // The only way over a saved filter: «Сохранить» of the row and of the
    // phone's strip, «Обновить» of its menu and of the phone's sheet.
    _writeFilter(id) {
        const item = this.savedFilter(id);
        if (!this.savable(item)) return undefined;
        const opened = this.openedFilter;
        if (quietlyMoved(opened, item, !sameSet(item, opened), setPrint(item))) return this.view._sayMoved("filter.update", {id: item.id}, item);
        const {fields, filters} = this._setOnScreen(opened);
        // Written over what another tab wrote, after the conflict was said:
        // its conditions the person cannot see stay.
        if (opened.told) {
            for (const [key, entry] of Object.entries(item.filters ?? {})) {
                if (this.field(key) || Object.hasOwn(filters, key)) continue;
                filters[key] = entry;
                if (!fields.includes(key)) fields.push(key);
            }
        }
        const kept = Object.fromEntries(Object.entries(filters).filter(([key, entry]) => !this.field(key) || this._active(key, entry)));
        return this.raise("filter.update", {id: item.id, fields, filters: copy(kept), ...(opened.revision !== null ? {revision: opened.revision} : {})});
    }

    get currentView() {
        const id = this.query.view?.id;
        return this.savedViews.find((view) => view?.key === id) ?? this.savedViews[0] ?? null;
    }

    get createItems() {
        const items = this.table?.createItems;
        return Array.isArray(items) ? items : [];
    }

    get creatable() { return this.view.hostOffers("create-record") && this.view._queryRefused !== true; }

    get listMenu() {
        const allowed = this.permissions;
        return [
            allowed.record_fields ? {id: "record-fields", text: this.text("headRecordFields"), icon: "list_alt"} : null,
            allowed.rights ? {id: "rights", text: this.text("headRights"), icon: "lock"} : null,
            allowed.export ? {id: "export", text: this.text("headExport"), icon: "download"} : null,
        ].filter(Boolean);
    }

    // The page's own actions (view round 35): what the host gave its table
    // with setToolbarActions([{id, label, icon?, href?}]). Under head="list"
    // the table draws no toolbar, so its «⋯» was never drawn and the actions
    // were kept and never shown; the head's «⋯» shows them. The table drawn
    // or the page's own one parked beside a board, the cards, the calendar.
    get hostActions() {
        let items = null;
        try { items = this.table?.toolbarActions; } catch { items = null; }
        return Array.isArray(items) ? items.filter((item) => item && item.id != null) : [];
    }

    // The rows of «⋯»: the host's first, a divider, then the list's own
    // three. A host row's id is prefixed, so a host action named as one of
    // the three is still the host's; one with an href is a link row.
    get listEntries() {
        const host = this.hostActions.map((item) => ({id: `${HOST_ACTION}${item.id}`, text: String(item.label ?? item.id),
            ...(item.icon ? {icon: String(item.icon)} : {}), ...(item.href ? {href: String(item.href)} : {})}));
        const own = this.listMenu;
        return [...host, ...(host.length && own.length ? [{type: "separator"}] : []), ...own];
    }

    // The table tells the head when its host gave it other actions or create
    // items after the head was drawn (view round 35): «⋯» and the «Создать»
    // split follow at once, not at the next answer.
    _watchTable() {
        const table = this.table;
        this._tableChanged ??= () => { if (this.root && this.table?._listHeadChanged === this._tableChanged) this.render(); };
        if (table && table._listHeadChanged !== this._tableChanged) table._listHeadChanged = this._tableChanged;
    }

    // ---------- drawing ----------

    // The rows, once per mode; render() fills them.
    _build() {
        if (!this.root) return;
        this._closeAll();
        const size = esc(this.size);
        const phone = this.mode === "phone";
        const outline = 'appearance="outline" scheme="on-surface"';
        const pop = (name, placement, trigger) => `<sf-popover data-pop="${name}" placement="${placement}" width="22rem" offset="var(--sf-space-1\\/4)">${trigger}<div slot="content" data-body></div></sf-popover>`;
        this.root.toggleAttribute("data-phone", phone);
        // The view zone's place in the head is one block (zone below the head
        // row); its toggle is the first part of the head row. Option D's
        // placement waits one owner confirmation: moving the toggle to the end
        // of the row is the order of these two strings.
        const toggle = `<sf-button-icon class="sf-view-head-zone-toggle" data-zone-toggle size="${size}" appearance="ghost" scheme="on-surface" icon="view_quilt" aria-controls="" hidden></sf-button-icon>`;
        // The owner's data menu is «⋯» (C407), not more_vert.
        const more = `<sf-button-icon class="sf-view-head-more" data-list-menu size="${size}" appearance="outline" scheme="on-surface" icon="more_horiz" aria-haspopup="menu" hidden></sf-button-icon>`;
        // R6 / C440 (VL-105, view round 24): a view that differs from what is
        // saved shows «Сохранить», which saves it at once -- no list behind it
        // (VL-80 and VL-99 superseded) -- and «Сбросить изменения», its own
        // small button beside it. A new view is the «+» of the views list.
        // The popover stays as the place that list's naming window opens at.
        // Nothing is shown while the view is as saved.
        const reset = `<sf-button-icon class="sf-view-head-reset" data-view-reset size="${size}" appearance="ghost" scheme="on-surface" icon="undo" hidden></sf-button-icon>`;
        const changed = pop("state", "bottom-start", `<sf-button slot="trigger" class="sf-view-head-changed" size="${size}" appearance="outline" scheme="primary" icon-start="save"></sf-button>`) + reset;
        this.root.innerHTML = phone
            ? `<div class="sf-view-head-title" data-title>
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
               <sf-drawer data-sheet data-sf-role="head-sheet" placement="bottom"><div slot="content" data-body></div></sf-drawer>`
            : `<div class="sf-view-head-title" data-title>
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
        const zone = this.root.querySelector("[data-zone]");
        // R17 / C440 (VL-119): «Несохранённые условия убраны · Вернуть», under
        // the head row for 10 s after a saved set replaced conditions that
        // were not saved.
        const undoLine = document.createElement("div");
        undoLine.className = "sf-view-head-filter-undo";
        undoLine.setAttribute("data-filter-undo-line", "");
        undoLine.setAttribute("role", "status");
        undoLine.hidden = true;
        this.root.querySelector(".sf-view-head-row")?.after(undoLine);
        zone.id = `sf-view-head-zone-${++ZONE_IDS}`;
        // «Вид» (C405): SIMAI Framework sf-settings in its drill look, the
        // shown display kind's own rows, each applied at once. It opens
        // against the «Вид» button (for=), in the head's light DOM.
        const lookTrigger = this.root.querySelector(".sf-view-head-look");
        if (lookTrigger) lookTrigger.id = `sf-view-head-look-${ZONE_IDS}`;
        const lookMenu = document.createElement("sf-settings");
        lookMenu.setAttribute("look", "drill");
        lookMenu.setAttribute("data-look-menu", "");
        lookMenu.setAttribute("size", this.size);
        if (lookTrigger) lookMenu.setAttribute("for", lookTrigger.id);
        lookMenu.addEventListener("sf-settings-changed", (event) => this._onLookChanged(event));
        for (const name of ["sf-settings-change", "sf-settings-open", "sf-settings-opened", "sf-settings-close", "sf-settings-closed"]) {
            lookMenu.addEventListener(name, (event) => event.stopPropagation());
        }
        this.root.append(lookMenu);
        this._lookMenu = lookMenu;
        this._lookKey = null;
        // «Поля» of a board, the cards and the calendar (owner R10, VL-109):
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
        fieldsMenu.addEventListener("sf-settings-changed", (event) => this._onRecordFieldsChanged(event));
        // «Сбросить» brings back the fields as they were when the panel opened,
        // as the table's column window does (restoreColumnSettingsOnOpen).
        fieldsMenu.addEventListener("sf-settings-opened", () => { this._recordFieldsAtOpen = this._recordFieldsNow(); });
        fieldsMenu.addEventListener("sf-settings-reset", (event) => {
            event.preventDefault();
            const was = this._recordFieldsAtOpen;
            if (was && was.kind === this.kind) this._applySetting(was.kind, was.key, was.value);
        });
        for (const name of ["sf-settings-change", "sf-settings-open", "sf-settings-opened", "sf-settings-close", "sf-settings-closed", "sf-settings-reset"]) {
            fieldsMenu.addEventListener(name, (event) => event.stopPropagation());
        }
        this.root.append(fieldsMenu);
        this._recordFieldsMenu = fieldsMenu;
        this._recordFieldsKey = null;
        this.root.querySelector("sf-button-icon.sf-view-head-zone-toggle")?.setAttribute("aria-controls", zone.id);
        // The windows' drawers carry a role (data-sf-role): their path ids are
        // then sf-view's own (…/head-sheet). Counted among the
        // page's drawers by document order, the head's first drawer took the
        // id sf-drawer-1 that the record card's drawer already had, and the two
        // shared a portal -- with a record card on the page every head window
        // drew inside the head (VR2-4).
        // A body moves with its window (sf-drawer takes its content out of the
        // host), so each body listens for itself.
        for (const body of this.root.querySelectorAll("[data-body]")) this._bindBody(body);
        // sf-drawer renders its content into a portal: keep the bodies now.
        this._sheetBody = this.root.querySelector("sf-drawer[data-sheet] [data-body]");
        this._fieldsKey = null;
        // The list's bar row is the head's last row (C453): a rebuilt head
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
        const one = (selector) => root.querySelector(selector);
        const set = (node, name, value) => {
            if (!node) return;
            if (value === null || value === undefined || value === false) node.removeAttribute(name);
            else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value));
        };

        // The title row: the name only (the count is the footer's, C388).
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
        this._renderZone(one, set);

        // The head row.
        const open = this.openFilter;
        const dot = this.changed ? " •" : "";
        // C301 (2), VL-49: the open saved filter is named, the default one too.
        const filterName = open ? String(open.name ?? "") : "";
        const filterText = filterName ? this.text("headFilterNamed").replace("{name}", filterName) : this.text("headFilter");
        const filterTitle = filterName ? `${filterText}${dot ? ` ${this.text("headFilterChanged")}` : ""}` : null;
        // «Filter» is outline; with conditions set it is toned (C301 (3)).
        const look = this.anyCondition ? {appearance: "tonal", scheme: "primary"} : {appearance: "outline", scheme: "on-surface"};
        // «Сохранить фильтр» is no longer the filter's split half (C440): it keeps its own look.
        for (const node of [one(".sf-view-head-filter"), one(".sf-view-head-filter-icon")]) {
            set(node, "appearance", look.appearance);
            set(node, "scheme", look.scheme);
        }
        const filterButton = one(".sf-view-head-filter");
        this._truncate(filterButton, "min(22rem, 40vw)");
        set(filterButton, "text", `${filterText}${dot}`);
        set(filterButton, "title", filterTitle);
        set(one(".sf-view-head-filter-icon"), "aria-label", filterName ? filterText : this.text("headFilter"));
        // R17 / C440 (VL-119): a chosen set that differs -> «Сохранить» (writes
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
        if (search && !search.contains(document.activeElement) && (search.value ?? "") !== typed) search.value = typed;
        // The data menu's look (LV3-9): outline by default, the height and
        // frame of the search and «Создать»; the view's head.menu tonal or ghost.
        const menuLook = String(this.view.viewConfig?.head?.menu ?? "").trim();
        set(one(".sf-view-head-more"), "appearance", ["outline", "tonal", "ghost"].includes(menuLook) ? menuLook : "outline");
        const create = one(".sf-view-head-create");
        set(create, "hidden", this.creatable ? null : "");
        set(create, phone ? "aria-label" : "text", this.text("headCreate"));
        if (!phone) {
            // Only «Create» is filled (C301 (3)); its other items are its split menu.
            const items = this.createItems;
            const menu = items.map((item) => ({id: String(item.id), text: String(item.name ?? item.label ?? item.id), icon: item.icon ?? "add"}));
            set(create, "split", menu.length > 1 ? "" : null);
            set(create, "menu", menu.length > 1 ? JSON.stringify(menu.slice(1)) : null);
        }
        // The parts a host switched off (VR5): search, «Фильтр» with its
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
            const filled = parts.some((node) => !node.hidden && !(node.matches(".sf-view-head-fields") && !node.firstElementChild));
            set(row, "hidden", filled ? null : "");
        }
        this._layRow();
        this._layRowNextFrame();
        // An open window shows the state it was opened over.
        if (this.open && !this.open.kind.startsWith("value:") && this.open.kind !== "save" && !this.open.kind.startsWith("rename:")) this._renderOpen();
    }

    // ---------- the view zone (VZ-1, option D) ----------

    // Whether the zone has anything to show: saved views, more than one
    // display kind, or a view the person can customize (always: «Customize
    // view» is there for every kind).
    get zoneOpen() {
        if (this._zoneOpen === undefined) this._zoneOpen = this.view.keptPreferences?.viewZone === true;
        return this._zoneOpen;
    }

    // The person's layer arrived from the host (port 1.16.0 preferences): the
    // zone follows it, unless the person has already opened or closed it here.
    keptChanged() {
        if (this._zoneTouched) return;
        this._zoneOpen = undefined;
        this.render();
    }

    _setZoneOpen(open) {
        this._zoneTouched = true;
        this._zoneOpen = Boolean(open);
        // Remembered per person the way the page size is: the host's
        // personal layer where it offers one (port 1.16.0,
        // personal-preferences), else SF.Preferences under preferences-key.
        this.view._keepPreference?.({viewZone: this._zoneOpen});
        if (!this._zoneOpen && this.open?.kind === "state") this._closeOpen();
        if (!this._zoneOpen) this._lookMenu?.close?.();
        this.render();
        if (this._zoneOpen) this.root?.querySelector("[data-zone]")?.focus?.({preventScroll: true});
    }

    // The view the list opened with: the one the host marks default, else the first.
    get defaultView() {
        return this.savedViews.find((view) => view?.default === true || view?.is_default === true) ?? this.savedViews[0] ?? null;
    }

    // The open view: the query's, else the default (currentView keeps the
    // first view when none is named, as the views menu always did).
    get openViewIsDefault() {
        const id = this.query.view?.id;
        return id === null || id === undefined || id === "" || String(id) === String(this.defaultView?.key ?? "");
    }

    viewLevel(view) { return viewLevel(view); }

    // The order and the page size the person changed in the open view, each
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
        return {
            ...(from.sort && !same(orderOf(this.query.sort), sort) ? {sort: copy(sort)} : {}),
            ...(from.per_page && Number(this.query.per_page) !== from.per_page ? {per_page: from.per_page} : {}),
        };
    }

    // The open view differs from what is saved for everyone: its filter
    // fields, its display kind, its order, the page size, or a setting the
    // person changed here and has not saved yet (R19: a change shows at once
    // and waits for «Сохранить»). A personal view too, by any of them: a
    // filter field added to it or another kind could be saved nowhere, at any
    // width (Larena, 2026-12-27; VL-115).
    get viewChanged() {
        const view = this.currentView;
        if (!view) return false;
        return Object.keys(this.placeChanges).length > 0 || this.lookChanged;
    }

    // The same without the order and the page size.
    get lookChanged() {
        const view = this.currentView;
        // R19: a setting waiting for «Сохранить» is a change in every view, a
        // personal one too (it saved at once before, C298).
        if (this._settings && Object.values(this._settings).some((entry) => entry && Object.keys(entry).length)) return true;
        // The conditions are not the view's (owner decision C414): a view
        // keeps the look, the conditions are the filter's, so choosing a
        // saved filter or a condition leaves the view as it is (it showed
        // «Изменено», and saving then stored the view without them).
        // Its filter fields: a field added or taken away is a change (VS-8).
        // The fields of a saved filter that did not open are no change of it.
        const fields = this._filterUnopened ? null : this.viewFilterFields(view);
        if (fields && !same(fields.filter((key) => this.field(key)).sort(), [...this.chosen].sort())) return true;
        const layout = this.lookOf(view)?.kind ?? this.viewKind(view);
        return typeof layout === "string" && this.kinds.includes(layout) && layout !== this.kind;
    }

    // Whether «Сохранить» may write the open view: changed, a level to write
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
        return key !== this.view._awaitedView && (named == null || named === "" || String(named) === key)
            && (!given || given === key);
    }

    get _filterUnopened() {
        const id = this.query.saved_filter;
        return id != null && id !== "" && this.view._unopenedFilter === String(id);
    }

    // The filter fields a view is written with: the chosen ones, and its own
    // that the list does not describe, which the person cannot see. Under a
    // saved filter that did not open, its own as they are.
    _viewFields(view) {
        const own = keptFields(view);
        if (this._filterUnopened) return own ? {filter_fields: own} : {};
        return {filter_fields: [...this.chosen, ...(own ?? []).filter((key) => !this.field(key))]};
    }

    // Whether the person may save a view for everyone here: the right to
    // (shared_settings or share_views) and a host that declares the write
    // (shared-saved-views, view.save_shared). The default polygon gives the
    // right but not the capability, and «Сохранить» of a shared view ended in
    // «Хост не поддерживает это действие» (view round 25, DEV msg-49f34c84).
    get sharesViews() {
        return Boolean(this.permissions.shared_settings || this.permissions.share_views)
            && this.view.hostOffers("shared-saved-views");
    }

    // The level «Сохранить» writes the open view at, or null when the host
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
    }

    // The display kind a view stands for: the one it was saved with, else the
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
        return this.savedViews.length > 0 || this.view.hostOffers("saved-views") || this.kinds.length > 1
            || (look && (this.view.hostOffers("personal-column-settings") || Boolean(this.description)));
    }

    // The toggle look of SIMAI Framework (TG-1, C393: the background and a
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
            const label = viewName ? this.text("headViewZone").replace("{name}", viewName) : this.text("headViewZoneNone");
            // The dot's words are said by the badge (badge-label) after the name.
            set(toggle, "aria-label", label);
            const framework = this.toggleAppearance;
            // Over a pair without the toggle look the button is a disclosure
            // (aria-expanded) and draws its open look itself (head.css
            // --open): a pressed sf-button-icon fills its glyph, and an icon
            // font subset without the filled view_quilt (the Docara site's
            // icon catalogue) drew an empty tinted square (R8-3). The glyph
            // stays outlined in both states, as TG-1 asks.
            set(toggle, "label-pressed", framework ? label : null);
            set(toggle, "pressed", framework ? (open ? "true" : "false") : null);
            set(toggle, "aria-expanded", open ? "true" : "false");
            toggle.classList.toggle("sf-view-head-zone-toggle--open", Boolean(open && !framework));
            set(toggle, "badge-dot", changed ? "" : null);
            set(toggle, "badge-label", changed ? this.text("headViewUnsaved") : null);
            // Tinted while a view other than the default is open: the glyph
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
        set(views, "icon-start", {system: "bookmarks", shared: "group", personal: "person"}[this.viewLevel(current)] ?? "bookmarks");
        this._truncate(views, "min(22rem, 40vw)");
        const kinds = one("[data-kinds]");
        if (kinds) {
            const items = this.kinds.map((kind) => ({id: kind, value: kind, label: this.kindLabel(kind), icon: KINDS[kind]}));
            // Folded into the kind menu where the strip has no room (VM-1).
            set(kinds, "hidden", items.length > 1 && !(this.mode === "desktop" && this._kindsFolded) ? null : "");
            set(kinds, "items", JSON.stringify(items));
            set(kinds, "value", this.kind);
            set(kinds, "aria-label", this.text("headDisplay"));
        }
        const kindMenu = one(".sf-view-head-kind-menu");
        set(kindMenu, "icon", KINDS[this.kind]);
        set(kindMenu, "hidden", this.kinds.length > 1 && (this.mode !== "desktop" || this._kindsFolded) ? null : "");
        const kindsShown = (kinds && !kinds.hasAttribute("hidden")) || (kindMenu && !kindMenu.hasAttribute("hidden"));
        set(one("[data-zone-line]"), "hidden", views?.hasAttribute("hidden") || !kindsShown ? "" : null);
        set(kindMenu, "aria-label", `${this.text("headDisplay")}: ${this.kindLabel(this.kind)}`);
        // «Сохранить» only where the host declares the write it would make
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
    }

    // The filter fields (C300): a joined sf-button + sf-button-icon per chosen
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
        if (!box) return;
        // A list that named no fields (refused at its first answer) still
        // lets the person out of the saved filter it was asked with.
        if (!this.filterShown && !(this.view.renders("filter") && this.query.saved_filter)) {
            box.hidden = true;
            if (box.firstChild) box.replaceChildren();
            this._fieldsKey = null;
            return;
        }
        const phone = this.mode === "phone";
        const size = esc(this.size);
        const open = this.openFilter;
        // C301 (2), VL-49: the open saved filter is named, the default one too.
        const filterName = open ? String(open.name ?? "") : "";
        const api = this.filterWindow;
        // The Framework's filter window comes with the field renderers, which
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
        if (key === this._fieldsKey) return;
        // A field's window that is open stays open: it is redrawn when it closes.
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
            const {active, count} = said.get(name);
            const look = `appearance="tonal" scheme="${active ? "primary" : "on-surface"}"`;
            const title = this._fieldTitle(name, said);
            // With the Framework's window the button opens it itself (on the
            // body, a bottom sheet on a phone); else the head's own popover.
            const own = phone || api;
            const button = `<sf-button ${own ? "" : 'slot="trigger" '}data-field="${esc(name)}" size="${size}" segment="start" ${look} text="${esc(count ? `${field.label} ${count}` : field.label)}"${title ? ` title="${esc(title)}"` : ""}${api ? ' aria-haspopup="dialog"' : ""}></sf-button>`;
            const remove = `<sf-button-icon data-unchoose="${esc(name)}" size="${size}" segment="end" icon="close" ${look} aria-label="${esc(this.text("headRemoveField").replace("{name}", field.label))}"></sf-button-icon>`;
            parts.push(`<div class="sf-view-head-join">${own ? button : `<sf-popover data-pop="value:${esc(name)}" placement="bottom-start" width="20rem" offset="var(--sf-space-1\\/4)">${button}<div slot="content" data-body></div></sf-popover>`}${remove}</div>`);
        }
        if (this.clearable) parts.push(`<sf-button data-clear size="${size}" appearance="outline" scheme="on-surface" text="${esc(this.text("headClear"))}"></sf-button>`);
        // R17 / C440 (VL-119): the phone's strip carries the same saves as the desktop row.
        const writes = this.savable(open) ? `<sf-button data-filter-update size="${size}" appearance="outline" scheme="primary" icon-start="save" text="${esc(this.text("headSave"))}"></sf-button>` : "";
        if (phone && this.keepsFilters && open && this.changed) parts.push(`${writes}<sf-button-icon data-filter-revert size="${size}" icon="undo" appearance="ghost" scheme="on-surface" aria-label="${esc(this.text("headViewReset"))}"></sf-button-icon>`);
        else if (phone && this.keepsFilters && !open && this.anyCondition) parts.push(`<sf-button data-head-open="save" size="${size}" appearance="outline" scheme="primary" icon-start="save" text="${esc(this.text("headSaveFilter"))}"></sf-button>`);
        box.innerHTML = parts.join("");
        for (const node of box.querySelectorAll(".sf-view-head-filter-name")) this._truncate(node, "14rem");
        box.hidden = phone ? parts.length === 0 : false;
        for (const body of box.querySelectorAll("[data-body]")) this._bindBody(body);
        for (const popover of box.querySelectorAll("sf-popover")) {
            const field = this.field(popover.getAttribute("data-pop").slice(6));
            if (field) popover.setAttribute("label", field.label);
        }
    }

    _saidFields() { return new Map(this.chosen.map((name) => [name, this._summary(name, this.filters[name])])); }

    // What the fields' buttons are drawn from. The words are in it: they change
    // with the language, which comes in a file of its own after the first draw
    // («this week», «на этой неделе»).
    _fieldsLook(said, words = true) {
        const open = this.openFilter;
        return JSON.stringify([Boolean(this.filterWindow), this.chosen, [...said].map(([name, one]) => [name, words ? one : {...one, words: ""}]), this.chosen.map((name) => this.filters[name] ?? null), open ? String(open.name ?? "") : "", this.changed, this.savable(open), this.mode, this.clearable, this.text("headClear")]);
    }

    _fieldTitle(name, said) {
        const {active, words} = said.get(name) ?? {};
        return active && words ? `${this.field(name).label}: ${words}` : "";
    }

    // The condition in words (C293, C294, C300): the Framework's own chip words
    // where the pair has them, a list's labels, else what the button's tooltip
    // says («нет или не задано»). Before the renderers are here the operator and
    // the value; a condition nobody has a word for is not said by its name in
    // the query («period this-week»), nor as a gap.
    _conditionWords(field, entry) {
        // Of a password set or not set alone: the ways below print the value.
        if (isSecret(field)) return (this._summaryKnows(field, entry) && this._windowSummary(field, entry)?.words) || "";
        const own = globalThis.SF?.fieldRenderers?.dateFilter?.chipText;
        if (typeof own === "function" && DATE_TYPES.has(fieldType(field))) {
            try {
                // «Срок: на этой неделе»: the head says the field itself.
                const words = String(own(givenField({...field, label: ""}), givenEntry(field, entry), this.view) ?? "").replace(/^\s*:\s*/u, "");
                if (words) return words;
            } catch {
                // the pair's words are an extra; the plain words follow
            }
        }
        entry = this._listedEntry(field, entry);
        // A value is not said by its number while its name is on the way.
        if (this._nameless(field, entry)) return "";
        const options = this._options(field, entry);
        const listed = Array.isArray(entry?.values) && !entry.values.includes(ME) && !entry.values.some((value) => value === null || typeof value === "boolean");
        if (!listed || !["in", "any", "eq", undefined].includes(entry.operator)) {
            const words = this._summaryKnows(field, entry) ? this._windowSummary(field, entry)?.words : "";
            if (words) return words;
        }
        if (Array.isArray(entry?.values)) {
            if (!listed || String(entry.operator).startsWith("not")) return "";
            return entry.values.map((value) => options.find((option) => String(option.value) === String(value))?.label ?? value).join(", ");
        }
        const value = Array.isArray(entry?.value) ? entry.value.filter((item) => item !== "").join(" – ") : entry?.value === true ? "" : String(entry?.value ?? "");
        if (typeof entry?.value === "boolean" && LISTED.has(entry.operator)) return "";
        const operator = entry?.operator && entry.operator !== "eq" ? this._operator(entry.operator, field) : "";
        if (operator && operator === entry.operator) return "";
        return [operator, value].filter(Boolean).join(" ");
    }

    // The operator words are the table's (its lang: Позже, Не раньше...).
    _operator(operator, field) {
        return this.table?.getFilterOperatorLabel?.(operator, field) ?? String(operator);
    }

    // A field's options; of one with an address, the host's own and the names
    // known of the values the condition holds.
    _options(field, entry = this.filters[field?.key]) {
        const own = this._ownOptions(field);
        const more = this._unlisted(field, entry).map((value) => ({value, label: this.names.unavailable(field, value) ? this.text("headUnavailable") : this.names.name(field, value)}));
        return [...own, ...more.filter((option) => option.label !== null)];
    }

    _ownOptions(field) {
        const options = offeredOptions(field, field?.filter?.options ?? field?.options ?? field?.filter?.optionsSource?.items ?? []);
        return Array.isArray(options) ? options.map((option) => (typeof option === "object" ? {...option, value: option.value ?? option.id ?? option.key, label: option.label ?? option.title ?? option.name ?? String(option.value ?? option.id ?? "")} : {value: option, label: String(option)})) : [];
    }

    // A long saved filter name is cut with «…» and said whole in the tooltip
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
    }

    // ---------- windows ----------

    // Another list under the view: a window that names a filter or a view, the
    // conditions typed in it and the menu of a filter were of the list before.
    _leaveList() {
        this._listTurns = (this._listTurns ?? 0) + 1;
        if (this._menuOpened) globalThis.document?.querySelector?.("[data-sf-menu-shared]")?.close?.({reason: "api", restoreFocus: false});
        this._closeAll();
        this.temp = {};
        this._hideUndo();
    }

    // The saved filters, the fields and the views are of the list left. A read
    // that ended without the new list opens the filters: a host may have
    // refused the query for them. The search and the list's menu are never shut.
    _layListLeft() {
        const lay = (selector, on) => { for (const node of this.root?.querySelectorAll?.(selector) ?? []) holdPresses(node, on); };
        lay(LIST_READ, this.view._listHeld?.() === true);
        lay(LIST_KEPT, this.view._rowsLeft === true);
        this._returnFocus();
    }

    // A press that changes the filter. Its button is drawn anew with the
    // conditions, or shut while the list is read, so the focus is lost with it.
    // Once the read has ended it goes to the same field's button, or to the
    // filter's where the field is gone. A focus that stands anywhere is left, and
    // so is one lost under another window of the head. A button still shut over a
    // list left takes none: what opens it tries again (_watchShut).
    _queryFrom(key, patch) {
        this._waitFocus({key, tries: 20});
        this._query(patch);
    }

    // The reset of the empty state, pressed with the focus on it: the same.
    waitReset() {
        this._waitFocus({key: "", tries: 20});
    }

    _returnFocus() {
        const back = this._focusBack;
        const page = globalThis.document;
        if (!back || back.waits || !page || this.view._dataState === "loading") return;
        // The window closes and the buttons draw over a few frames.
        const again = () => {
            if (this._focusBack !== back) return;
            back.waits = false;
            if (!this.root?.isConnected || (back.tries -= 1) < 0) this._waitFocus(null);
            else this._returnFocus();
        };
        const lost = () => !page.activeElement || page.activeElement === page.body;
        if (back.shut && !lost()) { this._waitFocus(null); return; }
        if (!this.open && lost()) {
            const field = back.key && [...this.root?.querySelectorAll?.("[data-fields] [data-field]") ?? []].find((node) => node.getAttribute("data-field") === back.key);
            // A head that offers no filter has the search.
            const node = field || this.root?.querySelector?.(this.filterShown ? ".sf-view-head-filter, .sf-view-head-filter-icon" : ".sf-view-head-search:not([hidden]) input");
            // A drawn sf-button carries its data attributes on the button inside.
            const button = node?.matches?.("button, input") ? node : node?.querySelector?.("button");
            if (button?.getClientRects().length) {
                button.focus({preventScroll: true});
                back.shut = lost();
                if (!back.shut) this._waitFocus(null);
                else this._watchShut(back);
                return;
            }
        }
        back.waits = true;
        globalThis.setTimeout(again, 50);
    }

    // A drawn button lets go of its host's inert or disabled with a render of its own,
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
        watch.observe(this.root, {attributes: true, attributeFilter: ["inert", "disabled"], subtree: true, childList: true});
    }

    // A key pressed with the focus nowhere is the person reading on, also while a read
    // hangs. The press that chose is over by now; held down, it only repeats.
    _waitFocus(back) {
        const page = globalThis.document;
        this._focusBack?.stop?.();
        this._focusBack = back;
        this._keyEnds ??= (event) => { if (!event.repeat && event.target === page.body) this._waitFocus(null); };
        page?.[back ? "addEventListener" : "removeEventListener"]?.("keydown", this._keyEnds, true);
    }

    _closeAll() {
        this.open = null;
        for (const popover of this.root?.querySelectorAll("sf-popover") ?? []) {
            if (popover.open || popover.hasAttribute("open")) popover.close?.("api");
        }
        for (const drawer of [...(this.root?.querySelectorAll("sf-drawer") ?? []), ...this._drawers()]) {
            // sf-drawer's open is its method, never false: its state is openState.
            if (drawer.openState === true || drawer.hasAttribute("open")) drawer.close?.({reason: "api"});
        }
    }

    _drawers() { return [this._sheet].filter(Boolean); }

    get _sheet() { return this._sheetNode?.isConnected ? this._sheetNode : (this._sheetNode = this.root?.querySelector("sf-drawer[data-sheet]") ?? this._sheetNode); }

    _bindBody(body) {
        if (body.__sfViewHead) return;
        body.__sfViewHead = true;
        body.addEventListener("click", (event) => this._onPanelClick(event, body));
        body.addEventListener("change", (event) => this._onPanelChange(event, body));
        body.addEventListener("input", (event) => this._onPanelInput(event, body));
        body.addEventListener("sf-tabs-change", (event) => this._onTabs(event, body));
        // Enter in a name field is the window's first action (save, rename).
        body.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" || event.isComposing || !event.target?.closest?.("[data-name]")) return;
            const act = body.querySelector(".sf-view-head-foot [data-act]");
            if (!act) return;
            event.preventDefault();
            (act.matches("button") ? act : act.querySelector("button") ?? act).click();
        });
    }

    _onPopoverOpen(event) {
        const popover = event.target?.closest?.("sf-popover[data-pop]");
        if (!popover || !this.root?.contains(popover)) return;
        // A window opened in another's popover (a new view, a rename) keeps
        // its own kind: the popover's open event named the popover's, so
        // «Сохранить представление» opened the filter window (VL-48).
        const borrowed = popover.__sfViewHeadKind;
        popover.__sfViewHeadKind = null;
        // A press on «Сохранить» saves the view at once (R6, C440): no window.
        if (!borrowed && popover.getAttribute("data-pop") === "state") {
            event.preventDefault?.();
            this._saveOpenView();
            return;
        }
        const kind = borrowed ?? popover.getAttribute("data-pop");
        if (["filter", "save", "state", "view-new"].includes(kind) || kind.startsWith("rename:")) popover.setAttribute("label", this._title(kind));
        this._show(kind, popover, popover.querySelector("[data-body]"));
        // C440 (VL-119): one window at a time; its trigger shows it is open.
        for (const other of this.root?.querySelectorAll("sf-popover[data-pop]") ?? []) {
            if (other !== popover && (other.open || other.hasAttribute("open"))) other.close?.("api");
        }
        this._markTrigger(popover, true);
    }

    _onPopoverClosed(event) {
        const popover = event.target?.closest?.("sf-popover[data-pop]");
        // C440: the trigger stops looking pressed with its window closed.
        if (popover && this.root?.contains(popover)) this._markTrigger(popover, false);
        if (!popover || this.open?.host !== popover) return;
        this.open = null;
        this.temp = {};
        if (this._fieldsDirty) this._renderFields();
    }

    // A window by kind: on the phone the bottom sheet, on a desktop the
    // popover of the button that opened it.
    async _openKind(kind) {
        if (this.mode === "phone") {
            const sheet = this._sheet;
            if (!sheet) return;
            await this.view._ensureElements?.(["sf-drawer"]);
            sheet.setAttribute("heading", this._title(kind));
            const body = sheet.querySelector("[data-body]") ?? this._sheetBody;
            this._sheetBody = body;
            this._show(kind, sheet, body);
            // open() is the drawer's method (a function, always truthy): it was
            // read as the open state, so the sheet never opened (VR2-4). It
            // brings an open sheet to the front and opens a closed one.
            sheet.open?.();
            return;
        }
        // A window without its own button opens in its zone's: a new view in
        // «Customize view»'s, a rename in the filter's.
        // A new view opens in «Изменено»'s window where it is drawn (the
        // window it is asked from), else in the filter's (C405: «Вид» is a
        // menu, it holds no window).
        const state = this.root?.querySelector('sf-popover[data-pop="state"]');
        const popover = this.root?.querySelector(`sf-popover[data-pop="${CSS.escape(kind)}"]`)
            ?? (kind === "view-new" && state && !state.hidden ? state : null)
            ?? this.root?.querySelector('sf-popover[data-pop="filter"]');
        if (!popover) return;
        if (popover.getAttribute("data-pop") !== kind) {
            // a window without its own button (rename) opens in the filter's
            this._show(kind, popover, popover.querySelector("[data-body]"));
            popover.setAttribute("label", this._title(kind));
            popover.__sfViewHeadKind = kind;
        }
        if (!(popover.open || popover.hasAttribute("open"))) popover.show?.();
        else {
            popover.__sfViewHeadKind = null;
            if (popover.getAttribute("data-pop") === kind) this._renderOpen();
        }
    }

    _show(kind, host, body) {
        if (!body) return;
        if (this.open?.kind !== kind) this.temp = {};
        this.open = {kind, host, body};
        // «Сохранить фильтр» opens: the view's own conflict notice goes (desk B1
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
        const kind = open.kind;
        // A field's window scrolls its rows alone, in the phone's sheet too.
        open.body.toggleAttribute("data-sf-drawer-fill", kind.startsWith("value:"));
        if (kind.startsWith("value:")) {
            this._renderValue(kind.slice(6), open.body);
            return;
        }
        open.body.className = "sf-view-head-panel";
        open.body.setAttribute("data-kind", kind);
        open.body.innerHTML = this._panel(kind);
        this.view._nameControls?.(open.body, "head");
        this._fitLists(open.body);
        // A window that asks for a name takes the typing at once (VL-48:
        // «Сохранить представление» drew its name field without the focus,
        // so the name typed went nowhere).
        if (open.body.querySelector("[data-name]")) this._focusName(open.body);
    }

    // R41 (VL-124, view round 23 V2): a window's list scrolls up to the
    // window's inner edge, its scroll bar there as in every Framework popup
    // (sf-input-choice, sf-dropdown, sf-settings): the list takes the
    // window's end inset into itself (head.css: a negative end margin), and
    // its end padding is that inset less the scroll bar's gutter, so the rows
    // end where the footer's buttons end with a bar and without one (0 for an
    // overlay bar). The gutter is read after layout (a ResizeObserver), only
    // for the lists the open window holds.
    _fitLists(body) {
        if (typeof ResizeObserver !== "function") return;
        const fit = (list) => {
            if (!list.isConnected) return;
            const panel = list.closest(".sf-view-head-panel[data-kind]") ?? list.parentElement;
            const inset = Number.parseFloat(globalThis.getComputedStyle?.(panel)?.paddingInlineEnd) || 0;
            const gutter = list.offsetWidth - list.clientWidth;
            const want = `${Math.max(0, inset - gutter)}px`;
            if (list.style.paddingInlineEnd !== want) list.style.paddingInlineEnd = want;
        };
        this._listsWatch ??= new ResizeObserver((entries) => { for (const entry of entries) fit(entry.target); });
        for (const list of body.querySelectorAll(".sf-view-head-list")) this._listsWatch.observe(list);
    }

    // The name field of a window gets the focus once the window and the field
    // have drawn (a few frames at most).
    _focusName(body, tries = 8) {
        const next = globalThis.requestAnimationFrame ?? ((fn) => globalThis.setTimeout(fn, 16));
        next(() => {
            if (this.open?.body !== body) return;
            const input = body.querySelector("[data-name] input");
            if (input && input.getClientRects().length) {
                if (!input.matches(":focus")) input.focus({preventScroll: true});
                return;
            }
            if (tries > 0) this._focusName(body, tries - 1);
        });
    }

    _foot(apply, reset) {
        const size = esc(this.size);
        // Apply first, then Reset (the set's window footers, view round 1 D3).
        return `<div class="sf-view-head-foot"><sf-button data-act="${esc(apply[0])}" size="${size}" text="${esc(apply[1])}"></sf-button><sf-button data-act="${esc(reset[0])}" size="${size}" appearance="outline" scheme="on-surface" text="${esc(reset[1])}"></sf-button></div>`;
    }

    _note(text) { return `<p class="sf-view-head-note">${esc(text)}</p>`; }

    _panel(kind) {
        const size = esc(this.size);
        if (kind === "filter") {
            // Larena Z-032: a host that keeps no saved filters gets the
            // fields alone, without the «Сохранённые / Поля» bar.
            if (!this.keepsFilters) return `<div class="sf-view-head-panel" data-tab-body>${this._panel("filter:fields")}</div>`;
            const items = [{id: "saved", label: this.text("headSavedTab")}, {id: "fields", label: this.text("headFieldsTab")}];
            // R40 (VL-123, owner decision C447): «Сохранённые / Поля» are the
            // window's header bar (core .sf-bar): one line across the window,
            // the tabs fill the bar and lay their selected line on it.
            return `<div class="sf-bar" data-tabs-bar><sf-tabs data-tabs="filter" type="underline" size="${size}" fit="always" active-index="${this.tab.filter === "fields" ? 1 : 0}" items="${esc(JSON.stringify(items))}"></sf-tabs></div>`
                + `<div class="sf-view-head-panel" data-tab-body>${this._panel(this.tab.filter === "fields" ? "filter:fields" : "filter:saved")}</div>`;
        }
        if (kind === "filter:saved") {
            // R17 / C440 (VL-119): a new set is made here, from the conditions
            // on screen; off without conditions, and says why.
            const any = this.anyCondition;
            const plus = `<div class="sf-view-head-saved-new"><sf-button data-act="filter-new" size="${size}" appearance="ghost" scheme="primary" icon-start="add" text="${esc(this.text("headSaveCurrentNew"))}"${any ? "" : " disabled"}></sf-button>${any ? "" : this._note(this.text("headSaveNeedConditions"))}</div>`;
            if (!this.savedFilters.length) return this._note(this.text("headNoSaved")) + plus;
            const open = this.query.saved_filter == null ? null : String(this.query.saved_filter);
            return `<div class="sf-view-head-list" role="radiogroup" aria-label="${esc(this.text("headSavedTab"))}">${this.savedFilters.map((item) => {
                const id = String(item.id);
                const label = `${item.name ?? id}${id === open && this.changed ? " •" : ""}`;
                // The marks on the UI ladder of the row's size, as the «⋯»
                // icon beside them (register VL-74, remark 7): 24, 20 compact.
                const marks = [
                    id === this.defaultFilterId ? `<sf-icon icon="push_pin" size="${size}" data-sf-icon-scale="ladder" aria-label="${esc(this.text("headDefaultMark"))}" title="${esc(this.text("headDefaultMark"))}"></sf-icon>` : "",
                    item.shared || item.kind === "shared" ? `<sf-icon icon="group" size="${size}" data-sf-icon-scale="ladder" aria-label="${esc(this.text("headSharedMark"))}" title="${esc(item.owner_name ? `${this.text("headSharedMark")}: ${item.owner_name}` : this.text("headSharedMark"))}"></sf-icon>` : "",
                ].join("");
                return `<div class="sf-view-head-saved"><sf-radio data-saved="${esc(id)}" size="${size}" name="${this.view.instanceId}-saved" value="${esc(id)}" label="${esc(label)}"${id === open ? " checked" : ""}></sf-radio><span class="sf-view-head-saved-end">${marks}`
                    + `<sf-button-icon data-saved-menu="${esc(id)}" size="${size}" icon="more_horiz" appearance="ghost" scheme="on-surface" aria-haspopup="menu" aria-label="${esc(this.text("headFilterActions").replace("{name}", item.name ?? id))}"></sf-button-icon></span></div>`;
            }).join("")}</div>${plus}`;
        }
        if (kind === "filter:fields") {
            const chosen = new Set(this.chosen);
            return `<div class="sf-view-head-list">${this.fields.map((field) => `<sf-checkbox data-choose="${esc(field.key)}" size="${size}" label="${esc(field.label)}"${chosen.has(field.key) ? " checked" : ""}></sf-checkbox>`).join("")}</div>`
                + this._foot(["fields-apply", this.text("headApply")], ["fields-reset", this.text("headReset")]);
        }
        if (kind === "save") {
            // C440: the name is asked at save and suggested from the
            // conditions; «Сохранить» in the row writes into a chosen set.
            return this._note(this.text("headSaveNote"))
                + `<sf-input data-name size="${size}" label="${esc(this.text("headSaveName"))}" value="${esc(this._suggestName())}"></sf-input>`
                + `<sf-checkbox data-default size="${size}" label="${esc(this.text("headSaveDefault"))}"></sf-checkbox>`
                + (this.permissions.share_filters ? `<sf-checkbox data-shared size="${size}" label="${esc(this.text("headSaveShared"))}" description="${esc(this.text("headSaveSharedHint"))}"></sf-checkbox>` : "")
                + this._foot(["filter-save", this.text("headSave")], ["close", this.text("headCancel")]);
        }
        if (kind.startsWith("rename:")) {
            const item = this.savedFilter(kind.slice(7));
            return `<sf-input data-name size="${size}" label="${esc(this.text("headSaveName"))}" value="${esc(item?.name ?? "")}"></sf-input>`
                + this._foot(["filter-rename", this.text("headSave")], ["close", this.text("headCancel")]);
        }
        if (kind.startsWith("saved:")) {
            const item = this.savedFilter(kind.slice(6));
            return `<div class="sf-view-head-actions">${this._savedMenu(item).filter((entry) => !entry.kind).map((entry) => `<sf-button data-saved-act="${esc(entry.id)}" data-saved-id="${esc(item.id)}" size="${size}"${entry.disabled ? " disabled" : ""} appearance="ghost" scheme="${entry.status === "danger" ? "primary" : "on-surface"}"${entry.status === "danger" ? ' status="danger"' : ""} icon-start="${esc(entry.icon)}" text="${esc(entry.text)}"></sf-button>`).join("")}</div>`;
        }
        if (kind === "view-new") {
            // «Для всех» only where the host can write a shared view (view round 25).
            const shared = this.sharesViews;
            return this._note(this.text("headSaveViewNote"))
                + `<sf-input data-name size="${size}" label="${esc(this.text("headSaveName"))}"></sf-input>`
                + (shared ? `<sf-checkbox data-shared size="${size}" label="${esc(this.text("headSaveShared"))}" description="${esc(this.text("headSaveSharedHint"))}"></sf-checkbox>` : "")
                + this._foot(["view-save-new", this.text("headSave")], ["close", this.text("headCancel")]);
        }
        return "";
    }

    // «Вид» (owner decisions C405, C404; LH-7 and C298 before): the drill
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
        const off = (key) => locked.has(key) || locked.has(`layouts.${kind}.${key}`);
        const look = this.view.look;
        const shows = (key) => !look || look.includes(key);
        const lockText = this.text("headLocked");
        const caption = (key) => (off(key) ? {caption: lockText} : {});
        const choice = (key, word, list, current) => ({id: key, type: "choice", text: this.text(word), value: String(current ?? ""),
            ...(off(key) ? {disabled: true} : {}), ...caption(key),
            options: list.map(([value, label]) => ({id: String(value), text: String(label)}))});
        const toggle = (key, word, value) => ({id: key, type: "switch", text: this.text(word), value: Boolean(value),
            ...(off(key) ? {disabled: true} : {}), ...caption(key)});
        // A list of several (card fields, row actions) is a group of
        // switches, one per entry (the drill look has no multi-choice row).
        const switches = (key, word, list, current) => ({type: "group", text: this.text(word), items: list.map(([value, label]) => ({
            id: `${key}:${value}`, type: "switch", text: String(label), value: current.includes(String(value)),
            ...(off(key) ? {disabled: true} : {})}))});
        // The view's own fields (VHF-13): the record fields the list draws
        // (its columns), not the filter's. The title is the card's own line,
        // never a field of it. A field of a type a row needs (a lane, a date)
        // the columns do not say is looked up among the host's described fields.
        const described = Array.isArray(this.description?.fields) ? this.description.fields : this.fields;
        const columns = (this.view.columns ?? []).filter((column) => column?.key !== undefined && column?.key !== null && !column.system
            && !["select", "settings"].includes(String(column.key)));
        const record = columns.length ? columns : described;
        const pairs = (list) => list.map((field) => [field.key, field.label ?? field.key]);
        const fieldsOf = (test) => {
            const own = record.filter((field) => test(fieldType(field)));
            const known = new Set(own.map((field) => String(field.key)));
            return pairs([...own, ...described.filter((field) => !known.has(String(field.key)) && test(fieldType(field)))]);
        };
        // How the list goes on past its first page (owner decision D1), the
        // table's and the cards' (view round 14): «Вместе» by default.
        const paging = [["pages", "headPagingPages"], ["more", "headPagingMore"], ["both", "headPagingBoth"], ["endless", "headPagingEndless"]]
            .map(([value, word]) => [value, this.text(word)]);
        const items = [];
        const add = (key, item) => { if (shows(key) && item) items.push(item); };
        if (kind === "table") {
            const actions = (this.view.rowActionCatalog ?? []).map((action) => [action.id, action.label ?? action.id]);
            // The table's own look (VR12A-1, D4, D5): under the list head the
            // gear holds the columns only (C406), so the density, the lines
            // and «Текст в одну строку» are set here.
            if (this.view.table) {
                // «Строки» (C446): Компактные / Обычные / Широкие, in that order.
                add("density", choice("density", "headDensity", [["compact", this.text("headDensityCompact")], ["normal", this.text("headDensityNormal")], ["wide", this.text("headDensityWide")]], settings.density));
                // S-A 1 (VL-84, view part): a phone draws the table as a list,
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
            add("lane_field", choice("lane_field", "headLaneField", fieldsOf((type) => LIST_TYPES.has(type)), settings.lane_field));
            add("empty_lanes", toggle("empty_lanes", "headEmptyLanes", settings.empty_lanes));
            // The board's lanes, each with its switch, before the long list
            // of card fields: a lane hidden by its own «Скрыть» comes back
            // here (DEV 2026-11-24; the board's message names «Вид»).
            const lanes = this.view.board?.laneChoices ?? [];
            if (lanes.length) add("lanes", {type: "group", text: this.text("headLanes"), items: lanes.map((lane) => ({
                id: `lane:${lane.value}`, type: "switch", text: String(lane.label), value: lane.shown === true}))});
            // The card fields are «Поля» (R10, VL-109), not rows of «Вид».
        } else if (kind === "cards") {
            add("size", choice("size", "headCardSize", [["s", this.text("headSizeS")], ["m", this.text("headSizeM")], ["l", this.text("headSizeL")]], settings.size));
            add("card_labels", toggle("card_labels", "headCardLabels", settings.card_labels));
            // C443 (R15, VL-114): browsing the pictures is the view's setting,
            // off unless the view or the person turns it on; offered where
            // the cards have a cover.
            if (this.view.cards?.cardsOptions?.coverField) add("cover_browse", toggle("cover_browse", "headCoverBrowse", settings.cover_browse));
            if (this.view.pagingOffered) add("paging", choice("paging", "headPaging", paging, settings.paging));
        } else if (kind === "calendar") {
            // The week start and the time zone are the request's (C293), never the view's.
            add("date_field", choice("date_field", "headDateField", fieldsOf((type) => DATE_TYPES.has(type)), settings.date_field));
            add("color_field", choice("color_field", "headColourField", [...fieldsOf((type) => LIST_TYPES.has(type)), ["", this.text("headColourNone")]], settings.color_field ?? ""));
        }
        return items;
    }

    // «Поля» of a board, the cards and the calendar (owner R10, VL-109): the
    // one list of the record's fields the kind draws -- the card's fields, the
    // calendar entry's -- as a fields list of the Framework's panel, ticked as
    // the kind draws them now. The title is the card's own line, never a field.
    _recordFieldsItems() {
        const kind = this.kind;
        if (!["board", "cards", "calendar"].includes(kind)) return [];
        const described = Array.isArray(this.description?.fields) ? this.description.fields : this.fields;
        const columns = (this.view.columns ?? []).filter((column) => column?.key !== undefined && column?.key !== null && !column.system
            && !["select", "settings"].includes(String(column.key)));
        const record = (columns.length ? columns : described)
            .filter((field) => field.role !== "title" && field.title !== true && String(field.key) !== "title");
        if (!record.length) return [];
        const key = kind === "calendar" ? "event_fields" : "card_fields";
        const settings = this._kindSettings(kind);
        const current = (Array.isArray(settings[key]) ? settings[key] : []).map(String);
        const locked = new Set(this._locked());
        const off = locked.has(key) || locked.has(`layouts.${kind}.${key}`);
        return [{id: key, type: "fields", text: this.text("headFieldsTab"), ...(off ? {disabled: true} : {}),
            options: record.map((field) => ({id: String(field.key), text: String(field.label ?? field.key), checked: current.includes(String(field.key))}))}];
    }

    // The kind's record fields now: {kind, key, value}.
    _recordFieldsNow() {
        const kind = this.kind;
        const key = kind === "calendar" ? "event_fields" : "card_fields";
        const value = this._kindSettings(kind)[key];
        return {kind, key, value: Array.isArray(value) ? value.map(String) : []};
    }

    // A field ticked or unticked in «Поля»: the kind's setting, applied at
    // once and kept for the person as «Вид»'s rows are (C298, C408).
    _onRecordFieldsChanged(event) {
        event.stopPropagation();
        const {id, value} = event.detail ?? {};
        if (!["card_fields", "event_fields"].includes(id) || !Array.isArray(value)) return;
        this._applySetting(this.kind, id, value.filter((one) => one?.checked).map((one) => String(one.id)));
    }

    // «Вид» and «Колонки» as the shown kind has them: «Колонки» for a table
    // only (the table's column window); the drill menu given its rows, anew
    // only when they change.
    _renderLook(one, set, lookShown) {
        const columns = one(".sf-view-head-columns");
        const table = this.view.table;
        const look = this.view.look;
        // R10 (VL-109): a board, the cards and the calendar have «Поля» at the
        // same place, opening their record fields (_recordFieldsItems).
        const tableColumns = this.kind === "table" && typeof table?.openColumnSettings === "function" && this.view.renders("settings");
        const fieldsItems = lookShown && this.kind !== "table" ? this._recordFieldsItems() : [];
        const columnsShown = lookShown && (!look || look.includes("columns")) && (tableColumns || fieldsItems.length > 0);
        set(columns, "hidden", columnsShown ? null : "");
        // VL-83: the phone's zone has «Колонки» too (an icon beside «Вид»):
        // the column window was out of reach at 390.
        const columnsWord = this.text(this.kind === "table" ? "headColumns" : "headFieldsTab");
        if (columns?.localName === "sf-button-icon") set(columns, "aria-label", columnsWord);
        else set(columns, "text", columnsWord);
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
            if (node.localName === "sf-button") { set(node, "text", this.text("headLook")); set(node, "title", this.text("headLook")); }
            else set(node, "aria-label", this.text("headLook"));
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
    }

    // «Вид» opened by a call (sf-view openCustomize): the menu against its button.
    openLook() {
        const menu = this._lookMenu;
        const trigger = [...(this.root?.querySelectorAll(".sf-view-head-look") ?? [])].find((node) => !node.hidden);
        if (!menu || !trigger || !this.view.renders("look")) return false;
        this._lookKey = null;
        this.render();
        if (typeof menu.open === "function") menu.open();
        else menu.toggle?.(trigger);
        return true;
    }

    // A row of «Вид» changed (sf-settings changed: {id, value}): a list of
    // switches (card fields, row actions) is one setting, the rest their own.
    _onLookChanged(event) {
        event.stopPropagation();
        const {id, value} = event.detail ?? {};
        if (typeof id !== "string" || !id) return;
        const kind = this.kind;
        const current = this._kindSettings(kind);
        const at = id.indexOf(":");
        // A board lane shown or hidden: the board's own (it says so and
        // keeps it), not a setting of the kind.
        if (at > 0 && id.slice(0, at) === "lane") {
            const board = this.view.board;
            const entry = id.slice(at + 1);
            if (value === true) board?.showLane?.(entry);
            else board?.hideLane?.(entry);
            this.render();
            return;
        }
        if (at > 0) {
            const key = id.slice(0, at);
            const entry = id.slice(at + 1);
            const now = Array.isArray(current[key]) ? current[key].map(String) : [];
            const next = value === true ? (now.includes(entry) ? now : [...now, entry]) : now.filter((one) => one !== entry);
            this._applySetting(kind, key, next);
            return;
        }
        this._applySetting(kind, id, typeof value === "boolean" ? value : String(value ?? ""));
    }

    _locked() {
        const config = this.view.viewConfig;
        return [...(Array.isArray(config?.locked) ? config.locked : []), ...(Array.isArray(this.view.lockedSettings) ? this.view.lockedSettings : [])].map(String);
    }

    // What a display kind's settings are now: the view's document
    // (view-config/1 layouts.<kind>), what the person changed here, else what
    // the list shows.
    _kindSettings(kind) {
        const config = this.view.viewConfig?.layouts?.[kind] ?? {};
        const own = this._settings?.[kind] ?? {};
        // The person's look of the kind in all their lists (C408) over the
        // view's document, what they set here over both.
        const merged = {...copy(config), ...copy(this.view.kindPreferences?.(kind) ?? {}), ...copy(own)};
        if (kind === "table") {
            const visible = this.view.viewConfig?.fields?.visible;
            merged.columns ??= (Array.isArray(visible) ? visible : (this.view.columns ?? []).filter((column) => column.visible !== false).map((column) => column.key)).map(String);
            merged.row_actions ??= (this.view.rowActionCatalog ?? []).map((action) => String(action.id));
            merged.paging ??= this.view.pagingOf?.("table") ?? "both";
            // The density and one line as the table shows them (VR12A-1).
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
        }
        // The card fields a board or the cards draw now (their own defaults
        // when the view names none), so the window ticks what is on the cards.
        const drawn = (kind === "board" ? this.view.board?.boardOptions : kind === "cards" ? this.view.cards?.cardsOptions : null)?.cardFields;
        if (kind === "board") { merged.card_fields ??= Array.isArray(drawn) ? [...drawn] : []; merged.empty_lanes ??= true; }
        // Cards S, M, L; M by default (C306). The calendar's week start comes
        // from the request context, never from a stored view (CA-2).
        // The fields a calendar entry shows now, so «Поля» ticks them (R10).
        if (kind === "calendar") {
            const calendar = this.view.querySelector?.("sf-view-calendar") ?? this.view.shadowRoot?.querySelector?.("sf-view-calendar");
            const shown = calendar?.calendarOptions?.eventFields;
            merged.event_fields ??= Array.isArray(shown) ? [...shown] : [];
        }
        if (kind === "cards") {
            merged.size ??= "m";
            merged.card_fields ??= Array.isArray(drawn) ? [...drawn] : [];
            // Labels over the values by default (D3); the cards' own paging (view round 14).
            merged.card_labels ??= this.view.cards?.cardsOptions?.cardLabels !== false;
            // Browsing the pictures as the cards do it now (C443): off by default.
            merged.cover_browse ??= this.view.cards?.cardsOptions?.browse === "scrub";
            merged.paging ??= this.view.pagingOf?.("cards") ?? "both";
        }
        for (const key of ["columns", "row_actions", "card_fields", "event_fields"]) if (Array.isArray(merged[key])) merged[key] = merged[key].map(String);
        return merged;
    }

    // A field's window from the Framework (C310, FO-5): it picks its width,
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
            answer = await api.open({anchor, field: given, value: copy(givenEntry(field, this._listedEntry(field, this.filters[key])) ?? {}), size: this.size});
        } catch {
            answer = null;
        }
        if (this._windowGiven === given) this._windowGiven = null;
        if (!answer || (answer.action !== "apply" && answer.action !== "reset")) return answer;
        const filters = {...this.filters};
        if (answer.action === "apply" && answer.value && typeof answer.value === "object" && this._active(key, answer.value)) filters[key] = copy(this._givenEntry(field, answer.value));
        else delete filters[key];
        if (same(filters, this.filters)) return answer;
        this._queryFrom(key, {filters});
        return answer;
    }

    // A field's window: the Framework's filter template for the field's type,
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
        }
        // The body may hold another window's markup or the line above.
        if (open.end?.parentNode !== body) {
            open.end = globalThis.document.createComment("");
            body.replaceChildren(open.end);
        }
        // The step of the Framework's own filter window, rows and buttons alike.
        const size = "1";
        const host = {
            size,
            getFieldText: () => null,
            getFilterControlValue: () => ({...this.temp}),
            patchTempFilterValue: (_key, patch) => {
                this.temp = {...this.temp, ...patch};
                this._renderValue(key, body);
            },
            getFilterOperatorLabel: (operator) => this._operator(operator, field),
            getFilterOptionSearch: () => this.optionSearch[key] ?? "",
            patchTempFilterOptionSearch: (_key, search) => {
                this.optionSearch[key] = search;
                this._renderValue(key, body);
            },
            getVisibleFilterOptions: () => {
                const search = String(this.optionSearch[key] ?? "").trim().toLowerCase();
                return this._options(field).filter((option) => !search || String(option.label).toLowerCase().includes(search));
            },
            renderFilterOption: (_field, option, selected) => html`<sf-checkbox size=${size} label=${option.label}
                ?checked=${[...selected].some((one) => one !== null && String(one) === String(option.value))}
                @change=${(event) => {
                    const values = new Set((this.temp.values ?? []).filter((one) => one === null || String(one) !== String(option.value)));
                    if (event.target?.checked ?? event.detail?.checked) values.add(option.value);
                    this.temp = {...this.temp, operator: this.temp.operator ?? field.filter?.defaultOperator ?? "in", values: [...values]};
                }}></sf-checkbox>`,
            getEndpointFilterPage: () => null,
            loadEndpointFilterPage: () => null,
        };
        const options = this._pagedField(field);
        // The Framework's own list asks for the pages.
        if (options.filter?.provider) {
            delete host.renderFilterOption;
            // Its rows scroll under the search, over the buttons.
            host.filterWindow = true;
        }
        const words = this.temp && conditionActive(this.temp) ? this._conditionWords(field, this.temp) : "";
        render(html`
            <div class="sf-view-head-value">${pageKnows() || isSecret(field) ? presentFilterField(renderers.renderFilterField, options, host) : renderers.renderFilterField(options, host)}</div>
            ${words ? html`<p class="sf-view-head-note">${words}</p>` : ""}
            <div class="sf-view-head-foot">
                <sf-button data-act="value-apply" size=${size} text=${this.text("headApply")}></sf-button>
                <sf-button data-act="value-reset" size=${size} appearance="outline" scheme="on-surface" text=${this.text("headReset")}></sf-button>
            </div>`, body, {renderBefore: open.end});
        this.view._nameControls?.(body, "head");
    }

    // ---------- the menus ----------

    _savedMenu(item) {
        if (!item) return [];
        const id = String(item.id);
        const mine = item.kind === "own" || item.mine === true;
        const entries = [];
        if (mine) {
            entries.push({id: "rename", text: this.text("headRename"), icon: "edit"});
            entries.push({id: "update", text: this.text("headUpdate"), icon: "sync", disabled: !this.savable(item)});
        }
        // The default one says how to stop that where the host can (port 1.19.0);
        // elsewhere it says what it is, and only another one takes its mark.
        if (id === this.defaultFilterId && this.view.clearsDefaultFilter?.()) entries.push({id: "default-off", text: this.text("headClearDefault"), icon: "push_pin"});
        else entries.push({id: "default", text: id === this.defaultFilterId ? this.text("headDefaultMark") : this.text("headMakeDefault"), icon: "push_pin", disabled: id === this.defaultFilterId});
        if (mine && (item.may_share || this.permissions.share_filters)) entries.push({id: "share", text: item.shared ? this.text("headUnshare") : this.text("headShare"), icon: item.shared ? "lock" : "group"});
        if (!mine && item.kind !== "system") entries.push({id: "copy", text: this.text("headCopy"), icon: "content_copy"});
        if (mine) {
            entries.push({type: "separator"});
            entries.push({id: "delete", text: this.text("headDelete"), icon: "delete", status: "danger"});
        }
        return entries;
    }

    async _menu(anchor, label, entries) {
        const button = anchor?.querySelector?.("button") ?? anchor;
        const turn = this._listTurns;
        this._menuOpened = true;
        const choice = await menuOpen({anchor: button, label, entries, size: this.size});
        this._menuOpened = false;
        return turn === this._listTurns ? choice?.id ?? null : null;
    }

    // ---------- events ----------

    _onClick(event) {
        const target = event.target;
        if (!target?.closest) return;
        // R17 / C440 (VL-119): «Сохранить» writes the chosen set at once;
        // «Сбросить изменения» puts it back on screen; «Вернуть» brings back
        // the conditions a set replaced.
        if (target.closest("[data-filter-update]")) {
            this._writeFilter(this.query.saved_filter);
            return;
        }
        if (target.closest("[data-filter-revert]")) {
            const open = this.openFilter;
            if (open) this._useSaved(open.id, {quiet: true});
            return;
        }
        if (target.closest("[data-filter-undo]")) {
            const kept = this._undoKept;
            this._hideUndo();
            if (kept) {
                // The set comes back as it was opened, with its revision.
                const {opened, ...patch} = kept;
                this.view._openedFilter = opened;
                this._query(patch);
            }
            return;
        }
        // R6 / C440 (VL-105): the view's own reset, beside «Сохранить».
        if (target.closest("[data-view-reset]")) {
            this._resetView();
            return;
        }
        const unchoose = target.closest("[data-unchoose]");
        if (unchoose) {
            const key = unchoose.getAttribute("data-unchoose");
            const filters = {...this.filters};
            delete filters[key];
            this._queryFrom("", {filters_chosen: this.allChosen.filter((name) => name !== key), filters});
            return;
        }
        if (target.closest("[data-clear]")) {
            const filters = {...this.filters};
            for (const key of [...this.chosen, ...this.strayConditions]) delete filters[key];
            // A field the list does not describe leaves the chosen ones as
            // well: the host would be asked for it again.
            const asked = this.query.filters_chosen;
            const strays = Array.isArray(asked) && this.fields.length > 0 && asked.some((key) => !this.field(String(key)));
            // V-R54-2: one reset path -- clearing the conditions leaves the
            // saved filter too (the table's «Сбросить фильтры» does the same).
            this._queryFrom("", {filters, saved_filter: null, ...(strays ? {filters_chosen: this.chosen} : {})});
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
        }
        // «Колонки» (C404, C406): the table's own column window, against it.
        const columns = target.closest(".sf-view-head-columns, [data-columns]");
        // «Поля» of a board, the cards, the calendar: sf-settings' own trigger (for=).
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
        }
        // The phone zone's «Сохранить» saves at once too (R6, C440).
        if (target.closest("[data-state-menu]")) {
            this._saveOpenView();
            return;
        }
        const create = target.closest("[data-create]");
        if (create && this.mode === "phone") {
            const items = this.createItems;
            if (items.length > 1) {
                this._menu(create, this.text("headCreate"), items.map((item) => ({id: String(item.id), text: String(item.name ?? item.id), icon: item.icon ?? "add"})))
                    .then((id) => { if (id !== null) this._create(id); });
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
        this.raise("view.create_record", {item: id === null || id === undefined ? null : String(id)});
    }

    // The views menu (VS-3): the saved views by level -- system, for everyone,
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
                entries.push({id: `kind:${kind}`, text: this.kindLabel(kind), icon: KINDS[kind], kind: "radio", checked: kind === this.kind});
            }
        } else {
            const levels = ["system", "shared", "personal", ""];
            const leveled = this.savedViews.some((view) => this.viewLevel(view));
            for (const level of levels) {
                const list = this.savedViews.filter((view) => this.viewLevel(view) === level);
                if (!list.length) continue;
                if (entries.length) entries.push({type: "separator"});
                if (leveled && level) entries.push({type: "heading", text: this.text(`headLevel${level[0].toUpperCase()}${level.slice(1)}`)});
                for (const view of list) {
                    const own = {system: "bookmarks", shared: "group", personal: "person"}[level] ?? "bookmarks";
                    entries.push({id: `view:${view.key}`, text: String(view.label ?? view.name ?? view.key), icon: view === current ? "check" : own});
                }
            }
            if (this.view.hostOffers("saved-views")) {
                if (entries.length) entries.push({type: "separator"});
                entries.push({id: "view:new", text: this.text("headViewNew"), icon: "add"});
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
        const view = this.savedViews.find((item) => String(item.key) === String(key));
        const type = view?.settings?.layout && this.kinds.includes(view.settings.layout) && this.drawable(view.settings.layout) ? view.settings.layout : this.kind;
        // Another view starts from what is saved for it: no change of the
        // person's carries over from the view they left; a change waiting for
        // «Сохранить» (R19) is dropped and the saved look drawn again.
        this._dropPending();
        // A host that lists its views without saved-views has no view.open
        // (view round 26, r25 acceptance O1): the view is opened by the query
        // alone, which names it -- one query.change, after the kind is
        // switched without a query of its own. view.open went unanswered
        // there, the kind's query still named the view left, and the list
        // kept «Все заказы» under the picked view's kind.
        const opens = this.view.hostOffers("saved-views");
        // A view saved as a board opens as one (and a table view as a table):
        // the layout's own query first, then the view.
        if (type !== this.view.layoutKind && this.drawable(type)) this.view.switchLayout?.(type, {refresh: opens});
        // Its filter fields come with it (VS-8): the ones it keeps, else none
        // chosen (the fields of its conditions, as the host answers them).
        const query = {...(this.view.query ?? {})};
        delete query.filters_chosen;
        const fields = keptFields(view);
        this.view.query = {...query, ...(fields ? {filters_chosen: fields} : {}), view: {id: key, type}};
        // No view.open to keep it by: kept here for the next visit (round 33).
        if (!opens) this.view._keepView?.(key);
        if (!opens) this.view._openedLook = null;
        if (opens) this.view.openView?.(key);
        else this.view.refresh?.("view-switch");
        this.render();
    }

    // «Сохранить» of a changed view (R6 / C440, VL-105; VL-80 and VL-99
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
        this._keepPending(pending, view, this.view.saveView?.({key: view.key, label: view.label ?? view.name ?? view.key, revision: this._viewRevision(view), level: "personal", settings: {...(view.settings ?? {}), ...this._viewFields(view), layout: this.kind}}));
        this._settings = null;
        this.render();
    }

    // A view for everyone the person may not change: never written under its
    // key, a host might take it for the person's and everyone would lose it; a
    // system one no host writes. The
    // list goes over to the person's own (sf-view _openSaved).
    _saveBeside(view) {
        // Pressed again while the first is on its way: what was changed since waits.
        if (this.view._besideAsked.has(String(view.key))) return;
        const {key, label, taken} = this.view._ownBeside(view);
        const pending = copy(this._settings ?? {});
        const layouts = {...view.settings?.layouts};
        for (const [kind, entry] of Object.entries(pending)) layouts[kind] = {...layouts[kind], ...entry};
        this.view.saveView({key, label, level: "personal", settings: {...(view.settings ?? {}),
            ...(Object.keys(layouts).length ? {layouts} : {}), ...this._viewFields(view), layout: this.kind}}, {from: view, taken, opens: true, opened: () => this._settingsSaved(pending)});
    }

    // The settings that went into the view just opened are the person's (R19, as a
    // new view's); one changed while it was on its way still waits.
    _settingsSaved(pending) {
        for (const [kind, entry] of Object.entries(pending)) {
            for (const [key, value] of Object.entries(entry)) this.view.keepKindSetting?.(kind, key, value);
        }
        if (!same(this._settings ?? {}, pending)) return;
        this.view.table?.commitPendingView?.();
        this._settings = null;
        this._baseline = null;
    }

    // The revision a view is written over: the one it was opened at, so a
    // view changed elsewhere since answers a conflict.
    _viewRevision(view) {
        const opened = this.lookOf(view);
        return opened ? opened.revision ?? undefined : view.revision;
    }

    _viewMoved(view, intent) {
        const opened = this.lookOf(view);
        if (!opened) return false;
        const now = openedLook(view);
        if (!quietlyMoved(opened, view, now.kind !== opened.kind || !same(now.fields, opened.fields)
            || (opened.order !== undefined && !same(now.order, opened.order)), now.print)) return false;
        this.view._sayMoved(intent, {key: view.key}, view);
        return true;
    }

    // After a conflict the settings changed here still wait for «Сохранить»,
    // so it can be pressed again.
    // Not once the view was left or reset meanwhile (_dropPending).
    _keepPending(pending, view, writing) {
        const drops = this._drops;
        Promise.resolve(writing).then((answer) => {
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
        const onPress = (event) => {
            const path = event.composedPath?.() ?? [];
            const link = path.find((node) => node?.localName === "a" && node.hasAttribute?.("href"));
            if (!link || !path.some((node) => node?.localName === "sf-menu-context")) return;
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) browsers = true;
            else event.preventDefault();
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
            const action = String(id).slice(HOST_ACTION.length);
            // Taken away by the host while the menu stood open: nothing to ask.
            if (browsers || !this.hostActions.some((item) => String(item.id) === action)) return;
            // The table's own request: sf-view-table-toolbar-action {action,
            // href}, cancelable; not refused, an href is followed.
            return this.table?.requestToolbarAction?.(action);
        }
        // The card's own arranging mode (C311 (1), RC-4).
        if (id === "record-fields") return this.view.openRecordSettings?.();
        // Rights and export are the host's pages: the view says which was asked.
        this.view.sfEmit?.("settings-open", {id});
    }

    // The display kind: the view swaps its layout live (table <-> board,
    // keeping the marks and the record card beside), then asks the host with
    // the new layout's query. A kind the view cannot draw is not offered.
    _setKind(kind) {
        if (!this.kinds.includes(kind) || kind === this.kind) return;
        if (!this.drawable(kind)) return this.render();
        const allowed = this.view.sfEmit?.("display-change", {kind, previous: this.kind}, {cancelable: true});
        if (allowed === false) return this.render();
        this.view.setAttribute("data-display", kind);
        // A view that is gone keeps its name in the query: the first one drawn
        // in its place is not opened by a change of the kind. With none named the
        // default view is on screen, wherever it stands in the list.
        const view = {id: this.query.view?.id || (this.openView?.key ?? null), type: kind};
        if (typeof this.view.switchLayout !== "function") return this._query({view});
        // The query names the kind, then the view swaps its layout and asks
        // the host once, with the layout's own query (a board's lane window).
        // The page is the view's to keep (LV2-8): the record first on screen
        // stays on screen in the new kind.
        this.view.query = {...this.view.query, view};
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
        clearTimeout(this._searchTimer);
        // The search text is never saved: it goes with the query only (C297).
        this._searchTimer = setTimeout(() => { this._searchTimer = null; this._query({search: String(search.value ?? "")}); }, 300);
    }

    _onKey(event) {
        const search = event.target?.closest?.("[data-search]");
        // Enter says the search at once (DEV r26 acceptance O1, as the table's
        // own search does since round 26, Larena 9b): what waits for the
        // pause goes now; a text already said is not said twice.
        if (search && event.key === "Enter" && !event.isComposing && this._searchTimer) {
            clearTimeout(this._searchTimer);
            this._searchTimer = null;
            this._query({search: String(search.value ?? "")});
            return;
        }
        if (!search || event.key !== "Escape" || !search.value) return;
        search.value = "";
        clearTimeout(this._searchTimer);
        this._query({search: ""});
    }

    // The search typed for the list before does not wait for the next one.
    _leaveSearch(text) {
        clearTimeout(this._searchTimer);
        this._searchTimer = null;
        const search = this.root?.querySelector("[data-search]");
        if (search) search.value = text;
    }

    _onSearchReset(event) {
        if (!event.target?.closest?.("[data-search]")) return;
        clearTimeout(this._searchTimer);
        this._query({search: ""});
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
    }

    // R19 (VL-115, view round 24; owner 2026-11-29 «Сбросить изменения не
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
        this._settings[kind] = {...(this._settings[kind] ?? {}), [key]: value};
        this._showSetting(kind, key, value);
        // A host that hands no saved view has no «Сохранить» to wait for
        // (viewChanged needs a view): the setting is the person's at once, as
        // before R19 (C298, C408), or it would be lost on the next load.
        // The same where the host declares no write for the open view
        // (view round 25: no «Сохранить» is drawn there, saveLevel).
        if (!this.currentView || this.saveLevel === null) { this._commitSettings(); this._settings = null; }
        this.render();
    }

    // What a setting looks like on screen, without keeping it: the table's
    // rows, one line and lines go to the table as a pending look
    // (setTableView keep: false); the rest as they always showed.
    _showSetting(kind, key, value) {
        const table = this.view.table;
        if (kind === "table" && key === "columns") this._showColumns(value);
        else if (kind === "table" && key === "paging") this.view.applyPaging?.(value);
        else if (kind === "table" && key === "density") table?.setTableView?.({density: value}, {keep: false});
        else if (kind === "table" && key === "single_line") table?.setTableView?.({singleLine: value === true}, {keep: false});
        else if (kind === "table" && key === "lines") table?.setTableView?.({lines: value === true}, {keep: false});
        // The cards' paging (view round 14, D1 for the cards) shows at once too.
        else if (kind === "cards" && key === "paging") this.view.applyPaging?.(value, "cards");
        // A board's, the cards' and the calendar's settings show at once too
        // (VHF-13, C298): they only went to the host and showed after a reload.
        else if (kind !== "table") this.view.applyLayoutSettings?.(kind, {[key]: value});
    }

    // «Сохранить» (R19): the pending settings become the person's -- the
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
            this.raise("settings.save", {layer: "personal", view: this.currentView?.key ?? null, type: kind, patch: copy(entry), ...(config?.revision != null ? {base_revision: config.revision} : {})});
        }
    }

    // The pending settings dropped (R19): the table's pending look goes, and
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
    }

    // The table's columns as «Настроить вид» says (view round 10, V10-2): a
    // column switched off there stayed in the table -- the setting went to the
    // host (settings.save) and nothing changed on screen. The table's own
    // column settings take it, without the table's own save (the head's
    // settings.save is the one write).
    _showColumns(keys) {
        const table = this.view.table;
        if (!Array.isArray(keys) || typeof table?.setColumnSettings !== "function") return;
        const on = new Set(keys.map(String));
        const columns = (this.view.columns ?? []).filter((column) => column?.key !== undefined && column?.key !== null);
        table.setColumnSettings((current) => {
            const next = {...(current ?? {})};
            for (const column of columns) {
                const key = String(column.key);
                next[key] = {...(next[key] ?? {}), visible: on.has(key)};
            }
            return next;
        }, "view-customize", false);
    }

    // The host's columns were given to the table: the ones chosen in «Вид» and
    // not saved yet show over them again.
    _showPendingColumns() {
        const keys = this._settings?.table?.columns;
        if (keys) this._showColumns(keys);
    }

    _saveSettings(layer, patch) {
        const view = this.currentView?.key ?? null;
        const config = this.view.viewConfig;
        this.raise("settings.save", {layer, view, type: this.kind, patch, ...(config?.revision != null ? {base_revision: config.revision} : {})});
    }

    // The menu of a saved filter closed without a choice, and the panel was drawn
    // anew under it: the focus goes to the same filter's «⋯» that stands now,
    // unless the person is somewhere already.
    _returnToSaved(id, body) {
        requestAnimationFrame(() => {
            const active = document.activeElement;
            if (active && active !== document.body && active !== document.documentElement) return;
            const again = [...body.querySelectorAll("[data-saved-menu]")].find((node) => node.getAttribute("data-saved-menu") === String(id));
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
            if (this.mode === "phone") return this._openKind(`saved:${item.id}`);
            // The shared menu is not a layer of the filter window, so a press
            // on its item closed the window (LV4-7): the window opens again on
            // its saved sets, and shows the answer there (the pin after «по
            // умолчанию»). A rename opens its own window.
            this._menu(menu, this.text("headFilterActions").replace("{name}", item.name ?? item.id), this._savedMenu(item))
                .then((id) => {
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
        const value = (selector) => this._value(body.querySelector(selector));
        switch (act) {
        case "close":
            this._closeOpen();
            return;
        case "filter-new": {
            // R17 / C440 (VL-119): the name window opens in the window «+»
            // was pressed in, at the same trigger.
            if (!this.anyCondition) return;
            const host = this.open?.host;
            this._show("save", host, body);
            if (host?.localName === "sf-drawer") host.setAttribute("heading", this._title("save"));
            else host?.setAttribute?.("label", this._title("save"));
            return;
        }
        case "fields-reset": {
            const open = this.openFilter;
            const keep = new Set(open?.fields ?? []);
            for (const box of body.querySelectorAll("sf-checkbox[data-choose]")) {
                const input = box.querySelector("input");
                if (input) input.checked = keep.has(box.getAttribute("data-choose"));
            }
            return;
        }
        case "fields-apply": {
            const keys = [...body.querySelectorAll("sf-checkbox[data-choose]")].filter((box) => this._checked(box)).map((box) => box.getAttribute("data-choose"));
            // What the window does not list is not taken off by it.
            keys.push(...this.allChosen.filter((key) => !this.field(key)));
            const filters = Object.fromEntries(Object.entries(this.filters).filter(([key]) => keys.includes(key) || !this.field(key)));
            this._closeOpen();
            this._queryFrom("", {filters_chosen: keys, filters});
            return;
        }
        case "value-reset": {
            const key = this.open.kind.slice(6);
            const filters = {...this.filters};
            delete filters[key];
            this._closeOpen();
            this._queryFrom(key, {filters});
            return;
        }
        case "value-apply": {
            const key = this.open.kind.slice(6);
            const filters = {...this.filters};
            if (conditionActive(this.temp)) filters[key] = copy(this._givenEntry(this.field(key), this.temp));
            else delete filters[key];
            this._closeOpen();
            if (same(filters, this.filters)) return;
            this._queryFrom(key, {filters});
            return;
        }
        case "filter-save": {
            const name = value("[data-name]").trim();
            if (!name) {
                body.querySelector("[data-name]")?.setAttribute("status", "error");
                body.querySelector("[data-name] input")?.focus?.();
                return;
            }
            const filter = {name, fields: this.chosen, filters: this._activeFilters(), shared: this._checked(body.querySelector("[data-shared]")), default: this._checked(body.querySelector("[data-default]"))};
            this._closeOpen();
            // C440: the new set is the chosen one at once (its conditions are
            // the ones on screen), so its «Сохранить» writes into it next.
            // Not when the person has gone on meanwhile: another filter opened
            // or conditions changed would become the new set's, and the next
            // «Сохранить» would write them over it.
            const at = JSON.stringify([this.query.saved_filter ?? null, this.chosen, this._activeFilters()]);
            Promise.resolve(this.raise("filter.save", {filter})).then((answer) => {
                if (answer?.answer !== "applied") return;
                if (at !== JSON.stringify([this.query.saved_filter ?? null, this.chosen, this._activeFilters()])) return;
                const made = [...this.savedFilters].reverse().find((item) => item?.name === name);
                if (made) this._query({saved_filter: String(made.id)});
            });
            return;
        }
        case "filter-update": {
            this._closeOpen();
            this._writeFilter(this.query.saved_filter);
            return;
        }
        case "filter-rename": {
            const id = this.open.kind.slice(7);
            const name = value("[data-name]").trim();
            if (!name) return;
            this._closeOpen();
            this.raise("filter.rename", {id, name});
            return;
        }
        case "view-save-new": {
            const label = value("[data-name]").trim();
            if (!label) {
                body.querySelector("[data-name]")?.setAttribute("status", "error");
                body.querySelector("[data-name] input")?.focus?.();
                return;
            }
            const level = this._checked(body.querySelector("[data-shared]")) ? "shared" : "personal";
            this._closeOpen();
            this.view.saveView?.({key: `view-${Date.now().toString(36)}`, label, level, settings: {filter_fields: this.chosen, layout: this.kind, ...(this._settings?.[this.kind] ? {layouts: {[this.kind]: copy(this._settings[this.kind])}} : {})}});
            // R19: the look waiting for «Сохранить» went into the new view;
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
        if (this._settings?.[this.kind]) this._saveSettings("shared", this._kindSettings(this.kind));
        // R19: the table's pending look becomes the person's too.
        this.view.table?.commitPendingView?.();
        this._baseline = null;
        this._keepPending(pending, view, this.view.saveView?.({key: view.key, label: view.label ?? view.name ?? view.key, revision: this._viewRevision(view), level: "shared", roles: view.roles, settings: {...(view.settings ?? {}), ...this._viewFields(view), layout: this.kind}}));
        this._settings = null;
    }

    _resetView() {
        const view = this.currentView;
        if (!view) return;
        // Left as it was saved: a save beside it on its way opens nothing.
        this.view._viewTurn += 1;
        const place = this.placeChanges;
        const look = this.lookChanged;
        // R19 (VL-115): nothing was written before «Сохранить», so the reset
        // writes nothing either; the saved state is drawn again.
        if (this._dropPending()) this.render();
        // Drawn again, it is opened anew, with what the list holds now.
        if (this.lookOf(view)) this.view._openedLook = openedLook(view);
        // The order and the page size are kept for the person's next visit as
        // they are pressed; so are the ones brought back.
        if (place.sort) this.view._keepPreference?.({sort: place.sort});
        if (place.per_page) this.view._keepPreference?.({pageSize: place.per_page});
        // Nothing else was changed: the conditions are not the view's (C414)
        // and stay as they are.
        if (!look && Object.keys(place).length) return this._query({...place, page: 1});
        const filters = copy(view.query?.filters ?? view.filters ?? {});
        // R6: a view that keeps no filter fields of its own leaves the
        // person's fields as they are (they were never its change, VS-8): the
        // reset took every chip away on the default view.
        const fields = Array.isArray(view.settings?.filter_fields) ? view.settings.filter_fields.map(String) : [...new Set([...this.chosen, ...Object.keys(filters)])];
        const layout = this.viewKind(view);
        if (typeof layout === "string" && layout !== this.kind && this.kinds.includes(layout)) this._setKind(layout);
        this._query({filters, filters_chosen: fields, ...place});
    }

    // The words changed (a language came): everything said again, and the name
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
    }

    // C440 (VL-119): the name a new set is offered -- its conditions in
    // words («Срочность: Срочно, Состояние: Новый»).
    _suggestName() {
        this._suggested = this.chosen.filter((key) => this._active(key, this.filters[key])).map((key) => {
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
    }

    // C440 (VL-119): a window's trigger shows that its window is open -- the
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
            if (on !== popover.hasAttribute("data-sf-view-head-open")) this._markTrigger(popover, on);
            else if (on) popover.querySelector(':scope > [slot="trigger"] button')?.classList.add("active");
        }
    }

    _activeFilters() {
        return Object.fromEntries(this.chosen.filter((key) => this._active(key, this.filters[key])).map((key) => [key, copy(this.filters[key])]));
    }

    // Opening a saved filter puts its fields and conditions on screen; it
    // keeps the search (search AND filters).
    _useSaved(id, {quiet = false} = {}) {
        const item = this.savedFilter(id);
        if (!item) return;
        // C440 (VL-119): conditions that were not saved are replaced without
        // a question, and can come back («Несохранённые условия убраны · Вернуть»).
        const open = this.openFilter;
        const unsaved = open ? this.changed : this.anyCondition;
        if (!quiet && unsaved && String(open?.id ?? "") !== String(item.id)) {
            this._showUndo({opened: this.openedFilter, saved_filter: open ? String(open.id) : null, filters_chosen: [...this.allChosen], filters: copy(this.filters)});
        }
        // Chosen again, it is opened anew, with what the list holds now.
        if (this.openedFilter && !sameSet(item, this.openedFilter)) this.view._openedFilter = null;
        this._query({saved_filter: String(item.id), filters_chosen: Array.isArray(item.fields) ? item.fields.map(String) : Object.keys(item.filters ?? {}), filters: copy(item.filters ?? {})});
        if (this.open?.kind === "filter") this._renderOpen();
    }

    _savedAction(id, item) {
        if (!item) return;
        if (id === "rename") return this._openKind(`rename:${item.id}`);
        if (this.mode === "phone" && this.open?.kind?.startsWith("saved:")) this._closeOpen();
        if (id === "update") return this._writeFilter(item.id);
        if (id === "default") return this.raise("filter.default", {id: item.id});
        if (id === "default-off") return this.raise("filter.default", {id: item.id, default: false});
        if (id === "share") return this.raise("filter.share", {id: item.id, shared: !item.shared});
        if (id === "copy") return this.raise("filter.save", {filter: {name: `${item.name ?? item.id} ${this.text("headCopySuffix")}`, fields: item.fields ?? [], filters: copy(item.filters ?? {}), shared: false, default: false}});
        if (id === "delete") return this.raise("filter.delete", {id: item.id});
    }

    _query(patch) {
        this.view.changeQuery(patch, "head");
        // V-R53 (1) (owner R53): the head draws what was chosen at once -- a
        // field added with no condition is its chip now; it waited for the
        // host's echo (0.9-1.0 s from the press on the stand). The echo draws
        // the head again with the host's word.
        this.render();
    }
}
