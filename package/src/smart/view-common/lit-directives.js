// SIMAI View package core (package.json simai.core, ui-builder libs/packageCore.js):
// built once as smart/view-common and taken by the other View bundles as
// SF.runtimeModule("view/lit-directives", 1) instead of a copy in each bundle.
// The lit directives a View bundle uses beside the Framework field renderers, which
// carry lit's core in this bundle since the GB23 source (their async directives):
// a bundle that imported a directive itself carried a second copy of that core.
export {guard} from 'lit/directives/guard.js';
export {keyed} from 'lit/directives/keyed.js';
