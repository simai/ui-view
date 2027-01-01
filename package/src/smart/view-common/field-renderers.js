// SIMAI View package core (package.json simai.core, ui-builder libs/packageCore.js):
// built once as smart/view-common and taken by the other View bundles as
// SF.runtimeModule("view/field-renderers", 1) instead of a copy in each bundle.
// The Framework field renderers: cell, view, edit and filter output, formats, conditions and the filter window.
// What they are given of a host's data goes through present-names.js: they are never told a former name.
// Named one by one: a component is said to need, and carries, what it takes alone.
import {
  renderCellField as setRenderCellField,
  renderViewField as setRenderViewField,
  renderEditField as setRenderEditField,
  renderFilterField as setRenderFilterField,
  dateTimeAttribute as setDateTimeAttribute,
  fieldTemplate as setFieldTemplate,
  propertyModes as setPropertyModes,
} from '../field-renderers/index.js';
import {isSecret, presentEditor, presentField, presentFilterField, presentType, shownValue} from './present-names.js';

export * from '../field-renderers/index.js';
// A password is given to them as whether one is set, never as its text; where they have no answer, the
// caller is given an empty one, so that it does not print the value itself.
const shown = (field, drawn) => (isSecret(field) ? drawn ?? "" : drawn);
export const renderCellField = (field, value, ...rest) => shown(field, setRenderCellField(presentField(field), shownValue(field, value), ...rest));
export const renderViewField = (field, value, ...rest) => shown(field, setRenderViewField(presentField(field), shownValue(field, value), ...rest));
export const renderEditField = (field, value, ...rest) => setRenderEditField(presentEditor(field), shownValue(field, value), ...rest);
export const renderFilterField = (field, host) => presentFilterField(setRenderFilterField, field, host);
export const dateTimeAttribute = (field, value) => setDateTimeAttribute(presentField(field), value);
export const fieldTemplate = (field) => setFieldTemplate(presentField(field));
export const propertyModes = (type) => setPropertyModes(presentType(type));
