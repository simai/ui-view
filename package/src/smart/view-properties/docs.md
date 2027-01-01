# sf-view-properties

One object's fields, shown and edited. The pair to `sf-view`: that one is a
set of records in any layout, this one is a single object — a storage record, a
related record, site settings, a profile.

The name is the property and not the record on purpose. Nothing in the component
knows what kind of object is behind a field; the renderer set it draws through is
addressed by a property **type** and a template. A name saying `record` would
narrow the component below its own contents, and the first consumer showing site
settings through it would be using a misnamed thing.

## What it owns, and what it does not

It owns the browser lifecycle and the arrangement on screen: sections, groups,
fields, which of them are hidden, which section is open.

It owns no data. Values, revisions, rights and addresses are the host's, reached
through `simai.property-view-port`. The component holds the host's last answer for
rendering and never writes to it — so a save, when the port can write, sends the
fields a person changed against the revision the read carried, and the host
answers with the object as it now is.

It chooses no component for a value. Every field is drawn by the published field
renderer set, addressed by the field's `propertyType`. A host that sends a
component name has moved a decision across the seam, and the next consumer will
have a different name for the same field.

## Connecting a host

```js
const view = document.querySelector('sf-view-properties');
view.setHostPort({
  version: '1.0.0',
  capabilities: [],
  async raise(intent, payload) {
    if (intent === 'record.load') {
      return {answer: 'applied', record: await readObject(payload)};
    }
    return {answer: 'unavailable', reason: 'unknown-intent'};
  },
});
```

An answer is one of `applied`, `conflict`, `refused`, `unavailable`. Anything else
is a programming error and is thrown rather than drawn.

## The answer's shape

```json
{
  "answer": "applied",
  "record": {
    "record_id": "record-1",
    "collection": "pages",
    "revision": "7",
    "sections": [
      {"key": "main", "label": "Основное", "groups": [
        {"key": "about", "label": "О странице", "fields": [
          {"key": "title", "label": "Заголовок", "propertyType": "string", "value": "Первая запись"},
          {"key": "author", "label": "Автор", "propertyType": "user",
           "value": {"label": "Super User", "avatarText": "SU"}}
        ]}
      ]}
    ]
  }
}
```

`sections` is required even when there is one section: the arrangement belongs to
the host, and a flat list of values would make the component invent one. One
section renders as its groups alone, with no section list — a list of one is a
control that cannot be used.

## Password fields

A `string` field with `variant: "password"` is write-only. The host never sends
the password: its `value` is `{"set": true}` or `{"set": false}` (`null` reads as
not set), and the field reads «задан» or «не задан». In edit the control starts
empty; a save carries the field only when the person typed a new password, and
erasing what they typed takes the change back. An untouched password field is
never in `values`, so a save neither clears nor echoes one.
The type may also be written `propertyType: "password"`. Whatever template, filter
control or value the field comes with, every component of the set says only whether the
password is set; a list offers it in the filter only with `filter.presence: true`.
In the history a password field that has since been removed from the schema has no type to
know it by: the host marks it `sealed` (see the history port below).

## Rare fields

A host marks a section, group or field `rare: true` and **sends it every time**.
The component hides it until `show-rare` is set. Filtering rare fields out of the
answer instead would make showing them a second read, and a person toggling the
view twice would see two different objects.

Showing them changes no value. It is a view decision, not a write.

## Field hints

A field's `hint` is drawn beside its label as `sf-help-mark`: a «?» that opens
the words on a press — by pointer, by finger and by Enter or space — and
announces them politely. It was a glyph carrying the words in a native `title`,
which needs a hover, so a touch device had no way to read a hint at all. The
button's accessible name is the hint itself, so what a screen reader says on
focus is what the mark opens.

## Date and time fields

A `date`, `datetime` or `time` field is edited with the renderer set's
`sf-input-date` in its mode: a datetime is one control, the calendar with the
time row under it, typed as «15.11.2026 10:30»; a time is the time row alone.
The value is the host's text, read as ISO 8601 and written back as ISO 8601
with a time: a changed day keeps the record's clock and zone, a changed time
keeps the zone, and a new value has no zone. An untouched field is not written,
and a field brought back to what it held writes nothing either. The control
writes only whole values. A `readonly` datetime is shown, not edited.

Shown, a date the host does not format (`formatFieldValue`) reads in the page's
language through SIMAI Framework's `format-date`, as `sf-view-table`'s cells
read it: «2 нояб. 2026 г.», «15 нояб. 2026 г., 10:30», «09:30». The host's own
text still wins.

## Lookup fields

A field with `propertyType: "lookup"` holds a value chosen from a reference list
the host keeps — a country, a status, a contract type (port 1.14.0). Its value
is `{"value": "RU", "label": "Россия"}`, or a list of such objects when the field
is `multiple`, and a save writes the same shape back. The label travels with the
value, so the field reads «Россия» without a second read; several values read as
a row of tags. Nothing opens from a lookup: it is not a reference to a record.

A short list arrives inline as the field's `options` and is chosen from in
place, searched in the dropdown itself, because the list in hand is the whole
list. A longer one is the host's: the field names it by `source`, and the
picker pages it through `field.options`, whose payload carries that `source` and
a `limit` of 20. The search is the host's too, over the whole list — the
component never filters a page it holds. Without the `field-options` capability
a lookup that is not inline is shown read-only, as a record is.

The host's list is chosen in `sf-input-lookup` (field-renderers 1.9.0, owner
decision C139): a record, a relation, a user and a paged lookup alike. Focus
shows the first page (the one asked quietly as the group opened, when it is
held), typing searches through the host, «Показать ещё» follows the cursor. A
row may carry `caption`, `avatar` (`{src}` or `{initials}`, or `avatarText`) and
`icon` beside `value` and `label`; they reach the lookup as the host sends them.

```json
{"key": "country", "label": "Страна", "propertyType": "lookup", "source": "countries",
 "value": {"value": "RU", "label": "Россия"}}
```

## Masked strings and choices as buttons

Port 1.16.0 (consumer simai.main) adds two ways of entering a value; a host on
an earlier port sends neither and nothing changes for it.

A `string` field with `mask` is typed through the stock sf-input mask, in the
Framework grammar: `0` a digit, `a` a letter, `*` any character, `\` escapes
the next one, every other character a fixed part shown in the field. The value
saved is the text as shown, fixed parts included (`"+7 (912) 345-67-89"`). A
cleared field saves `null`, or `""` when it declares `"nullable": false`.

While any masked field of the surface does not fill its mask, Save stays
enabled (it is never disabled, C182 (7)) but refuses -- for one group
(`group.save`) and for the whole record (`record.save`) alike -- and the count
of what is wrong stands beside it. The field itself says
«Заполните поле полностью» once the person leaves it, and what was typed is
kept. Each masked field is complete or not on its own.

```json
{"key": "phone", "label": "Телефон", "propertyType": "string", "mask": "+7 (000) 000-00-00",
 "value": "+7 (912) 345-67-89"}
