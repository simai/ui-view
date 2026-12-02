import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

// View round 24 d. Two decisions, stated here so they cannot quietly go:
//
// - C456 (R47, variant B «Лента везде»): a record's sections read as one feed
//   -- on a phone the current section's name with «n из N» under the head
//   instead of the tab strip, on a wide screen the column as the table of
//   contents over the feed; one section at a time stays for a wide record of
//   more than eight sections and as the person's choice in ⋯ → «Разделы»,
//   kept per width class through SF.Preferences.
// - C165 with FK-11 as DEV decided it: a choice of up to three short options
//   is a row of radios or checks in every editor; more options keep the
//   dropdown; a group sf-form would draw as its own group of radios (beside
//   its label, a column under 24rem at 768) is edited in the card's own form,
//   so the same field looks the same in every editor and at every width.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

const index = read('src/smart/view-properties/index.js');
const template = read('src/smart/view-properties/js/templates/default.js');
const styles = read('src/smart/view-properties/js/templates/default.css');
const fieldValue = read('src/smart/view-properties/js/field-value.js');
const choiceRow = read('src/smart/view-properties/js/choice-row.js');
const ru = JSON.parse(read('src/smart/view-properties/lang/ru.json')).runtime;
const en = JSON.parse(read('src/smart/view-properties/lang/en.json')).runtime;
const relations = (path) => {
    const sandbox = {SF: {RuleLoader: {}}};
    vm.runInContext(read(path), vm.createContext(sandbox));
    const rule = Object.values(sandbox.SF.RuleLoader)[0];
    return (rule.relation ?? []).map((one) => one.name);
};

test('C456: the three ways of reading the sections, auto the feed up to eight sections on a wide screen', () => {
    assert.match(index, /const SECTIONS_VIEWS = \["auto", "feed", "single"\];/u);
    assert.match(index, /const FEED_MOST = 8;/u);
    assert.match(index, /return !this\.wide \|\| count <= FEED_MOST;/u);
    // A host that writes sections-as keeps its layout and gets no «Разделы» entry.
    assert.match(index, /if \(this\.hasAttribute\?\.\("sections-as"\)\) return false;\n        return !this\.wide/u);
    // The choice is the Framework's preferences store, never the page's storage.
    assert.match(index, /preferences\(\)\?\.write\?\.\(key, \{\.\.\.stored, v: 1, sections\}\)/u);
    assert.doesNotMatch(index, /localStorage/u);
});

test('C456: ⋯ → «Разделы» offers auto, the feed and one section at a time', () => {
    for (const id of ['sections-view:auto', 'sections-view:feed', 'sections-view:single']) {
        assert.ok(index.includes(`"${id}"`), id);
    }
    assert.match(index, /value\.startsWith\("sections-view:"\)\) return this\.setSectionsView/u);
    assert.match(index, /&& !\(this\.hasAttribute\?\.\("sections-as"\) && this\.sectionsViewChoice === "auto"\)\) \{/u);
    assert.equal(ru['sections-view-text'], 'Разделы');
    assert.equal(ru['sections-feed-text'], 'Лента');
    assert.equal(ru['sections-feed-wide-text'], 'Оглавление слева');
    assert.equal(ru['section-count-text'], '{n} из {count}');
    assert.equal(en['section-count-text'], '{n} of {count}');
});

test('C456: the feed draws every section with its heading; the tab strip and the phone list give way to it', () => {
    assert.match(template, /function renderFeed\(context, sections\)/u);
    assert.match(template, /data-feed-section=\$\{key\}/u);
    assert.match(template, /function renderFeedBar\(context, sections\)/u);
    assert.match(template, /context\.word\('sectionCountText'\)/u);
    assert.match(template, /&& !context\.sectionsFeed;\n\}/u, 'lineTabsDrawn leaves the feed out');
    assert.match(template, /sectionLevels\(context\) && !context\.sectionsFeed && sections\.length > 1 && context\.phoneSection === null/u);
    assert.match(styles, /\.sf-property-view-feed-bar \{/u);
    // Every section is read by group when it is drawn.
    assert.match(index, /this\.openAll \|\| this\.configuring \|\| this\.sectionsFeed/u);
});

test('FK-11: up to three short options a row in every editor, the rest the dropdown', () => {
    assert.match(choiceRow, /export const ROW_MOST = 3;/u);
    assert.match(choiceRow, /export const SHORT_OPTION_LENGTH = 20;/u);
    assert.match(choiceRow, /appearance="list"/u);
    assert.match(fieldValue, /if \(editing && isRowChoice\(field\)\)/u);
    assert.match(index, /if \(formListsOtherwise\(field\)\) return false;/u);
    // Every choice sf-form would list goes to the card's own form, the row ones too.
    assert.match(choiceRow, /return count > 0 && count <= FORM_LIST_MOST;\n\}/u);
    for (const rule of ['src/smart/view-properties/rule.js', 'src/smart/view-flow/rule.js']) {
        assert.ok(relations(rule).includes('cl-input-choice'), rule);
    }
});
