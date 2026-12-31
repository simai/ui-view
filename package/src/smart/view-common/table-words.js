// SIMAI View package core (package.json simai.core, ui-builder libs/packageCore.js):
// built once as smart/view-common and taken by the other View bundles as
// SF.runtimeModule("view/table-words", 1) instead of a copy in each bundle.
// sf-view-table's dictionaries, which sf-view reads the table's words from too:
// the words alone. The labels of the events are for the catalogue, nothing on a
// page reads them (core element-manifest.js takes `runtime`).
import enFile from '../view-table/lang/en.json';
import ruFile from '../view-table/lang/ru.json';

export const en = {runtime: enFile.runtime};
export const ru = {runtime: ruFile.runtime};