```

A `choice` with `"variant": "buttons"` is one segmented button group, a button
per option, wrapping when it does not fit; `size` (`"1/2"`, `"1"`, `"2"`) sets
its step, else the panel's. Pressing the chosen button again clears a field
that is not required; a required one stays chosen. A read-only one shows the
choice and lets nothing be pressed; one its condition turns off
(`when.enabled`) is drawn disabled.

```json
{"key": "kind", "label": "Вид", "propertyType": "choice", "variant": "buttons", "size": "1/2",
 "options": [{"value": "person", "label": "Физлицо"}, {"value": "company", "label": "Юрлицо"}],
 "value": "person"}
```

## Money, percent, rows and requisites

Since 1.11.0 the set draws five property types itself, from SIMAI Framework
controls (Larena property types standard, notes of 2026-11-03). Every number
is a decimal string, never a float, read and written as such; arithmetic is on
digits. An entry that is not a value yet -- not a number, more digits after
the point than the currency has, a ИНН whose control digits do not match --
holds both saves as an incomplete masked string does, and the control says
what is wrong under itself once the person leaves it. The settings below are
declared by simai.property-view-port 1.18.0 (since sf-view-properties 1.12.0);
a 1.17.0 host sends none of them.

- `money`: `{"amount": "1500.50", "currency": "RUB"}`. A field with
  `currency` fixes it: the sign stands in the input and a bare amount is read
  too. Without it the person chooses a currency beside the amount. Digits
  after the point follow ISO 4217 (RUB 2, JPY 0, KWD 3); more is refused,
  never rounded. Read as «1 500,50 ₽». `min` and `max` bound the amount.
- `percent`: `"12.5"` is 12.5 %, never the share. A % in the input; `min`
  and `max` default to 0 and 100. Read as «12,5 %».
- `items`: rows over `columns`, each `{key, label, type, settings, required,
  compute, total}` (`propertyType` is read as well as `type`; settings may
  stand beside the keys). A cell is drawn by its type: string, text, integer,
  number, percent, money, choice, date, boolean. `compute: {op: "multiply",
  of: [keys]}` makes a read-only cell worked out live (a percent counts as its
  share; rounded half away from zero to the currency's minor units or the
  column's `scale`, 2 by default) and written last in its row; the server is
  the authority. `total: "sum"` puts the sum under the column. Rows are added,
  moved and removed within `minRows` and `maxRows`. Where the field is narrow
  (a phone, a half-width field) each row is a card. The value is the list of
  rows; an empty cell is no key.
- `compound`: `parts`, a list of field descriptors with one value object; each
  part is drawn by its own type and an empty part is no key.
- `ru.requisites`: `{inn, kpp, ogrn, bik, account, corr_account}`, the parts
  the field names in `parts` (all six when none). Each is checked and the ones
  that go together together: the ИНН's control digits, a КПП only with an
  organisation's ИНН, ОГРН 13 digits for an organisation and ОГРНИП 15 for a
  person, a БИК from 04, the accounts by the Bank of Russia key with the БИК.
  Read as «ИНН 7707083893, КПП 773601001».

```json
{"key": "items", "label": "Позиции", "propertyType": "items", "width": "full", "minRows": 1, "maxRows": 50,
 "columns": [
   {"key": "name", "label": "Наименование", "type": "string", "required": true},
   {"key": "qty", "label": "Кол-во", "type": "number"},
   {"key": "price", "label": "Цена", "type": "money", "settings": {"currency": "RUB"}},
   {"key": "sum", "label": "Сумма", "type": "money", "compute": {"op": "multiply", "of": ["qty", "price"]}, "total": "sum"}],
 "value": [{"name": "Ручка", "qty": "3", "price": {"amount": "33.33", "currency": "RUB"}, "sum": {"amount": "99.99", "currency": "RUB"}}]}
