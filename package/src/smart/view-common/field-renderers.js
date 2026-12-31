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
} from '../field-renderers/index.js';
import {presentEditor, presentField, presentFilterField} from './present-names.js';

export * from '../field-renderers/index.js';
export const renderCellField = (field, ...rest) => setRenderCellField(presentField(field), ...rest);
export const renderViewField = (field, ...rest) => setRenderViewField(presentField(field), ...rest);
export const renderEditField = (field, ...rest) => setRenderEditField(presentEditor(field), ...rest);
export const renderFilterField = (field, host) => presentFilterField(setRenderFilterField, field, host);
export const dateTimeAttribute = (field, value) => setDateTimeAttribute(presentField(field), value);
export const fieldTemplate = (field) => setFieldTemplate(presentField(field));
