// A few properties as a block in a flow: a chat message, a feed entry, any
// stream where content follows content. It shows a record's fields, or asks the
// person to fill in a few and send them; after the answer it stays in the flow
// as what was sent, read-only. Design: ui-view docs/design/sf-view-flow.md.
//
// It is the record component's field drawing and the Framework's confirm
// surface put together, with nothing copied from either:
//
// - the confirm surface (SIMAI Framework helpers/confirm-surface.js, the one
//   sf-confirm and sf-confirm-change share) is the answer's state machine:
//   open, pending, accepted, declined, expired, the expiry timer, the answer and
//   expired events, the actions open, answer, confirm and cancel, and the focus
//   moved to the status line when the answers go;
// - every field is drawn by sf-view-properties' js/field-value.js over the
//   Framework field renderers (SF.fieldRenderers), and its `when` read with
//   that component's js/conditions.js (through ./js/answer.js).
//
// The block owns no data. Its fields are the host's settings, a Send is an
// event with the values, and the host answers with settle() in the record
// port's words -- applied, or refused with the fields' errors -- or sets state.
//
// It renders into its own light DOM, like every Smart component: the field
// controls are Smart elements whose stylesheets are document-level.
import SfBaseElement from "../../core/js/smart-base";
import {applied, elementFromManifest, refused} from "../../core/js/element-manifest";
import {confirmSurface} from "../helpers/confirm-surface.js";
import {renderViewFlowTemplate} from "./js/templates/default.js";
import {speakingControl} from "../view-properties/js/field-error.js";
import {FieldAsking, sameMoment} from "../view-common/field-validity.js";
import {answerValues, answeredFields, groupsOf, missingRequired, readSettle, shownFields, valuesOnScreen} from "./js/answer.js";
import manifest from "./component.json";
import en from "./lang/en.json";
import ru from "./lang/ru.json";

const BlockElement = elementFromManifest(manifest, {
    base: SfBaseElement,
    lang: {en, ru},
    source: "ru",
});

const Surface = confirmSurface(BlockElement, {
    kind: "sf-view-flow",
    block: "sf-view-flow",
    answerId: "blockId",
});

// The first control of a field, for the focus a stopped or refused Send moves.
const CONTROL = "input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled]), "
    + "[contenteditable=true], button:not([disabled]), [tabindex]:not([tabindex='-1'])";

const own = (element, name) => Object.prototype.hasOwnProperty.call(element, name);

class SfViewFlow extends Surface {
    static get props() {
        return {
            ...super.props,
            templateName: {attribute: "template", default: "default"},
            // The lists are properties (the usual case: a host has objects) or
            // their attributes in JSON (markup, the Studio).
            fields: {attribute: "fields", type: Array, default: []},
            groups: {attribute: "groups", type: Array, default: []},
        };
    }

    constructor() {
        super();
        this._fields = null;
        this._groups = null;
        this._formatter = null;
        // What the person typed and has not sent, by key.
        this._changed = new Map();
        // The messages under the fields: the block's own (a required field left
        // empty) and the host's (settle refused with errors).
        this._errors = new Map();
        // An entry a control knows is not a value yet (a mask not filled): the
        // renderer set says so through setFieldError, and it holds a Send.
        this._inputErrors = new Map();
        this._controlErrors = new Set();
        // The same for a field that knows its entry is wrong and reports
        // nothing (a number past its bounds): asked before a Send, as the
        // record card asks before a save.
        this._askedErrors = this._fieldAsking();
        // The sentence of the status line while open: a stopped Send, or the host's.
        this._message = "";
        // A collapsible group the person opened or closed, by key.
        this._toggled = new Map();
        // The values of the last Send, and the ones the host settled with.
        this._sent = null;
        this._answered = null;
        this._answer = null;
        // A value set as a property before the element was defined is an own
        // property that would hide the accessor; it is taken through it.
        for (const name of ["fields", "groups", "formatFieldValue"]) {
            if (!own(this, name)) continue;
            const early = this[name];
            delete this[name];
            this[name] = early;
        }
    }