```

## Reading one group at a time

A host on port 1.15.0 that announces the capability `group-load` is read a
group at a time. The first read is `group.load` with `group: null`: the host
answers the record's head, the whole arrangement — every section and group,
each group not read yet with `fields: []` and its `field_count` — and the
fields of the group the panel opens on, naming it in `group`. When a section
starts (it is selected, the view is arranged, or every group is open), each of
its groups not read at the record's revision is asked for with `group.load`
and `reason: "started"`. A group still on its way is drawn as `field_count`
skeleton lines, never as an empty group.

The record has one revision, never one per group. Every group read answers it,
and `group.save` sends it. A read that answers a newer revision leaves the
groups read earlier to be read again the next time they are shown. A
`conflict` keeps what the person typed and reads what is shown again at the
revision the answer carries; `refused` with `reason: "unknown-group"` reads
the arrangement again.

A host without `group-load` is never asked for a group: `record.load` is asked
once per revision and every section is served from that one answer, as before.

## A save the host confirms first

A save that reaches past the object — one that moves every record of a type —
may be confirmed first (port 1.14.0, the same shape as the data view port's).
The host answers the save `refused` with `reason: "confirm_required"` and
`confirm: {summary, digest}`. The panel asks in place where save was pressed,
with the Framework's `sf-confirm` (inline): the summary, «Подтвердить и
сохранить» and «Вернуться к правке». Confirming
raises the same `group.save` or `record.save` again with `confirm` set to the
digest; going back sends nothing and keeps every entry. A host whose digest no
longer matches what the save would do asks again, and the new summary is shown:
a person confirms what will actually happen. A create is never confirmed.
The question is about the save it was asked over. Where the page turns the card to
something else meanwhile (`mode="create"`, the edit of the whole record), it is not
asked and nothing is sent; what was typed stays, and back in that edit the question
stands again.

## A save on its way (since 1.42.0)

From the press until the port answers, «Сохранить» or «Создать» shows the
Framework's own loading (`sf-button` `loading`, `sf-form` `busy`), and a second
press or Enter sends nothing, whatever was edited meanwhile. One write goes at a
time: «Удалить» is held the same way, and the «⋯» it was chosen from shows the
loading. A refusal, a conflict, `unavailable` and a raise that throws give the
button back, with the focus if nothing else took it.

- There is no clock. Up to 1.41.2 a press went again after 10 seconds, for a host
  that never answers; in a slow host that made a second record. The port answers
  every intent with one object, so **the promise `raise()` gives must settle**: a
  request that is cut off rejects, and a host that wants a limit sets it on its
  request and answers `unavailable`.
- A host that never answers is let go of by the person: «Отмена», closing the
  card, opening another record; and by the page, with another port
  (`setHostPort`). The payload carries no abort signal, so the write itself may
  still be made. Its late answer is taken into the record and never into what is
  edited by then; a create made that way is told by `sf-view-properties-created`.
  In a group drawn by `sf-form`, «Отмена» waits with the form: closing, or the
  question another group's «Изменить» asks, is the way out there.
- A text half typed or refused stays in its field when the answer brings another value of that field, which is what
  the entry is compared with from then on (since 1.47.32). The answer marks nothing under the field typed in at
  that moment: a mistake is said when the field is left or Save is pressed (since 1.47.34).
  The focus, the caret and the selection of that field stay as they are too, and a refusal does not take the person
  out of it to the mistake it names (since 1.47.36).
- What is entered while the save is on its way stays an unsaved entry after it,
  and the edit stays open with it; after a create it is an edit of the new
  record. `sf-form` holds its fields read-only meanwhile, so there is none.
- Leaving meanwhile (since 1.44.0): the same save already sent is not asked about.
  The cross, Esc, a press on the dimmed page, `closePanel()`, a neighbour
  (`step()`) and another group's «Изменить» wait for the answer and go on once it
  applies: `sf-view-properties-close` comes then, with `unsaved_fields` 0. Until
  then `closePanel()` and `step()` return `{outcome: "refused", reason: "saving"}`.
  A create and the whole form wait too, though the page asks there otherwise.
- A save that does not apply (a refusal, a conflict, the host's confirmation, no
  answer) keeps the card open with the entries and the words, and the leaving is
  forgotten. So does something typed after the cross was pressed.
- Entered after the save was sent: asked about, that alone. «Отмена» drops the
  later entries and waits for the save; «Сохранить» saves them after it. If the
  save does not apply while the question stands, the question goes. In a create
  and the whole form the page asks; `unsaved_fields` counts the later ones only.
- The same way out taken again, 0.8 s later or more, does not wait: the card
  closes, nothing is sent twice, and the write is not taken back. A refusal that
  comes after that is not shown.
- The window of one value pressed away stays until the answer; pressed away again
  it goes. «Отмена» of an edit does not wait: it lets go at once.
- Another record pressed in the list beside the card (`sf-view` with
  `record-card`, since 1.45.0) goes by the same rule, and over unsaved entries the
  card asks as on a step; Esc on the question keeps the card and the marked row.
- The page's own ways are not held: `open="false"`, another `record-id`, another
  port, the element removed.

Probes: `tests/browser/property-view-save-busy.browser.mjs`,
`tests/browser/property-view-leave-saving.browser.mjs`.

## Done, with something left to do (since 1.46.0)

A host that did the write and leaves the person a step answers `applied` with `message` and
`message_status: "warning"`. The card shows the message as a warning in the page's one
notification area, where it stays until it is closed; the same for a save, a create, a
delete, an upload and the card's settings. Without the field, or with another word in it,
the card says nothing, as before. The field is part of `simai.property-view-port` 1.25.0,
which the card accepts since 1.47.0; it is read whatever edition the host declares. The
contract: `contracts/ports/answer-message-status.md`.

## Save never disabled (since 1.17.0, C289 (7), C182)

Save is never disabled. A Save over required fields left empty, or over
entries that are not values yet, raises nothing: each field says what is wrong
(«Заполните поле» for an empty required one), and with two or more a summary
(role `alert`) above the fields lists them in field order, each a link to its
field; the focus goes to the summary, or to the one field when only one is
wrong. Empty is `null`, `""` or `[]`. A required field the host sent without the key
`value` is not known to be empty: untouched, it does not hold the save and is not
sent; typed in and emptied, it is asked for like any other. In a create a field
without `value` is a new one and has to be filled in.
A field's error is said once (since 1.40.2): by its control, or, where
no control says errors (a checklist, rows), by the card's line in the same
place and look. A refusal no field can say stands in words beside Save: the
save as a whole, and, since 1.40.4, a field the card does not draw (before, it
was only counted there). A field drawn in another section or group is named there
by its label. `saveGroup()` and `saveAll()` answer `{answer: "refused", reason:
"required" | "input_invalid", errors}`. The host still validates what it
receives.

Since 1.43.0 a field that knows its own entry is wrong holds a save the same
way: a number outside `min` and `max` or off its `step` (the `stepper` variant,
`sf-input-quantity`), a text over its length, a date the field refuses
(`sf-input-date` from 1.19.0; 1.18 puts the former date back and refuses
nothing). The typed text stays, with the field's own words. The card reads the
control's `validity`; a control without one never holds a save, nor does a
stored value that breaks the rules and was not touched. An empty required field
is not judged this way: a group, «Изменить всё» and a create say «Заполните
поле» themselves, and the window of one value sends the empty value, for the
host to refuse. An upload that failed does not hold a save; one still going is waited for (since
1.47.9, below).

Probe: `tests/browser/save-asks-fields.browser.mjs`.

## The record card (since 1.17.0, C289)

- The sections are laid out by place and width: in a panel with
  `sections-as="tabs"` an underline `sf-tabs` line under the head, the ones
  that do not fit under «Ещё (n)»; in a panel of size
  `full` (and a wide inline view) the section column at the start; on a phone
  a list of `sf-list` rows, each opening its section with «←» in the head.
  `sections-as` defaults by place (C386, since 1.22.0): `list` (sections on
  the left) in a side panel, `tabs` (on top) on a page; a written value wins.
  A side panel with the list is wider by the section column, so the fields
  keep the `panel-size` width.
- One owner of the section column (since 1.23.9, view round 11): where the
  card lays its sections as a column, the vertical `sf-tabs` in it draws the
  vertical list, never its folded row. `sf-tabs` folds below the h1 step
  (44rem) of the box around the column, and a panel below the whole screen is
  narrower than that, so on the SIMAI Framework pair ui-b654460cad2a such a
  panel lays its sections as tabs on top (and is not widened), whatever
  `sections-as` says. Once a pair's `sf-tabs` can be told not to fold
  (proposed `fold="never"`), the panel keeps the list on the left (the
  default): over the list always, and docked beside the list (from 64rem)
  only while the list itself keeps at least 48rem (768 px) beside the widened
  card; otherwise the sections are tabs on top and the list keeps its width
  (owner decision C399, since 1.26.0; it replaced the share of 60 percent of
  the window). The whole screen and a card
  in place keep the column wherever its tabs stay vertical; where they fold
  (a narrow box), the card lays tabs on top.
- Sections when the column does not fit (owner decision C403, since 1.29.0):
  a side panel with its sections on the left draws them as a narrow rail of
  the section icons and names (sf-menu, at most 10rem) where the column
  would not fit; when the fields beside the rail would drop below 20rem, the
  panel becomes the section list, each section opening as a level with «←»,
  as on a phone (C386). The interim tabs of C399 are gone from every side
  panel; `sections-as="tabs"` still draws tabs.
- A choice drawn as its badge sits on its label's baseline (since 1.29.0; it
  was 1 px above it).
- The panel is drawn at a step of its own width ladder (C396): `panel-size`
  1/2, 1 and 2 are the text-measure steps 44, 52 and 64 (N times half the
  body text; `--sf-measure-N` once the pair carries it), `full` the whole
  screen; the default is 2 (64). Measured on the pair ui-b654460cad2a at
  1440 px: the panel is 352, 416 and 512 px wide at normal density (308, 364,
  448 at compact), and its content inside the drawer's 16 px gutters is 320,
  384 and 480 px (284, 340, 424 inside the 12 px gutters at compact). With
  its sections on the left (sections-as list, from 48rem) it is wider by the
  section column (C386): 560, 624 and 720 px at normal density, 512, 568 and
  652 at compact;
  otherwise it never grows. `panel-width` is a former name until
  2027-01-01: a length is mapped to the nearest step, with a console notice.
- A record to read is an `sf-list-description`: the label beside the value,
  each group a heading of the list with «Изменить» in it. Since 1.26.0 (owner
  decision C400) a label is its value's size (14 px; 12 at the compact
  density), in the muted ink (`--sf-on-surface-variant`), on the value's
  baseline. An empty value reads «не заполнено» (C402) in
  `--sf-on-surface-variant`, the label's ink: C402 asks for
  `--sf-on-surface-muted`, paler than the label, but that role is the
  disabled ink at 3.10:1 on the light page, below the 4.5:1 text needs, and
  the SIMAI Framework keeps it off readable text; the paler ink waits for the
  owner's answer.
- «Изменить» (C401, since 1.26.0): the values turn into their fields in
  place; the group stays a part of the record's list (no frame of its own),
  the label stays at the start beside its field (`sf-form labels="start"`),
  on a phone the label stands over the field. `sf-form` lays its labels beside
  the fields only from 40rem of its own width and takes a third of the row
  for them, so in a side panel the labels stand over the fields and on a
  wider page the label column is the form's own, not the list's: a label
  column the form can be given (a public width, and the beside layout below
  40rem) is a SIMAI Framework part that does not exist yet. It has no foot:
  «Удалить», «Копировать ссылку» and «Открыть на всю страницу» are rows of the
  head's «⋯» menu; nothing stands outside the panel.
- The head is one row. A record opened from another (a nested panel at the
  same edge) shows «← <запись>» above its title; it returns to the previous
  record.
- The view asks the Loader for every tag it draws: a page that defines nothing
  of its own (no `defineFieldsOf`) gets the whole card.

## The record card, round 2 (since 1.18.0, C305)

- **Editing** (`edit`): `group` — a group at a time; `group+quick` (the
  default where the record may be edited) — and a short field (a choice, a
  date, a time, yes/no, a number) edits in a window at its value, saved as a
  `group.save` with that one value against the same revision; `none` — read
  only. A group edits in SIMAI Framework `sf-form`: the label above the field
  in a panel, beside it in the full screen, «Сохранить» first and a quiet
  «Отмена». A group holding a field `sf-form` cannot edit yet (a picker, an
  upload, a set) keeps the card's own form, with its «Сохранить» and «Отмена»
  under the group's last row, inside the group (since 1.33.0, SB-C13); a
  person whose choices come with the field (`options`) is chosen from that
  list where the port has no `field-options`. «Изменить всё» is in «⋯»; a press
  on a long value opens its group with the focus on that field.
- **Another group's «Изменить» over unsaved entries** (since 1.37.0; since
  1.38.0 owner decision C462, detail in C464): the edited group asks in place
  of its «Сохранить» — «Сохранить изменения?», without the block's name, and
  two answers only, never a third; both go on to the group asked for.
  «Сохранить» saves the group and opens the other one once the save applies
  (a refusal, a conflict or the host's confirmation keeps the edit where it
  is); «Отмена» drops the entries with the group's `cancel` event (`scope:
  "group"`) and opens the other group. To stay is Esc or the cross at the question's end (the cross since
  1.47.2): it keeps editing and gives the focus back to the pressed «Изменить». The question takes the
  focus on «Сохранить»; after a save that did not apply (a conflict, the host
  unavailable, its confirmation declined) the focus is on the «Сохранить» of
  the group still edited. The question spans its group in the card's own
  form as after an `sf-form`. Nothing typed, nothing is asked: the other
  group opens at once. Since 1.47.1 the question is asked where it is seen:
  pressed in another section, the section of the edited group opens with it, and
  either answer opens the section of the group asked for; after Esc the focus is
  on the edited group's «Сохранить». `answerSwitch("save" | "discard" | "cancel")` answers
  it from a script («Отмена» is `discard`; `cancel` is Esc or the cross). The SIMAI
  Framework `sf-confirm`'s «no» stays put, so the two answers are the card's
  own markup in the inline question's look (C166). 1.37.0 asked «Сохранить
  изменения в «Доставка»?» with «Сохранить», «Не сохранять» and «Отмена»
  (which stayed).
- **Ground**: in a panel the groups are white areas on the panel's grey; a
  record that is the page draws the same grey ground itself
  (`--sf-surface-area`, since 1.33.0, VL-85). Placed inside another component
  (a chat message, a card of a set) it draws no ground of its own: the host's
  surface stays the record's ground.
- **History** (`history`, `auto` | `off`): offered when the port announces
  `record-history`. «⋯ → История изменений» opens a level of the same panel —
  «← <запись>», the title, «⋯», the close — with `sf-list-timeline` by day,
  newest first: who, when, and every change as before → after drawn by the
  field's template. «Показать ещё» asks for the next page; the level's «⋯»
  switches «Только изменения полей» / «Все события». From 80rem a full-screen
  card shows the history as a column of its own (24rem).

  What went wrong is told apart (since 1.35.2, study 2026-12-04 H-2): a first
  page that failed (`unavailable`, or the host threw) says «Историю не удалось
  загрузить» with «Повторить»; a refusal for access (`refused` with
  `access_denied`, `forbidden`, `scope_denied` or a code ending in
  `_access_denied` / `_scope_denied`) says «Нет доступа к истории записи» with
  no retry; another refusal says the failure without a retry; `unavailable`
  with `not-offered` (or `capability-not-provided`) means this record keeps no
  history: «История изменений» leaves «⋯» for it and an open history goes back
  to the record. A later page that failed keeps the pages read and puts «Не
  удалось загрузить» and «Повторить» where «Показать ещё» was. The first page
  on its way is drawn by `sf-list-timeline` itself (its empty line shows until
  SIMAI Framework draws a busy state there, H-1). The keyboard stays in the
  history: after «Повторить» the focus is on the first new event, and where
  «Показать ещё» fails it is on the inline «Повторить».

  The port: the card raises `record.history`
  `{record_id, collection, cursor, kinds, limit}` and the host answers
  `{answer: "applied", events, has_more, cursor}`, each event
  `{id, time, actor, kind, changes: [{field, label, before, after}]}`, kind
  one of `create`, `update`, `delete`, `restore`, `publish`; pages of 20, 50 at
  most; `cursor` is the revision the next page starts below. A field the reader
  may not see (encrypted, closed by rights) comes as
  `{field, label, sealed: true}` with no values: the card says «Значение скрыто:
  <поле>» and draws no before or after. Larena answers this shape (storage
  4915505): actor a resolved name, time ISO 8601 with its zone, labels from the
  version schema; publications are not in its versions yet. A host that keeps
  a full snapshot per revision answers with the card's adapter (`sealed`: the
  keys the reader may not see):

  ```js
  const Card = customElements.get("sf-view-properties");
  // revisions: [{revision, operation, created_by, created_at, values}]
  port.raise = (intent, payload) => intent === "record.history"
      ? Card.historyFromRevisions(revisions, {fields, cursor: payload.cursor, kinds: payload.kinds, limit: payload.limit})
      : /* ... */;
  ```
- **Beside the list**: from 64rem a panel docks beside an element marked
  `data-sf-drawer-dock-host` — no scrim, the list stays usable, a press on
  another row, board card or calendar event opens that record in the same
  panel. `modal="true"` keeps the scrim.
- **No scrim** (`modal="false"`, since 1.37.0): a panel that never blocks the
  page beside it -- an object menu, a tree or a list next to the card stays
  usable while it is open (Larena's «Страницы»). Where it does not dock it
  floats at the inline end without a scrim: presses reach the page, Tab goes on
  from the panel to the page, the page scrolls. The cross and Escape close it
  as before; its title takes the focus when it opens (a modeless panel is
  handed none by sf-drawer), and the focus goes back to what opened it when it
  closes (since 1.37.0 also for a panel a page opens after its first render,
  `open="false"` and then open). A full-screen panel (`panel-size="full"`, and a phone) stays a window
  over the page.

  ```html
  <sf-view-properties panel modal="false" record-id="s1" collection="sections"></sf-view-properties>
  ```
- Alt+↓ / Alt+↑ raise
  `sf-view-properties-step {direction}`. A host that announces
  `record-neighbours` names the neighbour over its current view (filters,
  search, sort): `record.neighbours {record_id, collection}` answered
  `{listed, previous: {record_id}, next: {record_id}}`; the event carries it as
  `next_record_id` and the card opens it unless the page prevents the event.
  Otherwise the page opens the neighbour (`sf-view`'s
  `recordBeside(id, direction)` gives its id in the order shown).
- **A moved revision**: a save the host refuses with `revision_moved` (the
  revision moved, nothing written; Larena) is a conflict: the card says so,
  keeps what was typed and reads the record again at the current revision.
  The page marks the open row `aria-current` and takes the focus back to it on
  close.
- **Methods**: `openHistory()`, `editGroup(section, group)`, `editField(key)`,
  `step(direction)`; events `sf-view-properties-step` and
  `sf-view-properties-history {record_id}`.
- **Public variables**: `--sf-view-properties-label-width`, `-row-gap`,
  `-group-gap`, `-sections-width`, `-side-width`,
  `-current-background-color`, `-saved-background-color`;
  `--sf-property-view--sections-width` is a former name until 2027-01-01.
  Since 1.22.0 the sections width is a cap: the section list beside the
  fields takes its content width up to it, the fields take the rest, and a
  row too narrow for both puts the fields under the list.
- **Since 1.22.0** (view round 5): a docked panel with no
  `[data-sf-drawer-dock-host]` on the page marks its `sf-view` (the one whose
  `record-card` is the card's id, the only one, or the card's parent), so the
  list ends where the panel starts (C305 (4)). Arranging in a panel below
  the full step stacks the sections over the fields. Opening a record puts
  the focus on its title (a heading, not a Tab stop; the ring for the
  keyboard only).

## Record card settings (since 1.19.0, C311, port 1.22.0)

The settings below are offered to a host of simai.property-view-port 1.22.0
or later. The C311 edition was called 1.19.0 on its ui-source branch and
1.20.0 in this round; group build 12 holds 1.19.0 (money C294) and group
build 13 numbers it 1.22.0 after 1.20.0 (type templates) and 1.21.0 (form
fields), so a host up to 1.21.0 is offered no card settings.

The card is arranged in the card itself («⋯ → Настроить вид»; the list head's
«Настройки полей записи» opens the first record straight in this mode). One
arrangement per entity serves the table, the board, the cards, the calendar
and the record page.

- Levels (C298): a person's own edits are written to the personal layer at
  once (`view.save` with `target.kind: personal`). «Сохранить для всех» is a
  separate button, for those who may write the shared layer and only when the
  personal layer holds something: `view.publish {collection, profile,
  personal_revision, shared_revision}`; the host merges and clears in one
  write, and a conflict answers the newer shared layer (the card says «Вид
  изменился»). «Вернуть как у всех» is the profile picker's reset
  (`resettable`): `view.reset` of the personal layer only.
- Locks: `view.locked` lists paths the lower layers cannot change
  (`fields.<key>.hidden`, `fields.<key>.group`, `sections.<key>`,
  `sections.order`, `head`). Others see a lock «Закрыто администратором» and
  no control that would change it; an admin locks and unlocks from the
  field's or the tab's «⋯» (`view.lock`).
- A required profile (`profiles[].required`): the picker is disabled, edits
  live until the page is left and are never written, «Отменить мои правки»
  reads them again; «Сохранить как моё» is not offered. Elsewhere «Сохранить
  как моё» in the head «⋯» makes a personal profile from what is on screen
  (`view.create` with `shared: false`).
- The head: under the title the stage (a choice field) as a tonal badge and up
  to two fields joined by « · » (`view.head {subtitle[], status}`, written in
  the layer's `head`). An admin picks them from a field's «⋯»: «Показать в
  шапке», «Стадией в шапке». The stage keeps its whole word; the fields after
  it give way and end in «…» (since 1.25.0). A card in place (no panel) has
  no title row of its own, so its «⋯» ends this line.
- The favourite star (since 1.25.0, C393) is the Framework's toggle
  (`sf-button-icon appearance="toggle"`, `pressed`) where the pair's
  sf-button-icon has that look, else the neutral ghost toggle; the title keeps
  one line and the star stands right after it.
- The whole screen's history column draws the card's text step (since
  1.25.0). On a phone the sections are list rows of the ladder with «›»; a
  section whose only group carries the section's own name draws no group
  title.
- The mode: over the fields the profile picker and one line that says where an
  edit goes; «Вкладки» with handles, each with a «⋯» (name, icon, up, down,
  hide, delete -- its fields go to «Скрытые поля» --, lock); «+ Вкладка»
  makes a tab with a «Поля» area. A field moves to another tab from its «⋯ →
  На вкладку …» at every width. One way to not show a field: the eye, which
  moves it to «Скрытые поля» (open in the mode) and back. The foot: «Готово»,
  «Сохранить для всех», «Отменить» (C157 (3)).
- The field template (`variant`) is the field's own (C302 (2)): the mode no
  longer offers it; a layer that holds one is read until 2027-01-01.
- «Новое поле…» emits `sf-view-properties-structure {collection, section,
  group}`: adding a field is structure, and the data owner's editor opens it.
- Choosing a view (C311 (5), since 1.20.0): the «⋯» menu has no views
  submenu for anyone. The person who may arrange the card keeps «Вид:
  <name>», which enters the mode with the picker open. A person who cannot
  arrange it (no `view-settings` from the host, no layer to write, or a
  view-only surface) and has more than one view chooses it in a select-only
  `sf-profile-picker` above the fields: nothing to rename, create or reset; a
  choice raises `view.profile`.

## An action of the record in the head (C459, view round 30)

A record's own action that is neither a field nor a section -- «Добавить язык»
of a site page whose languages are sections of its card -- stands in the
card's head, before the star, the «⋯» and the close (owner decision C459,
2026-12-06; study `control/studies/2026-12-05-view-tabs-action` in
ui-control). Not at the end of the row of section tabs and not as a «+»
pseudo-tab: the head is the one place whatever the sections are drawn as --
tabs on top, a column on the left, a list on a phone -- and in both reading
directions. Nothing new in the component: the host puts its own
`sf-button-icon` in the slot `actions` and opens its own `sf-menu-context`
from it.

```html
<sf-view-properties panel sections-as="tabs" record-id="p101" collection="site.pages">
  <sf-button-icon slot="actions" size="1/2" appearance="ghost" scheme="on-surface"
                  icon="translate" aria-label="Добавить язык" title="Добавить язык"
                  aria-haspopup="menu" aria-expanded="false"></sf-button-icon>
