import {validityWords} from "../helpers/form-field.js";

// What a drawn field says is wrong with what a person entered into it: a number
// outside its bounds, a date the field does not take. Asked before a save, for
// such a field reports nothing by itself (an entry the renderer set knows is
// not a value comes through setFieldError instead).
//
// Read from the control's own ValidityState, so a control that has none, or is
// not loaded yet, never holds a save. Not taken as a refusal:
// - an empty required field (value-missing): the caller has its own rule;
// - a custom error, which is the page's or an upload's, not the entry's;
// - a stored value that breaks the rules and was not touched (`changed` false):
//   it is not sent. A refused text is no change either, but the control has no
//   form value for it, and that tells the two apart.

/** The Framework controls under `root` (itself included), the outer ones only. */
function controls(root) {
    const found = [];
    for (const node of [root, ...(root?.querySelectorAll?.("*") ?? [])]) {
        if (!node?.localName?.startsWith("sf-") || !node.validity) continue;
        if (!found.some((outer) => outer.contains(node))) found.push(node);
    }
    return found;
}

/** {control, message} of the first control that refuses its entry, or null. */
export function fieldRefusal(root, {changed = true} = {}) {
    for (const control of controls(root)) {
        const {validity} = control;
        if (validity.valid !== false || control.willValidate === false || validity.valueMissing || validity.customError) continue;
        if (!changed && String(control.sfFormValue?.() ?? "") !== "") continue;
        // The words of the control where it judged the entry itself, else its
        // words for what its native box found, never the browser's.
        const native = control.sfValidityAnchor?.()?.validity?.valid === false;
        const own = String(control.validationMessage ?? "").trim();
        const message = (native ? validityWords(control) || own : own || validityWords(control)).trim();
        if (message) return {control, message};
    }
    return null;
}

// How much of its text a day, a date with a time and a time of day show in their control.
const MOMENTS = Object.freeze({date: 10, datetime: 16, time: 5});

/**
 * Whether a day, a date with a time or a time of day a control sends is what the field
 * holds, to the eye. A control says it is empty with "" or null, a record without one with
 * null, "" or nothing: a date typed and erased is no entry. One cleared has forgotten the
 * seconds and the zone it never showed: the same day and minute put back is the record's own.
 */
export function sameMoment(field, value) {
    const cut = MOMENTS[field?.propertyType ?? field?.property_type ?? field?.type ?? field?.dataType];
    if (!cut) return false;
    const held = field.value && typeof field.value === "object" ? field.value.value : field.value;
    const [was, is] = [held, value].map((one) => String(one ?? "").trim().replace(" ", "T"));
    if (!was || !is) return was === is;
    const zone = (text) => /(?:Z|[+-]\d{2}:?\d{2})$/u.exec(text.slice(cut))?.[0] ?? "";
    return was.slice(0, cut) === is.slice(0, cut) && ["", zone(was)].includes(zone(is));
}

// What sf-input-date says of a text it does not take. The text is in its box alone, so a
// field drawn anew has the day before it. An empty required one has no text to keep.
const REFUSED_TEXT = ["badInput", "rangeUnderflow", "rangeOverflow", "stepMismatch"];

const datesOf = (root) => [root, ...(root?.querySelectorAll?.("*") ?? [])].filter((node) => node?.localName === "sf-input-date");

/** The refused texts of the dates and times under `root`: [{at, text}], by their order. */
function refusedTexts(root) {
    return datesOf(root)
        .map((date, at) => ({at, text: REFUSED_TEXT.some((flag) => date.validity?.[flag]) ? date.querySelector?.("sf-input")?.value : ""}))
        .filter(({text}) => text);
}

/**
 * The asking of a surface of fields (the record card, a block in a flow): what
 * the drawn fields refuse is held in the surface's own map of entries that are
 * not values, beside what the renderer set reports, so one rule stops them all.
 *   errors      that map, by key;  reported  the keys the renderer set reported
 *   rootOf(key)      where the field is drawn, null while it is not: it keeps
 *                    what it said while it was
 *   fieldOf(key)     the field as it stands now; isOff(field)  not to be asked
 *   isChanged(key)   whether the person changed its value;  update()  redraw
 *   back(key)        a refused date is in its field drawn anew again
 */
export class FieldAsking {
    constructor(surface) {
        this.surface = surface;
        this.held = new Map();
        this.heard = new WeakSet();
        // The refused texts of a field, by the control that is held for it.
        this.texts = new WeakMap();
    }

    has(key) { return this.held.has(key); }

    keys() { return this.held.keys(); }

    clear() { this.held.clear(); }

    delete(key) { return this.held.delete(key); }

    askAll(fields) {
        const keys = new Set(fields.map((field) => String(field.key ?? "")));
        for (const key of [...this.held.keys()]) if (!keys.has(key)) this.hold(key, null);
        for (const field of fields) this.ask(field);
        this._keepTexts();
    }

    // Asked before the fields go off the page: a refused date goes with its control.
    _keepTexts() {
        for (const [key, control] of this.held) {
            const root = control.isConnected ? this.surface.rootOf(key) : null;
            if (root) this.texts.set(control, refusedTexts(root));
        }
    }

    // The field is drawn anew: the text is put in its box and said as a person leaving it
    // says it, so the field judges it itself. False where there is none, or no such field.
    _giveBack(key, before, root) {
        const {fieldOf, isChanged, back} = this.surface;
        const texts = this.texts.get(before) ?? [];
        const dates = datesOf(root);
        const boxes = texts.map(({at, text}) => ({text, date: dates[at], box: dates[at]?.querySelector?.("sf-input")}));
        if (!boxes.length || boxes.some(({date}) => !date)) return false;
        const late = boxes.flatMap(({date, box}) => [date, box]).filter((node) => node?.isRendered === false);
        if (late.length) {
            Promise.all(late.map((node) => node.whenRendered())).then(() => {
                if (this.held.get(key) === before) this.ask(fieldOf(key));
            });
            return true;
        }
        if (boxes.some(({box}) => !box)) return false;
        this.texts.delete(before);
        for (const {box, text} of boxes) {
            box.value = text;
            box.dispatchEvent(new Event("change", {bubbles: true}));
        }
        this.hold(key, fieldRefusal(root, {changed: isChanged(key)}));
        back?.(key);
        return true;
    }

    // `typed`: the person changed the field just now. True where a text was given back.
    ask(field, {typed = false} = {}) {
        const {reported, rootOf, isOff, isChanged} = this.surface;
        const key = String(field?.key ?? "");
        if (!key || reported.has(key)) return false;
        const root = rootOf(key);
        if (!root) return false;
        const off = field.readonly === true || isOff(field);
        const before = this.held.get(key);
        if (before?.isConnected === false && !off && !typed && this._giveBack(key, before, root)) return true;
        this.hold(key, off ? null : fieldRefusal(root, {changed: isChanged(key)}));
        return false;
    }

    hold(key, refusal) {
        const {errors, fieldOf, update} = this.surface;
        const before = errors.get(key);
        if (refusal) {
            const {control, message} = refusal;
            errors.set(key, message);
            this.held.set(key, control);
            if (!this.heard.has(control)) {
                this.heard.add(control);
                // Corrected to the value it held, a field sends no change.
                const again = () => setTimeout(() => {
                    if (this.held.get(key) === control && control.isConnected) this.ask(fieldOf(key));
                });
                for (const type of ["input", "change", "focusout"]) control.addEventListener(type, again, true);
            }
        } else if (this.held.delete(key)) errors.delete(key);
        if (errors.get(key) !== before) update();
    }
}
