// sf-view 1.53.0: simai.dataview-port 1.18.0 accepted ahead of the pair that
// carries it (ui-source feat/dataview-port-1.18.0 995bf089c, GB37; desk
// acceptance ui-control 748cca49f, notes N4 and N5).
//
// N5: sf-view 1.52.0 refused a host that declares 1.18.0 (setHostPort threw).
// The edition is additive and was written from what sf-view 1.52.0 sends and
// reads, so accepting it is the version in the three places a host's version
// is checked or declared.
//
// The transition rule of the edition -- a sent data.saved_filters list counts
// as the capability saved-filters -- stays, marked COMPAT until 2027-02-01
// with the ui-source change-journal record that dates it.
//
// N4: after a conflict on filter.update the view kept the stale revision of
// its list, so «Сохранить» pressed again sent it again until a reload. The
// conflict's own word (data.saved_filters, else current_revision) is now
// written into that saved filter. The press is held in a browser by
// tests/browser/view-filter-update-conflict.browser.mjs.
//
// Evidence: ui-control control/evidence/2026-12-21-view-dataview-1.18.0.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const view = read('src/smart/view/index.js');
const between = (from, to) => {
  const at = view.indexOf(from);
  assert.notEqual(at, -1, `no ${from.trim()}`);
  return view.slice(at, view.indexOf(to, at));
};

test('1.18.0 is accepted in the code, x-port.supports and the manifest; nothing earlier dropped', () => {
  const list = view.match(/const SUPPORTED_PORT_VERSIONS = (\[[^\]]+\]);/u);
  assert.ok(list);
  const versions = JSON.parse(list[1]);
  // 1.19.0 joined with sf-view 1.56.0 (view-dataview-1-19).
  assert.ok(versions.includes('1.18.0'));
  assert.deepEqual(versions, Array.from({length: 20}, (_, minor) => `1.${minor}.0`));
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  assert.deepEqual(component['x-port'].supports, versions);
  assert.deepEqual(manifest.composition.declarative.host_port.supported_versions, versions);
  // The declared contract stays the pair's edition until a pair carries 1.18.0.
  assert.match(component.port.contract, /simai\.dataview-port\/1\.15\.0\/port\.json$/u);
  // setHostPort reads the same list.
  assert.match(between('    setHostPort(host) {', '    }\n'), /!SUPPORTED_PORT_VERSIONS\.includes\(host\.version\)/u);
});

test('the list-as-capability rule stays, marked COMPAT until 2027-02-01 with its journal record', () => {
  const offers = between('    // Whether the host keeps saved filters (Larena Z-032)', '    // The host\'s latest word on one saved filter');
  assert.match(offers, /COMPAT until 2027-02-01/u);
  assert.match(offers, /behaviour-dataview-saved-filters-list-as-capability/u);
  assert.match(offers, /contracts\/changes\/journal\.json/u);
  // Not removed now.
  assert.match(offers, /offersSavedFilters\(\) \{\n\s+return this\.hostOffers\("saved-filters"\) \|\| this\._savedFiltersListed === true;/u);
  // The docs say the date and the record.
  const docs = read('src/smart/view/docs.md');
  assert.match(docs, /до 2027-02-01/u);
  assert.match(docs, /behaviour-dataview-saved-filters-list-as-capability/u);
  // The set's note on the edition.
  const note = resolve(root, '..', 'contracts/ports/simai.dataview-port-1.18.0.md');
  if (existsSync(note)) assert.match(readFileSync(note, 'utf8'), /COMPAT until\s+2027-02-01/u);
});

// _takeSavedFilterRevision run on its own source.
const take = (() => {
  const method = between('    _takeSavedFilterRevision(id, answer) {', '    async _raise(');
  const context = vm.createContext({copy: (value) => structuredClone(value)});
  vm.runInContext(`class View { ${method} }\nthis.View = View;`, context);
  return (savedFilters, id, answer) => {
    const one = new context.View();
    one.savedFilters = savedFilters;
    one._takeSavedFilterRevision(id, answer);
    return one.savedFilters;
  };
})();

test('N4: a filter.update conflict writes the host\'s revision into that saved filter', () => {
  const list = [{id: 7, name: 'Мои', revision: 'r1'}, {id: 'f2', name: 'Чужой', revision: 'x1'}];
  // current_revision, ids compared as strings (the view sends a number back as a string).
  const taken = take(list, '7', {answer: 'conflict', current_revision: 'r2'});
  assert.deepEqual(taken.map((item) => item.revision), ['r2', 'x1']);
  assert.equal(list[0].revision, 'r1', 'the list is replaced, not written in place');
  // current_revision under data, as other conflicts of the port carry it.
  assert.equal(take(list, 7, {answer: 'conflict', data: {current_revision: 5}})[0].revision, 5);
  // The list the host sent with the conflict is its latest word.
  const sent = [{id: 7, name: 'Мои', revision: 'r3'}];
  assert.deepEqual(take(list, 7, {answer: 'conflict', current_revision: 'r2', data: {saved_filters: sent}}), sent);
  // Nothing to take: unchanged.
  assert.equal(take(list, 7, {answer: 'conflict'}), list);
  assert.equal(take(list, 'nope', {answer: 'conflict', current_revision: 'r2'}), list);
});

test('N4: _raise takes it on a filter.update conflict only, before the notice', () => {
  const raise = between('    async _raise(intent, payload', '    // quiet: nothing is said to the person');
  assert.match(raise, /if \(intent === "filter\.update" && answer\.answer === "conflict"\) this\._takeSavedFilterRevision\(payload\?\.id, answer\);/u);
  assert.ok(raise.indexOf('this._takeSavedFilterRevision(') < raise.indexOf('this._showAnswer(intent, answer, {quiet});'));
  // The head reads the revision from the view's list at the press.
  const head = read('src/smart/view/js/head.js');
  assert.match(head, /get savedFilters\(\) \{ return Array\.isArray\(this\.view\.savedFilters\) \? this\.view\.savedFilters : \[\]; \}/u);
  // The revision is the opened copy's (sf-view 1.53.8), which a conflict moves on.
  assert.match(head, /const item = this\.savedFilter\(id\);[\s\S]{0,1100}?this\.raise\("filter\.update", \{id: item\.id, fields, filters: copy\(kept\), \.\.\.\(opened\.revision !== null \? \{revision: opened\.revision\} : \{\}\)\}\);/u);
  assert.ok(existsSync(resolve(root, 'tests/browser/view-filter-update-conflict.browser.mjs')));
});

test('the version: sf-view 1.53.0 (minor), journalled', () => {
  const component = json('src/smart/view/component.json');
  const manifest = json('src/smart/view/smart.manifest.json');
  // 1.53.1 (desk note N3, view-conflict-n1-n3) moved it on; 1.53.0 stays journalled.
  assert.match(component.version, /^1\.(?:5[3-9]|[6-9]\d)\.\d+$/u);
  assert.equal(manifest.version, component.version);
  const entry = component['x-history'].find((one) => one.version === '1.53.0');
  assert.deepEqual([entry?.version, entry?.kind], ['1.53.0', 'minor']);
  assert.match(entry.evidence, /2026-12-21-view-dataview-1\.18\.0/u);
  for (const migrations of [component['x-registry'].compatibility.migrations, manifest.compatibility.migrations]) {
    assert.ok(migrations.some((one) => one.from === '1.52.0' && one.to === '1.53.0'));
  }
});
