// SIMAI View package core (package.json simai.core, ui-builder libs/packageCore.js):
// built once as smart/view-common and taken by the other View bundles as
// SF.runtimeModule("view/lit-directives", 1) instead of a copy in each bundle.
// The lit directives a View bundle uses beside the Framework field renderers, which
// carry lit's core in this bundle since the GB23 source (their async directives):
// a bundle that imported a directive itself carried a second copy of that core.
import {Directive, directive} from 'lit/directive.js';
import {nothing} from 'lit';
import {nameControls} from './control-id.js';
export {guard} from 'lit/directives/guard.js';
export {keyed} from 'lit/directives/keyed.js';

/** Ids of their own for the controls of a template's content (control-id.js): `${content}${ownIds(instance, key)}`. */
export const ownIds = directive(class extends Directive {
    render() { return nothing; }

    update(part, [instance, key]) {
        nameControls(part.startNode?.parentNode, instance, key);
        return nothing;
    }
});
