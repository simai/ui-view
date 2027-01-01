// The Framework field renderers of an edition that has dropped its former names: the same
// module with its tables of them emptied, as the overlay holds it. Import it before the
// renderers are loaded (fixtures/real-renderers.mjs). Of an edition that has dropped them
// already nothing is left to empty.
import {registerHooks} from 'node:module';

const EMPTIED = [
  [/export const TYPE_ALIASES = Object\.freeze\(\{[\s\S]*?\n\}\);/u, 'export const TYPE_ALIASES = Object.freeze({});'],
  [/export const STRING_VARIANT_TYPES = Object\.freeze\(\{[^}]*\}\);/u, 'export const STRING_VARIANT_TYPES = Object.freeze({});'],
  [/legacy: '[^']*'/gu, 'legacy: null'],
  [/field\.variant \?\? field\.filter\?\.variant/gu, "''"],
];
registerHooks({
  load(url, context, next) {
    const made = next(url, context);
    if (!/\/field-renderers\/(?:registry|templates)\.js$/u.test(url)) return made;
    return {...made, source: EMPTIED.reduce((text, [from, to]) => text.replace(from, to), String(made.source))};
  },
});
