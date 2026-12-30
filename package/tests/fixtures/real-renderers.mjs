// The page's own SF.fieldRenderers: the Framework's module as the overlay holds
// it, run without a browser. Only lit is a stand-in (nothing is drawn), so the
// names, the rules and the words are the ones a page gets.
import {existsSync, readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';

const LIT = `data:text/javascript,${encodeURIComponent(`export const nothing = Symbol('nothing'), noChange = Symbol('noChange');
export const html = (strings, ...values) => ({strings, values}); export const PartType = {}; export const render = () => {}; export const svg = html;
export class Directive {} export class AsyncDirective extends Directive {}
export const directive = () => () => nothing; export const unsafeHTML = (value) => value;`)}`;
registerHooks({
  resolve(name, context, next) {
    if (/^lit(\/|$)/u.test(name)) return {url: LIT, shortCircuit: true};
    if (name.startsWith('.') && !/\.\w+$/u.test(name) && context.parentURL?.startsWith('file:')) {
      const path = fileURLToPath(new URL(name, context.parentURL));
      const found = [`${path}.js`, `${path}.mjs`, `${path}/index.js`].find((one) => existsSync(one));
      if (found) return {url: pathToFileURL(found).href, shortCircuit: true};
    }
    return next(name, context);
  },
});

/** Loads the module into globalThis.SF and answers what it published. */
export async function realRenderers() {
  globalThis.window ??= globalThis;
  globalThis.SF ??= {};
  await import(new URL('../../src/smart/field-renderers/index.js', import.meta.url).href);
  return globalThis.SF.fieldRenderers;
}

/** The names core publishes on SF: a name to its members, the internal ones too; null where it lists none. */
export function coreNames() {
  const {globals} = JSON.parse(readFileSync(new URL('../../src/core/contracts/public-js-api.json', import.meta.url), 'utf8'));
  // The Loader has methods its list leaves out (getCustomElementRules).
  const loader = readFileSync(new URL('../../src/core/js/loader.js', import.meta.url), 'utf8');
  const methods = [...loader.matchAll(/^SFLoaderPlugin\.prototype\.(\w+) =/gmu)].map(([, name]) => name);
  return new Map(globals.map(({name, members = [], internal_members: internal = []}) => [name,
    members.length ? new Set([...members, ...internal, ...(name === 'SF.Loader' ? methods : [])]) : null]));
}