</sf-view-properties>
<sf-menu-context id="languages" popup aria-label="Добавить язык"></sf-menu-context>
<script>
  const card = document.querySelector('sf-view-properties');
  const add = card.querySelector('[slot="actions"]');
  const menu = document.getElementById('languages');
  add.addEventListener('click', () => {
    // One row per language the page lacks: its own name, the page language's name as the caption.
    menu.entries = [{id: 'de', text: 'Deutsch', caption: 'немецкий', lang: 'de'}];
    add.setAttribute('aria-expanded', 'true');
    menu.openFor(add.querySelector('button') ?? add, {side: 'block-end', align: 'end'});
  });
  menu.addEventListener('sf-menu-context-close', () => add.setAttribute('aria-expanded', 'false'));
  menu.addEventListener('sf-menu-context-select', async (event) => {
    // The host adds the translation, reads the record again and shows the new section.
    await card.load('requested');
    card.selectSection(`language_${event.detail.id}`);
  });
</script>
```

- The step is the head's: `size="1/2"` in a panel, as the star, the «⋯» and
  the close (C461, amending C205 (2): 32 with a 20 glyph at a desktop, 28
  with a 16 glyph dense and on a phone; no head button taller than the
  close); in place (no
  panel) the card's own `size`, none when the card has none, as the «⋯»
  beside it. The button joins the head's one group of buttons (the gap
  between the star and the «⋯»).
- The slotted button is a live node captured before the first render: the
  host's listeners and its `aria-expanded` survive every render, the one
  after a new language included.
- The name and the words are the host's (ru / en from its own dictionary);
  the menu closes on Escape, Tab, a press outside or a choice and gives the
  focus back to the button (sf-menu-context).
- Probe: `tests/browser/property-view-head-action.browser.mjs` (tabs, a
  column on the left, a phone, a card in place; left to right and right to
  left; light and dark; real presses).

## The reason of a change (C460, view round 31, port 1.23.0)

A host that records why a record changed announces the capability
`change-reason` (simai.property-view-port 1.23.0; accepted here before a pair
carries the edition, as 1.19.0 was: the declared contract stays the pair's).
Owner decision C460 (2026-12-07, variant R-B of the study
`control/studies/2026-12-04-reason-and-history` in ui-control):

- A group edited in place and a surface open all at once keep Save and
  Cancel and, at the far end of the bar, a quiet «Указать причину» (ghost,
  `edit_note`). A press opens the field above the bar, inside the group, with
  the focus in it: `sf-input-textarea`, label «Причина изменения», the host's
  `change_reason.hint` (else «Попадёт в историю записи») as its hint, 3 rows
  growing to 10, the count from 80 % of `max_length` (500 when absent) and
  the error colour past it. On a phone the bar wraps the button to its own
  line.
- A record answered with `change_reason.required: true` (record.load,
  group.load) shows the field open and marked required, without the button;
  an empty Save says «Укажите причину изменения» under the field, puts the
  focus there and sends nothing. Quick edit at the value is off for such a
  record: the field is edited in its group, where the reason has its place.
- The reason travels as `reason` on group.save and record.save -- trimmed,
  without control characters but a line feed, only when something is left,
  never without the capability. A save the host confirms first
  (`confirm_required`) is raised again with the same reason; a confirmation
  that asks the reason itself (`confirm.reason`) opens the field above the
  question. A refusal `reason_required` or `reason_invalid` keeps every
  entry and the reason, with the host's `message` under the field. An applied
  save clears the field.
- A group edited in `sf-form` takes the reason as the form's last field
  when the record requires it (or the host refused for it); empty, it says
  the same «Укажите причину изменения» (since 1.45.3). The form's
  footer has no place for a third action, so «Указать причину» is not
  drawn there yet: ordered from SIMAI Framework (an `sf-form` footer slot for
  one action at the far end).
- Delete: a host that asks first (record.delete refused `confirm_required`
  with `confirm`), or a record that requires a reason, gets the C39 question
  window: `sf-modal size="question"` with `sf-confirm appearance="window"`,
  «Удалить запись «…»?» its heading, the host's summary on the plate, the
  reason field in the slot `options` (with the capability or
  `confirm.reason`), the red «Удалить» first and the focus on «Отмена». The
  press holds the window (pending, the field read-only) until the host
  answers: applied closes the window and the card; `reason_required` or
  `reason_invalid` keeps it with the host's words under the field; a new
  `confirm_required` asks again in the same window with the host's new
  words. The delete is raised again with `confirm` (the digest) and
  `reason`. A host that never asks deletes as before.
- History: an event's `reason` is drawn as its note (sf-list-timeline 1.7.0,
  the outline under the meta line); `reason_sealed` says «Причина скрыта»,
  never leaves it out. `not-offered` hides the history, `history_unavailable`
  offers «Повторить» (round 26, H-2).

```js
host.capabilities = [...host.capabilities, 'change-reason'];
// record.load answers: {answer: 'applied', record, change_reason: {required: false, max_length: 500, hint: 'Попадёт в историю записи'}}
// group.save payload: {record_id, collection, section, group, values, revision, reason: 'Снизили цену по акции'}
// record.delete: refused {reason: 'confirm_required', confirm: {summary, digest}} -> raised again {..., confirm: digest, reason}
```

Probe: `tests/browser/property-view-reason.browser.mjs` (an optional
reason, a required one, a refusal, the delete window, the history note;
real presses and typing).

## A save pressed again (since 1.40.0, port 1.24.0)

A press of «Сохранить» or «Создать» is named by one client key. With a host
that declares `simai.property-view-port` 1.24.0 (accepted here before a pair
carries the edition, as 1.23.0 was: the declared contract stays the pair's),
record.create, record.save and group.save carry `client_key`: 32 lowercase hex
digits from `crypto.getRandomValues`, made by the component
(`js/client-key.js`). The name is the one every SIMAI port gives the client's
idempotency key (backend data standard D15; sf.data SPEC 8.3 calls it `key`).
It answers Larena T-039: a create retried after a lost answer made a second
record, and a save retried after a lost answer was refused by the revision the
first save had already moved.

- The same values sent again to the same place while the outcome is not
  known -- the host threw (a network error), answered `unavailable`, or the
  answer never reached the card -- go with the same client key.
- An answer that says what happened (`applied`, `conflict`, `refused`,
  `confirm_required` included) ends the client key; the next press is a new
  one, even with the same values. A confirmed save raised again with the digest
  has a new client key, and a press again after its answer was lost reuses
  that one.
- Any change of a value, of the place (record, collection, section, group) or
  of the reason is a new client key, even a value put back to what it was.
- The revision and the confirmation digest are not part of what identifies
  a client key, and nothing about the revision check changes: a real conflict
  is still the owner's answer.
- A press while a save is on its way sends nothing, whatever was edited
  meanwhile; see the next section.

`client_key` is optional. A host that ignores it behaves as before; a host on
an earlier edition gets no `client_key` at all (its payloads are closed). A
host that answers a repeated client key with what the first request did
declares the capability `client-key-replay`: the component behaves the same
with or without it, and the capability tells a reader of the host (and a test
kit) that a press again after a lost answer is safe. What a backend does with
it:

1. Accept `payload.client_key` only as 32 lowercase hex digits
   (`^[0-9a-f]{32}$`); anything else is `refused` with reason
   `record_invalid` (or the host's own validation reason), nothing written.
2. Key the replay by the person, the intent and the client key; keep the
   first applied answer (record_id, revision, record). The host keeps a key at
   least 24 hours (sf.data SPEC 8.3).
3. A repeated client key answers the stored answer, without writing and
   without comparing the revision again: the save came with the revision the
   person saw, which the first save already moved.
4. A repeated client key with other values than the first is `refused`
   (reason `client_key_reused`, sf.data's `key-reused`): the component never
   sends one, so it is a broken client.
5. Without replay handling a host treats every request as new, as before.

## Conditional fields

A field's `when` says when it is shown, required and enabled (port 1.14.0):

```json
{"key": "valid_until", "propertyType": "date",
 "when": {"visible": {"field": "type", "op": "eq", "value": "framework"},
          "required": {"all": [{"field": "type", "op": "eq", "value": "framework"},
                               {"field": "status", "op": "ne", "value": "draft"}]},
          "enabled": {"not": {"field": "status", "op": "in", "value": ["signed", "closed"]}}}}
