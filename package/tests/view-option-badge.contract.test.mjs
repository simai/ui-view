import assert from 'node:assert/strict';
import test from 'node:test';
import {badgeColour, optionBadge, presentFilterField, presentOption, presentProps} from '../src/smart/view-common/present-names.js';
import {optionBadgeLook} from '../src/smart/helpers/option-badge.js';
import {drawn, fromSource, tableClass} from './fixtures/class-harness.mjs';
import {realRenderers} from './fixtures/real-renderers.mjs';

// How the options of a filter are drawn: templateParams.badge and an option's avatar, or the
// former filter.optionRenderer, imageUrl and avatarText until 2027-01-31. Over the Framework's
// own renderers of the edition the overlay holds, and over one without the former name.
const {renderFilterField} = await realRenderers();
const without = (field, host) => renderFilterField({...field, filter: {...field.filter, optionRenderer: undefined}}, host);
const EDITIONS = {'as this edition reads': renderFilterField, 'as from February 2027': without};

function rows(edition, field) {
  const Table = tableClass({optionBadgeLook, renderFilterField: (one, host) => presentFilterField(edition, one, host)});
  const table = new Table();
  table.setFilterFields([field]);
  return drawn(table.renderFilterControl(field)).replace(/\s+/gu, ' ');
}
const badges = (text) => [...text.matchAll(/<sf-badge(.*?)><\/sf-badge>/gu)].map(([, one]) =>
  Object.fromEntries([...one.matchAll(/(scheme|status|hue|text)=([^\s<]*)/gu)].filter(([, , value]) => value).map(([, name, value]) => [name, value])));