    // Another block-id is another question: what was typed, said and sent for the
    // one before is not its. A block given its first name keeps what it holds.
    attributeChangedCallback(name, previous, next) {
        super.attributeChangedCallback?.(name, previous, next);
        if (name === "block-id" && previous && previous !== next) this._leaveBlock();
    }

    _leaveBlock() {
        for (const held of [this._changed, this._errors, this._inputErrors, this._controlErrors, this._toggled, this._askedErrors]) held.clear();
        this._askedErrors = this._fieldAsking();
        this._message = "";
        this._sent = null;
        this._answered = null;
        this._answer = null;
        // The controls are drawn anew: they hold half-typed text themselves.
        this._entriesKey = {};
        this.settleAsks({accepted: false, reason: "cancelled"});
        // Its own Send was on the way: the answer to it is not this question's.
        if (this.state === "pending" && this._pressed !== null) {
            this._late = (this._late ?? 0) + 1;
            this.setAttribute("state", "open");
        }
        this.requestComponentUpdate("block");
    }

    /** One set of controls and of what is half typed in them. */
    get entriesKey() {
        return (this._entriesKey ??= {});
    }

    // ── data ───────────────────────────────────────────────────────────────

    get fields() {
        const value = this._fields ?? this.getProp("fields");
        return Array.isArray(value) ? value : [];
    }

    set fields(value) {
        this._fields = Array.isArray(value) ? value.map((field) => ({...field})) : null;
        this.requestComponentUpdate("fields");
    }

    get groups() {
        const value = this._groups ?? this.getProp("groups");
        return Array.isArray(value) ? value : [];
    }

    set groups(value) {
        this._groups = Array.isArray(value) ? value.map((group) => ({...group})) : null;
        this.requestComponentUpdate("groups");
    }

    /** The host's formatting of a value shown (as a property-view host's formatFieldValue); optional. */
    get formatFieldValue() {
        return this._formatter;
    }

    set formatFieldValue(value) {
        this._formatter = typeof value === "function" ? value : null;
        this._viewHost = null;
        this.requestComponentUpdate("format");
    }

    get mode() {
        return this.getAttribute("mode") === "edit" ? "edit" : "view";
    }

    set mode(value) {
        this.setAttribute("mode", value === "edit" ? "edit" : "view");
    }

    /** The groups drawn: the host's groups, or its fields as one group. */
    get blockGroups() {
        return groupsOf({fields: this.fields, groups: this.groups});
    }

    /** The values a Send would carry now. */
    get values() {
        return answerValues(this.blockGroups, this._changed);
    }

    // The host the view renderers read: its formatFieldValue first; a date it
    // did not format reads as the SIMAI Framework's field renderers read it
    // (VF-10: the set's own date parsing is gone).
    get viewHost() {
        if (this._viewHost) return this._viewHost;
        this._viewHost = {
            formatFieldValue: (field, value) => {
                const given = this._formatter?.(field, value);
                return typeof given === "string" ? given : undefined;
            },
        };
        return this._viewHost;
    }

    // ── what the field renderers call (view-properties/js/field-value.js) ──

    // A field speaks for the block it was drawn in, also as the render takes it off
    // the page (Chrome sends its last change then): the next block takes nothing of it.
    _ofBlockBefore(field) {
        return field?.entrySeat !== undefined && field.entrySeat !== this.entriesKey;
    }

    // `undefined` takes a change back; a value equal to the one given is no change.
    changeField(field, value) {
        if (this._ofBlockBefore(field)) return this;
        const key = String(field?.key ?? "");
        if (!key) return this;
        const given = value !== undefined && (Object.hasOwn(field ?? {}, "value") && JSON.stringify(value) === JSON.stringify(field.value ?? null)
            || field?.entrySeat !== undefined && sameMoment(field, value));
        if (value === undefined || given) this._changed.delete(key);
        else this._changed.set(key, value);
        this._errors.delete(key);
        if (this._askedErrors.has(key)) this._askedErrors.ask(field);
        this._message = "";
        this.requestComponentUpdate("changed");
        return this;
    }

    reportFieldError(field, message) {
        if (this._ofBlockBefore(field)) return this;
        const key = String(field?.key ?? "");
        if (!key) return this;
        const before = this._inputErrors.get(key);
        if (message) {
            this._inputErrors.set(key, String(message));
            this._controlErrors.add(key);
        } else if (this._controlErrors.has(key)) {
            this._inputErrors.delete(key);
            this._controlErrors.delete(key);
        }
        if (this._inputErrors.get(key) !== before) this.requestComponentUpdate("errors");
        return this;
    }

