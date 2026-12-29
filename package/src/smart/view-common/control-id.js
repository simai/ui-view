// SIMAI View package core (package.json simai.core, ui-builder libs/packageCore.js):
// built once as smart/view-common and taken by the other View bundles as
// SF.runtimeModule("view/control-id", 1) instead of a copy in each bundle.

// An id of its own for every control of a window, a sheet or a card's field.
//
// The Framework numbers a control without an id by its place on the page as it
// is drawn, and its label points at that number. A sheet is drawn before the
// table and then moves to the end of the page, and rows arrive at any time: two
// controls took one number, and a press on the words «Состояние» in the filter
// sheet ticked the first such box of the page, «выбрать все строки».
//
// A box of a row is named by the row's key (keyWord). For the rest the id is the
// instance's name, the window's key and a number that is never
// given twice. Not the option's own key: lit keeps an element for another option
// of the same list, and what the Framework wrote inside keeps the first id.
const NUMBERED = ["checkbox", "radio", "switch", "input-choice", "input-date", "dropdown", "segmented", "slider-range", "tabs"]
    .map((name) => `sf-${name}:not([id])`).join();
let given = 0;

/** Names the controls under `root` that have no id. Called as they are drawn, before they draw themselves. */
export function nameControls(root, instance, key) {
    for (const control of root?.querySelectorAll?.(NUMBERED) ?? []) control.id = `${instance}--${key}--${given += 1}`;
}

/** A key as a word of an id. The Framework turns every run of other signs into one «-», so they are spelled out. */
export const keyWord = (key) => String(key).replace(/[^a-z0-9]/giu, (sign) => `_${sign.codePointAt(0).toString(16)}_`);