```

A leaf is `{field, op, value}` with `op` one of `eq`, `ne`, `in`, `not_in`
(`value` a list), `empty`, `not_empty`; `all`, `any` and `not` combine them. The
conditions read the values on screen — what the record holds, or what the
person changed it to and has not saved — so a field appears the moment the value
it waits for is chosen. An object carrying `value` (a lookup) is compared by it,
a list matches `eq` and `in` when any item does, and values compare as text. A
condition the component cannot read leaves the field as declared.

A field its condition hides is not drawn and not sent in a save, and it is **not
cleared**: it keeps what it holds, its own value or an inherited one. Hidden by a
condition is not the same as emptied — switching a contract's type back and
forth must not lose the date it had. What the person typed there before it was
hidden is not sent either; while the edit goes on after a save (`mode="edit"`) it
stays, and is sent once the field shows again. A text that is no value yet holds no
save while its field is hidden, off or read only, and is not sent.
`required` decides the required mark and
the control's own required state; the host validates as it always has.
`enabled` that does not hold draws the control disabled, as `readonly` does.
While the view is arranged every field is listed, whatever its condition.

## Closing a panel over unsaved work

A panel never closes itself: the cross, Esc, a press on the dimmed page and
«Отменить» each raise `sf-view-properties-close` (`reason` `close`, `escape`,
`outside` or `cancelled`) with `unsaved_fields`. Since 1.18.0 (C159 (6)) the
card asks first over unsaved entries, in the panel's foot, and since 1.38.0
with the family's one question (owner decision C462, detail in C464):
«Сохранить изменения?», no block name, «Сохранить» and «Отмена» only.
«Сохранить» saves and then raises the event with `asked: true` (a save that
does not apply — a refusal, a conflict, the host's confirmation — keeps the
panel and the entries); «Отмена» drops the entries and raises it, with
`asked: true` and nothing unsaved. Esc on the question, or its cross (since 1.47.2), stays, and the focus goes back to
the «Сохранить» of what is edited. A host that
asked itself before does not ask again. Stepping to another record asks the
same way and steps after either answer. Arranging the view («Настроить вид», the
view's name in «⋯», `startConfiguringView()`) asks the same way since 1.47.1 — it
dropped the entries without a word before: both answers arrange, Esc stays, and
`startConfiguringView()` answers false while it is asked or a save is waited for.
Pressed again while the save has no answer it goes on waiting, however long: only
an applied save or the person's own «Отмена» leads into arranging.
A card open all at once (`mode="edit"`, `mode="create"`) shows its fields without
controls while it is arranged, and every group is open again after «Сохранить» or
«Отменить» of the arranging (since 1.47.5; before, the arranging had no way out there).
A reason of the change typed with no field changed is not asked about: there is nothing to
save. It stands in the next edit of the same record, after arranging, another group or
another view, until it is saved or cancelled; closing the card drops it (since 1.47.8).

A file still on its way (`field.upload` not answered) is an unsaved entry of the edit it
was chosen in (since 1.47.9): the same question is asked over it, and `unsaved_fields` of
`sf-view-properties-close` counts it. «Сохранить» and «Создать» wait for it, busy, and send
everything together; a file that does not arrive stops the save, nothing is sent and what
was entered stays. «Отменить» gives the wait up. Closing, another group, another view and
the arranging pressed during the wait are taken once the save applies, as over a save
already sent; closing or another group pressed again gives the wait up (since 1.47.10).
The answer for another record, or for an edit that is over, is written nowhere. An image
is sent once, as the host stored it.
What goes out after the wait is what was pressed, for the record it was pressed for, though
the page turned `mode` meanwhile; a group goes alone, and what was entered elsewhere in the
form stays (since 1.47.11).

A page that writes `record-id` itself is not asked about unsaved entries: they go with the
record they were typed for (since 1.47.12). `collection` written alone is another record too,
and both written one after another are read once (since 1.47.13). Until the answer is here the
card shows the record before, takes no text and no press in it and writes nothing: no save, no
delete, no star, no file. The focus leaves the field and is not put back. An answer that
fails is said as any failed read, and nothing is written until a read succeeds. A question
«Удалить запись?» closes with its record. A value a control says later (a file chosen in the
system's window) is written nowhere. Nor is a late answer to anything else asked for the record
before taken for this one: its history, a neighbour, its arrangement (since 1.47.33).
`collection` written for the first time, over a record that names none, or with the name it
says, reads nothing; while there is no record yet it reads the record in it (since 1.47.33).

Another view chosen by the person in the picker above the fields (who may choose among the
views and not arrange them) asks the same way since 1.47.7: both answers go on to it, Esc stays.
A view changed by the page is not asked about: `selectViewProfile(id)` ends the edit of the
card with what was entered, and a read that answers with another view keeps both.
While a save is on its way see «A save
on its way» above. `answerLeave("save" | "discard" |
"stay")` answers it from a script. Until 1.37.0 the question was «Есть
несохранённые изменения» with «Закрыть без сохранения» and «Вернуться к
правке», and nothing could be saved from it. Esc reaches the panel
through SIMAI Framework's layer stack, which hands it to the top layer only: a
menu, a list or an sf-modal opened over the panel takes it first, and of two
stacked panels only the upper one asks to close. The count is the same on every way out: the changed
fields, plus every entry a control reports as not a value yet (a masked text
not filled in). A field still holding the focus reports first, so an entry
typed and not yet left is counted. «Отменить» keeps what was entered
until the host removes the panel, so a «no» to the host's question loses
nothing.

## What the host did not do (since 1.47.3)

A reference that did not open (`record.open`), a group that was not read
(`group.load`) and a save refused without a word are said to the person: the
answer's `message`, else the card's own words, never its `reason` code. The first
two stand in the page's notification area, the save's beside Save. A host that
opens records itself answers `record.open` with `applied`; with another answer the
person reads «Запись недоступна» beside the open record. The reason `cancelled`
(the person said no to the host's own question) is no failure: without a `message`
nothing is said, and a file so refused leaves the list (since 1.47.4).

## Coming back to the same section (since 1.39.0)

The card says which section the person is on, and opens on the one the host
names, so Back and a return from «Показать все» land on the tab the person
left (Larena, the update-server cabinet).

- `sf-view-properties-section {section, record_id}` is raised when the person
  turns to another section: a tab, a swipe, the phone's list, the feed, the
  jump list, or a field opened in another section. It is not raised for the
  section the card opens on, nor for one the host wrote.
- `section="<key>"` opens the card on that section when the record has it. It
  wins over the section the first `group.load` answers (the first read asks
  `group: null`, so a host answers its default group) and over the page's
  `#address`; a key the record does not have is ignored. Written after the
  card drew, the card turns to it without raising the event.