    _fieldAsking() {
        return new FieldAsking({
            errors: this._inputErrors, reported: this._controlErrors,
            rootOf: (key) => this._valueRoot(key), fieldOf: (key) => this._answeredFields().find((field) => String(field.key) === key),
            isOff: () => false, isChanged: (key) => this._changed.has(key),
            update: () => {
                // Corrected without a change of value: the stopped Send is over.
                if (!this._inputErrors.size && !this._errors.size) this._message = "";
                this.requestComponentUpdate("errors");
            },
        });
    }

    _answeredFields() {
        const groups = this.blockGroups;
        return answeredFields(groups, valuesOnScreen(groups, this._changed));
    }

    // Where a field's value is drawn; null while it is not.
    _valueRoot(key) {
        const field = this.querySelector(`.sf-view-flow__field[data-field="${CSS.escape(String(key))}"]`);
        return field?.querySelector(".sf-view-flow__value") ?? field ?? null;
    }

    openReference(field, value) {
        this.sfEmit("open", {id: this.questionKey, field: String(field?.key ?? ""), value});
    }

    toggleGroup(key) {
        const group = this.blockGroups.find((entry) => entry.key === key);
        if (!group?.collapsible) return;
        this._toggled.set(key, !this.groupCollapsed(group));
        this.requestComponentUpdate("groups");
    }

    // A group holding an error is open, whatever was chosen: an error nobody
    // can see is not an answer anybody can correct.
    groupCollapsed(group) {
        if (!group.collapsible) return false;
        if (group.fields.some((field) => this._errors.has(String(field.key)) || this._inputErrors.has(String(field.key)))) return false;
        return this._toggled.has(group.key) ? this._toggled.get(group.key) : group.collapsed;
    }

    // ── the answer ─────────────────────────────────────────────────────────

    // Send first checks what the block can know itself: every required field
    // filled and no control holding an entry that is not a value yet. Then the
    // confirm surface takes it (pending, the answer event).
    answer(params = {}) {
        const accepted = this.readAnswer(params);
        if (accepted !== null && this.mode !== "edit") return refused("view");
        if (accepted === true && this.shownState === "open" && !this.getProp("disabled")) {
            const groups = this.blockGroups;
            const answered = this._answeredFields();
            this._askedErrors.askAll(answered);
            const missing = missingRequired(groups, this._changed);
            // A field its condition hides is not sent and holds nothing.
            const wrong = answered.map((field) => String(field.key)).filter((key) => this._inputErrors.has(key));
            if (missing.length || wrong.length) {
                const word = this.requiredErrorText;
                for (const key of missing) this._errors.set(key, word);
                this._message = this.getProp("invalidText") || this.sfWord("invalid-text");
                this.requestComponentUpdate("errors");
                this.whenRendered(() => this.focusField(missing[0] ?? wrong[0]), {next: true});
                return refused("invalid");
            }
            this._sent = answerValues(groups, this._changed);
            this._message = "";
        }
        if (accepted !== null) this._answer = accepted;
        return super.answer(params);
    }

    get requiredErrorText() {
        return this.getProp("requiredText") || this.sfWord("required-text");
    }

    // The answer event carries the values with a Send: the whole answer.
    sfEmit(verb, detail = {}, options) {
        if (verb === "answer" && detail?.accepted === true) return super.sfEmit(verb, {...detail, values: {...(this._sent ?? {})}}, options);
        return super.sfEmit(verb, detail, options);
    }

