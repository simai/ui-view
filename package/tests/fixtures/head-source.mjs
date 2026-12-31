// view/js/head.js loaded without the menu it opens.
import {readFileSync} from 'node:fs';
import {headImports} from './head-imports.mjs';

const source = readFileSync(new URL('../../src/smart/view/js/head.js', import.meta.url), 'utf8').replace(/^import .*$/gmu, headImports);
export const {hostFilters, normalFilters} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
