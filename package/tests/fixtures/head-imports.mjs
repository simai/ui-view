// The imports of view/js/head.js for a test that loads its source from a data: address:
// the menu it opens is left out, plain modules are named by their full address.
const names = new URL('../../src/smart/view-common/present-names.js', import.meta.url).href;
export const headImports = (line) => (/present-names/u.test(line) ? line.replace(/"[^"]+"/u, JSON.stringify(names)) : 'const menuOpen = null;');