- A host keeps the key in its own address (for example `?record_section=`)
  from the event and writes it back on the card it draws on return.
- The section a first `group.load` answers (`answer_data.section`) is honoured
  too, before the section of the group it carries.
- Read as the feed (the sections one after another: a page card or a panel
  without `sections-as`), the card lands on the section it opens on and keeps
  its heading at the line while the feed grows under it (the related lists
  draw their rows after the card is ready) and while the browser restores its
  own scroll position (WebKit does so late on Back). None of those scrolls
  raises the event. The landing ends when the person acts (a wheel, a touch,
  a key, a press), once the feed has stood still for a second after the page
  loaded and its related lists answered, or after ten seconds; a scroll after
  that is the person's turn
  (since 1.39.1).
- With no section asked for (no attribute `section`, no `#address`), the card
  takes the section at the line quietly, without the event: where the browser
  restored the feed, read again each time the feed moves or grows while it
  lands and once more when the landing ends. Firefox restores a panel's scroll
  while the feed is still short; the section marked is the one at the line
  once the related lists drew, not the last one (since 1.39.2).

A related group a section draws is one `sf-view` per record and group: each
asks for its own port (`sf-host-port-request` with `{owner: "property-view",
record, group}`). Until 1.39.0 the card kept one `sf-view` for every section
and wrote only `port-group` on it, so a second tab listed the first tab's
group and «Показать все» opened it.