const dots = (text) => [...text.matchAll(/sf-table-filter-swatch" aria-hidden="true" style=background-color: (\S+?)>/gu)].map(([, colour]) => colour);
const faces = (text) => [...text.matchAll(/<sf-avatar(.*?)><\/sf-avatar>/gu)].map(([, one]) => [one.match(/image-url="([^"]*)"/u)?.[1] ?? '', one.match(/heading="([^"]*)"/u)[1]]);

const choice = (more, options) => ({key: 'state', label: 'State', type: 'choices', ...more, filter: {control: 'multi-select', options, ...more.filter}});
const COLOURS = [{value: 1, label: 'Done', color: 'success'}, {value: 2, label: 'Late', scheme: 'danger'}, {value: 3, label: 'Own', color: 'primary'}, {value: 4, label: 'Sea', color: 'teal'}];
const LOOKS = [{text: 'Done', status: 'success'}, {text: 'Late', status: 'error'}, {text: 'Own', scheme: 'primary'}, {text: 'Sea', scheme: 'neutral', hue: 'teal'}];

for (const [name, edition] of Object.entries(EDITIONS)) {
  test(`${name}: a badge, a circle and a picture by the present name and by the former one`, () => {
    for (const more of [{templateParams: {badge: true}}, {template: {params: {badge: true}}}, {filter: {optionRenderer: 'badge'}}, {templateParams: {badge: true}, filter: {optionRenderer: 'swatch'}}]) {
      const text = rows(edition, choice(more, COLOURS));
      assert.deepEqual(badges(text).map((one) => ({...one})), LOOKS.map((one) => ({...one})), JSON.stringify(more));
      assert.deepEqual([dots(text), faces(text)], [[], []]);
    }
    for (const more of [{templateParams: {badge: false}}, {filter: {optionRenderer: 'swatch'}}]) {
      const text = rows(edition, choice(more, [{value: 1, label: 'Red', color: '#ff0000'}, {value: 2, label: 'None'}]));
      assert.deepEqual([dots(text), badges(text)], [['#ff0000'], []], JSON.stringify(more));
    }
    const present = rows(edition, choice({}, [{value: 1, label: 'Ann', avatar: {image: '/a.png'}}, {value: 2, label: 'Bo', avatar: {text: 'BB'}}, {value: 3, label: 'Cy', avatar: '/c.png'}]));
    assert.deepEqual(faces(present), [['/a.png', 'Ann'], ['', 'BB'], ['/c.png', 'Cy']]);
    const former = rows(edition, choice({filter: {optionRenderer: 'avatar-checkbox'}}, [{value: 1, label: 'Ann', imageUrl: '/a.png'}, {value: 2, label: 'Bo', avatarText: 'BB'}, {value: 3, label: 'Cy'}]));
    assert.deepEqual(faces(former), [['/a.png', 'Ann'], ['', 'BB'], ['', 'Cy']]);
    const plain = rows(edition, choice({}, [...COLOURS, {value: 5, label: 'Di', imageUrl: '/d.png'}]));
    assert.deepEqual([badges(plain), dots(plain), faces(plain)], [[], [], []], 'nothing said, nothing drawn beside the name');
  });
}

test('the palette of a colour: circles by itself, badges where the field says so', () => {
  const field = (more) => ({key: 'tone', label: 'Tone', type: 'color', propertyType: 'color', swatches: [{value: '#ff0000', label: 'Red'}], filter: {}, ...more});
  assert.deepEqual(dots(rows(renderFilterField, field({}))), ['#ff0000']);
  const said = rows(renderFilterField, field({templateParams: {badge: true}}));
  assert.deepEqual([dots(said), badges(said).length], [[], 1]);
});

test('one reader of both names', () => {
  assert.deepEqual([{templateParams: {badge: false}, filter: {optionRenderer: 'badge'}}, {template: {params: {badge: true}}}, {filter: {optionRenderer: 'swatch'}}, {filter: {optionRenderer: 'avatar-checkbox'}}, {}, null].map(optionBadge),
    [false, true, false, undefined, undefined, undefined]);
});

const WORDS = [
  [{scheme: 'success', text: 'a'}, {text: 'a', status: 'success'}],
  [{scheme: 'danger'}, {status: 'error'}],
  [{scheme: 'teal'}, {scheme: 'teal'}],
  [{scheme: 'primary', status: 'warning'}, {status: 'warning'}],
  [{scheme: 'info', status: 'error', tip: 't'}, {tip: 't', status: 'error'}],
  [{scheme: 'primary', status: 'made-up'}, {scheme: 'primary', status: 'made-up'}],
  [{text: 'plain'}, {text: 'plain'}],
];

test('a badge a host gives a cell says a status word as its status, and the host keeps its data', () => {
  for (const type of ['badge', 'sf-badge']) for (const [given, said] of WORDS) assert.deepEqual(presentProps(type, Object.freeze({...given})), said);
  const tag = Object.freeze({scheme: 'success'});
  assert.equal(presentProps('tag', tag), tag, 'another element keeps its scheme');
  assert.equal(presentProps('badge', undefined), undefined);
});

test('every layout draws a cell’s badge through it', () => {
  const owner = {renderSmartElement: (type, props) => ({type, props})};
  for (const kind of ['board', 'cards', 'calendar']) {
    const shape = fromSource(`src/smart/view-${kind}/js/templates/default.js`, 'renderShape');
    assert.deepEqual(shape({component: {type: 'badge', props: {scheme: 'success', text: 'Paid'}}}, owner), {type: 'badge', props: {text: 'Paid', status: 'success'}}, kind);
  }
  const table = new (tableClass({customElements: {get: () => undefined}}))();
  const cell = table.renderCellElement('badge', {scheme: 'warning', text: 'Late'});
  assert.deepEqual([cell.props.status, 'scheme' in cell.props, cell.props.appearance], ['warning', false, 'tonal']);
});

test('an option with a status beside its scheme is drawn by the status', () => {
  const both = Object.freeze({value: 1, label: 'One', scheme: 'primary', status: 'danger'});
  assert.equal(presentOption(both).color, 'error');
  assert.deepEqual([presentOption({value: 1, scheme: 'primary', status: 'new'}).color, presentOption({value: 1, color: 'teal', status: 'success'}).color], ['primary', 'teal']);
  const table = new (tableClass())();
  const fact = (option) => { const {status, scheme} = table.listFact({key: 's', options: [{value: 1, label: 'One', ...option}]}, {s: 1}); return badgeColour(scheme || 'neutral', status); };
  assert.deepEqual([{scheme: 'primary', status: 'success'}, {scheme: 'success'}, {scheme: 'primary'}, {scheme: 'info', status: 'error'}].map(fact), [{status: 'success'}, {status: 'success'}, {scheme: 'primary'}, {status: 'error'}]);
});
