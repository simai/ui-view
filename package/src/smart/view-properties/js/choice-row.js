import {html} from 'lit';
import {fieldTemplate} from '../../view-common/field-renderers.js';

// A short choice in every editor of the record (owner rule C165, FK-11 as
// DEV decided it, msg-a9419e37 2026-12-02): a `choice` or `choices` field of
// up to three short options -- each label up to 20 characters, no caption --
// is a row of radios or checks, the ready group of SIMAI Framework
// sf-input-choice appearance="list" (its flow auto lays such a list in a
// row, as sf-form's group does); a field with more options, or
// a longer one, keeps the field's dropdown. The same field draws the same in
// the whole-record editor and in a group's edit.
//
// The numbers are the Framework's (sf-input-choice choice-model.mjs ROW_MOST,
// SHORT_OPTION_LENGTH; sf-form js/choice-list.js LIST_MOST). sf-form draws a
// field of up to five options as its own group: a column from the fourth,
// which DEV's decision gives the dropdown, and for three short ones a row
// beside its label, where a field under the component's 24rem step (a 768
// screen: 360 px) is a column again while the whole editor keeps the row
// (round 24 d probe fk11). So a group holding such a field is edited in the
// card's own form, the whole editor's renderer (FORM_LIST_MOST, index.js
// formDraws), until sf-form takes the same rule (reported for group build 25).
// Pair ui-22467e65a6a9 (GB25) removed the fold below the step
// (sf-input-choice 1.12.3), so View no longer keeps a row of its own (round
// 25); the hand-over of such groups to sf-form is a later round's.
export const ROW_MOST = 3;
export const SHORT_OPTION_LENGTH = 20;
export const FORM_LIST_MOST = 5;

const LIST_TYPES = new Set(['choice', 'choices']);
const DEFAULT_TEMPLATE = 'dropdown';

/** The options a field offers, those with a value (as sf-form reads them). */
export function choiceOptions(field = {}) {
    const options = field.options || field.filter?.options || field.constraints?.options || [];
    return (Array.isArray(options) ? options : [])
        .filter((option) => option && option.value !== null && option.value !== undefined && String(option.value) !== '');
}

const optionLabel = (option) => String(option.label ?? option.text ?? option.value);

// A choice drawn with the type's own template: not a host's other template
// (buttons, a checklist, C302) and not the former variant `select`, which
// keeps the dropdown at any length (as sf-form reads it).
function plainChoice(field = {}) {
    if (!field || field.readonly === true) return false;
    const {type, template} = fieldTemplate(field);
    if (!LIST_TYPES.has(type) || template !== DEFAULT_TEMPLATE) return false;
    const variant = String(field.variant ?? field.filter?.variant ?? '');
    return !(variant === 'select' && !field.template);
}

/** Whether the field is drawn as a row of radios or checks. */
export function isRowChoice(field = {}) {
    if (!plainChoice(field)) return false;
    const options = choiceOptions(field);
    return options.length > 0 && options.length <= ROW_MOST
        && options.every((option) => !option.caption && !option.hint && !option.description
            && optionLabel(option).length <= SHORT_OPTION_LENGTH);
}

/** Whether sf-form would draw the field as its own group of radios or checks, not as the card's editors draw it. */
export function formListsOtherwise(field = {}) {
    if (!plainChoice(field)) return false;
    const count = choiceOptions(field).length;
    return count > 0 && count <= FORM_LIST_MOST;
}

/**
 * The row: sf-input-choice appearance="list", flow auto as sf-form leaves it
 * (a row for these options, on one line and wrapping only where they do not
 * fit, at every width since sf-input-choice 1.12.3, pair ui-22467e65a6a9,
 * FK-11 / C165). The value goes back
 * in the option's own type; a choice of one is the value or null, of several
 * the list in the options' order (as sf-form's group).
 */
export function renderChoiceRow(field, value, host, {disabled = false} = {}) {
    const options = choiceOptions(field);
    const multiple = fieldTemplate(field).type === 'choices';
    const items = options.map((option) => ({
        value: String(option.value),
        label: optionLabel(option),
        ...(option.disabled ? {disabled: true} : {}),
    }));
    const own = (text) => options.find((option) => String(option.value) === text)?.value ?? text;
    const chosen = multiple
        ? (Array.isArray(value) ? value : []).map((one) => String(one)).join(',')
        : value === null || value === undefined ? '' : String(value);
    return html`<sf-input-choice
        class="sf-property-view-choice-row"
        appearance="list"
        name=${String(field.key ?? '')}
        aria-label=${String(field.label || field.key || '')}
        ?multiple=${multiple}
        ?required=${field.required === true}
        ?disabled=${disabled}
        .items=${items}
        .value=${chosen}
        @change=${(event) => {
            const values = Array.isArray(event.detail?.values) ? event.detail.values : [];
            if (multiple) host.setFieldValue(field, values.map(own));
            else host.setFieldValue(field, values.length ? own(String(values[0])) : null);
        }}
    ></sf-input-choice>`;
}