## Inputs

| input | what it does |
|:---|:---|
| `record-id` | which object to read; changing it re-reads and keeps nothing from the previous one |
| `section` | the section to open on, by key (since 1.39.0) |
| `collection` | what kind of object, in the host's vocabulary; passed back, never interpreted; another one re-reads as another `record-id` does (since 1.47.13) |
| `show-rare` | show what the host marked rare |
| `empty-text` | what an empty value reads as; the host translates it |

## What is not here yet

This is the reading half. Editing a group, the modeless panel and its stack, the
field's own affordances, the related-records group and configuring the view each
arrive as their own published pair, in that order. The port version rises with
them, and the accepted versions live in one list in `index.js` that a contract
test compares with the manifest.

## С версии 1.5.0 (стандарт simai.smart-component 1.3.8)

- Интерфейс описан в `component.json`, слова — в `lang/ru.json` и `lang/en.json`.
- После применённого сохранения приходит `sf-property-view-saved {id, revision}`; запись, которую хост не смог отдать
  (например, по устаревшей ссылке), — `sf-property-view-failed {reason, message}`.
- Вызов хоста, который бросил ошибку (обрыв связи), человек видит словами карточки: «Не удалось сохранить», «Не удалось
  загрузить запись», «Не удалось удалить» (с 1.41.0). Технический текст ошибки — только странице: `cause` в
  `sf-view-properties-state`, а при чтении записи ещё и `message` в `sf-view-properties-failed` с `reason: "host-threw"`.
