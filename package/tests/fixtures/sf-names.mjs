// The names of the page's SF a source calls: written out (globalThis.SF?.menu?.open)
// and through a variable or a function of the same file that holds a part of SF
// (const api = globalThis.SF?.fieldRenderers?.dateFilter; api.chipText).
const PATH = String.raw`(?:(?:globalThis|window)\??\.)?\bSF(?:\?)?\.[A-Za-z_]\w*(?:(?:\?)?\.[A-Za-z_]\w*)*`;
const clean = (path) => path.replace(/\?/gu, '').replace(/^(?:globalThis|window)\./u, '');
const OWN = new Set(['call', 'apply', 'bind', 'then', 'catch', 'finally', 'map', 'filter', 'includes', 'length', 'name']);
const trim = (path) => { const parts = path.split('.'); while (OWN.has(parts.at(-1))) parts.pop(); return parts.join('.'); };

/** Every SF path of a source, e.g. "SF.fieldRenderers.dateFilter.chipText". */
export function sfPaths(source) {
  const text = source.replace(/^[ \t]*\/\*[\s\S]*?\*\//gmu, '').replace(/(^|[\s;{}(,])\/\/.*$/gmu, '$1');
  const found = new Set([...text.matchAll(new RegExp(PATH, 'gu'))].map(([path]) => trim(clean(path))));
  // What holds a part of SF: a function that answers it, a variable given it.
  const makers = new Map();
  for (const [, name, path] of text.matchAll(new RegExp(String.raw`(?:const|let)\s+(\w+)\s*=\s*\(\)\s*=>\s*(${PATH})\s*(?:[;,\n]|\?\?|\|\|)`, 'gu'))) makers.set(name, clean(path));
  for (const [, name, body] of text.matchAll(/(?:^|\n) *(?:function )?(\w+)\(\) \{([\s\S]*?)\n {0,4}\}/gu)) {
    const [held] = body.matchAll(new RegExp(String.raw`(?:return|(?:const|let)\s+(\w+)\s*=)\s*(${PATH})\s*(?:;|\?\?|\|\|)`, 'gu'));
    if (held && (!held[1] || new RegExp(String.raw`return[^;]*\b${held[1]}\b(?![.?(])`, 'u').test(body))) makers.set(name, clean(held[2]));
  }
  const read = (scope, holder, path) => {
    for (const [, member] of scope.matchAll(new RegExp(String.raw`(?<![\w.])${holder}\??\.([A-Za-z_]\w*)`, 'gu'))) if (!OWN.has(member)) found.add(`${path}.${member}`);
  };
  for (const [name, path] of makers) read(text, String.raw`(?:this\.)?${name}\(\)`, path);
  const given = new RegExp(String.raw`(?:const|let)\s+(\w+|\{[^}]*\})\s*=\s*(?:(${PATH})(?![\w(.?[])|(?:this\.)?(\w+)\(\))\s*(?:;|\?\?|\|\|)`, 'gu');
  for (const match of text.matchAll(given)) {
    const path = match[2] ? clean(match[2]) : makers.get(match[3]);
    if (!path) continue;
    if (match[1].startsWith('{')) { for (const part of match[1].slice(1, -1).split(',')) { const name = part.split(/[:=]/u)[0].trim(); if (name) found.add(`${path}.${name}`); } continue; }
    // To the end of the function it stands in, by the indent; a module's to the end of the file.
    const rest = text.slice(match.index + match[0].length);
    const indent = /(?:^|\n)([ \t]*)[^\n]*$/u.exec(text.slice(0, match.index))[1].length;
    const end = indent ? rest.search(new RegExp(String.raw`\n {0,${indent - 1}}\}`, 'u')) : -1;
    read(end < 0 ? rest : rest.slice(0, end), match[1], path);
  }
  // The renderers as whenFieldRenderers() gives them.
  for (const match of text.matchAll(/(?:const|let)\s+(\w+)\s*=[^;=]*?whenFieldRenderers[^;]*;/gu)) {
    const rest = text.slice(match.index + match[0].length);
    read(rest.slice(0, Math.max(0, rest.search(/\n {0,4}\}/u))), match[1], 'SF.fieldRenderers');
  }
  return [...found].sort();
}
