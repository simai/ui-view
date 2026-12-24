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
