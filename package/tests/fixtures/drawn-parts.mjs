// The Framework elements a component draws, its shared code counted: what it takes from
// view-common, from a neighbour's folder or from the Framework's helpers draws for it too.
// Followed by the functions it really takes, so a component that only shows a field is not
// said to need the controls the same file draws for editing it.
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';

const HEAD = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([\w$]+)/u;
const file = (path) => [path, `${path}.js`, `${path}.mjs`, join(path, 'index.js')].find((one) => existsSync(one) && statSync(one).isFile()) ?? null;
// Line comments first: one that names a type (image/*) opens no block.
const code = (text) => text.replace(/(^|[^:'"`\\])\/\/[^\n]*/gu, '$1').replace(/(^|[^\w'"`\\])\/\*[\s\S]*?\*\//gu, '$1');
const names = (list) => list.split(',').map((one) => one.trim()).filter(Boolean)
  .map((one) => { const [from, to = from] = one.split(/\s+as\s+/u); return [from, to]; });

// Says which renderers a type has, and draws with none of them.
const ASKS = new Set(['propertyModes']);

// Names the set publishes on the page under another word.
const PUBLISHED = {filterWindow: 'openFilterWindow'};

/** A module by its top-level declarations: what each writes, and where its names come from. */
function read(path) {
  const module = {taken: new Map(), given: new Map(), all: [], parts: new Map()};
  const from = (spec) => (spec.startsWith('.') ? file(resolve(dirname(path), spec)) : null);
  let text = code(readFileSync(path, 'utf8'));
  text = text.replace(/^import\s+(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s+as\s+([\w$]+))?\s*from\s*['"]([^'"]+)['"];?/gmu, (_all, whole, list, space, spec) => {
    const source = from(spec);
    if (source && whole) module.taken.set(whole, [source, 'default']);
    if (source && space) module.taken.set(space, [source, '*']);
    for (const [name, local] of names(list ?? '')) if (source) module.taken.set(local, [source, name]);
    return '';
  }).replace(/^export\s+(?:\*|\{([^}]*)\})(?:\s*from\s*['"]([^'"]+)['"])?;?/gmu, (_all, list, spec) => {
    const source = spec ? from(spec) : null;
    if (list === undefined) { if (source) module.all.push(source); return ''; }
    for (const [name, out] of names(list)) module.given.set(out, source ? [source, name] : [path, name]);
    return '';
  });
  let at = '';
  for (const line of text.split('\n')) {
    const head = line.match(HEAD);
    if (head) at = head[1];
    else if (/^[A-Za-z(]/u.test(line)) at = '';
    module.parts.set(at, `${module.parts.get(at) ?? ''}${line}\n`);
    const word = line.match(/^export\s+default\s+(?:async\s+)?(?:function\*?\s+|class\s+)?([\w$]+)/u);
    if (word) module.given.set('default', [path, word[1]]);
  }
  return module;
}

/** Map of tag to where it is drawn, for the component folder at `root`. */
export function drawnParts(root) {
  const modules = new Map();
  const module = (path) => { if (!modules.has(path)) modules.set(path, read(path)); return modules.get(path); };
  const drawn = new Map();
  const seen = new Set();
  const home = resolve(root, '..');
  const note = (tag, path, name) => { if (!drawn.has(tag)) drawn.set(tag, `${relative(home, path)}${name ? ` ${name}` : ''}`); };
  const queue = [];
  const take = (path, name) => {
    const key = `${path}#${name}`;
    if (seen.has(key)) return;
    seen.add(key);
    const {parts, given, taken, all} = module(path);
    if (name === '*') { for (const one of [...parts.keys(), ...given.keys()]) take(path, one); all.forEach((one) => take(one, '*')); return; }
    if (given.has(name) && !(given.get(name)[0] === path && given.get(name)[1] === name)) { take(...given.get(name)); return; }
    if (!parts.has(name)) { if (taken.has(name)) take(...taken.get(name)); else if (name) all.forEach((one) => take(one, name)); return; }
    queue.push([path, name]);
    // What a shared module does by itself is to publish its functions, not to draw.
    if (name && path.startsWith(`${resolve(root)}/`)) take(path, '');
  };
  const own = (folder) => readdirSync(folder, {withFileTypes: true}).flatMap((one) => (one.isDirectory() ? (one.name === 'docs' || one.name === 'static' ? [] : own(join(folder, one.name)))
    : /\.m?js$/u.test(one.name) && !/^(rule|meta)\./u.test(one.name) ? [join(folder, one.name)] : []));
  const start = own(root).filter((path) => path === join(root, 'index.js'));
  for (const path of start) take(path, '*');
  while (queue.length) {
    const [path, name] = queue.pop();
    if (ASKS.has(name)) continue;
    const {parts, taken} = module(path);
    const text = parts.get(name);
    for (const [, tag] of text.matchAll(/<(sf-[a-z0-9-]*[a-z0-9])/gu)) note(tag, path, name);
    for (const [, tag] of text.matchAll(/createElement\(\s*['"`](sf-[a-z0-9-]*[a-z0-9])['"`]/gu)) note(tag, path, name);
    // A cell answered as a component: {component: {type: 'avatar', …}}.
    for (const [, type] of text.matchAll(/component:\s*\{\s*type:\s*['"]([a-z-]+)['"]/gu)) note(`sf-${type}`, path, name);
    // The set's functions asked of the page: SF.fieldRenderers.renderFilterField.
    for (const [, word] of text.matchAll(/fieldRenderers\??\.(\w+)/gu)) take(join(home, 'field-renderers/index.js'), PUBLISHED[word] ?? word);
    // A name, not a property of the same word nor a key.
    for (const [word] of text.matchAll(/(?<![\w$]|(?<!\.\.)\.)[\w$]+(?![\w$])(?!(?<=[{,]\s*[\w$]+)\s*:)/gu)) {
      if (word !== name && parts.has(word)) take(path, word);
      if (taken.has(word)) take(...taken.get(word));
    }
  }
  return drawn;
}