- Панель (`panel`) открыта, пока элемент не скрыт: `hidden` или `open="false"` закрывают её, снятие — открывает тот же
  элемент снова. `full` показывает запись на месте, без выезжающей панели.
- `sf-view-properties-close` — отменяемый запрос: страница решает, закрывать ли.
- `sf-view-properties-open` и `sf-view-properties-delete` заменили `-open-record` и `-delete-record`; старые имена приходят
  следом до 2027-01-01.
- Пока запись загружается, скелетон рисует и полосу вкладок разделов (`sections-as="tabs"`).

## Former tag

Until 2027-01-01 the former tag `sf-property-view` is a dated alias of `sf-view-properties`
(rename plan R2, 2026-11-03): markup with the old tag upgrades as this element,
the Loader forwards the former rule name `cl-property-view` to `cl-view-properties`, and each
use is noted once in `SF.deprecations`. Write the new tag in new markup.

Every event keeps its former name beside the new one, with the same detail:
`sf-property-view-close`, `sf-property-view-open-full`, `sf-property-view-saved`, `sf-property-view-failed`, `sf-property-view-open`, `sf-property-view-delete`, `sf-property-view-created`, `sf-property-view-cancel`, `sf-property-view-state`, `sf-property-view-address-copy`, `sf-property-view-favourite`.

The public CSS variables (`--sf-property-view-*`) and the class names keep the former name.