    /**
     * The host's answer to the person's: {answer: applied, values?} shows the
     * values sent (or the host's), read-only; refused with errors reopens the
     * block with each message under its field; refused closed or expired
     * closes it. A Cancel answered applied is declined.
     */
    settle(params = {}) {
        if (this.mode !== "edit") return refused("view");
        // Nothing is asked here now, and a Send of the block before was left
        // without its answer: this is that answer, late.
        if (this._late && !(this.state === "pending" && this._pressed !== null)) {
            this._late -= 1;
            return refused("unknown-answer");
        }
        const result = params && typeof params === "object" && "result" in params && Object.keys(params).length === 1 ? params.result : params;
        const read = readSettle(result, {accepted: this._answer !== false});
        const focusWasInside = this.contains(this.ownerDocument.activeElement);
        this._errors = new Map(Object.entries(read.errors));
        // An error of a field that is not on screen (its condition hides it, the
        // block does not hold it) has no field to stand at: the status line says
        // it, after the host's own sentence, so no refusal is silent.
        const groups = this.blockGroups;
        const values = valuesOnScreen(groups, this._changed);
        const drawn = groups.flatMap((group) => shownFields(group.fields, values)).map((field) => String(field.key));
        const rest = Object.entries(read.errors).filter(([key]) => !drawn.includes(key)).map(([, message]) => message);
        this._message = [...new Set([read.message, ...rest])].filter(Boolean).join(" ");
        if (read.state === "accepted") this._answered = read.values ?? this._sent ?? null;
        this.requestComponentUpdate("settled");
        this.setAttribute("state", read.state);
        const first = drawn.find((key) => this._errors.has(key));
        if (read.state === "open" && first !== undefined) this.whenRendered(() => this.focusField(first), {next: true});
        else if (focusWasInside) this.whenRendered(() => this.focusStatus(), {next: true});
        return read.state === "open" ? refused(this._errors.size ? "invalid" : "refused") : applied();
    }

    // While open the status line says the block's sentence (a stopped Send, the
    // host's refusal) before the time it can be answered by.
    statusText(shown) {
        if (shown === "open" && this._message) return this._message;
        return super.statusText(shown);
    }

    focusField(key) {
        if (key === undefined || key === null) return;
        const value = this._valueRoot(key);
        if (!value) return;
        // The control the error stands at, on the part a person types in (a rich
        // text's text, not the first button of its toolbar), else the value's
        // first control; never the help mark beside the label.
        const speaking = speakingControl(value, {missing: this._errors.get(String(key)) === this.requiredErrorText});
        const control = speaking?.focusDelegate?.() ?? (speaking ?? value).querySelector(CONTROL);
        (control ?? value).focus?.({preventScroll: false});
    }

    // The value a closed block shows: the one settled or sent, else the host's.
    shownValue(field) {
        const key = String(field.key);
        if (this._answered && Object.hasOwn(this._answered, key)) return this._answered[key];
        if (this._changed.has(key)) return this._changed.get(key);
        return field.value;
    }

    templateContext() {
        const base = this.confirmContext();
        const mode = this.mode;
        const state = base.state;
        const editing = mode === "edit" && (state === "open" || state === "pending");
        const errors = this._inputErrors.size ? new Map([...this._errors, ...this._inputErrors]) : this._errors;
        return {
            ...base,
            mode,
            editing,
            // A Cancel and a run-out time leave nothing to read but the outcome.
            fieldsShown: mode === "view" || editing || state === "accepted",
            footShown: mode === "edit",
            // The controls stay where they are while an answer is on its way or
            // the block is disabled, inert rather than redrawn as text.
            fieldsLocked: editing && (state === "pending" || Boolean(this.getProp("disabled"))),
            groups: this.blockGroups,
            entriesKey: this.entriesKey,
            changed: this._changed,
            errors,
            controlErrors: this._controlErrors,
            requiredErrorText: this.requiredErrorText,
            size: this.getProp("size") === "1" ? "1" : "1/2",
            viewHost: this.viewHost,
            emptyText: this.getProp("emptyText") || this.sfWord("empty-text"),
            blockLabel: this.sfWord("block-label"),
            submitText: this.getProp("submitText") || this.sfWord("submit-text"),
            cancelText: this.getProp("cancelText") || this.sfWord("cancel-text"),
            cancelable: this.getProp("cancelable") !== false,
            statusIcon: state === "open" && this._message ? "error" : base.statusIcon,
            statusError: state === "open" && Boolean(this._message),
            canPickRecords: false,
            canUploadFiles: false,
        };
    }

    template() {
        return renderViewFlowTemplate(this.templateContext());
    }
}

SfViewFlow.define("sf-view-flow");
