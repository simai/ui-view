// One object's fields, shown and edited. The pair to sf-view: that one is a
// set of records in any layout, this one is a single object -- a storage record,
// a related record, site settings, a profile. Named for the property rather than
// for the record because nothing in it knows what kind of object is behind a
// field; the renderer set it draws through is addressed by a property type, and a
// name saying `record` would narrow the component below its own contents.
//
// The host owns values, revisions, rights and addresses. This element owns the
// arrangement on screen and nothing else: it stores no value and no revision of
// its own, and every change leaves through the port.
//
// It renders into its own light DOM, like every other Smart component. The first
// version used a shadow root, and the field controls inside it came out with
// their markup and none of their CSS: a document stylesheet does not cross a
// shadow boundary. sf-view avoids this by slotting its children and says so
// beside the slot. A consumer found it on their stand.
import SfBaseElement from "../../core/js/smart-base";
import {elementFromManifest} from "../../core/js/element-manifest";
import {answerActions, settingSetters} from "../view-common/manifest-actions.js";
import {warnOfAnswer} from "../view-common/answer-warning.js";
import manifest from "./component.json";
import aliases from "./aliases.json";
import en from "./lang/en.json";
import ru from "./lang/ru.json";
import {pageText} from "../../core/js/page-language";
import {FOCUSABLE, hasLayer, hasLayerAbove, openLayers} from "../../core/js/layer-stack";
import {followDensity} from "../view-common/density.js";
import {noteDeprecated} from "../../core/js/deprecations.js";
import {renderPropertyViewTemplate} from "./js/templates/default";
// The day-and-time reading is the field renderers' (A-14): this view kept a
// copy from before it was lifted into the Framework.
import {fieldConditions} from "./js/conditions.js";
import {drawsSetField} from "./js/set-fields.js";
import {formListsOtherwise} from "./js/choice-row.js";
import BundledPreferences from "../view-common/preferences.js";
import {propertyModes, renderEditField} from "../view-common/field-renderers.js";
import {presentEditor} from "../view-common/present-names.js";
import {speakingControl} from "./js/field-error.js";
import {FieldAsking, fieldRefusal, sameMoment} from "../view-common/field-validity.js";
import {historyFromRevisions, timelineItems, valueText} from "./js/history.js";
import {SaveKeys} from "./js/client-key.js";

// Whether the page's sheets hold SIMAI Framework's own ground for the sticky
// tab strip (component.tabs 1.5.4, group build 15: the strip reads
// --sf-surface-place-ground, the ground it stands on). Found once, it stays
// found; not found, it is asked again only when the page has more sheets
// than at the last look. Without it the panel keeps the set's own strip
// ground (VB-1, default.css .sf-property-view-panel--own-strip).
let stripGroundFound = false;
let stripGroundSheets = -1;
function frameworkStripGround() {
    if (stripGroundFound) return true;
    const sheets = globalThis.document?.styleSheets;
    if (!sheets || sheets.length === stripGroundSheets) return false;
    stripGroundSheets = sheets.length;
    const holds = (rules) => {
        for (const rule of rules ?? []) {
            if (rule.selectorText?.includes("sf-tabs--sticky") && rule.selectorText.includes("sf-tabs-top-container")
                && String(rule.style?.backgroundColor ?? rule.style?.getPropertyValue?.("background-color") ?? "").includes("--sf-surface-place-ground")) return true;
            if (rule.cssRules && holds(rule.cssRules)) return true;
        }
        return false;
    };
    for (const sheet of sheets) {
        let rules = null;
        try { rules = sheet.cssRules; } catch { continue; }
        if (holds(rules)) return (stripGroundFound = true);
    }
    return false;
}

// Every port version this composite accepts, in one place, the way sf-view
// keeps its list -- a guard naming a narrower set than the published versions is
// a component refusing a host it asked to move. The contract test beside this
// file compares the list with the manifest.
const SUPPORTED_PORT_VERSIONS = ["1.0.0", "1.1.0", "1.2.0", "1.3.0", "1.4.0", "1.5.0", "1.6.0", "1.7.0", "1.8.0", "1.9.0", "1.10.0", "1.11.0", "1.12.0", "1.13.0", "1.14.0", "1.15.0", "1.16.0", "1.17.0", "1.18.0", "1.19.0", "1.20.0", "1.21.0", "1.22.0", "1.22.1", "1.23.0", "1.24.0", "1.25.0"];

// The surface's mode (owner, 2026-10-14). view: show the object, never offer
// a change. auto: show it and offer what this person may do. edit: every group
// open at once, one save. create: an empty object of the collection, every
// field open, one create.
const MODES = ["view", "auto", "edit", "create"];
// How long an opened panel waits for its title before leaving the first focus
// where the drawer put it: the drawer's own wait for a late field (two seconds).
const TITLE_FOCUS_WAIT_MS = 2000;

// The most candidates a picker asks for at once, from a host on port 1.14.0 or
// later (an earlier port's field.options payload is closed and would refuse
// it). Twenty is the page the record picker was built and measured against
// with the consumer's 448 targets; the host may answer fewer, and says which
// page is the last by its cursor, not by a short page.
const OPTIONS_PAGE_LIMIT = 20;

// The property types picked from a list the host pages: the records and people,
// and since 1.14.0 a lookup whose list is not inline.
const PAGED_TYPES = ["record", "relation", "user", "lookup"];
// A group the host has not read yet (port 1.15.0, group.load): its fields are
// empty and its field_count says how many it holds. An empty group is a group
// with field_count 0 or none, never one waiting for its read.
const groupNotRead = (group) => Number.isInteger(group?.field_count) && group.field_count > 0
    && (!Array.isArray(group.fields) || group.fields.length === 0);

// A value as a form says it back: empty is empty, a number in words is that number.
const plain = (value) => (value && typeof value === "object" ? JSON.stringify(value) : String(value ?? ""));

const versionAtLeast = (version, minimum) => {
    const parts = (value) => String(value ?? "").split(".").map((part) => Number.parseInt(part, 10) || 0);
    const [a, b] = [parts(version), parts(minimum)];
    for (let index = 0; index < 3; index += 1) {
        if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) > (b[index] ?? 0);
    }
    return true;
};

// Every panel open on the page is a layer of the Framework's one document layer
// stack (core layer-stack.js, standard 1.3.8 §19), through the sf-drawer that
// carries it -- the stack sf-modal, the drawers and the menus share. A stack of
// panels is not one state held for several records: each window is its own
// element with its own record, its own open group and its own unsaved changes --
// which is what «такое же представление поверх» means, and what leaves a
// half-edited window intact underneath the one above it. What lies between the
// windows is the stack's: which one is on top and takes Escape, how high each is
// drawn, the dim each modal layer lays over what is below it, and where focus
// goes when one closes. This component kept a list of its own for that, an
// Escape listener of its own and a dim of its own until 1.13.0; its list did not
// know about a modal, so Escape under an sf-modal opened from a panel closed the
// panel instead of the modal.
// The same query sf-drawer docks on, written the same way so a reader grepping
// 48rem finds both. The Framework's own breakpoint array has no 48rem step -- its
// nearest is md at 720px -- but the panel *is* a drawer, and flipping the panel's
// arrangement 48px away from where the drawer changes its own behaviour would be
// visible in that gap. The split between the breakpoint array and the pixel values
// components use is reported rather than settled here.
const WIDE_MEDIA_QUERY = "(min-width: 48rem)";

// How a record's sections are read (owner decision C456, R47; study
// control/evidence/2026-11-29-study-view-record-sections, variant B «Лента
// везде»): `feed` -- every section one after another, under the head the
// current section's name with «n из N» and the jump list on a phone, the
// column on the left as a table of contents on a wide screen (a press
// scrolls, the selection follows the scroll); `single` -- one section on the
// screen, as before (the column, the rail or the tabs); `auto` -- the feed,
// except a wide record of more than FEED_MOST sections, read one at a time.
// The person chooses in ⋯ → «Разделы»; the choice is kept per list and per
// width class (wide, phone) in the browser.
const SECTIONS_VIEWS = ["auto", "feed", "single"];
const FEED_MOST = 8;
// Landing on a section in the feed (1.39.1): the card keeps the section it
// opened on at the line until the feed has stood still this long after the
// page loaded, the person acts, or LANDING_MOST passes.
const LANDING_QUIET = 1000;
const LANDING_MOST = 10000;
// What a person does that ends the landing: after it, a scroll is theirs.
const LANDING_ACTS = ["wheel", "touchstart", "keydown", "pointerdown", "mousedown"];
// The Framework's preferences store (SF.Preferences, the bundled copy where a
// page has none): one way to keep what a person chooses about a look.
const preferences = () => globalThis.SF?.Preferences || BundledPreferences;

// What the drawer's close reasons (standard 1.3.8 §19.3) are as this panel's:
// the drawer draws no close control of its own here, so its `close` is a script
// asking; `outside` is a press on the dimmed page.
// Two presses of a way out closer than this are one press (a double click, a
// held Escape): the second one, which lets go of a save on its way, is meant.
const LEAVE_AGAIN_MS = 800;

const DRAWER_CLOSE_REASONS = {escape: "escape", outside: "outside", close: "api", api: "api"};

// The column the list of sections takes. It is here rather than in the
// stylesheet because the panel's own width is computed from it, and the drawer
// that carries the panel is placed outside this component's subtree: a custom
// property declared on the element never reaches it. The stylesheet reads this
// through `--sf-property-view--sections-width`, which the component passes to
// the panel and sets on the layout it draws in place.
const SECTIONS_WIDTH = "var(--sf-view-properties-sections-width, 12rem)";

// How the record is edited (C305 (1), RC-1): a group with its Save, plus the
// short fields in a window at their value (the table's cell edit, C296), or
// nothing. A short field is one choice, a date, a time, a yes/no, a person or
// a number: one control, nothing to read around it.
const EDIT_MODES = ["group", "group+quick", "none"];
const QUICK_TYPES = new Set(["choice", "enum", "select", "dropdown", "date", "datetime", "time", "boolean", "user", "number", "integer"]);
// The types sf-form cannot draw for the card (C182): the set's own (money,
// percent, rows, compound), a file or an image that uploads through the host,
// and a reference picked from the host's pages. A group holding one keeps the
// card's own form until sf-form takes a host for them (order FO-C305-1).
const FORMLESS_TYPES = new Set(["file", "files", "image", "images", "record", "relation", "lookup", "user"]);
// From 80rem the full screen keeps the history in a column of its own (C305 (3)).
const SIDE_MEDIA_QUERY = "(min-width: 80rem)";
// From 64rem a panel is a docked column beside the list (C305 (4)); narrower
// it floats over a scrim.
const DOCK_BREAKPOINT = "64rem";
const HISTORY_PAGE = 20;
// The reason of a change (owner decision C460, variant R-B; port 1.23.0,
// capability change-reason): the key the reason field takes in an sf-form
// edit, never a field of the record, and the longest reason a host keeps.
const REASON_KEY = "__sf_change_reason";
const REASON_LIMIT = 500;
// No control characters but a line feed (the port's pattern for `reason`).
const REASON_CONTROLS = /[\u0000-\u0009\u000B-\u001F\u007F]/gu;

// The panel's widths are sf-drawer's ladder and nothing else (C157 (2), C289
// (2)): 20, 24 and 30rem and the whole screen. `panel-width` is the dated
// former name (until 2027-01-01): a width it asks for lands on the nearest
// step, and anything wider than the widest step on that step -- Larena's 40rem
// and ui-admin's 44rem take 30rem. A record that needs more room opens on the
// whole screen, where its sections stand in a column.
// A former panel-width was written against the drawer ladder the steps had
// then (20, 24, 30rem): its length still names the step it meant.
const PANEL_STEPS = [["1/2", 20], ["1", 24], ["2", 30]];

// The panel's widths follow the body text (C396): panel-size 1/2, 1 and 2
// are the width steps 44, 52 and 64 of the Framework's text measure, N times
// half the body text size (352, 416 and 512 px at normal density, 308, 364
// and 448 at compact). Before the pair that carries --sf-measure-N the same
// value is computed here from the body text size; after it, the Framework's
// variable is read. The drawer's own ladder (20, 24, 30rem) is not used.
const PANEL_MEASURE = {"1/2": 44, "1": 52, "2": 64};
const panelMeasure = (step) => {
    const n = PANEL_MEASURE[step] ?? PANEL_MEASURE["2"];
    return `var(--sf-measure-${n}, calc(${n} * var(--sf-text--size-1) / 2))`;
};
const PANEL_WIDTH_UNTIL = "2027-01-01";

// One owner of the sections' column (VR11-1, owner remark via DEV msg-0ded9f0c):
// where the card lays its sections as a column it reserves 12rem for them, and
// the vertical sf-tabs in that column must draw the vertical list. sf-tabs
// folds a vertical list into its underline row below the h1 step (44rem) of
// the first box around the column wider than it (VP-26, C181 (2)); in a panel
// below the whole screen that box is the panel's scroller, at most 43rem (step
// 2: 32rem + 12rem + a gutter, less the panel's gutters), so the column was
// reserved and the tabs drew the row inside it (688 px scroller, 192 px
// column, aria-orientation horizontal). The pair's sf-tabs has no way to be
// told not to fold; the set asks the SIMAI Framework for one (proposed:
// fold="auto|never" on sf-tabs, never = type="vertical" always draws the
// vertical list, its place no longer read). Until a pair carries it, a panel
// below the whole screen lays its sections as tabs on top and is not widened
// for a column; once sf-tabs declares the property the slider keeps the
// vertical list (the owner's default): over the list always, docked beside
// it while the list keeps 48rem (C399, sectionColumnFits); else tabs on top.
const tabsHoldColumn = () => {
    const tabs = globalThis.customElements?.get?.("sf-tabs");
    try { return Boolean(tabs?.props && Object.prototype.hasOwnProperty.call(tabs.props, "fold")); } catch { return false; }
};
const nearestPanelStep = (width) => {
    const found = /^\s*(\d+(?:\.\d+)?)\s*(rem|em|px)\s*$/u.exec(String(width ?? ""));
    if (!found) return "2";
    const rem = found[2] === "px" ? Number(found[1]) / 16 : Number(found[1]);
    let best = PANEL_STEPS[0];
    for (const step of PANEL_STEPS) if (Math.abs(step[1] - rem) < Math.abs(best[1] - rem)) best = step;
    return best[0];
};

// The tags the card draws, asked of the Loader before they are needed
// (component-set standard draft 1.1 §7.11, VF-16): a page that defined none of
// them -- a chat message, a card printed into a page by itself -- gets the
// whole card, not its markup. The rule's relations name most of them; asking
// costs nothing for a tag already defined.
const DRAWN_TAGS = [
    "sf-drawer", "sf-button", "sf-button-icon", "sf-button-close", "sf-tabs", "sf-list", "sf-list-description",
    "sf-help-mark", "sf-empty-state", "sf-confirm", "sf-menu-context", "sf-badge", "sf-icon",
    "sf-popover", "sf-form", "sf-list-timeline", "sf-menu",
];
// Asked only when the host takes a reason (C460): the field and the delete's
// question window.
const REASON_TAGS = ["sf-input-textarea", "sf-modal"];

// A refused history for access (H-2), in both spellings the hosts use, as
// sf-view reads a refused list: forbidden, access_denied, scope_denied, or a
// code ending in _access_denied or _scope_denied.
function historyAccessRefused(reason) {
    const code = String(reason ?? "").replace(/-/gu, "_");
    return ["forbidden", "access_denied", "scope_denied"].includes(code) || code.endsWith("_access_denied") || code.endsWith("_scope_denied");
}

// The SIMAI Framework parts (sf-*) a Lit template would draw, read from its
// strings and its values' templates, nested lists included; nothing is drawn.
function templateTags(template, found = new Set(), depth = 0) {
    if (!template || depth > 8) return found;
    if (Array.isArray(template)) {
        for (const one of template) templateTags(one, found, depth + 1);
        return found;
    }
    if (typeof template !== "object" || !Array.isArray(template.strings)) return found;
    for (const [, tag] of template.strings.join("").matchAll(/<(sf-[a-z0-9-]+)/gu)) found.add(tag);
    for (const value of template.values ?? []) templateTags(value, found, depth + 1);
    return found;
}

// The parts only the arranging mode and the select-only chooser draw (C311):
// the view picker, the lists that drag, a section's icon (a dropdown) and the
// switches of a field's settings. Asked for once the card knows it may
// arrange, before the mode is entered.
const ARRANGING_TAGS = ["sf-profile-picker", "sf-sortable", "sf-dropdown", "sf-switch"];

// How long the copy control shows its tick. The Framework's own clipboard holds
// its tick for this long, and two controls that say «copied» for two different
// lengths are two conventions where there is one act.
const COPY_FEEDBACK_MS = 5000;

// A payload is copied so that a host cannot mutate what the component still
// holds. Copying it through JSON destroys anything that is not plain data, and
// the upload intent carries a File: it arrived at the host as an empty object,
// so its name was undefined, the host's own size check never matched, and a file
// it would have refused was accepted instead. Found by a probe asserting that
// what arrives is a File, which is the only reason it was not shipped.
//
// So the plain parts are copied and anything that is not plain is passed by
// reference. The protection was always about data; a File is not data the
// component can own a second copy of.
const isPlain = (value) => value === null
    || ["string", "number", "boolean", "undefined"].includes(typeof value)
    || (typeof value === "object" && (Array.isArray(value) || value.constructor === Object));

const copy = (value) => {
    if (value == null) return value;
    if (typeof value !== "object" || !isPlain(value)) return value;
    if (Array.isArray(value)) return value.map((item) => copy(item));
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
};

// The Framework speaks English by default and Russian on a Russian page, as
// src/core/js/page-language states for every component. This composite
// carried Russian defaults instead, so an English page drew a panel entirely
// in Russian -- beside an sf-input-color inside it that followed the rule and said
// «inherited». A product still overrides any of these by attribute.
// The words are the language files' (lang/<locale>.json, standard 1.3.8 §11),
// read under the camelCase keys a product registers more languages by.
const camel = (key) => key.replace(/-([a-z0-9])/gu, (_, letter) => letter.toUpperCase());
const camelWords = (words = {}) => Object.fromEntries(Object.entries(words).map(([key, word]) => [camel(key), word]));
const PROPERTY_VIEW_TEXT = {
    en: camelWords(en.runtime),
    ru: camelWords(ru.runtime),
};
// The words a page may give by attribute, [property, attribute]: every setting that has a
// word of the pack. The attribute goes first, then the word of the page's language.
// Named once here: the element's getters, its declared props and what its template is given.
const OWN_WORDS = Object.keys(en.runtime).filter((key) => key in manifest.settings).map((key) => [camel(key), key]);


// The glyphs a section may carry are the Framework's choice list, read where core
// publishes it (SF.icons.choices, core.runtime 1.25.0; set.json asks for 1.69.0): an
// import would put a second copy of the list and of its search words in this bundle.
const sectionIcons = () => globalThis.SF?.icons?.choices ?? [];

// The refusal codes of a view write (port 1.22.0; Larena backend c311-reply)
// and the pack's words for them.
const VIEW_REFUSALS = {
    view_invalid: "viewRefusedInvalidText",
    admin_record_view_changed: "viewChangedText",
    admin_record_layout_shared_denied: "viewRefusedSharedDeniedText",
    admin_record_view_own: "viewRefusedOwnText",
    admin_record_view_unknown: "viewRefusedUnknownText",
    admin_record_view_required: "viewRefusedRequiredText",
    admin_record_layout_lock_invalid: "viewRefusedLockInvalidText",
    admin_record_layout_head_invalid: "viewRefusedHeadInvalidText",
    admin_record_layout_icon_invalid: "viewRefusedIconInvalidText",
};

// sf-view-properties from its component.json (standard simai.smart-component
// 1.3.8 §3, §4, §8, §11): its own props below keep their parsers; what they
// do not name is the manifest's. The actions answer outcomes
// (../table/js/manifest-actions.js), the events take the vocabulary's
// verbs, and the old names follow once through the dated aliases.
const PropertyViewElement = elementFromManifest(manifest, {base: SfBaseElement, lang: {en, ru}, source: "ru", aliases});

class SfPropertyView extends PropertyViewElement {
    // The history adapter for a host that stores a snapshot per revision
    // (js/history.js): record.history answered from neighbouring revisions.
    static historyFromRevisions(revisions, options) {
        return historyFromRevisions(revisions, options);
    }

    static get props() {
        return {
            ...Object.fromEntries(OWN_WORDS.map(([name, attribute]) => [name, {attribute, default: en.runtime[attribute]}])),
            templateName: {attribute: "template", default: "default"},
            recordId: {attribute: "record-id", default: ""},
            collection: {default: ""},
            showRare: {attribute: "show-rare", type: Boolean, default: false},
            // 1, or 1/2 beside a table at 1/2: the record read a step larger
            // than the list it was opened from (owner, 2026-10-14).
            size: {default: "1"},
            // view | auto | edit | create: what the surface is placed to do
            // (owner, 2026-10-14). The person's rights narrow it.
            mode: {default: "auto"},
            // How the sections are laid out. A list beside the groups is right
            // for a settings screen with many of them; a row of tabs is right
            // for a record with a few, and is what the mockup drew first.
            sectionsAs: {attribute: "sections-as", default: "list", values: ["list", "tabs"]},
            panel: {type: Boolean, default: false},
            panelSize: {attribute: "panel-size", default: "2", values: ["1/2", "1", "2", "full"]},
            panelLabel: {attribute: "panel-label", default: ""},
            panelWidth: {attribute: "panel-width", default: ""},
            // The words of these four were changed since, their declared defaults were not.
            doneConfiguringText: {attribute: "done-configuring-text", default: "Done"},
            resetViewText: {attribute: "reset-view-text", default: "Reset"},
            unplacedTitle: {attribute: "unplaced-title", default: "Not placed"},
            unplacedHintText: {
                attribute: "unplaced-hint-text",
                default: "Fields this view does not show. Drag one into a group to place it, or drag a field here to take it out.",
            },
            sectionIcons: {attribute: "section-icons", default: ""},
            collectionLabel: {attribute: "collection-label", default: ""},
            collectionIcon: {attribute: "collection-icon", default: ""},
            favourite: {type: Boolean, default: false},
            // C305 (1)-(4): how the record is edited, whether it shows its
            // history, and whether a panel is a column beside the list.
            edit: {default: "group+quick", values: EDIT_MODES},
            history: {default: "auto", values: ["auto", "off"]},
            // modal="false" (view round 32, Larena msg-f515673090f542239edd):
            // a panel with no scrim that blocks nothing beside it.
            modal: {default: "auto", values: ["auto", "true", "false"]},
        };
    }

    constructor() {
        super();
        this.hostPort = null;
        // What the host last answered with, held for rendering only. Never written
        // to and never the source of a save: a save sends the fields the person
        // changed against the revision the host gave, and the host answers with
        // the object as it now is.
        this.record = null;
        this.sections = [];
        this.selectedSection = null;
        // Which name is being typed, while it is being typed. A rename is not
        // written until it is confirmed, so an area keeps its name while a
        // person is still deciding on another.
        this.renaming = null;
        // What the arrangement was when the mode was entered, and whether a
        // reset has been asked for and is waiting to be confirmed.
        this.arrangementEntered = null;
        this.resetAsked = false;
        this.epoch = 0;
        // The client key of the save being made (port 1.24.0, js/client-key.js):
        // the same values pressed again after a lost answer go with the same key,
        // and a press while the same save is on its way sends nothing.
        this.saveKeys = new SaveKeys();
        // Reading by group (port 1.15.0, capability group-load): the revision of
        // the record each group's fields were read at. A group read at another
        // revision than the record's now is read again the next time it is shown;
        // the record has one revision, never one per group.
        this.groupReads = new Map();
        this.groupsReading = new Set();
        // The record record.create answered whole, until its own read answers.
        this._madeRecord = null;
        // What record.create was sent, {id, values}, until the record it made is
        // read (sentValues).
        this._made = null;
        // Entries made while a create was on its way, held as an edit of the
        // record it made until that record's own read answers.
        this._carriedOver = false;
        // A group refused as unknown-group, by the revision it was refused at:
        // the arrangement is read again once for it, and an arrangement that
        // still names it does not make the panel ask again at that revision.
        this.groupsRefused = new Map();
        this.groupEpoch = 0;
        this.message = "";
        // Which group is open, and what has been changed in it. Only changed
        // fields are held: a save carries what was touched and nothing else, so it
        // cannot overwrite a field somebody else saved meanwhile.
        this.editing = null;
        this.changed = new Map();
        // Which entries a drawn control writes for: its field carries the number
        // (forEntries in the template), another one once they are let go of. What a
        // control says after that (a file or a colour chosen in a window of the
        // system's, a value on a timer) is of no record here and is written nowhere.
        this.entrySeat = 0;
        // Another record asked for: counted, and the record still drawn until its
        // answer is here (recordOnItsWay).
        this.recordTurn = 0;
        this._recordBefore = null;
        this.errors = new Map();
        // What is wrong with an entry a field control reports it cannot write
        // yet (inputErrors). The view's own, so a host's refusal does not
        // replace them; a save waits until they are put right.
        this.inputErrors = new Map();
        // The keys of inputErrors a field control reported itself (port 1.16.0:
        // a masked string that does not fill its mask, through the renderer
        // set's setFieldError). The control draws that message under itself, so
        // the panel holds the save for it and does not draw it a second time.
        this.controlErrors = new Set();
        // The keys of inputErrors a drawn field was asked for (_askFields).
        this.askedErrors = this._fieldAsking();
        this._lostTouched = (event) => this._touchLost(event.currentTarget);
        // The path of the text box typed in and not said of yet, and the field an answer
        // found it in, {seat, key, control} (_leaveTyped).
        this._typed = this._typing = null;
        this._onTyped = (event) => this._heardTyped(event);
        this.conflict = null;
        // A save the host will make only once confirmed (port 1.14.0): what it
        // said the save will do and the digest it issued for it, held until the
        // person confirms or goes back to editing. Nothing is written meanwhile,
        // and what was entered stays.
        this.confirmation = null;
        // The reason of the change being edited (C460, R-B; port 1.23.0): how
        // the record takes one (change_reason of the last answer that carried
        // the record), whether the person opened the field, what it holds and
        // what is wrong with it. Kept across a confirmation and a conflict, as
        // the entries are; cleared when a save applies or the edit is left.
        this.changeReason = null;
        this.reasonOpen = false;
        this.reasonText = "";
        this._reasonHeld = "";
        this.reasonError = "";
        // Candidate records for a reference field, per field: the page the host
        // last answered with and the search it was answered for. Held for
        // rendering only, and dropped when the search changes -- a page is not the
        // whole set, so keeping pages across searches would show stale matches.
        this.optionPages = new Map();
        this.optionSearches = new Map();
        // One counter per field, because every reference field in a group is read
        // at the same moment and a single counter kept only the last answer.
        this.optionEpochs = new Map();
        // Files in flight, per field, in the shape sf-file-upload reads. The host
        // stores them and reports what it reports; the component times nothing,
        // because a progress bar over a transfer it does not perform would be a
        // bar that lies.
        this.uploads = new Map();
        this._filesFailed = 0;
        // The save that waits for them, and who is told when one is settled.
        this._filesWait = null;
        this._filesTurns = [];
        this._pressedAs = null;
        // How the arrangement resolved and what this person may change about it,
        // as the host stated it. Absent means the view cannot be configured, and
        // no control that would lead there is drawn.
        this.view = null;
        this.configuring = false;
        // True while this component opened the not-placed bin for a drag, so it
        // can close it again and leave a bin the person opened alone.
        this._openedForDrag = false;
        this.viewTarget = "personal";
        // The layer being edited, as a working copy of what the host sent for it.
        // A layer carries only the entries it decides; the component edits that
        // and writes it back, rather than writing the whole resolved arrangement
        // into it -- a personal layer restating every entry would pin the view and
        // stop any later change to the shared layer from showing through.
        this.layerDraft = null;
        this.entryErrors = new Map();
        // One counter for the view writes, for the same reason the field options
        // have one each: an answer that arrives after the next write began is not
        // about the arrangement on screen.
        this.viewEpoch = 0;
        // Wide until something says otherwise: a first render that assumed a phone
        // would draw the narrow arrangement on a desktop for one frame.
        this.wide = true;
        this.wideMedia = null;
        // On a phone the sections are a list and a section is the next screen.
        // Null is the list; a key is that section's screen.
        this.phoneSection = null;
        // A short field edited in a window at its value (C305 (1)):
        // {section, group, key} while it is open. Its entry is held in
        // `changed` as a group's is, and saved as group.save with that one value.
        this.quick = null;
        // The field the last save wrote, marked for a moment (the saved colour).
        this.savedKeys = new Set();
        // The whole record opened from «⋯ → Изменить всё» (mode edit for a while).
        this.editAll = false;
        // A close (or a step to the next record) asked over unsaved entries
        // (C159 (6)): {kind: close|step, reason|direction} until answered.
        this.leaveAsk = null;
        // The way out taken while a save is on its way: {kind: close|step|
        // switch|quick|record, …}, gone on with once the save applies, forgotten when
        // it does not. The entries that save carries, as they were sent.
        this.leaving = null;
        this._leaveAt = 0;
        this._sentEntries = null;
        // «Изменить» of another group pressed over unsaved entries (view round
        // 32, item 4): {section, group, focus} of the group asked for, until the
        // person answers Save, Don't save or Cancel in the edited group.
        this.switchAsk = null;
        // The group to open once a save asked from that question applies (a
        // host's confirmation may stand between).
        this._switchAfterSave = null;
        // Where the focus goes after the question is drawn or answered:
        // "ask" (its Save), {group} (that group's «Изменить») or {save} (the
        // Save of that group, still edited after a save that did not apply).
        this._focusSwitchAfterRender = null;
        // The record's history (C305 (2)): open as a level of the panel, or in
        // the full screen's side column; its events as the port answered them.
        this.historyOpen = false;
        this.historyFeed = null;
        this.historyEpoch = 0;
        this.sideWide = false;
        this.sideMedia = null;
        // The group drawn by sf-form while it is edited: its fields and saved
        // value, kept for the edit so a render never resets the form.
        this.formEdit = null;
        this._focusFieldAfterRender = null;
    }

    // Declaring a prop does not create an accessor for it: `static get props()`
    // tells the template context and the manifest what the component takes, and
    // every component writes the getters it reads itself. Without these,
    // `this.recordId` and `this.collection` were undefined and both intents went
    // to the host with a null record, `this.showRare` was undefined so a rare
    // group never appeared, and `this.conflictText` was undefined so a conflict
    // with no message of its own said nothing at all. Found by the probe; the
    // same family as the raw-props work in the other Framework session, from the
    // other side of the same assumption.
    get recordId() {
        return this.getAttribute("record-id") || "";
    }

    // The record's collection: the attribute, else the record's own answer
    // (SB-16: a layer was saved with collection null though the record said
    // «orders», so the host could not tell whose layout it was).
    get collection() {
        return this.getAttribute("collection") || String(this.record?.collection ?? "");
    }

    // What a control holds that is no entry yet (a comma half typed, a currency
    // without its amount) is kept under this object, a new one for every seat.
    get entriesKey() {
        if (this._entriesKey?.seat !== this.entrySeat) this._entriesKey = {seat: this.entrySeat};
        return this._entriesKey;
    }

    // Asked where a control is drawn; the answer says whether its entries are still the card's.
    drawnFor() {
        const seat = this.entrySeat;
        return () => this.entrySeat === seat;
    }

    // Typing waits with the rest, but not in a record just made whose create was
    // answered with its number alone: the form on screen is its own.
    get entriesWait() {
        return this.recordOnItsWay && !this._carriedOver;
    }

    // Another record is asked for and the one before is still drawn: what it shows
    // is read and nothing of it is written, for the card names the other already.
    get recordOnItsWay() {
        return Boolean(this._recordBefore) && this.record === this._recordBefore;
    }

    // A create answered with its number alone gives no record to draw, and the
    // empty object still drawn called every value just sent missing. What was sent
    // is drawn over it until the record is read, also after a read that failed.
    // Drawn only: the record, its revision and what is unsaved know nothing of it.
    get sentValues() {
        return this._made && this._made.id === String(this.recordId ?? "") ? this._made.values : null;
    }

    asDrawn(field) {
        const key = String(field?.key ?? "");
        return this.sentValues?.has(key) ? {...field, value: this.sentValues.get(key)} : field;
    }

    // The value a field stays drawn with while its control holds a text that is no entry,
    // {control, value} by key: drawn with another, the control drops the text. The record's
    // value is all the same what an entry is compared with. For one set of entries.
    get standing() {
        if (!this._standing || this._standing.seat !== this.entrySeat) this._standing = {seat: this.entrySeat, fields: new Map()};
        return this._standing.fields;
    }

    standingValue(field) {
        const one = this.standing.get(String(field.key ?? ""));
        return one?.control.isConnected && !this._closed(field) ? one.value : field.value;
    }

    // Read only, or off or hidden by its condition: nothing is typed there any more.
    _closed(field) {
        return field.readonly === true || this.fieldDisabled(field)
            || Boolean(field.when) && !fieldConditions(field, this.fieldValues()).visible;
    }

    // Another value of the record may come: before it does.
    _keepStanding() {
        for (const [key, control] of this.askedErrors.held ?? []) if (control.isConnected && this.fieldAt(key)) this._stand(key, control);
    }

    // Another cell of the same rows is drawn in the rows that stand already.
    _stand(key, control) {
        const held = this.standing.get(key);
        this.standing.set(key, {control, value: held?.control.isConnected ? held.value : this.fieldValues().get(key)});
    }

    // The text put right to the value the field stood with: its control says no change, and
    // it is one where the record holds another by now.
    _settleStanding() {
        for (const [key, {control, value}] of this.standing) {
            if (this.askedErrors.has(key) || this._typing?.control === control || !control.isConnected || String(control.sfFormValue?.() ?? "") !== String(control.value ?? "")) continue;
            const field = this.fieldAt(key)?.field;
            if (field && !this._closed(field)) this.changeField(field, value ?? null);
        }
    }

    get showRare() {
        return this._rareDrawn || this.getBooleanAttr("show-rare", false);
    }

    get isEmptyRecord() {
        if (!this.record) return false;
        const sections = this.sections ?? [];
        if (!sections.length) return true;
        return !sections.some((section) => (section.groups ?? []).some(
            (group) => group.kind === "related" || (group.fields ?? []).length > 0));
    }

    // What the host allows on the record itself, as it allows it per row in a
    // data view. The component offers nothing the host did not name: a delete
    // the host would refuse is a control that exists to fail.
    // Fields the collection has that this view places in no group. They are not
    // hidden: hiding keeps a field where it is and dims it, while these are out
    // of the arrangement altogether, and only the arranging mode draws them.
    get unplaced() {
        const fields = this.record?.unplaced;
        return Array.isArray(fields) ? fields : [];
    }

    // Taking a field out of every group, and putting one back. A field out of
    // the arrangement is the layer saying its group is nothing, which is what
    // the port means by a null group.
    moveFieldToUnplaced(fieldKey, index, {save = true} = {}) {
        if (!this.configuring || !this.layerDraft) return false;
        // «Стадия» the admin locked stays shown (port 1.22.0 view.locked).
        if (this.lockedForMe(`fields.${String(fieldKey)}.hidden`)) return false;
        let moved = null;
        let fromGroup = null;
        for (const section of this.sections) {
            for (const group of section.groups ?? []) {
                const at = (group.fields ?? []).findIndex((field) => String(field.key) === String(fieldKey));
                if (at >= 0) {
                    fromGroup = group;
                    [moved] = group.fields.splice(at, 1);
                    break;
                }
            }
            if (moved) break;
        }
        if (!moved) return false;
        const into = this.record.unplaced ?? (this.record.unplaced = []);
        const at = Math.max(0, Math.min(Number.isInteger(index) ? index : into.length, into.length));
        into.splice(at, 0, moved);
        this._writeOrder(this.layerDraft.fields, into, {group: null});
        if (fromGroup) this._writeOrder(this.layerDraft.fields, fromGroup.fields ?? [], {group: String(fromGroup.key)});
        this.requestComponentUpdate("view-move");
        return save ? this.saveView() : true;
    }

    get recordActions() {
        const actions = this.record?.actions;
        return Array.isArray(actions) ? actions.map((action) => String(action)) : [];
    }

    // Deleting is the host's, including whether to ask first. The component says
    // it was asked for and closes when the host says it is done; a host that
    // refuses sends its reason and the panel stays open with it on screen.
    //
    // Since port 1.23.0 the host may ask first (refused confirm_required with
    // `confirm`): the card asks in the C39 question window, the reason field
    // in it (owner decision C460), and raises the delete again with the
    // digest and the reason. A record that requires a reason asks in the
    // same window before anything is sent.
    async deleteRecord() {
        if (this.recordOnItsWay || this.mode === "view" || this.mode === "create" || !this.recordActions.includes("record.delete")) return false;
        if (this.reasonRequired) return this._askDelete({summary: "", digest: null, reason: null});
        const answer = await this._raiseDelete({});
        if (!answer) return false;
        const confirm = answer.answer === "refused" && answer.reason === "confirm_required" ? answer.confirm : null;
        if (confirm && typeof confirm.digest === "string" && confirm.digest) {
            return this._askDelete({summary: String(confirm.summary || answer.message || ""), digest: confirm.digest, reason: confirm.reason ?? null});
        }
        return this._deleteAnswered(answer);
    }

    async _raiseDelete({reason = "", confirm = null}) {
        // One write at a time, as a save (the busy guard): «Удалить» pressed
        // twice asked the host twice.
        if (this.saveKeys.pending() || this.recordOnItsWay) return null;
        const turn = this.recordTurn;
        const asked = {record_id: this.recordId || null, collection: this.collection || null, revision: this.record?.revision ?? null};
        const answer = await this._raiseSave("record.delete", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            revision: this.record?.revision ?? null,
            ...(reason ? {reason} : {}),
            ...(confirm ? {confirm} : {}),
        });
        // Vocabulary §5 delete; sf-property-view-delete-record follows once (aliases.json).
        this.sfEmit("delete", {...asked, answer: answer?.answer ?? null});
        // Another record stands in the card by now: the answer is not its own.
        return turn === this.recordTurn && (this.recordId || null) === asked.record_id ? answer : null;
    }

    _deleteAnswered(answer) {
        if (!answer) return false;
        if (answer.answer === "applied") {
            this.closePanel("deleted");
            return true;
        }
        // The person said no to the host's question: nothing to report.
        if (this._cancelled(answer)) {
            this._setState("ready");
            return false;
        }
        // Given with the state: _setState writes the line, and the words set
        // before it were wiped at once, so no delete ever said why.
        this._setState("ready", this._hostWords(answer) || pageText(PROPERTY_VIEW_TEXT, "deleteFailedText", this));
        this.requestComponentUpdate("delete-refused");
        return false;
    }

    // The C39 question window of a delete (owner decision C460, study
    // 2026-12-04 §8): sf-modal size="question" with sf-confirm
    // appearance="window", «Удалить запись «…»?» its heading, the host's
    // words on the plate, the reason field in the options, the red
    // «Удалить» first and the focus on «Отмена». A press holds the window
    // (pending, the field read-only) until the host answers: applied closes
    // it and the card; a refusal for the reason keeps it with the host's
    // words under the field; a new confirmation is asked in the same window.
    async _askDelete({summary = "", digest = null, reason = null}) {
        // The question is about this record: with another one in the card it closes,
        // and its «Удалить» deletes nothing.
        const turn = this.recordTurn;
        const registry = globalThis.customElements;
        const missing = ["sf-modal", "sf-confirm", "sf-input-textarea"].filter((tag) => !registry?.get?.(tag));
        if (missing.length && typeof globalThis.SF?.Loader?.ensure === "function") {
            await Promise.resolve(globalThis.SF.Loader.ensure(missing, {timeout: 10000})).catch(() => null);
        }
        if (turn !== this.recordTurn) return false;
        if (!registry?.get?.("sf-modal") || !registry?.get?.("sf-confirm")) {
            this.message = this.viewDeniedText;
            this.requestComponentUpdate("delete-refused");
            return false;
        }
        const word = (key) => pageText(PROPERTY_VIEW_TEXT, key, this);
        const record = String(this.panelLabel || this._recordName(this.record) || this.recordId || "");
        let rule = reason && reason.offered === true ? {...reason} : (this.reasonOffered ? (this.changeReason ?? {required: false}) : null);
        let current = digest;
        const question = word("deleteQuestionText").replace("{record}", record);
        const modal = document.createElement("sf-modal");
        modal.setAttribute("heading", question);
        modal.setAttribute("size", "question");
        modal.className = "sf-property-view-delete-window";
        const lang = this.closest("[lang]")?.getAttribute("lang");
        if (lang) modal.setAttribute("lang", lang);
        const dir = this.closest("[dir]")?.getAttribute("dir");
        if (dir) modal.setAttribute("dir", dir);
        const ask = document.createElement("sf-confirm");
        ask.slot = "content";
        ask.setAttribute("appearance", "window");
        ask.setAttribute("status", "danger");
        ask.setAttribute("question", question);
        ask.setAttribute("confirm-id", `delete-${this.recordId ?? ""}`);
        ask.setAttribute("accept-text", word("deleteText"));
        const description = document.createElement("p");
        description.slot = "description";
        const describe = (text) => {
            description.textContent = text;
            if (text && !description.isConnected) ask.prepend(description);
            if (!text) description.remove();
        };
        describe(summary);
        let input = null;
        let inputLimit = REASON_LIMIT;
        const drawField = () => {
            if (!rule) {
                input?.parentElement?.remove();
                input = null;
                return;
            }
            if (!input) {
                const options = document.createElement("div");
                options.slot = "options";
                input = document.createElement("sf-input-textarea");
                input.dataset.reason = "delete";
                input.setAttribute("name", "reason");
                input.addEventListener("input", () => {
                    input.removeAttribute("invalid");
                    input.removeAttribute("error-message");
                });
                options.append(input);
                ask.append(options);
            }
            input.setAttribute("label", word("reasonText"));
            input.setAttribute("hint", typeof rule.hint === "string" && rule.hint.trim() ? rule.hint : word("reasonHintText"));
            const limit = Number.isInteger(Number(rule.max_length)) && rule.max_length >= 1 && rule.max_length <= REASON_LIMIT ? Number(rule.max_length) : REASON_LIMIT;
            input.setAttribute("maxlength", String(limit));
            input.toggleAttribute("required", rule.required === true);
            inputLimit = limit;
        };
        drawField();
        modal.append(ask);
        document.body.append(modal);
        this._deleteWindow = modal;
        const fieldError = (message) => {
            if (!input) return;
            input.setAttribute("error-message", message);
            input.setAttribute("invalid", "");
            requestAnimationFrame(() => (input.querySelector("textarea") ?? input).focus?.());
        };
        const reasonOf = () => String(input?.value ?? "").replace(/\r\n?/gu, "\n").replace(REASON_CONTROLS, "").trim();
        return new Promise((resolve) => {
            let settled = false;
            const finish = (deleted) => {
                if (settled) return;
                settled = true;
                setTimeout(() => modal.remove(), 400);
                resolve(deleted);
                if (deleted) this.closePanel("deleted");
            };
            modal.addEventListener("sf-modal-closed", () => finish(false));
            ask.addEventListener("sf-confirm-answer", async (event) => {
                if (event.target !== ask) return;
                if (!event.detail?.accepted) return;
                if (turn !== this.recordTurn) {
                    event.preventDefault();
                    modal.close?.();
                    finish(false);
                    return;
                }
                const text = reasonOf();
                if (input && text.length > inputLimit) {
                    event.preventDefault();
                    fieldError(word("reasonTooLongText").replace("{n}", String(inputLimit)));
                    return;
                }
                if (input && rule?.required === true && !text) {
                    event.preventDefault();
                    fieldError(word("reasonDeleteRequiredText"));
                    return;
                }
                input?.setAttribute("readonly", "");
                const answer = await this._raiseDelete({reason: input ? text : "", confirm: current});
                input?.removeAttribute("readonly");
                if (!answer) {
                    ask.state = "open";
                    return;
                }
                if (answer.answer === "applied") {
                    ask.state = "accepted";
                    modal.close?.();
                    finish(true);
                    return;
                }
                const again = answer.answer === "refused" && answer.reason === "confirm_required" ? answer.confirm : null;
                if (again && typeof again.digest === "string" && again.digest) {
                    // Something moved: the person confirms what will happen now.
                    current = again.digest;
                    describe(String(again.summary || answer.message || ""));
                    if (again.reason?.offered === true) rule = {...again.reason};
                    drawField();
                    ask.state = "open";
                    return;
                }
                if (answer.answer === "refused" && ["reason_required", "reason_invalid"].includes(answer.reason)) {
                    if (!input) {
                        rule = {required: answer.reason === "reason_required"};
                        drawField();
                    }
                    ask.state = "open";
                    fieldError(answer.message || word(answer.reason === "reason_required" ? "reasonDeleteRequiredText" : "reasonInvalidText"));
                    return;
                }
                ask.state = "declined";
                modal.close?.();
                finish(false);
                this._deleteAnswered(answer);
            });
            requestAnimationFrame(() => (turn === this.recordTurn ? modal.open?.() : finish(false)));
        });
    }

    // The default depends on the place (C386, view round 5 LV-10): in a side
    // panel the sections are a list on the left, on a page (the work area)
    // tabs on top. A written sections-as always wins.
    get sectionsAs() {
        return this.getEnumAttr("sections-as", ["list", "tabs"], this.panel ? "list" : "tabs");
    }

    // A side panel with its sections on the left is wider by the section
    // list, so the fields keep the width panel-size gives (C386, LV-11): the
    // step's width, the list's column and the rail's gap. The drawer clamps it
    // to the viewport; below 48rem the panel is the whole screen and the
    // sections a list screen, so every wide window holds it (the widest, step
    // 2: 64 text steps (32rem at normal density) + 12rem + a gutter, 45rem).
    get panelWidened() {
        if (!this.panel || !this.wide || this.drawerStep === "full" || this.sectionsAs !== "list") return false;
        // Before the record comes its sections are not known: the panel is
        // drawn wide from its first frame, so a sectioned record does not
        // widen it under the person (first paint gate); a record of one
        // section takes the step's width when it comes.
        if (!this.sectionColumnFits) return false;
        if (!this.record) return true;
        return (this.sections?.length ?? 0) > 1 || this.configuring;
    }

    // Whether a column of sections is drawn as the vertical list (VR11-1): the
    // one place that decides it, read by panelWidened and sectionsLayout, so
    // the card never reserves a column the tabs fold out of. A panel below the
    // whole screen: only with an sf-tabs that can be told not to fold, and
    // only while the widened panel stays within 60 percent of the window. The
    // whole screen and a card in place: unless the drawn tabs folded there
    // (_columnFolded, the window width they folded at; read after each render).
    // Owner decision C399 (view round 13): a card docked beside the list
    // keeps the column only while the list itself keeps 48rem beside the
    // widened card; else its sections are tabs on top and the list keeps its
    // width. A card over the list (an overlay) and the whole screen always
    // keep the column. It replaces the share of the window (60 percent) of
    // VR11-1. The vertical list in a panel still waits for sf-tabs that can
    // be told not to fold (GB16): until then a panel draws tabs.
    get sectionColumnFits() {
        if (this.panel && this.drawerStep !== "full") {
            if (!tabsHoldColumn()) return false;
            if (!this._docksBesideList()) return true;
            const width = this._widenedPanelWidth();
            const host = globalThis.document?.querySelector?.("[data-sf-drawer-dock-host]");
            const room = host?.getBoundingClientRect?.().width || globalThis.innerWidth || 0;
            return !(width > 0 && room > 0 && room - width < this._listLeast());
        }
        return !(this._columnFolded && (globalThis.innerWidth || 0) <= this._columnFolded);
    }

    // Whether the panel stands as a column beside the list (C305 (4)): docked,
    // and the window as wide as the drawer docks at.
    _docksBesideList() {
        if (!this.docked) return false;
        return globalThis.matchMedia?.(`(min-width: ${DOCK_BREAKPOINT})`)?.matches ?? false;
    }

    // Whether a docked card would stand beside the list here (sf-view asks
    // before it opens one, RV4-3): a panel, docked by its settings, the window
    // as wide as the drawer docks at. The over mark is not read.
    docksBesideList() {
        if (!this.panel || this.getAttribute("modal") === "true" || this.drawerStep === "full") return false;
        return globalThis.matchMedia?.(`(min-width: ${DOCK_BREAKPOINT})`)?.matches ?? false;
    }

    // The width in px the card takes beside the list when docked (its step of
    // the text measure, C396), for sf-view's choice above.
    dockWidth() {
        const doc = globalThis.document;
        if (!doc?.body) return 0;
        const probe = doc.createElement("div");
        probe.setAttribute("aria-hidden", "true");
        probe.style.cssText = `position: absolute; visibility: hidden; pointer-events: none; inset-block-start: 0; inset-inline-start: 0; inline-size: ${panelMeasure(this.drawerStep)};`;
        doc.body.append(probe);
        const value = probe.getBoundingClientRect().width;
        probe.remove();
        return value;
    }

    // The least width the list keeps beside a docked card (C399): 48rem.
    _listLeast() {
        const size = Number.parseFloat(globalThis.getComputedStyle?.(globalThis.document?.documentElement ?? {})?.fontSize ?? "") || 16;
        return 48 * size;
    }

    // The widened panel's width in px (step + the column + a gutter), measured
    // once per window width and density: the step is a text measure, so it
    // moves with the body text size.
    _widenedPanelWidth() {
        const doc = globalThis.document;
        if (!doc?.body) return 0;
        const key = `${globalThis.innerWidth}|${this.drawerStep}|${doc.documentElement.getAttribute("data-sf-density") ?? ""}`;
        if (this._widenedWidth?.key === key) return this._widenedWidth.value;
        const probe = doc.createElement("div");
        probe.setAttribute("aria-hidden", "true");
        probe.style.cssText = `position: absolute; visibility: hidden; pointer-events: none; inset-block-start: 0; inset-inline-start: 0; inline-size: calc(${panelMeasure(this.drawerStep)} + ${SECTIONS_WIDTH} + var(--sf-drawer-gutter, var(--sf-space-1)));`;
        doc.body.append(probe);
        const value = probe.getBoundingClientRect().width;
        probe.remove();
        this._widenedWidth = {key, value};
        return value;
    }

    // After a render (VR11-1): a column whose vertical tabs drew the folded
    // row is laid as tabs on top instead, until the window is wider than where
    // they folded. Only where the column is not decided before drawing (the
    // whole screen, a card in place).
    _checkSectionColumn() {
        if (this.sectionsLayout !== "column" || this.configuring) return;
        const root = this.panel ? this.panelContent?.() : this;
        const tabs = root?.querySelector?.(".sf-property-view-sections sf-tabs");
        if (!tabs) return;
        // The tabs fold later too (their place narrows): every render of theirs is read.
        this._watchedColumnTabs ??= new WeakSet();
        if (!this._watchedColumnTabs.has(tabs)) {
            this._watchedColumnTabs.add(tabs);
            tabs.onAfterRender?.(() => requestAnimationFrame(() => this._checkSectionColumn()), {once: false, immediate: false});
        }
        const list = tabs.querySelector("[role=tablist]");
        if (!list || list.getAttribute("aria-orientation") === "vertical") return;
        this._columnFolded = globalThis.innerWidth || 1;
        this._leaveDrawn();
        this.requestComponentUpdate("section-column");
    }

    // Whether the rail left the fields under 20rem the last time it was drawn
    // at this window width, step and density (C403): then the panel is the
    // list of sections instead. Measured after a render (_checkRail).
    _railShort() {
        return Boolean(this._railShortAt && this._railShortAt === this._railKey());
    }

    _railKey() {
        return `${globalThis.innerWidth || 0}|${this.drawerStep}|${globalThis.document?.documentElement?.getAttribute?.("data-sf-density") ?? ""}`;
    }

    // After a render with the rail: the room it left the fields, against 20rem.
    _checkRail() {
        if (this.sectionsLayout !== "rail") return;
        const root = this.panelContent?.();
        // The fields' column beside the rail (the frame that scrolls them).
        const body = root?.querySelector?.(".sf-property-view-frame");
        const rail = root?.querySelector?.(".sf-property-view-sections");
        if (!body || !rail) return;
        const width = body.getBoundingClientRect().width;
        if (!(width > 0)) return;
        const size = Number.parseFloat(globalThis.getComputedStyle?.(globalThis.document?.documentElement ?? {})?.fontSize ?? "") || 16;
        if (width >= 20 * size - 0.5) return;
        this._railShortAt = this._railKey();
        this._leaveDrawn();
        this.requestComponentUpdate("section-rail");
    }

    // The window grew past where the column's tabs folded: the column is tried again.
    _onColumnResize() {
        // A new width tries the rail again (C403).
        if (this._railShortAt && this._railShortAt !== this._railKey()) {
            this._railShortAt = null;
            this._leaveDrawn();
            this.requestComponentUpdate("section-rail");
        }
        if (!this._columnFolded || (globalThis.innerWidth || 0) <= this._columnFolded) return;
        this._columnFolded = 0;
        this._leaveDrawn();
        this.requestComponentUpdate("section-column");
    }

    // The drawer's width: the step's text measure (C396), and with the
    // section list beside the groups that list's column and the rail's gap.
    // A whole-screen step keeps the drawer's own 100vi.
    get panelWidthStyle() {
        if (!this.panel || !this.wide || this.drawerStep === "full") return "";
        const step = panelMeasure(this.drawerStep);
        if (!this.panelWidened) return ` --sf-drawer-width: ${step};`;
        return ` --sf-drawer-width: calc(${step} + ${SECTIONS_WIDTH} + var(--sf-drawer-gutter, var(--sf-space-1)));`;
    }

    // A panel is a drawer over the page; `full` (the record as the page,
    // stand 24's record panel) draws it in place instead.
    get panel() {
        return this.getBooleanAttr("panel", false) && !this.full;
    }

    get full() {
        return this.getBooleanAttr("full", false);
    }

    // The record is the page (VL-85, View round 20 r2, DEV decision
    // 2026-11-27): not a panel, and no other component above it. Only then
    // does it draw its own grey ground under its white groups. A card inside
    // another component -- a chat message's answer, an editor's block --
    // stays as that component draws it: the ground there doubled the host's
    // own and grew a chat card by 32 px. The walk crosses shadow roots, so a
    // card in a component's shadow tree is that component's too.
    get standsOnPage() {
        if (this.panel) return false;
        let node = this.parentNode;
        while (node) {
            if (node.nodeType === 11) {
                node = node.host ?? null;
                continue;
            }
            if (node.nodeType === 1 && node.localName.includes("-")) return false;
            node = node.parentNode;
        }
        return true;
    }

    set full(value) {
        this.toggleAttribute("full", Boolean(value));
    }

    // A panel shows while its element is not hidden and not closed by `open`
    // (simai/ui-pro#4; standard 1.3.8 §7.2.2, §19): a page or an assembly
    // closes it by `hidden` or open=false and brings it back by the same.
    get panelOpen() {
        return this.panel && !this.hidden && this.getAttribute("open") !== "false";
    }

    // The drawer opens and closes with it and takes the panel on and off the
    // layer stack; there is nothing to register here.
    syncPanelOpen() {
        // The host closed it itself: nothing waits to be left.
        if (!this.panelOpen) this.leaving = null;
        if (this.panel && !this.panelOpen) this._reasonHeld = "";
        this.requestComponentUpdate("panel-open");
    }

    // ---------- the manifest's values (§4) ----------

    get revision() {
        return this.record?.revision === undefined || this.record?.revision === null ? "" : String(this.record.revision);
    }

    get section() {
        return this.selectedSection ?? "";
    }

    // The step the drawer is drawn at (C289 (2)): panel-size when it names a
    // step; else the step nearest the width a former `panel-width` asked for.
    // Not a getter named panelSize: the declared property of that name is the
    // attribute's own accessor and wins over a getter, so a panel-width alone
    // was drawn at the default step 1.
    get drawerStep() {
        const size = this.getAttribute("panel-size");
        if (["1/2", "1", "2", "full"].includes(size)) return size;
        const width = this.panelWidth;
        return width ? nearestPanelStep(width) : "2";
    }

    // How the sections are laid out (C289 (1), (5); R250; C386): a panel on
    // a phone is the list of sections, each opening as a level with «←»; a
    // panel on the whole screen keeps a column on the left; a narrower panel
    // keeps sections-as (a list by default, the panel widened for it, or a
    // line of tabs under its head, what does not fit in «Ещё (n)»). In place
    // (not a panel) a wide page keeps `sections-as` (tabs by default).
    get sectionsLayout() {
        if (!this.wide) return "phone";
        // Arranging on the whole screen keeps the rail of sections beside the
        // groups, each its own scroller. A narrower panel (44, 52 or 64 text steps,
        // less its gutters) cannot hold a rail and fields of 20rem beside it:
        // the rail left the fields 212 px at 30rem and 116 px at 24rem (view
        // round 5, LV-3). There it arranges stacked, as tabs do (C311 (4)):
        // the picker, «Вкладки» (dragged as before), then the fields.
        if (this.panel) {
            if (this.drawerStep === "full") return this.configuring || this.sectionColumnFits ? "column" : "tabs";
            if (this.configuring) return "tabs";
            if (this.sectionsAs !== "list") return "tabs";
            if (this.panelWidened) return "column";
            // Owner decision C403 (view round 14): where the column does not
            // fit (C399: beside the list it would leave the list under 48rem;
            // and every side panel until sf-tabs can be told not to fold), the
            // sections are a narrow rail of icons and names at the left, as
            // wide as the longest name (at most 10rem); where the rail would
            // leave the fields under 20rem the panel is the list of sections,
            // each opening as a level with «←», as on the phone (C386). No
            // tabs on top in a side panel any more (the interim of C399).
            return this._railShort() ? "level" : "rail";
        }
        // C456: a record page read as the feed keeps its column on the left
        // as the table of contents, unless the page wrote sections-as="tabs"
        // (the pinned section line then stands under the head instead).
        const tabs = this.sectionsAs === "tabs" && !(this.sectionsFeed && !this.hasAttribute("sections-as"));
        if (tabs || !this.sectionColumnFits) return "tabs";
        return "column";
    }

    // ---------- the sections feed (C456) ----------

    // The person's choice for this width class, or auto: SF.Preferences
    // `sf-view-properties/<collection>` {v: 1, sections: {wide, phone}}. A
    // store that throws keeps auto.
    get sectionsViewChoice() {
        let value = null;
        try {
            value = preferences()?.read?.(this._sectionsViewKey())?.sections?.[this.wide ? "wide" : "phone"] ?? null;
        } catch {
            value = null;
        }
        value ??= this._sectionsViewHeld?.[this.wide ? "wide" : "phone"] ?? null;
        return SECTIONS_VIEWS.includes(value) ? value : "auto";
    }

    _sectionsViewKey() {
        return `sf-view-properties/${this.collection || "record"}`;
    }

    // RC: ⋯ → «Разделы». The place stays: the section in view (or shown)
    // is the one the other way of reading opens on, and nothing typed is
    // lost -- the edits are the card's own (changed, formEdit), not the DOM's.
    setSectionsView(value) {
        const choice = SECTIONS_VIEWS.includes(value) ? value : "auto";
        const key = this._sectionsViewKey();
        this._leaveFields();
        // Held on the element too, for a store that refuses.
        this._sectionsViewHeld = {...(this._sectionsViewHeld ?? {}), [this.wide ? "wide" : "phone"]: choice};
        try {
            const stored = preferences()?.read?.(key) ?? {};
            const sections = {...(stored.sections ?? {}), [this.wide ? "wide" : "phone"]: choice};
            preferences()?.write?.(key, {...stored, v: 1, sections});
        } catch {
            // A store that refuses: the choice lasts while the page does.
        }
        this._keepFormEntries();
        const at = this.selectedSection;
        this.phoneSection = null;
        this.requestComponentUpdate("sections-view");
        if (this.sectionsFeed && at) this.whenRendered?.(() => requestAnimationFrame(() => this._scrollToSection(at, {smooth: false})), {next: true});
        this._readShownGroups("started");
        return this;
    }

    // Whether the sections are read as one feed now.
    get sectionsFeed() {
        if (this.configuring || this.historyOpen) return false;
        const count = this.visible(this.sections ?? []).length;
        if (count < 2) return false;
        const choice = this.sectionsViewChoice;
        if (choice === "feed") return true;
        if (choice === "single") return false;
        // A host that writes sections-as keeps the way it asked for (no host
        // changes its look by an update: tabs, the column, the rail stay what
        // it wrote; ⋯ offers «Разделы» on the records left to auto).
        if (this.hasAttribute?.("sections-as")) return false;
        return !this.wide || count <= FEED_MOST;
    }

    // The scroller the feed moves in: the panel's frame beside a rail, the
    // panel's scroll area, else the nearest box that scrolls (the record
    // itself on a page that gives it a height, else the page).
    _feedScroller() {
        const root = this.panel ? this.panelContent?.() : this;
        if (!root) return null;
        if (this.panel) {
            return root.querySelector?.(".sf-property-view-panel--railed .sf-property-view-frame")
                ?? root.querySelector?.(".sf-property-view-scroll") ?? null;
        }
        for (let node = this; node && node.nodeType === 1; node = node.parentElement) {
            const style = globalThis.getComputedStyle?.(node);
            if (style && /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
        }
        return globalThis.document?.scrollingElement ?? null;
    }

    _feedHeadings() {
        const root = this.panel ? this.panelContent?.() : this;
        return [...(root?.querySelectorAll?.("[data-feed-section]") ?? [])];
    }

    // The line a section's heading reaches when it is the current one: the
    // scroller's top, under the pinned section line where there is one.
    _feedLine(scroller) {
        const page = scroller === globalThis.document?.scrollingElement;
        const top = page ? 0 : scroller.getBoundingClientRect().top;
        const root = this.panel ? this.panelContent?.() : this;
        const bar = root?.querySelector?.(".sf-property-view-feed-bar");
        const under = bar ? Math.max(top, bar.getBoundingClientRect().bottom) : top;
        return under;
    }

    // Scroll-spy: the current section is the last whose heading has reached
    // the line; at the scroller's end, the last one.
    _spyFeed() {
        if (!this.sectionsFeed || this._feedJumping) return;
        // While the card lands on the section it opened on, a scroll is the
        // browser's (its scroll restored late, WebKit) or the card's own (the
        // related lists drawing their rows): the section is brought back to
        // the line and no turn is said (1.39.1, desk R1).
        if (this._feedLanding) {
            this._holdFeedLanding();
            return;
        }
        const scroller = this._feedScroller();
        const headings = this._feedHeadings();
        if (!scroller || !headings.length) return;
        const page = scroller === globalThis.document?.scrollingElement;
        const at = page ? globalThis.scrollY : scroller.scrollTop;
        // A section chosen in the column or the jump list stays chosen while
        // the feed rests where the jump left it -- a short record cannot bring
        // a late heading to the line -- and the spy takes over once it moves.
        if (this._feedHeld && Math.abs(at - this._feedHeld.at) <= 2) return;
        this._feedHeld = null;
        const key = this._feedCurrent();
        if (!key || key === this.selectedSection) return;
        const previous = this.selectedSection;
        this.selectedSection = key;
        this._writeSectionAddress(key);
        this.requestComponentUpdate("section-spy");
        this._sectionChanged(previous);
    }

    // The scroller is watched while the feed is drawn (after every render).
    _watchFeed() {
        const scroller = this.sectionsFeed ? this._feedScroller() : null;
        const target = scroller === globalThis.document?.scrollingElement ? globalThis : scroller;
        if (this._feedWatched === target) return;
        this._feedWatched?.removeEventListener?.("scroll", this._onFeedScroll);
        this._feedWatched = target ?? null;
        if (!target) return;
        this._onFeedScroll ??= () => {
            if (this._feedFrame) return;
            this._feedFrame = requestAnimationFrame(() => {
                this._feedFrame = 0;
                this._spyFeed();
            });
        };
        target.addEventListener("scroll", this._onFeedScroll, {passive: true});
    }

    // The feed opens on a section: the one the host asked for (attribute
    // section), the one the address names, else none (the first, or where
    // the browser restores the page). The heading is brought to the line and
    // kept there while the feed grows under it (the related lists draw their
    // rows after the card is ready, so the first scroll could not reach it)
    // and while the browser restores its own scroll position (WebKit does so
    // about half a second after the card is ready). None of those scrolls is
    // the person's turn: no sf-view-properties-section is raised for them.
    // The landing ends when the person acts (a wheel, a touch, a key, a
    // press), once the feed has stood still LANDING_QUIET after the page
    // loaded and its related lists answered, or at LANDING_MOST.
    _landFeed(key) {
        this._endFeedLanding();
        if (!this.sectionsFeed) return;
        const landing = {key: key ? String(key) : null, timer: 0, observer: null, acts: null};
        this._feedLanding = landing;
        const end = () => this._endFeedLanding();
        const options = {capture: true, passive: true};
        for (const type of LANDING_ACTS) globalThis.addEventListener?.(type, end, options);
        landing.acts = () => {
            for (const type of LANDING_ACTS) globalThis.removeEventListener?.(type, end, options);
        };
        landing.most = setTimeout(end, LANDING_MOST);
        const root = this.panel ? this.panelContent?.() : this;
        const feed = root?.querySelector?.(".sf-property-view-feed");
        if (feed && globalThis.ResizeObserver) {
            landing.observer = new ResizeObserver(() => this._holdFeedLanding());
            landing.observer.observe(feed);
        }
        if (globalThis.document?.readyState !== "complete") {
            landing.loaded = () => this._holdFeedLanding();
            globalThis.addEventListener?.("load", landing.loaded, {once: true});
        }
        this._holdFeedLanding();
    }

    // The feed moved or grew while landing: the section goes back to the
    // line (when one was asked for), or the spy's section is taken quietly
    // (when none was: the browser restored the place the person left), and
    // the quiet wait starts again. With none asked for, the spy is read on
    // every hold, not only on a scroll (1.39.2, desk R1-a): Firefox restores
    // a panel's scroll while the feed is still short, at its end, so the
    // spy said the last section; the related lists then grow under it
    // without a scroll, and the section at the line is another one.
    _holdFeedLanding() {
        const landing = this._feedLanding;
        if (!landing) return;
        if (!this.isConnected || !this.sectionsFeed) {
            this._endFeedLanding();
            return;
        }
        clearTimeout(landing.timer);
        if (landing.key) {
            const scroller = this._feedScroller();
            const heading = this._feedHeadings().find((node) => node.getAttribute("data-feed-section") === landing.key);
            if (this.selectedSection !== landing.key) {
                this.selectedSection = landing.key;
                this.requestComponentUpdate("section-landing");
            }
            // Straight there, without the press's settling (_scrollToSection
            // waits up to 3 s for a scroll that cannot happen yet, while the
            // feed is still too short to reach the section).
            if (scroller && heading && !this._feedJumping) {
                const first = heading === this._feedHeadings()[0];
                const page = scroller === globalThis.document?.scrollingElement;
                const at = page ? globalThis.scrollY : scroller.scrollTop;
                const most = page
                    ? globalThis.document.documentElement.scrollHeight - globalThis.innerHeight
                    : scroller.scrollHeight - scroller.clientHeight;
                const top = Math.min(Math.max(0, most), first ? 0 : Math.max(0, at + heading.getBoundingClientRect().top - this._feedLine(scroller)));
                if (Math.abs(top - at) > 2) (page ? globalThis : scroller).scrollTo?.({top, behavior: "instant"});
            }
        } else {
            this._takeFeedSpyQuietly();
        }
        landing.timer = setTimeout(() => {
            if (globalThis.document?.readyState !== "complete" || this._feedJumping || !this._feedListsAnswered()) {
                this._holdFeedLanding();
                return;
            }
            // The feed stood still: with none asked for, the section at the
            // line is read once more before the spy takes over (quietly).
            if (!landing.key) this._takeFeedSpyQuietly();
            this._endFeedLanding();
        }, LANDING_QUIET);
    }

    // The spy's section, taken without the event: nobody turned to it.
    _takeFeedSpyQuietly() {
        const key = this._feedCurrent();
        if (!key || key === this.selectedSection) return;
        this.selectedSection = key;
        this._writeSectionAddress(key);
        this.requestComponentUpdate("section-spy");
    }

    // Whether every related list the feed draws has its answer (an sf-view
    // still loading, or not yet upgraded, grows the feed when its rows and
    // its foot come). WebKit has no scroll anchoring: a list above the
    // section that grows after the landing ended pushed the section down.
    _feedListsAnswered() {
        const root = this.panel ? this.panelContent?.() : this;
        const lists = [...(root?.querySelectorAll?.(".sf-property-view-feed sf-view") ?? [])];
        return lists.every((list) => {
            const state = list.getAttribute("data-state");
            return Boolean(state) && state !== "loading";
        });
    }

    _endFeedLanding() {
        const landing = this._feedLanding;
        if (!landing) return;
        this._feedLanding = null;
        clearTimeout(landing.timer);
        clearTimeout(landing.most);
        landing.observer?.disconnect();
        landing.acts?.();
        if (landing.loaded) globalThis.removeEventListener?.("load", landing.loaded);
        // Where the landing left the feed is where it rests: the spy takes
        // over once it moves from there.
        const scroller = landing.key ? this._feedScroller() : null;
        if (scroller) {
            const page = scroller === globalThis.document?.scrollingElement;
            this._feedHeld = {key: landing.key, at: page ? globalThis.scrollY : scroller.scrollTop};
        }
    }

    // The section whose heading has reached the line (the spy's reading).
    _feedCurrent() {
        const scroller = this._feedScroller();
        const headings = this._feedHeadings();
        if (!scroller || !headings.length) return null;
        const page = scroller === globalThis.document?.scrollingElement;
        const line = this._feedLine(scroller) + 2;
        let current = headings[0];
        for (const heading of headings) {
            if (heading.getBoundingClientRect().top <= line) current = heading;
        }
        const end = page
            ? globalThis.innerHeight + globalThis.scrollY >= scroller.scrollHeight - 2
            : scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
        if (end && scroller.scrollTop > 0) current = headings[headings.length - 1];
        return current?.getAttribute("data-feed-section") ?? null;
    }

    // A press in the column or the jump list: the section's heading comes to
    // the line; the spy waits until the scroll ends.
    _scrollToSection(key, {smooth = true} = {}) {
        const scroller = this._feedScroller();
        const heading = this._feedHeadings().find((node) => node.getAttribute("data-feed-section") === String(key));
        if (!scroller || !heading) return false;
        const page = scroller === globalThis.document?.scrollingElement;
        const delta = heading.getBoundingClientRect().top - this._feedLine(scroller);
        const first = heading === this._feedHeadings()[0];
        const top = first ? 0 : Math.max(0, (page ? globalThis.scrollY : scroller.scrollTop) + delta);
        const reduce = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        const behavior = smooth && !reduce ? "smooth" : "instant";
        this._feedJumping = true;
        clearTimeout(this._feedJumpTimer);
        // The pinned line sticks only once the record moves under it, so the
        // line it draws at rest is lower than the one it holds: after the
        // scroll the heading is measured again and set on the line exactly.
        let settled = false;
        const done = () => {
            if (settled) return;
            settled = true;
            clearTimeout(this._feedJumpTimer);
            const rest = first ? 0 : heading.getBoundingClientRect().top - this._feedLine(scroller);
            // "instant": a page whose CSS scrolls smoothly would animate "auto"
            // and the spy would read the frames in between.
            if (Math.abs(rest) > 1) (page ? globalThis : scroller).scrollBy?.({top: rest, behavior: "instant"});
            this._feedHeld = {key: String(key), at: page ? globalThis.scrollY : scroller.scrollTop};
            requestAnimationFrame(() => {
                this._feedJumping = false;
            });
        };
        (page ? globalThis : scroller).addEventListener?.("scrollend", done, {once: true});
        // A scroll that does not move (already there) sends no scrollend; on a
        // busy machine a smooth one outlasts any fixed wait, so the fallback
        // settles only once the position stops changing (at most 3 s).
        const position = () => (page ? globalThis.scrollY : scroller.scrollTop);
        let last = position();
        let waited = 0;
        let moved = false;
        const step = behavior === "smooth" ? 150 : 60;
        const tick = () => {
            if (settled) return;
            const now = position();
            waited += step;
            // Still moving, or not started yet towards a place it can reach.
            const reachable = Math.abs(now - top) > 2 && (page
                ? globalThis.document.documentElement.scrollHeight - globalThis.innerHeight
                : scroller.scrollHeight - scroller.clientHeight) > now + 2;
            if (waited < 3000 && (now !== last || (!moved && reachable))) {
                if (now !== last) moved = true;
                last = now;
                this._feedJumpTimer = setTimeout(tick, step);
                return;
            }
            done();
        };
        this._feedJumpTimer = setTimeout(tick, behavior === "smooth" ? 300 : step);
        (page ? globalThis : scroller).scrollTo?.({top, behavior});
        return true;
    }

    // The section in the address (#key) where the record is the page (C456);
    // replaced, so going back leaves the record, not a section.
    _writeSectionAddress(key) {
        if (this.panel || !this.standsOnPage || !this.sectionsFeed) return;
        const location = globalThis.location;
        if (!location || location.hash === `#${key}`) return;
        try {
            globalThis.history?.replaceState?.(globalThis.history.state, "", `${location.pathname}${location.search}#${encodeURIComponent(key)}`);
        } catch {
            // An address the page may not write stays as it is.
        }
    }

    // The section the address names, when the record is the page.
    _sectionFromAddress() {
        if (this.panel || !this.standsOnPage) return null;
        const hash = globalThis.location?.hash ?? "";
        if (hash.length < 2) return null;
        let key = hash.slice(1);
        try {
            key = decodeURIComponent(key);
        } catch {
            return null;
        }
        return this.sections.some((section) => String(section.key) === key) ? key : null;
    }

    // The jump list under the pinned section name: the sections, the current
    // one marked; a choice scrolls to it.
    openSectionJump(anchor) {
        const sections = this.visible(this.sections ?? []);
        return this.openStandardMenu(anchor, {
            label: this.sectionsLabel,
            align: "start",
            entries: sections.map((section) => ({
                id: `jump:${String(section.key)}`,
                text: String(section.label ?? section.key),
                kind: "radio",
                checked: String(section.key) === this.selectedSection,
                ...(section.icon ? {icon: String(section.icon)} : {}),
            })),
            select: (id) => {
                const value = String(id ?? "");
                if (value.startsWith("jump:")) this.selectSection(value.slice("jump:".length));
                return true;
            },
        });
    }

    // An edit of a group in sf-form keeps what was typed when the form is
    // drawn again in another place: its value is the saved value with the
    // card's changes over it.
    _keepFormEntries() {
        const form = this.formEdit;
        if (!form) return;
        const value = {...form.value};
        for (const field of form.fields ?? []) {
            if (this.changed.has(field.key)) value[field.key] = this.changed.get(field.key);
            else if (field.key === REASON_KEY && this.reasonText) value[field.key] = this.reasonText;
        }
        this.formEdit = {...form, value};
    }

    // Once per element: a former `panel-width` is said in the console with
    // the step it lands on, and noted in SF.deprecations.
    _notePanelWidth() {
        const width = this.panelWidth;
        if (!width || this.hasAttribute("panel-size") || this._panelWidthNoted === width) return;
        this._panelWidthNoted = width;
        const step = nearestPanelStep(width);
        noteDeprecated({component: "sf-view-properties", kind: "attribute", from: "panel-width", to: "panel-size",
            since: "2026-11-17", remove_after: PANEL_WIDTH_UNTIL, package: "view"});
        globalThis.console?.info?.(`[SIMAI Framework] sf-view-properties: panel-width="${width}" is a former name until ${PANEL_WIDTH_UNTIL}; the panel is drawn at the step panel-size="${step}" (C157 (2), C289 (2)).`);
    }

    get panelLabel() {
        return this.getAttribute("panel-label") || "";
    }

    get panelWidth() {
        return this.getAttribute("panel-width") || "";
    }

    get size() {
        return this.getAttribute("size") === "1/2" ? "1/2" : "1";
    }

    // The size written on the controls the panel draws: the host's own when it
    // has one, none when it has not, so page density moves them with the page
    // (C22), as sf-view and sf-view-table do since view 1.6.0. With size 1
    // written on them they stayed 40 under compact density beside the page's
    // 32. `size` still chooses the panel's own type steps (1/2 or 1).
    get controlSize() {
        const size = this.getAttribute("size");
        return size === "1/2" || size === "1" ? size : null;
    }

    get mode() {
        const value = this.getAttribute("mode");
        return MODES.includes(value) ? value : "auto";
    }

    // Whether this person may change the fields. A view surface never offers
    // it; since port 1.12.0 the host says so with record.edit among the
    // record's actions, and a reader is sent none. A host on an earlier port
    // never sent it, and for it a group is editable unless it says otherwise.
    get mayEdit() {
        if (this.mode === "view" || this.editMode === "none") return false;
        if (this.mode === "create") return true;
        if (!versionAtLeast(this.hostPort?.version, "1.12.0")) return true;
        return this.recordActions.includes("record.edit");
    }

    // Every group open at once: a full edit page, or a create.
    get openAll() {
        // The save of a group after a wait is that group's, whatever the mode is by then (_saveAs).
        if (this._pressedAs === "group") return false;
        return this.mode === "create" || ((this.mode === "edit" || this.editAll) && this.mayEdit);
    }

    // Which save a press makes now: the create, the whole record or one group, and of
    // which record.
    _saveKind() {
        const create = this._pressedAs ? this._pressedAs === "create" : this.mode === "create";
        const at = this.openAll ? null : this.editing ?? this.quick;
        return JSON.stringify([create ? "create" : at ? [at.section, at.group] : "save", this.recordId || null]);
    }

    // The host's question is about the save it was asked over. Where the page turned the
    // card to something else, it is not asked and confirms nothing; back there it stands.
    get confirmation() {
        const asked = this._confirmation;
        return asked && asked.of === this._saveKind() ? asked : null;
    }

    set confirmation(asked) {
        this._confirmation = asked;
    }

    // C305 (1): group | group+quick | none; group+quick by default wherever
    // the record may be edited, the same short fields the table edits at the
    // cell (C296).
    get editMode() {
        const value = this.getAttribute("edit");
        return EDIT_MODES.includes(value) ? value : "group+quick";
    }

    // The window at a value is SIMAI Framework sf-popover: where the page has
    // not defined it yet, a short field goes through its group as before.
    get quickEdit() {
        // A record that requires a reason is edited through its groups, where
        // the reason has its place (C460: one control at the value cannot
        // hold it, study 2026-12-04 §4 R-B).
        return this.editMode === "group+quick" && this.mayEdit && !this.openAll && !this.configuring
            && !this.reasonRequired && Boolean(globalThis.customElements?.get?.("sf-popover"));
    }

    // A short field: one control at its value, by its type. A list of several,
    // a set type, a condition and a read-only field go through the group. (A
    // field's own say -- a port field key -- is ordered with the port edition.)
    isQuickField(field) {
        if (!field || field.readonly === true || field.when || field.multiple === true) return false;
        const type = String(field.propertyType || field.type || "");
        if (!QUICK_TYPES.has(type) || drawsSetField(field)) return false;
        // A person picked from the host's pages needs the picker's host.
        if (type === "user" && !this.canPickRecords) return false;
        return true;
    }

    // C305 (2): the history is offered where the host answers record.history
    // (capability record-history) and the page did not turn it off.
    get historyOffered() {
        return this.getAttribute("history") !== "off" && this.mode !== "create" && Boolean(this.recordId)
            && Boolean(this.hostPort?.capabilities?.includes?.("record-history"))
            // The host said it keeps no history for this record (H-2).
            && this.historyNotOffered !== this.recordId;
    }

    // C305 (3): the full screen keeps the history in a column of its own
    // from 80rem; narrower it is a level of the panel, as in a panel.
    get historySide() {
        return this.historyOffered && this.sideWide && this.sectionsLayout === "column" && !this.configuring
            && (this.drawerStep === "full" || !this.panel);
    }

    // C305 (4): a panel narrower than the screen is a column beside the list
    // from 64rem (sf-drawer docked), the list usable; below it, and with
    // modal="true", it floats over a scrim.
    // A panel opened over another card's panel (a related record, C289 (6))
    // stays a window over the one below, which the Framework's overlay dims.
    // modal="false" (view round 32): where the panel does not dock it floats
    // at the inline end without a scrim and holds nothing -- the page beside
    // it (an object menu, a tree) stays usable, Tab leaves the panel, the page
    // scrolls; the close and Escape close it as before. The whole screen
    // (panel-size="full", a phone) stays a window: it covers the page anyway.
    get docked() {
        if (!this.panel || this.getAttribute("modal") === "true" || this.drawerStep === "full") return false;
        // sf-view opens its record card over the list where docking it would
        // re-flow the list (RV4-3; set by sf-view, not a public attribute).
        if (this.hasAttribute("data-sf-view-card-over")) return false;
        // Only a panel below counts: the one under a related record stays docked.
        const own = this._ownDrawer();
        const cards = openLayers("panel").filter((owner) => owner?.parentElement?.localName === this.localName);
        const at = cards.indexOf(own);
        return at === -1 ? cards.length === 0 : at === 0;
    }

    // A docked panel is a column of the page only where something gives it the
    // room: the element marked data-sf-drawer-dock-host pads itself by the
    // panel's width (sf-drawer). sf-view marks itself when it opens a record in
    // its record-card; a panel the page opened by itself (Larena's lists, the
    // admin list study: row-open="row" and the page places the card) found no
    // host, so it stood over the list's end -- the last column and the pages
    // under it (view round 5, LV-2; C305 (4): the list stays usable). With no
    // host on the page the panel marks one as it opens: the sf-view whose
    // record-card names it, else the page's only sf-view, else its own parent.
    _dockBeside() {
        const docked = this.docked;
        const document = globalThis.document;
        if (!docked || !this.panelOpen || !document || document.querySelector("[data-sf-drawer-dock-host]")) return docked;
        const views = [...document.querySelectorAll("sf-view")];
        const host = (this.id ? views.find((view) => view.getAttribute("record-card") === this.id) : null)
            ?? (views.length === 1 ? views[0] : null)
            ?? (this.parentElement && this.parentElement !== document.documentElement ? this.parentElement : null);
        host?.setAttribute("data-sf-drawer-dock-host", "");
        return docked;
    }

    // What the drawer is told to be. `size` is a ladder and its widest step short
    // of full measured 391px on a consumer's screen, which is too narrow for two
    // columns -- labels wrapped and a record title broke over three lines. `width`
    // is a declared input on sf-drawer, so a consumer can ask for 40rem and get
    // it. A deeper window in the stack is a step narrower than whatever the base
    // is, so the one below shows along its leading edge.
    // The width a consumer asked for, and nothing else. A stacked panel used to be
    // narrowed from it here, by a step this component counted itself -- interim
    // work while sf-drawer had no way to express a stack. It does now: the drawer
    // insets each window by depth times `stack-offset` and keeps its width, so a
    // stack four deep no longer ends in a sliver. The two interim mechanisms this
    // replaced had drifted apart from each other as well -- the width subtracted a
    // space-5 step while the panel margin drew a space-4 one, so the window moved
    // one distance and shrank by another.
    //
    // A section list is added to the panel rather than taken out of it (owner,
    // 2026-10-07): the fields keep the width the consumer asked for and the
    // window grows by the column beside them. Taken out, a 40rem panel showing
    // sections gave its fields 26rem and the two-column arrangement collapsed --
    // the same record looked narrower for having more in it.
    //
    // Never wider than the window less the strip of controls beside it: the
    // close, copy-link and open-full controls stand on the drawer's edge,
    // outside the panel's inline start, and the drawer places them a step
    // beyond the panel's width without looking at the window. The cap used to
    // be the window less space-4 (32px at the default root size) while the
    // strip takes a control and a step on each side (64px), so in a frame
    // under ~1024px the controls stood half off the screen (docs review,
    // round 4, 2026-10-20). The cap holds for every width, not only for one
    // grown by the rail: a consumer's own panel-width meets the same edge.
    get drawerWidth() {
        // The panel never grows and never takes a width of its own (C289 (2)):
        // the drawer is drawn at a step of its ladder.
        return null;
    }

    get configureHintText() {
        return this.getAttribute("configure-hint-text")
            || pageText(PROPERTY_VIEW_TEXT, "configureHintText", this);
    }

    // On a narrow panel the section list is a screen of its own, so a field has
    // nowhere beside the fields to be dropped. The wide sentence names the list
    // on the left, and saying that where there is no list promises something a
    // person cannot do.
    get configureHintNarrowText() {
        return this.getAttribute("configure-hint-narrow-text")
            || pageText(PROPERTY_VIEW_TEXT, "configureHintNarrowText", this);
    }

    // Where a group stands among the groups a person can see, and how many there
    // are, so the control that moves it knows when it has nowhere to go.
    get currentGroups() {
        const section = (this.sections ?? []).find((part) => String(part.key) === this.selectedSection)
            ?? (this.sections ?? [])[0] ?? null;
        return section?.groups ?? [];
    }

    groupAt(groupKey) {
        return this.currentGroups.findIndex((group) => String(group.key) === String(groupKey));
    }

    get groupCount() {
        return this.currentGroups.length;
    }

    // Moving a group one step, for a person who would rather press than drag --
    // and for anyone who cannot drag at all.
    moveGroupBy(groupKey, step) {
        const at = this.groupAt(groupKey);
        if (at < 0) return false;
        const to = at + step;
        if (to < 0 || to >= this.groupCount) return false;
        const section = (this.sections ?? []).find((part) => String(part.key) === this.selectedSection)
            ?? (this.sections ?? [])[0] ?? null;
        if (!section) return false;
        return this.moveGroup(groupKey, String(section.key), to);
    }

    // Every field this group could hold, with the ones it holds already marked.
    // A collection can have hundreds, so what a person needs is to find one and
    // tick it -- and the ticked set is exactly what this area shows, which makes
    // unticking the way a field leaves it.
    //
    // Where a field lives now is said once, as a heading over the stretch of
    // list that comes from there, rather than after every name in it: written
    // into the row, the area's name was repeated on every line and pushed the
    // name it mattered for off the end.
    //
    // The order and the headings are a snapshot taken when the list opens.
    // Ticking a field moves it into this area, so a live grouping would move the
    // row out from under the pointer at the moment it was pressed -- and a list
    // that rearranges itself as you tick is a list nobody can tick twice.
    fieldChoices(groupKey) {
        const key = String(groupKey);
        const session = this._addSession?.group === key
            ? this._addSession
            : this._buildAddSession(key);
        const here = new Set();
        for (const field of this._locateGroup(key)?.group?.fields ?? []) here.add(String(field.key));

        const search = this.addSearch.trim().toLowerCase();
        const options = [];
        for (const entry of session.order) {
            if (search && !entry.label.toLowerCase().includes(search)
                && !entry.key.toLowerCase().includes(search)) continue;
            options.push({...entry, selected: here.has(entry.key)});
        }
        return options;
    }

    _buildAddSession(groupKey) {
        const key = String(groupKey);
        const order = [];
        const seen = new Set();
        const take = (field, from) => {
            const fieldKey = String(field.key);
            if (seen.has(fieldKey)) return;
            seen.add(fieldKey);
            order.push({key: fieldKey, label: String(field.label ?? field.key), group: from});
        };

        for (const field of this._locateGroup(key)?.group?.fields ?? []) take(field, this.inThisGroupText);
        for (const field of this.unplaced ?? []) take(field, this.unplacedTitle);
        for (const section of this.sections ?? []) {
            for (const group of section.groups ?? []) {
                if (String(group.key) === key || group.kind === "related") continue;
                const from = String(group.label ?? group.key);
                for (const field of group.fields ?? []) take(field, from);
            }
        }
        return {group: key, order};
    }

    // The list opens on a snapshot of where every field is, and forgets it when
    // it closes, so the next opening is read against what the arrangement became.
    startAddSession(groupKey) {
        this._addSearch = "";
        this._addSession = this._buildAddSession(groupKey);
        this.requestComponentUpdate("add-session");
        return this._addSession;
    }

    endAddSession() {
        this._addSession = null;
        this._addSearch = "";
        this.requestComponentUpdate("add-session");
    }

    get addSearch() {
        return this._addSearch ?? "";
    }

    setAddSearch(value) {
        this._addSearch = String(value ?? "");
        this.requestComponentUpdate("add-search");
        return this._addSearch;
    }

    // Ticking places the field here; unticking takes it out of every area, which
    // is where a field goes when it belongs to none.
    toggleFieldInGroup(fieldKey, groupKey, wanted) {
        return wanted
            ? this.moveField(fieldKey, groupKey, Number.MAX_SAFE_INTEGER)
            : this.moveFieldToUnplaced(fieldKey);
    }

    // The head's own words. The port carries a collection *key* and no record
    // title, icon or favourite state, and the port is fixed at 1.7.0 for this
    // work -- so these are the component's inputs, set by the host the way
    // `panel-label` and `panel-width` already are, rather than a port change.
    get collectionLabel() {
        return this.getAttribute("collection-label") || "";
    }

    get collectionIcon() {
        return this.getAttribute("collection-icon") || "";
    }

    get favourite() {
        return this.hasAttribute("favourite");
    }

    // The favourite star's look (C393, DEV msg-975e95fe; the twin of
    // ui-pro's sf-view-properties 1.24.0): the Framework's toggle where
    // sf-button-icon declares it (1.14.0), read from its own interface; with
    // an sf-button-icon without it (pair ui-b654460cad2a carries 1.13.11) the
    // star stays the neutral ghost toggle of C211 (1). Until the tag is
    // defined the star is drawn as before and drawn again once it is.
    starLook() {
        const Button = globalThis.customElements?.get?.("sf-button-icon");
        if (!Button) {
            if (!this._starLookWait && globalThis.customElements?.whenDefined) {
                this._starLookWait = globalThis.customElements.whenDefined("sf-button-icon").then(() => this.requestComponentUpdate("star-look"));
            }
            return null;
        }
        let values = null;
        try { values = Button.sfInterface?.settings?.appearance?.values; } catch { values = null; }
        return Array.isArray(values) && values.includes("toggle") ? "toggle" : null;
    }

    // The star answers the press at once and reports it. Storing a favourite is
    // the host's, and a host that refuses sets the attribute back -- but a star
    // that does nothing until an answer arrives reads as a control that is
    // broken, which is what it read as on the stand.
    toggleFavourite() {
        if (this.recordOnItsWay) return false;
        const next = !this.favourite;
        this.toggleAttribute("favourite", next);
        this.requestComponentUpdate("favourite");
        this.dispatchEvent(new CustomEvent("sf-view-properties-favourite", {
            bubbles: true,
            composed: true,
            detail: {record_id: this.recordId || null, collection: this.collection || null, favourite: next},
        }));
        return true;
    }

    // The «⋯» menu: what belongs to the view rather than to the record. Configure
    // and reset live here, as the mockup has them, so the panel head carries one
    // control instead of a row of words.
    get panelMenuItems() {
        const items = [];
        if (this.canConfigureView && !this.configuring) {
            items.push({id: "configure", name: this.configureText, icon: "tune"});
            // «Вернуть общий вид» (save model C1, SB-C12): a person with a
            // layout of their own takes the shared one back (view.reset).
            if (this.hasPersonalEdits && this.editableLayers.includes("personal") && !this.viewRequired) {
                items.push({id: "reset", name: this.resetViewText, icon: "restart_alt"});
            }
        }
        // Resetting is not offered here while the view is being arranged: the
        // bar at the foot carries «Сбросить» with a confirmation beside the
        // other two answers, and the same act behind a «⋯» as well is the same
        // destruction reachable two ways, one of them quietly (owner,
        // 2026-10-08).
        if (this.hasRare) {
            items.push({
                id: "show-rare",
                name: this.showRare ? this.hideRareText : this.showRareText,
                icon: this.showRare ? "unfold_less" : "unfold_more",
            });
        }
        // ⋯ → «Разделы» (C456): how the sections are read, a choice kept
        // per width class. Not while the view is arranged (the sections are
        // its rows then), for a record of one section, or where the host
        // writes sections-as: that record keeps the look it asked for, its
        // head included (no ⋯ it did not have).
        if (!this.configuring && !this.historyOpen && this.visible(this.sections ?? []).length > 1
            && !(this.hasAttribute?.("sections-as") && this.sectionsViewChoice === "auto")) {
            const choice = this.sectionsViewChoice;
            const word = (key) => pageText(PROPERTY_VIEW_TEXT, key, this);
            items.push({
                id: "sections-view",
                name: word("sectionsViewText"),
                icon: "view_agenda",
                submenu: [
                    {id: "sections-view:auto", text: word("sectionsAutoText"), kind: "radio", checked: choice === "auto"},
                    {id: "sections-view:feed", text: word(this.wide ? "sectionsFeedWideText" : "sectionsFeedText"), kind: "radio", checked: choice === "feed"},
                    {id: "sections-view:single", text: word("sectionsSingleText"), kind: "radio", checked: choice === "single"},
                ],
            });
        }
        return items;
    }

    // What the «⋯» holds for the record itself (C289 (3), (6); C180 (2)):
    // copy its address and open it as a page -- they stood outside the panel
    // on the scrim and drew a white glyph on a white plate -- and, last and
    // apart, deleting it. A reading panel has no foot for one delete.
    get recordMenuItems() {
        const items = [];
        // «Изменить всё» (C305 (1)): every group open at once, one Save -- in
        // the panel's head; an inline view has its groups' «Изменить» and no
        // row of its own for it (the skeleton keeps the first group in place).
        if (this.panel && this.mayEdit && !this.openAll && !this.configuring && this.mode !== "create"
            && (this.sections ?? []).some((section) => (section.groups ?? []).some((group) => group.kind !== "related" && group.editable !== false))) {
            items.push({id: "edit-all", name: pageText(PROPERTY_VIEW_TEXT, "editAllText", this), icon: "edit"});
        }
        // «История изменений» (C305 (2)): a level of the panel; the full
        // screen from 80rem shows it in its own column instead.
        if (this.historyOffered && !this.historySide) {
            items.push({id: "history", name: pageText(PROPERTY_VIEW_TEXT, "historyText", this), icon: "history"});
        }
        if (this.address) items.push({id: "copy-link", name: this.copyLinkLabel, icon: "link"});
        if (this.canOpenFullPage) items.push({id: "open-full", name: this.openFullLabel, icon: "open_in_full"});
        return items;
    }

    get canDeleteRecord() {
        return this.mode !== "view" && this.mode !== "create" && this.recordActions.includes("record.delete")
            && !this.configuring;
    }

    // ─── the standard menu (owner, 2026-10-12) ──────────────────────────────
    // The «⋯» and the view chooser open the Framework's standard menu: one
    // sf-menu-context beside the page, filled for whichever control asked.
    async openStandardMenu(anchor, {label, entries, select, align = "end"}) {
        if (!(anchor instanceof Element)) return null;
        // The panel did not draw a menu before, so its rule does not fetch one;
        // the Loader is asked for it the first time it is wanted.
        await globalThis.SF?.Loader?.ensure?.(["sf-menu-context"]);
        let menu = this._standardMenu;
        if (!menu?.isConnected) {
            menu = document.createElement("sf-menu-context");
            menu.setAttribute("popup", "");
            menu.dataset.sfPropertyViewMenu = "";
            menu.addEventListener("sf-menu-context-select", (event) => this._standardMenuSelect?.(event.detail?.id));
            (this.closest("dialog[open]") || document.body).append(menu);
            this._standardMenu = menu;
        }
        if (menu.isOpen && this._standardMenuAnchor === anchor) {
            menu.close();
            return null;
        }
        // The panel's step and the density of its area, on every opening (owner
        // remark 2026-11-15): the menu stands on <body> or in the open dialog,
        // outside the panel, and fell back to the menu's own 1/2.
        menu.setAttribute("size", this.size);
        followDensity(menu, this);
        menu.setAttribute("aria-label", label ?? "");
        menu.entries = entries;
        this._standardMenuSelect = select;
        this._standardMenuAnchor = anchor;
        return menu.openFor(anchor, {align});
    }

    openPanelMenu(anchor) {
        if (this.recordOnItsWay) return null;
        // The history level's «⋯»: which events it shows.
        if (this.historyOpen && !this.historySide) {
            const fieldsOnly = JSON.stringify(this.historyFeed?.kinds ?? null) === JSON.stringify(["update"]);
            return this.openStandardMenu(anchor, {
                label: this.menuLabel,
                entries: [
                    {id: "history-kinds:update", text: pageText(PROPERTY_VIEW_TEXT, "historyFieldsText", this), kind: "radio", checked: fieldsOnly, icon: "edit_note"},
                    {id: "history-kinds:all", text: pageText(PROPERTY_VIEW_TEXT, "historyAllText", this), kind: "radio", checked: !fieldsOnly, icon: "list"},
                ],
                select: (id) => this._chooseStandardEntry(id),
            });
        }
        const entries = [];
        const profiles = this.viewProfiles;
        // The profile is chosen in sf-profile-picker only (C163 (1), C311 (5),
        // RC-6): outside the mode one row «Вид: <name>» enters it with the
        // picker open. A person who cannot arrange the view chooses in the
        // select-only picker above the fields; the menu has no views submenu
        // for anyone (the dispatcher's call on C311 (5)).
        if (profiles.length > 1 && !this.configuring && this.canConfigureView) {
            const current = profiles.find((profile) => profile.id === this.viewProfile);
            entries.push({id: "view-profile-picker", text: `${this.viewProfileLabel}: ${current?.label ?? ""}`, icon: "view_sidebar"});
        }
        // «Сохранить как моё» in the head «⋯» while arranging (C311 (5)).
        if (this.canSaveAsMine) {
            entries.push({id: "save-as-mine", text: pageText(PROPERTY_VIEW_TEXT, "saveAsMineText", this), icon: "person"});
        }
        const record = this.recordMenuItems;
        if (entries.length && record.length) entries.push({type: "separator"});
        entries.push(...record.map((item) => ({id: item.id, text: item.name, icon: item.icon})));
        const items = this.panelMenuItems;
        if (entries.length && items.length) entries.push({type: "separator"});
        entries.push(...items.map((item) => ({id: item.id, text: item.name, icon: item.icon, ...(item.submenu ? {submenu: item.submenu} : {})})));
        const hosted = this.hostMenuEntries();
        if (entries.length && hosted.length) entries.push({type: "separator"});
        entries.push(...hosted);
        if (this.canDeleteRecord) {
            if (entries.length) entries.push({type: "separator"});
            entries.push({id: "delete", text: this.deleteText, icon: "delete", danger: true});
        }
        if (!entries.length) return null;
        return this.openStandardMenu(anchor, {
            label: this.menuLabel, entries,
            select: (id) => this._chooseStandardEntry(id),
        });
    }

    // The host's own menu items, as rows of the standard menu: its text, its
    // icon (icon, icon-start or data-icon), a link row for an address.
    hostMenuElements() {
        // In a panel the holder is in the drawer, which is moved to the page's end.
        const holder = this.querySelector("[data-host-menu]")
            ?? this.panelContent?.()?.querySelector?.("[data-host-menu]");
        return holder ? [...holder.children] : [];
    }

    hostMenuEntries() {
        return this.hostMenuElements().map((element, at) => {
            const control = element.matches("a[href], button") ? element : element.querySelector("a[href], button") ?? element;
            const text = (element.getAttribute("text") ?? element.getAttribute("aria-label") ?? control.textContent ?? "").trim();
            const href = control.matches?.("a[href]") ? control.getAttribute("href") : null;
            return {
                id: `host:${at}`, text,
                icon: element.getAttribute("icon") ?? element.getAttribute("icon-start") ?? element.dataset.icon ?? undefined,
                href: href || undefined,
                danger: element.getAttribute("scheme") === "error" || element.dataset.danger === "true",
                disabled: element.hasAttribute("disabled") || control.disabled === true,
            };
        }).filter((entry) => entry.text);
    }

    _chooseStandardEntry(id) {
        const value = String(id ?? "");
        if (value.startsWith("host:")) {
            const element = this.hostMenuElements()[Number(value.slice("host:".length))];
            const control = element?.matches("a[href], button") ? element : element?.querySelector("a[href], button") ?? element;
            if (!control?.matches?.("a[href]")) control?.click?.();
            return true;
        }
        if (value.startsWith("sections-view:")) return this.setSectionsView(value.slice("sections-view:".length));
        if (value.startsWith("history-kinds:")) {
            const kinds = value.slice("history-kinds:".length);
            return this.setHistoryKinds(kinds === "all" ? null : [kinds]);
        }
        return this.chooseMenuItem(value);
    }

    chooseMenuItem(id) {
        if (this.recordOnItsWay && !["copy-link", "open-full"].includes(id)) return false;
        if (id === "configure") return this.startConfiguringView();
        if (id === "save-as-mine") return this.saveAsMine();
        if (id === "view-profile-picker") {
            const pick = () => this.whenRendered?.(() => requestAnimationFrame(() => {
                const picker = (this.panelContent?.() ?? this).querySelector?.('sf-profile-picker[data-action="view-profile"]');
                (picker?.querySelector?.("button") ?? picker)?.click?.();
            }), {next: true});
            if (!this.configuring) return this.startConfiguringView(pick);
            pick();
            return true;
        }
        if (id === "reset") return this.resetView();
        if (id === "show-rare") return this.toggleShowRare();
        if (id === "copy-link") return this.copyAddress();
        if (id === "open-full") return this.openFullPage();
        if (id === "delete") return this.deleteRecord();
        if (id === "history") return this.openHistory();
        if (id === "edit-all") {
            this.quick = null;
            this.editing = null;
            this.formEdit = null;
            this._takeReason();
            this.editAll = true;
            this.requestComponentUpdate("editing");
            return true;
        }
        return false;
    }

    // Where this object lives, as the host named it when it answered. Never
    // constructed here: a composite that built a URL would be guessing at the
    // consumer's routing.
    get address() {
        return this.record?.address ?? null;
    }

    // Opening the record as a page is the host's, and so is whether there is a
    // page at all: an address worth copying does not promise one. Drawn on the
    // address alone, the control stood in every panel and did nothing in the
    // hosts that route no further.
    get canOpenFullPage() {
        return Boolean(this.address) && Boolean(this.hostPort?.capabilities?.includes?.("record-open"));
    }

    static get observedAttributes() {
        return [...(super.observedAttributes ?? []), "record-id", "collection", "hidden", "open", "full", "section"];
    }

    attributeChangedCallback(name, previous, next) {
        super.attributeChangedCallback?.(name, previous, next);
        if (previous === next) return;
        // The same number in another collection is another record. Named for the
        // first time, a collection the record did not say is the one it was read in;
        // while there is no record yet, the read without it was of no record.
        const said = previous || String(this.record?.collection ?? "");
        const turned = name === "record-id"
            || (name === "collection" && said !== this.collection && Boolean(this.recordId || this.mode === "create")
                && (said !== "" || ((!this.record || this.recordOnItsWay) && !this._made)));
        // An arrangement is of its collection: an answer for the one before is not for this.
        if (turned && name === "collection") this.viewEpoch += 1;
        // Off the page nothing is read, so the entries of the record are let go
        // of when the card is put back (onConnected).
        if (!this.isConnected) {
            if (turned && this.record) this._recordMoved = true;
            return;
        }
        // Without a port there is nothing to read: the view stays loading and
        // the port, when it comes, reads the record (setHostPort). Read here,
        // a record-id the page printed failed at once with «port not
        // connected» while the element upgraded, before it asked for a port.
        // The field typed in says its value first, for the record it belongs to:
        // said once it is taken off the page, it became an entry of the next one.
        if (turned && this.hostPort) {
            // The form of a record just made goes on as that record's: not left.
            if (this._goesOn !== next) this._commitTyping({stay: false});
            this.load("record-id-changed");
        }
        if (name === "show-rare" || (this._drawnSectionsLayout !== undefined && this.sectionsLayout !== this._drawnSectionsLayout)) this._leaveDrawn();
        if (name === "hidden" || name === "open" || name === "full") this.syncPanelOpen();
        // The section a host opens the card on, written after it drew: the
        // card turns to it when the record has it (and says nothing back:
        // the host chose it).
        if (name === "section" && next && next !== this.selectedSection && this.sections?.some?.((part) => String(part.key) === next)) {
            this.selectSection(next, {quiet: true});
        }
    }

    // The section the host asks the card to open on (attribute section):
    // the one the person was on when they left the record, so Back and a
    // return from «Показать все» land on the same tab (Larena, record card
    // tabs; the host keeps it from sf-view-properties-section).
    get requestedSection() {
        const key = this.getAttribute("section");
        return key && this.sections.some((section) => String(section.key) === key) ? key : null;
    }

    // The person turned to another section (a tab, a swipe, the phone's list,
    // the feed, the jump list or a field opened elsewhere): the host may keep
    // it, to open the card on it again (attribute section). Not said for the
    // section the card opens on, nor for one the host chose.
    _sectionChanged(previous) {
        if (this.selectedSection === previous || this.selectedSection === null) return;
        this.sfEmit("section", {section: this.selectedSection, record_id: this.recordId || null});
    }

    // Every tag the card draws, asked of the Loader once per connection
    // (§7.11, VF-16); the card draws again once they are defined, so a part
    // drawn before its definition upgrades in place.
    _askForDrawnTags() {
        const registry = globalThis.customElements;
        const loader = globalThis.SF?.Loader;
        if (typeof registry?.get !== "function" || typeof loader?.ensure !== "function") return;
        const missing = DRAWN_TAGS.filter((tag) => !registry.get(tag));
        if (!missing.length) return;
        Promise.resolve(loader.ensure(missing, {timeout: 10000})).catch(() => null).then(() => {
            if (this.isConnected) this.requestComponentUpdate("parts-defined");
        });
    }

    // Every other tag the view has drawn -- a field's control, a host's
    // renderer, a part a template draws only sometimes -- asked for once it is
    // in the view and not defined (C289 (10), VF-16): a page that defines
    // nothing of its own still gets the whole card.
    _askForUndefinedTags() {
        const registry = globalThis.customElements;
        const loader = globalThis.SF?.Loader;
        if (typeof registry?.get !== "function" || typeof loader?.ensure !== "function") return;
        this._askedTags ??= new Set(DRAWN_TAGS);
        const missing = new Set();
        for (const node of this.querySelectorAll(":not(:defined)")) {
            const tag = node.localName;
            if (tag.startsWith("sf-") && !this._askedTags.has(tag) && !registry.get(tag)) missing.add(tag);
        }
        if (!missing.size) return;
        for (const tag of missing) this._askedTags.add(tag);
        Promise.resolve(loader.ensure([...missing], {timeout: 10000})).catch(() => null);
    }

    // The controls the record's fields are edited with (view round 26, r25
    // acceptance O3): asked of the Loader once the card knows it may edit,
    // not at «Изменить». Asked at the press, each control's script was
    // preloaded while it waited for its relations and run a moment later, and
    // a press near the browser's own check of the page's preloads (about 3 s
    // after load) warned that sf-input-date and sf-input-choice were
    // «preloaded but not used within a few seconds». The tags are those the
    // Framework's field renderers draw for each editable field (read from the
    // templates, nothing is drawn); a tag already defined costs nothing.
    _askForEditTags() {
        if (!this.record || !this.recordId || this._editTagsAsked === this.recordId || this.mode === "view" || !this.mayEdit) return;
        this._editTagsAsked = this.recordId;
        const registry = globalThis.customElements;
        const loader = globalThis.SF?.Loader;
        if (typeof registry?.get !== "function" || typeof loader?.ensure !== "function") return;
        const tags = new Set();
        const values = this.fieldValues();
        // The renderers draw a control only for a host that takes its value:
        // a stand-in that takes nothing, over the card's own host.
        const host = Object.create(this.viewHost ?? null);
        host.setFieldValue = () => {};
        for (const section of this.sections ?? []) {
            for (const group of section?.groups ?? []) {
                if (group?.kind === "related" || group?.editable === false) continue;
                for (const field of group?.fields ?? []) {
                    if (!field || field.readonly === true) continue;
                    let template = null;
                    try {
                        template = renderEditField(field, values[field.key], host, {size: this.size});
                    } catch {
                        template = null;
                    }
                    for (const tag of templateTags(template)) tags.add(tag);
                    // A short choice is drawn as sf-input-choice in a list by
                    // sf-form and by the card's own form (FK-11), not by the
                    // renderer's dropdown.
                    if (["choice", "choices"].includes(String(field.propertyType ?? field.type ?? ""))) tags.add("sf-input-choice");
                }
            }
        }
        // The reason's field and the delete's window (C460), when the host
        // takes a reason.
        if (this.reasonOffered) for (const tag of REASON_TAGS) tags.add(tag);
        const missing = [...tags].filter((tag) => !registry.get(tag));
        if (missing.length) Promise.resolve(loader.ensure(missing, {timeout: 10000})).catch(() => null);
    }

    // The arranging mode's own parts (C311): the view picker and the lists
    // that drag. They are lazy relations, asked for only once the mode drew
    // them, so the picker came about a hundred milliseconds after the mode and
    // the hint beside it moved once it did (view round 5, DEV's carried item
    // «arranging a card shifts the layout once»). A card that may arrange, or
    // that shows the select-only chooser, asks for them as soon as it knows,
    // and the mode's first frame is its whole picture.
    _askForArrangingTags() {
        if (this._arrangingAsked || !(this.canConfigureView || this.viewProfiles.length > 1)) return;
        this._arrangingAsked = true;
        const registry = globalThis.customElements;
        const loader = globalThis.SF?.Loader;
        if (typeof registry?.get !== "function" || typeof loader?.ensure !== "function") return;
        const missing = ARRANGING_TAGS.filter((tag) => !registry.get(tag));
        if (missing.length) Promise.resolve(loader.ensure(missing, {timeout: 10000})).catch(() => null);
    }

    onConnected() {
        for (const type of ["input", "change", "focusout"]) document.addEventListener(type, this._onTyped, true);
        super.onConnected?.();
        this._notePanelWidth();
        this._askForDrawnTags();
        // Born loading. The first render comes before the host is asked, and
        // drawn with no state it was the empty body -- one frame of «nothing
        // here» before the skeleton, the flash the table had (rules of the
        // road, rule 2: loading is drawn as the skeleton, from the first frame).
        if (!this.hasAttribute("data-state") && !this.record) {
            this.setAttribute("data-state", "loading");
            this.setAttribute("aria-busy", "true");
        }
        // Escape is the layer stack's: it hands the press to the top layer only,
        // after it has passed through the page, so a list, a menu or a modal
        // opened over this panel takes it first, and a control inside that
        // handled it (preventDefault) keeps it. The drawer closes on it -- and a
        // panel never closes itself, so every close the drawer starts (Escape,
        // a press on the dimmed page, a script calling close()) is refused here
        // and asked of the host as this component's own cancelable close, with
        // the count of what is unsaved. Only this panel's own drawer: a drawer
        // opened inside the panel is portalled with it and never bubbles here.
        this._onDrawerClose = (event) => {
            if (event.target !== this._ownDrawer()) return;
            event.preventDefault();
            this.closePanel(DRAWER_CLOSE_REASONS[event.detail?.reason] ?? "api");
        };
        this.addEventListener("sf-drawer-close", this._onDrawerClose);
        // The first focus of the panel (Pro joint pass PRO-ADM-16): the drawer
        // gives it to the first field of its content, else its first control
        // -- for a record shown to read, the favourite star in the head, whose
        // tooltip then stood over the title. A record to read starts on its
        // title (the heading takes the focus without becoming a Tab stop); a
        // record with a field keeps the field the drawer chose (C159 (9)). The
        // panel is drawn open and its record comes later, so sf-drawer-opened
        // is not sent and the drawer's pick lands frames after the open: the
        // panel watches the focus from its open until the title is drawn, the
        // person acts or two seconds pass.
        this._onPanelFocusIn = () => this._focusTitleFirst();
        // Any act ends the watch, outside the panel too: a docked record sits
        // beside the list, and a button pressed there keeps its focus.
        this._onPanelAct = () => this._endTitleFocus();
        this._offAfterRender = this.onAfterRender?.(() => {
            const open = this.panelOpen;
            if (open && !this._panelWasOpen) this._startTitleFocus();
            if (!open) this._endTitleFocus();
            this._panelWasOpen = open;
            if (this._titleFocusUntil) requestAnimationFrame(() => this._focusTitleFirst());
        // Every render (view round 32): once, as onAfterRender runs a callback
        // by default, it saw only the first render, so a panel a page opened
        // later (open="false" and then open, as Larena's lists do) never
        // started the watch and its title never took the focus.
        }, {once: false});
        // Every render, not once (onAfterRender runs a callback once unless
        // told otherwise): the errors to focus after a refused Save, the tags
        // to ask the Loader for, the back line of a related record.
        this._offEveryRender = this.onAfterRender?.(() => {
            if (this._focusErrorsAfterRender) {
                this._focusErrorsAfterRender = false;
                requestAnimationFrame(() => this._focusErrors());
            }
            if (this._focusSwitchAfterRender) {
                const target = this._focusSwitchAfterRender;
                this._focusSwitchAfterRender = null;
                let frames = 0;
                const give = () => {
                    const root = this.panel ? this.panelContent() : this;
                    // {save}: the Save of the group that stays edited after a
                    // save asked from the question did not apply -- the bar's
                    // own, or its sf-form's.
                    const selector = target === "ask"
                        ? "[data-switching] [data-action='switch-save']"
                        : target === "leave"
                            ? "[data-leaving] [data-action='leave-save']"
                        : target.save === null
                            ? (this.quick ? `[data-quick-editor="${CSS.escape(String(this.quick.key))}"] [data-action='quick-save']`
                                : ".sf-property-view-actions :is([data-action='save'], [data-action='create'])")
                        : target.save !== undefined
                            ? `[data-group="${CSS.escape(String(target.save))}"] :is(.sf-property-view-actions--group [data-action='save'], .sf-form-submit)`
                            : `[data-group="${CSS.escape(String(target.group))}"] [data-action='edit']`;
                    const host = root?.querySelector?.(selector);
                    const button = host?.localName === "button" ? host : host?.querySelector?.("button");
                    if ((!button || button.disabled) && frames++ < 30) return requestAnimationFrame(give);
                    if (target.save !== undefined) {
                        // Only a focus nothing else took: a refused field or
                        // the error summary keeps it.
                        let active = document.activeElement;
                        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
                        if (active && active !== document.body && active !== document.documentElement && active.isConnected) return;
                    }
                    button?.focus?.({preventScroll: false});
                    if (target === "ask") host?.closest?.("[data-switching]")?.scrollIntoView?.({block: "nearest"});
                    if (target === "leave") host?.closest?.("[data-leaving]")?.scrollIntoView?.({block: "nearest"});
                };
                requestAnimationFrame(give);
            }
            // New words beside Save: under a long form on a phone they came
            // below the fold. Two frames: a wrong field takes the focus first.
            if (this.conflict !== this._wordsShown) {
                this._wordsShown = this.conflict;
                if (this.conflict) requestAnimationFrame(() => requestAnimationFrame(() => this._showSaveWords()));
            }
            // A long field's value pressed: its group opens with the focus on
            // it (VP-21); sf-form gives it once its controls are drawn.
            if (this._focusFieldAfterRender && this.editing) {
                const key = this._focusFieldAfterRender;
                this._focusFieldAfterRender = null;
                // sf-form may draw before or after this hook, and its control is
                // defined lazily: wait (60 frames at most) until the control has
                // something to focus.
                const formed = Boolean(this.formEdit);
                const FOCUSABLE = "input:not([type=hidden]), textarea, select, button, [tabindex]:not([tabindex='-1'])";
                let frames = 0;
                const give = () => {
                    const form = formed ? this._formOf(this.editing?.group) : null;
                    const control = form?.controlOf?.(key);
                    const ready = !formed || Boolean(control && (!control.localName.includes("-") || customElements.get(control.localName))
                        && (control.focusDelegate?.() || control.querySelector?.(FOCUSABLE)));
                    if (!ready && frames++ < 60) return requestAnimationFrame(give);
                    if (form?.focusField) form.focusField(key);
                    else this.focusField(key);
                };
                requestAnimationFrame(give);
            }
            if (this._focusAfterStep && this.record && this.getAttribute("data-state") !== "loading") {
                this._focusAfterStep = false;
                requestAnimationFrame(() => {
                    const root = this.panel ? this.panelContent?.() : this;
                    const active = document.activeElement;
                    if (root && active && root.contains(active) && active !== document.body) return;
                    root?.querySelector?.(".sf-property-view-title")?.focus?.({preventScroll: true});
                });
            }
            // The feed's scroller is watched while the feed is drawn (C456).
            this._watchFeed();
            // The full screen's history column reads its first page itself.
            if (this.historySide && (!this.historyFeed || this.historyFeed.record !== this.recordId) && this.record && !this._sideAsked) {
                this._sideAsked = true;
                Promise.resolve().then(() => this.loadHistory()).finally(() => { this._sideAsked = false; });
            }
            this._askForUndefinedTags();
            this._askForArrangingTags();
            this._askForEditTags();
            if (this.sectionsLayout === "column") requestAnimationFrame(() => this._checkSectionColumn());
            if (this.sectionsLayout === "rail") requestAnimationFrame(() => this._checkRail());
            // The panel's level for a related record (C289 (6)): whether this
            // panel's drawer is drawn inside another one is known once it is open.
            const nested = this._nestedLabel();
            if (nested !== this._nestedUnderLabel) {
                this._nestedUnderLabel = nested;
                this.requestComponentUpdate("nested");
            }
        }, {once: false});
        // The drop is sf-sortable's to report and the component's to apply or
        // refuse -- that is the seam the mechanism already publishes, so no drag
        // is implemented here. The lists name themselves `field:<group>` and
        // `group:<section>`, which is what `to` carries.
        this._onSortableIntent = (event) => {
            if (!this.configuring) return;
            const detail = event.detail ?? {};
            const [kind, container] = String(detail.to ?? "").split(":");
            if (!container) return;
            if (kind === "section") this.moveSection(detail.item, detail.index);
            else if (kind === "field") this.moveField(detail.item, container, detail.index);
            else if (kind === "group") this.moveGroup(detail.item, container, detail.index);
            else if (kind === "unplaced") this.moveFieldToUnplaced(detail.item, detail.index);
        };
        this.addEventListener("sf-sortable-move", this._onSortableIntent);
        // A panel is portalled out of this element, so an intent raised inside one
        // never bubbles to it. The document listener catches those, and checks the
        // list belongs to this record before acting -- two stacked panels are two
        // components, and the wrong one applying the move would rearrange a view
        // nobody was looking at.
        this._onDocumentSortableIntent = (event) => {
            if (!this.panel || !this.configuring) return;
            const panel = event.target?.closest?.(".sf-property-view-panel");
            if (!panel || panel.getAttribute("data-record-id") !== String(this.recordId)) return;
            this._onSortableIntent(event);
        };
        document.addEventListener("sf-sortable-move", this._onDocumentSortableIntent);
        // The not-placed bin is an accordion, closed by default, and a drop
        // target nobody can see is a drop target nobody uses. So a drag opens
        // it -- by pressing its trigger, the way a person would, because the
        // accordion owns whether it is open and a second controller would
        // fight it. It is pressed back when the drag ends, and only if this is
        // what opened it: a person who opened it themselves keeps it open
        // (owner, 2026-10-09).
        this._onSortableState = (event) => {
            if (!this.configuring) return;
            const state = event.detail?.state;
            // The panel is portalled out of this element, so it is reached the
            // way the sortable intents are reached: by the record it carries.
            // `this.panel` is not an element and querying it found nothing,
            // which is why the bin stayed shut through a whole drag.
            const panel = globalThis.document?.querySelector?.(
                `.sf-property-view-panel[data-record-id="${this.recordId}"]`,
            );
            const trigger = panel?.querySelector?.('[data-action="toggle-unplaced"]');
            if (!trigger) return;
            const open = trigger.getAttribute("aria-expanded") === "true";
            if (state === "picked") {
                this._openedForDrag = !open;
                if (!open) trigger.click();
                return;
            }
            if (state !== "dropped" && state !== "cancelled") return;
            if (this._openedForDrag && trigger.getAttribute("aria-expanded") === "true") trigger.click();
            this._openedForDrag = false;
        };
        document.addEventListener("sf-sortable-state", this._onSortableState);
        this.wideMedia = typeof globalThis.matchMedia === "function"
            ? globalThis.matchMedia(WIDE_MEDIA_QUERY)
            : null;
        this.wide = this.wideMedia ? this.wideMedia.matches : true;
        this._onWideChange = (event) => this._widthChanged(event.matches);
        this.wideMedia?.addEventListener?.("change", this._onWideChange);
        this.sideMedia = typeof globalThis.matchMedia === "function" ? globalThis.matchMedia(SIDE_MEDIA_QUERY) : null;
        this.sideWide = Boolean(this.sideMedia?.matches);
        this._onSideChange = (event) => {
            this.sideWide = event.matches;
            this.requestComponentUpdate("viewport");
        };
        this.sideMedia?.addEventListener?.("change", this._onSideChange);
        this._onColumnResizeEvent = () => this._onColumnResize();
        globalThis.addEventListener?.("resize", this._onColumnResizeEvent, {passive: true});
        // Alt+↓ / Alt+↑: the next or the previous record of the view (C305 (4)).
        // The panel is portalled out of the element, so the keys are read on
        // the document for a press inside this card's panel.
        this._onStepKey = (event) => {
            if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            const root = this.panel ? this.panelContent() : this;
            // A press on the panel itself counts: the drawer gives its panel
            // the focus when the card covers the list (phone), and the keys
            // went nowhere from there (VR2-3).
            const path = event.composedPath?.() ?? [];
            const own = this.panel ? this._ownDrawerRoot() : null;
            if (!root || !(path.includes(root) || (own && path.includes(own))) || (this.panel && !this.isTopPanel)) return;
            event.preventDefault();
            // The next record redraws the panel: the focus comes back to its
            // title so the keys go on stepping.
            this._focusAfterStep = true;
            this.step(event.key === "ArrowDown" ? "next" : "previous");
        };
        document.addEventListener("keydown", this._onStepKey);
        // A view placed before it is told its record (an assembly binds
        // record-id after it places the part) asks the host nothing yet: the
        // record-id it is given reads it (attributeChangedCallback).
        if (this.hostPort && (this.recordId || this.mode === "create")) this.load(this._recordMoved ? "record-id-changed" : "connected");
        else if (!this.hostPort) this._requestHostPort();
        this._recordMoved = false;
    }

    // The shared convention for a component that takes a host port: ask for one
    // rather than wait to be given it, so a consumer composing this inside
    // something else does not have to find the element and call a method on it.
    // Once per connection and only while there is no port; `setHostPort` answers,
    // at once or later. The same event every such component raises, so a host
    // answers them all the same way.
    _requestHostPort() {
        if (this.hostPort || this._portRequested) return false;
        this._portRequested = true;
        this.dispatchEvent(new CustomEvent("sf-host-port-request", {
            bubbles: true,
            composed: true,
            detail: {
                component: this,
                context: {owner: "property-view", record: this.recordId || null, group: null},
            },
        }));
        return true;
    }

    onDisconnected() {
        for (const type of ["input", "change", "focusout"]) document.removeEventListener(type, this._onTyped, true);
        this.leaving = null;
        this._standardMenu?.close?.({restoreFocus: false});
        this._standardMenu?.remove();
        this._standardMenu = null;
        // Once per connection, so an element moved in the DOM asks again.
        this._portRequested = false;
        if (this._onDrawerClose) this.removeEventListener("sf-drawer-close", this._onDrawerClose);
        this._onDrawerClose = null;
        this._endTitleFocus();
        this._offAfterRender?.();
        this._offAfterRender = null;
        this._offEveryRender?.();
        this._feedWatched?.removeEventListener?.("scroll", this._onFeedScroll);
        this._feedWatched = null;
        clearTimeout(this._feedJumpTimer);
        this._endFeedLanding();
        this._offEveryRender = null;
        this._panelWasOpen = false;
        // The settings surface listens on the document, so a panel that goes away
        // while it is open takes that listener with it.
        this.configuring = false;
        this._bindSectionDropTarget();
        if (this._onSortableIntent) this.removeEventListener("sf-sortable-move", this._onSortableIntent);
        this._onSortableIntent = null;
        // A document listener outliving its component would go on applying drops
        // and writing a layer for a record nobody has open.
        if (this._onDocumentSortableIntent) {
            document.removeEventListener("sf-sortable-move", this._onDocumentSortableIntent);
        }
        if (this._onSortableState) {
            document.removeEventListener("sf-sortable-state", this._onSortableState);
        }
        this._onDocumentSortableIntent = null;
        if (this._onWideChange) this.wideMedia?.removeEventListener?.("change", this._onWideChange);
        if (this._onSideChange) this.sideMedia?.removeEventListener?.("change", this._onSideChange);
        if (this._onColumnResizeEvent) globalThis.removeEventListener?.("resize", this._onColumnResizeEvent);
        this._onSideChange = null;
        this.sideMedia = null;
        if (this._onStepKey) document.removeEventListener("keydown", this._onStepKey);
        this._onStepKey = null;
        clearTimeout(this._savedTimer);
        this._onWideChange = null;
        this.wideMedia = null;
        super.onDisconnected?.();
    }

    // Where this panel's content actually lives. The drawer moves it out of the
    // element, so anything looking for the panel -- a key handler, a probe, a
    // stack deciding which window is on top -- has to ask rather than assume.
    panelContent() {
        const drawer = this.querySelector("sf-drawer") ?? this._panelDrawer ?? null;
        const inside = drawer?.querySelector?.(".sf-property-view-panel");
        if (inside) return inside;
        const instance = this.getAttribute("record-id") || "";
        const candidates = [...document.querySelectorAll(".sf-property-view-panel")];
        return candidates.find((node) => node.dataset.recordId === instance) ?? null;
    }

    // A host adapter exposes raise(intent, payload, {signal}); no transport is
    // implied, exactly as for sf-view.
    setHostPort(host) {
        if (!host || typeof host.raise !== "function" || !SUPPORTED_PORT_VERSIONS.includes(host.version)) {
            throw new TypeError(
                `sf-view-properties requires a declared property-view host port: ${SUPPORTED_PORT_VERSIONS.join(", ")}`,
            );
        }
        if (host !== this.hostPort) this._releaseSave();
        this.hostPort = host;
        if (this.isConnected && (this.recordId || this.mode === "create")) this.load("host-connected");
        return this;
    }

    visible(entries, {conditions = true} = {}) {
        const values = conditions ? this.fieldValues() : null;
        return (Array.isArray(entries) ? entries : [])
            .filter((entry) => entry && entry.hidden !== true)
            .filter((entry) => this.showRare || entry.rare !== true)
            // A field its condition hides is not drawn (port 1.14.0). Not while
            // the view is arranged -- the template lists every entry then -- and
            // not by the view: `hidden` is the arrangement's, `when` the values'.
            .filter((entry) => !values || !entry.when || fieldConditions(entry, values).visible);
    }

    // Every field's value as it stands on screen: what the record holds, or what
    // the person changed it to and has not saved. The conditions read these, so
    // a field appears the moment the value it waits for is chosen, before any
    // save -- and a condition over a field in another group, closed, reads what
    // that field holds.
    fieldValues() {
        const values = new Map();
        const take = (field) => {
            if (!field || field.key === undefined || field.key === null) return;
            const key = String(field.key);
            values.set(key, this.changed.has(key) ? this.changed.get(key) : this.asDrawn(field).value);
        };
        for (const section of this.sections ?? []) {
            for (const group of section?.groups ?? []) (group?.fields ?? []).forEach(take);
        }
        this.unplaced.forEach(take);
        return values;
    }

    // A field as its conditions make it: required as `when.required` says, and
    // drawn disabled -- as `readonly` is -- while `when.enabled` does not hold.
    // The field itself is the host's and is not written to.
    conditionedField(field, values = this.fieldValues()) {
        if (!field?.when) return field;
        const decided = fieldConditions(field, values);
        return {
            ...field,
            required: decided.required,
            readonly: field.readonly === true || !decided.enabled,
        };
    }

    // The keys of the fields their conditions hide now.
    _hiddenByCondition() {
        const values = this.fieldValues();
        const hidden = new Set();
        const check = (field) => {
            if (field?.when && !fieldConditions(field, values).visible) hidden.add(String(field.key));
        };
        for (const section of this.sections ?? []) {
            for (const group of section?.groups ?? []) (group?.fields ?? []).forEach(check);
        }
        this.unplaced.forEach(check);
        return hidden;
    }

    // What a save carries: the changed fields, less every field its condition
    // hides (port 1.14.0). Such a field is left out, not emptied: it keeps what
    // it holds -- its own value or an inherited one -- because hidden by a
    // condition is not the same as cleared, and a contract type switched back
    // and forth must not lose the date it had. What the person typed into it
    // stays among the changes, unsent, and is sent if the field shows again.
    _savedValues() {
        const hidden = this._hiddenByCondition();
        // Nor is a text that is no value yet in a field that is off or read only by now.
        return Object.fromEntries([...this.changed].filter(([key]) => !hidden.has(key) && !(this.inputErrors.has(key) && this._closedAt(key))));
    }

    // The entries that are not values and hold the save: less those of a field that is hidden,
    // off or read only by now, where nobody can put them right: it is not sent. Open again, it
    // holds the save and says why.
    get heldErrors() {
        if (!this.inputErrors.size) return this.inputErrors;
        return new Map([...this.inputErrors].filter(([key]) => !this._closedAt(key)));
    }

    _closedAt(key) {
        const field = this.fieldAt(key)?.field ?? this.unplaced.find((one) => String(one?.key) === key);
        return Boolean(field) && this._closed(field);
    }

    // What this save did not carry stays while the edit goes on, and is no reason for it to.
    _keepUnsent(left, values) {
        for (const [key, value] of this.changed) if (!left.has(key) && !Object.hasOwn(values, key)) left.set(key, value);
    }

    // The host as the renderer set reads a field shown: its formatFieldValue
    // first, and for a date it did not format, the date in the page's language
    // (format-date), as sf-view-table's cells read it. A date stood in the card
    // as stored -- «2026-11-02» -- unless the host formatted it (2026-11-05).
    get viewHost() {
        const host = this.hostPort ?? null;
        if (this._viewHost?.host === host) return this._viewHost.view;
        // Everything else the host offers the renderer set (its words, say) is
        // reached through it unchanged.
        const view = Object.create(host && typeof host === "object" ? host : null);
        Object.assign(view, {
            formatFieldValue: (field, value) => {
                const own = host?.formatFieldValue?.(field, value);
                return typeof own === "string" ? own : undefined;
            },
        });
        this._viewHost = {host, view};
        return view;
    }


    // ─── C305: quick edit, a field's group, the history, the next record ─────

    // Where a field stands: its section, its group and its descriptor.
    fieldAt(key) {
        const wanted = String(key ?? "");
        for (const section of this.sections ?? []) {
            for (const group of section.groups ?? []) {
                const field = (group.fields ?? []).find((one) => String(one.key ?? "") === wanted);
                if (field) return {section: String(section.key ?? ""), group: String(group.key ?? ""), field};
            }
        }
        return null;
    }

    // A short field opened in its window (C305 (1), C296): the entry is held
    // as a group's is, nothing is written until Save.
    startQuick(section, group, key) {
        if (!this.quickEdit || this.editing || this.recordOnItsWay) return false;
        // The window held for its save on its way (holdQuick).
        if (this.quick && this.quick.key !== String(key) && this._saveOnItsWay()) return false;
        this.quick = {section: String(section), group: String(group), key: String(key)};
        this.entrySeat += 1;
        this.changed.clear();
        this._clearInputs();
        this.errors.clear();
        this.conflict = null;
        this.confirmation = null;
        this.requestComponentUpdate("quick");
        return true;
    }

    endQuick(key = null) {
        if (!this.quick || (key !== null && this.quick.key !== key)) return false;
        this._releaseSave();
        this.quick = null;
        this._resetReason();
        this.entrySeat += 1;
        this.changed.clear();
        this._clearInputs();
        this.errors.clear();
        this.conflict = null;
        this.confirmation = null;
        this.requestComponentUpdate("quick");
        return true;
    }

    _quickPopover(key) {
        const root = this.panel ? this.panelContent() : this;
        return root?.querySelector?.(`sf-popover[data-quick-pop="${CSS.escape(String(key))}"]`) ?? null;
    }

    // One value per save: group.save of the field's group with that value,
    // the same revision and the same confirmation as a group's save.
    async saveQuick({confirm = null} = {}) {
        const quick = this.quick;
        if (!quick || this.saveKeys.pending() || this.recordOnItsWay) return null;
        this._askFields();
        if (!this.changed.has(quick.key) && !this.inputErrors.size && !this._filesComing.length) {
            this._quickPopover(quick.key)?.close?.();
            this.endQuick();
            return null;
        }
        return this.saveGroup({confirm});
    }

    // The saved fields are marked for a moment (--sf-view-properties-saved-background-color).
    markSaved(keys) {
        this.savedKeys = new Set([...keys].map(String));
        this.requestComponentUpdate("saved-mark");
        clearTimeout(this._savedTimer);
        this._savedTimer = setTimeout(() => {
            this.savedKeys = new Set();
            this.requestComponentUpdate("saved-mark");
        }, 1600);
    }

    // RC-6 editField(key): a short field opens its window, any other its
    // group with the focus on it (VP-19, VP-21).
    editField(key) {
        const at = this.fieldAt(key);
        if (!at || !this.mayEdit) return false;
        if (this.isQuickField(at.field) && this.quickEdit) {
            const pop = this._quickPopover(at.field.key);
            if (pop?.show) {
                pop.show();
                return true;
            }
        }
        if (this.selectedSection !== at.section) this.selectSection(at.section);
        this.editGroup(at.section, at.group, {focus: at.field.key});
        return true;
    }

    // sf-form draws a group's edit (C182) when it draws every field of it.
    formDraws(group) {
        const fields = this.visible(group?.fields, {conditions: false});
        // sf-form where the page has it defined; else the card's own form, as before.
        if (!fields.length || !globalThis.customElements?.get?.("sf-form")) return false;
        return fields.every((field) => {
            const type = String(field.propertyType || field.type || "");
            if (field.when || drawsSetField(field) || FORMLESS_TYPES.has(type)) return false;
            // sf-form would hold the save for a value the host did not send (_missingRequired).
            if (field.required && field.value === undefined && this.mode !== "create") return false;
            // A choice sf-form would draw as its own group of radios or
            // checks is edited in the card's own form, which draws it as the
            // whole editor does (FK-11: up to three short options a row, more
            // the dropdown, the same in every editor and at every width).
            if (formListsOtherwise(field)) return false;
            const modes = propertyModes(type);
            return Boolean(modes?.edit || (field.readonly === true && modes?.view));
        });
    }

    // The fields and the saved value an sf-form gets for one group's edit.
    _formEditOf(section, group) {
        const current = this.sections.find((entry) => String(entry.key) === String(section));
        const found = this.visible(current?.groups).find((entry) => String(entry.key) === String(group));
        if (!found || !this.formDraws(found)) return null;
        const fields = this.visible(found.fields, {conditions: false}).map((field) => {
            const {value, width, ...rest} = field;
            return {...presentEditor(rest), key: String(field.key ?? "")};
        });
        const value = Object.fromEntries(this.visible(found.fields, {conditions: false})
            .map((field) => [String(field.key ?? ""), this.standingValue(field)])
            .filter(([, held]) => held !== undefined && held !== null));
        // The reason (C460): a field of the form below the group's own, when
        // the record requires one or the person opened it (the sf-form edit
        // has no place for «Указать причину» in its footer; see docs.md).
        if (this.reasonRequired || this.reasonOpen) fields.push(this._reasonFieldDescriptor());
        return {section: String(section), group: String(group), fields, value};
    }

    // sf-form held its Save. An empty required reason is said in the card's own
    // words (owner decision C460), not the form's for any empty field; what the
    // host said of the other fields goes with it. set-errors checks the form
    // again and says invalid once more: that one is not answered.
    formRefused(event) {
        if (this._wordingReason || !this.reasonRequired || this._reasonValue()) return;
        if (!event?.detail?.fields?.includes?.(REASON_KEY)) return;
        this._wordingReason = true;
        try {
            this._formOf(this.formEdit?.group)?.setErrors?.({errors: {
                ...Object.fromEntries(this.errors), [REASON_KEY]: pageText(PROPERTY_VIEW_TEXT, "reasonRequiredText", this),
            }});
        } finally {
            this._wordingReason = false;
        }
    }

    // sf-form's Save: what differs from the record is the save; the form waits
    // for the host's answer (the submit is cancelled) and takes its errors.
    submitForm(event) {
        event?.preventDefault?.();
        if (!this.formEdit || !this.editing || this.saveKeys.pending() || this.recordOnItsWay) return null;
        const value = event?.detail?.value ?? {};
        if (REASON_KEY in value) this.setReason(value[REASON_KEY]);
        for (const field of this.formEdit.fields) {
            if (field.key === REASON_KEY) continue;
            const at = this.fieldAt(field.key);
            if (!at) continue;
            const next = value[field.key];
            // Said as the form was given it and typed by nobody: no entry, whatever the
            // record holds by now (another person's value, one a broken save may have
            // written) and though a text its control did not take stands over it.
            if (!this.changed.has(field.key) && plain(next) === plain(this.formEdit.value?.[field.key])) continue;
            const same = !this._inDoubt(field.key)
                && (JSON.stringify(next ?? null) === JSON.stringify(at.field.value ?? null) || sameMoment(at.field, next));
            if (same || next === undefined) this.changed.delete(field.key);
            else this.changed.set(field.key, next);
        }
        return this.saveGroup();
    }

    _formOf(groupKey) {
        const root = this.panel ? this.panelContent() : this;
        return root?.querySelector?.(`[data-group="${CSS.escape(String(groupKey))}"] sf-form`) ?? null;
    }

    // The way out of unsaved entries asks first (C159 (6)); since C462 with
    // two answers: "save" saves and goes on once the save applies (a
    // refusal, a conflict or the host's confirmation keeps the entries
    // where they are), "discard" drops them and goes on; "stay" (Esc, the
    // cross) keeps editing. true and false are read as "discard" and "stay", the answers
    // of the sf-confirm this question was before.
    async answerLeave(answer) {
        const ask = this.leaveAsk;
        this.leaveAsk = null;
        if (!ask) return null;
        const said = answer === true ? "discard" : answer === false ? "stay" : String(answer ?? "stay");
        if (said === "save") {
            const releases = this.saveKeys.releases;
            this.leaving = ask;
            this._leaveAt = Date.now();
            const result = await this._saveOrWait();
            // Let go of meanwhile, or another way out taken.
            if (this.saveKeys.releases !== releases || this.leaving !== ask) return result;
            this.leaving = null;
            this._commitFocusedEntry();
            // A text in a field closed by now goes with no save: it holds nobody.
            if (Object.keys(this._savedValues()).length || this.heldErrors.size || this._filesComing.length || this._heldSince() || this.confirmation || this.conflict) {
                this.requestComponentUpdate("leave");
                return result;
            }
            this._dropEntries();
        } else if (said === "discard") {
            // What is already sent cannot be taken back: only the later
            // entries go, and the way out waits for that save.
            if (this._saveOnItsWay()) {
                this._dropLater();
                return this._holdLeave(ask);
            }
            this._dropEntries();
        } else {
            // The question goes with the focus in it: back to the Save that stays.
            this._focusSwitchAfterRender = {save: this.editing && !this.openAll ? this.editing.group : null};
            this.requestComponentUpdate("leave");
            return null;
        }
        if (ask.kind === "step") return this._emitStep(ask.direction);
        if (ask.kind === "record") {
            // The question goes with the focus in it: the new record's title.
            this._focusAfterStep = true;
            return ask.go();
        }
        if (ask.kind === "configure") return this._enterConfiguring(ask.then);
        if (ask.kind === "view") return this._goToView(ask.id);
        return this.closePanel(ask.reason, {asked: true});
    }

    _dropEntries() {
        this._releaseSave();
        this.switchAsk = null;
        this._switchAfterSave = null;
        this.editing = null;
        this.quick = null;
        this.editAll = false;
        this.formEdit = null;
        this.entrySeat += 1;
        this.changed.clear();
        this._clearInputs();
        this.errors.clear();
        this.conflict = null;
        this.confirmation = null;
        this._resetReason();
        this._reasonHeld = "";
        this.requestComponentUpdate("editing");
    }

    // RC-5, RC-6 step(direction): the next or the previous record in the
    // order of the view the panel was opened from. The card never reads the
    // list: it asks (sf-view-properties-step {direction}) and the page opens the
    // neighbour in the same panel (sf-view recordBeside gives it).
    step(direction) {
        const dir = direction === "previous" || direction === -1 ? "previous" : "next";
        this._commitFocusedEntry();
        if (this._laterFields()) return this._askLeave({kind: "step", direction: dir});
        return this._holdLeave({kind: "step", direction: dir}) ?? this._emitStep(dir);
    }

    // Another record pressed in the list beside this card (since 1.45.0): sf-view
    // asks before it opens it, as a step to a neighbour is asked. True: the card
    // asks the person, or waits for its save, and calls `go` when they may leave;
    // false: nothing to lose, the list opens it at once. Between the parts of this
    // set only: a page that writes record-id itself is not held.
    _leaveFor(id, go) {
        if (this.hidden || this.getAttribute("open") === "false" || String(id) === String(this.recordId ?? "")) return false;
        this._commitFocusedEntry();
        const way = {kind: "record", id: String(id), go};
        if (this._laterFields()) {
            this._askLeave(way);
            return true;
        }
        return this._holdLeave(way) !== null;
    }

    // ─── Leaving while a save is on its way (since 1.44.0) ─────────────────

    // A save (not a delete) waits for its answer.
    _saveOnItsWay() {
        return Boolean(this._sentEntries || this._filesWait) && this.saveKeys.pending();
    }

    // What leaving would lose: every unsaved field, and while a save is on its
    // way only what was entered after it was sent.
    _laterFields() {
        if (!this._saveOnItsWay()) return this.unsavedFields;
        // Waiting for a file, it carries all that is entered by then.
        if (this._filesWait) return this.inputErrors.size;
        return new Set([...this._entriesSince(this._sentEntries, true).keys(), ...this.inputErrors.keys(), ...this._filesComing]).size;
    }

    // The later entries go, those on their way stand as they were sent.
    _dropLater() {
        this.entrySeat += 1;
        if (!this._filesWait) this.changed = new Map(this._sentEntries);
        const {uploads} = this;
        this._clearInputs();
        if (this._filesWait) this.uploads = uploads;
        this.errors.clear();
        if (this.formEdit) {
            this.formEdit = this._formEditOf(this.formEdit.section, this.formEdit.group);
            this._keepFormEntries();
        }
        this.requestComponentUpdate("editing");
    }

    // «Сохранить изменения?» on closing and on a step.
    _askLeave(ask) {
        this.leaving = null;
        this.leaveAsk = ask;
        this._focusSwitchAfterRender = "leave";
        this.requestComponentUpdate("leave");
        this._withdrawAsk("leaveAsk");
        return {outcome: "refused", reason: "unsaved"};
    }

    // A question about the later entries goes when the save it was asked over
    // does not apply: nothing of the card is saved then, its «Отмена» would drop
    // more than it was asked about, and it stands over the refusal's words.
    async _withdrawAsk(name) {
        if (!this._saveOnItsWay()) return;
        const ask = this[name];
        const answer = await this._saving;
        if (answer?.answer === "applied" || this[name] !== ask) return;
        this[name] = null;
        this.requestComponentUpdate("leave");
    }

    // A way out taken while the same save is on its way is not asked about: it
    // is remembered, and gone on with when the save applies. Null: nothing to
    // wait for, or the same way out taken again, on purpose -- a host that never
    // answers must not lock the person in, and nothing is sent twice.
    _holdLeave(way) {
        if (!this._saveOnItsWay()) return null;
        const now = Date.now();
        const held = {outcome: "refused", reason: "saving"};
        const was = this.leaving;
        // Arranging and another view keep the card open, so nobody is locked in:
        // pressed again they go on waiting. Entered over a save without an answer it would drop what a
        // refusal has to give back. «Отмена» of the edit is the way out.
        if (was?.kind === way.kind && ["configure", "view"].includes(way.kind)) {
            Object.assign(was, way);
            return held;
        }
        const again = was?.kind === way.kind && was.direction === way.direction && was.group === way.group && was.id === way.id;
        const since = now - this._leaveAt;
        this._leaveAt = now;
        if (again) {
            if (since < LEAVE_AGAIN_MS) return held;
            this.leaving = null;
            return null;
        }
        this.leaving = way;
        this.leaveAsk = null;
        this.switchAsk = null;
        this._switchAfterSave = null;
        this.requestComponentUpdate("leave");
        this._leaveOnAnswer(way);
        return held;
    }

    async _leaveOnAnswer(way) {
        const answer = await this._saving;
        if (this.leaving !== way) return;
        this.leaving = null;
        // Refused, a conflict, a question of the host's, no answer, or more
        // typed since, the words of a text gone with its control among it: the card
        // stays with it, and leaving is asked for again.
        if (answer?.answer !== "applied" || this.unsavedFields || this._heldSince() || this.conflict || this.confirmation) return;
        if (way.kind === "step") await this._emitStep(way.direction);
        else if (way.kind === "switch") {
            this._showSection(way.section);
            this.editGroup(way.section, way.group, {focus: way.focus});
        } else if (way.kind === "configure") this._enterConfiguring(way.then);
        else if (way.kind === "view") await this._goToView(way.id);
        else if (way.kind === "record") way.go();
        else if (way.kind === "close") this.closePanel(way.reason);
    }

    // The window of one value pressed away (Escape, a press outside, its value
    // again) while its save is on its way stays until the answer, so that a
    // refusal has a place to stand; the save closes it. Pressed away again it
    // goes. True: the window stays.
    holdQuick(key, reason) {
        if (this.quick?.key !== key || reason === "api" || !this._saveOnItsWay()) return false;
        if (this.leaving && this.leaving.kind !== "quick") return true;
        return this._holdLeave({kind: "quick"}) !== null;
    }

    // The next record: a host that announces record-neighbours names it over
    // its current view (filters, search, sort; Larena: {listed, previous:
    // {record_id}, next: {record_id}}), and the card opens it in the same panel
    // unless the page takes the step (preventDefault). Without it the page
    // finds the neighbour itself (sf-view recordBeside) and sets record-id.
    async _emitStep(direction) {
        let next = null;
        if (this.hostPort?.capabilities?.includes?.("record-neighbours") && this.recordId) {
            const turn = this.recordTurn;
            const answer = await this._raise("record.neighbours", {record_id: this.recordId, collection: this.collection || null}, {stale: () => turn !== this.recordTurn});
            if (turn !== this.recordTurn) return {outcome: "refused", reason: "no-neighbour"};
            if (answer?.answer === "applied") {
                const id = answer[direction]?.record_id;
                if (id === undefined || id === null || id === "") return {outcome: "refused", reason: "no-neighbour"};
                next = String(id);
            }
        }
        const allowed = this.sfEmit("step", {direction, record_id: this.recordId || null, ...(next ? {next_record_id: next} : {})}, {cancelable: true});
        if (!allowed) return {outcome: "refused", reason: "prevented"};
        if (next) this.setAttribute("record-id", next);
        return {outcome: "applied"};
    }

    // RC-3, RC-6 openHistory(): the history as a level of the same panel, the
    // C289 head over it («← <запись>», the title, «⋯», the close).
    openHistory() {
        if (!this.historyOffered) return {outcome: "refused", reason: "unavailable"};
        this._leaveFields();
        this.historyOpen = true;
        // sf-form is made anew after it, with what was typed.
        if (!this.historySide) this._keepFormEntries();
        this.phoneSection = null;
        this.sfEmit("history", {record_id: this.recordId || null});
        this.requestComponentUpdate("history");
        if (!this.historyFeed || this.historyFeed.record !== this.recordId) this.loadHistory();
        return {outcome: "applied"};
    }

    closeHistory() {
        if (!this.historyOpen) return false;
        this.historyOpen = false;
        this._forgetGoneEntries();
        this.requestComponentUpdate("history");
        return true;
    }

    // «Только изменения полей» / «Все события» (the history's «⋯»).
    setHistoryKinds(kinds) {
        const next = Array.isArray(kinds) && kinds.length ? kinds.map(String) : null;
        if (JSON.stringify(next) === JSON.stringify(this.historyFeed?.kinds ?? null) && this.historyFeed) return false;
        this.historyFeed = {record: this.recordId, kinds: next, events: [], items: [], cursor: null, hasMore: false, loading: false, failed: false};
        this.loadHistory();
        return true;
    }

    // One page of record.history; «Показать ещё» asks for the next one with
    // the cursor the host gave.
    async loadHistory({more = false} = {}) {
        if (!this.historyOffered) return null;
        // The keyboard stays in the history (DEV r26 acceptance R1): a press on
        // «Повторить» or «Показать ещё» takes its button away, and the focus
        // fell to the page. Where it was in the history, it goes back there
        // once the answer is drawn (_placeHistoryFocus).
        const focused = this._historyHasFocus();
        const before = this.historyFeed?.record === this.recordId ? (this.historyFeed.items?.length ?? 0) : 0;
        const answer = await this._loadHistory({more});
        if (focused && answer) this._placeHistoryFocus(more ? before : 0);
        return answer;
    }

    _historyHasFocus() {
        const active = globalThis.document?.activeElement;
        return Boolean(active && this.contains(active)
            && active.closest?.(".sf-property-view-history, .sf-property-view-history-state, .sf-property-view-history-more"));
    }

    // After the history's answer is drawn: a failure with «Повторить» puts the
    // focus on it (the inline one where «Показать ещё» was); events put it on
    // the first new event, as the timeline's own «Ещё N» does (tabindex -1),
    // else on the timeline's list. Only where the focus was lost meanwhile.
    _placeHistoryFocus(from) {
        let frames = 0;
        const place = () => {
            const active = globalThis.document?.activeElement;
            if (active && active !== globalThis.document.body && active.isConnected) return;
            const feed = this.historyFeed;
            let target = null;
            if (feed?.moreFailed) target = this.querySelector(".sf-property-view-history-more button");
            else if (feed?.failed) target = this.querySelector(".sf-property-view-history-state button")
                ?? this.querySelector(".sf-property-view-history-state");
            else if (feed && !feed.loading) {
                const timeline = this.querySelector("sf-list-timeline.sf-property-view-history");
                const id = feed.items?.[from]?.id;
                target = (id != null ? timeline?.querySelector(`.sf-list-timeline-item[data-id="${globalThis.CSS?.escape ? CSS.escape(String(id)) : String(id)}"]`) : null)
                    ?? timeline?.querySelectorAll(".sf-list-timeline-item")?.[from]
                    ?? timeline?.querySelector(".sf-list-timeline-item")
                    ?? timeline?.querySelector("ol");
            }
            if (!target) {
                if (++frames < 30) requestAnimationFrame(place);
                return;
            }
            if (!target.matches("button, a[href], [tabindex]")) target.setAttribute("tabindex", "-1");
            target.focus({preventScroll: false});
        };
        requestAnimationFrame(place);
    }

    async _loadHistory({more = false} = {}) {
        const kinds = this.historyFeed?.kinds ?? null;
        if (!more || !this.historyFeed || this.historyFeed.record !== this.recordId) {
            this.historyFeed = {record: this.recordId, kinds, events: [], items: [], cursor: null, hasMore: false, loading: true, failed: false};
        } else {
            this.historyFeed = {...this.historyFeed, loading: true, moreFailed: false};
        }
        this.requestComponentUpdate("history");
        const epoch = ++this.historyEpoch;
        const last = this.historyFeed.events.at(-1);
        const answer = await this._raise("record.history", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            cursor: more ? (this.historyFeed.cursor ?? (last ? String(last.id) : null)) : null,
            kinds,
            limit: HISTORY_PAGE,
        }, {stale: () => epoch !== this.historyEpoch});
        if (!answer) return null;
        if (answer.answer !== "applied") {
            // A refused history is no state of the record: the record stays ready.
            if (this.getAttribute("data-state") === "error" && this.record) this._setState("ready");
            // H-2 (study 2026-12-04, reason and history §8): what went wrong is
            // told apart. Not offered for this record (unavailable not-offered,
            // or capability-not-provided): no «История изменений» for it, and
            // an open history goes back to the record. No access: said, no
            // retry. Any other failure: the first page says so with
            // «Повторить»; a later page keeps the pages read and puts the line
            // and «Повторить» where «Показать ещё» was.
            const reason = String(answer.reason ?? "");
            if (answer.answer === "unavailable" && (reason === "not-offered" || reason === "capability-not-provided")) {
                this.historyNotOffered = this.recordId;
                this.historyFeed = null;
                this.historyOpen = false;
                this.requestComponentUpdate("history");
                return answer;
            }
            const denied = answer.answer === "refused" && historyAccessRefused(reason);
            const failure = denied ? "no-access" : "error";
            // A refusal other than access (record_unknown, history_invalid) is
            // not mended by asking again: no «Повторить» for it.
            const retry = !denied && answer.answer !== "refused";
            this.historyFeed = more && this.historyFeed.events.length
                ? {...this.historyFeed, loading: false, failed: false, moreFailed: true, moreRetry: retry}
                : {...this.historyFeed, loading: false, failed: true, failure, retry, hasMore: false};
            this.requestComponentUpdate("history");
            return answer;
        }
        const events = [...this.historyFeed.events, ...(Array.isArray(answer.events) ? answer.events : [])];
        this.historyFeed = {
            ...this.historyFeed, events, loading: false, failed: false, moreFailed: false,
            hasMore: answer.has_more === true, cursor: answer.cursor ?? null,
            items: timelineItems(events, {
                words: this.historyWords,
                fieldOf: (key) => this.fieldAt(key)?.field ?? null,
                host: this.viewHost,
            }),
        };
        this.requestComponentUpdate("history");
        return answer;
    }

    get historyWords() {
        const word = (key) => pageText(PROPERTY_VIEW_TEXT, key, this);
        return {
            historyCreate: word("historyCreateText"), historyDelete: word("historyDeleteText"),
            historyRestore: word("historyRestoreText"), historyPublish: word("historyPublishText"),
            historyChangedOne: word("historyChangedOneText"), historyChangedMany: word("historyChangedManyText"),
            historySealed: word("historySealedText"),
            historyReasonSealed: word("historyReasonSealedText"),
        };
    }

    templateContext() {
        const props = this.getPropsContext();

        return this.createTemplateContext({
            ...props,
            ...Object.fromEntries(OWN_WORDS.map(([name]) => [name, this[name]])),
            component: this,
            entrySeat: this.entrySeat,
            entriesKey: this.entriesKey,
            collection: this.collection,
            switchAtFoot: this.switchAtFoot,
            recordOnItsWay: this.recordOnItsWay,
            entriesWait: this.entriesWait,
            hostPort: this.hostPort,
            viewHost: this.viewHost,
            size: this.size,
            controlSize: this.controlSize,
            mode: this.mode,
            mayEdit: this.mayEdit,
            openAll: this.openAll,
            createText: pageText(PROPERTY_VIEW_TEXT, "createText", this),
            isEmptyRecord: this.isEmptyRecord,
            // The first load draws the fields it waits for; a failed one says
            // why in sf-empty-state.
            loading: this.getAttribute("data-state") === "loading" && !this.record,
            // The record on its way is drawn as one with sections (the
            // skeleton's), and a record of more than one section has «⋯» for
            // «Разделы» (C456): the «⋯» stands from the first frame, so the
            // star and the host's actions do not move 32 px when the sections
            // come (first-paint gate 24, panel at 390, view round 24). Not
            // where «Разделы» is not offered (arranging, the history, a host
            // that writes sections-as).
            menuOnTheWay: this.getAttribute("data-state") === "loading" && !this.record && !this.configuring && !this.historyOpen
                && !(this.hasAttribute("sections-as") && this.sectionsViewChoice === "auto"),
            panel: this.panel,
            onPage: this.standsOnPage,
            panelOpen: this.panelOpen,
            // The set's own strip ground in a panel, until the pair's sf-tabs
            // paints it (component.tabs 1.5.4).
            ownStrip: !frameworkStripGround(),
            // The record's own name heads a panel the page gave no label: the
            // host answers it with the record (port 1.14.0 record.label); the
            // reference host and most pages send record.title, read as well.
            recordLabel: this._recordName(this.record),
            loadFailure: this.record ? null : this.loadFailure ?? null,
            recordActions: this.recordActions,
            sectionsAs: this.sectionsAs,
            sections: this.sections,
            selectedSection: this.selectedSection,
            editing: this.editing,
            changed: this.changed,
            errors: this.inputErrors.size ? new Map([...this.errors, ...this.heldErrors]) : this.errors,
            // An entry that is not a value yet holds both saves (port 1.16.0):
            // Save is drawn disabled while there is one, with the count of what
            // is wrong beside it and each message under its field.
            controlErrors: this.controlErrors,
            lostWords: this.lostWords,
            canPickRecords: this.canPickRecords,
            canUploadFiles: this.canUploadFiles,
            // The base captures the host's slot content in connectedCallback,
            // before the first render, and returns live nodes by reference -- so a
            // consumer's listeners and open state survive every render. A second
            // mechanism was written here and deleted: it collected in onConnected,
            // which runs after lit has rendered into the element and cleared the
            // host's children, so it collected nothing at all.
            hostSlot: (name) => this.getSlotContent(name),
            hasHostSlot: (name) => this.hasSlotContent(name),
            address: this.address,
            drawerWidth: this.drawerWidth,
            // C393: the star is the Framework's toggle where sf-button-icon has the look.
            starLook: this.starLook(),
            sectionsWidth: SECTIONS_WIDTH,
            panelWidthStyle: this.panelWidthStyle,
            conflict: this.conflict,
            confirmation: this.confirmation,
            confirmSaveText: pageText(PROPERTY_VIEW_TEXT, "confirmSaveText", this),
            keepEditingText: pageText(PROPERTY_VIEW_TEXT, "keepEditingText", this),
            message: this.message,
            visible: (entries) => this.visible(entries),
            conditionedField: (field) => this.conditionedField(field),
            fieldDisabled: (field) => this.fieldDisabled(field),
            canConfigureView: this.canConfigureView,
            configuring: this.configuring,
            unplaced: this.unplaced,
            viewTarget: this.viewTarget,
            editableLayers: this.editableLayers,
            viewProfiles: this.viewProfiles,
            viewProfile: this.viewProfile,
            canDeleteViewProfile: (id) => this.canDeleteViewProfile(id),
            layerDenied: (kind) => this.layerDenied(kind),
            canChangeVisibility: (entry) => this.canChangeVisibility(entry),
            entryError: (kind, key) => this.entryError(kind, key),
            layerDirty: Boolean(this.layerDirty),
            // «Мой вид» (save model C1, SB-C12): the person's own layout is
            // drawn over the shared one; «⋯ → Вернуть общий вид» takes it away.
            ownView: !this.configuring && this.hasPersonalEdits && this.editableLayers.includes("personal") && !this.viewRequired,
            resetAsked: this.resetAsked,
            sectionIcons: this.sectionIcons,
            sectionIconChoices: this.sectionIconChoices,
            configureHintText: this.wide ? this.configureHintText : this.configureHintNarrowText,
            canOpenFullPage: this.canOpenFullPage,
            groupAt: (groupKey) => this.groupAt(groupKey),
            groupCount: this.groupCount,
            fieldChoices: (groupKey) => this.fieldChoices(groupKey),
            addSearch: this.addSearch,
            renaming: this.renaming,
            panelMenuItems: this.panelMenuItems,
            collectionLabel: this.collectionLabel,
            collectionIcon: this.collectionIcon,
            favourite: this.favourite,
            addressUrl: this.addressUrl ?? this.address,
            copyFeedbackMs: COPY_FEEDBACK_MS,
            // The three the head draws beside those, which were not here. Every
            // label the panel shows is resolved by a getter that reads the
            // page's language; a label left out of this context falls through
            // to the declared default instead, which is English. So on a
            // Russian page the panel's head read «В избранное», «Ещё» and
            // «Ссылка скопирована» beside «Close», «Copy link» and «Open as a
            // page» -- one header in two languages. `linkCopiedLabel` being
            // here while `copyLinkLabel` was not is the shape of a line added
            // one at a time (owner, 2026-10-10, on the admin polygon).
            wide: this.wide,
            phoneSection: this.phoneSection,
            phoneSectionLabel: this.phoneSectionLabel,
            drawerStep: this.drawerStep,
            sectionsLayout: (this._drawnSectionsLayout = this.sectionsLayout),
            sectionsFeed: this.sectionsFeed,
            nestedUnder: this._nestedUnderLabel || "",
            canDeleteRecord: this.canDeleteRecord,
            recordMenuItems: this.recordMenuItems,
            errorList: this.errorList,
            requiredErrorText: this.requiredErrorText,
            // C305
            quickEdit: this.quickEdit,
            quick: this.quick,
            isQuickField: (field) => this.isQuickField(field),
            savedKeys: this.savedKeys,
            editAll: this.editAll,
            leaveAsk: this.leaveAsk,
            switchAsk: this.switchAsk,
            switchQuestion: this.switchQuestion,
            formEdit: this.formEdit,
            // The write on its way: its button shows the Framework's loading.
            saving: this.saveKeys.pending() && this.saveKeys.intent !== "record.delete",
            deleting: this.saveKeys.intent === "record.delete",
            // C460, R-B: the reason of the change in the edit.
            reasonKey: REASON_KEY,
            reasonOffered: this.reasonOffered,
            reasonRequired: this.reasonRequired,
            reasonShown: this.reasonShown,
            reasonText: this.reasonText,
            reasonError: this.reasonError,
            reasonLimit: this.reasonLimit,
            reasonHint: this.reasonHint,
            historyOffered: this.historyOffered,
            historyOpen: this.historyOpen && !this.historySide,
            historySide: this.historySide,
            history: this.historyFeed,
            docked: this._dockBeside(),
            modeless: this.modeless,
            dockBreakpoint: DOCK_BREAKPOINT,
            // VP-26: sf-tabs vertical once it places its box by its own column;
            // until then sf-menu, and sf-tabs where sf-menu is not defined.
            sectionColumnTabs: typeof globalThis.customElements?.get?.("sf-tabs")?.prototype?.placeBox === "function"
                || !globalThis.customElements?.get?.("sf-menu"),
            // VR11-1: the column's tabs told not to fold, where sf-tabs can be.
            tabsHoldColumn: tabsHoldColumn(),
            word: (key) => pageText(PROPERTY_VIEW_TEXT, key, this),
            // C311: levels, locks, the head, the tabs' and fields' menus.
            canWriteShared: this.canWriteShared,
            viewRequired: this.viewRequired,
            requiredEdits: Boolean(this.requiredEdits),
            hasPersonalEdits: this.hasPersonalEdits,
            isLocked: (path) => this.isLocked(path),
            lockedForMe: (path) => this.lockedForMe(path),
            headLine: this.headLine,
            fieldMenuEntries: (key) => (this.configuring ? this.fieldMenuEntries(key) : []),
        });
    }

    template() {
        return renderPropertyViewTemplate(this.templateContext());
    }

    // A printed skeleton (data-sf-first-paint="skeleton", skeleton.html) stays
    // until the record comes through the port (standard 1.3.8 §5.4): the first
    // render then draws the record over it in one frame. A panel draws in its
    // drawer, so it renders at once.
    sfAwaitingData() {
        if (this.getAttribute("data-sf-first-paint") !== "skeleton" || this.panel) return false;
        return !this.record && !this.loadFailure && this.getAttribute("data-state") !== "error";
    }

    // A view refusal in words (port 1.22.0, Larena backend c311-reply): the
    // host's message if it sends one, else the pack's words for its code;
    // a machine code is never shown to a person.
    viewRefusalText(answer, fallback = this.viewDeniedText) {
        if (answer?.message) return String(answer.message);
        const key = VIEW_REFUSALS[String(answer?.reason ?? answer?.code ?? "")];
        return key ? pageText(PROPERTY_VIEW_TEXT, key, this) : fallback;
    }

    // The host's own sentence, else "": its reason is a code and is never said.
    _hostWords(answer) {
        return typeof answer?.message === "string" ? answer.message.trim() : "";
    }

    // The person said no to the host's own question (reason cancelled): no
    // failure, and nothing is said but the host's words, if it sent any.
    _cancelled(answer) {
        return answer?.reason === "cancelled" && ["refused", "unavailable"].includes(answer.answer) && !this._hostWords(answer);
    }

    // What was asked for did not come and nothing on the card says so: the host's
    // words, else the card's own (word), in the page's notification area, where
    // sf-view says an answer of its list. The line over the record is out of
    // sight on a long card; it serves a Framework without SF.notify.
    _sayAnswer(answer, word) {
        if (this._cancelled(answer)) return;
        const title = this._hostWords(answer) || pageText(PROPERTY_VIEW_TEXT, word, this);
        if (typeof globalThis.SF?.notify === "function") {
            const source = answer.reason ? `sf-view-properties:${answer.reason}` : "sf-view-properties";
            globalThis.SF.notify({status: "error", title, duration: 7000, source, key: `${source}:${title}`});
            return;
        }
        this.message = title;
        this.requestComponentUpdate("answer");
    }

    // cause: the technical text of a raise that threw, for the page alone.
    _setState(state, message = "", {cause = ""} = {}) {
        // Loading again while loading draws nothing new: the skeleton is already
        // on screen (one action, one render).
        const unchanged = state === "loading" && this.getAttribute("data-state") === "loading" && !this.record;
        this.setAttribute("data-state", state);
        this.setAttribute("aria-busy", state === "loading" ? "true" : "false");
        this.message = message;
        if (!unchanged) this.requestComponentUpdate("state");
        this.dispatchEvent(new CustomEvent("sf-view-properties-state", {
            bubbles: true, composed: true, detail: {state, message, ...(cause ? {cause} : {})},
        }));
    }

    // Whether an answer still describes something on screen is the caller's
    // question, not this method's. One counter for every intent was wrong the
    // moment two reads could be in flight at once: opening a group asks for the
    // candidates of every reference field in it in the same tick, each ask bumped
    // the one counter, and only the last answer was kept -- the others were
    // dropped and their fields sat at «Загрузка записей» for ever. A consumer
    // found it with four reference fields in one group; the probe had one, and one
    // is a number at which concurrency does not exist.
    async _raise(intent, payload, {stale = () => false} = {}) {
        // The last word on what an act missed: until the record asked for is here
        // the host is only read from.
        if (this.recordOnItsWay && !["record.load", "group.load", "view.profile", "record.neighbours", "record.history", "field.options"].includes(intent)) return null;
        if (!this.hostPort) {
            this._setState("error", pageText(PROPERTY_VIEW_TEXT, "statePortNotConnected", this));
            return {answer: "unavailable", reason: "port-not-connected"};
        }
        try {
            const answer = await this.hostPort.raise(intent, copy(payload), {});
            // Before the check under it: a write already done is told of even
            // when the person has left this record.
            warnOfAnswer(intent, answer, "sf-view-properties");
            // A late answer is dropped rather than rendered: what it describes is
            // not what is on screen any more.
            if (!this.isConnected || stale()) return null;
            if (!answer || !["applied", "conflict", "refused", "unavailable"].includes(answer.answer)) {
                throw new TypeError("Host answer is not a declared port answer");
            }
            // A saved record tells the rest of the page what changed, on the
            // page host's outputs (simai.interface-fragment, effects).
            if (answer.answer === "applied" && Array.isArray(answer.effects) && answer.effects.length) {
                globalThis.SF?.Composition?.publishEffects?.(answer.effects, {origin: this});
            }
            // A save over a revision that moved (Larena: refused revision_moved,
            // with the current revision, nothing written) is a conflict: the
            // card says so, keeps what was typed and reads the record again.
            if (answer.answer === "refused" && answer.reason === "revision_moved") return {...answer, answer: "conflict"};
            return answer;
        } catch (error) {
            if (!this.isConnected || stale()) return null;
            // What a broken call throws («Failed to fetch») is no sentence for a
            // person: it is the answer's cause, in the state event, and the
            // caller says its own words.
            const cause = String(error?.message || error);
            this._setState("error", pageText(PROPERTY_VIEW_TEXT, "stateLoadFailed", this), {cause});
            return {answer: "unavailable", reason: "host-threw", cause};
        }
    }

    // Whether the host reads one group at a time (port 1.15.0 §4.9). Without
    // the capability record.load is asked once per revision and every group is
    // served from that one answer, as before 1.15.0. A create has no record to
    // read a group of.
    get readsByGroup() {
        return Boolean(this.hostPort?.capabilities?.includes("group-load")) && this.mode !== "create";
    }

    async load(reason = "requested") {
        // Another record in the same panel (C305 (4)): what was open for the
        // last one is not this one's.
        const turned = reason === "record-id-changed";
        if (turned) {
            this.recordTurn = (this.recordTurn ?? 0) + 1;
            this._recordBefore = this.record ?? null;
            this._carriedOver = false;
            this._standardMenu?.close?.({restoreFocus: false});
            this._deleteWindow?.close?.();
            this._deleteWindow = null;
            this._dropEntries();
            this.leaveAsk = null;
            // A page of the history still to come, a history not offered, the groups asked for
            // their tags and what a create was sent are of the record before.
            this.historyEpoch += 1;
            this.historyNotOffered = this._editTagsAsked = this._made = null;
            this.historyFeed = null;
            this.historyOpen = false;
            this.phoneSection = null;
        }
        this._setState("loading", pageText(PROPERTY_VIEW_TEXT, "stateLoading", this));
        this.loadFailure = null;
        const epoch = ++this.epoch;
        const byGroup = this.readsByGroup;
        if (byGroup) {
            this.groupEpoch += 1;
            this.groupReads = new Map();
            this.groupsReading = new Set();
        }
        // The page may write mode, collection and record-id one after another:
        // one read, of what they are together.
        if (turned) {
            await null;
            if (epoch !== this.epoch || !this.isConnected) return null;
        }
        const creating = this.mode === "create";
        // With group-load the first read is a group: group null answers the
        // group the panel opens on, with the whole arrangement and every other
        // group's field count, and names the group it carries.
        const since = this._turn;
        const answer = byGroup ? await this._raise("group.load", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            group: null,
            reason,
        }, {stale: () => epoch !== this.epoch}) : await this._raise("record.load", {
            record_id: creating ? null : this.recordId || null,
            collection: this.collection || null,
            reason,
            // An empty object of the collection, laid out by its arrangement
            // (port 1.12.0).
            ...(creating ? {mode: "create"} : {}),
        }, {stale: () => epoch !== this.epoch});
        if (!answer) return null;
        // A panel is placed before the host names its record: asked with no
        // record, the host answered «unavailable», and «Запись недоступна» stood
        // in the panel until the record's own answer came (owner, 2026-10-14).
        // Not having been told which record is not a failure: the panel waits,
        // loading, for its record.
        if (answer.answer !== "applied" && !creating && !this.recordId) return answer;
        if (answer.answer !== "applied") {
            // Said by the empty state, only once there is an answer: refused is
            // no access; anything else could not load, with «Повторить».
            this.loadFailure = {kind: answer.answer === "refused" ? "no-access" : "error", text: answer.message || ""};
            this._setState("error", answer.message || pageText(PROPERTY_VIEW_TEXT, answer.reason === "host-threw" ? "stateLoadFailed" : "stateUnavailable", this));
            // The fact a screen reads a missing record from (vocabulary §4):
            // sf-property-view-failed {reason, message}.
            this.sfEmit("failed", {reason: String(answer.reason ?? ""), message: String(answer.message ?? answer.cause ?? "")});
            return answer;
        }
        // It is here: what was drawn of the record before writes nothing into it.
        if (this.entriesWait) this.entrySeat += 1;
        this._recordBefore = null;
        this._made = null;
        this.record = byGroup ? {...(answer.record ?? {}), revision: answer.revision ?? answer.record?.revision ?? null} : answer.record ?? null;
        this._takeChangeReason(answer);
        // Copied, not held by reference. Configuring moves a field between groups
        // in this array before the host answers -- «applied immediately» is what
        // the request asks for -- and a component that did that to the object the
        // host handed it would be rearranging the host's own data. A host that
        // caches its answer would find its record silently rewritten by a drag it
        // had not accepted yet.
        // Dropped with the note of what was read of them: a group marked as read
        // whose fields are gone is never asked again and stays grey. A record
        // just made keeps the groups its record.create answered with; those it
        // did not carry are read below.
        const made = byGroup && this._madeRecord === String(this.recordId ?? "");
        this._madeRecord = null;
        if (!made) {
            this.sections = [];
            if (byGroup) this.groupReads = new Map();
        }
        this._takeSections(this.record);
        this._settleRead(this.record, since);
        if (this._carriedOver && !this.mayEdit) this._dropEntries();
        this._carriedOver = false;
        this.view = answer.record?.view ?? null;
        // A target the person may no longer write cannot stay selected: the rights
        // travel with the answer, so they can change between two loads.
        const editable = this.editableLayers;
        if (!editable.includes(this.viewTarget)) this.viewTarget = editable[0] ?? "personal";
        if (!editable.length) this.configuring = false;
        this.layerDraft = this.configuring ? this._layerCopy(this.viewTarget) : null;
        this.entryErrors = new Map();
        const known = this.sections.some((section) => String(section.key) === this.selectedSection);
        // The section the answered group is in, when the panel had none
        // chosen: the answer's section (port group.load answer_data.section),
        // else the one holding the group it carries.
        const answered = !byGroup ? null
            : (answer.section !== undefined && answer.section !== null
                ? this.sections.find((section) => String(section.key) === String(answer.section)) : null)
            ?? (answer.group !== undefined && answer.group !== null
                ? this.sections.find((section) => (section.groups ?? []).some((group) => String(group.key) === String(answer.group)))
                : null);
        // The section the host asks to open on (attribute section) wins over
        // the answered one: the first group.load asks group null, so the host
        // answers its default group and not the tab the person left.
        const requested = known ? null : this.requestedSection;
        if (!known) {
            // The section the page's address names (C456, #section), when
            // the record is the page.
            const addressed = requested || answered ? null : this._sectionFromAddress();
            this.selectedSection = requested ?? (answered ? String(answered.key)
                : addressed ?? (this.sections.length ? String(this.sections[0].key) : null));
            const shown = requested ?? addressed;
            // Read as the feed, the card lands on that section (or, with
            // none, takes the browser's restored place quietly): 1.39.1.
            // Held from now: a scroll before the feed is drawn is not a turn.
            if (this.sectionsFeed) {
                this._endFeedLanding();
                this._feedLanding = {key: shown ? String(shown) : null};
            }
            this.whenRendered?.(() => requestAnimationFrame(() => this._landFeed(shown)), {next: true});
            // A card of levels (a narrow side panel) opens the requested
            // section itself, not the list of sections above it.
            if (requested && this.sectionsLayout === "level") this.phoneSection = requested;
        }
        this._setState("ready");
        if (byGroup) this._readShownGroups("started");
        return answer;
    }

    // What an answer carries is the record from now on. Reading by group, a
    // group the answer did not read (fields empty, a field_count) keeps the
    // fields it was read with, and the revision it was read at says whether it
    // is read again when it is next shown.
    _takeSections(record) {
        if (!Array.isArray(record?.sections)) return;
        this._keepStanding();
        this._made = null;
        const incoming = copy(record.sections);
        if (!this.readsByGroup) {
            this.sections = incoming;
            return;
        }
        const revision = record.revision === undefined || record.revision === null ? "" : String(record.revision);
        const held = new Map(this.sections.flatMap((section) => (section.groups ?? []).map((group) => [String(group.key), group])));
        for (const section of incoming) {
            const groups = Array.isArray(section.groups) ? section.groups : [];
            groups.forEach((group, index) => {
                const key = String(group.key);
                if (!groupNotRead(group)) {
                    this.groupReads.set(key, revision);
                    return;
                }
                const mine = held.get(key);
                if (mine && this.groupReads.has(key)) groups[index] = {...group, fields: mine.fields};
            });
        }
        this.sections = incoming;
    }

    // The groups on screen: every group of an open-all surface or of the view
    // being arranged, otherwise the groups of the section being read.
    _shownGroups() {
        const shown = this.openAll || this.configuring || this.sectionsFeed
            ? this.sections
            : this.sections.filter((section) => String(section.key) === this.selectedSection);
        return shown.flatMap((section) => (section.groups ?? []).map((group) => ({section: String(section.key), group: String(group.key)})));
    }

    // A section that starts asks group.load for each of its groups not read at
    // the record's revision (§7.2.1, reason started). Each answer is merged into
    // the arrangement; a newer revision leaves the other groups to be read
    // again when next shown, and a group the record no longer holds
    // (unknown-group) reads the arrangement again.
    _readShownGroups(reason = "started", {force = false} = {}) {
        if (!this.readsByGroup || !this.record || this.recordOnItsWay) return [];
        const current = this.revision;
        const reads = [];
        for (const {section, group} of this._shownGroups()) {
            if (this.groupsReading.has(group)) continue;
            if (this.groupsRefused.get(group) === current) continue;
            if (!force && this.groupReads.get(group) === current) continue;
            reads.push(this._readGroup(section, group, reason));
        }
        return reads;
    }

    async _readGroup(section, group, reason) {
        const epoch = this.groupEpoch;
        this.groupsReading.add(group);
        this.requestComponentUpdate("group-reading");
        const since = this._turn;
        const answer = await this._raise("group.load", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            section,
            group,
            reason,
        }, {stale: () => epoch !== this.groupEpoch});
        if (epoch !== this.groupEpoch) return null;
        this.groupsReading.delete(group);
        if (!answer) return null;
        if (answer.answer === "refused" && answer.reason === "unknown-group") {
            const refusedAt = this.revision;
            if (this.groupsRefused.get(group) === refusedAt) {
                this._sayAnswer(answer, "historyMoreFailedText");
                return answer;
            }
            this.groupsRefused.set(group, refusedAt);
            await this.load("requested");
            return answer;
        }
        if (answer.answer !== "applied") {
            this.requestComponentUpdate("group-reading");
            // A call that broke is said by _raise already.
            if (answer.reason !== "host-threw") this._sayAnswer(answer, "historyMoreFailedText");
            return answer;
        }
        // What was typed since this group was asked for is left to the person.
        this._leaveTyped();
        const revision = answer.revision ?? answer.record?.revision ?? this.record?.revision ?? null;
        this.record = {...this.record, ...(answer.record ?? {}), revision};
        this._takeChangeReason(answer);
        this._takeSections(this.record);
        this._settleRead(answer.record, since);
        this.requestComponentUpdate("group-read");
        return answer;
    }

    // Is this group's read still on its way (port 1.15.0)? The template draws
    // the group as loading meanwhile.
    isGroupReading(key) {
        return this.groupsReading.has(String(key));
    }

    // A conflict carries the record's current revision: what the person typed
    // is kept, and what is shown is read again at that revision -- the groups
    // on screen by group.load, or the whole record once by record.load.
    async _rereadAfterConflict(answer) {
        if (this.readsByGroup) {
            this._leaveTyped();
            if (answer?.revision !== undefined && answer.revision !== null && this.record) {
                this.record = {...this.record, revision: answer.revision};
            }
            return Promise.all(this._readShownGroups("requested", {force: true}));
        }
        const {epoch, _turn: since} = this;
        const read = await this._raise("record.load", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            reason: "requested",
        }, {stale: () => epoch !== this.epoch});
        if (!read || read.answer !== "applied" || !read.record) return read;
        this._leaveTyped();
        this.record = read.record;
        this._takeSections(read.record);
        this._settleRead(read.record, since);
        this.requestComponentUpdate("conflict-reread");
        return read;
    }

    // The two the file editor asks of a host, and the capability that decides
    // whether the editor exists at all. Without it a file field shows what it
    // already holds, read-only -- the same arrangement as the record picker.
    get canUploadFiles() {
        return Boolean(this.hostPort?.capabilities?.includes("field-upload"));
    }

    getFieldUploads(field) {
        return this.uploads.get(String(field.key ?? "")) ?? [];
    }

    async startFieldUpload(field, items) {
        if (this.recordOnItsWay || (field?.entrySeat !== undefined && field.entrySeat !== this.entrySeat)) return null;
        const key = String(field.key ?? "");
        const chosen = Array.isArray(items) ? items : [];
        if (!chosen.length) return null;
        // Recorded before anything is sent, because the component is the only
        // thing that knows what the person chose: sf-file-upload fills its own
        // list and every render writes this one over it.
        // An image is drawn from the chosen file at once (renderImageEdit): the
        // stored one takes its place.
        const uploads = this.uploads;
        const queue = chosen.map((item) => (this._chosenHere(key, item) ? {...item, replaces: true} : item));
        uploads.set(key, [...this.getFieldUploads(field), ...queue]);
        this.requestComponentUpdate("uploads");

        for (const item of queue) {
            const answer = await this._raise("field.upload", {
                record_id: this.recordId || null,
                collection: this.collection || null,
                field: key,
                file: item.file ?? item,
            }, {stale: () => this.uploads !== uploads});
            // Another record or edit by now: the file was chosen in the one that is gone.
            if (this.uploads !== uploads) return null;
            const current = this.getFieldUploads(field);
            if (!answer) {
                // The card was off the page when it came: the rest was not sent.
                uploads.set(key, current.map((entry) => (queue.includes(entry) ? {...entry, state: "error", errorMessage: ""} : entry)));
                this._filesFailed += 1;
                this._fileSettled();
                return null;
            }
            // Removed or replaced by another image meanwhile.
            if (!current.includes(item)) continue;
            if (answer.answer === "applied" && answer.file) {
                // A stored file is a value change like any other: it joins what
                // the person has changed and waits for the save button. Nothing
                // about the record is written here. The field as it is now: a
                // save may have written another file meanwhile.
                const held = this.changed.has(key) ? this.changed.get(key) : this.asDrawn(this.fieldAt(key)?.field ?? field).value;
                const list = Array.isArray(held) ? held : held ? [held] : [];
                const own = this._chosenHere(key, item);
                if (!own) this.changed.set(key, [...list, answer.file]);
                else this.changed.set(key, Array.isArray(held) ? list.map((file) => (file === own ? answer.file : file)) : answer.file);
                this.uploads.set(key, current.filter((entry) => entry !== item));
                this.errors.delete(key);
            } else if (this._cancelled(answer)) {
                // The file the person changed their mind about is not in the list.
                if (this._chosenHere(key, item)) this.changed.delete(key);
                this.uploads.set(key, current.filter((entry) => entry !== item));
                this.errors.delete(key);
            } else {
                // Without the host's words the file's line says its own («Не
                // загрузился»), and nothing stands under the field.
                const words = this._hostWords(answer);
                this._filesFailed += 1;
                this.uploads.set(key, current.map((entry) => (entry === item
                    ? {...entry, state: "error", errorMessage: words}
                    : entry)));
                if (answer.answer === "refused") {
                    if (words) this.errors.set(key, words);
                    else this.errors.delete(key);
                }
            }
            this._fileSettled();
        }
        return this;
    }

    // The value drawn from the file itself while it is on its way.
    _chosenHere(key, item) {
        return [this.changed.get(key)].flat().find((held) => held?.file && held.file === item?.file) ?? null;
    }

    // The fields whose file is still on its way: unsaved, as what is typed (since 1.47.9).
    get _filesComing() {
        return [...this.uploads].filter(([, items]) => items.some((item) => !["error", "done"].includes(item.state))).map(([key]) => key);
    }

    _fileSettled() {
        for (const turn of this._filesTurns.splice(0)) turn();
        this.requestComponentUpdate("uploads");
    }

    // A save over a file on its way waits for it and sends everything together;
    // a file that does not arrive stops it, and what was entered stays. The
    // caller holds the promise in _saving: a way out taken meanwhile waits for it.
    async _saveAfterFiles(save) {
        const {uploads, _filesFailed: failed} = this;
        const wait = this._filesWait = {};
        const done = this.saveKeys.begin("field.upload");
        this.requestComponentUpdate("saving");
        while (this._filesWait === wait && this.uploads === uploads && this._filesFailed === failed && this._filesComing.length) {
            await new Promise((turn) => { this._filesTurns.push(turn); });
        }
        // Let go of: «Отменить», closing, another record.
        if (this._filesWait !== wait) return null;
        this._filesWait = null;
        done();
        this.requestComponentUpdate("saving");
        if (this.uploads !== uploads) return null;
        if (this._filesFailed === failed) return save();
        this.conflict ||= pageText(PROPERTY_VIEW_TEXT, "saveFailedText", this);
        this._focusSaveAgain();
        return null;
    }

    // The save after the wait, as what was pressed ("group", "create" or
    // "save"): the page may have turned the mode meanwhile. A group goes alone,
    // though its card is a form open all at once by then: what was entered
    // elsewhere in it is no part of that save and stays.
    _saveAs(pressed, options) {
        const {changed, openAll} = this;
        this._pressedAs = pressed;
        const own = openAll && pressed === "group" ? new Set(this._editedFields().map(({key}) => String(key ?? ""))) : null;
        const rest = [...changed].filter(([key]) => own && !own.has(key));
        for (const [key] of rest) changed.delete(key);
        try {
            return pressed === "group" ? this.saveGroup(options) : this.saveAll(options);
        } finally {
            for (const [key, value] of rest) changed.set(key, value);
            this._pressedAs = null;
        }
    }

    // An image that did not arrive has no «Повторить» of its own, and what is
    // drawn is not a stored file: the next save sends it again.
    _sendImagesAgain() {
        for (const [key, items] of [...this.uploads]) {
            const at = items.findIndex((item) => item.replaces && item.state === "error");
            const field = at < 0 ? null : this.fieldAt(key)?.field;
            if (field) this.retryFieldUpload(field, at);
        }
    }

    retryFieldUpload(field, index) {
        const key = String(field.key ?? "");
        const current = this.getFieldUploads(field);
        const item = current[Number(index)];
        if (!item) return null;
        this.uploads.set(key, current.filter((entry) => entry !== item));
        return this.startFieldUpload(field, [{...item, state: "process", progress: 0, errorMessage: ""}]);
    }

    // A reference value was activated. The component asks and decides nothing:
    // following the href would be routing for the consumer, and opening a window
    // itself would be deciding whether a half-edited window may be covered.
    async openReference(field, value) {
        if (!value || typeof value !== "object") return null;
        const answer = await this._raise("record.open", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            field: String(field.key ?? ""),
            value,
        }, {stale: () => !this.isConnected});
        // Vocabulary §5 open; sf-property-view-open-record follows once (aliases.json).
        this.sfEmit("open", {field: String(field.key ?? ""), value, answer: answer?.answer ?? null});
        if (answer && answer.answer !== "applied" && answer.reason !== "port-not-connected") {
            // A record that did not open is no state of this one: it stays ready.
            if (answer.reason === "host-threw" && this.record) this._setState("ready");
            this._sayAnswer(answer, "stateUnavailable");
        }
        return answer;
    }

    // Whether the panel is modeless where it floats (modal="false", view
    // round 32): sf-drawer modal="false", no scrim, nothing held.
    get modeless() {
        return Boolean(this.panel && this.getAttribute("modal") === "false" && this.wide && this.drawerStep !== "full");
    }

    // The drawer that carries this panel: a child of the element (the drawer
    // portals its content, not itself).
    _ownDrawerRoot() {
        const drawer = this._ownDrawer();
        return drawer?.getDrawerRoot?.() ?? drawer;
    }

    _startTitleFocus() {
        if (this._titleFocusUntil) return;
        this._titleFocusUntil = performance.now() + TITLE_FOCUS_WAIT_MS;
        document.addEventListener("focusin", this._onPanelFocusIn, true);
        document.addEventListener("pointerdown", this._onPanelAct, true);
        document.addEventListener("keydown", this._onPanelAct, true);
    }

    _endTitleFocus() {
        this._titleFocusUntil = 0;
        if (this._onPanelFocusIn) document.removeEventListener("focusin", this._onPanelFocusIn, true);
        if (this._onPanelAct) {
            document.removeEventListener("pointerdown", this._onPanelAct, true);
            document.removeEventListener("keydown", this._onPanelAct, true);
        }
    }

    // Gives the title the focus the drawer handed out on its own: the panel
    // itself (waiting for content) or its first control. A field it chose, a
    // focus the person moved, or a focus still outside the panel stays.
    _focusTitleFirst() {
        if (!this._titleFocusUntil) return;
        if (performance.now() > this._titleFocusUntil) return this._endTitleFocus();
        const drawer = this._ownDrawer();
        const root = this._ownDrawerRoot();
        const panel = root?.querySelector?.("[data-sf-drawer-panel]");
        const title = panel?.querySelector?.(".sf-property-view-panel .sf-property-view-title");
        const active = document.activeElement;
        if (!panel || !title || !active) return;
        // A docked column hands out no focus (sf-drawer: it is a part of the
        // page, not a window), so the focus stayed on the row that opened it
        // and the record was not reached from the keyboard (view round 5,
        // LV-9). The title takes it, as a window's does; a person typing in a
        // field outside keeps it. A modeless panel (modal="false", view round
        // 32) hands out no focus either, and its title takes it the same way. The ring is drawn for the keyboard only
        // (:focus-visible), and nothing with a tooltip is focused.
        if (!panel.contains(active)) {
            if (!(drawer?.dockColumn || drawer?.modal === false) || active.closest?.("input, textarea, select, [contenteditable], sf-input, sf-select, sf-textarea")) return;
            title.tabIndex = -1;
            title.focus({preventScroll: true});
            return;
        }
        // The title keeps the watch until the person acts or the wait ends: a
        // sheet on a phone hands its panel the focus a second time after its
        // slide-in, and that second pick took the focus off the title (LV-9).
        if (active === title) return;
        if (active.closest?.("input, textarea, select, [contenteditable], sf-input, sf-select, sf-textarea")) return this._endTitleFocus();
        if (active !== panel && active !== drawer?.firstFocusIn?.(panel)) return this._endTitleFocus();
        title.tabIndex = -1;
        title.focus({preventScroll: true});
    }

    // The record this panel was opened from, when its drawer is drawn inside
    // another panel at the same edge (sf-drawer's nesting, C157 (6)): that
    // panel's title, for the «← <Запись>» line over this one's.
    _recordName(record) {
        const name = record?.label || record?.title;
        return name ? String(name) : "";
    }

    _nestedLabel() {
        const below = this.panel ? this._ownDrawer()?.nestedUnder?.() : null;
        if (!below) return "";
        const owner = below.parentElement;
        if (owner && owner !== this && typeof owner.panelLabel === "string") {
            return owner.panelLabel || this._recordName(owner.record) || owner.recordId || this.backLabel;
        }
        return below.getAttribute("heading") || below.getAttribute("label") || this.backLabel;
    }

    _ownDrawer() {
        return [...this.children].find((child) => child.localName === "sf-drawer") ?? null;
    }

    // Read from the layer stack, not kept: how many panels of this component
    // stand below this one, and whether no window (a modal or another panel)
    // stands above it. A list or a menu opened inside the panel leaves it on top.
    get stackDepth() {
        const drawer = this._ownDrawer();
        if (!drawer || !hasLayer(drawer)) return 0;
        const panels = openLayers("panel").filter((owner) => owner?.parentElement?.localName === this.localName);
        return Math.max(0, panels.indexOf(drawer));
    }

    get isTopPanel() {
        const drawer = this._ownDrawer();
        return Boolean(drawer && hasLayer(drawer) && !hasLayerAbove(drawer, ["modal", "panel"]));
    }

    // What a panel's three controls do, and all three are the host's decisions
    // announced rather than carried out here. The component closes itself, says
    // what was copied, and says what should be opened; where a window goes, and
    // whether it may close over unsaved edits, belongs to whoever placed it.
    closePanel(reason = "close", {asked = false} = {}) {
        // Kept open for a save on its way, the field typed in keeps the focus.
        const sent = this._saveOnItsWay();
        if (sent) {
            this._commitTyping();
            this._askFields();
        } else this._commitFocusedEntry();
        const unsaved = this._laterFields();
        const hostAsks = this.openAll && !this.editAll;
        // Unsaved entries are asked about first (C159 (6)); a delete and a
        // cancel of a create surface are the host's to decide.
        if (unsaved && !asked && reason !== "deleted" && !hostAsks) return this._askLeave({kind: "close", reason});
        // The same save already on its way: no question, the card closes once
        // it applies, and at once when closing is asked for again.
        if (sent && !unsaved && !asked && reason !== "deleted") {
            const held = this._holdLeave({kind: "close", reason});
            if (held) return held;
        }
        // A cancelable request (vocabulary §5 close, standard 1.3.8 §19.3): the
        // page decides whether it closes; a listener may refuse it.
        const allowed = this.sfEmit("close", {reason, record_id: this.recordId || null, unsaved_fields: unsaved, asked: Boolean(asked)}, {cancelable: true});
        if (allowed) {
            this._releaseSave();
            // Let go of: a card opened again on this record shows the record.
            if (sent && !hostAsks) this._dropEntries();
        }
        return allowed ? {outcome: "applied"} : {outcome: "refused", reason: "prevented"};
    }

    // «Сохранить изменения?» -- no block's name (owner decision C462).
    // The edited group asks. Where it is not drawn -- another section chosen since,
    // the list of sections in a side panel, a view without it, a rare one hidden
    // again -- the question was nowhere: the foot asks.
    get switchAtFoot() {
        if (!this.switchAsk || !this.editing || this.openAll || this.configuring) return false;
        const {section: key, group} = this.editing;
        const sections = this.visible(this.sections);
        const section = sections.find((entry) => String(entry.key) === key);
        if (!section || !this.visible(section.groups).some((entry) => String(entry.key) === group)) return true;
        if (this.sectionsFeed || sections.length < 2) return false;
        return (this.sectionsLayout === "level" ? this.phoneSection : this.selectedSection) !== key;
    }

    get switchQuestion() {
        if (!this.switchAsk || !this.editing) return "";
        return pageText(PROPERTY_VIEW_TEXT, "switchUnsavedPlainText", this);
    }

    // What would be lost by closing: every changed field, and every entry that
    // is not a value yet -- a masked text not filled in is work the person did,
    // though there is nothing to save (Larena acceptance, 2026-10-22: Esc after
    // an entry closed without asking).
    // Read by a page that leaves by itself (the browser's Back, open-full), it counts a text
    // its field did not take or has not said yet too, and leaves the focus where it is.
    get unsavedFields() {
        const keys = new Set([...this.changed.keys(), ...this.inputErrors.keys(), ...this._filesComing]);
        const typed = this._typedNow();
        const unsaid = typed && !typed.said && !typed.sent ? this._fieldTyped(typed)?.key : undefined;
        if (unsaid !== undefined) keys.add(unsaid);
        for (const field of this._askedFields()) {
            const key = String(field.key ?? "");
            const root = keys.has(key) || field.readonly === true || this.fieldDisabled(field) ? null : this._fieldRoot(key);
            if (root && fieldRefusal(root, {changed: false})) keys.add(key);
        }
        return keys.size;
    }

    // A field reports its value when it loses focus, so a time typed and left
    // focused is not counted until then. Closing takes the focus first, and the
    // field reports before the count is read.
    _commitFocusedEntry() {
        let active = document.activeElement;
        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
        const panel = this.panel ? this.panelContent() : null;
        if (active && (this.contains(active) || panel?.contains(active))) active.blur?.();
        // An entry its field refuses is no change, and still work the person did.
        this._askFields();
    }

    // The same for a save's answer that comes while the person types: the field
    // reports, and the focus stays where it is.
    _commitTyping({stay = true} = {}) {
        let active = globalThis.document?.activeElement;
        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
        if (!active?.matches?.("input, textarea, [contenteditable]")) return;
        this._commitFocusedEntry();
        if (stay && active.isConnected && !active.disabled) active.focus({preventScroll: true});
    }

    // An answer to a save finds a text being typed: it is left to the person. Said for them it
    // would be marked as wrong half typed. Anything else is said as ever, and asked about.
    _leaveTyped() {
        this._typing = null;
        const typed = this._typedNow();
        const at = typed?.sent ? null : this._fieldTyped(typed);
        if (at?.control) {
            this._typing = {seat: this.entrySeat, ...at, said: typed.said};
            this._stand(at.key, at.control);
        }
        // A field no control answers for says its text now, or it is drawn over; a search or a
        // new name is drawn by no answer. Where nothing
        // was typed there is nothing to say: leaving a field and entering it again would
        // select what a number with steppers holds, and the next letter take its place.
        else if (at) this._commitTyping();
        // One marked before stays asked.
        const key = this._typing?.key;
        this._askFields(this.askedErrors.has(key) ? null : key);
    }

    // The field a box typed in is of, {key, control}: none for a search or a new name.
    _fieldTyped(typed) {
        for (const field of !typed ? [] : this.quick ? [this.fieldAt(this.quick.key)?.field].filter(Boolean) : this._askedFields()) {
            const key = String(field.key ?? "");
            const at = typed.indexOf(this._fieldRoot(key));
            if (at >= 0) return {key, control: typed.slice(0, at + 1).findLast((node) => node.localName?.startsWith("sf-") && node.validity)};
        }
        return null;
    }

    // A save the page asks for finds the box not left, as a press of Save never does: its
    // text is said first, sent with the rest or refused by its field. Not by a save that
    // waited for a file: what is typed since then is the person's.
    _sayTyped() {
        const typed = this._typedNow();
        if (this._pressedAs || typed?.said || !this._fieldTyped(typed)) return;
        this._commitTyping();
        typed.said = true;
        this._typed = typed;
    }

    // What is typed in and not left: its path from the box out. A
    // control may say a letter from its own node (a number with steppers), the box within it.
    _typedNow() {
        let active = globalThis.document?.activeElement;
        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
        const box = this._typed?.[0];
        return active && (box === active || box?.contains?.(active)) ? this._typed : null;
    }

    // The text is said once its box is left, or says its change itself: from then on its
    // field is as any other, and asked as an answer would have asked it.
    _heardTyped(event) {
        const path = event.composedPath();
        if (event.type === "input") {
            this._typed = path;
            return;
        }
        const box = this._typed?.[0];
        if (box !== path[0] && !box?.contains?.(path[0])) return;
        const {_typing: at} = this;
        this._typed = null;
        if (at) setTimeout(() => {
            if (this._typing !== at) return;
            this._typing = null;
            if (at.seat !== this.entrySeat) return;
            this.askedErrors.ask(this.fieldAt(at.key)?.field);
            this._settleStanding();
        });
    }

    // What a person pastes is a page they can open, so the host's address is
    // resolved against the page it is read on (owner, 2026-10-08). The event
    // still carries the host's own address, because that is what the host knows
    // the record by.
    get addressUrl() {
        const address = this.address;
        if (!address) return null;
        try {
            return new URL(String(address), globalThis.location?.href).href;
        } catch {
            return String(address);
        }
    }

    // Copying is the Framework's clipboard (core/js/clipboard.js, with its
    // fallback for a browser that refuses the clipboard); the «⋯» row that
    // asks for it says the result in the panel's status line, read out
    // politely, and the event carries it to the host.
    copyControl() {
        return null;
    }

    get addressCopied() {
        return this._addressCopied === true;
    }

    announceAddressCopy(copied) {
        const address = this.address;
        this.dispatchEvent(new CustomEvent("sf-view-properties-address-copy", {
            bubbles: true, composed: true,
            detail: {address, url: this.addressUrl ?? address, copied, record_id: this.recordId || null},
        }));
        return copied;
    }

    async copyAddress() {
        if (!this.address) return null;
        let copied = false;
        try {
            copied = Boolean(await globalThis.SF.copyText(this.addressUrl ?? String(this.address)));
        } catch {
            copied = false;
        }
        this._addressCopied = copied;
        if (copied) {
            this.message = this.linkCopiedLabel;
            this.requestComponentUpdate("address-copied");
            clearTimeout(this._copiedTimer);
            this._copiedTimer = setTimeout(() => {
                this._addressCopied = false;
                if (this.message === this.linkCopiedLabel) this.message = "";
                this.requestComponentUpdate("address-copied");
            }, COPY_FEEDBACK_MS);
        }
        this.announceAddressCopy(copied);
        return copied;
    }

    openFullPage() {
        const address = this.address;
        if (!address) return null;
        // An intent, not a navigation: the component does not know whether the
        // consumer routes by href, by a client router or by replacing a region.
        // Vocabulary §5 open-full {id}; the address and record_id stay for the
        // listeners that read them.
        this.sfEmit("open-full", {id: this.recordId || null, address, record_id: this.recordId || null});
        return this;
    }

    // The phone's two screens. Opening a section also selects it, so leaving the
    // phone arrangement lands on the section the person was last reading rather
    // than on the first one.
    openPhoneSection(key) {
        const name = String(key);
        if (!this.sections.some((section) => String(section.key) === name)) return false;
        this.phoneSection = name;
        this.selectSection(name);
        this.requestComponentUpdate("phone-section");
        return true;
    }

    closePhoneSection() {
        if (this.phoneSection === null) return false;
        this._leaveFields();
        this.phoneSection = null;
        this.requestComponentUpdate("phone-section");
        return true;
    }

    get phoneSectionLabel() {
        const current = this.sections.find((section) => String(section.key) === this.phoneSection);
        return current ? String(current.label ?? current.key) : "";
    }

    // S-A 3 (VL-86): on a phone a horizontal swipe over the fields turns to
    // the next or the previous section, as the tabs above do. Touch and pen
    // only; never from a control, a field or a box that scrolls sideways
    // (a wide block keeps its own scroll and hands nothing on at its edge);
    // the motion must be clearly horizontal (the vertical page scroll wins).
    sectionSwipeStart(event) {
        this._swipe = null;
        // Read as the feed (C456) a section is reached by scrolling: no swipe.
        if (this.sectionsLayout !== "phone" || this.configuring || this.editing || this.sectionsFeed) return;
        if (!["touch", "pen"].includes(event.pointerType)) return;
        if ((this.sections?.length ?? 0) < 2) return;
        const target = event.target;
        if (target?.closest?.("input, textarea, select, button, a[href], [contenteditable], [role=slider], sf-input, sf-select, sf-input-textarea, [data-sf-sortable-handle]")) return;
        for (let node = target; node && node !== event.currentTarget; node = node.parentElement) {
            const style = globalThis.getComputedStyle?.(node);
            if (style && /(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1) return;
        }
        this._swipe = {x: event.clientX, y: event.clientY, id: event.pointerId, t: event.timeStamp};
        // The phone panel follows a finger toward its edge to close (C157 (4))
        // and takes the pointer while it does, so the rest of the gesture is
        // read on the window. On the first section the drag toward the edge
        // still closes the panel (there is no section before it); on any other
        // the swipe is the section's, and the panel does not start its drag.
        const shown = this.sections.filter((section) => !section.hidden);
        const list = shown.length ? shown : this.sections;
        if (list.findIndex((section) => String(section.key) === this.selectedSection) > 0) event.stopPropagation();
        this._swipeListen(true);
    }

    _swipeListen(on) {
        this._swipeHandlers ??= {
            pointermove: (event) => this.sectionSwipeMove(event),
            pointerup: (event) => this.sectionSwipeEnd(event),
            pointercancel: () => this.sectionSwipeEnd(null),
        };
        for (const [type, handler] of Object.entries(this._swipeHandlers)) {
            if (on) globalThis.addEventListener?.(type, handler, true);
            else globalThis.removeEventListener?.(type, handler, true);
        }
    }

    sectionSwipeMove(event) {
        const swipe = this._swipe;
        if (!swipe || event.pointerId !== swipe.id) return;
        const dx = event.clientX - swipe.x;
        const dy = event.clientY - swipe.y;
        // A vertical start is a scroll: the swipe is given up.
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
            this._swipe = null;
            this._swipeListen(false);
        }
    }

    // A phone's tabs scroll sideways (view round 28): a section chosen by the
    // host, a swipe or a new language would be written as the tabs'
    // active-index, which selects the tab but leaves it where it stands, off
    // the row's edge. The tabs' own action go-to selects it and scrolls it into
    // view; it runs before the drawing, which then writes the same index, and
    // reports nothing, so no change comes back here. A tab the person pressed
    // is already the selected one and the action refuses it as current.
    _bringTabIntoView(key) {
        if (this.sectionsLayout !== "phone" || this.sectionsFeed || this.configuring) return;
        const root = this.panel ? this.panelContent?.() : this;
        const tabs = root?.querySelector?.("sf-tabs.sf-property-view-tabs[data-phone-tabs]");
        if (typeof tabs?.goTo !== "function") return;
        const at = this.visible(this.sections).findIndex((section) => String(section.key) === key);
        if (at >= 0) tabs.goTo(at);
    }

    sectionSwipeEnd(event) {
        const swipe = this._swipe;
        this._swipe = null;
        this._swipeListen(false);
        if (!swipe || !event || event.pointerId !== swipe.id) return;
        const dx = event.clientX - swipe.x;
        const dy = event.clientY - swipe.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        const shown = this.sections.filter((section) => !section.hidden);
        const list = shown.length ? shown : this.sections;
        const at = list.findIndex((section) => String(section.key) === this.selectedSection);
        const rtl = globalThis.getComputedStyle?.(this)?.direction === "rtl";
        const step = (dx < 0) !== rtl ? 1 : -1;
        const next = list[Math.max(0, Math.min(list.length - 1, (at < 0 ? 0 : at) + step))];
        if (next && String(next.key) !== this.selectedSection) this.selectSection(String(next.key));
    }

    selectSection(key, {quiet = false} = {}) {
        this._bringTabIntoView(String(key));
        this._askFields();
        this._noteFormMarks();
        const previous = this.selectedSection;
        this.selectedSection = String(key);
        this._keepFormEntries();
        this._forgetGoneEntries();
        this.requestComponentUpdate("section");
        // Read as the feed (C456), every section is drawn: the choice
        // scrolls its heading to the line under the head.
        if (this.sectionsFeed) {
            this._writeSectionAddress(this.selectedSection);
            // The host wrote it (quiet): the card lands on it as at opening;
            // the person chose it: it scrolls there, and the spy follows.
            const key = this.selectedSection;
            if (quiet) this.whenRendered?.(() => this._landFeed(key), {next: true});
            else {
                this._endFeedLanding();
                this.whenRendered?.(() => this._scrollToSection(key), {next: true});
            }
        }
        // A section that starts reads the groups it has not read at this
        // revision (port 1.15.0, group-load).
        this._readShownGroups("started");
        if (!quiet) this._sectionChanged(previous);
        return this;
    }

    // The four the edit template asks for when it builds a record picker. The
    // picker renders only when a host can serve candidates; without them the
    // template returns nothing and the field falls back to its value read-only,
    // which is what a 1.0.0 host gets.
    get canPickRecords() {
        return Boolean(this.hostPort?.capabilities?.includes("field-options"));
    }

    getFieldOptionsPage(field) {
        return this.optionPages.get(String(field.key ?? "")) ?? null;
    }

    getFieldOptionSearch(field) {
        return this.optionSearches.get(String(field.key ?? "")) ?? "";
    }

    setFieldOptionSearch(field, text) {
        this.optionSearches.set(String(field.key ?? ""), String(text ?? ""));
        return this;
    }

    async loadFieldOptions(field, {cursor = null, search = "", quiet = false} = {}) {
        const key = String(field.key ?? "");
        const previous = this.optionPages.get(key);
        // A new search starts a new list; a cursor continues the one on screen.
        const items = cursor && Array.isArray(previous?.items) ? previous.items : [];
        // `quiet` is the page the group asks for as it opens. It is not announced,
        // because a consumer saw «Загрузка записей» standing under four closed
        // fields at once; an error always is.
        this.optionPages.set(key, {items, status: "loading", quiet,
            nextCursor: previous?.nextCursor ?? null});
        this.requestComponentUpdate("options");
        // Dropped when the record changes, or when a newer search or page for this
        // same field is in flight -- and not when another field is read.
        const recordEpoch = this.epoch;
        const fieldEpoch = (this.optionEpochs.get(key) ?? 0) + 1;
        this.optionEpochs.set(key, fieldEpoch);
        const answer = await this._raise("field.options", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            field: key,
            cursor,
            search: String(search ?? ""),
            // The reference list a lookup chooses from, and how many to answer
            // with (port 1.14.0). Sent only to a host that reads them: the
            // payload of an earlier port is closed.
            ...(versionAtLeast(this.hostPort?.version, "1.14.0")
                ? {...(field.source ? {source: String(field.source)} : {}), limit: OPTIONS_PAGE_LIMIT}
                : {}),
        }, {stale: () => recordEpoch !== this.epoch || fieldEpoch !== this.optionEpochs.get(key)});
        if (!answer) return null;
        if (answer.answer !== "applied") {
            // A refusal and an unavailability are different answers and a person
            // can act on only one of them. «Refused» means this field has no
            // candidates to offer -- a relation whose owner package is absent --
            // so a retry would fail for ever and an empty picker over an existing
            // value reads as the value being gone. The field falls back to its
            // value, read-only. «Unavailable» means not now, so the retry stays.
            const refused = answer.answer === "refused";
            this.optionPages.set(key, {
                items,
                status: refused ? "unsupported" : "error",
                quiet: false,
                nextCursor: null,
            });
            this.requestComponentUpdate("options");
            return answer;
        }
        const page = answer.options_page ?? {};
        const arrived = Array.isArray(page.items) ? page.items : [];
        this.optionPages.set(key, {
            items: cursor ? [...items, ...arrived] : arrived,
            status: "ready",
            quiet: false,
            // Opaque: sent back exactly as it arrived, never constructed here.
            nextCursor: page.next_cursor ?? null,
            total: page.total ?? null,
        });
        this.requestComponentUpdate("options");
        return answer;
    }

    // `undefined` takes a change back: the person erased what they typed into a
    // write-only field (a password), and a save must carry nothing for it --
    // not an empty value that would clear what the host keeps.
    changeField(field, value) {
        if (this.entriesWait || (field?.entrySeat !== undefined && field.entrySeat !== this.entrySeat)) return this;
        const key = String(field.key ?? "");
        this.standing?.delete(key);
        // A control that says its text by the letter has said it: nothing is left in it alone.
        if (this._typed && field?.entrySeat !== undefined) this._typed.said = true;
        // Back to what the record holds is no change. A control is drawn with
        // the change it made, so it compares a later entry with that and not
        // with the record: a time put back to the stored one was written.
        // Nor with what a create was sent, drawn until the record is read, nor
        // with what a save not answered yet carried: the host may hold that by now.
        const stored = !this._inDoubt(key) && value !== undefined
            && (Object.hasOwn(field ?? {}, "value") && JSON.stringify(value) === JSON.stringify(field.value ?? null)
                || field?.entrySeat !== undefined && sameMoment(field, value));
        const held = this.changed.has(key) ? JSON.stringify(this.changed.get(key)) : undefined;
        if (value === undefined || stored) this.changed.delete(key);
        else this.changed.set(key, value);
        // Any change of a value is a new client key, even one put back later.
        const entered = (this.changed.has(key) ? JSON.stringify(this.changed.get(key)) : undefined) !== held;
        if (entered) this.saveKeys.forget();
        this.errors.delete(key);
        this.lostWords?.delete(key);
        // An image taken out or replaced: its file on the way is of no use.
        const uploads = this.uploads.get(key);
        if (uploads?.some((item) => item.replaces && !this._chosenHere(key, item))) {
            this.uploads.set(key, uploads.filter((item) => !item.replaces || this._chosenHere(key, item)));
            this._fileSettled();
        }
        // Another value the page gives to a field not on screen: the mistake was of the one
        // before it, and there is no control to ask. A control says whose it is (entrySeat).
        const typed = field?.entrySeat !== undefined;
        if (entered && !typed && this.inputErrors?.has(key) && !this._fieldRoot(key)) {
            for (const held of [this.inputErrors, this.controlErrors, this.askedErrors]) held.delete(key);
        } else if (this.askedErrors.has(key)) {
            this._typedKey = typed ? key : null;
            this.askedErrors.ask(field, {typed});
            this._typedKey = null;
            // Given by the page, the value reaches the control as it draws itself again.
            const control = entered && !typed ? this.askedErrors.held.get(key) : null;
            control?.whenRendered?.(null, {next: true}).then(() => {
                if (this.askedErrors.held.get(key) === control) this._askAnew(key);
            });
        }
        // A field this change hides is asked while it is on the page.
        if (entered) for (const gone of this._hiddenByCondition?.() ?? []) {
            if (this._fieldRoot(gone)) this.askedErrors.ask(this.fieldAt(gone)?.field);
        }
        // A confirmation described the save as it stood; an entry changed after
        // it is a different save, and the question goes until save is pressed again; the
        // group asked for with it is asked for again.
        if (this.confirmation) this._switchAfterSave = null;
        this.confirmation = null;
        this._forgetGoneEntries();
        this.requestComponentUpdate("changed");
        return this;
    }

    _clearInputs() {
        // The files chosen in this edit go with it: one that arrives later is
        // written nowhere.
        if (this.uploads?.size) {
            this.uploads = new Map();
            this._fileSettled();
        }
        this.inputErrors.clear();
        this.controlErrors.clear();
        this.askedErrors.clear();
    }

    // A field control that knows its entry is not a value yet (port 1.16.0,
    // consumer simai.main): a masked string that does not fill its mask. The
    // renderer set tells the host through setFieldError(field, message) on
    // every keystroke, and null once the text is complete or cleared. Such an
    // entry is held in inputErrors, so the same rule stops both saves -- group.save and
    // record.save («Изменить всё») -- and Save is drawn disabled while any field
    // of the surface is incomplete. Each field is its own key, so one masked
    // field completed does not release another still incomplete. What was typed
    // is the change itself (the set writes the text as shown) and is kept.
    reportFieldError(field, message) {
        if (this.entriesWait || (field?.entrySeat !== undefined && field.entrySeat !== this.entrySeat)) return this;
        const key = String(field?.key ?? "");
        if (!key) return this;
        const before = this.inputErrors.get(key);
        if (message) {
            this.inputErrors.set(key, String(message));
            this.controlErrors.add(key);
        } else if (this.controlErrors.has(key)) {
            this.inputErrors.delete(key);
            this.controlErrors.delete(key);
        }
        if (this.inputErrors.get(key) !== before) this.requestComponentUpdate("errors");
        return this;
    }

    // A field that knows its entry is wrong and reports nothing (a number past
    // its bounds, a date it does not take) is asked before the card acts on
    // what is typed: a save, closing, another section. What it says is held as
    // an entry that is not a value, by the same rule and in the same place. A
    // field not drawn now keeps what it said while it was.
    _askFields(but = null) {
        const at = this.quick ? this.fieldAt(this.quick.key)?.field : null;
        this.askedErrors.askAll((this.quick ? [at].filter(Boolean) : this._askedFields()).filter((field) => String(field.key ?? "") !== but));
    }

    // The fields edited, and one a mistake is held for that is only out of sight (a
    // rare one hidden again): not one its condition hides, which is not sent.
    _askedFields() {
        const hidden = this.askedErrors.held?.size ? this._hiddenByCondition() : null;
        const held = hidden ? [...this.askedErrors.keys()].filter((key) => !hidden.has(key)).map((key) => this.fieldAt(key)?.field).filter(Boolean) : [];
        return [...this._editedFields(), ...held];
    }

    // Fields go off the page, or are drawn anew: what one refuses is in its control
    // alone, so it is asked while it is there, and its mistake holds the save.
    _leaveFields() {
        // A text not left yet is in its box alone: it is said while there is one.
        if (this._typedNow()) this._commitTyping();
        else this._askFields();
        this._noteFormMarks();
        this._forgetGoneEntries();
    }

    // The fields sf-form marks as wrong now. Made anew, the form remembers none, and
    // the reason was gone till Save (which was held all the same).
    _noteFormMarks() {
        const form = this.formEdit ? this._formOf(this.formEdit.group) : null;
        if (!form?.controlOf || form.isRendered === false) return;
        const keys = this.formEdit.fields.map(({key}) => key).filter((key) => !this.lostWords.has(key) && (form.controlOf(key)?.hasAttribute?.("invalid")
            || form.querySelector?.(`.sf-form-field[data-key="${CSS.escape(key)}"] .sf-form-error`)));
        this._formMarks = {form, keys, seat: this.entrySeat};
    }

    // The form is there again: it checks those fields and the ones that hold the save, by
    // its own words, once their controls have drawn themselves; no other field, and the
    // focus stays. What the host refused, which no check finds, the card says on the control.
    _markFormAgain() {
        const marks = this._formMarks;
        const form = this.formEdit ? this._formOf(this.formEdit.group) : null;
        if (!marks || !form) return;
        this._formMarks = null;
        if (marks.seat !== this.entrySeat) return;
        const anew = form !== marks.form;
        // Made anew by a turn of the sections (tabs into a column), it is given what was typed.
        const {fields, value} = this.formEdit;
        if (anew && fields.some(({key}) => this.changed.has(key) && JSON.stringify(this.changed.get(key)) !== JSON.stringify(value[key]))) {
            this._formMarks = marks;
            this._keepFormEntries();
            this.requestComponentUpdate("form");
            this.whenRendered(() => this._markFormAgain(), {next: true});
            return;
        }
        if (!form.recheck) return;
        // The same one, given its values again (the feed turned to a section), forgot them too.
        const keys = [...new Set([...marks.keys, ...(anew ? this.askedErrors.keys() : [])])];
        const late = keys.map((key) => form.controlOf(key)).filter((control) => control?.isRendered === false);
        Promise.all(late.map((control) => control.whenRendered())).then(() => {
            if (!form.isConnected || marks.seat !== this.entrySeat) return;
            for (const key of keys) {
                const reason = key === REASON_KEY && !this._reasonValue();
                const words = reason ? pageText(PROPERTY_VIEW_TEXT, "reasonRequiredText", this) : this.errors.get(key);
                if (!reason) form.recheck(key);
                if (words && words !== this.requiredErrorText) this._sayOnControl(form.controlOf(key), words);
            }
        });
    }

    // Until the field is changed; the form takes no mark off that it has not put.
    _sayOnControl(control, words) {
        if (!control || control.hasAttribute("invalid")) return;
        control.setAttribute("error-message", words);
        control.setAttribute("invalid", "");
        control.addEventListener("change", () => {
            if (control.getAttribute("error-message") === words) for (const name of ["invalid", "error-message"]) control.removeAttribute(name);
        }, {capture: true, once: true});
    }

    // The same where the page or the window does it, and nothing was pressed: rare fields
    // hidden by the attribute are drawn still, and asked as they were.
    _leaveDrawn() {
        this._rareDrawn = true;
        try {
            this._leaveFields();
        } finally {
            this._rareDrawn = false;
        }
    }

    _widthChanged(wide) {
        this._leaveFields();
        this.wide = wide;
        // Leaving the phone arrangement leaves its navigation behind: a section
        // screen is a phone idea, and keeping the state would show a desktop a
        // single section with a back arrow and no way to see the others.
        if (wide) this.phoneSection = null;
        this.requestComponentUpdate("viewport");
    }

    // What a field refused is held in its control. The control gone and the field drawn
    // anew (its section opened again, its condition met again) or hidden by its condition,
    // the entry is no more: its mistake stood under a right value and shut Save. In a
    // section not open it holds the save, as before.
    _forgetGoneEntries() {
        if (!this.askedErrors.held?.size && !this.lostWords.size && !this._formMarks) return;
        const look = () => {
            const now = () => {
                this._askGone();
                this._markFormAgain();
            };
            if (!this._letStandingGo()) return now();
            // Given its values, the form forgets its marks, and a date a text of another one.
            this.whenRendered(() => {
                const form = this.formEdit ? this._formOf(this.formEdit.group) : null;
                if (!form?.requestComponentUpdate) return now();
                form.whenRendered(now, {next: true});
                form.requestComponentUpdate("value");
            }, {next: true});
        };
        this.whenRendered(() => {
            // sf-form draws its fields after the card.
            const form = this.formEdit ? this._formOf(this.editing?.group) : null;
            if (form?.isRendered === false) form.whenRendered(look);
            else look();
        }, {next: true});
    }

    _askGone() {
        const edited = new Set(this._askedFields().map((field) => String(field.key ?? "")));
        for (const [key, control] of [...this.askedErrors.held]) {
            if (control.isConnected) continue;
            if (this.controlErrors.has(key)) this.askedErrors.delete(key);
            // Another cell of the same field may be wrong as well.
            else if (edited.has(key) && this._fieldRoot(key)) this._askAnew(key);
            else if (!edited.has(key)) this._askAnew(key, false);
        }
        this._sayLost();
    }

    // The form goes on with the record's value of a field whose control is gone.
    _letStandingGo() {
        const gone = this.formEdit ? [...this.standing].filter(([, {control}]) => !control.isConnected) : [];
        if (!gone.length) return false;
        for (const [key] of gone) this.standing.delete(key);
        this.formEdit = this._formEditOf(this.formEdit.section, this.formEdit.group);
        this._keepFormEntries();
        this.requestComponentUpdate("form");
        return true;
    }

    // What a field said of a text that went with its control and could not be given back to it
    // (a date is, FieldAsking): drawn anew the field has the day before it, and says these
    // words under it, so the text is not lost in silence. No mistake: it holds no save and is
    // not counted. Till the field is changed, the save applies, or the entries are let go of
    // (entrySeat).
    get lostWords() {
        if (!this._lost || this._lost.seat !== this.entrySeat) this._lost = {seat: this.entrySeat, words: new Map()};
        return this._lost.words;
    }

    // Not `shown`: its condition hides the field, which holds nothing then.
    _askAnew(key, shown = true) {
        const field = this.fieldAt(key)?.field;
        const control = this.askedErrors.held.get(key);
        const said = this.inputErrors.get(key);
        if (!shown) this.askedErrors.hold(key, null);
        else if (this.askedErrors.ask(field)) return;
        // A value the field gave is still in it, and right by now.
        if (!said || this.askedErrors.has(key) || control.isConnected || String(control.sfFormValue?.() ?? "") !== "") return;
        this.lostWords.set(key, said);
        this._sentWords?.delete(key);
        // Beside Save it said what holds the save.
        if (this.conflict === `${field?.label ?? key}: ${said}`) this.conflict = null;
        this._sayLost();
        this.requestComponentUpdate("errors");
    }

    // The card draws the words itself; in a group sf-form draws they are put on the control.
    _sayLost() {
        for (const [key, words] of this.lostWords) {
            const root = this._fieldRoot(key);
            root?.addEventListener?.("change", this._lostTouched, true);
            if (!root || !this.formEdit || root.hasAttribute("invalid")) continue;
            root.setAttribute("error-message", words);
            root.setAttribute("invalid", "");
        }
    }

    // The words said since the save on its way was sent: its answer takes none of them.
    _wordsSince() {
        return [...this.lostWords ?? []].filter(([key]) => !this._sentWords?.has(key));
    }

    // A text its field refused while the save was on its way, or the words of one that is
    // gone, keeps the edit open. It is no value, so never a change: the next save carries
    // nothing for it. A field the
    // answer left out has nowhere to say it.
    _heldSince() {
        return [this._typing?.said ? null : this._typing?.key, ...this.askedErrors.keys(), ...this._wordsSince().map(([key]) => key)].some((key) => key && this.fieldAt(key));
    }

    _touchLost(root) {
        for (const [key, words] of [...this.lostWords]) {
            if (this._fieldRoot(key) !== root) continue;
            this.lostWords.delete(key);
            if (this.formEdit && root.getAttribute("error-message") === words) for (const name of ["invalid", "error-message"]) root.removeAttribute(name);
            this.requestComponentUpdate("errors");
        }
    }

    // Where a field is asked. Drawn anew, a control judges its value once it has drawn
    // itself, after the card: asked before, it had nothing to say, and the mistake held
    // was let go of. Till then the field is as one not drawn, and it is asked after.
    // Typed into, it judges at once, drawn or not.
    _askedRoot(key) {
        const root = this._fieldRoot(key);
        if (!root || this._typedKey === key || !this.askedErrors.has(key)) return root;
        const all = [root, ...(root.querySelectorAll?.("*") ?? [])].filter((node) => node.localName?.startsWith("sf-") && node.validity);
        const late = all.filter((node) => node.isRendered === false && !all.some((outer) => outer !== node && outer.contains(node)));
        if (!late.length) return root;
        Promise.all(late.map((node) => node.whenRendered())).then(() => {
            if (this.askedErrors.has(key)) this._askAnew(key);
        });
        return null;
    }

    _fieldAsking() {
        return new FieldAsking({
            errors: this.inputErrors, reported: this.controlErrors,
            rootOf: (key) => this._askedRoot(key), fieldOf: (key) => this.fieldAt(key)?.field,
            isOff: (field) => this.fieldDisabled(field), isChanged: (key) => this.changed.has(key),
            update: () => {
                this._settleStanding();
                this.requestComponentUpdate("errors");
            },
            back: (key) => {
                // Beside Save it was named while its field was out of sight.
                if (this.conflict === `${this.fieldAt(key)?.field?.label ?? key}: ${this.inputErrors.get(key)}`) this.conflict = null;
                if (this.formEdit) this._formOf(this.formEdit.group)?.recheck?.(key);
                // Drawn anew at once, it still has the value the text stood over: another one
                // from the record takes the text's place at the next render.
                const held = this.standing.get(key);
                const control = this.askedErrors.held.get(key);
                if (held && control && !held.control.isConnected && String(control.value ?? "") === String(held.value ?? "")) this.standing.set(key, {control, value: held.value});
                this.requestComponentUpdate("errors");
            },
        });
    }

    // Whether a field's condition turns it off now (port 1.14.0 when.enabled).
    // The renderer set draws such a field disabled where it draws disabled and
    // read-only apart -- a choice as buttons (port 1.16.0) -- and as read-only
    // everywhere else, as before.
    fieldDisabled(field, values = this.fieldValues()) {
        return Boolean(field?.when) && !fieldConditions(field, values).enabled;
    }

    // Which fields in a group are picked from a list the host pages rather than
    // typed. A lookup that brought its list inline is chosen from in place and
    // asks for nothing. A field its condition hides now still has its first page
    // asked for: the condition can change at any keystroke, and a picker that
    // appears empty is the broken-looking case this read exists to avoid.
    _referenceFields(section, group) {
        const current = this.sections.find((entry) => String(entry.key) === String(section));
        const found = this.visible(current?.groups).find((entry) => String(entry.key) === String(group));

        return this.visible(found?.fields, {conditions: false})
            .filter((field) => PAGED_TYPES.includes(field.propertyType || field.type))
            .filter((field) => !((field.propertyType || field.type) === "lookup"
                && Array.isArray(field.options) && field.options.length > 0));
    }

    editGroup(section, group, {focus = null} = {}) {
        if (!this.mayEdit || this.recordOnItsWay) return this;
        // Another group's «Изменить» over unsaved entries (view round 32, item
        // 4; Larena save-placement study §3): the entries were dropped without
        // a word and without the cancel event. The edited group asks first --
        // Save, Don't save, Cancel -- and the other group opens on the answer.
        const other = this.editing && !this.openAll && !this.editAll
            && (this.editing.section !== String(section) || this.editing.group !== String(group));
        const target = {section: String(section), group: String(group), focus: focus === null || focus === undefined ? null : String(focus)};
        if (other) {
            this._commitFocusedEntry();
            if (this._laterFields()) {
                this.leaving = null;
                // Asked under the group, which may be in a section not open now.
                this._showSection(this.editing.section);
                this.switchAsk = target;
                if (this.confirmation) this._switchAfterSave = null;
                this.confirmation = null;
                this._focusSwitchAfterRender = "ask";
                this.requestComponentUpdate("switch");
                this._withdrawAsk("switchAsk");
                return this;
            }
        }
        // The save of that group, or of a value's window, on its way: this one
        // opens once it applies.
        if ((other || this.quick) && this._holdLeave({kind: "switch", ...target})) return this;
        this._releaseSave();
        this.switchAsk = null;
        if (this.quick) this._resetReason();
        this.quick = null;
        this.editing = {section: String(section), group: String(group)};
        // sf-form draws the group when it draws every field (C182, VP-19);
        // its fields and saved value are kept for the whole edit.
        this._takeReason();
        this.formEdit = this._formEditOf(section, group);
        this._focusFieldAfterRender = focus === null || focus === undefined ? null : String(focus);
        this.entrySeat += 1;
        this.changed.clear();
        this._clearInputs();
        this._keepFormEntries();
        this.errors.clear();
        this.conflict = null;
        this.confirmation = null;
        this.requestComponentUpdate("editing");
        // The first page is asked for as the group opens, not when the person
        // first types: a picker that is empty until you search looks broken, and
        // the common case is choosing from the first page without searching at
        // all.
        if (this.canPickRecords) {
            for (const field of this._referenceFields(section, group)) {
                if (!this.optionPages.has(String(field.key ?? ""))) {
                    this.loadFieldOptions(field, {cursor: null, search: "", quiet: true});
                }
            }
        }
        return this;
    }

    cancelEdit() {
        // A save that waits for a file has sent nothing yet: it is given up.
        if (this._filesWait) this._releaseSave();
        if (this.quick) {
            this._quickPopover(this.quick.key)?.close?.();
            return this.endQuick() && this;
        }
        // «Изменить всё» opened from the menu goes back to reading.
        if (this.editAll) {
            this._dropEntries();
            this.dispatchEvent(new CustomEvent("sf-view-properties-cancel", {bubbles: true, composed: true, detail: {mode: "edit", scope: "record"}}));
            return this;
        }
        // Cancel drops what was typed and writes nothing. Data is saved by the
        // button alone, so there is nothing to undo. On a surface open all at
        // once the host decides where cancelling leads (a panel closes).
        if (this.openAll) {
            this.dispatchEvent(new CustomEvent("sf-view-properties-cancel", {bubbles: true, composed: true, detail: {mode: this.mode}}));
            // A panel asks to close with what is unsaved, as the cross and Esc
            // do, so the host asks the same question on every way out; the
            // entries stay until the host closes it, and survive a «no»
            // (Larena acceptance, 2026-10-22: «Отменить» discarded first and
            // then reported nothing unsaved).
            if (this.panel) {
                this.closePanel("cancelled");
                return this;
            }
            this._releaseSave();
            this.entrySeat += 1;
            this.changed.clear();
            this._clearInputs();
            this.errors.clear();
            this.conflict = null;
            this.confirmation = null;
            this._resetReason();
            this.requestComponentUpdate("editing");
            return this;
        }
        // A group's cancel is a fact too (simai.main, 2026-10-27): a host that
        // tracks unsaved work -- a page's beforeunload, a dirty mark -- learns
        // from the event that the group's entries were dropped, rather than
        // from the button's text or the panel's internals. The same event as
        // the whole-object cancel, with the group it was for.
        const group = this.editing;
        this._releaseSave();
        this.switchAsk = null;
        this._switchAfterSave = null;
        this.editing = null;
        this.formEdit = null;
        this._resetReason();
        this.entrySeat += 1;
        this.changed.clear();
        this._clearInputs();
        this.errors.clear();
        this.conflict = null;
        this.confirmation = null;
        this.requestComponentUpdate("editing");
        if (group) {
            this.dispatchEvent(new CustomEvent("sf-view-properties-cancel", {bubbles: true, composed: true, detail: {mode: this.mode, scope: "group", section: group.section, group: group.group}}));
        }
        return this;
    }

    // One press, one intent, one revision. Nothing is sent on blur and nothing
    // per field: a save carries the fields the person changed, against the
    // revision the read carried, and the host compares and sets.
    //
    // `confirm` is the digest of a confirmation the host asked for (port
    // 1.14.0): the same save raised again once the person has read what it does.
    // The fact after an applied save (simai/ui-pro#4; vocabulary §4, §5 save):
    // sf-property-view-saved {id, revision}. A page that refreshes its list on
    // a save listens here instead of wrapping the host port.
    announceSaved(answer) {
        const id = this.recordId || answer?.record_id || answer?.record?.record_id || null;
        const revision = answer?.revision ?? answer?.record?.revision ?? this.record?.revision ?? null;
        this.sfEmit("saved", {id, revision: revision === null ? "" : String(revision)});
    }

    // The fields a save covers: the group being edited, or on a surface open
    // all at once every editable group shown.
    _editedFields() {
        const out = [];
        for (const section of this.sections ?? []) {
            for (const group of this.visible(section?.groups)) {
                if (group.kind === "related" || group.editable === false) continue;
                const edited = this.openAll || (this.editing && String(section.key) === this.editing.section
                    && String(group.key) === this.editing.group);
                if (!edited) continue;
                for (const field of this.visible(group.fields)) {
                    out.push(field.when ? this.conditionedField(field) : field);
                }
            }
        }
        return out;
    }

    // A required field left empty is said at the field before anything is sent
    // (C182 (6)); the host's own refusal is said the same way.
    _missingRequired() {
        const missing = new Map();
        const values = this.fieldValues();
        for (const field of this._editedFields()) {
            if (!field.required || field.readonly === true || this.fieldDisabled(field)) continue;
            const key = String(field.key ?? "");
            const value = values.get(key);
            // A field of a record the host sent no value of is not known to be empty.
            const empty = (value === undefined && (this._pressedAs || this.mode) === "create") || value === null || value === ""
                || (Array.isArray(value) && value.length === 0);
            if (empty && !this._filesComing.includes(key)) missing.set(key, this.requiredErrorText);
        }
        return missing;
    }

    get requiredErrorText() {
        return this.getAttribute("required-error-text") || pageText(PROPERTY_VIEW_TEXT, "requiredErrorText", this);
    }

    // Save is never drawn disabled (C182 (7)): pressed with something wrong it
    // shows every error at its field and, from two, a summary with a link to
    // each, which takes the focus; one error takes the focus to its field.
    _refuseWithErrors(errors) {
        for (const [key, message] of errors) if (!this.errors.has(key) && !this.inputErrors.has(key)) this.errors.set(key, message);
        // A group sf-form draws says it by its own check, at its fields.
        const form = this.formEdit ? this._formOf(this.editing?.group) : null;
        if (!form?.checkFields || form.checkFields({focus: true})) this._focusErrorsAfterRender = true;
        // The one error of a field that is not drawn stands beside Save.
        const {errorList} = this;
        this.conflict = errorList.length === 1 ? this._saidElsewhere(errorList[0]) : null;
        this.requestComponentUpdate("errors");
        return {answer: "refused", reason: this.heldErrors.size ? "input_invalid" : "required",
            errors: Object.fromEntries(new Map([...errors, ...this.heldErrors]))};
    }

    // «Field: error» of a field in a section not open now, null for one drawn.
    _saidElsewhere({key, label, message}) {
        return this._fieldsOnScreen().here.some((field) => String(field.key ?? "") === key) ? null : `${label}: ${message}`;
    }

    // The fields drawn now and those a press on their section draws: not
    // hidden by the arrangement, by `rare`, or by their own condition.
    _fieldsOnScreen() {
        const here = [];
        const elsewhere = [];
        // Over the list of sections, or under the history, none is.
        const at = this.historyOpen ? null : this.sectionsLayout === "level" && !this.configuring ? this.phoneSection : this.selectedSection;
        for (const section of this.visible(this.sections)) {
            const open = this.sectionsFeed || String(section.key) === String(at);
            for (const group of this.visible(section.groups)) (open ? here : elsewhere).push(...this.visible(group.fields));
        }
        return {here, elsewhere};
    }

    // The host refused a save: the error of a field on screen stands at the
    // field. What no field on screen can say is the line beside Save, so no
    // refusal is silent: the save as a whole; a field the record does not hold,
    // or holds and does not draw (its condition or the arrangement hides it),
    // after the host's own sentence, as sf-view-flow says it. The one error of
    // a field in a section not open is said there too, by the field's name, and
    // stands at the field when the section opens (two and more are listed by
    // the summary).
    _takeRefusal(answer) {
        const {here, elsewhere} = this._fieldsOnScreen();
        const drawn = new Map([...here, ...elsewhere].map((field) => [String(field.key ?? ""), field]));
        const all = Object.entries(answer.errors ?? {}).map(([key, value]) => [key, String(value)]);
        this.errors = new Map(all.filter(([key]) => drawn.has(key)));
        const rest = all.filter(([key]) => !drawn.has(key)).map(([, message]) => message);
        const [only] = this.errors.size === 1 ? this.errors : [];
        const beside = only ? this._saidElsewhere({key: only[0], label: drawn.get(only[0]).label ?? only[0], message: only[1]}) : null;
        if (beside) rest.push(beside);
        const said = rest.length || !this.errors.size ? [answer.message, ...rest].filter(Boolean).map(String) : [];
        this.conflict = [...new Set(said)].join(" ") || (this.errors.size || this._cancelled(answer) ? null : pageText(PROPERTY_VIEW_TEXT, "saveFailedText", this));
    }

    // The errors of the surface in the order their fields stand.
    get errorList() {
        const all = this.inputErrors.size ? new Map([...this.errors, ...this.heldErrors]) : this.errors;
        if (!all.size) return [];
        const labels = new Map();
        for (const section of this.sections ?? []) for (const group of section?.groups ?? []) {
            for (const field of group?.fields ?? []) labels.set(String(field.key ?? ""), String(field.label ?? field.key ?? ""));
        }
        const order = [...labels.keys()];
        return [...all.entries()]
            .sort(([a], [b]) => (order.indexOf(a) + 1 || 1e9) - (order.indexOf(b) + 1 || 1e9))
            .map(([key, message]) => ({key, label: labels.get(key) ?? key, message}));
    }

    // The field a summary link points to: the control its error stands at, on
    // the part a person types in (a text editor's text, not the first button of
    // its toolbar), else its first control. A value edited in its window is in
    // the window, not the value the window opened from.
    focusField(key) {
        const scope = (this.panel ? this._ownDrawerRoot?.() : null) ?? this;
        const field = scope?.querySelector?.(`[data-field="${CSS.escape(String(key))}"]`);
        const root = this._fieldRoot(key);
        const speaking = speakingControl(root, {missing: this.errors.get(String(key)) === this.requiredErrorText});
        const target = speaking?.focusDelegate?.()
            ?? (speaking ?? root)?.querySelector?.("input:not([type=hidden]), textarea, select, button, [tabindex]:not([tabindex='-1'])");
        (target ?? field)?.focus?.({preventScroll: false});
        field?.scrollIntoView?.({block: "nearest"});
        return Boolean(target ?? field);
    }

    // Where a field's control is drawn: its value's place, the window of one
    // value, or the control sf-form drew for it; null when it is not drawn.
    _fieldRoot(key) {
        const name = CSS.escape(String(key));
        if (this.formEdit) return this._formOf(this.editing?.group)?.controlOf?.(key) ?? null;
        const scope = (this.panel ? this._ownDrawerRoot?.() : null) ?? this;
        const opened = this.quick && String(this.quick.key) === String(key)
            ? scope?.querySelector?.(`[data-quick-editor="${name}"]`) : null;
        const field = opened ? null : scope?.querySelector?.(`[data-field="${name}"]`);
        return opened ?? field?.querySelector?.(".sf-property-view-field-value") ?? field ?? null;
    }

    _focusErrors() {
        const list = this.errorList;
        if (!list.length) return;
        // The window of one value has its one field and no summary.
        const own = this.quick ? list.find(({key}) => key === String(this.quick.key)) : null;
        if (own || list.length === 1) {
            this.focusField((own ?? list[0]).key);
            return;
        }
        const scope = this.panel ? (this._ownDrawerRoot?.() ?? this) : this;
        scope?.querySelector?.(".sf-property-view-error-summary")?.focus?.({preventScroll: false});
    }

    // The words beside Save, brought on screen with their bar; not away from
    // the wrong field that has the focus.
    _showSaveWords() {
        const root = this.panel ? this.panelContent() : this;
        if (this.errors.size && root?.querySelector?.("[data-field] :focus")) return;
        const line = root?.querySelector?.(".sf-property-view-conflict");
        (line?.closest?.(".sf-property-view-actions") ?? line)?.scrollIntoView?.({block: "nearest"});
    }

    // The answer to «Сохранить изменения?» (owner decision C462, detail in
    // C464): "save" («Сохранить») saves the edited group and opens the asked
    // one once the save applies (a refusal, a conflict or a host's
    // confirmation keeps the edit where it is); "discard" («Отмена») drops
    // the entries as Cancel does -- the same sf-view-properties-cancel event
    // -- and opens it; "cancel" (Esc or the cross, no
    // third answer) keeps editing.
    async answerSwitch(answer) {
        const ask = this.switchAsk;
        const atFoot = this.switchAtFoot;
        this.switchAsk = null;
        if (!ask) return null;
        if (answer === "save") {
            // Asked at the foot: what a refusal has to say stands at the group.
            if (atFoot) this._showSection(this.editing.section);
            this._switchAfterSave = ask;
            const result = await this._saveOrWait();
            this._openSwitchTarget();
            return result;
        }
        if (answer === "discard") {
            // As on closing: what is already sent is waited for.
            if (this._saveOnItsWay()) {
                this._dropLater();
                this._holdLeave({kind: "switch", ...ask});
                return null;
            }
            this.cancelEdit();
            this._showSection(ask.section);
            this.editGroup(ask.section, ask.group, {focus: ask.focus});
            return null;
        }
        // The pressed «Изменить» is in another section, not on screen now.
        const away = !this.sectionsFeed && this.editing && ask.section !== this.editing.section;
        this._focusSwitchAfterRender = away ? {save: this.editing.group} : {group: ask.group};
        this.requestComponentUpdate("switch");
        return null;
    }

    // «Сохранить» of a question asked while a save is on its way waits for
    // that save, then saves what was entered after it: the question was about it.
    async _saveOrWait() {
        if (!this.saveKeys.pending()) return this.saveGroup();
        const releases = this.saveKeys.releases;
        const save = this._saveOnItsWay();
        const answer = await this._saving;
        if (!save || this.saveKeys.releases !== releases || answer?.answer !== "applied") return answer;
        this._commitFocusedEntry();
        return this.unsavedFields ? this.saveGroup() : answer;
    }

    // The section a question or its answer is about, when it is not the one on
    // screen: a tab, or a level of the narrow panel. The feed draws them all.
    _showSection(key) {
        if (this.sectionsFeed) return;
        if (this.sectionsLayout === "level") {
            if (this.phoneSection !== key) this.openPhoneSection(key);
        } else if (this.selectedSection !== key) this.selectSection(key);
    }

    _openSwitchTarget() {
        const target = this._switchAfterSave;
        if (!target) return;
        // A host's confirmation stands between: the group opens when it applies.
        if (this.editing && this.confirmation) return;
        this._switchAfterSave = null;
        // Only what no save carries is left, in a field closed by now: it holds nobody.
        if (this.editing && this.changed.size && !Object.keys(this._savedValues()).length && !this.heldErrors.size
            && !this._filesComing.length && !this._heldSince()) this.cancelEdit();
        if (!this.editing) {
            this._showSection(target.section);
            this.editGroup(target.section, target.group, {focus: target.focus});
            return;
        }
        this._focusSaveOfEdit();
    }

    // The save asked from the question did not apply (a conflict, the host
    // unavailable, its confirmation refused): the question's Save is gone
    // with the question, so the focus goes to the Save of the group that
    // stays edited, the nearest control to the one pressed (round 32
    // acceptance D3: it fell to the page body).
    _focusSaveOfEdit() {
        if (!this.editing || this.switchAsk) return;
        this._focusSwitchAfterRender = {save: this.editing.group};
        this.requestComponentUpdate("switch");
    }

    // The client key of a save (port 1.24.0; Larena T-039; data standard
    // D15): record.create, record.save and group.save carry `client_key`, 32
    // lowercase hex digits, so a host can answer a press again after a lost
    // answer with what the first press did. The same values sent again while
    // the outcome is unknown go with the same key; an answer that says what
    // happened, or any change of what is sent, makes the next one new
    // (js/client-key.js). A host on an earlier edition gets no key: its
    // payloads are closed.
    _withClientKey(intent, payload) {
        if (!versionAtLeast(this.hostPort?.version, "1.24.0")) return {payload, clientKey: null};
        const clientKey = this.saveKeys.take(intent, payload);
        return {payload: {...payload, client_key: clientKey}, clientKey};
    }

    // A write raised and marked as on its way until the port's promise is
    // settled: its button shows the Framework's loading, and a press meanwhile
    // sends nothing (the busy guard, js/client-key.js).
    _raiseSave(intent, payload, options) {
        const done = this.saveKeys.begin(intent);
        this._sentEntries = intent === "record.delete" ? null : options.sent;
        const save = {id: String(this.recordId ?? ""), keys: this._sentEntries};
        if (save.keys) (this._unanswered ??= new Set()).add(save);
        this._sentWords = new Set(this.lostWords?.keys());
        // Said and on its way: the answer says what it is now. A text not said yet stays typed.
        if (this._typed && this._sentEntries) this._typed.sent = this._typed.said;
        this.requestComponentUpdate("saving");
        this._saving = this._raise(intent, payload, options).finally(() => {
            done();
            // Over, whatever is known of it: a read asked for from now on says what it did.
            save.over = this._turn = (this._turn ?? 0) + 1;
            this.requestComponentUpdate("saving");
        });
        return this._saving;
    }

    // Whether the host may hold another value of the field than the record drawn: one a
    // save carried whose outcome is not known (on its way, let go of, the host broke off)
    // and no read asked for after it has said.
    _inDoubt(key) {
        const id = String(this.recordId ?? "");
        return Boolean(this.sentValues?.has(key)) || [...this._unanswered ?? []].some((save) => save.id === id && save.keys.has(key));
    }

    // An answer says what the host holds. Applied, every save before it is settled; with
    // nothing written, an entry of this one put back meanwhile is the record's own again.
    _settleSave(answer, sent) {
        if (answer.answer === "unavailable") return;
        for (const save of [...this._unanswered ?? []]) if (answer.answer === "applied" || save.keys === sent) this._unanswered.delete(save);
        if (answer.answer !== "applied") this._dropOwn(sent.keys());
    }

    // The record was read, asked for after `since` saves were over: of the fields it brings
    // those carried is no doubt left. One on its way then may have written after the read.
    _settleRead(record, since) {
        const read = new Set((record?.sections ?? []).flatMap((section) => section.groups ?? []).filter((group) => !groupNotRead(group))
            .flatMap((group) => group.fields ?? []).map((field) => String(field.key ?? "")));
        for (const save of this._unanswered ?? []) {
            if (!(save.over <= since) || save.id !== String(this.recordId ?? "")) continue;
            const said = [...save.keys.keys()].filter((key) => read.has(key));
            save.keys = new Set([...save.keys.keys()].filter((key) => !read.has(key)));
            this._dropOwn(said);
        }
        this._formFollows();
    }

    // sf-form shows the record as it was read, as the card's own fields do: what nobody typed
    // takes the value the record has now, an entry stays, and so does a text not left yet or
    // refused (standingValue). Told nothing where nothing is other: told its values, a form
    // forgets what it marked as wrong, and is asked for it again.
    _formFollows() {
        const {section, group, fields, value} = this.formEdit ?? {};
        const {groups} = this.sections.find((one) => String(one.key) === section) ?? {};
        const now = groups?.some((one) => String(one.key) === group && !groupNotRead(one)) ? this._formEditOf(section, group) : null;
        if (!now || (plain(now.fields) === plain(fields)
            && now.fields.every(({key}) => key === REASON_KEY || this.changed.has(key) || plain(now.value[key]) === plain(value[key])))) return;
        this._noteFormMarks();
        this.formEdit = now;
        this._keepFormEntries();
        this._forgetGoneEntries();
    }

    // Put back to the record's own, and nothing carried it: no entry.
    _dropOwn(keys) {
        for (const key of keys) {
            const field = this.changed.has(key) && !this._inDoubt(key) ? this.fieldAt(key)?.field : null;
            if (field && (JSON.stringify(this.changed.get(key)) === JSON.stringify(field.value ?? null) || sameMoment(field, this.changed.get(key)))) this.changed.delete(key);
        }
    }

    // The person let go of the write on its way (Cancel, closing, another
    // record, another port): the button is theirs again. What the answer says
    // when it comes is taken into the record, never into what is edited then.
    _releaseSave() {
        this.leaving = null;
        this._filesWait = null;
        if (this.saveKeys.release()) this.requestComponentUpdate("saving");
    }

    // What the surface holds that this save did not carry: an entry changed
    // while the save was on its way, and one put back to what the record held
    // before it. Read before the record is replaced. Of a save whose entries were
    // `dropped` (Cancel) nothing is left: all there is came after it.
    _entriesSince(sent, kept, answered = false, dropped = false) {
        if (kept || dropped) {
            if (answered) this._leaveTyped();
            else {
                this._typing = null;
                this._commitTyping();
                // What a field refused is asked for wherever the focus is by now.
                this._askFields();
            }
            this._keepStanding();
        }
        if (dropped) {
            this._sentWords = null;
            return new Map(this.changed);
        }
        const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
        const left = new Map([...this.changed].filter(([key, value]) => !sent.has(key) || !same(value, sent.get(key))));
        if (kept) for (const key of sent.keys()) {
            const field = this.changed.has(key) ? null : this.fieldAt(key)?.field;
            if (field && Object.hasOwn(field, "value")) left.set(key, field.value ?? null);
        }
        return left;
    }

    // The save applied: only the later entries stay, with what is wrong in them.
    _keepEntries(left) {
        this.changed = new Map(left);
        for (const key of [...this.inputErrors.keys()]) {
            if (left.has(key) || (this.askedErrors.has(key) && this.fieldAt(key))) continue;
            this.inputErrors.delete(key);
            this.controlErrors.delete(key);
            this.askedErrors.delete(key);
        }
        for (const key of this._sentWords ?? []) this.lostWords?.delete(key);
        this.errors.clear();
        this.conflict = null;
    }

    // A save let go of was not made: nothing to say over what is edited now.
    _saveLetGo(answer) {
        if (this.getAttribute("data-state") === "error" && this.record) this._setState("ready");
        return answer;
    }

    // A loading button is off and loses the focus; it gets it back unless
    // something else took it.
    _focusSaveAgain() {
        this._focusSwitchAfterRender = {save: this.editing && !this.openAll ? this.editing.group : null};
        this.requestComponentUpdate("switch");
    }

    async saveGroup({confirm = null} = {}) {
        if (this.openAll) return this.saveAll({confirm});
        // Before anything moves: a held press must not make the answer on its
        // way stale, nor say what is wrong in what is typed meanwhile.
        if (this.saveKeys.pending() || this.recordOnItsWay) return null;
        // A short field's window saves as its group does, with its one value.
        const target = this.editing ?? this.quick;
        if (!target) return null;
        this._sayTyped();
        this._askFields();
        const missing = this.quick ? new Set() : this._missingRequired();
        if (this.heldErrors.size || missing.size) return this._refuseWithErrors(missing);
        this._sendImagesAgain();
        if (this._filesComing.length) return this._checkReason() ? (this._saving = this._saveAfterFiles(() => this._saveAs("group", {confirm}))) : null;
        // Nothing changed: Save leaves the group as it is (Save is never
        // disabled, C182 (7)).
        if (this.changed.size === 0) {
            if (this.quick) return this.saveQuick();
            this._holdReason();
            this.formEdit = null;
            this.editing = null;
            this.errors.clear();
            this.conflict = null;
            this.requestComponentUpdate("editing");
            return null;
        }
        const values = this._savedValues();
        if (!Object.keys(values).length) return null;
        if (!this._checkReason()) return null;
        const reasonPayload = this._reasonPayload();
        const request = {
            record_id: this.recordId || null,
            collection: this.collection || null,
            section: target.section,
            group: target.group,
            values,
            revision: this.record?.revision ?? null,
            ...reasonPayload,
            ...(confirm ? {confirm} : {}),
        };
        this.confirmation = null;
        const epoch = ++this.epoch;
        const {payload, clientKey} = this._withClientKey("group.save", request);
        this._savedAs = this._saveKind();
        const sent = new Map(this.changed);
        const {entrySeat: seat, saveKeys: {releases}} = this;
        const answer = await this._raiseSave("group.save", payload, {sent, stale: () => epoch !== this.epoch});
        if (clientKey) this.saveKeys.settle(clientKey, answer);
        if (!answer) return null;
        this._settleSave(answer, sent);
        const kept = this.saveKeys.releases === releases;
        if (!kept && answer.answer !== "applied") return this._saveLetGo(answer);
        if (this._askedToConfirm(answer)) return answer;
        if (this._refusedForReason(answer)) return answer;
        if (answer.answer === "applied") {
            const left = this._entriesSince(sent, kept, true, !kept && this.entrySeat !== seat);
            if (kept) this._resetReason();
            this.record = answer.record ? {...answer.record, revision: answer.revision ?? answer.record.revision}
                : {...this.record, revision: answer.revision ?? this.record?.revision ?? null};
            this._takeSections(this.record);
            const written = Object.keys(values);
            // Asked over what was entered during this save and taken back since:
            // nothing is left to ask about, and what was asked for opens.
            let asked = null;
            if (kept) {
                const goes = left.size > 0;
                if (goes) this._keepUnsent(left, values);
                this._keepEntries(left);
                // Something was entered meanwhile: the edit stays open with it.
                if (!goes && !this._filesComing.length && !this._heldSince()) {
                    if (this.quick) this._quickPopover(this.quick.key)?.close?.();
                    asked = this.switchAsk;
                    this.switchAsk = null;
                    this.entrySeat += 1;
                    this.editing = null;
                    this.quick = null;
                    this.formEdit = null;
                } else if (this.formEdit) {
                    this.formEdit = this._formEditOf(this.formEdit.section, this.formEdit.group);
                    this._keepFormEntries();
                }
            }
            this._setState("ready");
            this.markSaved(written);
            this.announceSaved(answer);
            // The history the panel holds is older than this save.
            if (this.historyFeed) this.historyFeed = {...this.historyFeed, record: null};
            if (this.historySide) this.loadHistory();
            if (asked) {
                this._showSection(asked.section);
                this.editGroup(asked.section, asked.group, {focus: asked.focus});
            }
            return answer;
        }
        if (answer.answer === "conflict") {
            // What the person typed is kept. The object moved underneath them and
            // saying so is the whole point of a conflict; discarding their work to
            // show the newer object would be the component deciding for them.
            this.conflict = answer.message || this.conflictText;
            this.requestComponentUpdate("conflict");
            this._focusSaveAgain();
            await this._rereadAfterConflict(answer);
            return answer;
        }
        if (answer.answer === "refused" && answer.reason === "unknown-group") {
            // The arrangement moved under the panel (a view changed elsewhere).
            await this.load("requested");
            return answer;
        }
        if (answer.answer === "refused") {
            this._takeRefusal(answer);
            // An sf-form edit shows the host's errors at its fields and in its
            // summary (set-errors); the card's own form focuses them itself.
            const form = this.formEdit ? this._formOf(target.group) : null;
            if (form?.setErrors) form.setErrors({errors: Object.fromEntries(this.errors)});
            else this._focusErrorsAfterRender = this.errors.size > 0 && !this._typedNow();
            if (!this.errors.size) this._focusSaveAgain();
            this.requestComponentUpdate("errors");
            return answer;
        }
        return this._saveUnanswered(answer);
    }

    // A surface open all at once saves the whole object: a create makes it
    // (record.create), an edit saves every changed field as one revision
    // (record.save), port 1.12.0.
    async saveAll({confirm = null} = {}) {
        if (this.saveKeys.pending() || this.recordOnItsWay) return null;
        this._sayTyped();
        this._askFields();
        const missing = this._missingRequired();
        if (this.heldErrors.size || missing.size) return this._refuseWithErrors(missing);
        const creating = this._pressedAs ? this._pressedAs === "create" : this.mode === "create";
        this._sendImagesAgain();
        if (this._filesComing.length) return creating || this._checkReason() ? (this._saving = this._saveAfterFiles(() => this._saveAs(creating ? "create" : "save", {confirm}))) : null;
        if (!creating && this.changed.size === 0) return null;
        const values = this._savedValues();
        if (!creating && !Object.keys(values).length) return null;
        if (!creating && !this._checkReason()) return null;
        const reasonPayload = creating ? {} : this._reasonPayload();
        const intent = creating ? "record.create" : "record.save";
        const request = creating
            ? {
                collection: this.collection || null,
                values,
            }
            : {
                record_id: this.recordId || null,
                collection: this.collection || null,
                values,
                revision: this.record?.revision ?? null,
                ...reasonPayload,
                ...(confirm ? {confirm} : {}),
            };
        this.confirmation = null;
        const epoch = ++this.epoch;
        const {payload, clientKey} = this._withClientKey(intent, request);
        this._savedAs = this._saveKind();
        const sent = new Map(this.changed);
        const {entrySeat: seat, saveKeys: {releases}} = this;
        const answer = await this._raiseSave(intent, payload, {sent, stale: () => epoch !== this.epoch});
        if (clientKey) this.saveKeys.settle(clientKey, answer);
        if (!answer) return null;
        this._settleSave(answer, sent);
        const kept = this.saveKeys.releases === releases;
        if (!kept && answer.answer !== "applied") return this._saveLetGo(answer);
        // A create is not confirmed: record.create carries no digest.
        if (!creating && this._askedToConfirm(answer)) return answer;
        if (!creating && this._refusedForReason(answer)) return answer;
        if (answer.answer === "applied") {
            const written = Object.keys(values);
            const dropped = !kept && this.entrySeat !== seat;
            const left = this._entriesSince(sent, kept, true, dropped);
            if (kept) {
                this._resetReason();
                // The whole record goes on being edited, unless the person is on the way out.
                if (left.size || !(creating || this.editAll || this.leaving || this._switchAfterSave)) this._keepUnsent(left, values);
                this._keepEntries(left);
                // Something was entered meanwhile: the edit stays open with it.
                if (this.editAll) {
                    this.editAll = left.size > 0 || this._filesComing.length > 0 || this._heldSince();
                    this.markSaved(written);
                }
            }
            if (creating) {
                const id = answer.record_id ?? answer.record?.record_id ?? null;
                // What was entered while the create was on its way, with the controls
                // it is typed in and what they said is wrong.
                const later = left.size > 0 || this._filesComing.length > 0 || ((kept || dropped) && this._heldSince());
                const {uploads, entrySeat, entriesKey, phoneSection, standing, _typing} = this;
                const wrong = [...this.controlErrors].map((key) => [key, this.inputErrors.get(key)]);
                const words = this._wordsSince();
                const refused = [...this.askedErrors?.held ?? []].map(([key, control]) => [key, {control, message: this.inputErrors.get(key)}]);
                this._goesOn = kept && later && id !== null ? String(id) : null;
                const [collection, recordId] = [this.collection, this.recordId];
                this.dispatchEvent(new CustomEvent("sf-view-properties-created", {
                    bubbles: true, composed: true, detail: {record_id: id, collection: collection || null},
                }));
                // The page turned the card elsewhere on hearing it: it stays there.
                // Turned to the record just made, by the page itself, it goes on; so it does
                // where the page names the collection for the first time.
                if ((collection && this.collection !== collection) || (this.recordId !== recordId && this.recordId !== String(id))) {
                    this._goesOn = null;
                    return answer;
                }
                // Let go of, and another record is typed in here by now: the
                // page is told, what is typed stays.
                if (!kept && later) return answer;
                // The new object is shown as any object is: read, with what
                // this person may do with it.
                if (id !== null) {
                    // The mode first: record-id reads the record at once
                    // (attributeChangedCallback), and read while the mode was
                    // still create it asked for the empty object again, whose
                    // late answer replaced the created record (no edit, no id).
                    // Closing asked for meanwhile is of this record too.
                    const {leaving} = this;
                    this.setAttribute("mode", "auto");
                    this.setAttribute("record-id", String(id));
                    this._made = {id: String(id), values: new Map(Object.entries(values))};
                    this.leaving = leaving;
                    this._goesOn = null;
                    if (answer.record) {
                        this.record = answer.record;
                        this._takeSections(answer.record);
                        // The read record-id began is still on its way.
                        if (Array.isArray(answer.record.sections)) this._madeRecord = String(id);
                        this.view = answer.record.view ?? this.view;
                        this._setState("ready");
                    }
                    // What was entered while the create was on its way is an
                    // unsaved edit of the new record (record-id dropped it).
                    if (later && this.recordId === String(id)) {
                        this._keepEntries(left);
                        Object.assign(this, {uploads, entrySeat, _entriesKey: entriesKey, phoneSection, _standing: {seat: entrySeat, fields: standing}, _typing});
                        for (const [key, said] of words) this.lostWords.set(key, said);
                        for (const [key, refusal] of refused) this.askedErrors.hold(key, refusal);
                        for (const [key, message] of wrong) {
                            this.inputErrors.set(key, message);
                            this.controlErrors.add(key);
                        }
                        this._forgetGoneEntries();
                        this.editAll = true;
                        // What this person may do with it comes with the read
                        // still on its way: without the right to edit there is
                        // nowhere to show the entry.
                        this._carriedOver = true;
                        this.requestComponentUpdate("editing");
                    }
                    if (!answer.record) await this.load("created");
                }
                return answer;
            }
            this.record = answer.record ?? this.record;
            this._takeSections(answer.record);
            // A field the record has no more takes its mistake with it.
            if (kept) {
                this._keepEntries(left);
                if (this.editAll) this.editAll = left.size > 0 || this._filesComing.length > 0 || this._heldSince();
            }
            this._setState("ready");
            this.announceSaved(answer);
            return answer;
        }
        if (answer.answer === "conflict") {
            // As a group save: what was typed is kept, the record is read again
            // at its current revision (port 1.21.0, 1.22.1 revision_moved; the
            // fix of simai/ui-pro sf-view-properties 1.23.8, 316ee37).
            this.conflict = answer.message || this.conflictText;
            this.requestComponentUpdate("conflict");
            this._focusSaveAgain();
            if (!creating) await this._rereadAfterConflict(answer);
            return answer;
        }
        if (answer.answer === "refused") {
            this._takeRefusal(answer);
            this._focusErrorsAfterRender = this.errors.size > 0 && !this._typedNow();
            if (!this.errors.size) this._focusSaveAgain();
            this.requestComponentUpdate("errors");
            return answer;
        }
        return this._saveUnanswered(answer);
    }

    // Nothing was saved and nobody said why: the host did not answer, or it
    // said it cannot. The words stand where a conflict's do, beside Save, and
    // not in the line over the record: under a long form that line is out of
    // sight, and the save looked as if nothing had been pressed. The state
    // event carries them as before.
    _saveUnanswered(answer) {
        if (this._cancelled(answer)) {
            this.conflict = null;
            this._focusSaveAgain();
            return answer;
        }
        const words = answer.message || pageText(PROPERTY_VIEW_TEXT, "saveFailedText", this);
        this._setState("error", words);
        this.message = "";
        this.conflict = words;
        this._focusSaveAgain();
        return answer;
    }

    // A save the host makes only once confirmed (port 1.14.0, the data view
    // port's shape since 1.8.0): refused with reason confirm_required, with what
    // the save will do and a digest of it. The person reads it in the bar where
    // they pressed save -- the component's own place for a question, as the
    // view's reset asks there -- and either confirms, which raises the same save
    // again with the digest, or goes back to editing, which sends nothing and
    // keeps every entry. A confirmation asked again -- the digest no longer
    // matched what the save would do -- is shown again with the host's new
    // words: a person confirms what will actually happen, never what was
    // described before something moved.
    _askedToConfirm(answer) {
        const confirm = answer?.confirm;
        if (answer?.answer !== "refused" || answer.reason !== "confirm_required"
            || !confirm || typeof confirm.digest !== "string" || !confirm.digest) return false;
        this.conflict = null;
        this.confirmation = {
            of: this._savedAs,
            text: String(confirm.summary || answer.message || ""),
            digest: confirm.digest,
            // A host that asks the reason only at confirmation (port 1.23.0
            // confirm.reason): the field opens above the question.
            reason: confirm.reason && typeof confirm.reason === "object" && confirm.reason.offered === true ? {...confirm.reason} : null,
        };
        if (this.confirmation?.reason) {
            this.reasonOpen = true;
            this._formWithReason();
        }
        this.requestComponentUpdate("confirmation");
        return true;
    }

    // ─── C460: the reason of a change (variant R-B, port 1.23.0) ───────────

    // The host records a reason with a write (capability change-reason); a
    // card that only shows, or creates, has no write to give a reason for.
    get reasonOffered() {
        if (this._pressedAs ? this._pressedAs === "create" : ["view", "create"].includes(this.mode)) return false;
        return Boolean(this.hostPort?.capabilities?.includes?.("change-reason")) || Boolean(this.confirmation?.reason);
    }

    // How a reason is taken now: the confirmation's own (confirm.reason)
    // while the host asks, else the record's (change_reason).
    get _reasonRule() {
        return this.confirmation?.reason ?? this.changeReason ?? null;
    }

    // The record says a write is not made without a reason: the field is
    // open from the start, marked required, and «Указать причину» is not
    // drawn (R-B becomes R-A).
    get reasonRequired() {
        return this.reasonOffered && this._reasonRule?.required === true;
    }

    get reasonLimit() {
        const limit = Number(this._reasonRule?.max_length);
        return Number.isInteger(limit) && limit >= 1 && limit <= REASON_LIMIT ? limit : REASON_LIMIT;
    }

    get reasonHint() {
        const own = this._reasonRule?.hint;
        return typeof own === "string" && own.trim() ? own : pageText(PROPERTY_VIEW_TEXT, "reasonHintText", this);
    }

    // Is the field on screen in the edit: required, or opened by the person.
    get reasonShown() {
        return this.reasonOffered && (this.reasonRequired || this.reasonOpen);
    }

    _takeChangeReason(answer) {
        const own = answer?.change_reason ?? answer?.record?.change_reason ?? null;
        if (own && typeof own === "object") this.changeReason = {...own};
        else if (answer && ("change_reason" in answer || answer.record)) this.changeReason = null;
    }

    _reasonFieldDescriptor() {
        return {
            key: REASON_KEY,
            label: pageText(PROPERTY_VIEW_TEXT, "reasonText", this),
            propertyType: "text",
            hint: this.reasonHint,
            required: this.reasonRequired,
            width: "full",
        };
    }

    // «Указать причину»: the field opens above the bar, with the focus in it.
    openReason() {
        if (!this.reasonOffered || this.reasonOpen) return false;
        this.reasonOpen = true;
        this._formWithReason();
        this.requestComponentUpdate("reason");
        this.whenRendered?.(() => requestAnimationFrame(() => this._focusReason()), {next: true});
        return true;
    }

    setReason(value) {
        if (this.recordOnItsWay) return this;
        this.reasonText = typeof value === "string" ? value : String(value ?? "");
        if (this.reasonError) {
            this.reasonError = "";
            this.requestComponentUpdate("reason");
        }
        return this;
    }

    // An sf-form edit takes the reason as its last field; what was typed in
    // the group's fields and in the reason stays (the form is given its value
    // again with the field).
    _formWithReason() {
        const form = this.formEdit;
        if (!form || form.fields.some((field) => field.key === REASON_KEY)) return;
        const value = {...form.value};
        for (const field of form.fields) if (this.changed.has(field.key)) value[field.key] = this.changed.get(field.key);
        if (this.reasonText) value[REASON_KEY] = this.reasonText;
        this.formEdit = {...form, fields: [...form.fields, this._reasonFieldDescriptor()], value};
    }

    // A reason typed with no field changed is of no edit: it is held over the
    // edit's end and stands in the next edit of this record (since 1.47.8).
    _holdReason() {
        if (this._reasonValue()) this._reasonHeld = this.reasonText;
        this._resetReason();
        return this._reasonHeld;
    }

    _takeReason() {
        this.reasonText = this._holdReason();
        this.reasonOpen = Boolean(this.reasonText);
        this._reasonHeld = "";
    }

    _resetReason() {
        this.reasonOpen = false;
        this.reasonText = "";
        this.reasonError = "";
    }

    // What travels: trimmed, without control characters but a line feed,
    // and only when something is left; never without the capability.
    _reasonValue() {
        return String(this.reasonText ?? "").replace(/\r\n?/gu, "\n").replace(REASON_CONTROLS, "").trim();
    }

    _reasonPayload() {
        if (!this.reasonOffered) return {};
        const reason = this._reasonValue();
        return reason ? {reason} : {};
    }

    // Held before anything is sent: too long, or required and empty.
    _checkReason({deleting = false} = {}) {
        if (!this.reasonOffered) return true;
        const reason = this._reasonValue();
        let error = "";
        if (reason.length > this.reasonLimit) {
            error = pageText(PROPERTY_VIEW_TEXT, "reasonTooLongText", this).replace("{n}", String(this.reasonLimit));
        } else if (this.reasonRequired && !reason) {
            error = pageText(PROPERTY_VIEW_TEXT, deleting ? "reasonDeleteRequiredText" : "reasonRequiredText", this);
        }
        if (!error) return true;
        if (!deleting) this._showReasonError(error);
        return false;
    }

    // The host refused for the reason (reason_required, reason_invalid):
    // nothing was written, the entries and the reason stay, its words stand
    // under the field. A host that does not announce change-reason has no such
    // field on screen: its words stand beside Save, as any refusal's.
    _refusedForReason(answer) {
        if (answer?.answer !== "refused" || !["reason_required", "reason_invalid"].includes(answer.reason)) return false;
        const words = String(answer.message || pageText(PROPERTY_VIEW_TEXT,
            answer.reason === "reason_required" ? "reasonRequiredText" : "reasonInvalidText", this));
        this.conflict = this.reasonOffered ? null : words;
        if (this.reasonOffered) this._showReasonError(words);
        else this._focusSaveAgain();
        return true;
    }

    _showReasonError(message) {
        const opened = !this.reasonOpen && !this.reasonRequired;
        this.reasonOpen = true;
        this.reasonError = String(message);
        if (opened) this._formWithReason();
        this.requestComponentUpdate("reason");
        this.whenRendered?.(() => requestAnimationFrame(() => {
            const form = this.formEdit ? this._formOf(this.formEdit.group) : null;
            if (form?.setErrors) form.setErrors({errors: {[REASON_KEY]: this.reasonError}});
            this._focusReason();
        }), {next: true});
    }

    _reasonControl() {
        const root = this.panel ? (this.panelContent?.() ?? this) : this;
        if (this.formEdit) {
            const form = this._formOf(this.formEdit.group);
            return form?.querySelector?.(`.sf-form-field[data-key="${CSS.escape(REASON_KEY)}"] sf-input-textarea`) ?? null;
        }
        return root?.querySelector?.("sf-input-textarea[data-reason]") ?? null;
    }

    _focusReason() {
        const control = this._reasonControl();
        (control?.querySelector?.("textarea") ?? control)?.focus?.({preventScroll: false});
        control?.scrollIntoView?.({block: "nearest"});
        return Boolean(control);
    }

    confirmSave() {
        const digest = this.confirmation?.digest;
        if (!digest) return Promise.resolve(null);
        if (!this._checkReason()) return Promise.resolve(null);
        const saved = this.openAll ? this.saveAll({confirm: digest}) : this.saveGroup({confirm: digest});
        // A group asked for over unsaved entries opens once this save applies.
        return this.openAll ? saved : saved.then((answer) => {
            this._openSwitchTarget();
            return answer;
        });
    }

    cancelConfirmation() {
        const switching = Boolean(this._switchAfterSave);
        this._switchAfterSave = null;
        this.confirmation = null;
        this.requestComponentUpdate("confirmation");
        if (switching) this._focusSaveOfEdit();
        return this;
    }

    // Configuring the view. The host decides three separate things and the
    // component decides none of them: whether a view can be configured at all
    // (the capability), which layers this person may write (`editable`, per
    // person rather than per host, which is why it travels in the answer), and
    // which layer hid a given entry (`hiddenBy`, so the rule that hiding for
    // everyone cannot be undone in a personal view stays in one place).
    get canConfigureView() {
        // Arranging is offered where it can be saved, and not on a surface
        // placed only to show the object. A new record is laid out by the same
        // arrangement as an existing one, so the form is arranged where it is
        // filled in too (owner, 2026-10-16: «нет настройки формы» on create).
        if (this.mode === "view") return false;
        return Boolean(this.hostPort?.capabilities?.includes?.("view-settings"))
            && Boolean(this.view)
            && this.editableLayers.length > 0;
    }

    // The named views this person may choose between. A view is a whole
    // arrangement with a permanent id -- which is what makes renaming possible
    // -- and the layers still resolve inside whichever one is chosen. Larena
    // had already settled this shape for its lists before the panel needed it,
    // and one idea met twice is worth more than two ideas (owner, 2026-10-09).
    //
    // One view is not a choice, so the component draws no chooser for it.
    get viewProfiles() {
        const profiles = this.view?.profiles;
        if (!Array.isArray(profiles)) return [];
        return profiles.filter((profile) => profile && typeof profile.id === "string" && profile.id);
    }

    get viewProfile() {
        const current = this.view?.profile;
        if (typeof current === "string" && current) return current;
        return this.viewProfiles[0]?.id ?? null;
    }

    // Whether a view may be removed. The last shared one may not: a scope with
    // no shared view has nothing for a person who has made none of their own.
    // The host refuses it too -- it owns the list -- but a control that can
    // only be refused is not offered, which is the same rule the saved-view
    // controls answer to (owner, 2026-10-09).
    canDeleteViewProfile(id) {
        const profiles = this.viewProfiles;
        const profile = profiles.find((item) => item.id === String(id ?? ""));
        if (!profile) return false;
        if (!profile.shared) return true;
        return profiles.filter((item) => item.shared).length > 1;
    }

    // Making a view, from what is on screen. The host gives it an id and
    // answers with the record through it, because a person who has just made a
    // view is looking at it.
    createViewProfile(label, {shared = false} = {}) {
        const name = String(label ?? "").trim();
        if (!name) return null;
        return this._viewProfileIntent("view.create", {
            label: name,
            shared: Boolean(shared),
            view: this.layerDraft ?? this._layerCopy(this.viewTarget),
        });
    }

    // A rename changes the label. The id is permanent, so anything pointing at
    // the view keeps pointing at it.
    renameViewProfile(id, label) {
        const name = String(label ?? "").trim();
        const profile = String(id ?? "");
        if (!name || !profile) return null;
        if (!this.viewProfiles.some((item) => item.id === profile)) return null;
        return this._viewProfileIntent("view.rename", {profile, label: name});
    }

    deleteViewProfile(id) {
        const profile = String(id ?? "");
        if (!this.canDeleteViewProfile(profile)) return null;
        return this._viewProfileIntent("view.delete", {profile});
    }

    // The three acts answer the way a read answers, so they are taken the same
    // way: whatever the host sends back is the arrangement from now on.
    async _viewProfileIntent(intent, payload) {
        // Refused before the count: that drops the answer of the record on its way.
        if (this.recordOnItsWay) return null;
        const epoch = ++this.epoch;
        const answer = await this._raise(intent, {
            record_id: this.recordId || null,
            collection: this.collection || null,
            ...payload,
        }, {stale: () => epoch !== this.epoch});
        if (!answer) return null;
        if (answer.answer !== "applied") {
            this._setState("error", this.viewRefusalText(answer, answer.answer === "unavailable"
                ? pageText(PROPERTY_VIEW_TEXT, "viewSaveFailedText", this) : undefined));
            return answer;
        }
        this.record = answer.record ?? this.record;
        this._takeSections(answer.record);
        this.view = answer.record?.view ?? this.view;
        this.layerDraft = this.configuring ? this._layerCopy(this.viewTarget) : null;
        this._setState("ready");
        this.requestComponentUpdate("profiles");
        return answer;
    }

    // Asking for a different view. The host answers as it answers a read,
    // because reading a record through another arrangement is reading the
    // record. What a person chose is the host's to remember: a choice kept
    // here would live in one browser and vanish in the next, which looks
    // broken rather than absent.
    selectViewProfile(id) {
        return this._readView(id);
    }

    // Another view chosen by the person: what is unsaved is asked about first,
    // as before arranging, and a save on its way is waited for (since 1.47.7).
    _chooseView(id) {
        if (this.recordOnItsWay) return null;
        const wanted = String(id ?? "");
        if (wanted === this.viewProfile || !this.viewProfiles.some((profile) => profile.id === wanted)) return null;
        this._commitFocusedEntry();
        const way = {kind: "view", id: wanted};
        if (this._laterFields()) return this._askLeave(way);
        return this._holdLeave(way) ?? this._readView(wanted, {asked: true});
    }

    // The question, or the save waited for, took the focus: back to the picker.
    _goToView(id) {
        this._focusAfterRender('[data-action="view-profile"]');
        return this._readView(id, {asked: true});
    }

    async _readView(id, {asked = false} = {}) {
        const wanted = String(id ?? "");
        if (!wanted || wanted === this.viewProfile) return null;
        if (!this.viewProfiles.some((profile) => profile.id === wanted)) return null;
        const epoch = ++this.epoch;
        const answer = await this._raise("view.profile", {
            record_id: this.recordId || null,
            collection: this.collection || null,
            profile: wanted,
        }, {stale: () => epoch !== this.epoch});
        if (!answer) return null;
        if (answer.answer !== "applied") {
            // Chosen by the page while a record was on its way: its answer was
            // dropped for this one, so the record is read again.
            if (this.recordOnItsWay) {
                await this.load("requested");
                return answer;
            }
            this._setState("error", this.viewRefusalText(answer, answer.answer === "unavailable"
                ? pageText(PROPERTY_VIEW_TEXT, "stateLoadFailed", this) : undefined));
            return answer;
        }
        // The view alone came while another record is on its way: that is read now.
        if (this.recordOnItsWay && !answer.record) return this.load("requested");
        // It is here: what was drawn of the record before writes nothing into it.
        if (this.recordOnItsWay) this.entrySeat += 1;
        this._recordBefore = null;
        this.record = answer.record ?? this.record;
        this._takeSections(answer.record);
        this.view = answer.record?.view ?? this.view;
        // A whole form arranged is open again after: a file that came meanwhile
        // stays. So does what was entered since the person was asked.
        this._commitTyping();
        if (asked && this.unsavedFields) {
            if (this.formEdit) {
                this.formEdit = this._formEditOf(this.formEdit.section, this.formEdit.group);
                this._keepFormEntries();
            }
        } else if (!(this.configuring && this.openAll)) {
            if (this.editing) this[asked ? "_holdReason" : "_resetReason"]();
            this.editing = null;
            this.switchAsk = null;
            this.entrySeat += 1;
            this.changed.clear();
            this._clearInputs();
        }
        this._setState("ready");
        if (this.configuring) this.setViewTarget(this._layerOfProfile());
        this.requestComponentUpdate("profile");
        return answer;
    }

    get editableLayers() {
        const editable = this.view?.editable;
        return Array.isArray(editable) ? editable.filter((kind) => kind === "personal" || kind === "shared") : [];
    }

    layerDenied(kind) {
        if (this.editableLayers.includes(kind)) return null;
        return this.view?.denied?.[kind] || this.viewDeniedText;
    }

    _emptyLayer() {
        return {schema_version: 1, sections: {}, groups: {}, fields: {}};
    }

    _layerCopy(kind) {
        const stored = this.view?.layers?.[kind]?.view;
        return stored ? copy(stored) : this._emptyLayer();
    }

    _layerRevision(kind) {
        const layer = this.view?.layers?.[kind];
        return layer ? layer.revision ?? null : null;
    }

    // Reading choice, not arrangement: a rare entry is declared rare by whoever
    // owns the collection, and showing it changes no value and writes no layer.
    // It was an attribute only, so nobody short of the host could ever see one.
    toggleShowRare() {
        this._leaveFields();
        this.toggleAttribute("show-rare", !this.showRare);
        this.requestComponentUpdate("show-rare");
        return this.showRare;
    }

    // Whether anything in this record is declared rare. Without one the menu does
    // not offer to show rare entries, because an item that changes nothing reads
    // as a feature that is broken.
    get hasRare() {
        const anyRare = (entries) => (entries ?? []).some((entry) => entry?.rare === true);
        return (this.sections ?? []).some((section) => section?.rare === true
            || anyRare(section?.groups)
            || (section?.groups ?? []).some((group) => anyRare(group?.fields)));
    }

    // The layer a person's own edits are written to: the personal layer of the
    // chosen profile, at once, whatever the profile is (C298, C311 (5)). «For
    // everyone» is a separate act, view.publish, offered to those who may
    // write the shared layer (RC-1: a shared profile was written for everyone
    // on every move). A host that offers no personal layer keeps the 1.18.0
    // way: the shared layer of a shared profile.
    _layerOfProfile() {
        if (this.editableLayers.includes("personal")) return "personal";
        const profile = this.viewProfiles.find((item) => item.id === this.viewProfile);
        const wanted = profile?.shared ? "shared" : "personal";
        return this.editableLayers.includes(wanted) ? wanted : this.viewTarget;
    }

    // Whether the host speaks port 1.22.0 (view.publish, view.lock): the
    // contract is in ui-source and rides the next pair. A 1.21.0 host (group
    // build 13: 1.20.0 type templates, 1.21.0 form fields), a 1.19.0 host
    // (group build 12: money C294) and earlier hosts are offered neither. The
    // C311 edition was called 1.19.0 on its ui-source branch until GB12 took
    // the number, then 1.20.0 here; group build 13 numbers it 1.22.0.
    get hostSpeaksCardSettings() {
        const [major, minor] = String(this.hostPort?.version ?? "").split(".").map(Number);
        return major > 1 || (major === 1 && minor >= 22);
    }

    // Whether this person may write the shared layer: «Сохранить для всех»,
    // the locks and the head's fields are theirs (C298, C311 (2), (5)).
    get canWriteShared() {
        return this.editableLayers.includes("shared") && this.hostSpeaksCardSettings;
    }

    // A required profile (port 1.22.0 profiles[].required): it cannot be
    // changed, and edits live until the page is left -- nothing is written
    // (C298, RC-2).
    get viewRequired() {
        const profile = this.viewProfiles.find((item) => item.id === this.viewProfile);
        return profile?.required === true;
    }

    // The paths the lower layers cannot change (port 1.22.0 view.locked):
    // fields.<key>.hidden, fields.<key>.group, sections.<key>, sections.order,
    // head. A person who may write the shared layer is the one who locked
    // them and may still change them.
    get viewLocked() {
        const locked = this.view?.locked;
        return new Set(Array.isArray(locked) ? locked.map(String) : []);
    }

    isLocked(path) {
        return this.viewLocked.has(String(path));
    }

    lockedForMe(path) {
        return this.isLocked(path) && !this.canWriteShared;
    }

    // Whether the personal layer of the chosen profile holds anything: what
    // «Сохранить для всех» would publish. The required profile's edits are
    // the page's only (requiredEdits).
    get hasPersonalEdits() {
        const layer = this.view?.layers?.personal;
        const view = layer?.view;
        if (!view) return false;
        return ["sections", "groups", "fields"].some((bucket) => Object.keys(view[bucket] ?? {}).length > 0)
            || Boolean(view.head);
    }

    // Arranging drops what is typed in the record, so it is asked about first, as
    // on closing (since 1.47.1): «Сохранить» saves, «Отмена» drops, both arrange;
    // Esc stays. A save on its way is waited for. False: not entered now.
    // `then` runs once it is.
    startConfiguringView(then = null) {
        if (!this.canConfigureView || this.recordOnItsWay) return false;
        if (!this.configuring) {
            this._commitFocusedEntry();
            const way = {kind: "configure", then};
            if (this._laterFields()) {
                this._askLeave(way);
                return false;
            }
            if (this._holdLeave(way)) return false;
        }
        return this._enterConfiguring(then);
    }

    _enterConfiguring(then = null) {
        if (!this.canConfigureView) return false;
        this.configuring = true;
        this.layerDirty = false;
        if (this.viewProfiles.length) this.viewTarget = this._layerOfProfile();
        // What the arrangement was when the mode was entered. Every change in
        // this mode is written at once, so «cancel» can only mean putting back
        // what a person started from -- which is what a person means by it.
        this.arrangementEntered = {
            kind: this.viewTarget,
            revision: this._layerRevision(this.viewTarget),
            view: this._layerCopy(this.viewTarget),
        };
        this.resetAsked = false;
        this.requiredEdits = false;
        this.layerDraft = this._layerCopy(this.viewTarget);
        this._bindSectionDropTarget();
        this.entryErrors = new Map();
        // A whole form is left without its «Отмена»: that asks the page to close.
        // It is open again after, so a reason typed before any field stays.
        if (this.openAll && !this.editAll && !this.quick) {
            const {reasonOpen, reasonText, reasonError} = this;
            this._dropEntries();
            Object.assign(this, {reasonOpen, reasonText, reasonError});
        } else {
            const reason = this._holdReason();
            this.cancelEdit();
            this._reasonHeld = reason;
        }
        this.requestComponentUpdate("configuring");
        // Arranging shows every group; those not read yet are read now.
        this._readShownGroups("started");
        this._focusAfterRender(['.sf-property-view-configure-top [data-action="view-profile"]', ".sf-property-view-configure-bar"]);
        if (typeof then === "function") then();
        return true;
    }

    stopConfiguringView() {
        const wasConfiguring = this.configuring;
        this.configuring = false;
        this.layerDirty = false;
        this._bindSectionDropTarget();
        this.layerDraft = null;
        this.arrangementEntered = null;
        this.resetAsked = false;
        this.entryErrors = new Map();
        this.requestComponentUpdate("configuring");
        if (wasConfiguring) this._focusAfterRender('[data-action="menu"]');
    }

    // Where the keyboard goes when the mode changes. The menu that started
    // arranging closes and the bar that ends it goes away, and each left the
    // focus on the page's body, so a keyboard user started again from the top
    // (simai.main keyboard QA, 2026-10-28). Entering, the focus goes to the
    // arranging bar's view chooser (its first control otherwise: the first was
    // Reset, the act that takes most away); leaving, to the panel's menu,
    // where the mode was entered from. The first selector that finds a
    // control wins.
    _focusAfterRender(selectors) {
        // What can take focus is the layer stack's one list (core.runtime 1.19.0).
        const inside = (area) => (area?.matches?.(FOCUSABLE) ? area : area?.querySelector?.(FOCUSABLE)) ?? null;
        this.whenRendered(() => requestAnimationFrame(async () => {
            const root = this.panelContent?.() ?? this;
            let target = null;
            for (const selector of [selectors].flat()) {
                const area = [...(root?.querySelectorAll?.(selector) ?? [])].pop() ?? null;
                if (!area) continue;
                target = inside(area);
                // A child defined lazily (the view chooser on a cold page) has
                // no control yet on the first frame, and the next selector's
                // first control -- Reset -- took the focus in its place
                // (simai.main, 2026-10-28). Its definition and first render are
                // waited for before falling through.
                if (!target && area.localName.includes("-")) {
                    await customElements.whenDefined(area.localName);
                    await area.whenRendered?.();
                    await new Promise((done) => requestAnimationFrame(done));
                    target = inside(area);
                }
                if (target) break;
            }
            if (!target || !target.isConnected) return;
            const active = document.activeElement;
            // Only where the focus was lost: a person who has already moved on
            // keeps where they went.
            if (active && active !== document.body && root?.contains?.(active)) return;
            target.focus({preventScroll: true});
        }), {next: true});
    }

    // Leaving the mode with the arrangement a person started from. Not the same
    // as resetting: a reset takes the layer away and lets what lies beneath show
    // through, while this writes back the arrangement that was there when the
    // mode was entered, including one a person had made earlier.
    //
    // Nothing written since then means nothing to write back: the host's layer
    // is still the one entered with, and an identical view.save still cost a
    // shared revision and a history entry (simai.main QA, 2026-10-28).
    // «Сохранить» (save model C1): the draft written once for the person, then
    // the mode ends; a refusal or a conflict keeps the mode with its message.
    async commitConfiguringView() {
        if (!this.configuring) return false;
        if (this.layerDirty && !this.viewRequired) {
            this._committing = true;
            let answer = null;
            try { answer = await this.saveView(); } finally { this._committing = false; }
            if (answer?.answer !== "applied") return answer;
            this.layerDirty = false;
        }
        this.stopConfiguringView();
        return true;
    }

    // «Сохранить для всех»: the draft written as the person's, then published.
    async publishConfiguringView() {
        if (!this.configuring || !this.canWriteShared || this.viewRequired) return null;
        if (this.layerDirty) {
            this._committing = true;
            let saved = null;
            try { saved = await this.saveView(); } finally { this._committing = false; }
            if (saved?.answer !== "applied") return saved;
            this.layerDirty = false;
        }
        const answer = await this.publishView();
        if (answer?.answer === "applied") this.stopConfiguringView();
        return answer;
    }

    async cancelConfiguringView() {
        if (!this.configuring) return false;
        // Save model C1: nothing was written in the mode, so «Отменить» drops
        // the draft and writes nothing (it wrote the entered layout back and
        // read the record again).
        if (!this.viewRequired) {
            // A draft change was drawn at once: the field moved in the sections
            // held here (a hidden one went to `unplaced`). Dropping only the
            // draft left it there, so the next «Настроить вид» showed the field
            // still hidden (View round 20, VL-93). The record is read again --
            // a read, not a write -- and draws the arrangement the host holds.
            const drawn = this.layerDirty;
            if (this.arrangementEntered) this.layerDraft = copy(this.arrangementEntered.view);
            this.layerDirty = false;
            this.stopConfiguringView();
            if (drawn) await this.load("view-cancel");
            this.requestComponentUpdate("view-cancel");
            return true;
        }
        // A required view wrote nothing: what was drawn is read again.
        if (this.viewRequired) {
            const edited = this.requiredEdits;
            this.requiredEdits = false;
            if (edited) await this.load("view-cancel");
            this.stopConfiguringView();
            return true;
        }
        const entered = this.arrangementEntered;
        if (!entered || entered.kind !== this.viewTarget) {
            this.stopConfiguringView();
            return true;
        }
        const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
        const stored = this._layerCopy(entered.kind);
        const untouched = entered.revision != null && this._layerRevision(entered.kind) === entered.revision;
        if (untouched || same(stored, entered.view)) {
            // A write the host refused leaves the draft ahead of the layer, so
            // what is drawn is read again; an untouched draft needs nothing.
            if (!same(this.layerDraft, entered.view)) await this.load("view-cancel");
            this.stopConfiguringView();
            return true;
        }
        this.layerDraft = copy(entered.view);
        const answer = await this.saveView();
        await this.load("view-cancel");
        this.stopConfiguringView();
        return answer;
    }

    // A reset asks first. It takes away everything a person arranged in this
    // layer, and a single press of a button next to «done» is too little for
    // that; the button says what it will do and the next press does it.
    askReset() {
        if (!this.configuring) return false;
        this.resetAsked = true;
        this.requestComponentUpdate("reset-ask");
        return true;
    }

    cancelReset() {
        this.resetAsked = false;
        this.requestComponentUpdate("reset-ask");
        return true;
    }

    setViewTarget(kind) {
        if (!this.editableLayers.includes(kind) || kind === this.viewTarget) return false;
        this.viewTarget = kind;
        this.layerDraft = this._layerCopy(kind);
        this.entryErrors = new Map();
        this.requestComponentUpdate("view-target");
        return true;
    }

    // A hidden entry can be shown again only from the layer that hid it or above
    // it. `package` is above both, `shared` above `personal`, so a personal view
    // cannot reveal what was hidden for everyone -- and the component is told
    // which layer decided rather than working it out.
    canChangeVisibility(entry) {
        // A setting the admin locked (port 1.22.0 view.locked).
        const key = entry?.key != null ? String(entry.key) : null;
        if (key && (this.lockedForMe(`fields.${key}.hidden`) || this.lockedForMe(`sections.${key}`))) return false;
        const hiddenBy = entry?.hiddenBy ?? null;
        if (!hiddenBy) return true;
        if (hiddenBy === "package") return false;
        if (hiddenBy === "shared") return this.viewTarget === "shared";
        return true;
    }

    entryError(kind, key) {
        return this.entryErrors.get(`${kind}:${key}`) ?? null;
    }

    // The resolved siblings of a container, in the order they are drawn. The move
    // is computed against what a person sees, not against what the layer stores:
    // a layer is sparse, so the entry being dragged may have no order in it yet.
    _groupsOf(sectionKey) {
        const section = this.sections.find((item) => String(item.key) === String(sectionKey));
        return Array.isArray(section?.groups) ? section.groups : [];
    }

    _fieldsOf(groupKey) {
        for (const section of this.sections) {
            for (const group of section.groups ?? []) {
                if (String(group.key) === String(groupKey)) return Array.isArray(group.fields) ? group.fields : [];
            }
        }
        return [];
    }

    _locateGroup(groupKey) {
        for (const section of this.sections) {
            for (const group of section.groups ?? []) {
                if (String(group.key) === String(groupKey)) return {section, group};
            }
        }
        return null;
    }

    // Dense order for the containers a move touched, and only those. A single
    // sparse order cannot say «between B and C» -- two neighbours may share a
    // number, or have none -- so the layer takes over the order of the one or two
    // containers that changed and leaves every other container resolving as it did.
    _writeOrder(bucket, items, extra = {}) {
        items.forEach((item, index) => {
            const key = String(item.key);
            bucket[key] = {...(bucket[key] ?? {}), ...extra, order: index + 1};
        });
    }

    // A field dropped on a section in the list lands in that section's first
    // group that takes fields. A section is not itself a container of fields --
    // a group is -- so something has to choose, and the first group is the one a
    // person sees at the top of the section they aimed at. A section whose only
    // groups are related lists takes nothing, and the drop is refused rather
    // than landing somewhere invisible.
    moveFieldToSection(fieldKey, sectionKey) {
        if (!this.configuring || !this.layerDraft) return false;
        const section = (this.sections ?? []).find((candidate) => String(candidate.key) === String(sectionKey));
        if (!section) return false;
        const group = (section.groups ?? []).find((candidate) => candidate.kind !== "related");
        if (!group) return false;
        return this.moveField(fieldKey, String(group.key), (group.fields ?? []).length);
    }

    // The section list is a drop target of its own rather than a sortable list:
    // a list would name the whole column, and a field has to land on one section
    // in it. sf-sortable publishes exactly this seam for a target that is not a
    // list, and it resolves by pointer, so moving a field to another section with
    // the keyboard is still missing.
    _bindSectionDropTarget() {
        if (!this.configuring) {
            this._releaseSectionTarget?.();
            this._releaseSectionTarget = null;
            return;
        }
        if (this._releaseSectionTarget) return;
        const register = globalThis.SF?.Sortable?.registerSortableDropTarget;
        if (typeof register !== "function") return;
        const sectionAt = (x, y) => {
            const under = globalThis.document?.elementFromPoint?.(x, y);
            // While the view is arranged the sections are rows of their own, so a
            // field may be dropped on a tab the same way it is dropped on a group.
            // This target is bound only while the view is arranged, and then the
            // sections are those rows (data-section-tab, the section key); the
            // reading list (sf-tabs) is never drawn at the same time.
            const item = under?.closest?.("[data-section-tab]");
            // Another panel's list is not this panel's drop target. The drawer
            // moves the content out of the element, so asking `closest` for an
            // sf-view-properties finds nothing at all -- which is why the first
            // version of this resolved on no section and a field dropped on the
            // list simply stayed where it was.
            const content = this.panelContent();
            if (!item || !content || !content.contains(item)) return null;
            return item;
        };
        this._releaseSectionTarget = register({
            resolve: (x, y, session) => {
                // A field lands in the section's first group; a whole area moves
                // to the section itself. Anything else is not ours.
                if (session?.group && !["field", "group"].includes(session.group)) return null;
                const item = sectionAt(x, y);
                if (!item) return null;
                const key = item.getAttribute("data-section-tab");
                if (key === this.selectedSection) return null;
                // The row's name, not its handle or icon: those are glyph
                // ligatures, and their words would be read into the label.
                return {
                    descriptor: {section: key},
                    rect: item.getBoundingClientRect(),
                    label: item.querySelector(".sf-property-view-section-tab-label")?.textContent?.trim()
                        || item.textContent?.trim() || key,
                };
            },
            drop: (session, descriptor) => {
                if (!descriptor?.section) return false;
                if (session?.group === "group") {
                    return this.moveGroup(session?.item, descriptor.section, Number.MAX_SAFE_INTEGER);
                }
                return this.moveFieldToSection(session?.item, descriptor.section);
            },
        });
    }

    moveField(fieldKey, toGroupKey, index) {
        if (!this.configuring || !this.layerDraft) return false;
        if (this.lockedForMe(`fields.${String(fieldKey)}.group`)) return false;
        const target = this._locateGroup(toGroupKey);
        if (!target) return false;
        let moved = null;
        let fromGroup = null;
        for (const section of this.sections) {
            for (const group of section.groups ?? []) {
                const at = (group.fields ?? []).findIndex((field) => String(field.key) === String(fieldKey));
                if (at >= 0) {
                    fromGroup = group;
                    [moved] = group.fields.splice(at, 1);
                    break;
                }
            }
            if (moved) break;
        }
        // A field being placed may be coming back from outside the arrangement
        // rather than from another group.
        let fromUnplaced = false;
        if (!moved) {
            const waiting = this.record?.unplaced ?? [];
            const at = waiting.findIndex((field) => String(field.key) === String(fieldKey));
            if (at >= 0) {
                [moved] = waiting.splice(at, 1);
                fromUnplaced = true;
            }
        }
        if (!moved) return false;
        const into = target.group.fields ?? (target.group.fields = []);
        const at = Math.max(0, Math.min(Number.isInteger(index) ? index : into.length, into.length));
        into.splice(at, 0, moved);
        this._writeOrder(this.layerDraft.fields, into, {group: String(toGroupKey)});
        if (fromUnplaced) {
            this._writeOrder(this.layerDraft.fields, this.record?.unplaced ?? [], {group: null});
        }
        if (fromGroup && fromGroup !== target.group) {
            this._writeOrder(this.layerDraft.fields, fromGroup.fields ?? [], {group: String(fromGroup.key)});
        }
        this.requestComponentUpdate("view-move");
        return this.saveView();
    }

    moveGroup(groupKey, toSectionKey, index) {
        if (!this.configuring || !this.layerDraft) return false;
        const target = this.sections.find((item) => String(item.key) === String(toSectionKey));
        if (!target) return false;
        let moved = null;
        let fromSection = null;
        for (const section of this.sections) {
            const at = (section.groups ?? []).findIndex((group) => String(group.key) === String(groupKey));
            if (at >= 0) {
                fromSection = section;
                [moved] = section.groups.splice(at, 1);
                break;
            }
        }
        if (!moved) return false;
        const into = target.groups ?? (target.groups = []);
        const at = Math.max(0, Math.min(Number.isInteger(index) ? index : into.length, into.length));
        into.splice(at, 0, moved);
        this._writeOrder(this.layerDraft.groups, into, {section: String(toSectionKey)});
        if (fromSection && fromSection !== target) {
            this._writeOrder(this.layerDraft.groups, fromSection.groups ?? [], {section: String(fromSection.key)});
        }
        this.requestComponentUpdate("view-move");
        return this.saveView();
    }

    // Width, template variant and hint, one field at a time. The value is written
    // into the layer and onto the drawn entry together, so the view moves under
    // the person's hand and the layer is what gets stored.
    setFieldView(fieldKey, patch = {}) {
        if (!this.configuring || !this.layerDraft) return false;
        // `label` is this view's name for the field, the same way a section and
        // an area carry one: the collection keeps its own, and resetting the
        // layer gives it back.
        // The template (variant) is the field's own, chosen once in the field
        // (C302 (2), C311 (6), RC-9): the card view writes none. A layer that
        // holds one is still read until 2027-01-01.
        const allowed = ["width", "hint", "label"];
        const change = Object.fromEntries(Object.entries(patch).filter(([key]) => allowed.includes(key)));
        if (!Object.keys(change).length) return false;
        const key = String(fieldKey);
        this.layerDraft.fields[key] = {...(this.layerDraft.fields[key] ?? {}), ...change};
        for (const section of this.sections) {
            for (const group of section.groups ?? []) {
                for (const field of group.fields ?? []) {
                    if (String(field.key) === key) Object.assign(field, change);
                }
            }
        }
        this.requestComponentUpdate("view-field");
        return this.saveView();
    }

    // The glyphs a section may be marked with. A hundred and twenty names from
    // the Framework's own icon set, the ones products actually reach for, read
    // in rows of what a record's sections are usually about -- what a thing is,
    // who it belongs to, when it happens, what it costs, what it is made of. A
    // host with its own vocabulary passes `section-icons` and this is replaced
    // wholesale rather than added to, because a list nobody chose is a list that
    // grows until it is useless.
    // The input as it was given: a list of glyph names, or nothing for the
    // component's own. A declared input answers with what it was told, so the
    // resolved list is a second question rather than this one's answer.
    get sectionIcons() {
        return this.getAttribute("section-icons") || "";
    }

    get sectionIconChoices() {
        const given = this.sectionIcons;
        if (given) return given.split(/[\s,]+/u).filter(Boolean);
        return sectionIcons();
    }

    // A section's glyph is this view's, like its name: the layer carries it and
    // resetting the layer gives the host's back.
    setSectionIcon(sectionKey, icon) {
        if (!this.configuring || !this.layerDraft) return false;
        const name = String(sectionKey);
        const section = this.sections.find((part) => String(part.key) === name);
        if (!section) return false;
        const next = String(icon ?? "").trim() || null;
        this.layerDraft.sections[name] = {...(this.layerDraft.sections[name] ?? {}), icon: next};
        section.icon = next;
        this.requestComponentUpdate("view-section-icon");
        return this.saveView();
    }

    // Naming what is on screen. A label is the layer's to set -- the port has
    // carried `label` for a section and a group since 1.6.0 -- so renaming is an
    // arrangement, not a change to the collection: what it renames is this
    // view's name for it, and resetting the layer gives the host's name back.
    renameEntry(kind, key, label) {
        if (!this.configuring || !this.layerDraft) return false;
        const buckets = {section: "sections", group: "groups"};
        const bucket = buckets[kind];
        if (!bucket) return false;
        const next = String(label ?? "").trim();
        if (!next) return false;
        const entry = this._findEntry(kind, key);
        if (!entry) return false;
        const name = String(key);
        this.layerDraft[bucket][name] = {...(this.layerDraft[bucket][name] ?? {}), label: next};
        entry.label = next;
        this.renaming = null;
        this.requestComponentUpdate("view-rename");
        return this.saveView();
    }

    startRenaming(kind, key) {
        if (!this.configuring) return false;
        this.renaming = {kind, key: String(key)};
        this.requestComponentUpdate("view-rename");
        return true;
    }

    cancelRenaming() {
        this.renaming = null;
        this.requestComponentUpdate("view-rename");
    }

    // Taking an area out of the view. Its fields are not destroyed with it: they
    // join the unplaced, which is where a field goes when it belongs to no area,
    // so nothing a person put in it is lost by removing the box around it.
    //
    // In the layer an area that is gone is an area that is hidden, because that
    // is what the port has a word for -- the collection still has it, this view
    // does not show it, and resetting the layer brings it back.
    removeGroup(groupKey) {
        if (!this.configuring || !this.layerDraft) return false;
        const target = this._locateGroup(groupKey);
        if (!target || !this.canChangeVisibility(target.group)) return false;
        for (const field of [...(target.group.fields ?? [])]) {
            this.moveFieldToUnplaced(String(field.key));
        }
        const name = String(groupKey);
        this.layerDraft.groups[name] = {...(this.layerDraft.groups[name] ?? {}), hidden: true};
        target.group.hidden = true;
        const section = this.sections.find((part) => (part.groups ?? []).includes(target.group));
        if (section) section.groups = (section.groups ?? []).filter((group) => group !== target.group);
        this.requestComponentUpdate("view-remove-group");
        return this.saveView();
    }

    // A tab is removed and its fields go to «Скрытые поля» (C311 (4)), where
    // the eye or a drag brings each back: one way to not show a field (C106
    // (1)). Its areas are hidden with it. It moved the areas to the tab that
    // remained before.
    removeSection(sectionKey) {
        if (!this.configuring || !this.layerDraft) return false;
        const name = String(sectionKey);
        const section = this.sections.find((part) => String(part.key) === name);
        if (!section || !this.canChangeVisibility(section)) return false;
        if (this.sections.length < 2) return false;
        const into = this.sections.find((part) => part !== section);
        for (const group of [...(section.groups ?? [])]) {
            if (group.kind !== "related") {
                for (const field of [...(group.fields ?? [])]) this.moveFieldToUnplaced(String(field.key), undefined, {save: false});
            }
            const groupName = String(group.key);
            this.layerDraft.groups[groupName] = {...(this.layerDraft.groups[groupName] ?? {}), hidden: true};
            group.hidden = true;
        }
        this.layerDraft.sections[name] = {...(this.layerDraft.sections[name] ?? {}), hidden: true};
        section.hidden = true;
        this.sections = this.sections.filter((part) => part !== section);
        if (this.selectedSection === name) this.selectedSection = String(into.key);
        this.requestComponentUpdate("view-remove-section");
        return this.saveView();
    }

    // The order of the sections, as a drag leaves them. A section is a tab in
    // this arrangement, and a tab nobody can move is an order the host chose
    // once and nobody since.
    moveSection(sectionKey, index) {
        if (!this.configuring || !this.layerDraft) return false;
        if (this.lockedForMe("sections.order")) return false;
        const name = String(sectionKey);
        const at = this.sections.findIndex((part) => String(part.key) === name);
        if (at < 0) return false;
        const next = [...this.sections];
        const [moved] = next.splice(at, 1);
        const to = Math.max(0, Math.min(Number.isInteger(index) ? index : next.length, next.length));
        next.splice(to, 0, moved);
        if (next.every((part, position) => part === this.sections[position])) return false;
        this.sections = next;
        this._writeOrder(this.layerDraft.sections, this.sections, {});
        this.requestComponentUpdate("view-move-section");
        return this.saveView();
    }

    // Making a new area, and a new section to hold areas. This is the one act in
    // arranging that does not rearrange what the host sent: it names something
    // the record does not carry yet, and the host decides whether to keep it --
    // the layer write says so, and the area survives the next read only if the
    // host returns it. Until then it is drawn from the layer, so a person sees
    // what they made straight away.
    addGroup(sectionKey) {
        if (!this.configuring || !this.layerDraft) return false;
        const section = this.sections.find((part) => String(part.key) === String(sectionKey))
            ?? this.sections[0];
        if (!section) return false;
        const key = this._newEntryKey("group");
        const group = {
            key,
            label: this.newGroupTitle,
            columns: 1,
            fields: [],
            hidden: false,
            rare: false,
            editable: true,
        };
        section.groups = [...(section.groups ?? []), group];
        this._writeOrder(this.layerDraft.groups, section.groups, {section: String(section.key)});
        this.layerDraft.groups[key] = {
            ...(this.layerDraft.groups[key] ?? {}),
            label: group.label,
            section: String(section.key),
            columns: 1,
            hidden: false,
        };
        this.renaming = {kind: "group", key};
        this.requestComponentUpdate("view-add-group");
        return this.saveView();
    }

    // A new tab comes with a «Поля» area (C311 (4)), so a field can be moved to
    // it at once from its «⋯ → На вкладку …».
    addSection() {
        if (!this.configuring || !this.layerDraft) return false;
        const key = this._newEntryKey("section");
        const groupKey = this._newEntryKey("group");
        const fieldsTitle = pageText(PROPERTY_VIEW_TEXT, "newTabGroupTitle", this);
        const group = {key: groupKey, label: fieldsTitle, columns: 1, fields: [], hidden: false, rare: false, editable: true};
        const section = {key, label: this.newSectionTitle, groups: [group], hidden: false, rare: false};
        this.layerDraft.groups[groupKey] = {label: fieldsTitle, section: key, columns: 1, hidden: false, order: 1};
        this.sections = [...this.sections, section];
        this._writeOrder(this.layerDraft.sections, this.sections, {});
        this.layerDraft.sections[key] = {
            ...(this.layerDraft.sections[key] ?? {}),
            label: section.label,
            hidden: false,
        };
        this.selectedSection = key;
        this.renaming = {kind: "section", key};
        this.requestComponentUpdate("view-add-section");
        return this.saveView();
    }

    // A key nobody else holds, said in the open so a host reading the layer can
    // tell a key this component made from one of its own.
    _newEntryKey(kind) {
        const stamp = Date.now().toString(36);
        const noise = Math.floor(Math.random() * 46655).toString(36).padStart(3, "0");
        return `view-${kind}-${stamp}${noise}`;
    }

    toggleEntryHidden(kind, key) {
        if (!this.configuring || !this.layerDraft) return false;
        const buckets = {section: "sections", group: "groups", field: "fields"};
        const bucket = buckets[kind];
        if (!bucket) return false;
        const entry = this._findEntry(kind, key);
        if (!entry || !this.canChangeVisibility(entry)) return false;
        const next = !entry.hidden;
        const name = String(key);
        this.layerDraft[bucket][name] = {...(this.layerDraft[bucket][name] ?? {}), hidden: next};
        entry.hidden = next;
        this.requestComponentUpdate("view-hidden");
        return this.saveView();
    }

    _findEntry(kind, key) {
        const name = String(key);
        for (const section of this.sections) {
            if (kind === "section" && String(section.key) === name) return section;
            for (const group of section.groups ?? []) {
                if (kind === "group" && String(group.key) === name) return group;
                for (const field of group.fields ?? []) {
                    if (kind === "field" && String(field.key) === name) return field;
                }
            }
        }
        return null;
    }

    // Applied immediately, the way column settings are, and against the layer
    // revision. A refusal or a conflict is not something to paper over: the
    // arrangement on screen is the component optimistic copy, so when the host
    // does not accept it the record is read again and the host resolution wins.
    async saveView() {
        if (!this.canConfigureView || !this.layerDraft) return null;
        // Save model C1 (study S-B, VL-93): arranging is a draft. A change is
        // drawn at once and written by «Сохранить» (one view.save), by
        // «Сохранить для всех» (view.save, then view.publish) or dropped by
        // «Отменить» with no write. A required view keeps its own rule.
        if (this.configuring && !this.viewRequired && !this._committing) {
            this.layerDirty = true;
            this.requestComponentUpdate("view-draft");
            return {answer: "applied", draft: true};
        }
        // Serialized, one write at a time. Two drags in quick succession would
        // otherwise both be sent against the revision the layer had before either
        // of them, so the second would be answered with a conflict the person
        // caused by being quick -- correct by the contract and useless to them.
        // Waiting means the second write carries the revision the first earned.
        const queued = this._viewWriting ?? Promise.resolve();
        let release;
        this._viewWriting = new Promise((done) => {
            release = done;
        });
        try {
            await queued;
            return await this._saveViewNow();
        } finally {
            release();
        }
    }

    async _saveViewNow() {
        if (!this.canConfigureView || !this.layerDraft) return null;
        // A required view: the edit is drawn and kept until the page is left,
        // and never written (C298).
        if (this.viewRequired) {
            this.requiredEdits = true;
            this.requestComponentUpdate("view-required");
            return {answer: "applied", local: true};
        }
        const kind = this.viewTarget;
        const epoch = ++this.viewEpoch;
        const answer = await this._raise("view.save", {
            record_id: null,
            collection: this.collection || null,
            target: {kind, revision: this._layerRevision(kind)},
            view: copy(this.layerDraft),
        }, {stale: () => epoch !== this.viewEpoch});
        if (!answer) return null;
        if (answer.answer === "applied") {
            this.entryErrors = new Map();
            this._storeLayer(kind, answer.revision ?? null, answer.view ?? this.layerDraft);
            // A host that normalised the layer is telling the component its copy
            // is not what was stored, so the arrangement is read again rather
            // than left as the component imagined it.
            // The port says a view write announces sf-property-view-state, so it
            // has to announce it when the write succeeds and not only when it
            // fails -- otherwise the declared event is a half-truth and a host
            // listening for it would hear only bad news.
            if (answer.view) await this.load("view-normalised");
            else {
                this._setState("ready");
                this.requestComponentUpdate("view-saved");
            }
            return answer;
        }
        if (answer.answer === "conflict") {
            this._storeLayer(kind, answer.revision ?? null, answer.view ?? null);
            this.message = answer.message || this.viewConflictText;
            await this.load("view-conflict");
            return answer;
        }
        if (answer.answer === "refused") {
            const errors = Object.entries(answer.entry_errors ?? {});
            this.entryErrors = new Map(errors.map(([key, value]) => [key, this.viewRefusalText({code: value}, String(value))]));
            await this.load("view-refused");
            // An error of the head or of no entry on screen is said as the card's message.
            const loose = errors.find(([key]) => !key.includes(":"));
            if (loose || !errors.length) this.message = this.viewRefusalText(loose ? {code: loose[1]} : answer, pageText(PROPERTY_VIEW_TEXT, "viewSaveFailedText", this));
            return answer;
        }
        this._setState("error", answer.message || pageText(PROPERTY_VIEW_TEXT, "viewSaveFailedText", this));
        return answer;
    }

    // «Сохранить для всех» (port 1.22.0 view.publish; C298, C311 (5), RC-1):
    // the host merges the personal layer into the profile's shared layer and
    // clears the personal one, in one write. A conflict carries the newer
    // shared layer: the card redraws and says «Вид изменился».
    async publishView() {
        if (!this.configuring || !this.canWriteShared || this.viewRequired) return null;
        await (this._viewWriting ?? Promise.resolve());
        const epoch = ++this.viewEpoch;
        const answer = await this._raise("view.publish", {
            record_id: null,
            collection: this.collection || null,
            profile: this.viewProfile,
            personal_revision: this._layerRevision("personal"),
            shared_revision: this._layerRevision("shared"),
        }, {stale: () => epoch !== this.viewEpoch});
        if (!answer) return null;
        if (answer.answer === "applied" || answer.answer === "conflict") {
            const shared = answer.shared ?? null;
            if (shared) this._storeLayer("shared", shared.revision ?? null, shared.view ?? null);
            if (answer.answer === "applied") {
                this._storeLayer("personal", answer.personal?.revision ?? null, null);
                this.message = pageText(PROPERTY_VIEW_TEXT, "viewPublishedText", this);
            } else {
                // A conflict carries both newer layers: the next publish asks with them.
                if (answer.personal) this._storeLayer("personal", answer.personal.revision ?? null, answer.personal.view ?? null);
                this.message = this.viewRefusalText(answer, pageText(PROPERTY_VIEW_TEXT, "viewChangedText", this));
            }
            this.layerDraft = this._layerCopy(this.viewTarget);
            // What «Отменить» puts back is now what everyone has.
            this.arrangementEntered = {kind: this.viewTarget, revision: this._layerRevision(this.viewTarget), view: this._layerCopy(this.viewTarget)};
            await this.load(answer.answer === "applied" ? "view-published" : "view-conflict");
            return answer;
        }
        this._setState("error", this.viewRefusalText(answer, pageText(PROPERTY_VIEW_TEXT, "viewSaveFailedText", this)));
        return answer;
    }

    // «Закрыть для изменений» (port 1.22.0 view.lock; C298, RC-2): one setting
    // the lower layers cannot change, for a person who may write the shared
    // layer. The host answers the locked list and the shared revision.
    async lockViewPath(path, locked = !this.isLocked(path)) {
        if (!this.configuring || !this.canWriteShared) return null;
        const epoch = ++this.viewEpoch;
        const answer = await this._raise("view.lock", {
            record_id: null,
            collection: this.collection || null,
            profile: this.viewProfile,
            path: String(path),
            locked: Boolean(locked),
            revision: this._layerRevision("shared"),
        }, {stale: () => epoch !== this.viewEpoch});
        if (!answer) return null;
        if ((answer.answer === "applied" || answer.answer === "conflict") && this.view) {
            if (Array.isArray(answer.locked)) this.view.locked = answer.locked.map(String);
            // Larena's path "required" answers whether the profile is now required.
            if (typeof answer.required === "boolean" && Array.isArray(this.view.profiles)) {
                this.view.profiles = this.view.profiles.map((item) => (item.id === this.viewProfile ? {...item, required: answer.required} : item));
            }
            const shared = this.view.layers?.shared;
            if (shared && answer.revision) this.view.layers = {...this.view.layers, shared: {...shared, revision: String(answer.revision)}};
            if (answer.answer === "conflict") this.message = this.viewRefusalText(answer, pageText(PROPERTY_VIEW_TEXT, "viewChangedText", this));
            this.requestComponentUpdate("view-lock");
            return answer;
        }
        this._setState("error", this.viewRefusalText(answer, pageText(PROPERTY_VIEW_TEXT, "viewSaveFailedText", this)));
        return answer;
    }

    // «Сохранить как моё» (C311 (5), RC-3): a personal profile from what is on
    // screen, for a view whose settings are locked. Not in a required view.
    get canSaveAsMine() {
        return this.configuring && !this.viewRequired && this.editableLayers.includes("personal");
    }

    saveAsMine() {
        if (!this.canSaveAsMine) return null;
        const current = this.viewProfiles.find((profile) => profile.id === this.viewProfile);
        const label = pageText(PROPERTY_VIEW_TEXT, "saveAsMineLabelText", this).replace("{name}", current?.label ?? "");
        return this.createViewProfile(label, {shared: false});
    }

    // The card head (port 1.22.0 view.head; C289 (6), C311 (2)): the title,
    // under it up to two fields, and the stage as a tonal badge. What the
    // draft layer says wins over what the host resolved.
    get viewHead() {
        const layered = this.configuring ? this.layerDraft?.head : null;
        const head = layered ?? this.view?.head ?? null;
        if (!head || typeof head !== "object") return {subtitle: [], status: null};
        const subtitle = Array.isArray(head.subtitle) ? head.subtitle.map(String).filter(Boolean).slice(0, 2) : [];
        return {subtitle, status: typeof head.status === "string" && head.status ? head.status : null};
    }

    // What the head draws under the title: the subtitle fields' values, and
    // the stage's option with its scheme for the tonal badge.
    get headLine() {
        const head = this.viewHead;
        const subtitle = head.subtitle.map((key) => {
            const field = this.asDrawn(this.headField(key));
            const value = this.changed?.has?.(key) ? this.changed.get(key) : field?.value;
            const text = field ? valueText(field, value, this.viewHost) : "";
            return text ? {key, text} : null;
        }).filter(Boolean);
        let status = null;
        const stage = head.status ? this.asDrawn(this.headField(head.status)) : null;
        if (stage) {
            const value = stage.value && typeof stage.value === "object" ? stage.value.value ?? stage.value.id : stage.value;
            const option = (stage.options ?? []).find((item) => String(item?.value ?? item?.id ?? item) === String(value ?? ""));
            const text = option ? String(option.label ?? option.text ?? option.value ?? "") : valueText(stage, stage.value, this.viewHost);
            if (text) status = {key: String(stage.key), text, scheme: option?.scheme ?? option?.color ?? "secondary", own: option?.scheme && option.status};
        }
        return {subtitle, status};
    }

    _writeHead(next) {
        // A 1.18.0 layer holds sections, groups and fields only.
        if (!this.configuring || !this.layerDraft || !this.hostSpeaksCardSettings || this.lockedForMe("head")) return false;
        this.layerDraft.head = {subtitle: next.subtitle.slice(0, 2), status: next.status ?? null};
        // Drawn after the mode too, before the next read brings the host's.
        if (this.view) this.view.head = copy(this.layerDraft.head);
        this.requestComponentUpdate("view-head");
        return this.saveView();
    }

    toggleHeadSubtitle(fieldKey) {
        const head = this.viewHead;
        const key = String(fieldKey);
        const subtitle = head.subtitle.includes(key)
            ? head.subtitle.filter((item) => item !== key)
            : [...head.subtitle, key].slice(-2);
        return this._writeHead({...head, subtitle});
    }

    setHeadStatus(fieldKey) {
        const head = this.viewHead;
        const key = fieldKey == null ? null : String(fieldKey);
        return this._writeHead({...head, status: head.status === key ? null : key});
    }

    // The field the head names, wherever it stands (hidden ones too).
    headField(key) {
        const name = String(key);
        for (const section of this.sections ?? []) {
            for (const group of section.groups ?? []) {
                for (const field of group.fields ?? []) if (String(field.key) === name) return field;
            }
        }
        return (this.unplaced ?? []).find((field) => String(field.key) === name) ?? null;
    }

    // «Добавить поле» is structure, not view (C311 (1)): it opens the data
    // owner's field editor. The card says which collection and where; the
    // host opens its editor.
    openStructureEditor(groupKey = null) {
        const located = groupKey ? this._locateGroup(groupKey) : null;
        return this.sfEmit?.("structure", {
            collection: this.collection || null,
            section: located ? String(located.section.key) : (this.selectedSection || null),
            group: groupKey ? String(groupKey) : null,
        }, {cancelable: true}) ?? null;
    }

    // The eye of a field in «Скрытые поля» (C311 (5)): back into the open
    // tab's first area that takes fields.
    showHiddenField(fieldKey) {
        if (!this.configuring) return false;
        const sections = this.sections ?? [];
        const section = sections.find((part) => String(part.key) === this.selectedSection) ?? sections[0];
        const group = (section?.groups ?? []).find((candidate) => candidate.kind !== "related" && !candidate.hidden);
        if (!group) return false;
        // A field a layer hid comes back shown, not only placed.
        const key = String(fieldKey);
        if (this.layerDraft) this.layerDraft.fields[key] = {...(this.layerDraft.fields[key] ?? {}), hidden: false};
        const waiting = (this.record?.unplaced ?? []).find((field) => String(field.key) === key);
        if (waiting) waiting.hidden = false;
        return this.moveField(key, String(group.key), (group.fields ?? []).length);
    }

    // A tab's «⋯» (C311 (4), TB-1): name, icon, up, down, hide, delete, and
    // the lock for those who may write the shared layer.
    tabMenuEntries(sectionKey) {
        const at = this.sections.findIndex((section) => String(section.key) === String(sectionKey));
        const section = this.sections[at];
        if (!section) return [];
        const word = (key) => pageText(PROPERTY_VIEW_TEXT, key, this);
        const path = `sections.${String(section.key)}`;
        const mine = !this.lockedForMe(path);
        const entries = [
            {id: "tab-rename", text: word("tabRenameText"), icon: "edit", disabled: !mine},
            {id: "tab-icon", text: word("tabIconText"), icon: "category", disabled: !mine},
            {id: "tab-up", text: word("tabUpText"), icon: "arrow_upward", disabled: at === 0 || this.lockedForMe("sections.order")},
            {id: "tab-down", text: word("tabDownText"), icon: "arrow_downward", disabled: at === this.sections.length - 1 || this.lockedForMe("sections.order")},
            {type: "separator"},
            {id: "tab-hide", text: word(section.hidden ? "tabShowText" : "tabHideText"), icon: section.hidden ? "visibility" : "visibility_off", disabled: !mine},
            {id: "tab-delete", text: word("tabDeleteText"), icon: "delete", danger: true, disabled: !mine || this.sections.length < 2},
        ];
        if (this.canWriteShared) {
            entries.push({type: "separator"});
            entries.push(this.isLocked(path)
                ? {id: "tab-lock", text: word("unlockText"), icon: "lock_open"}
                : {id: "tab-lock", text: word("lockText"), icon: "lock"});
        }
        return entries;
    }

    openTabMenu(anchor, sectionKey) {
        const key = String(sectionKey);
        return this.openStandardMenu(anchor, {
            label: pageText(PROPERTY_VIEW_TEXT, "tabMenuText", this).replace("{name}", String(this.sections.find((section) => String(section.key) === key)?.label ?? key)),
            entries: this.tabMenuEntries(key),
            select: (id) => this.chooseTabEntry(key, id),
        });
    }

    chooseTabEntry(sectionKey, id) {
        const key = String(sectionKey);
        const at = this.sections.findIndex((section) => String(section.key) === key);
        if (at < 0) return false;
        if (id === "tab-rename") return this.startRenaming("section", key);
        if (id === "tab-icon") {
            // VL-91 (SB-13): the tab already selected renders nothing new, so
            // waiting for the next render never pressed the glyph choice. The
            // choice is looked for once the menu has closed (its focus went
            // back) and again on the next frames while the section draws.
            this.selectSection(key);
            const find = () => (this.panelContent?.() ?? this).querySelector?.(`[data-icon-for="${CSS.escape(key)}"] [data-action="section-icon"] button, [data-icon-for="${CSS.escape(key)}"] [data-action="section-icon"]`);
            const press = (tries) => {
                const trigger = find();
                if (trigger) trigger.click?.();
                else if (tries > 0) requestAnimationFrame(() => press(tries - 1));
            };
            setTimeout(() => press(30), 60);
            return true;
        }
        if (id === "tab-up") return this.moveSection(key, at - 1);
        if (id === "tab-down") return this.moveSection(key, at + 1);
        if (id === "tab-hide") return this.toggleEntryHidden("section", key);
        if (id === "tab-delete") return this.removeSection(key);
        if (id === "tab-lock") return this.lockViewPath(`sections.${key}`);
        return false;
    }

    // A field's «⋯» in the arranging mode (C311 (2), (4)): the head's fields
    // and stage for the admin, «На вкладку …» at every width, the lock.
    fieldMenuEntries(fieldKey) {
        const key = String(fieldKey);
        const field = this.headField(key);
        const word = (name) => pageText(PROPERTY_VIEW_TEXT, name, this);
        const entries = [];
        const head = this.viewHead;
        if (this.canWriteShared && !this.lockedForMe("head")) {
            entries.push({id: "head-subtitle", text: word(head.subtitle.includes(key) ? "headSubtitleOffText" : "headSubtitleOnText"), icon: "title"});
            if (Array.isArray(field?.options) && field.options.length) {
                entries.push({id: "head-status", text: word(head.status === key ? "headStatusOffText" : "headStatusOnText"), icon: "label"});
            }
        }
        const here = this.sections.find((section) => (section.groups ?? []).some((group) => (group.fields ?? []).some((item) => String(item.key) === key)));
        const others = this.sections.filter((section) => section !== here
            && (section.groups ?? []).some((group) => group.kind !== "related"));
        if (others.length && !this.lockedForMe(`fields.${key}.group`)) {
            if (entries.length) entries.push({type: "separator"});
            for (const section of others) {
                entries.push({id: `to-tab:${String(section.key)}`, text: word("toTabText").replace("{name}", String(section.label ?? section.key)), icon: "drive_file_move"});
            }
        }
        if (this.canWriteShared) {
            if (entries.length) entries.push({type: "separator"});
            const path = `fields.${key}.hidden`;
            entries.push(this.isLocked(path)
                ? {id: "field-lock", text: word("unlockText"), icon: "lock_open"}
                : {id: "field-lock", text: word("lockText"), icon: "lock"});
        }
        return entries;
    }

    openFieldMenu(anchor, fieldKey) {
        const key = String(fieldKey);
        const entries = this.fieldMenuEntries(key);
        if (!entries.length) return null;
        return this.openStandardMenu(anchor, {
            label: pageText(PROPERTY_VIEW_TEXT, "fieldMenuText", this).replace("{name}", String(this.headField(key)?.label ?? key)),
            entries,
            select: (id) => this.chooseFieldEntry(key, id),
        });
    }

    chooseFieldEntry(fieldKey, id) {
        const key = String(fieldKey);
        const value = String(id ?? "");
        if (value === "head-subtitle") return this.toggleHeadSubtitle(key);
        if (value === "head-status") return this.setHeadStatus(key);
        if (value === "field-lock") return this.lockViewPath(`fields.${key}.hidden`);
        if (value.startsWith("to-tab:")) return this.moveFieldToSection(key, value.slice("to-tab:".length));
        return false;
    }

    _storeLayer(kind, revision, view) {
        if (!this.view) return;
        this.view.layers = {...(this.view.layers ?? {})};
        this.view.layers[kind] = {revision, view: view ? copy(view) : null};
        this.layerDraft = this._layerCopy(kind);
    }

    // A reset writes nothing against the revision -- it never sends the component
    // idea of the defaults, because the host owns those and writing them would
    // overwrite them with a guess.
    async resetView() {
        if (!this.canConfigureView) return null;
        this.resetAsked = false;
        // Behind the same queue as a save: a reset racing a save in flight would
        // clear a layer and then store the save's revision over the cleared one.
        await (this._viewWriting ?? Promise.resolve());
        // «Вернуть как у всех» clears the person's own layer and nothing else
        // (C311 (5), RC-3): it cleared the layer of the profile, the shared one
        // included. A shared reset is the picker row's, for the admin.
        const kind = this.editableLayers.includes("personal") ? "personal" : this.viewTarget;
        const epoch = ++this.viewEpoch;
        const answer = await this._raise("view.reset", {
            record_id: null,
            collection: this.collection || null,
            target: {kind, revision: this._layerRevision(kind)},
        }, {stale: () => epoch !== this.viewEpoch});
        if (!answer) return null;
        if (answer.answer === "applied" || answer.answer === "conflict") {
            if (answer.answer === "conflict") this.message = answer.message || this.viewConflictText;
            this._storeLayer(kind, answer.revision ?? null, null);
            this.entryErrors = new Map();
            await this.load("view-reset");
            return answer;
        }
        this._setState("error", answer.message || pageText(PROPERTY_VIEW_TEXT, "viewResetFailedText", this));
        return answer;
    }
}

answerActions(SfPropertyView, manifest);
for (const [name, attribute] of OWN_WORDS) {
    // A word with a rule of its own is written as a getter in the class.
    if (Object.hasOwn(SfPropertyView.prototype, name)) continue;
    Object.defineProperty(SfPropertyView.prototype, name, {
        configurable: true,
        get() { return this.getAttribute(attribute) || pageText(PROPERTY_VIEW_TEXT, name, this); },
    });
}
// After the words: they are settings too.
settingSetters(SfPropertyView, manifest);

SfPropertyView.define("sf-view-properties");

export {SfPropertyView, SUPPORTED_PORT_VERSIONS};
