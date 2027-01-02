# Changes

The set `view`, by its npm version `@simai-studio/view`; component versions
in brackets. The site page «Изменения» says the same in Russian.

## Version line

Component version numbers are assigned only in this set (draft set standard
§5.7). ui-pro's copies of the set's folders shipped numbers of their own,
which are not versions of this set: `sf-view` 1.12.6, `sf-view-table`
1.17.1, 1.19.7, 1.19.8 and 1.20.4, `sf-view-properties` 1.16.2, 1.16.4 and
1.16.8. No set release shipped any of them (this set's own unreleased steps
`sf-view-table` 1.17.1 and `sf-view-properties` 1.16.4 and 1.16.8 carry the
same numbers with other content); every next set version is above them
(`sf-view` 1.13.x, `sf-view-table` 1.21.x, `sf-view-properties` 1.16.10 and
up). Each component.json says the same under `x-decisions`
`pro-copy-versions`.

## 1.31.0 — 2027-01-02

Over view 1.30.1 (`release/view-1.30.1`, tag view-e75569bc3251), the same SIMAI Framework pair
`ui-1528362d8563` (ui-source `b11f57eed`): `sf-view` 1.57.22, `sf-view-table` 1.46.32,
`sf-view-properties` 1.47.45, `sf-view-flow` 1.5.8, `sf-view-board` 1.6.5, `sf-view-cards` 1.7.5 and
`sf-view-calendar` 1.4.4. No port change. Evidence: ui-control `control/evidence/2027-01-02-view-1310-release`.

Released is the build of `cfc054a1`; `package-view.tar` sha256
`e393f603a585911936ed616437a8a32462d0775682dac2ad49dfa9da96576e8e`, 262 files. Checked over the pair
`ui-ac682b6fdcba` (group build 42); the lowest one played is group build 26. Most of the browser probes were
played on earlier builds of the same version, 74603f7f, 2cb915ab and 15d5ef3b. In the archive of `cfc054a1`
one line of `smart.manifest.json` differs from 15d5ef3b; 15d5ef3b differs from 2cb915ab in `view.js`,
and 2cb915ab from 74603f7f in eight snapshots of the first paint. On 15d5ef3b: the ten probes that
save or open a view, 72 probes of looks and sizes, and the whole set of the unit tests, 2747 in 270 files. What was red, and
why, and what was not played again, is in the evidence.

**Take this version in place of 1.30.1 where people save views, mark records or keep passwords in a
list.** What 1.30.1 could lose or show without a word, and this version does not:

- a view another person had changed was written over by the table's «Сохранить» and by its window
  under the name of that view;
- a shared view was saved under its own key by a person without the right to it: a host might take
  it from everybody;
- a record taken off while the host's question stood went with the confirmed action, and so did a
  record taken off after «Выбраны все N» when the kind of the list was changed;
- a condition the host had left out looked applied over all the records; now it is taken off and named;
- a date with a time changed and brought back in a cell of the table was sent empty, and in the
  record card, cleared and put back, without its seconds and zone;
- a password was printed where its field had a template, a filter control or the role of the title;
- a text half typed in the record card was gone after another section or another width, and an edit
  typed while a file was on its way was gone with the answer.

### What a host must know before it updates

- **A guard of your own against records taken off under a question stays.** View stops an action only
  over a question it asks itself, when the host answers `confirm_required`. Where the page asks
  inside the first request, View does not know of the question, and a record taken off under it goes.
  Such a page has to look at the marks again after its own question, before it writes.
- **Saving a view.** A view is written over the `revision` it was opened at. On a change made elsewhere answer
  `conflict`, with `current_revision` or `data.saved_views`. Name the new `revision` in the answer to
  `view.save` and `view.save_shared`: without it, and until the views are read again, a second save
  goes over the former one and is refused. A new view has no `revision`. If the host looks for a view
  by its name as well, it has to refuse a save that names no `revision` and finds one.
- **New requests over the same port.** «Сохранить» on a shared view without the right to it, or on a
  system one, is `view.save` with a new key. After that, and after the table's window saved a view under another name, there is a
  `query.change` (`refresh`) for the list of views, where the answer does not list them, and one `view.open`.
- **«Сохранить для всех» in the table's window** is there only where the port declares the capability
  `shared-saved-views` and its `describe()` gives the person `permissions.share_views` or
  `permissions.shared_settings`, as in the list's head. It goes as `view.save_shared`; it was `view.save`, the person's own. A
  host that gives neither loses the tick without a word: look at both before the update.
- **The bar of the marked rows.** `bulkActions` of the list are no longer copied to the `actions` of
  the row of pages, and those of the list win where both are given: take an action off there. Call
  `setActionForAll()` in place of writing `action-for-all`. A page that brings its files by hand, without the
  Framework's Loader, brings `sf-bulk-actions` too, else the marked rows have no actions.
- **Filters.** An option with an explicit `value: null` is not offered; records without a value are
  the condition `empty`. A condition the host names in `echo.filters_rejected` is taken off the list
  and told to the person. A host that lists no `filter.operators` gets `period` in place of `today`,
  `week` and `month`.
- **Boards.** A lane of no value is told as `null` and a lane of a number or of yes and no in its own
  type; they were texts.
- **Passwords** are drawn as «Задан» or «Не задан» from this version on, a plain
  string with the `variant` or the `template` `password` too. Write the word `password` alone in `propertyType`, else in `type`, or in `variant`:
  the value may be drawn as text under a word with a prefix («string:password») and where `type` is `password`
  beside another `propertyType`, which is read first.
- The former names in a host's data (`scheme` of a badge, `optionRenderer`, `dataType`, operators) are read as before.

### Known behaviour

New in this version:

- The table's window «Сохранить» waits for the answer. While it does, the focus is on the page; when the
  view was not saved the window stays as filled in, but a person who works by the keyboard has to
  come back into it. 1.30.1 closed the window at once, and the name with it. To be mended in the next version
  of View, 1.31.1 or 1.32.0.
- In that window, over a host that lists the views with its first answer alone and names no `revision` in the
  answer to a save, the second save of one's own view is met by the words that another person
  changed it, which is not so. The next press goes. Name the `revision`, and it does not happen.

As in 1.30.1:

- **«Сохранить как новое» for everyone in the list's head, under a name a shared view has already.** View sends
  no `revision` and a new key. A host that finds the view by its name and writes without a `revision` puts the
  new one over the other person's, without a word. So in 1.29.1 too. For the host: refuse a save of a view
  that exists when no `revision` is sent, and name the new `revision` in the answer to every save.
- **One's own save is taken, the list of views cannot be read after it, another person changes the view and
  the list is read then**: the next «Сохранить» writes over their change without a word. A host that
  names the new `revision` in the answer to the save does not have this.
- `view.delete` sends no `revision`: a view changed since the list was read is deleted with the change.
- A telephone number pasted into an edit of the record card is seen in the field and is not sent, with SIMAI
  Framework up to group build 42. It is the Framework's (the field tells of no change); the repair
  is made for the group build after it, not released yet. Typed, it goes.
- «Сохранить как новое» in the list's head leaves the former view open: the next «Сохранить» goes into that one.
- Inside a composite field a date cleared and put back is sent without its seconds and zone.
- After an action is taken off the page's actions, the bar of the rows already marked keeps it until it is drawn again, and a
  press sends it. The host has to refuse what is not allowed.
- «Сбросить» in a table under a list head, with no filter to reset: the focus goes to the page.
- «Изменить» in the record card moves its rows down.
- A file put in anew under the same name while the notice of the first stands: its «Вернуть» does nothing.
- A kind written into `layout` by a script after the list stands on the page gives way to the kind
  of its default view. Write it in the markup.

On some pages only:

- Two tables on one page: a look set in «Вид» of one and saved shows in the other after a reload, not at once.
  A list opened afterwards has it. It was so in 1.30.1; the Framework's preferences tell nobody on their own page.
- With group build 42 of SIMAI Framework the console prints three warnings since 2 January 2027 when «Вид» is opened:
  `sf-context-menu-select`, `sf-context-menu-change` and `sf-context-menu-changed` «was due to leave after 2027-01-01».
  They are the Framework's own, of `sf-settings`; the menu works as before.
- A page that still listens to a former event name of the set, `sf-property-view-saved` for one, gets the event and
  a warning of the same kind: the names were kept until 2027-01-01. Listen to `sf-view-properties-saved`.
- With group build 42 of SIMAI Framework a date field under a mask does not say in WebKit that a date half typed is wrong.
  No field type of View puts a mask on a date.
- With group build 26 the message on a condition left out may stand over «Применить» at 390 px. Its cross closes it.
- With group builds 19 to 22 «нет или не задано» has no words, and a condition sent as `today`,
  `week` or `month` leaves its button unmarked. Use group build 26 or newer.

In the calendar, on a board and in the windows:

- The marks of the calendar stay while the months are turned. A marked record of «Без даты» that the
  second answer does not have any more stays marked until it is taken off.
- «Переместить в…» of a board writes an error to the console; the cards move. It is the Framework's.
- Where a person has two views of one name, the table's window «Сохранить» writes the first of them.
- A host that asks for a reason before a write and then answers a conflict is told of in the
  general words, without the name of the view.

### Changes by component

- `sf-view` 1.57.18: `clearSelection()` is described as a public method and takes the whole choice off with one call:
  the marks of the table, the cards, the board and the calendar on every page, of the kinds not on screen too, and
  «Для всех (N)». Nothing goes to the host. The cross of the bar takes off the marks of the kind on screen, as before.
  A filter, a search or a view ends the marks of a board, a calendar or cards put aside too.
- `sf-view` 1.57.19: so do both for a table the page wrote itself: put aside with its rows, it came back with their
  boxes on, and the action went to them.
- `sf-view` 1.57.20: rows marked, or «Для всех (N)» chosen, while a saved view is being opened do not go over to it.
  With no view named in the query, the first change of the kind in the head asks for the default view; it asked for the
  first one of the list.
- `sf-view` 1.57.21: back on a table the page wrote itself, with the same rows, what is marked or unmarked from then on
  counts. The table showed three marks, the bar said two and the action went to two. Back on a board or a calendar, a
  list read again no longer brings back the marks of before in place of the person's.
- `sf-view` 1.57.22, `sf-view-table` 1.46.32: the table's window «Сохранить» under the name of a view there sends
  that view's `revision`, so a view another person changed meanwhile is a conflict and not written over. The window waits
  for the answer: saved, it closes; not saved, it stays with the name and the ticks, and the next press goes over the
  revision the host holds now. A second press while it waits sends nothing. After a conflict over any view the list reads
  its saved views again. A new name, a host without revisions and a table without `sf-view` are as they were.
- `sf-view` 1.57.22: that window sends back what the host keeps in the view's `settings` beside
  `filter_fields`; it was lost.
- `sf-view` 1.57.22: saved again while the list of views has not been read since the save before, a view goes over the
  `revision` the answer to that save named, so both are taken. Where the answer names none it goes over the last one known,
  as in 1.30.1: the host refuses it, and another person's change made in between stays.
- `sf-view` 1.57.22: refused in that window over another person's change, the message names the view, the
  button and the way out: «Вид «Мои» изменил другой человек. Нажмите «Применить» ещё раз, чтобы заменить его своим, или
  введите другое имя.» Where the answer does not show another revision, or gives another reason, the words are as before.
- `sf-view` 1.57.22: the table's «Сохранить» goes over the revision the view was opened at. A list read
  since brought another person's, and their change was written over. One's own save moves the revision on; after a
  conflict the next press goes over what the person was told of, as in the list's head.
- `sf-view` 1.57.22, `sf-view-table` 1.46.32: «Сохранить для всех» in the table's window writes the view for
  everyone (`view.save_shared`); it was sent as the person's own. It is offered as in the list's head: with
  `shared_settings` or `share_views` in the host's `describe().permissions` and the capability `shared-saved-views`.
  A list without a head asks such a host for `describe()` once. The tick is not set on opening. A table without
  `sf-view` keeps it as it was.
- `sf-view-table` 1.46.32: in `sf-view` the table's window «Сохранить» without «Сохранить для всех», under
  the name of a view for everyone or of a system one, makes a view of the person's own beside it (`view.save`, a new key,
  no `revision`). It was written under the key of the other: a host might take everyone's view for the person's. One's
  own view of that name, where the person typed it, is the one written.
- `sf-view-table` 1.46.32: in `sf-view` that window has no «Сделать по умолчанию»: `simai.dataview-port`
  has no action for the view a list opens with, and the tick did nothing. A table without `sf-view` keeps it.
- `sf-view` 1.57.22: the list head's «Сохранить» on a view for everyone the person may not change, or on a
  system one, makes a view of the person's own beside it (`view.save`, a new key, no `revision`), never over another of theirs: the name
  taken, it goes with the first number free («Мои сделки 2»). The names are compared without the letter case and the
  spaces around them. Where the person has this very view already, it is opened and nothing is written; one that keeps a
  condition, a search, the archived records or a key `sf-view` does not know is another view. It was
  sent under the key of the open view: a host might take everyone's for the person's, and everyone lost it; a system
  one was always refused. Pressed
  again while the first is on its way it sends nothing.
- `sf-view` 1.57.22: in a list without a head the table's «Сохранить» on a system view, or on one for
  everyone the person may not change, does the same. On a system view nothing was sent and nothing said.
- `sf-view-table` 1.46.32: in `sf-view` «Сохранить для всех» under the name of one's own view makes a view
  for everyone beside it (a new key); one's own stays. It was given to everyone in place of one's own. Where everyone has
  a view of that name too, and it is not the one on screen, the new one goes with a number. The names in that window are
  compared as above.
- `sf-view-table` 1.46.32: in `sf-view` that window opens over a view for everyone, or a system one, with
  its name in it. Left as it is and saved without «Сохранить для всех», it goes with the first number free too, and is
  opened where the person has this very view already; it was written over their own view of that name. A name the person
  typed, be it the same one again, is still the name of the view to write.
- `sf-view` 1.57.22: once the host has saved such a view, or one the table's window «Сохранить» made under
  a name other than the open view's, the list goes over to it, and the next visit opens it. The rows, the scroll and the
  marks stay. In place of the read of the list after the write there is one of the views alone (`query.change`,
  `refresh`), where the answer does not list them, and one `view.open`. The key is the one the answer names (`key`), else the
  one sent, where the host lists it. Not saved, not listed or not opened by the host, or another view opened meanwhile: the
  list stays on its view, with the change still to save.
- `sf-view` 1.57.22: the columns of such a view are written as the table shows them, with the widths, the
  order and the hidden ones; a host that did not list them back was sent them without. Changed while the save is on its
  way, they wait (`settings.save_personal`) and go into the new view by one write, over its own; not saved, they go into
  the view that stays open. An edge under the pointer does not move. In a list without a head the fields and the
  conditions of the filter stay on screen; what is changed of them after the press is still to save.
- `sf-view-table` 1.46.32: in `sf-view` the menu «⋯» of a view in the filter's window has no «Сделать по
  умолчанию», for the same reason as the window «Сохранить». A table without `sf-view` keeps it.
- `sf-view-table` 1.46.32: Escape in the list takes the marks off, as on the board and the cards: from a
  box, a link or a button of a row the first press goes to the row, the second takes off the marks of every page, «Для
  всех (N)» too, as the cross of the bar does. What lies over the list closes first: a menu, a window, a tooltip, a cell
  being edited; a field keeps its Escape. With nothing marked the press is left to the window the list stands in. With the
  bar in the list head it did nothing in the rows; with the bar at the bottom one press from a box took the marks off.
- `sf-view-properties` 1.47.45, `sf-view-flow` 1.5.8, `sf-view-table` 1.46.32, a date, a date with a time and a time:
  - Typed where there was none and erased, it is no change: nothing of it is sent and nothing is asked on leaving. It was sent as
    an empty text. One that is there, cleared, is sent as before.
  - Cleared and put back, it is the record's own again, with the seconds and the zone the field does not show.
  - In the window of a table's cell, a date and time typed over and put back cleared the cell; now it sends nothing.
- `sf-view-properties` 1.47.45, any field: a value put back to the record's after a save whose outcome is not known
  (the host broke off, or it was let go of) goes with the next save. It was left out as no change, and the host kept the one sent first.
  Once the record is read again, asked for after that save was over, there is no doubt left, and a value put back is no change.
- `sf-view-properties` 1.47.45, a group drawn by `sf-form`: a field nobody typed in is not sent, though the record
  holds another value by now. After a save that broke off or a conflict, Save sent the value the form was drawn with, and what
  another person had written meanwhile was lost without a word.
- `sf-view-table` 1.46.32: its two Composition ports name their type `record-ids`. The Framework reads the former
  `record-ids.v1` as the same type, from the lowest edition this set runs on.
- All components of the set: the names the Framework drops in January 2027 are written as they are now, and
  nothing is drawn differently: the variables of weight, focus width and overlay (`--sf-weight--medium`, `--sf-focus--width`,
  `--sf-shadow-overlay`, `--sf-surface-popup`), the classes `weight-bold` and `content-main-*`, `sf-sortable-move`, the `change`
  of `sf-input-date`, the look of buttons, the hue of a filter option's badge, and `label` of an `sf-dropdown` option. Every
  present name is in the lowest edition this set runs on.
- `sf-view-properties` 1.47.45: a group or a section that comes above another one leaves the controls below it alone.
  They were drawn by their number in the list, so a field and the text typed in it passed to the group next to it.
- `sf-view` 1.57.22, the row of pages at the foot: the list draws the bar of what is marked, the choice of all
  under the filter and the sizes of a page itself, and writes none of the row's settings the Framework drops in January 2027
  (`top`, `bottom`, `page-sizes`, `show-action-for-all`). `actions`, `page-sizes` and the rest written on the row by a page are
  read as before. Until 31 January 2027, as long as the Framework has them, the row's own methods are heard, the row sends
  `sf-pagination-action-for-all-change`, and its `selectedCount` and `actionForAll` follow the list. The actions of
  `bulkActions` are no longer copied to the row's `actions`: a page that read them there takes them from the list
  (`bulkActions` of `sf-view`). Given to both, those of the list are on the bar, also after the page changes the row's
  `actions`; 1.30.1 took the last written. So one taken off the row alone is still offered: a page that gave them to
  the list takes it off the list's `bulkActions`. The list has no bar of its own any more: a page that brings its
  files by hand, without the Framework's Loader, brings `sf-bulk-actions` too, else its marked rows have no actions.
  `action-for-all` written on the row by hand is not noticed by the list: call the row's `setActionForAll()`. The bar
  without `actions-region-label` keeps its name, now a word of the view. Nothing else is seen or sent differently, and
  the lowest edition of the Framework stays.
- `sf-view` 1.57.22: a filter field pressed before the Framework's field code has come opens the head's own
  window. There only the rows scroll now and «Применить» and «Сбросить» stay under them, as in the Framework's window, whose
  insets and size it takes. They stood at the end of the same scroll, so a list with pages took them away as it grew.
- All components of the set: a field's former type and look are read here, also after the Framework
  drops them: `integer` is `number` with `decimals: 0` (the field's own `decimals` or `precision` win), `compound` is
  `complex`, a string with `variant: "phone"` or `"password"` is that type, `variant` is `template` (`template` wins),
  `image-card` and `image-list` are `image_card` and `image_list`. Nothing is sent back to the host in other words.
  `select` is left as it came: by that name alone the Framework keeps a list of 13 choices or more a dropdown.
- All components of the set: a password is never drawn as its text. A field that says it is one by its
  type, `variant` or `template` reads «Задан» or «Не задан» in a cell, a phone row, a status, a fact, the title, a tile, a
  board, a calendar and a card, whatever else it names and whatever shape its value has; no row, record or menu is named
  by it, and a filter offers it only with `filter.presence: true`. It was printed where the field had a template, a filter
  control, the title's role or a value of `{value, label}`. Nor is it printed where the cell's
  renderer fails or draws nothing: in the history, on a card, on the board and in the calendar; and the calendar leaves it
  out of an event's tooltip, the list of a day and the records without a date, where it stood as its text. The window
  «Переместить» names the record by its title, label, name or id, whichever comes first and is not a password.
- `sf-view-board` 1.6.5, `sf-view` 1.57.22: a lane of no value is told to the host as `null`: in a move
  (`record.set`), «Показать ещё» (`window.lane`) and «+» (`view.create_record`), and its card holds `null`. It was the text
  "null". The next records of such a lane come to it. A lane of an empty text has working buttons. A lane of no value and a
  lane or an option "null" of the field are two lanes. A move refused gives the card back the value it had.
  The board's own events name a lane by a string, as before: "null", and "@null" where the text is taken.
- `sf-view-board` 1.6.5, `sf-view` 1.57.22: a lane of a number or of yes and no is told to the host, and held by
  its cards, in its own type: `1` and `true`, not "1" and "true". `1` and "1" answered together are two lanes.
- `sf-view` 1.57.22, `sf-view-table` 1.46.32: a filter option with an explicit `value: null` is not offered, in the
  head's window and in the table's, and the console names the field once. Its label went to the host in place of a value.
  Records without a value are the condition `empty` (of a password, `filter.presence: true`). An option with no `value` at
  all is as it was, and so is a saved filter that holds `null`. «Не задано» of a yes-or-no field stays: it goes to the host
  as `{operator: "in", values: [null]}`. A condition of `null` no longer ticks an option of the text "null".
  A `provider` of options shared by two fields, or read by the list's head and by the table, is read by each in its own
  way: the first to ask gave its rows to the other.
- `sf-view-properties` 1.47.45: a required field of a record that the host sent without the key `value` no
  longer holds the save of the other fields: whether it is empty is not known, and nothing is sent of it. An empty value is
  `null`, `""` or `[]`, and is asked for as before; so is a new field of a create. It looks as it did.
- `sf-view` 1.57.22: a list whose first answer is printed in the page opens in the kind kept for its default
  view («Канбан», «Карточки») when its port answers. It stayed a table. A kind the page names itself, by `layout` or in the
  printed query (`query.view.type`), is still the one it opens in; the kind in the answer's `echo` alone is not such a choice.
- `sf-view` 1.57.22: a record marked or taken off on a board, in the calendar or in the cards while the
  answer to the switch of the kind is on its way stays so when it comes. The marks held for it were given back over the
  person's. On the board and in the calendar a mark on a record the answer does not have is dropped: it is not counted and
  does not go to an action. Back on the table the same holds, also when its rows are given anew; its marks of other pages stay.
- `sf-view` 1.57.22: a record taken off ends «Выбраны все N» for good, in the table, the cards, the board and
  the calendar. Taken off while the answer to a switch back to the table or the cards was on its way, or in the instant after
  a page was drawn, the choice of all came back and the action went to that record too. A question of the bar still open over
  the choice sends nothing then. `sf-view-table` on its own: a row taken off ends «all N» of its bar.
- `sf-view` 1.57.22: a record taken off is not in an action the host asks to confirm. Taken off while the
  question was on its way or open, the confirmed action went to all N, or to the list named as it was pressed, with that
  record in it. Now it goes only while the same choice of all, or every marked record it names, is still chosen; taken off
  before the question comes, nothing is asked. The person is told «Действие отменено.» On the board, in the calendar, the cards and the table alike.
- `sf-view` 1.57.22: a condition the field's filter window does not have is no longer said as the one it has: «not equal to
  Yes» of a yes-or-no field read «Да», «не содержит» of an e-mail address «содержит». Where the list has no word of
  its own for it, its button has no tooltip and the name offered for a filter says the field alone. The button stays marked.
- `sf-view` 1.57.22: a condition on a password that is not «set» or «not set» (`eq`, `contains`, `in` with a text) printed
  that text in the tooltip of its button, in the name offered for a filter and in the notice of conditions left out. Only
  the field is said now.
- `sf-view-table` 1.46.32: its menus no longer give `sf-menu-context` the former `position`, which drew
  nothing and leaves the Framework after 1 February 2027. They open where they did.
- `sf-view-table` 1.46.32, the options of a filter: how their colours are drawn is read from `templateParams.badge`
  of the field, `true` a badge and `false` a circle, and a picture from `avatar` of the option, as the Framework reads them.
  `filter.optionRenderer` (`badge`, `swatch`, `avatar-checkbox` with `imageUrl` and `avatarText`) is taken from a server and a page
  until 31 January 2027 and draws the same. An option that has `avatar` without `avatar-checkbox` shows it now.
- `sf-view-table` 1.46.32, `sf-view-board` 1.6.5, `sf-view-cards` 1.7.5, `sf-view-calendar` 1.4.4, `sf-view-properties` 1.47.45: a badge a
  host gives a cell with `scheme` `info`, `success`, `warning` or `error` is told to `sf-badge` as its `status`, for the Framework
  drops these words of `scheme` in January 2027; any other colour stays the `scheme`. Where a host gives a cell's badge or an option
  both, `status` wins. The host's data is not changed.
- All components of the set: a host may write the former names in its data or the present ones, also after the
  Framework drops the former in January 2027. In one place (`view-common/present-names.js`) `type` and `dataType` are told to the
  Framework as `propertyType`, `filter.control` as the property type, `optionRenderer` as `templateParams.badge`, `scheme` and
  `swatch` of an option as `color`, `not-empty`, `startsWith`, `last-days`, `today` and the like as `not_empty`, `starts_with`,
  `last_days` and a period by its name, and a status word of a badge as its `status`. The host's data is not changed, and it is
  answered in its own words, by `filter.operators` as before.
- `sf-view-properties` 1.47.45, a group drawn by `sf-form`: a record read again under the open edit, after a conflict
  too, shows its values in the fields nobody typed, as the card's own fields do. They stood with the former values, another
  person's unseen. What was typed stays, a text not left yet too, and what was marked as wrong is marked still.
- `sf-view-cards` 1.7.5, `sf-view-flow` 1.5.8, `sf-view-properties` 1.47.45: the glyph of a card without a picture, the arrow and the
  state of a flow, the pen of a field and the arrow over the fields put aside keep their size when the old icon scale goes in
  January 2027. No step of the new one draws it, so it is given by `--sf-icon-glyph-size` from the system's token.
- `sf-view-cards` 1.7.5: the menu of a card offers of the page's bulk actions only those its record allows (`actions`), as
  the table does in a row. It offered them all, and one the record does not allow was refused after the press. «Открыть» and
  «Выбрать» stay; a record that sends no `actions` is offered all, as before.
- `sf-view` 1.57.22, `sf-view-table` 1.46.32: «Сбросить» of an empty list goes with the state it stands in, and the
  focus on it fell to the page. It goes to «Фильтр», under the list's head once the list is read, or to the search where
  there is no filter. A focus the person moved meanwhile is left alone.
- `sf-view-properties` 1.47.45, a group drawn by `sf-form`:
  - Left for another section or the history and come back to, it says again what is wrong at the fields that said it: the reason
    was gone until «Сохранить». An empty required field that was not marked is not, and the focus stays.
  - After the history, or where the sections turn from tabs to a column, the form had the values of the record in place of what
    was typed, and «Сохранить» dropped the entries. It has what was typed.
- `sf-view-properties` 1.47.45, a date, a date with a time and a time the field did not take («31.12»): left for
  another section, the history or another width and come back to, the typed text is in the field again, with the field's own
  words, and «Сохранить» is held as before the leaving. Only the words were left, under the former date. In a group drawn by
  `sf-form` as well. A date that fits by now is taken.
- `sf-view-properties` 1.47.45:
  - A right value the page gives to a field on screen takes its mistake away once the control has it; the mark stayed until Save.
  - Closing pressed while a save is on its way: a date refused after it, of which only the words under the field are left, keeps
    the card open as any later entry does.
  - The group asked for with a save the host asks to confirm is forgotten when the person goes on typing or asks for another
    instead of confirming. It opened after some later save.
- `sf-view` 1.57.22 and `sf-view-table` 1.46.32:
  - Rows named by `value` alone have a yes/no box each; they shared one, and a box could show the state of another row.
  - A filter saved with the text of a number (`"1"`) ticks the option of the number; unticking takes it out.
  - «Not equal» over a list reads «none of» and is applied again as it was; it read «any of», and Apply turned it over or dropped it.
  - A tick in a list of the table's filter window changes the values of the condition and not its sense: «none of» became
    «any of» with the first tick. A condition of one value (`neq`, `value`) shows its option ticked and grows with the next.
  - A field unticked in the filter window loses its condition when a view is chosen from the window too; it went on unseen and
    into the saved view. A view the host refuses to open changes nothing.
  - A marked record another person deleted is no longer counted once every page was read without it; an action on the
    marked rows was refused because of it.
- `sf-view-properties` 1.47.45: what is half typed is no longer lost without a word.
  - The sections turning from a column to tabs, to the rail or to a list by the width of the window or an attribute, and rare
    fields hidden by the page, draw the fields anew: a whole text is an entry first, a refused one leaves its words under the field.
  - Typed into a field its condition hides, a text stays after a save of a card in `mode="edit"`, unsent, and is there when the
    field is back. A text that is no value yet holds no save while its field is hidden, off or read only. Where only such a text
    is left, «Сохранить» of the question before leaving or before another group goes on; it sent nothing and stayed.
  - `unsavedFields`, read by a page that leaves by itself (the browser's Back, `open-full`), counts a text the field did not take
    or that is not left yet. Reading it marks nothing.
- `sf-view-properties` 1.47.45: the host's question before a save (`confirm_required`) is about the save it was
  asked over. A page that turned the card to a new record meanwhile got a second record: the confirmed save of a group went
  out as `record.create`. The question is not asked there now and nothing is sent; what was typed stays, and back in the edit
  the question stands again.
- `sf-view-properties` 1.47.45: a date field that was empty and held a refused text, hidden by a date typed
  beside it (`when.visible`), keeps no empty entry: with that date taken back it shows the date the host wrote, and the next
  save does not empty it.
- `sf-view-properties` 1.47.45: in a card without a panel «Отмена» is pressed while a create is on its way,
  and another record is typed: the late answer of the first leaves it also where the value typed is the same as before, or
  is still a text in its field. The card turned to the record made and what was typed was lost.
- `sf-view-table` 1.46.32: a column held by the mouse, its edge or its heading, while the page puts another
  list under the view (`setHostPort`) is let go of with the list before. Dropped once the new list was on screen it was saved
  in the columns the host of the new list keeps.
- `sf-view` 1.57.22: the message on a condition left out goes from the page with its list; an element
  moved in the page keeps it.
- `sf-view` 1.57.22: in the list's head a filter field whose options are at an address
  (`filter.optionsSource`, type `endpoint`) opens its window with them, 50 a page, with the retry after a refusal; it
  opened empty. The request is the one of the table's filter. The search is there once the host has answered
  `searchable: true`. Pressed before the field renderers are loaded, a field's window says «Загрузка данных», not nothing,
  and fills when they come; where they do not, it says so, and the next press asks for them again. A kept condition of one value («equals», «not equal») is ticked in the window as
  any of or none of; «Apply» with nothing changed sends nothing, and another single value goes in the kept form.
- `sf-view` 1.57.22: the tooltip of such a field's button and the name offered for a filter say the names
  the address gives («любой из Ромашка»), not the values («любой из 42»). They are asked for once, when the condition is
  first shown, and again when the window opens or the page's language changes. Until the answer, and after a refusal, the
  button has the count alone. A value the answer does not name is «недоступно» (`head-unavailable`). A host with such
  fields gets one request more for each condition shown after a load.
- `sf-view-table` 1.46.32: over `optionsSource` with `searchable: true` the filter's window shows what the
  host has found as it came. It was sifted once more by the name: «Пчёлка» found by «пчелка», or a client found by the
  phone, was hidden. Until the answer to a new word the options before stay under the loading line; a refusal is shown in
  their place, with the retry. Opened again, the window has the whole list. Options written in the field and a host that
  does not search are as they were.
- `sf-view` 1.57.22, `sf-view-table` 1.46.32: a condition the host left out and named in `echo.filters_rejected` is taken
  off the list and named to the person: «Фильтр «Срок: за последние 7 дней» не применён. Показаны записи без него.», or
  in the `message` of the host's answer where it has one. So after a reload, Back and a page printed with the condition.
  Until now the field stayed in colour over every record. A host whose
  `filter.operators` of a field names `today`, `week`, `month` and not `period` is sent those for today, this week and
  this month; one that names `eq` and not `in` is sent «yes» or «no» as `eq`. The other periods are still offered for
  such a field; chosen, they are named as not applied. «Not set» is saved with a filter. The chip of a date in the table
  says its condition, and `sf-view-table-filter-change` carries `context` `{timeZone, weekStart}`.
- `sf-view` 1.57.22: that message stands until the person closes it or changes what is asked: the filter, the search, the
  order, the page, the view. A read of the list's own leaves it: the kept view opened on load, the read after a write or
  after `view.open`, the port's answer over a printed one.
- `sf-view` 1.57.22: `{operator: "today" | "week" | "month"}` set by a page or kept in a saved filter now goes as
  `{operator: "period", value: "today" | "this-week" | "this-month"}` to a host that lists no `filter.operators` for the
  field; it went as it was. Such a host lists its operators, or takes `period`.
- `sf-view` 1.57.22: the tooltip of a field's button is said again when the page's language comes; after a reload it stayed
  English («this week», «no or not set»). The name offered for a filter says «Не задано», «Да» and «Нет» and never a
  condition's name in the query («period this-week»).
- `sf-view-table` 1.46.28: a list replaced by one that keeps no columns while a column's edge is
  dragged gets nothing of the old list's columns with the drop.
- `sf-view` 1.57.15: the same for a host that answers a save with «applied» alone: the other
  window's columns, found by the read before the next save, are drawn and stay. No request more,
  and the person is told when they were.
- `sf-view` 1.57.14 and `sf-view-table` 1.46.27: one list in two windows. A save of the columns
  that meets a conflict naming the host's layer (`data.column_settings`) shows that layer with
  what this person changed and has not saved over it: a width, visibility and pinning by the
  column, the order as one. The next change is saved over it; before, it took the other window's
  widths away. A conflict without `column_settings` is as it was. Nothing for a host to change.
- `sf-view-table` 1.46.26: a status, a plain text and the first of several values that their cell cuts with «…» say
  their whole text when the pointer is over them, as a name did: up to 80 letters in the table's tooltip, longer ones, a name
  too, in a title, for the tooltip holds two lines. One hint, never two.
- `sf-view-table` 1.46.30: with `inline-edit` on, the fields the shown columns are edited with are fetched once the rows are
  painted and the page is idle, so the window at a cell opens with its field in it. Only for columns a row here lets the
  person write; a list that is only read fetches nothing. Nothing for a host to change.
- `sf-view` 1.57.16: the same as the next line, for the list: the windows of its questions and the fields of its filter are
  named among what it needs, each fetched when first drawn, as before.
- `sf-view-table` 1.46.29, `sf-view-flow` 1.5.8, `sf-view-board` 1.6.5, `sf-view-cards` 1.7.5, `sf-view-calendar` 1.4.4: what
  the shared field code draws is named in `relations`, `composition.uses` and the set's passport: in the table the list of
  checks, the number with steps, the filter's window and the meter and scale of a cell; in the block a lookup and the meter;
  on the board, the cards and the calendar a file, a colour and the meter. A host that copies the files these lists name gets
  them all; each is fetched when first drawn, as before.
- `sf-view-properties` 1.47.45: the parts the shared field code draws are named among what the card needs: the number with steps, the image, the formatted text, the menus and the reason window. They are fetched when first drawn, as before, so the first show loads nothing more.
- `sf-view-properties` 1.47.44: a word given to the card as a property (`card.saveText`) has its setter from the first, as before 1.47.40, not from the first card built.
- `sf-view-properties` 1.47.43: an answer that comes while a person types in a search or a new name in the card leaves the cursor there; it was taken out and given back.
- `sf-view-properties` 1.47.42: a save the page asks for (`save-group`, a hot key of its own) while a person types in a field: a whole text goes with the save, one the field does not take keeps the edit open and the field says why. The edit closed and the text was lost.
- `sf-view-properties` 1.47.41: a text typed while «Сохранить» waits for a file on its way stays in its field after the answer, and the edit stays open. It was lost without a word. A refused save leaves the person in the field they type in.
- `sf-view-properties` 1.47.40: the words a page may give the card by attribute are named once instead of in four places. The same
  attributes, defaults and words.
- `sf-view-properties` 1.47.39: an answer that closes a field a text is half typed in draws it with the record's value at
  once; its first drawing showed the value from before the answer.
- `sf-view-properties` 1.47.38: a field of rows with two refused cells: the first put back to what it held, the answer to the
  next save leaves the text of the second.
- `sf-view-properties` 1.47.37: with a host that reads by group, a text typed while the group is read again after a conflict
  stays in its field. The value read took its place without a word.
- `sf-view-properties` 1.47.36: the answer to a save no longer takes the focus out of the field a person types in and gives it
  back. A number with steppers selected its text on that, and the next digit took its place: 2 was saved for 12. A
  refusal does not take the person out of that field either.
- `sf-view-properties` 1.47.35: the bundle no longer carries its own copy of the Framework's glyph list, of the words the
  glyphs are searched by, and of the clipboard: core publishes all three.
- `sf-view-properties` 1.47.34: the answer to a save says no mistake under the field a person is typing in: it is said
  when the field is left or Save is pressed. A half typed text still keeps the edit open.
- `sf-view-properties` 1.47.33: the record is its collection and its number together in everything asked for it. After
  `collection` or `record-id` changes, a late page of the history, a late neighbour, a late answer to a view write, a
  history not offered and the values a create was sent are no longer taken for the next record. A `collection` written
  for the first time while there is no record yet (its first read on the way, or failed) reads the record in it. That
  `collection` written alone reads the record at all is of 1.47.13; in 1.29.1 the old values were saved into the new one.

## 1.30.1 — 2026-12-30

Over view 1.30.0 (`release/view-1.30.0`, tag view-569f5f6306b0), the same SIMAI Framework pair
`ui-1528362d8563` (ui-source `b11f57eed`): `sf-view` 1.57.17 and `sf-view-table` 1.46.31, the other
components as they were. No port change. Evidence: ui-control
`control/evidence/2026-12-30-view-1.30.1-release`.

Checked in Chromium, WebKit and Firefox over the pair `ui-788a14cf6965` (GB41): the choice of
rows, the owner's remarks and the first paint. Of the 180 browser probes 134 have not passed on this
build at the release: 133 not run, green on 1.30.0, and one red for a console line of WebKit at 390
that 1.30.0 has too. They are run on 30.12 from 20:00; a new fault found there is told here.

**An action over marked rows could go to records nobody had chosen. Take this version in place of
1.30.0.** The text of 1.30.0 does not name the fault. With every row of a page marked:

- another page or another order, one mark taken off, an action: 1.30.0 sent 39 records in the test,
  19 of them never chosen. New in 1.30.0; 1.29.1 sent nothing there;
- another filter or search, an action: 20 new rows nobody had chosen. In 1.29.1 as well.

And with all of a filter or a search chosen, the filter cleared: 150 became 450. In 1.29.1 as well.
All three are repaired here.

### What a host must know before it updates

- Nothing to change. A person sees one thing anew: where the number of records has changed since all
  were chosen, the first press shows the new number and sends nothing, the next one sends.
- What a host must know of 1.30.0 stands, for one that comes from 1.29.1 or earlier.

### Known behaviour

- **Marks and a return to a table, a board or a calendar, as in 1.29.1.** After another kind of the
  list and back, with the same rows, a mark made anew in a table the page wrote itself may show and
  not be counted: 3 are marked, the bar says 2, and the action goes to the 2. On a board or a
  calendar the marks from before may come back when the list is read again; they are seen, and the
  action goes to them. The repair is for the next round.
- **A table, a board or a calendar the page put into the list itself**, left with marks, the filter
  changed in another kind, and back: the former marks may stay, and an action goes to them. Since
  1.30.0; 1.29.1 kept the marks and sent nothing. On a board or a calendar they can be of records
  the new filter hides: the bar says 2, no box or only one is on, and the action goes to records
  not on the screen; on a board that is also the move to another lane. The repair is for the next round.
- **For both: back on such a list press the cross in the bar, then mark anew.** It clears a table, a
  board and a calendar, and what is marked after it counts and goes, all of it. Check the bar and the
  rows before a delete.
- A page calls `openView()` while the view on screen has no name, or a list with no head opens its
  kept view on load, and rows are marked before the answer: the marks go over to the new view, «all»
  too when both have the same number of records. The repair is for the next round.
- Where the default view is not the first of the list, the first press of a kind asks the host for
  the first one. Not new.
- The mark of a record deleted on a page not shown stays when as many records came as went.
- The rest of the known behaviour of 1.30.0 stays: digits lost in a stepper across the answer of a
  save, the words about a half-typed date while typing, an old value for a moment in a field the
  answer locks, the last column at 320 px with its badges folded.

### Changes by component

- `sf-view-table` 1.46.31: a page marked whole does not mark the rows drawn after it. With another filter or search
  they came marked and an action went to them; on another page or in another order they were drawn marked and joined
  the choice as soon as one box was touched. A mark is of its record.
- `sf-view` 1.57.17: another filter, saved filter, search or view leaves nothing marked: not «Выбраны все N», not a
  page, not a row; nor does it come back with the filter before. All 150 of a filter became all 450 when it was
  cleared. Another page, another order and «Показать ещё» keep the marks on their records; with all chosen the rows
  that come are marked. An action over all is sent with the query and the number it was chosen with.
  What is marked over the old rows while another query or view is on its way goes too. After a group action that made
  the list shorter the marks of the pages not shown go, those of the rows shown stay: nothing says which of the others
  are there still. Until now they stood until the pages were read again. So where the host gives no number.
- With all chosen and another number of records since (records came or went), nothing is sent: the new number is shown,
  and the next press sends it. The action went with the new number at once.
- With all chosen, a row or a whole page taken off is not all any more, on any page. The box of page 2 taken off, or the
  one row of a last page, left «all» standing, and the action went to all.
- The marks of the board and of the calendar go with the filter too: they outlived it.

## 1.30.0 — 2026-12-30

Over view 1.29.1 (`release/view-1.29.1`, tag view-24e6695ce876), the same SIMAI Framework
pair `ui-1528362d8563` (ui-source `b11f57eed`). `sf-view` 1.57.13, `sf-view-table` 1.46.24,
`sf-view-properties` 1.47.32, `sf-view-flow` 1.5.7, `sf-view-cards` 1.7.4, `sf-view-board`
1.6.4, `sf-view-calendar` 1.4.3. Accepts `simai.dataview-port` 1.20.0 ahead of the pair that
carries it (`contracts/ports/simai.dataview-port-1.20.0.md`). The build was checked in
Chromium, WebKit and Firefox over the pair `ui-788a14cf6965` (GB41). Evidence: acceptance
ui-control `control/evidence/2026-12-30-view-5a63fa8e-build`; release
`control/evidence/2026-12-30-view-1.30.0-release`.

In short: a filter is reset without losing the columns; an action for all goes to what the
search found; what is typed while a save is on its way stays; a card or a list turned to
another record or collection no longer writes into the new one what was meant for the old;
columns keep their widths and show their badges again when the room comes back; the filter on
a phone is a bottom sheet.

### What a host must know before it updates

- **«Для всех (N)» under a search needs `simai.dataview-port` 1.20.0.** Such a host reads
  `search` in `bulk.apply_under_filter` and counts with it. Declare the edition only when it
  does: a host that declares it and ignores `search` acts on records the person does not see.
  To a host of an earlier edition the action is not offered and not sent while there is a
  search; a page that adds the search itself loses it too until it declares 1.20.0.
- **A host that opens the record itself has to answer `record.open` with `applied`.** With
  `refused` or `unavailable` the person now reads «Запись недоступна», though the record is
  open (`sf-view-properties` 1.47.3).
- **Another list under the same view is told by its name**: `collection`, or `port-owner`,
  `port-record` and `port-group`, and then `setHostPort`. The marks, the open windows and what
  was not saved of the list before are dropped. A page that names none and gives another host
  object is taken to show another list. Until the new list has answered, `openView` of a view
  the list before had too is refused (`list-loading`).
- **`collection` written alone is another record of the card**, also with the same `record-id`.
- **A column whose width the host declares is counted at that width.** The other columns of
  such a list may stand narrower than before, and show fewer badges and more in «+N».
- `applyQueryResult` answers `{outcome: "applied"}` or `{outcome: "refused", reason:
  "stale"}`, as before; the reference said a boolean.
- The class `sf-view-footer-size-menu` is gone.

### Known behaviour

- **All of a filter or a search are chosen, then the filter or the search is cleared: the
  choice becomes all records of the list, and an action goes to them**, 150 become 450. The
  bar says the new number; its words for a screen reader still say the old one. Not new: in
  1.29.1 the bar itself went on saying the old number. Check the number before a delete. The
  repair is first in the next round.
- A number field with − and + (`variant: 'stepper'`) typed in across the answer of a save
  can lose digits: 2 instead of 12. The repair is for the next round.
- The words about a half-typed date may come while the person is still typing, when the
  answer of a save arrives at that moment.
- New: a field the answer of a save makes read only may show its old value for a moment.
- With a host that reads by group, a text typed while a group is read again after a conflict
  is lost without a word, as before.
- Two wrong cells in one field of rows, the first put right, then a second answer: the text
  of the second may be lost. Rare.
- Beside a column narrowed by its declared width, where the room is short, the last column
  stands at 320 px and folds its badges into «+N».
- The known behaviour listed under 1.29.1 stays, but for what the changes below name as
  repaired.

### Changes by component

- `sf-view` 1.57.2: a new host object for the same list keeps what is marked and open. The list
  is told by `collection`, or by `port-owner`, `port-record` and `port-group`; a page that names
  none and gives another object is taken to show another list.
- `sf-view-flow` 1.5.2: an answer that comes late to the block before another `block-id` is not
  taken for the answer to this one, as long as nothing was sent here yet.
- `sf-view-table` 1.46.24, `sf-view` 1.57.13, `sf-view-properties` 1.47.27, `sf-view-flow` 1.5.7: a press on the words of a field
  in the filter sheet of a list with row marks and no saved views sets that field. It marked rows of the list instead,
  the first field all of them, and the marks stayed after the sheet was closed. Every control of a window, of the head's
  windows, of the bulk row and of a field of the card has an id of its own now, not the Framework's number by its place on the page;
  the box of a row is named by its row, so a row put in above does not take the id of another.
- `sf-view` 1.57.12: a person who reads on by key after «Очистить», while the list is read, does not find the
  focus on the filter's button later.
- `sf-view` 1.57.11: after a filter refused and «Очистить» on a phone the focus goes back to the filter's button
  also where the button can take it only after the head has been drawn.
- `sf-view-flow` 1.5.6: a wrong entry of a field its condition hides holds no Send.
- `sf-view-flow` 1.5.5: a field shown again with a mistake its control reported says it, as in the card.
- `sf-view-properties` 1.47.32: what is typed into a field while a save is on its way stays in it, half typed or
  refused too, when the answer brings another value of the field. The new value took the place of the text (in 1.29.1
  too, with the edit shut) and the words of the lost text stood under it. An entry is compared with the new value from
  then on; a field not touched since the press takes the answer.
- `sf-view-properties` 1.47.31: a text refused while a save was on its way (a date that is no day) is no change. It was carried over the answer with the value the field had before it, and the next save wrote that value over what the host had just stored. The edit stays open with the words, the field shows what the record holds, and a real change made meanwhile still goes with the next save.
- `sf-view-properties` 1.47.30: a mistake kept at its field goes when the value is put right: typed into a field that has not
  finished drawing itself, or given by the page while the section is closed. The words of a date the field did not take
  outlive the answer of a save sent before them, the edit stays open with them, and they stand under a field its condition hid
  and showed again.
- `sf-view-properties` 1.47.29: a date the field did not take (past its limit, half typed), another section and back: the
  field has its former day, and the words that said why stay under it till it is changed, saved or cancelled. They hold no save.
  The words were gone (since 1.47.19, in no release).
- `sf-view-properties` 1.47.28: a value past its limit, or of a wrong form, says why again when the field is come back to:
  another section, the list of sections, the history, the rare fields, one section instead of the feed, another width.
  The save was held and the field stood without a mark (since 1.47.19, in no release).
- `sf-view-properties` 1.47.27: the ticks of a long choice in the card have ids of their own, as above.
- `sf-view-properties` 1.47.26: a card without a collection, named by the page on hearing of the record just made, goes on as that record: no second one is made and nothing typed is lost (a fault of 1.47.22, not released).
- `sf-view-properties` 1.47.25: a date half typed is not dropped without a word when the person goes back to the list of sections, opens the history, reads one section instead of the feed, turns the phone or hides the rare fields: the save is held and names the field. The record went without it (in 1.29.1 too).
- `sf-view-properties` 1.47.24: a phone half typed and then hidden by its condition does not hold the save: such a field is not sent. Shown again, it holds it and says why; in another section it goes on holding it and is named.
- `sf-view-properties` 1.47.23: a phone half typed, another section and back: the field says why the save is held, until the number is whole. So do a part of a compound field and a cell of a row.
- `sf-view-properties` 1.47.22: a page that turns the card inside the created event is not turned back: the card reads the record the page chose and not the one just made. A page that writes the number of the new record itself goes on as before.
- `sf-view-properties` 1.47.21: a date half typed in a row of positions stays when another row is moved or taken out.
- `sf-view-properties` 1.47.20: a wrong cell of a positions field holds the save after a row is added, moved or taken
  out, and its message goes with its row; the wrong value could be sent (in 1.29.1 too).
- `sf-view-properties` 1.47.19: a date half typed stays under its own label when a condition hides or shows a field
  above it, and a row of positions moved or removed leaves nothing half typed in the next row.
- `sf-view-flow` 1.5.4: a date half typed stays under its own label when the fields of the question change, or a
  condition shows another one above.
- `sf-view-properties` 1.47.18: a name typed for a field or a section while the card is arranged is not written
  into the arrangement of another collection the page turned the card to meanwhile.
- `sf-view-properties` 1.47.17: a record just made, where the host answers `record.create` with its number
  alone, shows what was sent until the record is read, also when that read fails; until then every
  value stood as «не заполнено» (in 1.29.1 too). What the host gives at the read replaces it.
- `sf-view-properties` 1.47.16: who types on while a record is being made stays in the field, with the caret,
  when the host answers; the focus was lost and the field drawn anew (in 1.29.1 the form closed).
- `sf-view-table` 1.46.23: a condition typed in the filter window and not applied is gone once the window is
  closed by a press outside or Escape, or goes with its table; it could stand there again when the window was next opened.
- `sf-view-table` 1.46.22: «Фильтр» of a list without the view's own head opens on a phone; it opened nothing
  since 1.46.14. Where `sf-drawer` does not come, the window at the button opens instead of the sheet.
- `sf-view` 1.57.10, `sf-view-table` 1.46.21: what was typed for one list is not asked of the next: a search
  still waiting for its pause when the group changed, and a condition left unapplied in the table's own
  filter window.
- `sf-view-flow` 1.5.3: a field of the question before writes nothing into the next one. In Chrome the text
  typed in a field that still had the focus became the answer to the new `block-id` (in 1.29.1 in any browser).
- `sf-view` 1.57.9: the focus given back after a change of the filter is not lost where another list has
  just answered: on a phone, after a filter refused and «Очистить», it stayed on the page.
- `sf-view` 1.57.8: the focus is not given back to the filter while another window of the head is open,
  nor after the list was taken off the page.
- `sf-view-table` 1.46.20: a column whose width the host declared is counted at that width, in px, rem
  or em, not at its content's. A narrow one made the table wider than its columns together, and every
  column stood wider than its content, a long text over its cap; one declared in rem also took room
  from the others where they had to give way. Where the room is short, the last column of such a list
  no longer holds what the narrow one gave up: it is at the widest a column grows by itself, and may
  show fewer badges and more in «+N».
- `sf-view` 1.57.7: after a press that changes the filter in the list head the focus returns to the
  button of that field, or to «Фильтр» where the field is gone, once the list has been read. It was
  lost to the page. A focus that stands elsewhere is left.
- `sf-view` 1.57.6, `sf-view-table` 1.46.19, `sf-view-board` 1.6.4: a new list that refuses the
  query, or could not be read, leaves the search and the filters open, so the person can change
  them; the views and the saves stay shut until it answers. A board, cards or a table put aside
  while the new list loaded are open again with it. An `inert` a page wrote itself is left alone.
- `sf-view` 1.57.5, `sf-view-table` 1.46.18, `sf-view-board` 1.6.3: until another list has answered,
  the rows, the saved filters and the views of the one before take no press, and nothing that names
  them is sent; what was opened over them meanwhile closes with the answer. After a failed read
  «Повторить» reads the new list, and the ban goes with its first answer. A `collection` written
  after the port was given is the list's first name, not another list.
- `sf-view` 1.57.4: a change of the columns not saved yet is never sent to the host of another
  list set by `setHostPort` alone; the person is told that it was not saved. A new host object for
  the same list keeps the change and saves it.
- `sf-view` 1.57.3, `sf-view-table` 1.46.17, `sf-view-board` 1.6.2, `sf-view-calendar` 1.4.3:
  another list under the view closes the windows where a filter or a view is named, and a row, a
  card or an event held at that moment moves nowhere.
- `sf-view-properties` 1.47.15: while the next record is on its way, a page that makes, renames
  or deletes a view no longer leaves the card loading for good, and after a view the host
  refused the record is read again. A record just made, whose create was answered with its
  number alone, takes what is typed until it is read. «Сохранить» and «Сохранить для всех» of
  the arranging bar are off until the record is here; they looked live and did nothing.
- `sf-view-properties` 1.47.14: what a control holds that is no entry yet (a comma, a currency
  chosen before its amount, a wrong cell of rows) no longer stands in the next record, nor
  after Cancel. «Сохранить изменения?» is asked at the foot where the edited group is not on
  screen; it stood nowhere. Asked over an entry made during a save and taken back, the asked
  group opens. «⋯» no longer stands where it would open an empty menu.
- `sf-view-flow` 1.5.1: **a wrong answer**: another `block-id` is another question, and what the
  person had typed for the one before was sent as the answer to it. The typed text, the errors
  and the values sent go with the block they were for; a `block-id` given for the first time
  keeps them.
- `sf-view` 1.57.1, `sf-view-table` 1.46.16, `sf-view-cards` 1.7.4, `sf-view-board` 1.6.1,
  `sf-view-calendar` 1.4.2: **wrong records**: the list under the view became another one
  (`port-owner`, `port-record`, `port-group`, or another port through `setHostPort`), and what
  was meant for its records went to the records of the new one with the same numbers. Now the
  marks go, the open cell, the menus, the confirm and move windows close, and nothing of them
  is sent. A press on an old row while the new list is on its way asks nothing. The same list
  read anew keeps them all. A host that gives a new port object for the same list drops the
  marks: set the same object, or do not set it again.
- `sf-view` 1.57.0: **wrong records**: under a search «Для всех (N)» sent the filters without the
  search. The host answered with the number of the whole list, and the next press acted on all
  of it. The search now goes along, `search` in `bulk.apply_under_filter`, to a host that
  declares `simai.dataview-port` 1.20.0 (a draft, `contracts/ports/`). To a host of an earlier
  edition the action is not offered and not sent while there is a search. A page that adds the
  search itself has to declare 1.20.0, or its people lose the action under a search. A number
  of the query before is not taken for the one on screen: it is counted again and shown first.
- `sf-view` 1.56.10: an event of the calendar the host did not move could show a machine
  code of one word (`forbidden`); now the calendar's words for it, else «Сюда нельзя».
- `sf-view` 1.56.9: after an action over all under the filter that took only some of the rows,
  the marks of rows still there stay (C441). They went when as many rows were gone as were
  marked and not shown, though the gone were others. The marks of the gone go once the whole
  list is on the page. A revision given through `updateRecord()` is kept for an action over
  the marks from another page.
- `sf-view` 1.56.8:
  - A group action over marked records of more than one page goes to the host with all of
    them, each with the revision the browser last saw. The bar counted them, and the view
    refused the action itself, without asking the host: «Это действие недоступно для
    выбранной записи.» A record changed since is the host's conflict, and the bar names the records of other pages by title.
  - Where only some of the marked rows left the list, their marks go once the pages read
    tell which they were; until then all are counted, for the number does not say which.
  - «Выбраны все N» follows the number of the list after such an action.
- `sf-view` 1.56.7: a saved view or filter changed elsewhere once more after the notice is
  told of again, by its contents, where the host keeps no revisions or its conflict named
  none; the next press wrote over it without a word. A saved filter whose conflict named no
  revision could not be saved at all: the lists are asked for after it, and it can.
- `sf-view` 1.56.6:
  - «Выбраны все 22» stands over all under the filter also where the page gives its own
    word for the count (`selected-label`): «Отмечено: 20» stood there, the number of the
    page's rows. The word goes on saying how many rows are marked.
  - Rows an action took out of the list are no longer marked: after the archive of all
    the bar stood over an empty list with «Отмечено: 0» and its button. The marks of rows
    still in the list are kept (C441).
  - «Готово: N» of an action over all is the number confirmed, not the number left.
- `sf-view` 1.56.5: a saved view stays saved after a reload of the page. «Сохранить» and
  «Сбросить изменения» showed again, and the first press met a conflict with the person's
  own save (in 1.29.1 too, for a view's filter fields and its kind). Nothing was lost, and
  saved filters were not touched. The same after «Показать ещё», and a reload opens the
  page the list began at. A conflict not settled before a reload is said once more after
  it, so a change made since is not written over in silence. Escape in a saved filter's
  menu keeps the focus at its button when the filter window was drawn anew meanwhile.
- `sf-view` 1.56.4:
  - A group action answered `applied` with the host's own `message` is said once, in those
    words: the bar no longer adds «Готово: N», whose number was that of the marked rows even
    when the host did some of them. The page says the words from `sf-view-answer`, the view
    itself those of `message_status: "warning"`. Without a message all is as before.
- `sf-view` 1.56.3:
  - A node found by a search over a tree is moved from its row: «Переместить…» has its own
    words there and goes as `node.move`; it went as `record.mutate` and was refused. Rows
    of such a search are not reordered by hand.
  - An order or a page size pressed in the open view is a change of it: «Сохранить» writes
    it, «Сбросить изменения» brings back what was. Conditions and the search are not (C414).
  - A view written over keeps the roles, layout and query fields the host holds of it; a
    personal save emptied its roles.
  - A personal view whose filter fields or kind changed can be saved, at every width.
  - What was changed and not saved in one view no longer goes over to a view opened by a
    page or by the table's picker.
  - «Сбросить» of the columns that meets a conflict keeps a change made right after it, and
    does not empty another view opened meanwhile.
  - A view picked while a change of the columns waits for the save before it: the list is
    loading until the host answers or the connection breaks. The head named the new view
    over the old one's columns.
  - Two changes of the columns in a row are both saved under a host that answers a save
    with «applied» alone and names no columns in a conflict; the second was refused and
    gone after a reload (since 1.56.2). The list is read before the next save, for its
    `column_settings` only. Columns other than those saved are another tab's: a conflict,
    as before. A host that answers with `column_settings` is not read again; a read that
    fails does not stop the save.
  - Columns that were not saved are told of as «Столбцы не сохранены.», not «Действие
    недоступно.»
  - The menu of the page sizes opens through `SF.menu.open`, so it stays beside its button
    on a phone from SIMAI Framework GB42 on, where a button's own menu is a bottom sheet
    (C495). Its class `sf-view-footer-size-menu` is gone with the element that carried it.
- `sf-view-calendar` 1.4.1: a move the host answers with the reason `cancelled` and no
  `message` puts the event back without an error; a screen reader hears «Перенос отменён».
- `sf-view-table` 1.46.15: «Сбросить» in «Фильтр» leaves the person's columns alone. Before this
  version it wiped them: which were hidden, their order, widths and pins, in the browser and on
  a host that keeps them. It resets the filter, as the list with `head="list"` does: the fields
  are unticked, or those of the open saved view ticked, and «Применить» takes the conditions
  off. In the window of one field it takes the condition off and closes. A field unticked in
  «Фильтр» takes its condition along; the list stayed filtered with nothing to show it. Another
  saved view chosen in the same window opens with all its own fields and conditions. After
  «Сбросить фильтры» in an empty list a new filter works; it was lost until the page was
  loaded anew. A page that calls `requestColumnSettingsReset()` gets what it got.
- `sf-view-table` 1.46.14: a list on a phone without the view's own head opens «Фильтр», and the
  window of one field, as the bottom sheet that head opens: a heading, the close, the buttons at
  the foot. It was a window over the whole screen with no heading, and its close lay under it.
  A list drawn wide by `layout="list"` opens the window at its button, as a table does. A table
  is as it was. In a table cell the first of several values, wider than the cell by itself, ends
  in an ellipsis; it was cut at both ends. Folding into «+N» lays the page out twice, not once
  for each value folded. The two buttons of a view renamed in its row of the filter window have
  names for a screen reader, «Отмена: …» and «Сохранить: …».
- `sf-view-table` 1.46.13: words only. The reference says what `applyQueryResult` answers,
  `{outcome: "applied"}` or `{outcome: "refused", reason: "stale"}`; it said a boolean. A host
  that reads the answer as true or false takes a refusal for an applied answer.
- `sf-view-table` 1.46.12: with a width kept for every column and room to spare, a drag of
  one edge moved the columns beside it, for the room was shared by all of them. The last
  data column takes it now and is never narrower than its kept width, which is not written
  over; the others stand on theirs. Dragged itself, before a host's column of actions, it
  gives the room to the one before it, until the page is loaded anew. One with `maxWidth`
  is passed over.
- `sf-view-table` 1.46.11: the widths a person kept are the same on every opening of the
  page. They came out by what came first, the rows, the host's `column_settings` or the
  font: in 1.29.1 the least width of the table was counted from the content of the columns
  and not from the widths kept (repaired in 1.46.9), and where every column has a width
  the system columns were counted with their share of the spare room. A list whose room
  alone changes is measured as one opened in that room. A head or a cell drawn anew under
  its own open menu, column window or editor gets the focus back.
- `sf-view-table` 1.46.10: a column of several values (badges, tags) that was narrow once,
  in a small window or beside a docked panel, folded values into «+N» and stayed that
  narrow when the room came back: its content was measured with the values still shown.
  It is measured with all of them. A value wider than the room left in its cell is folded
  whole, as before.
- `sf-view-table` 1.46.9: after `port-owner`, `port-record` or `port-group` changed to a
  list whose host names no columns, the browser keeps them again. A column widened by its
  edge leaves the others as wide as they were: a name could lose a fraction of a pixel and
  go onto two lines. The last column gives it the spare room, so nothing scrolls sideways
  while there is any, and no width is kept for it. Widths kept before stay as they are.
  The menu of a column's head opens through `SF.menu.open` too; at a right click it stays
  the table's own, at the point. A head drawn anew while its menu is open gets the choice
  and the focus.
- `sf-view-properties` 1.47.13: **wrong data**: the page turned the card to another record, and
  until the answer the fields of the record before stood there live, under the new `record-id`.
  What was typed or edited in them was saved in the new record, and «Удалить» pressed there
  deleted it; so did the question «Удалить запись?» left open over the turn. Until the record
  asked for is read, the card now shows the one before and writes nothing, and the question
  closes. `collection` written alone, with the same `record-id`, is another record: the card
  read nothing and saved the entries of the old one into it. 1.29.1 has both.
- `sf-view-properties` 1.47.12: **wrong data**: a field drawn before the page turned the card to
  another record could say its value once more as it left the page, or later (a file chosen in the
  system's window), and the value became an unsaved entry of that record. With a group edited, the
  next view chosen asked about an entry nobody made. The same for a card taken off the page, given
  another `record-id` and put back. A list's own card asks first, as before.
- `sf-view-properties` 1.47.11: a group saved while its file is on its way goes out as `group.save`
  though the page turns the card to `create` or `edit` meanwhile; it went out as `record.create`,
  a second record. The reason typed for a save goes with it, and what was entered elsewhere in
  the form stays.
- `sf-view-properties` 1.47.10: closing, another group, another view and «Настроить вид»
  pressed while «Сохранить» waits for a file are taken once the save applies, as over a save
  already sent; in 1.47.9 they were forgotten, and with an upload that never answered the cross
  and Esc did not close the card. A create whose `mode` the page turns during the wait goes out
  as `record.create`, not as `record.save` with no record.
- `sf-view-properties` 1.47.9: **wrong data**: a file still on its way when the card
  turned to another record was put among the entries of that record, and «Сохранить» wrote it
  there. The answer to an upload now belongs to the record and the edit the file was chosen in,
  and is written nowhere else. A file on its way is unsaved, as what is typed: the same question
  is asked over it. «Сохранить» and «Создать» wait for it, busy, and send everything together;
  they went without it, and the file was lost. A file that does not arrive stops the save, and
  what was entered stays; «Отменить» gives the wait up. An image was sent twice, as chosen and
  as stored; it is sent as stored.
- `sf-view-properties` 1.47.8: a reason of the change typed with no field changed is no longer lost
  when the view is arranged, or another group or view is opened: it stands in the next edit of
  the same record, until it is saved or cancelled. Nothing is asked, for there is nothing to save.
- `sf-view-properties` 1.47.7: a person who may choose among the views of the card and not arrange
  them lost what was entered, without a word, when another view was chosen. The same
  «Сохранить изменения?» is asked, a save on its way is waited for, and what is entered before
  the view comes stays.
  `selectViewProfile()` called by a page asks nothing, as before: it ends the edit and drops what was entered.
- `sf-view-properties` 1.47.6: a question over a reason typed alone; taken back in 1.47.8.
- `sf-view-properties` 1.47.5: a card open all at once (an edit, a create) had no way out of
  «Настроить вид»: neither the save nor the cancel of the arranging was drawn, and «⋯» is
  hidden meanwhile. Both are there now, the fields are shown without controls as on any card,
  and every group is open again after. A typed reason, and a file that arrives while the view
  is arranged, are kept.
- `sf-view-properties` 1.47.4: a delete or an upload refused without a message showed the
  host's machine code; now «Не удалось удалить» and the file's own «Не загрузился».
  The reason `cancelled`, the person's own no to a question of the host, is not told as a
  failure any more: not of a reference, a group, a save or a file, as already not of a
  delete. The host's `message` is said.
- `sf-view-properties` 1.47.3: the record card says what the host did not do for it. A
  reference that did not open, a group that was not read and a save refused without a
  message were silent; now the host's words are said, else the card's own.
  **Check before the update:** a host that opens the record itself has to answer
  `record.open` with `applied`. With `refused` or `unavailable` the person now reads
  «Запись недоступна», though the record is open.
- `sf-view-properties` 1.47.2: the question over unsaved entries has a cross to stay (C464);
  a phone has no Esc. After staying, the focus is on the «Сохранить» of the edit.

Contract tests `view-tree-search-move`, `view-order-is-the-views`, `view-columns-per-view`,
`table-resize-keeps-widths`, `property-view-ask-cross`, `view-menus-beside`,
`table-first-width`, `table-values-fold`, `view-marks-over-pages` and
`property-view-says-refusal`.

## 1.29.1 — 2026-12-27

Over view 1.29.0 (`release/view-1.29.0`, tag view-d0581b49e665), the same SIMAI Framework
pair `ui-1528362d8563` (ui-source `b11f57eed`). `sf-view` 1.56.2, `sf-view-table` 1.46.8; the
other components and the accepted port editions are as in 1.29.0. Evidence: acceptance
ui-control `control/evidence/2026-12-26-view-new-key-accept`,
`control/evidence/2026-12-27-view-columns-per-view-accept`,
`control/evidence/2026-12-27-view-columns-per-view-r2-accept` and
`control/evidence/2026-12-27-view-1.29.1-browser`; release
`control/evidence/2026-12-27-view-1.29.1-release`.

### What a host must know before it updates

- **The key of a new view from the table's own toolbar is longer.** Still
  `filter_template_<n>`, with `<n>` the time in milliseconds: 29 characters in all,
  beyond a 32-bit number. A host that gives views keys of its own changes nothing.
- **A host that sends `column_settings` is the source of the columns.** For a host with
  `personal-column-settings`, `layers.personal.columns` of each answer is taken as the whole
  personal layer of the open view, and the copy in the browser (`columnSettings`, `widths`) is
  not used after the first answer. A host that keeps the layer in the page's memory only
  loses it on a reload; the browser's copy no longer hides that. Views already saved with
  another view's columns are not repaired: set their columns again.
- **Columns saved into the wrong view stay as they are.** The update stops it and repairs
  nothing already written, nor a view that 1.29.0 or an earlier release wrote over another
  one after a deletion.

### Known behaviour

- **A host that answers `settings.save_personal` with «applied» alone and names no columns in
  its conflict**: the second of two quick column changes may be refused and has to be repeated.
  The person sees a message; the change stays on screen, but it is not saved and is gone after
  a reload. Answer the save with `column_settings` to avoid it. The repair is for the next
  release.
- **While a save of the columns gets no answer and another change waits behind it**, another
  view does not open, and nothing says so. It opens once the request ends or breaks.
- A second change of a column that could not be saved because the person went to another view is
  told as «Действие недоступно.», which does not say that it was about the columns.
- «Сбросить» in the column window that meets a conflict erases, without a word, a change made
  right after it.
- A page that calls `openView()` itself while a choice of columns is not saved carries that
  choice into the view it opens. A person cannot reach it.
- After another `port-owner`, `port-record` or `port-group` on a live view, a list whose host
  sends no `column_settings` does not write its columns to the browser. Found in the sources,
  not tested.
- The rest is as listed under 1.29.0, but for the new view written over another one after a
  deletion: that is repaired here.

### Changes by component

- `sf-view-table` 1.46.6: a new view is written over no other. Its key was the number of
  views + 1: of 2, 3 and 4 the 2 deleted, the new view took 4 and replaced the one that
  held it. The key is new now, also for two saved one after another before the host
  answers and for two tabs; saving under the name of a view writes into that view, as
  before. Views listed without a key get stand-in keys that no other view holds; one of
  them could disappear behind another. Contract test and probe `view-new-key`.
- `sf-view-table` 1.46.7: the key given to a new view is forgotten once a view with that
  key is listed, by whatever name. A host that kept the key and cut a space off the name
  could have that view, renamed since, written over by a second save under the first
  name. Contract test `view-new-key`.
- `sf-view` 1.56.2, `sf-view-table` 1.46.8: the columns of a saved view are its own
  (Larena, 2026-12-27). What a person set in one view stayed in the table and in the
  browser's one record of the list, was drawn in the other views and, with the next change
  there, saved into them; with an empty record a change of one column erased the view's
  others; a record of widths alone asked for a save nobody made. The table takes the
  host's layer with every answer, a change sends the whole of it, saves go one at a time,
  and an answer of a view already left changes nothing. After a save answered
  «applied» alone, a conflict is taken for the view's own only when it names that save's
  columns under the next revision; any other is said, so another tab's change is not
  written over in silence. Another `port-owner`, `port-record` or `port-group` on a live
  view leaves the old list's columns and waiting save behind. The browser's record is neither
  read nor written for such a host, and not cleared. Contract test and probe
  `view-columns-per-view`.

## 1.29.0 — 2026-12-27

Over view 1.28.4 (`release/view-1.28.4`, tag view-09476f4276ec), the same SIMAI Framework
pair `ui-1528362d8563` (ui-source `b11f57eed`). `sf-view` 1.56.1, `sf-view-table` 1.46.5,
`sf-view-cards` 1.7.3, `sf-view-board` 1.6.0, `sf-view-calendar` 1.4.0, `sf-view-properties`
1.47.1, `sf-view-flow` 1.5.0. Accepts `simai.dataview-port` 1.19.0 and
`simai.property-view-port` 1.25.0 ahead of the pair that carries them; the declared contracts
are as they were. Evidence: ui-control `control/evidence/2026-12-24-view-next-round`;
acceptance `control/evidence/2026-12-26-view-next-accept`; release
`control/evidence/2026-12-27-view-1.29.0-release`.

### What a host must know before it updates

- **Nothing about the ports changes for a host that stays on its edition**, whichever it
  declares: the menus and what is sent are as they were.
- **Before a host declares `simai.dataview-port` 1.19.0 it must read `default` of
  `filter.default`.** false takes the default mark off the saved filter; absent makes the
  filter the default, as before. A host that ignored the key would make that filter the
  default again. The key is never sent to an earlier edition.
- **A page that shows the message of an applied answer itself** (a listener of
  `sf-view-answer`) must leave out the answers with `message_status: "warning"`, or the
  person sees two messages. Only a host that sends the field meets it, whatever edition it
  declares.
- **Views people switched between may hold each other's settings: every release from 1.0.0
  to 1.28.4.** In a list without `head="list"`, choosing another view in the table's filter
  window wrote the screen into the view left and the view chosen: the order, the page size,
  the filter fields (`settings.filter_fields`) and, where the host lists its views without
  `layout`, the columns. Until 1.11.0 the conditions, the search and the page number too. A
  view's order, pin, default mark and new name wrote the same into the view touched. Shared
  views too, where the person may write them. A list that stood on a template the host does not
  know as a view got it as a new personal view.
  - To see it: with view A open change the order and the rows per page, do not save; in the
    filter window, tab «Представления», mark B and press «Применить»; open A again: it has the
    order and the page size of the screen, not its own. Sent: a save of A, a save of B, then
    `view.open`.
  - Clear of it: lists with `head="list"`; lists whose host does not declare `saved-views`; a
    view opened by the page's `openView()`; shared views where the host does not declare
    `shared-saved-views`, or refuses the write (the person's own view was still written).
  - The update stops it and repairs nothing already written: a host with a history of its
    views can look for `view.save` or `view.save_shared` sent just before a `view.open`.
- **A host that adds a template of its own to the window («Все записи») must open it.** On
  `view.open` with its key a refusal leaves the window on the view on screen, which is the one
  whose records are shown; 1.28.4 named the template and showed the records of the view.
- **The record card lost entries in the same releases**, 1.0.0 to 1.28.4: what was entered
  while a save was on its way went with its answer, and «Настроить вид» dropped unsaved
  entries. To see the first: change a field, «Сохранить», change another before the answer.
  A card that is only read is clear.
- **`startConfiguringView()` of the record card answers false while it asks** about
  unsaved entries, or waits for a save.
- **`sf-view-open` comes after the record card agrees.** With `record-card`, a press on
  another record while the card holds unsaved entries or a save on its way raises the
  event only when the person may leave. It came at the press before.
- **A page that opens a record through the list asks the card too**: `openRecord()` of
  `sf-view-board` and `sf-view-calendar`, `requestActionIntent("view", …)` of
  `sf-view-table`. Not asked: the page that writes `record-id` on the card itself, and
  `openRecord(id)` of `sf-view-cards`.
- **An edited amount with its currency was never sent from the table's cell window in
  view 1.9.0 to 1.28.4.** The window closed with no error, so people may believe such
  edits were saved. Only a table with `inline-edit` whose records list a money field in
  `editable`. From this round `cell-set` arrives for them.
- **The promise a port's `raise()` gives must settle.** A save is busy until it does;
  the limit of 10 seconds is gone.
- **`sf-view-properties-close` waits for a save on its way** and comes with
  `unsaved_fields` 0 once it applies; it does not come if the save is refused.
- **A link in a table cell is no longer followed when `record.open` answers `refused`**;
  the words of the answer are said and the list stays. A host that answered `refused`
  only so that the address is followed must answer `unavailable` now.
- **The window «Переместить» chooses no place for the person**: its button is off until
  one is chosen, also when there is only one. A page test that pressed it at once must
  choose a place first.
- **A host must not send `message_status: "warning"` until its page runs a
  SIMAI Framework pair later than `ui-4ee366c126dc`.** On that pair and the earlier ones the warning, which stays until a person closes it, stands on a phone over
  the menu of a row, which opens from the bottom too: the menu's entries cannot be pressed until the
  warning is closed. Nothing is lost. View shows this lasting warning for that field alone;
  its other notices go after 7 seconds. The Framework's repair, a notice placed above the sheet, is not
  released yet.
- **A rename of a saved view** sends `query`, `roles`, `layout` and `settings` as the host
  listed them, and leaves out what it did not list.

### Known behaviour

- **A create whose connection broke, then an edit, then «Создать» again may make two
  records.** The card says «Не удалось сохранить», not that the record may exist. The same
  values go again with the same `client_key`, which a host can answer with the first record;
  after an edit the key is new. As in 1.28.4.
- A new name of a saved view that the host refuses stays in the table's filter window until
  the list is read again; the view itself keeps its name. As in 1.28.4.
- The pin, the order and the default mark of a saved view in the table's filter window
  are not kept by the host: the port's `view.save` has no field for them. As in 1.28.4.
- A new view saved from the views list is not opened; the next «Сохранить» writes into
  the view it was made from. As since the list head has views.
- **A new saved view may be written over another one after a deletion.** In the filter window of
  the table's own toolbar the key of a new view is `filter_template_` plus the number of views and
  one: with 2, 3 and 4 kept and 2 deleted, a new view takes the key of 4. The save carries no
  revision, so a host should refuse a known key that comes without one. Lists with `head="list"`
  are clear of it. As in 1.28.4; found in the sources, not seen in a browser. The repair is for
  the next release.
- A host that gives its saved filters or views no revisions, or keeps the open view
  without naming it in `echo.view`: as in 1.28.4.
- **A number field with − and + (`variant: 'stepper'`) and decimals loses digits while
  typed in the record card**: 500 is sent as 50, 12,5 as 1. As in 1.28.4. The repair is
  the Framework's `sf-input-quantity` 1.13.5: a page that runs the pair `ui-4ee366c126dc` or a
  later one has it. A whole number and the plain number field are right.
- **A long value of a choice is cut to one line in the record card** where its place is
  narrower than the text; so are tags and a link to a record. As in 1.28.4. Wrapping
  inside the badge comes with a later Framework pair. In the phone list a value longer than its line ends in an ellipsis.
- With a host on `simai.dataview-port` 1.18.0 or earlier the saved filter a list opens with
  can only be replaced by another. As in 1.28.4.

### Changes by component

- `sf-view` 1.53.9, `sf-view-board` 1.6.0, `sf-view-calendar` 1.4.0: a query the
  host refuses leaves no record of the last answer on the board and the
  calendar. They kept the old records, under a refusal of access too, and only
  a notice told it (desk note 6-1 of 1.28.4). In their place stands what the
  table says: «Нет доступа», or the host's sentence with what can help; the
  calendar keeps ‹ › and the modes under a refused query, for the period is
  part of it. A load that fails says so with «Повторить». New property
  `emptyContext` and event `refresh` of both. Contract test and probe
  `view-refusal-drops-records`.
- `sf-view` 1.53.10, `sf-view-table` 1.45.9: the row's «≡» stands where the row
  offers at least one action of any kind. A list without settings whose rows
  had the host's own actions alone (no view, edit or delete) drew none, in the
  table and on a phone; the actions opened by the right button and Shift+F10
  only. A row that offers nothing no longer draws a «≡» that opens nothing.
  Cards always offer «Открыть» and keep their «⋯». Contract test and probe
  `row-menu-button`.
- `sf-view-properties` 1.40.3: a save the server did not answer is said beside
  Save, where a conflict stands, not in the line over the record, which is out
  of sight under a long form. Contract test and probe
  `property-view-save-answer`.
- `sf-view-properties` 1.40.4: a refused save that names a field the form does
  not draw says the server's words beside Save; only «Ошибок: 1» stood there.
  The one error of a field in a tab not open is named there too. The design page of
  `sf-view-flow` tells how a field's error is said now.
- `sf-view` 1.53.11: «Сохранить» into a saved filter deleted meanwhile says
  that it is deleted and that its conditions can be saved as a new filter; it
  asked to repeat the action. New word `notice-filter-gone` (ru, en). Contract
  test `view-filter-gone-words`; probe `view-filter-update-conflict`.
- `sf-view` 1.53.12, `sf-view-cards` 1.7.3: a list the server could not give
  looks the same in every layout. The table put the reason and «Повторить» in
  place of its rows; the cards, the board and the calendar kept the old records,
  and the server's own sentence was nowhere on screen. They do as the table does:
  the records are kept, not drawn, and are back while the list is asked again.
  Contract test and probe `view-refusal-drops-records`.
- `sf-view-properties` 1.41.0: when the connection breaks the card says its own
  words, «Не удалось сохранить», «Не удалось загрузить запись»; the technical
  text of the error («Failed to fetch») stood there. A delete that did not
  happen says why, «Не удалось удалить» when nobody answered (the words were
  wiped as soon as they were set), and a view that could
  not be switched no longer says that the person has no right to it. The
  technical text is for the page: `cause` in `sf-view-properties-state`,
  `message` in `sf-view-properties-failed` as before. New word
  `delete-failed-text` (ru, en). Contract test and probe
  `property-view-save-answer`.
- `sf-view-properties` 1.41.1: a record made in the card of a host that reads by
  group shows every group; some stayed grey bars until the card was opened again
  (Larena). The groups the answer of `record.create` carried stay, the others are
  read. Contract test and probe `property-view-create-groups`.
- `sf-view-properties` 1.41.2: a save refused for its reason (`reason_required`,
  `reason_invalid`) by a host that does not announce `change-reason` says the
  host's words beside Save; nothing was shown, for the card has no field for a
  reason then (Larena). What was typed stays. Probe `property-view-save-answer`.
- `sf-view-properties` 1.42.0: «Сохранить», «Создать» and «Удалить» are busy
  until the port answers (Larena). The buttons show the Framework's loading, and a
  second press sends nothing, also after ten seconds and after a field was
  edited; it went again then and could make a second record. A refusal and a
  broken connection give the button back; «Отмена», closing or another record
  lets go of a host that never answers. What is entered while the save is on its
  way is no longer wiped by its answer. A host's `raise()` must settle its
  promise. Contract test and probe `property-view-save-busy`.
- `sf-view-properties` 1.43.0, `sf-view-table` 1.46.0: a save asks the drawn
  fields first. A number past its bounds stood red and was sent all the same;
  now nothing is sent, the text stays with the field's own words, and the focus
  goes there, as for a masked text. In a section that is not open the words
  stand beside «Сохранить». It holds in a group, the whole form, a create and
  the windows of one value, in the card and in the table's cell. Letters typed
  into a number of a cell were sent as an empty value; they are not. An empty
  required field is as it was. Contract test and probe `save-asks-fields`.
- `sf-view-flow` 1.5.0: «Отправить» asks the drawn fields first, by the same code
  as the record card (`view-common/field-validity.js`, taken out of
  `sf-view-properties` 1.43.1, which behaves as before). A number past its bounds
  was sent. Contract test and probe `save-asks-fields`.
- `sf-view-table` 1.46.1: an edited amount in the window of a money cell is sent.
  An amount with its currency was compared as «[object Object]», so an edit of a
  stored one closed the window and raised nothing: every view since 1.9.0
  (`sf-view-table` 1.24.0). An empty cell whose currency is chosen in it
  sent nothing either; one with a fixed currency and a cell cleared did. The
  amount and the currency are one value now: choosing a currency after typing an
  amount takes the typed amount. Contract test `table-money-cell`, probe
  `save-asks-fields`.
- `sf-view-properties` 1.44.0: closing the record card while its save is on its way
  asks nothing about that save (Larena). It asked «Сохранить изменения?»;
  «Отмена» closed the card and the edit was written all the same. The card waits
  for the answer and closes; a refusal, a conflict or no answer keeps it open with
  the entries. What is typed after the save is asked about, alone: «Отмена» drops
  it, «Сохранить» saves it after the first. The neighbours, another group's
  «Изменить» and the window of one value wait the same way. The same way out taken
  again goes at once, for a host that never answers. Contract test and probe
  `property-view-leave-saving`.
- `sf-view` 1.54.0, `sf-view-properties` 1.45.0: a press on another record of the
  list, the cards, the board or the calendar over unsaved work in the card beside
  them loses nothing any more. It dropped the entries without a word. The card asks
  its own question, as on a step; Esc keeps the card and the marked row. A save on
  its way is waited for, and a refusal keeps the card. A page that writes
  `record-id` itself is not held. Contract test and probe
  `property-view-leave-saving`.
- `sf-view-properties` 1.45.1: the words beside «Сохранить» come on screen. On a
  phone they are drawn under the button, and at the end of a long form that was
  below the edge, so a refusal could go unseen or be cut. The page moves just
  enough to show them; a wrong field in focus keeps the screen. Contract test and
  probe `property-view-save-answer`.
- `sf-view-properties` 1.45.2: on a touch screen the card no longer scrolls sideways
  by 4 px (366 in 362 at 390; Larena, «Настройки места»). The touch area of the «⋯»
  reached past the card's edge. It lies inside now and keeps its 44; the button stands
  where it stood. Probe and contract test `property-view-menu-touch`.
- `sf-view` 1.54.1: a «Показать ещё» that fails loses nothing, in the table, the
  cards and a lane of the board alike. The records on screen stay, a notice says why,
  and the next press asks for the same part and adds it, none twice. In the table an
  error stood over the rows and its «Повторить» brought the next page in their
  place; the cards did the same since 1.53.12 of this round (1.28.4 kept them on
  screen, with a notice). A lane said nothing when the host did not answer, and
  its next press went without the `cursor`, so a host that pages by cursor alone gave
  the first part again. Access refused on a lane takes the whole board's records
  away, as in the table: they stayed. Two lanes asked at once each get their own part;
  the first answer went to the lane pressed last, and the second could replace the
  board. A lane's part that comes after another query is dropped. «Бесконечно» waits
  for a press after a failure. A first load and a reload that fail are as in 1.53.12.
  Contract test and probe `view-load-more`.
- `sf-view` 1.54.2: a link in a cell whose record the host refuses to open says the
  host's words and stays on the list (Larena), as opening by the title does. The page
  went to the link's address, and neither the list nor the words were left. The address
  is still followed when the host is unavailable, gives no answer or the call breaks.
  Contract test and probe `view-reference-refused`.
- `sf-view` 1.54.3: the window «Переместить» chooses no place for the person
  (Larena). The first place was chosen and the button was on, so a chance press moved
  the record there. «Переместить» is off until a place is chosen, also when there is
  only one, and without a choice `node.move` is not raised. A page test that pressed
  «Переместить» at once must choose a place first. Contract test and probe
  `view-move-no-default`.
- `sf-view-properties` 1.45.3: an empty required reason says «Укажите причину
  изменения» in a group `sf-form` draws too (Larena). The form said its own
  «Заполните поле «Причина изменения»» there, so the card had two sentences for one
  thing. Contract test `property-view-reason-words`, probe `property-view-reason`.
- `sf-view-table` 1.46.2: a link in a value of the phone list opens its record through
  the host, as in a table cell (Larena: a file's preview at 390 opened the file, not its
  card). The list's title and values name their field, and `sf-view-table-reference-open`
  comes from them; a modifier, the middle button and a refused or unavailable
  `record.open` act as in the table. Contract test `view-list-reference`, probe
  `view-reference-refused` at 390.
- `sf-view-table` 1.46.3, `sf-view` 1.54.4: the host's toolbar actions
  (`setToolbarActions`) have their «⋯» in the compact list too (Larena: «Опубликовать
  всё» was drawn at 1440 and not at 390). The same button after «Создать», the same menu
  and `sf-view-table-toolbar-action`; no button without actions. The first paint of the
  list holds its place when the page gave the actions before it. Contract test
  `table-list-toolbar-actions`, probe `view-list-phone`.
- `sf-view-table` 1.46.4: several values in a row of the phone list wrap onto the next
  line (Larena: a page's publication badges were cut at 390, and the text of a long one
  lay over the one before it). Each is no wider than the line, a longer one ends in an
  ellipsis, the gaps are the Framework's row of tags, and there is no «+N»; a row with
  one value keeps its height. The table's cells are as they were. Contract test
  `table-list-values-wrap`, probe `view-list-phone`.
- `sf-view` 1.55.0, `sf-view-properties` 1.46.0: an applied answer with `message` and
  `message_status: "warning"` is shown as a warning of the page's notification area, which
  stays until it is closed (Larena: the write is done, something is left to do). Every
  write of both ports; without the field, or with another word in it, nothing changes.
  The contract: `contracts/ports/answer-message-status.md`. Contract test and probe
  `view-answer-warning`.
- `sf-view` 1.56.0: the saved filter a list opens with can stop being that. Its menu says
  «Не открывать по умолчанию» for a host that declares `simai.dataview-port` 1.19.0, and
  `filter.default {id, default: false}` goes to it; with any earlier edition the menu and
  what is sent are as they were. `contracts/ports/simai.dataview-port-1.19.0.md`. Contract
  test `view-dataview-1-19`, probe `view-default-filter-off`.
- `sf-view-properties` 1.47.0: `simai.property-view-port` 1.25.0 is accepted; it names
  `message_status`. The declarations name 1.9.0 too: the code accepted it, they left it
  out. Contract test `view-dataview-1-19`.
- `sf-view` 1.56.1, `sf-view-table` 1.46.5: a saved view is written by «Сохранить»
  alone. Choosing another view in the filter window of the table's own toolbar wrote the
  order, the page size and the columns on screen over the view left and the view chosen,
  a shared one too; its order, its pin and its default mark wrote them over the view
  touched, and a new name over the view renamed. A view the host did not open is no
  longer the one the window names, so «Сохранить» does not write over it; a view opened
  by the page or kept from the last visit is. The events of the table are as they were.
  Contract tests `view-choice-writes-nothing` and `property-view-typed-is-kept` (the
  record card loses nothing typed while it saves: as since 1.42.0), probe
  `view-choice-writes-nothing`.
- `sf-view-properties` 1.47.1: «Сохранить изменения?» is asked where it is seen. With
  the sections as tabs, a rail or levels, «Изменить» pressed in another section left the
  question in the section not on screen; the edited group's section opens with it now,
  and the answer opens the section of the group asked for. «Настроить вид» over unsaved
  entries dropped them without a word; it asks the same question first: «Сохранить» saves
  and arranges, «Отмена» drops and arranges, Esc stays; a save on its way is waited for,
  however often it is pressed. On a card open whole (`mode`
  `edit` or `create`) arranging no longer asks the page to close the panel. Contract test
  and probe `property-view-ask-seen`.
- `scripts/run-browser-probes.mjs` keeps everything a failed probe said in
  `<logs>/<probe>.log` (`--logs`, default `package/.probe-logs/`) and names the
  probes whose pages ask the live icon service (`live_icons`).

## 1.28.4 — 2026-12-24

Over view 1.28.3 (`release/view-1.28.3`, tag view-6bbc07a96dd2), the same
SIMAI Framework pair `ui-1528362d8563` (ui-source `b11f57eed`); no port
change. `sf-view` 1.53.8, `sf-view-table` 1.45.8, `sf-view-cards` 1.7.2,
`sf-view-properties` 1.40.2, `sf-view-flow` 1.4.2. Evidence: ui-control
`control/evidence/2026-12-22-view-toolbar-narrow`,
`control/evidence/2026-12-22-view-properties-one-error`,
`control/evidence/2026-12-22-view-flow-one-error` and
`control/evidence/2026-12-23-view-saved-filters`; acceptance
`control/evidence/2026-12-23-view-round-1.28.4-accept` and
`control/evidence/2026-12-24-view-1.28.4-fix-7-round-2`; release
`control/evidence/2026-12-24-view-1.28.4-release`.

### What a host must know before it updates

- **The class `.sf-view-flow__error` is removed.** A field's error in
  `sf-view-flow` is now said once: by the field's own control, or by a line
  after the value where no control can say it. The replacement for a selector
  in styles or tests is `[data-field-message=error]`; it finds either line.
- **«Очистить» of the list head now also drops a condition the page keeps on a
  field the list does not describe.** An ordinary press used to leave such a
  condition in the query. A page whose own condition must always hold puts it
  on the server side, not in the query.
- **«Сохранить» beside the conditions of the table's own toolbar asks for the
  capability `saved-views`.** A host that does not announce it is not shown
  «Сохранить» there, nor the «Представления» tab of the filter window. The
  capability `saved-filters` belongs to the list head and does not bring them.

### Known behaviour

- The table's own toolbar still takes three rows where even a 12rem search does
  not fit beside the other controls (seen at list widths 600-688 with a long
  «Создать», the layout switch, a split button and a menu, and at 320-447 with
  `layout="table"`, a split button and a menu). The same in 1.28.3.
- The board and the calendar keep the old records under a refused query and do
  not show the refusal in the list. The same in 1.28.3.
- In the record card a refusal of a field the record holds but does not draw is
  counted beside Save, not worded. The same in 1.28.3.
- A field of a saved filter that has no value goes away when the filter is
  saved under a view that hides that field. A field with a condition stays.
- A host that gives its saved filters or views no revisions: `sf-view` sees a
  foreign change only once the host's answers have brought the changed list;
  a save before that overwrites it silently. Of a view it sees only another
  display kind or other filter fields. The first change it sees is said and
  nothing is written; a further one between that notice and the person's save
  is overwritten silently. Send a revision with every filter and view, and
  answer `conflict` to an old one.
- A host that keeps the open view but does not name it in `echo.view`: after a
  reload (F5) the list head shows the first view, and «Сохранить» writes into
  that one. The same in 1.28.3. Name the open view in `echo.view`.

### Changes by component

- `sf-view-table` 1.45.5: the table's own toolbar (a list without
  `head="list"`) is one row, or two whole rows: the search with the layout
  switch and «Создать» on top, «Фильтр» with its chips below, by the width
  the list has. At 610 px beside a docked record «Создать» wrapped under the
  search and «Фильтр» stood centred between the two lines (Larena). Where even
  a 12rem search does not fit, see «Known behaviour». Contract test and probe
  `table-toolbar-two-rows`.
- `sf-view` 1.53.2: the first paint's toolbar holds the same rows.
- `sf-view-table` 1.45.6: a host without the capability `saved-views` is not
  offered «Сохранить» beside the conditions of the table's own toolbar, nor
  the «Представления» tab of its filter window (the fields alone); a press ended in
  «Хост не поддерживает это действие» (Larena). `saved-filters` belongs to the
  list head and does not bring them here. Unchanged with `saved-views`.
  Contract test and probe `table-filter-save-capability`.
- `sf-view-table` 1.45.7, `sf-view` 1.53.3: «Сбросить» of the column window
  brings back the default columns (C106) -- the host's, without the person's
  layer -- at once, and they stay after a reload (a host that folds the
  person's layer into the columns it sends: once its answer comes); it went
  back to the state the window opened with (Larena). «Телефон» likewise. The person's columns
  leave SF.Preferences too, `sf-view.resetColumnSettings()` included. A table
  without a view says `save` with `columnSettings: {}`, reason
  `column-settings-reset` (was `column-settings-restore`). Contract test and
  probe `table-column-reset`.
- `sf-view` 1.53.4: «Очистить» of the list head is there while a saved filter
  is open and while a condition stands on a field the list does not describe;
  it leaves the filter (C440) and takes those conditions too. A saved filter
  the host refused for a field could not be left (Larena). A page that keeps a
  condition of its own on an undescribed field in the query now shows
  «Очистить», and a press takes it off. Contract test and
  probe `view-head-clear-refused-filter`.
- `sf-view` 1.53.5, `sf-view-table` 1.45.8, `sf-view-cards` 1.7.2: in the
  table and the cards a query the host refused offers no «Повторить» and does
  not say «Попробуйте ещё раз»;
  under the host's sentence stands «Измените поиск или фильтры», or
  «Обратитесь к администратору» where nothing is set (Larena). `unavailable`
  and a broken call keep the retry. Contract test and probe
  `view-refusal-no-retry`.
- `sf-view` 1.53.6: a saved filter is written over only when the host gave its
  contents and the person changed them. After a refused, unavailable or broken
  open «Сохранить» stood beside it and a press wrote an empty set over it; on a
  phone «Обновить» of any filter did. Its conditions on fields the list does
  not describe are kept in the write. A late answer to «Сохранить текущий как
  новый» no longer chooses the new set over what was opened meanwhile. Contract test and probe
  `view-saved-filter-overwrite`.
- `sf-view` 1.53.7: the same for views. A view the host did not open could be
  changed and saved, and took the columns of the view before. «Сохранить» is
  offered once the view is on screen; a filter that did not open does not
  change the view's filter fields, and its own undescribed ones are kept.
  Contract test and probe `view-saved-view-overwrite`.
- `sf-view` 1.53.8: the open saved filter is kept as it was opened. What
  another tab wrote into it meanwhile was written over at the new revision with
  no conflict; now the write carries the revision the filter was opened at, so
  a host that keeps revisions answers a conflict; the next press writes. A
  condition the page or the host added on a field the list does not describe is
  not written into the filter, an own one is not lost when a view hides its
  field, a changed filter can be saved after one failed answer, a reload or
  «Вернуть», and «Сохранить» does not write the first view of the list in place
  of an open one that was deleted elsewhere. The open view is kept and written
  the same way. For a host without revisions the view says the first foreign
  change it sees itself (see «Known behaviour»). Contract tests as above; probe
  `view-set-as-opened`.
- `sf-view-properties` 1.40.2: a field's error is said once. A required field
  typed in and cleared said «Заполните поле» twice, the control's line and the
  card's (Larena). The control says it where it can; the card's line, in the
  controls' look, stands only where none can (a checklist, rows, a field
  without a control). One wrong field takes the focus on its control, in the
  window of one value and in a rich text too. A refusal of the save as a whole
  or of a field the record does not have stands beside Save instead of nowhere.
  Contract test and browser probe
  `property-view-one-error`.
- `sf-view-flow` 1.4.2: a field's error is said once, by the record card's own
  module (`view-properties/js/field-error.js`): the control says it where it
  can, the block's line, in the controls' look, only where none can. The focus
  of a refused Send goes to the text of a rich text. A refusal of a field that
  is not on screen stands in the status line instead of nowhere. Browser probe
  `view-flow-one-error`.

## 1.28.3 — 2026-12-22

Over view 1.28.2 (`release/view-1.28.2`, tag view-56b41129e943), the same
SIMAI Framework pair `ui-1528362d8563` (ui-source `b11f57eed`); no port
change. `sf-view` 1.53.1, `sf-view-properties` 1.40.1, `sf-view-table`
1.45.4. Evidence: ui-control
`control/evidence/2026-12-21-view-conflict-n1-n3`; acceptance
`control/evidence/2026-12-22-view-1.53.1-conflict-n1-n3-accept-r2`; release
`control/evidence/2026-12-22-view-1.28.3-release`.

- `sf-view` 1.53.1: a conflict on `filter.update` whose `data.saved_filters`
  no longer holds the open saved filter (deleted meanwhile) draws the list
  head again: «Сохранить» beside the gone set goes, «Сохранить фильтр»
  offers the conditions on screen as a new set, the conditions and the
  conflict notice stay, nothing is written into the gone set. Before, the
  list was taken but «Сохранить» stayed and a press on it did nothing (desk
  note N3 of view 1.28.2). The view's own conflict notice closes when
  «Сохранить фильтр» opens (other notices stay): at 390 the warning, which
  stays until closed, covered the sheet's «Сохранить» (desk B1). Contract
  test `view-conflict-n1-n3`.
- Probe `view-filter-update-conflict` fails when the conflict notice is
  missing (it only recorded it; desk note N1) and drives two hosts whose
  conflict list no longer holds the open set (with and without
  `current_revision`); on those hosts it saves a new set by real presses at
  1440, 768 and 390 with the notice left as it is, and it waits for the
  notice with a timeout instead of reading it once.

## 1.28.2 — 2026-12-21

Over view 1.28.1 (`release/view-1.28.1`, tag view-48b890fab0ed), the same
SIMAI Framework pair `ui-1528362d8563` (ui-source `b11f57eed`). The set
accepts `simai.dataview-port` 1.18.0 ahead of the pair that carries it
(ui-source `feat/dataview-port-1.18.0` 995bf089c, GB37, desk-accepted).
`sf-view` 1.53.0, `sf-view-properties` 1.40.1, `sf-view-table` 1.45.4.
Evidence: ui-control `control/evidence/2026-12-21-view-dataview-1.18.0`;
acceptance `control/evidence/2026-12-21-view-1.53.0-dataview-1.18.0-accept`;
release `control/evidence/2026-12-21-view-1.28.2-release`.

- `sf-view` 1.53.0: a host may declare `simai.dataview-port` 1.18.0 (before,
  `setHostPort` refused it). The edition names the capability
  `saved-filters`; reading a sent `data.saved_filters` list as that
  capability stays as a transition rule until 2027-02-01 (ui-source change
  journal, record `behaviour-dataview-saved-filters-list-as-capability`), so
  a host that keeps saved filters announces `saved-filters` before that day.
  A conflict on `filter.update` now gives the open saved filter the host's
  revision (`data.saved_filters` when sent, else `current_revision`), so
  «Сохранить» pressed again writes over it instead of sending the stale
  revision until the page was reloaded (desk note N4). Contract test
  `view-dataview-1-18`; probe `view-filter-update-conflict`.

## 1.28.1 — 2026-12-19

Over view 1.28.0 (`release/view-1.28.0` Bind 9a3cd67), the same SIMAI
Framework pair `ui-1528362d8563` (ui-source `b11f57eed`); no port change.
Larena's orders Z-031 and Z-032. `sf-view-properties` 1.40.1, `sf-view`
1.52.0, `sf-view-table` 1.45.4. Evidence: ui-control
`control/evidence/2026-12-19-view-z031-z032`; acceptance
`control/evidence/2026-12-19-view-1.28.1-z031-z032-accept`; release
`control/evidence/2026-12-19-view-1.28.1-release`. A patch of the set: no
new attribute, event, method or slot; the site's reference pages for
1.28.0 and the example heights of `main` ride the same line.

- `sf-view-properties` 1.40.1: the quick editor of one value (the window
  the pencil at a value opens, `edit="group+quick"`) has its inner padding
  (Larena's order Z-031; written in view round 36 as 1.37.1 on
  `round/view-r36` 4b9c24c and never released). `sf-popover` gives its
  content only the focus-ring room; the card set none, so the label, the
  field and «Сохранить» / «Отмена» stood at the window's edge. It is
  `--sf-space-1` on every side (16 at a desktop, 12 dense and on a phone),
  the step of the field-settings popover beside it, the same left to right
  and right to left, light and dark; the buttons keep the group gap. Nothing
  to change for a host. Contract test `view-z031-z032`; probe
  `property-view-quick-padding`.
- `sf-view` 1.52.0: the list head offers saved filters only where the host
  keeps them (Larena's order Z-032, the «Сайты» table, where «Сохранить»
  ended in «Хост не поддерживает это действие»). A host keeps them when it
  announces `saved-filters` or sends `data.saved_filters` (an empty list
  too: the transition until the port edition names the capability, as
  `saved-views` is named; the train dates it). Without either there is no
  «Сохранить фильтр», no «Сохранить» into a chosen set, and the filter window
  shows the fields at once without the «Сохранённые / Поля» bar; no
  `filter.*` reaches such a host. A host that keeps filters changes nothing.
  Contract test `view-z031-z032`; probe `view-saved-filters-capability`.

## 1.28.0 — 2026-12-18

Over view 1.27.1 (`release/view-1.27.1` Bind cc0afcb), the same SIMAI
Framework pair `ui-1528362d8563` (ui-source `b11f57eed`). `sf-view-properties`
1.40.0 also accepts `simai.property-view-port` 1.24.0, ahead of the pair that
carries that edition (Larena T-039); a host on 1.23.0 or earlier sees no new
key. `sf-view-properties` 1.40.0, `sf-view` 1.51.3, `sf-view-table` 1.45.4.
Evidence: ui-control `control/evidence/2026-12-17-property-view-client-key`,
`control/evidence/2026-12-16-sf-view-table-focus-ring/round2`,
`control/evidence/2026-12-17-view-feed-r1a`; acceptance
`control/evidence/2026-12-17-property-view-client-key-r2-accept`,
`control/evidence/2026-12-17-sf-view-table-focus-ring-r2-accept`,
`control/evidence/2026-12-17-view-feed-landing-r1a-accept`; release
`control/evidence/2026-12-18-view-1.28.0-release`. A minor of the set: a
save pressed while it is on its way now sends nothing, and a host on port
1.24.0 receives a retry key. The feed follow-ups of 1.27.1 (written as
`sf-view-properties` 1.39.2 on their branch) ship inside 1.40.0.

- `sf-view-properties` 1.40.0: a host that declares
  `simai.property-view-port` 1.24.0 receives `client_key` on
  `record.create`, `record.save` and `group.save` (backend data standard
  D15): 32 lowercase hex digits, one per press of «Сохранить» or «Создать».
  The same values pressed again while the outcome is unknown (the host
  threw, answered `unavailable`, or the answer was lost) go with the same
  `client_key`; an answer that says what happened, or any change of a
  value, the place or the reason, makes the next one new. A host that
  replays a repeated key declares `client-key-replay` and keeps a key at
  least 24 hours; the revision check is not relaxed. A host refuses a
  malformed key (`record_invalid`) and a key seen with other values
  (`client_key_reused`). On every host edition a press while the same save
  is on its way sends nothing (a double click or Enter twice is one
  request); after 10 seconds without an answer a press goes again with the
  same key. Fixed on the way: after a create the card shows the created
  record with its edit (a late read in mode `create` replaced it).
- `sf-view-table` 1.45.4: in forced colours (Windows high contrast) a row
  that is both selected and keyboard-focused shows its focus ring along the
  whole row again; the row's pinned cells (the box, the settings column,
  the pinned title, a column pinned at the end) now take `Highlight` and
  `HighlightText` as its other cells do, which also shows the selection on
  them.
- `sf-view-properties` 1.40.0, the feed with no section asked for (no
  `section` attribute, no `#address`): the card takes the section at the
  line quietly (no `sf-view-properties-section`) and now reads it again
  each time the feed moves or grows while it lands, and once more when the
  landing ends. Firefox restores a panel's scroll while the feed is still
  short, so 1.39.1 marked the last section while the related lists grew
  under it, and a second leave and Back opened on the wrong section
  (acceptance R1-a). `load()`'s provisional landing stays and is now probed
  (R5: another record answered on a scrolled frame).
- `sf-view` 1.51.3: a list embedded in a composite (`port-group`) whose
  group is written while the person's focus is still in its search box
  shows the new group's search at once; 1.51.2 left the old group's text in
  the focused box (acceptance R2-a).
- Port draft `contracts/ports/simai.property-view-port-1.24.0.md`. Probes
  `property-view-save-client-key` and `table-row-focus-ring` (new),
  `property-view-tabs-related` (kept-none, switch and named-focused cases).

## 1.27.1 — 2026-12-15

Over view 1.27.0 (`release/view-1.27.0` Bind 252d62c), the same SIMAI
Framework pair `ui-1528362d8563` (ui-source `b11f57eed`), no port change,
no new public name. The 1.27.0 acceptance's remarks R1 (the feed) and R2
(a named composer list). `sf-view` 1.51.2, `sf-view-properties` 1.39.1.
Evidence: ui-control `control/evidence/2026-12-14-view-tabs-followups`;
acceptance `control/evidence/2026-12-14-view-tabs-followups-accept`;
release `control/evidence/2026-12-15-view-1.27.1-release`. A patch of the
set: both items make 1.27.0 keep what it already promised.

- `sf-view-properties` 1.39.1: read as the feed (a page card or a panel
  without `sections-as`), the card lands on the section it opens on
  (attribute `section`, else the page's `#address`) and keeps it at the
  line while the related lists grow under it and while the browser restores
  its own scroll (WebKit, late on Back). None of those scrolls raises
  `sf-view-properties-section`: before, a fresh load with
  `section=licences` stayed on «Обзор», and Back in WebKit (and in a panel
  at 768) raised `{section: "overview"}`. The landing ends when the person
  acts (wheel, touch, key, press), once the feed has stood still for a
  second after the page loaded and its related lists answered, or after
  ten seconds.
- `sf-view` 1.51.2: a list embedded in a composite (`port-group`) keeps its
  history entry under its own name and the group,
  `<preferences-key|collection|id>|port:<owner>:<record>:<group>`, so a
  named list given another group opens it on its own page, search, sort
  and filters (1.51.1 carried the old group's page to a list with a name).
  A list without `port-group` keeps the key it had. Entries 1.51.1 wrote
  for a named list with `port-group` are not read back after the upgrade.
- Probes: `property-view-tabs-related` extended (R1, R2);
  `property-view-set-fields` and `data-view-table-without-view` hardened
  (the flaky waits of the 1.27.0 acceptance).

## 1.27.0 — 2026-12-14

Over view 1.26.1 (`release/view-1.26.1` Bind d0abf6f), the same SIMAI
Framework pair `ui-1528362d8563` (ui-source `b11f57eed`), no port change.
Larena (update-server cabinet, record card tabs): after «Лицензии» ->
«Сайты» the tab listed the licences, «Показать все» opened them, and Back
opened the card on «Обзор». `sf-view` 1.51.1, `sf-view-properties` 1.39.0.
Evidence: ui-control `control/evidence/2026-12-14-view-properties-tabs`;
acceptance `control/evidence/2026-12-14-view-properties-tabs-accept`;
release `control/evidence/2026-12-14-view-1.27.0-release`. A minor of the
set: `sf-view-properties` gains the event `sf-view-properties-section` and
the attribute `section`.

- `sf-view-properties` 1.39.0: a related group drawn in a section is one
  `sf-view` per record and group (lit `keyed`, exported by
  `view-common/lit-directives.js`), so each group asks for its own port and
  «Показать все» opens the group shown. `sf-view-properties-section
  {section, record_id}` is raised when the person turns to another section
  (not for the section the card opens on, nor for one the host wrote). The
  attribute `section` opens the card on that section, before the section
  `group.load` answers and before the page's `#address`; written later, the
  card turns to it. `group.load` `answer_data.section` is honoured. A host
  keeps the section from the event and writes it back, so Back and a return
  from «Показать все» open the tab the person left. Probe
  `property-view-tabs-related`, contract test `property-view-tabs`.
- `sf-view` 1.51.1: `port-owner`, `port-record` and `port-group` are
  observed; written again on a connected list, it drops its port, ignores
  the answers still on the way, starts its query again and asks for the
  port again. The history entry of an embedded list with `port-group` (and
  no `preferences-key`, `collection` or `id`) is kept under
  `port:<owner>:<record>:<group>`.

## 1.26.1 — 2026-12-10

Over `main` 35a876d = view 1.26.0, the same SIMAI Framework pair
`ui-1528362d8563` (ui-source `b11f57eed`), no port change, no new public
name. Larena order msg-1334f95e, owner decision C462 (detail in C464), the
owner's 2026-12-04 last view (view round 33, merged from
round/view-r33-returns f4f700c) and a filter defect the backend data
standard probe found. `sf-view` 1.51.0, `sf-view-properties` 1.38.0,
`sf-view-table` 1.45.1. Evidence: ui-control
`control/evidence/2026-12-10-view-1261`; acceptance
`control/evidence/2026-12-10-view-1261-accept`; release
`control/evidence/2026-12-10-view-1.26.1-release`.
A patch of the set: each item mends what 1.26.0 did wrong (Back lost the
page, search, sort and filters; the unsaved question; the last view lost
after a reload, VL-128; a multi-choice filter sent one value).

- `sf-view` 1.51.0: Back and Forward bring the list back as it was left
  (Larena msg-1334f95e, test.stand.larena.dev 1.7.66, 450 rows: page 2, a
  record, Back showed page 1; a search, a record, Back emptied it; page 2,
  another address, Back showed the field 2 over the rows of page 1). The
  query the view asks (page, page size, search, sort, filters, the chosen
  filter fields, the saved filter: the port's own keys) is kept in
  the current history entry, `history.state.sfView[<preferences-key, else
  collection, else id>]`, by `replaceState` at every query; nothing is
  pushed and the address is not touched. A list starting on that entry, or
  a popstate to an entry that holds another state, asks it, so the page
  field and the rows agree. A new visit starts from the host's defaults.
  The key mapping for the backend data standard is in the component's
  docs, «Back and Forward». Probe `view-history-state`.
- `sf-view-properties` 1.38.0: one question over unsaved entries (owner
  decision C462): «Сохранить изменения?», no block name, «Сохранить» and
  «Отмена» only, both go on; Esc stays. Another group's «Изменить» lost
  «Не сохранять» («Отмена» now drops and opens, it used to stay); the close
  and the step to another record ask the same in the foot, in place of
  «Есть несохранённые изменения» with «Закрыть без сохранения» / «Вернуться
  к правке», so the entries can now be saved from it. `answerLeave("save" |
  "discard" | "stay")`. Five words gone from the lang files. Probes
  `property-view-switch-dirty`, `property-view-leave-dirty`.
- `sf-view-table` 1.45.1: a multi-choice filter keeps every tick; the
  table handed its option rows no selection, so the query carried the last
  value alone. Found by the backend data standard probe 2026-12-10.

View round 33 on round/view-r33 (from round/view-r32-larena 228598a), over
the same SIMAI Framework pair `ui-1528362d8563` (ui-source `b11f57eed`).
A minor of `sf-view` on the round branch; the set ships it in the patch
1.26.1 as the fix of VL-128. Evidence: ui-control
`control/evidence/2026-12-08-view-r33-last-view`; acceptance returns R1-R5
(`control/evidence/2026-12-08-view-r33-accept`, owner decision C464) on
round/view-r33-returns.

- `sf-view` 1.51.0 (built as 1.48.0 on the round branch, never released): a list reopens the view the person opened last after a
  reload (owner 2026-12-04, msg-7af31fe006de40a08ed4 item 1; register
  VL-128). Since 1.27.0 that held only for a host that keeps the person's
  layer (`personal-preferences`, port 1.16.0). Now a list with
  `preferences-key` keeps the view under that key in a field of its own,
  `lastView`, beside the sort and the page size (the field `view` stays the
  table's look), and opens it when a connected port first answers the
  host's views, with no new port call. Per list; per browser where the host
  keeps no store of its own (two people on one browser profile share it),
  and a host store wins when there is one: the layer is read as before, a
  store plugged into SF.Preferences holds the field per person (C464). The
  person's last view wins over a view the page names in its first query,
  as since 1.27.0 (C464). A view the host no longer lists is not opened and
  nothing is said; a view it lists but refuses to open, or whose opening
  fails, ends the same way and is no longer kept. Without a printed first
  answer the first paint ends on the kept view, not on the default one for
  a frame; a page that prints its first answer shows it and the kept view
  opens when the port answers, also when its answer is the printed one.
  Probes `view-last-view`, `view-last-view-returns`.

## 1.26.0 — 2026-12-09

View rounds 32, 34, 34-D1 and 35 in one head (round/view-r32-r35-joined
22234be, over `main` 9050c1c = view 1.25.0 and the site), over the same
SIMAI Framework pair `ui-1528362d8563` (group build 26; ui-source
`b11f57eed`), no port change. New setting values, a new attribute and the
host's actions in the list head, hence a minor: `sf-view` 1.50.0,
`sf-view-table` 1.45.0, `sf-view-properties` 1.37.0. Release evidence:
ui-control `control/evidence/2026-12-08-view-release-r35`. The rounds'
entries follow as written.

View round 32 on round/view-r32-larena (from `main` bf630f3 = view 1.25.0),
over the same SIMAI Framework pair `ui-1528362d8563` (ui-source `b11f57eed`).
Two new setting values, nothing changes without them, hence a minor.
Evidence: ui-control `control/evidence/2026-12-07-view-r32-larena`.

- `sf-view-properties` 1.37.0: `modal="false"` (Larena «Страницы»,
  msg-f515673090f542239edd): a panel that never blocks the page beside it.
  Where it does not dock it floats at the inline end without a scrim; presses
  reach the page (an object menu, a tree), Tab goes on to the page, the page
  scrolls. The cross and Escape close it as before; its title takes the focus
  when it opens and the focus goes back to what opened it. A full-screen panel
  (`panel-size="full"`, a phone) stays a window. Fixed on the way: a panel a
  page opens after its first render (`open="false"`, then open) gives its
  title the focus as one open from the start does (the watch saw the first
  render only). Probe `property-view-modeless`.
- `sf-view-table` 1.43.0: `creatable="empty"` (Larena «Файлы», UX acceptance
  F6, msg-6e0c60b93f794a5cb975): the create action in the empty list alone, no
  button in the table's toolbar, for a screen whose head already carries it;
  the press raises the same create intent. `true` (the default) and `false`
  are unchanged. Probe `table-create-empty-only`.
- Right to left on a phone (DEV study 2026-12-05 §7, the record's group card
  past the right edge at 390, ar): the study's short values were fixed in view
  1.24.1 (round 28). A value with no break in it (a URL, a path) still ran past
  its field (acceptance D1: 609 px in 326, the panel's hidden scroller 638 in
  352) and, right to left in a desktop browser, scrolled that scroller 14 px
  sideways, every card 2 px past the right edge: `sf-view-properties` 1.37.0
  wraps a field's value anywhere (its cell's own rule; the Framework renderers
  set nothing against it). Probe `property-view-rtl-phone` (390 touch and
  desktop browser, 1440; a long value; the panel's scrollers, overflow hidden
  included, hold nothing sideways; right to left mirrors left to right).
- `sf-view-properties` 1.37.0, another group's «Изменить» over unsaved
  entries (Larena save-placement study 2026-12-07 §3: the typed text was
  dropped, no question, no cancel event): the edited group asks in place of
  its «Сохранить», «Сохранить изменения в «Доставка»?» — «Сохранить» saves and
  then opens the other group, «Не сохранять» sends the group's
  `sf-view-properties-cancel` and opens it, «Отмена» (and Esc) keeps editing.
  Nothing typed, the group switches as before. Three answers, so the card's
  own markup in the inline question's look (`sf-confirm` answers yes or no
  only). Probe `property-view-switch-dirty` (1440, 768, 390 touch, light and
  dark; real presses, Tab and Enter, Esc).
- `sf-view-properties` 1.37.0, acceptance returns D2 and D3 of that question
  (ui-control `control/evidence/2026-12-07-view-r32-reaccept`). D2: in a group
  edited in the card's own form (a field `sf-form` does not draw, or «Изменить»
  pressed before `sf-form` is defined) the question sat in the label column,
  160 px of a 452 px group at 1440 and of 396 px at 768, «Не сохранять» on two
  lines 64 px high beside 40 px answers; it spans the group now, as after an
  `sf-form`. D3: after «Сохранить» of the question that did not apply (a
  conflict, the host unavailable, its confirmation declined) the focus fell to
  the page body; it goes to the «Сохранить» of the group still edited. The
  probe gains the own form (1440, 768, 390; left to right and right to left)
  and the answers that do not apply. Evidence: ui-control
  `control/evidence/2026-12-08-view-r32-item4-returns`.

View round 34 on round/view-r34 (from `main` 9050c1c = view 1.25.0), over
the same SIMAI Framework pair `ui-1528362d8563` (ui-source `b11f57eed`). A
new attribute, nothing changes without it, hence a minor; no port change.
Evidence: ui-control `control/evidence/2026-12-08-view-r34-list-title`.

- `sf-view` 1.49.0: `no-heading` takes the list head's title row away
  (Larena's list step, 20 admin screens: a page whose name is drawn by
  `sf-header-page` showed it twice, since `head="list"` always drew the
  row). The row leaves the tree, so no heading is left for a screen reader
  and no gap where it stood: the head row starts where the title row
  started, the head is shorter by the row and one row gap, the first paint
  holds one row less, the whole head sticks. The row held the name alone, so
  nothing else moves; the view's `aria-label` stays the list's name. The
  attribute can be set and taken off at any time; a head without it is node
  for node what it was. A boolean attribute rather than a `chrome` word: a
  word would have taken the title off every page whose `chrome` already
  names parts. Probe `view-no-heading`. (1.48.0 is view round 33's, on
  round/view-r33.)
- Return D1 of the acceptance (owner remark R13, register row VL-112): with
  `no-heading` the stuck head stood flush under the bar. It now keeps the
  head's row gap above the head row (12 at 1440, 8 in compact density, at
  768 and at 390), the same inset a head with its title row has, painted by
  the head's own surface; at rest nothing is added (the head stays 32 / 64 /
  68 high) and the table's head still sticks right under the list head. The
  probe `view-no-heading` scrolls the page for it, with and without the
  attribute, on a bare page and under a fixed bar.
- The accessible name falls back to `heading` before the stock word, for the
  view's region, the search field and the board: a page that kept `heading`,
  wrote no `aria-label` and took the title row away was left with
  «Представление данных». `aria-label` still comes first.

View round 35 on round/view-r35 (from round/view-r34 ba0923d), over the same
pair, no port change, no SIMAI Framework change: what Larena's list step
still lacked under `head="list"`. Evidence: ui-control
`control/evidence/2026-12-08-view-r35-list-head-host`.

- `sf-view` 1.50.0: the page's own actions show in the list head's «⋯». The
  host gives them to its table (`setToolbarActions([{id, label, icon?,
  href?}])`); under the list head the table draws no toolbar, so they were
  kept and never drawn. The host's rows first, a divider, then the list's
  three (record fields, rights, export, by `describe().permissions`); host
  rows alone have no divider; with neither there is no «⋯». A choice is the
  table's own request, `sf-view-table-toolbar-action {action, href}`,
  cancelable, as from the table's toolbar; a row with an `href` is a real
  link, so Ctrl, Cmd or Shift with a press and the middle button open a new
  tab and raise nothing. Actions (and create items) given after the head was
  drawn show at once; the phone head too. A head without host actions is
  node for node what it was.
- `sf-view` 1.50.0: `sf-view-settings-open {id: "record-fields"}` is raised
  always and first, and can be refused: a host that keeps the entity's fields
  on a page of its own calls `preventDefault()` and navigates, and the record
  card does not enter its arranging mode. Not refused, nothing changes. The
  id is declared (it was sent and missing from the event's list); the event
  is declared cancelable.
- `sf-view` 1.50.0: a tree under the list head (`head="list"`, `no-heading`)
  is held by a browser probe for the first time (`view-tree-list-head`:
  levels, open and close, the arrow keys, move, create under a node, the
  head's search and «Создать»). It found one defect, the same without the
  list head: the move window did not draw «На верхний уровень» (its value
  was `""`, which `sf-input-choice` does not draw) while it was the place
  chosen by default, so «Переместить» pressed without a choice moved the node
  to the top level. A place is now its number in the list; the first one
  drawn is the one chosen. Two more, also the same without the list head: a
  branch open inside another came back marked open and empty after the list
  was read again (a move, a write, a refresh) -- its children are now asked
  for as its level arrives; and right to left the arrow keys of a tree row
  were not mirrored (`sf-view-table` 1.44.0: the left arrow opens there).
- `sf-view-table` 1.44.0: «Создать» creates the first create item and its
  arrow lists the rest, as the list head has done since sf-view 1.15.0
  (owner decision C119: the main action is not repeated in the menu;
  register VL-05; the port's create case: «the chosen kind, or null when
  there is only one»). Until now the table's own toolbar sent `{item: null}`
  from the button and listed every item under the arrow. No items: `null`,
  no arrow (unchanged); one: that item, no arrow; two or more: the first
  from the button, the others from the arrow; the compact list's «+» sends
  the only item or lists them all. **A host that gives create items to a
  table with its own toolbar and reads `null` from the button now reads the
  first item.** (1.43.0 is view rounds 32 and 33's.)
- `sf-view-table` 1.44.0, acceptance return R1: the «Создать» of the table's
  empty state (no records) asks for the same as the toolbar's button and the
  list head's: the first create item, `null` without items. It called
  `requestCreateIntent()` and sent `null` whatever the host gave, so an empty
  list under the list head held two «Создать» asking for different things.
  One rule now (`_createFirst`) for the toolbar's button, the compact «+»
  with one item and the empty state's button; that button has no arrow (the
  other kinds are in the toolbar's or the list head's arrow).
- Contract test `view-round-35`; probes `view-head-host-actions` and
  `view-tree-list-head` (1440, 768, 390; ltr, rtl; light, dark; real presses
  and keys).

Rounds 32 and 34 to 35 joined on round/view-r32-r35-joined: round 32
(round/view-r32-larena e3a7a54) merged into rounds 34, 34-D1 and 35
(round/view-r35-rebased b787fc4); both were cut from view 1.25.0 and neither
held the other. No code beyond the two lines. Evidence: ui-control
`control/evidence/2026-12-08-view-r32-r35-joined`.

- `sf-view-table` 1.45.0: the one number above the two round branches.
  1.43.0 (round 32, `creatable="empty"`) and 1.44.0 (round 35, the create
  button) were both cut from 1.42.1, each on a line without the other; both
  stay journalled, 1.45.0 is the first version that holds both. Where they
  meet: with `creatable="empty"` the empty list's «Создать» is the only one
  the table draws, and it asks, as every «Создать» since 1.44.0, for the
  first create item, `null` without items.
- `sf-view-properties` stays 1.37.0, as round 32 set it (rounds 34 and 35
  did not touch the card); `sf-view` stays 1.50.0, as round 35 set it (round
  32 did not touch the view).

## 1.25.0 — 2026-12-07

View round 31 and 31b on round/view-r31 (from round/view-r30 f2ea731 =
view 1.24.3's round; head 2c64c47), over the same SIMAI Framework pair
`ui-1528362d8563` (group build 26; ui-source `b11f57eed`). New behaviour
(the reason of a change, the reason window), hence a minor. Ports
`simai.property-view-port` 1.23.0 and `simai.dataview-port` 1.17.0 are
accepted ahead of the pair that carries them (ui-source `feat/ports-reason`;
since 31b in each component's supported list, `x-port.supports` and the
manifest's `host_port.supported_versions`, so a host declaring them is
taken); the declared contracts stay the pair's editions. Evidence: ui-control
`control/evidence/2026-12-07-view-r31`; accepted by DEV
(msg-6132871515374fac9ae0; `control/evidence/2026-12-07-view-r31-accept`);
release evidence `control/evidence/2026-12-07-view-1.25.0-release`.

- `sf-view-properties` 1.36.0: the reason of a change (owner decision C460,
  variant R-B). A host announcing `change-reason` gets a quiet «Указать
  причину» at the far end of the edit bar that opens the reason field above
  it; a record with `change_reason.required` shows the field open and
  required (quick edit then goes through the group); `reason` travels on
  group.save and record.save, through a confirmation, and refusals
  `reason_required` / `reason_invalid` keep the entries and the reason. A
  group edited in `sf-form` takes the required reason as its last field (its
  optional button waits for an sf-form footer place, ordered from SIMAI
  Framework). A delete the host confirms first, or one that requires a
  reason, is asked in the C39 window with the field. History: the reason is
  the event's note, a sealed one «Причина скрыта». The head's icon buttons
  are on step 1/2 (owner decision C461, amending C205 (2)).
- `sf-view` 1.47.0: a confirmation that asks the reason
  (`data.confirm.reason`) is the C39 question window (`sf-modal
  size="question"` with `sf-confirm appearance="window"`, red for a delete):
  the host's words on the plate, the field under them; a press keeps the
  window pending with the field read-only until the host answers and raises
  the write again with `confirm` and `reason`; a refusal for the reason keeps
  the same window with the host's words under the field; a new
  `confirm_required` asks in the same window. A confirmation without a
  reason keeps the view's own window.

## 1.24.3 — 2026-12-07

View round 30 and 30b on round/view-r30 (from main 3e79a1a = view 1.24.2;
head f2ea731), over the same SIMAI Framework pair `ui-1528362d8563`
(group build 26; ui-source `b11f57eed`); no Framework change. A record's
own action in the card head (owner decision C459) and the card head's
button gap, `sf-view-properties` 1.35.4. Fixes only, hence a patch.
Evidence: ui-control `control/evidence/2026-12-06-view-r30`; accepted by
DEV (msg-f3d287fff183462daed9;
`control/evidence/2026-12-06-view-r30-accept`); release evidence
`control/evidence/2026-12-07-view-1.24.3-release`.

- `sf-view-properties` 1.35.4 (docs): a record's own action -- «Добавить
  язык» of a site page whose languages are sections of its card -- stands
  in the card's head, before the star, the «⋯» and the close (owner
  decision C459, the study's variant «В»), not in the row of section tabs:
  the host's `sf-button-icon` in the slot `actions` (size 1/3 in a panel,
  as the close; in place the card's own size, as its «⋯») opens the host's
  own `sf-menu-context`. The same place with the sections as tabs, as a
  column on the left and on a phone, left to right and right to left. The
  docs say how; the browser probe `property-view-head-action` holds it by
  real presses.
- `sf-view-properties` 1.35.4 (round 30b, the acceptance's return): a card
  in place (on a page, no panel) drew its host actions and its «⋯» 12 px
  apart (`gap-1`); they are one group of buttons and now stand on
  `--sf-space-1/3` as in the panel's head (4 at a desktop, 8 on a phone,
  C105 H5). The probe measures the gap to the next button in every scene.

## 1.24.2 — 2026-12-06

View round 29 and 29b on round/view-r29 (from main 73c4ca4 = view 1.24.1;
head 40c2758), over the same SIMAI Framework pair `ui-1528362d8563`
(group build 26; ui-source `b11f57eed`); no Framework change. Two touch
fixes of `sf-view-properties` on a record page at 390. Fixes only, hence
a patch. Evidence: ui-control `control/evidence/2026-12-06-view-r29`;
accepted by DEV (msg-296a63e43ca64645b06d); release evidence
`control/evidence/2026-12-06-view-1.24.2-release`.

- `sf-view-properties` 1.35.3, phone (390): a sideways touch swipe over the
  fields of a record page (no panel) turns to the next or the previous
  section, as it does in the panel. The rule that let the fields keep the
  move (`touch-action: pan-y`) was read through the panel's
  `data-sections-layout`, which a record page does not have, so the browser
  took the move as its own pan and cancelled the swipe (DEV's r28
  acceptance, finding 3). The fields now carry their own mark.
- `sf-view-properties` 1.35.3, record page: a vertical drag (or a wheel)
  inside a card the page gives no set height scrolls the page again. The
  card contained what was left of every gesture (`overscroll-behavior:
  contain`); as tall as its content it had nothing to scroll, so the page
  could not be scrolled from inside it at all. Only the sideways rest is
  contained now (no browser back or forward past the first or the last
  section); a card with a set height still scrolls itself first.
- `sf-view-properties` 1.35.3 also names the round 28 code shipped in
  1.24.1 under 1.35.2 (phone tabs into view, tabs bar and feed line inside
  the panel scroller); a stylesheet comment there says 12 px, as measured,
  not 24.

## 1.24.1 — 2026-12-06

View round 28 on round/view-r28 (from main a11ebf0 = view 1.24.0; head
0a27c3c), over the same SIMAI Framework pair `ui-1528362d8563` (group
build 26; ui-source `b11f57eed`); no Framework change. Two phone defects
of `sf-view-properties` at 390 (DEV msg-095a0309e0674e558d4d). Fixes
only, hence a patch. Evidence: ui-control
`control/evidence/2026-12-05-view-r28`; accepted by DEV
(`control/evidence/2026-12-05-view-r28-accept`); release evidence
`control/evidence/2026-12-06-view-1.24.1-release`.

- `sf-view-properties`, phone (390): a section chosen by the host, a swipe or
  a new language now scrolls its tab into view; it stayed off the row's edge
  (DEV msg-095a0309e0674e558d4d, 1). The tabs' own action `go-to` does it.
- `sf-view-properties`, phone, right to left: the section tabs bar no longer
  reaches past the panel's scroller, which Chrome scrolled by the bleed and
  pushed the fields past the right edge (DEV, 2). The first tab keeps its
  place on the head's axis. The feed's pinned line had the same overreach:
  it no longer runs under the scrollbar's gutter at its end, where it cut
  «1 из 4», nor past the right edge right to left.
- The empty band under the phone tabs with a mouse is the Framework's
  `sf-tabs overflow="scroll"` scrollbar; it is reported to the Framework
  and not changed here.

## 1.24.0 — 2026-12-04

View round 26 on round/view-r26 (from main 517f799 = view 1.23.1; head
80cfde9), built and accepted over the SIMAI Framework pair
`ui-22467e65a6a9` (group build 25), released over the pair
`ui-1528362d8563` (group build 26; ui-source `b11f57eed`). The notes of
DEV's r25 acceptance, the history gaps H-2 of the record history study
and Larena C97-2 / C97-3 / 9b. New attributes, hence a minor version.
Evidence: ui-control `control/evidence/2026-12-04-view-r26/README.md`;
accepted by DEV after the R1 fix
(`control/evidence/2026-12-04-view-r26-r1-recheck`); release evidence
`control/evidence/2026-12-04-view-1.24.0-release`.

- The pair: `package/framework.lock.json` and `set.json` pin ui-source
  `b11f57eed`, the source of `ui-1528362d8563`. The set's package core
  carries the pair's field renderers 1.32.2: an include value on a record
  card is framed as code from its first frame (no 12 px jump when the
  highlighting arrives; GB26 item 3).
- `sf-view-board` 1.5.5, `sf-view-cards` 1.7.1, `sf-view-calendar` 1.3.5:
  the provenance of `field-renderers/index.js` follows the pair; their own
  code and markup are unchanged.
- `sf-view` 1.46.0: a view picked from the views menu opens on a host that
  lists its views without `saved-views`: the list switches to the view's
  kind and asks one query naming the view (before, the head kept the old
  view's name and kind).
- `sf-view` 1.46.0: a list whose default view is a board no longer moves on
  a cold load: the first paint holds until the stored kind is laid, and the
  skeleton is drawn for that kind (CLS 0.15-0.30 to 0 on the polygon).
- `sf-view` 1.46.0: `bulk-actions` as a JSON attribute, the same list of
  `{id, label}` as the `bulkActions` property, so server markup can write
  it; a value that is not such a list is said in the console and not taken;
  removing the attribute removes the actions it gave (Larena C97-3).
- `sf-view` 1.46.0: an optional `page-sizes` attribute on `sf-view` itself
  (comma-separated); without it the sizes stay 10, 20, 50, 100 (Larena
  C97-2).
- `sf-view-properties` 1.35.2: a card that may edit asks the Loader for its
  fields' edit controls before «Изменить» is pressed, so Chrome no longer
  warns that the preloaded scripts were not used.
- `sf-view-properties` 1.35.2: the record's history tells its failures
  apart (H-2): a first page that fails says so with «Повторить»; a refusal
  for access says there is no access, without a retry; a host that does
  not offer history hides the entry; a later page that fails keeps the
  events read and shows a line with «Повторить» in place of «Показать
  ещё». The timeline's own gaps (H-1) stay with the Framework.
  The keyboard stays in the history: after «Повторить» the focus is on the
  first new event; where «Показать ещё» fails it is on the inline
  «Повторить» (DEV r26 acceptance R1; it fell to the page before).
- `sf-view-table` 1.42.1: Enter in the table's own search runs the search at
  once instead of after the pause (Larena 9b).
- `sf-view` 1.46.0: Enter in the list head's search runs it at once too
  (DEV r26 acceptance O1).
- Row hover already redraws only the two rows' actions cells (round 24);
  round 26 adds a browser probe on a table with a «Действия» column.

## 1.23.1 — 2026-12-04

View round 25 on round/view-r25 (from main e368613 = view 1.23.0; head
6532b06), over the SIMAI Framework pair `ui-22467e65a6a9` (group build 25;
ui-source `4b03a636d`). Fixes only, hence a patch. Evidence: ui-control
`control/evidence/2026-12-03-view-r25/README.md`; accepted by DEV with no
returns (`control/evidence/2026-12-03-view-r25-accept`); release evidence
`control/evidence/2026-12-04-view-release`.

- The pair: `package/framework.lock.json` and `set.json` pin ui-source
  `4b03a636d`, the source of `ui-22467e65a6a9`.
- `sf-view-properties` 1.35.1: a short choice keeps its row by the pair's
  own rule (sf-input-choice 1.12.3, FK-11 / C165): View's own
  `flex-direction: row` of round 24 (VL-64, option (a)) is removed; the
  options stay on one line and wrap only where they do not fit.
- `sf-view` 1.45.1: «Сохранить» of a changed view shows only where the host
  declares the write: a shared view for everyone with the right and
  `shared-saved-views`, else the person's own version with `saved-views`,
  else no «Сохранить» (a changed setting is then the person's at once).
  «Для всех» in the new view's window needs `shared-saved-views` too. On the
  default polygon «Сохранить» of a changed shared view said the host does
  not support the action (DEV msg-49f34c84).
- `sf-view` 1.45.1: the list head row is laid again at the start of the
  next frame, so the first painted frame is the final one: on a cold load
  the row's start and end no longer trade places once (CLS 0.09 at 1440
  on the polygon; DEV r24 acceptance N4).
- `sf-view-flow` 1.4.1: provenance only, the Framework's
  `confirm-surface.js` it builds in gained the waiting state.

## 1.23.0 — 2026-12-03

View round 24, the parts a-d merged on round/view-r24 (from main 33384b2 =
view 1.22.0) with the integration fixes on top (round/view-r24 d077cc1),
over the SIMAI Framework pair `ui-a2bff293ba2a` (group build 23; ui-source
`bb3b4cd81`, the same pin as 1.22.0); no Framework change. Accepted by DEV
(ui-control `control/evidence/2026-12-03-view-r24-accept`); release
evidence `control/evidence/2026-12-03-view-release`. New behaviour and
minor component versions, hence a minor version. One number per component: `sf-view` 1.45.0 (a, c, integration),
`sf-view-table` 1.42.0 (a, b, integration), `sf-view-properties` 1.35.0
(d, integration), `sf-view-cards` and `sf-view-flow` as part c and d set
them. Evidence: ui-control
`control/evidence/2026-12-02-view-r24-integration`.

### Integration

- Ruling (DEV, at the acceptance): a host that hands no saved views keeps a
  setting changed in «Вид» or «Поля» at once; it gets no «Сохранить» of its
  own. Only a current saved view's changes wait for «Сохранить».
- `sf-view` 1.45.0: a view handed with a stored layout opens in it after a
  reload even though the first draw named the drawn kind in the query; only
  a switch, a printed query or a query patch naming a kind counts as a
  choice (R19-save-kind). The table's button in the views row is «Поля»,
  the word every other kind has (it was «Колонки»). A host that hands no
  saved view has no «Сохранить» to wait for: a setting changed in «Вид» or
  «Поля» is the person's at once there, as before R19 (it was lost on the
  next load). The list head no longer gets 12 px (8 on a phone)
  shorter when the Framework's code comes late on a slow line: the «Поля»
  window waiting for its code took one more gap of the head until then, and
  the table moved up when it came (first paint on a slow line).
- `sf-view-table` 1.42.0: the row under the pointer draws its own actions
  cell (and the one it left) and nothing else; the whole table was drawn
  again for each row the pointer crossed (~50 ms a row). It no longer
  writes retired names: the row menu's glyph has `pointer-events-none`
  (was `pointer-event-none`, C268) and the delete action's icon button
  `status: 'danger'` (was `'error'`); the pair draws both the same, so
  nothing looks different and the page notes no deprecation for them.
- `sf-view-properties` 1.35.0: a short choice keeps its row in every
  editor and wraps only where it does not fit, also below 24rem (VL-64
  with FK-11, option (a), agreed by DEV); rows under a group edited in
  place no longer move. The panel's «⋯» stands while the record loads
  (a record of more than one section has «Разделы» in it, C456), so the star
  and the host's actions no longer move 32 px when the sections come
  (first-paint gate, the panel at 390).
- `sf-view-board` 1.5.4, `sf-view-calendar` 1.3.4 and the round's numbers of
  `sf-view`, `sf-view-table`, `sf-view-properties`, `sf-view-cards`: the
  stylesheet comments (the .css files and sf-view's own shadow-root sheet
  in index.js) are in English; they quoted the Russian UI words and were
  read in the shadow root on English pages (P2 of the English
  re-acceptance). No rule changed.

### Part a

View round 24, part a (round/view-r24-a, from main 33384b2 = view 1.22.0):
the saves of the r22 batch, owner decision C440 (remarks R6, R17, R19;
register VL-105, VL-119, VL-115). Over the SIMAI Framework pair
`ui-a2bff293ba2a` (ui-source `bb3b4cd81`); no Framework change. Not
released; package 1.23.0 is a candidate. Evidence: ui-control
`control/evidence/2026-12-02-view-r24-a`.

- `sf-view` 1.45.0: «Сохранить» of a changed view saves it at once, no menu
  behind it; «Сбросить изменения» is its own button beside it (R6, C440). A
  setting changed in «Вид» shows at once and waits for «Сохранить»; the
  reset draws the saved state again and writes nothing; a view handed
  with a stored layout opens in it (a saved «Канбан» after a reload) (R19). «Фильтр»
  stands alone: a chosen set that changed gets «Сохранить» (writes into
  it) and «Сбросить изменения»; with no set, «Сохранить фильтр» asks the
  name, suggested from the conditions; «Сохранённые» ends with «+ Сохранить
  текущий как новый», off without conditions; another set over unsaved
  conditions shows «Несохранённые условия убраны · Вернуть»; each window
  under its pressed trigger, one at a time (R17, C440).
- `sf-view-table` 1.42.0: `setTableView(patch, {keep: false})` shows a look
  without writing it; `commitPendingView()` and `clearPendingView()`.

### Part b

View round 24 b (round/view-r24-b, from main 33384b2 = view 1.22.0), over the
SIMAI Framework pair `ui-a2bff293ba2a`; no Framework change. Not released.

- `sf-view-table` 1.42.0: the column window has the tabs «Компьютер» and
  «Телефон» in its header in place of the per-row «На телефоне» switch (R18,
  owner decision C457, variant B); «Телефон» is one column of boxes for the
  phone row's fields, the title and the state ticked and unavailable.

### Part c

View round 24, part c (round/view-r24-c, from main 33384b2 = 1.22.0): the
r22 batch items R10 and the rest of C443. Over the SIMAI Framework pair
`ui-a2bff293ba2a`; not released.

- `sf-view` 1.45.0: a board, the cards and the calendar have «Поля» where
  the table has «Колонки» -- the Framework's fields panel with its search,
  ticking the fields the kind draws; their «Вид» keeps the kind's own
  settings and no longer lists the card fields (R10, VL-109); «Сбросить»
  in the panel brings back the fields of its opening, as the table's
  column window does. sf-view-open
  carries the picture a card showed (C443).
- `sf-view-cards` 1.7.0: a press on a card that browses its pictures opens
  the record at the picture shown: sf-view-cards-open carries `picture` and
  `picture_src` (C443). The options description no longer names rule ids.
  The picture marks are the owner's choice E: thin segments just above the
  photo's bottom edge over a soft shade only beneath them, hidden at rest,
  shown under the mouse, on a touch while browsing and as a short hint.

### Part d

View round 24 d (round/view-r24-d; ui-control
`control/evidence/2026-12-02-view-r24-d`), from 1.22.0 over the pair
`ui-a2bff293ba2a`. Not released.

- `sf-view-properties` 1.35.0 (C456, R47): a record's sections read as one
  feed. On a phone the tab strip gives way to a line pinned under the head
  with the current section's name and «n из N»; a press on it opens the
  jump list. On a wide screen the column is the table of contents over the
  feed, its selection following the scroll. One section at a time stays
  for a wide record of more than eight sections and as the person's choice
  in ⋯ → «Разделы» (Авто, Лента or Оглавление слева, Один раздел на
  экране), kept per width class in SF.Preferences; switching keeps what was
  typed. A host that writes `sections-as` keeps the way it wrote, and its
  head: ⋯ offers «Разделы» on records left to auto. On the record page the section is written in the address
  (`#section`).
- `sf-view-properties` 1.35.0 (C165, FK-11): a choice or choices field of
  up to three short options (each up to 20 characters, no hint) is a row of
  radios or checks in the whole-record editor as in a group's editing; more
  options keep the field's dropdown. A group holding a choice SIMAI
  Framework sf-form would draw as its own group of radios (a column from
  the fourth option; three beside its label, a column again at 768) is
  edited in the card's own form, so the same field looks the same in every
  editor and at every width, until sf-form follows the same rule.
- `sf-view-flow` 1.4.0: shares the field renderer above (relation
  cl-input-choice); no behaviour change of its own.

## 1.22.0 — 2026-12-02

View round 23 V7 (round/view-r23 4712de5; ui-control
`control/evidence/2026-11-30-view-r23-v7`, accepted by DEV in
`control/evidence/2026-11-30-view-r23-v7-accept`) and phase B, items V2-V6
of the r22 batch plan (round/view-r23b c2536f6, from 4712de5; ui-control
`control/evidence/2026-12-01-view-r23b` and `-r1`, accepted by DEV in
`control/evidence/2026-12-01-view-r23b-accept`; release evidence
`control/evidence/2026-12-02-view-release`), merged with main (1.21.0).
Built over the group build 23 candidate (ui-source integration/gb23
`93b77f94ad38`) and pinned on the SIMAI Framework pair `ui-a2bff293ba2a`
cut from it (group build 23; ui-source `bb3b4cd81`, npm
`@simai-studio/ui@5.20261201.1039`, core.runtime 1.74.0); the set still
declares core.runtime 1.69.0 or newer. New behaviour (the group actions'
row, the record's head D, the cards' picture browsing) and minor
component versions, hence a minor version (V7 was a 1.21.1 candidate, not
released).

- Pinned on the pair ui-a2bff293ba2a: the SIMAI Framework parts in the
  set's package core (view-common) follow it. Nothing to change for a host.
- `sf-view` 1.43.0 (V7): the cards' «Вид» has «Листать фото при
  наведении» where the cards have a cover (C443, R15); the cards' first
  paint draws size S one card a row on a phone (R12, VL-111).
- `sf-view-cards` 1.6.0 (V7): one card a row on a phone (R12, VL-111); a
  card browses its record's pictures, at most five, by the pointer's place
  and a sideways swipe, off by default (C443, R15, VL-114).
- `sf-view-board` 1.5.3 (V7): the card «⋯» is a plain icon button (R39,
  VL-121).
- `sf-view` 1.44.0: group actions as a row of their own under the views row,
  sticky under the head, marks kept after an action with the row's notice
  (C441, C453, V-R55-1); outline toggles (C439); the stuck head's top inset
  (R13); the filter window's tabs as its header bar (R40, C447) and its
  lists to the window's edge (R41); the field list offers what the filter
  standard offers (VL-146); one reset path clears the saved filter
  (V-R54-2); the first frame keeps the list's last shape on the same width.
- `sf-view-properties` 1.34.0: panel head D (C451); the phone's section tabs
  as the head's bar, the strip scrolling edge to edge (R48, VL-98); field rows 8 apart in reading (C442); `complex`
  drawn (FK-2), percent scale and meter, the meter's number in the row's text (FK-3, VL-90), money `currencyDisplay`
  (FK-4), rows' buttons 8 apart (FK-9), text values on the label's line
  (FK-7); one scrollbar edge at phone width.

## 1.21.0 — 2026-11-30

View round 23 phase A (round/view-r23 08bb5cd, from main 44dcb08 = view
1.20.2; ui-control `control/evidence/2026-11-30-view-r23a`, accepted by DEV
in `control/evidence/2026-11-30-view-r23a-accept`; release evidence
`control/evidence/2026-11-30-view-1.21.0-release`): the areas
round/view-r23-v1, -v8 and -v10, one after the other, merged. Over the
SIMAI Framework pair `ui-23a7f858ed53` (group build 22; ui-source
`397ac67a7`, core.runtime 1.72.0); no Framework change; the set still needs
core.runtime 1.69.0 or newer. New behaviour
(«Строки» with three steps, the «На телефоне» switch), hence a minor
version.

- `sf-view-table` 1.41.0: rows «Компактные» 32, «Обычные» 40, «Широкие» 48
  without a density island (C446; the phone's list keeps 52, C457); one
  column list with a «На телефоне» switch (VL-82); the box column centred,
  the gear and every «≡» plain, the gear's window under the gear (C445), a
  trigger id per control; a focus in the empty state no longer throws the
  side rail to its far end (V-R54-1); the empty brick's room above and below
  and no hover on its row (V-R54-3); the head's box and gear on the rows' x;
  no whole-table render on row hover where no row buttons are drawn.
- `sf-view` 1.42.0: «Широкие» in the head's «Вид»; the first paint holds
  every part's size and place, the box column when bulk actions are given,
  and fits 390 (C454); a filter field chosen with no condition is its chip
  at once, asked in the background, and an answer with the same rows and
  columns does not draw the table again (V-R53).

## 1.20.2 — 2026-11-29

View round 22 (round/view-r22 eb55f29, from main 3b4423f = view 1.20.1;
ui-control `control/evidence/2026-11-28-view-r22`, accepted by DEV;
release evidence `control/evidence/2026-11-29-view-1.20.2-release`): two
fixes, register VL-37 (the first press on the next page after marking
rows) and the record page 4 px wider than the screen at phone widths.
Over the SIMAI Framework pair `ui-da57c86bfa12` (group build 21; ui-source
`a3c7589a8`, npm `@simai-studio/ui@5.20261128.1600`, core.runtime 1.71.0;
round 22 was built over `ui-4f5678e8c0ed`, the release is pinned on the
newer pair); the set still needs core.runtime 1.69.0 or newer. Fixes
only, hence a patch version.

- Pinned on the pair ui-da57c86bfa12: the SIMAI Framework parts in the
  set's package core (view-common) follow it; the only change there is the
  preferences module's two new exports (`PREPAINT_READER`,
  `STORAGE_PREFIX`, group build 21, decision C438). Nothing to change for
  a host.
- `sf-view-table` 1.40.2: the table keeps its height while it measures its
  columns. It was shorter for that moment, so a face that came late (the
  icon subset, a webfont) threw a page scrolled down to the pager back to
  its top and the next press landed on a row (register VL-37: after marking
  rows the first press on the next page was lost under load).
- `sf-view-properties` 1.33.2: the last button of the line under a record's
  title keeps its touch hit area inside the record; a record on its own page
  at phone widths was 4 px wider than itself in editing and arranging.

## 1.20.1 — 2026-11-28

View round 21 (round/view-r21 e0ac1c8, from main 17436f4 = view 1.20.0;
ui-control `control/evidence/2026-11-27-view-r21`, accepted by DEV;
release evidence `control/evidence/2026-11-28-view-1.20.1-release`): the
four items left open by 1.20.0 (VL-90 scale text on the label's baseline,
the record page's action bar as wide as the record, the whole-record
editor's «Сохранить» / «Отмена» sticky, the row menu takes the focus). Over the SIMAI Framework pair `ui-4f5678e8c0ed`
(ui-source `1b1b9ea75`, npm `@simai-studio/ui@5.20261127.1637`, core.runtime
1.70.0); the set still needs core.runtime 1.69.0 or newer. Fixes only,
hence a patch version.

- `sf-view-properties` 1.33.1:
  - a scale value («Оценка клиента») writes its text at the value's size
    and line through sf-progress-scale's public text variables (1.5.0 of the
    pair), so the label and the value share one baseline at 1440; the row
    stays 40 px (VL-90);
  - a bar of actions under a record on its own page is as wide as the record (it
    was 16 px wider, 12 at 390, and a record that scrolls itself drew a
    sideways scrollbar);
  - on the record's own page «Сохранить» / «Отмена» of the whole-record
    editor hold the window's bottom while the record is in view, as the
    arranging bar does.
- `sf-view-table` 1.40.1: the row menu «≡» takes the focus into its first
  item when it opens and gives it back to the «≡» when it closes, by mouse
  and by keyboard; the table no longer pulls the focus back to the row.
- `sf-view` 1.41.1, `sf-view-board` 1.5.2, `sf-view-cards` 1.5.4,
  `sf-view-calendar` 1.3.3, `sf-view-flow` 1.3.2: repinned on the pair
  (field renderers 1.30.3, group build 20 menus; the flow's «ask»
  first-paint snapshot written again); their own code and markup are
  unchanged.
- Known issues, open in this release (next View round):
  - At 390 the record on its own page is 4 px wider than the screen
    (370 over 366) in edit and while arranging, from its title row (the
    same on 1.20.0).
  - The owner remarks register check VL-37 (page marks of the list) is
    load-sensitive: it fails now and then under load on 1.20.0 too.

## 1.20.0 — 2026-11-27

View round 20 (round/view-r20 4cd1b98, from main 2b0a19f = view 1.19.1;
ui-control `control/evidence/2026-11-26-view-r20`, accepted by DEV in
`control/evidence/2026-11-27-view-r20-acceptance-2`; release evidence
`control/evidence/2026-11-27-view-1.20.0-release`): the five
returns of the round 19 acceptance (register VL-95..VL-99). Over the same
SIMAI Framework pair `ui-73df5d1b4d4c` (ui-source `5e30b946fd0e`, npm
`@simai-studio/ui@5.20261125.1855`); the set still needs core.runtime
1.69.0 or newer. New public behaviour: a record on its own page draws its
own grey ground (VL-85), hence a minor version. `sf-view` 1.41.0,
`sf-view-table` 1.40.0, `sf-view-properties` 1.33.0, `sf-view-flow`
1.3.1; `sf-view-board` 1.5.1, `sf-view-cards` 1.5.3 and `sf-view-calendar`
1.3.2 unchanged.

- `sf-view-properties` 1.33.0: «Настроить вид» draws the record as reading
  draws it (study S-B variant A, SB-C15, VL-95): at a desktop width the
  label stands beside its value in the label column, the value starts where
  reading starts it (201 px from the group's edge in a panel, not 61), a
  one-line row is the control height (40, not 72), the groups are on the
  card surface with reading's inset, and the columns are reading's (two
  only from 44rem of the fields' room). On a phone the label stays over its
  value, the value under the label's words. The handle stands in the
  label's cell.
- `sf-view-table` 1.40.0: «Плотность → Компактная» lowers the rows below
  60rem in a compact area too (VL-96): the phone's list of records goes
  from 52 to 44 and back with «Обычная». A tablet table's one-line rows
  stay at the height of the row menu «≡» (the SIMAI Framework's density is
  a desktop one).
- `sf-view` 1.41.0: «Сохранить» of a changed view opens an ordinary menu
  («Сохранить для всех» where allowed, «Сохранить как новое», «Сбросить
  изменения»), the page's one menu as every other menu of the head, not a
  panel of buttons across its width (VL-99); on a phone the same menu.
- VL-97 (the phone kind menu after `?kind=board`) and VL-98 (the phone
  record section tabs take a 44 px press) pass on view 1.19.1 over this pair
  already; nothing changed for them.

DEV additions to the round (VL-85, VL-90, VL-93, VL-22, the VL-95 record page):

- `sf-view-properties` 1.33.0 also: «Отменить» of arranging reads the
  record again when something was moved, so a field hidden and cancelled is
  back on the next «Настроить вид» (VL-93; a read, no view write). A group
  edited in place has its «Сохранить» and «Отмена» under its last row,
  inside the group (SB-C13, VL-90), not in the panel's foot. A person field
  whose choices come with the field (`options`) is edited from that list
  where the host has no field-options picker (VL-90). Rich text in a row has
  no outer paragraph margins: a one-line «Описание» is a 40 px row with its
  text on the label's line. A record on its own page draws its own grey
  ground (`--sf-surface-area`, the panel's inset, the surface radius) under
  its white groups (VL-85, DEV decision 2026-11-26).

Round 2 (the acceptance return, DEV decision 2026-11-27):

- `sf-view-properties` 1.33.0: the grey ground is drawn only when the record
  is the page: not a panel, and no other component above it (across shadow
  roots). Inside another component, a chat message of Chat 1.1.1 among them,
  the record draws no ground and measures as in 1.32.1 (view 1.19.1): the
  chat card 154 px at 1440 and its edit card unchanged, light and dark.
- `sf-view-properties` 1.33.0: while arranging, a text value («Название»,
  an empty «Комментарий») stands on its label's line in the control height,
  as the other values do; the arranging bar is sticky at the bottom of the
  record's own scroll area (it holds the window's bottom where the page gives
  the record the window's height).
- `sf-view-table` 1.40.0 also: code in a cell (an include field's first
  line) is one line with an ellipsis, so the row stays 40 (VL-22). A table's
  own rows in a compact area keep the normal ladder below 60rem (C146 (1));
  only the phone's list of records steps there.
- `sf-view-flow` 1.3.1: the person field with inline choices, through the
  set's shared field value.
- Not changed, waiting: the scale value «40 %» is the renderer set's 14 px
  text in a 16 px row (the SIMAI Framework field renderers draw the scale at
  size 1); VL-72 and the avatar rows of VL-90 measure the avatar's initials
  as the cell's text (the head and the name are on their lines).
- Known issues, open in this release (next View round; the same on 1.19.1):
  - In whole-record edit and while arranging, the record's action bar is
    16 px (12 at 390) wider than the record, so a record that scrolls
    itself shows a horizontal scrollbar under the bar.
  - The whole-record editor's «Сохранить» / «Отмена» are not sticky to
    the window.
  - The row menu «≡» does not close on Escape after a mouse open (the
    SIMAI Framework menu, group build 20).
  - VL-90: the scale value text in a record row (the SIMAI Framework
    field renderers, group build 20).

## 1.19.1 — 2026-11-25

The include field fix over the SIMAI Framework pair of group build 19
(ui-control `control/evidence/2026-11-25-view-1.19.1-release`).

- Over the SIMAI Framework pair `ui-73df5d1b4d4c` (ui-source
  `5e30b946fd0e`, npm `@simai-studio/ui@5.20261125.1855`, core.runtime
  1.69.0). The set needs core.runtime 1.69.0 or newer (was 1.68.0).
- The include field no longer stops the record card from drawing when it
  moves to the next record («Cannot set properties of null (setting
  'data')», View round 19 include-w1): the set's package core
  (view-common) now carries the pair's field renderers 1.30.2, whose
  include view owns no lit DOM. The same package core carries the pair's
  menu opener, which waits for the context menu's code on a press.
- `sf-view` 1.40.1, `sf-view-table` 1.39.1, `sf-view-properties` 1.32.1,
  `sf-view-board` 1.5.1, `sf-view-cards` 1.5.3, `sf-view-calendar` 1.3.2
  (patch: their Framework copy or its provenance follows the pair; their
  own code and markup are unchanged); `sf-view-flow` 1.3.0 unchanged.
- The owner remarks register over this build and pair: VL-77 (the split
  button divider) now passes with the pair; see the release evidence for
  the counts.
- Known issues, open in this release (next View round):
  - Customize mode and the record card do not yet agree.
  - Density at 390.
  - The kind menu after `?kind=board`.
  - The phone section tabs are 36 px high.
  - The «Сохранить» menu is to be a plain menu.
  - The email field type on the site (the site's side).

## 1.19.0 — 2026-11-25

View round 19 (round/view-r19; accepted on 2026-11-25: ui-control
`control/evidence/2026-11-25-view-r19-acceptance`); the round's entry
below.

- Over the SIMAI Framework pair `ui-3963bfe39302` (ui-source
  `96234dd717fb`, npm `@simai-studio/ui@5.20261124.2316`, core.runtime
  1.68.0). The set needs core.runtime 1.68.0 or newer (was 1.67.0).
- `sf-view` 1.40.0, `sf-view-table` 1.39.0, `sf-view-properties` 1.32.0,
  `sf-view-flow` 1.3.0, `sf-view-board` 1.5.0, `sf-view-cards` 1.5.2,
  `sf-view-calendar` 1.3.1.
- The owner remarks register over this build and pair: 82 pass, 1 fail
  (VL-77, the SIMAI Framework's: the split button divider, group build
  19), 6 superseded, VL-69 not built, 9 open (no register check yet).
- Known issues, open in this release (next View round unless named):
  - VL-77: see above; it goes with the next SIMAI Framework pair.
  - The include field error in the record panel and S-A 2's per-column
    phone switch: see the round's entry below.
  - Customize mode and the record card do not yet agree.
  - Density at 390.
  - The kind menu after `?kind=board`.
  - The phone section tabs are 36 px high.
  - The «Сохранить» menu is to be a plain menu.

### view round 19

View round 19 (round/view-r19, from main 3b010b7 = view 1.18.0): the owner
remarks VL-76..VL-94 on the View review page and the studies S-A (phone)
and S-B (record card) as decided. Over the SIMAI Framework pair
`ui-3963bfe39302` (ui-source `96234dd717fb`, npm
`@simai-studio/ui@5.20261124.2316`, core.runtime 1.68.0); the set needs
core.runtime 1.68.0 or newer.

- `sf-view` 1.40.0: «Дублировать» for «Сохранить копию» (VL-79). A view
  that differs from its save shows «Сохранить» with «Сохранить как новое»
  and «Сбросить изменения» in its menu, nothing when unchanged (VL-80).
  «Вид» shows the applied density after an outside change (VL-76). On a
  phone the filter button stands at the row's end and «Колонки» stays as an
  icon (VL-83), the chip row scrolls (VL-89), and «Вид» leaves out
  «Текст в одну строку» and «Линии между столбцами» (S-A 1). The narrow
  kind menu marks the current kind with `aria-checked`.
- `sf-view-table` 1.39.0: the header gear opens the column settings at the
  gear (VL-81); the table no longer moves down when they open.
- `sf-view-board` 1.5.0: the card menu closes, no hang (VL-88). On a phone
  «Выбрать» / «Готово» and a long press choose cards (S-A 4); boxes and
  lane tabs are hit over 44 on a coarse pointer; no empty box slot on a
  fine pointer.
- `sf-view-properties` 1.32.0: the record card variant A, arranging draws
  what viewing draws, the draft save model C1 («Сохранить», «Сохранить для
  всех», «Отменить», «Мой вид», «Вернуть общий вид»), the saved layout
  carries its collection (S-B, VL-93). On a phone the sections are tabs on
  top with a sideways swipe (S-A 3). The stacked tab list no longer covers
  fields (VL-92). «Значок» from the tab menu works on the selected tab
  (VL-91).
- Known issues, open in this round:
  - An include field in the record panel throws «Cannot set properties of
    null» on the next record: the cause is in the SIMAI Framework
    (field-renderers include view replaced under lit); it goes back to the
    Framework.
  - VL-77 (the split button divider) is the Framework's GB19.
  - S-A 2's per-column «на телефоне» switch inside the one column list
    waits for a Framework sf-settings item with a secondary switch (GB19);
    the column list has no device tabs.

## 1.18.0 — 2026-11-24

View round 18 (round/view-r18; accepted on 2026-11-24: ui-control
`control/evidence/2026-11-24-view-r18-acceptance`); the round's entry
below.

- Over the SIMAI Framework pair `ui-b4f79e1c58b7` (ui-source
  `e59dbad1c108`, npm `@simai-studio/ui@5.20261123.1101`, core.runtime
  1.67.0). The set needs core.runtime 1.67.0 or newer (unchanged).
- `sf-view` 1.39.0, `sf-view-table` 1.38.0, `sf-view-properties` 1.31.2,
  `sf-view-flow` 1.3.0, `sf-view-board` 1.4.0, `sf-view-cards` 1.5.2,
  `sf-view-calendar` 1.3.1.
- The owner remarks register over this build and pair: 71 pass, 1 fail
  (VL-73, the SIMAI Framework's: record value tags 14 px on a 16 px record
  value, fixed in the Framework's next pair), 6 superseded, VL-69 not
  built, VL-O1 open for the owner.
- Known issues, open in this release:
  - VL-73: see above; it goes with the next SIMAI Framework pair.
  - VL-69: parts by one setting `parts` and the quiet line for a hidden
    filter are not built yet.
  - The folded head's kind menu marks the current kind with a check glyph
    only; its items carry no `aria-checked` (next View round).

### view round 18

View round 18 (round/view-r18, from main 517da06 = view 1.17.0): DEV's
returns on 1.17.0 (register VL-71, VL-74, VL-75, the r17 acceptance note
VO-2, the view site guide's V1-V4, and V5).

- `sf-view` 1.39.0: «Флажки» off (a chrome without `select`) with rows
  marked takes the bar away with the boxes and keeps the marks; the boxes
  back bring the marks and «Выбрано N» back (VL-71). A host without
  `personal-column-settings` keeps a «Колонки» change for the session with
  no notice, as 1.11.0 did (V1). A saved filter or a condition no longer
  marks the view «Изменено» (C414, V4). A board's «Вид» lists its lanes with
  a switch each, the way back for a hidden lane (V2). The saved filter marks
  «Общий» and «По умолчанию» are the size of the «⋯» beside them (VL-74).
  The chrome and head descriptions name «Колонки» and «Вид» (V3). The
  list's kind switch shows the kind drawn, whether a page's
  `layout="board"`, `view.switchLayout()` or a press drew it, and a press
  on another kind changes it (V5). The list's width crossing the phone
  line no longer raises the window's «ResizeObserver loop completed»
  notice: the head is rebuilt on the next frame.
- `sf-view-table` 1.38.0: on a phone the list row's second line (the words
  under the title, the sum and the date) is the row's text size, 14 / 20,
  secondary by ink only (VL-75); a list row's figures stand on its line
  (sf-badge `line="text"`).
- `sf-view-board` 1.4.0: «Скрыть колонку» names «Вид» as the way back;
  `laneChoices` and `showLane(value)` (V2); its width crossing the phone
  line no longer raises the «ResizeObserver loop completed» notice.
- `sf-view-cards` 1.5.2: keep-selection and all-selected descriptions as
  1.17.0 behaves (C413, V3).
- `sf-view-properties` 1.31.2: arranging stacked (a phone, a narrow panel)
  keeps a space step above «Вкладки», the hint starting where «Вкладки»
  does (VO-2).

## 1.17.0 — 2026-11-23

View rounds 14 to 17 with the modular step 1 (round/view-r14,
round/view-modular-1, their merge round/view-r15m, round/view-r15,
round/view-r16, round/view-r17; round 17 accepted on 2026-11-23 with no
return: ui-control `control/evidence/2026-11-23-view-r17-acceptance`); the
rounds' entries below. Versions 1.12.0 to 1.16.1 were candidates only and
were never published.

- Over the SIMAI Framework pair `ui-b4f79e1c58b7` (ui-source
  `e59dbad1c108`, npm `@simai-studio/ui@5.20261123.1101`, core.runtime
  1.67.0). The set now needs core.runtime 1.67.0 or newer (was 1.51.0).
- `sf-view` 1.38.0, `sf-view-table` 1.37.0, `sf-view-properties` 1.31.1,
  `sf-view-flow` 1.3.0, `sf-view-board` 1.3.1, `sf-view-cards` 1.5.1,
  `sf-view-calendar` 1.3.1.
- The owner remarks register over this build and pair: 67 pass, 0 fail
  (6 superseded, VL-69 not built, VL-O1 open for the owner).
- Known issues, open in this release:
  - VO-2 (low, older than round 17): at 390 in customise mode the hint «Ваши
    правки сохраняются сразу, только для вас.» starts left of «Вид» and
    «Вкладки» and touches «Вкладки» without a space step.
  - VL-69: parts by one setting `parts` and the quiet line for a hidden
    filter are not built yet.

### view round 17

View round 17 (round/view-r17, from round/view-r16 75d74a7, over
the pair `ui-b4f79e1c58b7`, ui-source e59dbad1c108, npm
`@simai-studio/ui` 5.20261123.1101; the set needs core.runtime 1.67.0 or
newer): VN-3 (register VL-12) and the set on the pair. Evidence: ui-control
`control/evidence/2026-11-23-view-r17/README.md`.

- `sf-view-table` 1.37.0: in a list whose «Показать ещё» follows the rows the
  sideways rail takes no room after the rows (VN-3). It was an empty 15 px
  strip at rest, so the button stood 27 under the last row (23 at 768); it
  is 12 now at 1440, 1280, 1024 and 768 and 8 on a phone. The rail keeps its
  scroll and its drawn bar, laid over the gap above the button without the
  page fill.
- `sf-view` 1.38.0: «Показать ещё» 12 under the rows at every desktop and
  tablet width (half a space step with a floor of 12, `--sf-b2`, as C77; it
  was 8 below 60rem), 8 on a list under 37.5rem; the skeleton follows. Its
  holder stands over the rail: a press on the button's top edge is the
  button's, the empty gap above it still reaches the rail and its bar.
- `sf-view`, `sf-view-table`: the Loader is read through its public calls of
  the pair: `SF.Loader.settled(tag)` for a display kind's module (no longer
  `SF.__internal.pendingTags`), and the table no longer hands a checked box's
  tick to the Loader (`adoptSelectionGlyphs` removed; group build 17 L1 shows
  it at once).
- `sf-view-table` 1.37.0, `sf-view-board` 1.3.1, `sf-view-cards` 1.5.1,
  `sf-view-calendar` 1.3.1: provenance of the Framework helpers
  `option-badge.js` and `field-renderers/index.js` follows the pair; the
  typed-cells probe reads a choice badge on the line of the row text (VL-54).
- The registry gives the board, the cards and the calendar `preview`: the
  pending entries of the passport test are gone.
- `sf-view-properties` 1.31.1: the record keeps its layout over the pair. On
  the whole screen «Изменить» keeps the two columns of reading, each label at
  its read place (VR13-2, C401): the pair's `sf-form` spans a start-labelled
  field across its grid, which moved «Клиент» 603 px left at 1440. The
  panel's foot bar keeps its own place under `sf-drawer`'s new content
  actions (D-SCROLL): it is no longer sticky with a negative margin, so
  arranging the view does not scroll the panel by 16 px.
- Browser probes follow the pair: the year marker's no-break space (A4), the
  settings drop line as `SF.Sortable`'s indicator (VR11-5), sections that
  never fold (`fold="never"`), the not-set ink composited in sRGB (C402).
- First-paint snapshots rewritten by `scripts/run-first-paint.mjs snapshot` over
  the pair (six files, no View markup change): the cards' choice badges are
  on the row text line (`line="text"`, the badge padding variable of the
  Pro option badge) and the flow's dates carry the year marker's no-break
  space (A4).

### view round 16

View round 16 (round/view-r16, from round/view-r15 bc08d40, over
the same pair `ui-b654460cad2a`): the returns VN-1 and VN-2 of the
acceptance of round 15. Evidence: ui-control
`control/evidence/2026-11-23-view-r16/README.md`.

- `sf-view` 1.37.1: on a desktop head the view strip keeps the display kinds'
  track at its own width (VN-1). With a record docked beside the list at
  1440 px the shrunk track measured less than its labels and sf-segmented
  folded itself into a select; the select took more of the line than the
  shrunk track and it unfolded, back and forth inside one frame («update loop
  limit reached», a «ResizeObserver loop»). The strip folds the kinds into its
  kind menu by its own measure, as since round 15. The cause in SIMAI
  Framework sf-segmented is written in the evidence.
- `sf-view` 1.37.1: «Сохранить представление» says what a view keeps — the
  presentation, the columns, the sort order and the page size, without the
  filter's conditions or the search (VN-2, owner decision C414; word
  `head-save-view-note`, ru and en). The saved filter's window keeps its note.

### view round 15

View round 15 (round/view-r15, from round/view-r15m f1f4d46, over
the same pair `ui-b654460cad2a`): the returns of the acceptance of
round 15m (VM-1..3), owner remarks register items VL-12, VL-48, VL-64, VL-65,
the bulk bar's size and owner decision C414. Evidence:
ui-control `control/evidence/2026-11-22-view-r15/README.md`.

- `sf-view` 1.37.0: the view strip keeps one line (VM-1). Where the display
  kinds no longer fit beside the views button, «Колонки» and «Вид» (a record
  docked beside the list narrows it), they fold into the strip's kind menu
  and come back when there is room; opening a record at 1440 no longer moves
  the rows down 40 px. «Сохранить представление» opens its own window (it
  opened the filter's), with the focus in the name field; Enter saves (VL-48).
  A view is saved without conditions (C414): `view.save` and
  `view.save_shared` carry the query without `filters`, `filters_chosen`,
  `saved_filter`, `search` and `page`. The bulk bar is the list head
  controls' size (the list's size, else 1/2), not a fixed 1. The view
  strip's line does not widen the head (`contain: inline-size`): at 768 px
  it pushed the page sideways and the list's observers looped (VM-2).
  Under a fixed page bar the list head and the table's head stick below
  `--sf-admin-shell-stick`, written by the Admin set's `sf-admin-shell`
  (its bar and the phone top line); without it nothing moves (AN-3).
- `sf-view-table` 1.36.0: the columns that fit, the pinned offsets and the
  sideways rail follow a width change in the next frame, so a record docked
  beside the list raises no «ResizeObserver loop» error (VM-2). The phone
  rows' list has no bottom inset: «Показать ещё» 8 px under the last row on a
  phone (VL-12).
- `sf-view-properties` 1.31.0: a value read in the record's list takes the
  height of the field it turns into (40 normal, 32 compact), and a group the
  card's own form edits is edited in place in the read list: «Изменить» moves
  no label and no row (VL-64, VR14-3, C401). «не заполнено» takes
  `--sf-on-surface-not-set` where the pair has it (VL-65, C402).
- Contract `simai.view-config/1` 1.1.0 (C414): a view keeps how to show, a
  saved filter what to show; `query.filter` is deprecated in a view (kept in
  the schema so 1.0 documents stay valid), §2a describes the saved filter.

### view round 15m (merge)

View round 15m (round/view-r15m): `round/view-r14` 940d3fc and
`round/view-modular-1` a9f1bef joined by a merge commit (no rebase), over
the same pair `ui-b654460cad2a`, with the returns of the acceptance
of modular step 1 (MOD1-1..5) and DEV's decision on RV4-3 (msg-1f111575).
r14's component code and modular step 1's bundling (the package core
`smart/view-common`, the lazy table, the bundles gate and budgets) both stay.
Every component either branch touched takes the next minor above both.

- `sf-view` 1.36.0. MOD1-1, MOD1-5: the list keeps its first paint until the
  shown kind's element (the table too) is defined and has drawn, with no time
  bound while the Loader is bringing it (it stops when the Loader says the
  module failed); on a slow line (300 ms, 750 kbit/s) the shift was 0.091
  (table), 0.055 (board), 0.127 (cards) and is 0. The cards' skeleton keeps
  one box when the Framework's skeleton sheet arrives (it shrank 4-8 px, shift
  0.0016 / 0.0098 before modular step 1 too). A switch to a kind still on the
  way holds its place the same way (an 8 s bound before). RV4-3: a record
  opened in the list's card opens over the list where docking the card would
  wrap the list head or turn the table into phone rows, and docks where the
  head stays on one row; opening and closing a record no longer moves the
  list (+44 px at 1440, +88 at 1280, phone rows at 1100 before).
  The list's bulk bar is drawn at size 1, the list head controls' size
  (DEV msg-1fd8b681; it took the list's size, 1/2 on the docs' lists).
- `sf-view-properties` 1.30.0: `docksBesideList()` and `dockWidth()` for
  sf-view's choice; a card sf-view opens over the list is not docked.
- `sf-view-table` 1.35.0, `sf-view-cards` 1.5.0, `sf-view-board` 1.3.0,
  `sf-view-calendar` 1.3.0, `sf-view-flow` 1.3.0: the merged line.
- Owner decision C413 (DEV msg-95e1e077): marks belong to the presentation.
  The table, the board, the cards and the calendar each keep their own marks
  over their pages and when the list comes back to them; a switch carries
  none (the C298 / LV2-2 carry is gone, VR14-1 is replaced); «Выбраны все N»
  stays the kind's own. No view-config change: the marks are not stored.
- Owner remarks register (DEV msg-3abb4a45): VL-07 the filter chips follow
  «Фильтр» and its bookmark on the same line and wrap after them; VL-12
  «Показать ещё» 8 px under the rows on a phone; VL-37 a page's marks come
  back when the person turns back to it; VL-49 «Фильтр» names the open saved
  filter, the default one too (C301 (2)).
- Returns of the r14 acceptance (DEV msg-afb6bff8). VR14-2: the row menu never changes the marks; rows keep
  aria-selected as their box says. VR14-4: phone rows of a list without row
  actions draw no «≡». VR14-5: one «Поля» in the column window, which opens
  from the head's «Поля» at the list's end (it covered 20 of 20 row handles).
  VR14-6: the footer's width mark is written in the next frame (the
  «ResizeObserver loop» error on a record open is gone). VR14-8: phone rows'
  label-value pairs on one grid, one field per line. VR14-3, part: an edited
  group keeps its read head, so the first row no longer climbs 28 px; the
  rows under a taller field (radios, 40 px fields in 48 px rows against 32 px
  read rows) still move and wait for DEV's choice of rhythm.
- Gates: the first-paint step runs `scripts/run-first-paint-slow.mjs` too (the
  slow-line case: table in markup, bare list, board, cards, calendar; 1440 and
  390; 3 runs; shift 0). The bundles gate fails a bundle it reads no module
  from (MOD1-2). A unit pins the shape of the SIMAI Framework internal
  `SF.__internal.pendingTags.settled` that sf-view and sf-view-table read
  (MOD1-3). `bundle-budgets.json` measured on the merged build (MOD1-4).

### view round 14

View round 14 (round/view-r14, from `round/view-r13` ccea5c6, with `main` 308b3be (the view 1.11.0 release) merged), over
the same pair `ui-b654460cad2a`: the owner decisions C403-C408
(DEV msg-3ed3de7b), the list study v2 returns LV2-2 and LV2-7
(msg-04ef4018), DEV's answers on round 13 (the cards' «Подгрузка», the
record's badge row), the owner's list review v3 (msg-2733819c: LV3-9, 11, 12,
13, 16, 20, 21, 23, 24) and the round 13 acceptance returns VR13-1 and VR13-2
with the owner's complaints of 2026-11-22, the list study v4 returns (LV4,
RV4). Numbers are above every branch of this set and of ui-pro, round/view-modular-1
(a9f1bef) included.

- `sf-view` 1.35.0. C404 the fixed list look (search framed, «Создать» and
  the data menu on, the presentation strip framed with «Колонки» and «Вид»,
  the footer the table's last band: range, pages centred, «По N» at the end,
  «Показать ещё» under the last row; a search that does not fit takes its own
  row). C405 «Вид» is the SIMAI Framework sf-settings drill menu with each
  kind's own rows, applying at once; the cards get «Подгрузка» (D1). C407 and
  LV3-23 the data menu and the saved filter rows use «⋯» (more_horiz); LV3-9
  its look is `head.menu` (outline, tonal, ghost; default outline). C408 the
  look applies to every list of the kind («Для всех моих списков» gone). LV2-2
  marks hold across pages and kinds; LV2-7 «Выбраны все N» reaches the cards.
  One bulk bar: under sf-view the list's bar stands for the table and the
  cards, the board keeps its own (it moves records) and the list's hides
  there. VR13-1: the cards keep the page row after a click switch. LV4-2 the
  head observes its parts once (no ResizeObserver loop); LV4-3 an emptied
  `bulkActions` clears the marks and the bar; LV4-7 a saved set's marks and
  «⋯» at the row end, the window kept open; LV4-14 one gap between the chips;
  LV4-21 marks kept across part switches; LV4-24 the search outlined again
  (1.11.0 filled it); LV4-25 the phone chip row scrolls with no track drawn;
  RV4-12 at 390 with the head off the rows are phone rows, not a squeezed table.
- `sf-view-table` 1.34.0. C406, LV3-21 the gear above «≡» is always there and
  opens the same window as «Колонки». LV3-20 no «Просторно», no «Для всех моих
  таблиц». LV3-11 «На телефоне» switches in the columns window
  (`phoneFields`); LV3-12 the phone row's roles no longer change the desktop
  table; LV3-13 the phone row formats its values by type and shows every fact
  (the due date fits); LV3-24 the phone status label for every status.
  RV4-2 the row menu marks nothing when nothing is marked; LV4-22 the head
  labels on their column's text line. A list without row actions draws no
  «≡» in the gear column; a resource list with quick actions keeps only its
  most worrying fact on a narrow width (C31); a keyless table keeps its look
  for the session.
- `sf-view-cards` 1.4.0. `keep-selection`, `all-selected`, `bulk-bar` and
  `selectAll(on)`: the marks of other pages, every record under the filter,
  and no bar of their own under sf-view. LV4-16 a field's label is 16 at size 1.
- `sf-view-properties` 1.29.0. C403 a side panel whose fields would keep less
  than 20rem beside the sections shows a rail of icons and names, below that
  the section list opening as a level with «←»; the interim tabs of C399 are
  gone. The full screen's section column fills its 12rem (was 99 px).
  VR13-2: «Изменить» on the full screen keeps the two columns of reading, each
  label on its axis (label x 0, was −403). The badge row of the record head
  sits on the line (1 px). LV4-12 the record drawer keeps the rail on the
  left; a block title is 16 at size 1/2 and 20 at size 1.
- `sf-view-board` 1.2.1. LV3-16 the card's box, title line and «⋯» on one
  line; RV4-11 the title on the fields' line, «⋯» on it.
- C402: the ink of «не заполнено» is unchanged (a SIMAI Framework token
  later); measured contrasts are in the evidence.

### view modular step 1

View modular step 1 (round/view-modular-1, from `round/view-r13` ccea5c6,
with `main` 308b3be, the view 1.11.0 release, merged),
over the same pair `ui-b654460cad2a`: the first step of the
C409 modularity study (DEV msg-8ccf829d, ui-control
control/research/2026-11-21-view-modular). Nothing an author sees changes.
Numbers are above every branch of this set (round/view-r14 included) and of
ui-pro.

- The package core `smart/view-common` (package.json `simai.core`, ui-builder
  libs/packageCore.js, as SIMAI Chart's chart-core): the code two or more View
  bundles share is built once and registered with the page's runtime; every
  other bundle takes it as `SF.runtimeModule("view/<module>", 1)`. That is the
  Framework field renderers (cell, view, edit and filter output, formats,
  conditions, the filter window, the rich-text subset, decimal, phone and mask),
  density, menu-open, preferences and the option badge, and what sf-view and
  sf-view-table share: the table's words and manifest actions. Each
  component's rule relates to `cl-view-common`, so the Loader fetches it
  first. A page that includes View bundles by hand adds
  `smart/view-common/js/view-common.min.js` before them.
- One allowed duplicate: sf-view-flow (preview) keeps its own copy of
  sf-view-properties' field value, set fields, money and conditions and of the
  Framework confirm surface with its date and number formats. In the core they
  would ride with every list (12 KB gzip more on a table-only list); bundled
  twice they cost only a page with a flow block and a record card together.
  `bundle-budgets.json` names it, with a gzip cap.
- `sf-view` 1.34.0: `cl-view-table` is a lazy relation, and the list asks for
  the current layout's element only: a list that shows the board, the cards or
  the calendar does not fetch the table; a switch to the table fetches it then.
  A table written inside a list (`<sf-view><sf-view-table slot="content">`)
  is still fetched at once: the Loader does not read the parts inside an
  element that is not defined yet, so the package core asks for it
  (`view-common/markup-table.js`), and a view whose script fails or comes late
  leaves the table drawing on its own as before (D2). Where a list that draws
  the table is on the page, `sf-view` is defined once `sf-view-table` is (or
  after 3 s), so the first paint is in the same order as with the eager
  relation (gate 24: 149 of 149, shift 0; the printed snapshots unchanged).
- `sf-view-table` 1.33.0, `sf-view-board` 1.2.0, `sf-view-cards` 1.3.0,
  `sf-view-calendar` 1.2.0, `sf-view-properties` 1.28.0, `sf-view-flow` 1.2.0:
  their imports of the shared code go through the core. `sf-view-table` also
  draws alone at once when the view's module failed before the table was
  defined (it read only the script errors after it). `sf-view` no longer
  warns of a row action without a catalogue entry before sf-view-table is
  defined (the projection is drawn again then).
- Gates: `scripts/check-bundles.mjs` (gates.sh step «bundles», after the
  build): no module of the set in two bundles but the allowed one, and each
  bundle's min.js.gz and min.css.gz within its budget in `bundle-budgets.json`.
- Sizes (JS + CSS gzip, KB of 1024 bytes): the seven bundles 529.9 KB → the
  seven and the core 319.4 KB (JS 504.4 → 293.9, CSS 25.5 unchanged); a board, cards or calendar
  list fetches about half the View bytes it did. The evidence has the full list
  and the single views in a browser.

## 1.11.0 — 2026-11-22

View rounds 11 to 13 (round/view-r11 .. round/view-r13; each accepted by DEV
with returns, round 13 on 2026-11-22) and the site's home example with the
full record card and bulk actions (round/view-site-full-card); the rounds'
entries below.

- Over the same SIMAI Framework pair `ui-b654460cad2a` (ui-source
  `049a2ba3dc7d`, npm `@simai-studio/ui@5.20261120.1816`, core.runtime
  1.64.0). The set still needs core.runtime 1.51.0 or newer.
- `sf-view` 1.32.0, `sf-view-table` 1.31.0, `sf-view-properties` 1.26.0,
  `sf-view-flow` 1.1.7, `sf-view-board` 1.1.5, `sf-view-cards` 1.1.0,
  `sf-view-calendar` 1.1.3.
- Known issues, open in this release (returns of the acceptances, for the
  next round):
  - VR13-1: cards reached by a switch from the table show «Показать ещё»
    without the page row (page numbers, «По 24», the range); a view opened on
    cards draws the row.
  - VR13-2: «Изменить» on the full-page record lays the fields again (the
    two-column read layout becomes one column; C401 holds in the panel).
  - VR11A-3: the vertical sections list in the record slider waits for
    sf-tabs fold=never (SIMAI Framework group build 16, G9); tabs on top until
    then.
  - VR11A-4: the table's own row drop line waits for the shared SF.Sortable
    drop marker (group build 16, G10), which pair ui-b654460cad2a does not
    carry.

### view round 13

View round 13 (round/view-r13, from `round/view-r12` 79f7706), over
the same pair `ui-b654460cad2a`: the list head and footer study,
round 4 (owner decisions D1 and D3 of 2026-11-21; returns VHF-13..16) and the
round 12 acceptance returns VR12A-1 and VR12A-2 (DEV msg-7e2d384f), and the
record's owner decisions C399-C402 (DEV msg-3215bbda), and the round 5 returns
VR5-1, VR5-2, VR5-5, VR5-6 and VR5-10 (DEV msg-b581533a), and the list
study v2 returns LV2-1, LV2-6 and LV2-8 (DEV msg-04ef4018).
Numbers are above every branch of this set and of ui-pro.

- `sf-view` 1.32.0. D1: «Подгрузка» in «Настроить вид» for the table, new
  setting `paging` = `pages` | `more` | `both` | `endless`, default `both`,
  kept per view (`layouts.table.paging`). `both`: a full-width «Показать ещё»
  right under the last row, the page numbers under it and «1–20 из 48»
  beside them; the button appends the next page and the range grows. `more`
  hides the page numbers; `endless` loads the next page when the end of the
  list comes into view (offered, not recommended for tables). VHF-15: the
  whole list head sticks at the top of the page or of the scrolling container,
  and the table head sticks under it. VHF-13: Kanban, cards and calendar
  settings apply at once; their field list holds the view's own fields.
  VR12A-1: under the list head «Настроить вид» also offers «Плотность»
  (Обычная / Компактная) and «Текст в одну строку»; a setting saved there no
  longer re-reads the list. VR5: every part of the head and footer can be
  switched off -- `chrome` takes `search`, `filter`, `look` and `page-size`
  (a chrome that names none of them keeps them all, as before; one that names any is the whole list), the view
  document takes `head.chrome` and `head.look` (the rows of «Настроить
  вид»), and `view.chrome` / `view.setChrome()` / `view.look` do it by a
  call; «Фильтр» goes by itself without filter fields; an emptied head row
  is not drawn. LV2-6: the cards have the list's page row (page numbers,
  «Показать ещё», the page size and «1–24 из 48» under the grid; the grid's
  own more button goes while the row is on). LV2-8: a display kind switch
  keeps the record first on screen on screen -- the new kind opens on the
  page that holds it, in its own page size, so the page marked and the
  records shown agree (it reopened on page 1 before).
- `sf-view-table` 1.31.0. VHF-14: the table head sticks by CSS, no one-frame
  lag. VHF-16: columns that do not fit keep their natural widths; the table
  moves sideways by the rail, a sideways wheel or touchpad and the keyboard
  focus, with the box, the row menu and the name held. VR12A-2: above
  list-below a long-text column keeps about 20 characters (`--sf-measure-20`)
  and a number or money column is never cut; where those do not fit, the
  table scrolls sideways. VR5-10: with the row menu off and nothing to
  reorder, the first column is not drawn (it was an empty 57 px band).
  LV2-1: a short one-line column (an id, a date, a status, a record name)
  keeps its content width up to about 20 characters; beside a record card
  «Заказ №20…» and «20 нояб. 202…» are no longer cut.
- `sf-view-properties` 1.26.0, the record (owner decisions C399-C402, DEV
  msg-3215bbda). C400: a field's label is its value's size (14; 12 compact),
  in the muted ink, on the value's baseline. C402: an empty value reads «не
  заполнено» in the label's ink (`--sf-on-surface-muted`, which C402 names,
  is the disabled ink at 3.10:1 and the Framework keeps it off readable text;
  the paler ink waits for the owner). C401:
  «Изменить» turns the values into their fields in place, the label at the
  start beside its field (over it on a phone); `sf-form` lays labels beside
  only from 40rem of its own width, so a side panel still stacks them. C399:
  a card docked beside the list keeps its section column only while the list
  keeps 48rem; over the list and on the whole screen the column stays (a side
  panel keeps tabs until a pair's `sf-tabs` can be told not to fold).
- `sf-view-flow` 1.1.7: nothing changes on screen; the shared field renderer
  gives an empty value its ink from the sheet (C402).
- `sf-view-cards` 1.1.0. D3: card fields one per row, the label over the
  value, a gap after the title; `card_labels` on by default.

### view round 12

View round 12 (round/view-r12, from `round/view-r11` 9609c88), over
the same pair `ui-b654460cad2a`: the list head and footer study,
rounds 2 and 3 (DEV msg-7d2d0c1e, msg-c31ccebd; returns VHF-3..12), the record
study (DEV msg-3e47ce93; VRS-7..9) and the favourite star of C393 (the twin of
ui-pro pro-f6c43828e5f2). Numbers are above ui-pro's copies of the set in
pro-f6c43828e5f2 (sf-view 1.30.1, sf-view-table 1.29.4, sf-view-properties
1.24.0), which took this round's first numbers.

- `sf-view` 1.31.0. VHF-3: the head row has two states only: everything on
  one row while it fits; else the search across the width on top with
  «Создать» and «⋯», «Фильтр» and the fields below (the search stood alone at
  the end of a second row). VHF-5: the head answers to the width the list has,
  not to the view's box: beside a docked record card, below 600 px of what is
  left the head is the phone head, together with the table's list rows. VHF-9:
  the list title keeps its heading size in a compact area (C44). VHF-11: no
  boxes in the table, the cards or the calendar without bulk actions; a host
  that names `select` in its own `chrome` keeps them. Bulk actions given after
  the first draw (`bulkActions`, or `actions` written on the page row later)
  bring the boxes to the rows already drawn; the view reads the host's own
  `selectable`/`settings` before it writes its own, so its first «false» is not
  taken for the host's.
- `sf-view` 1.31.1 and `sf-view-board` 1.1.5 (owner decision D2,
  2026-11-21): the board reads «Канбан» in the list head and as its own name
  (it was «Доска»); `layout="board"` and the component names stay.
- `sf-view-table` 1.29.5. VHF-4: columns that do not fit take the room from
  the other columns first, the widest first, and the record's name last, so a
  short name stays whole; where the name still has to give, «Текст в одну
  строку» turned off draws it on its two lines and on draws one line with «…».
  VHF-8: «Компактно» on a normal page is the
  Framework's compact density on the table, so the row menu «≡» and the box
  step down with the row (28 at size 1/2, 32 at 1; the «≡» held 32 and 40).
- `sf-view-table` 1.30.0 (owner decisions D4 and D5, DEV msg-4de06ae6,
  2026-11-21). D4: one density for the whole list: «Вид» → «Плотность» is
  «Обычная» or «Компактная»; «Просторно» and the rows' own height setting are
  gone, a stored «Просторно» reads as «Обычная»; the choice is the list's
  density island on its `sf-view` and on the table, so the head, the rows with
  their box and row menu, and the page row follow one density (this closes
  VHF-8 / VR11A-1 by design). D5: «Текст в одну строку» is off by default: the
  record's name up to two lines, a long text (a comment) whole; on, every cell
  one line with «…».
  Below `list-below` a `layout="table"` table scrolls in its frame with its
  first column held, as the docs say, and its columns are not squeezed to fit
  (squeezed, the name went to two lines after the first paint).
- `sf-view-properties` 1.25.0. VHF-7: the stage badge keeps its whole word;
  VHF-6: a card in place ends that line with its «⋯». VRS-7: the whole
  screen's history draws the card's text step (16 beside 14 px fields). VRS-8:
  phone section rows are sf-list rows of the ladder with «›». VRS-9: no group
  title that repeats the section's name. C393: the favourite star is the
  Framework's toggle where sf-button-icon has the look (the pair's 1.13.11 has
  not: the neutral ghost toggle stays). Pro's record panel step plus aside
  column (sf-drawer 1.20.0) is not in this pair and not taken.
- `sf-view-board` 1.1.4 (VHF-10): a card at size 1 draws text step 1.
- `sf-view-cards` 1.0.7 (VHF-12): the box and «⋯» are centred on the title's
  first line (the «⋯» sat 6 px low).
- Round 11 acceptance returns (DEV msg-265727a8): VR11A-1 is VHF-8 above, and
  probe table-density-rows now has the row menu and opens the gear by a click;
  VR11A-2 the hint-less phone skeleton is said as drawn (a field to a line;
  short values want list-shape); VFC-1 the quick edit at a value shows again
  (`sf-view-properties` read sf-popover's former data-open, now its open
  attribute). VR11A-3 (vertical sections in the slider) waits for sf-tabs
  fold=never (group build 16, G9); VR11A-4 (the table's own row drop line)
  waits for the shared SF.Sortable drop marker (group build 16, G10), which
  pair ui-b654460cad2a does not carry.
- Browser probes view-round-12 and view-round-12-r3 (red on 9609c88).

### view round 11

View round 11 (round/view-r11, from `main` 0c1b7ec with DEV's site branch
round/view-site-1.10.1 7757233 merged), over the same pair
`ui-b654460cad2a`.

- `sf-view-properties` 1.23.9 (VR11-1, owner remark): one owner of the
  section column. A record panel below the whole screen reserved the 12rem
  column while the vertical `sf-tabs` in it folded into its row (it folds
  below 44rem of the box around the column; the panel's scroller is at most
  43rem). On this pair such a panel now lays its sections as tabs on top and
  is not widened; with an `sf-tabs` that declares `fold` (proposed to the
  SIMAI Framework) it keeps the list on the left unless the widened panel
  would pass 60 percent of the window. The whole screen and a card in place
  lay tabs on top where the column's tabs fold. A whole-record save answered
  `conflict` reads the record again (the fix of simai/ui-pro 1.23.8).
- `sf-view` 1.30.0: `list-shape`, the host's hint of a phone list record's
  shape (lines per part, title first, or `resource`), drawn by the skeleton;
  a page row's printed `total` sizes the skeleton to the records left;
  «Изменено» compares a system view that names no layout with the layout the
  page wrote, not with a restored personal kind.
- `sf-view-table` 1.29.3 (VR11-2, study VHF-1): the person's row density
  moves a row one rung on every size step (size 1: 32 / 40 / 48; size 1/2:
  28 / 32 / 40 for «Компактно» / «Обычно» / «Просторно»). «Компактно» used
  to add block padding over the rung and drew rows taller than «Обычно»
  (size 1: 48 against 40). A two-line row keeps its two-line rung.
- VR11-3 (study VHF-2): the phone head row of a list (the view-panel
  toggle, the filter, the search, «+» and the list menu) stays inside its
  list down to 320 px with no change: the 25 px overflow the study measured
  came from its own strip buttons («Колонки», «Вид» with their names), a page
  mock that widened the head to 338 px. Browser probe view-head-phone-fit
  keeps it (lists of 320, 326, 360 and 390 px, on a phone and in a box).
- 1.29.2 and 1.23.8 are simai/ui-pro's numbers (pro-93f6675545e2); this set
  steps over them.

## 1.10.1 — 2026-11-21

View round 10 (round/view-r10, accepted by DEV on 2026-11-21) and the site
over the release view-705a90193256 (round/view-site-1.10.0: generated lines,
the bulk-actions diagram readable); the round's entries below.

- Over the same SIMAI Framework pair `ui-b654460cad2a` (ui-source
  `049a2ba3dc7d`, npm `@simai-studio/ui@5.20261120.1816`, core.runtime
  1.64.0). The set still needs core.runtime 1.51.0 or newer.
- `sf-view` 1.29.1, `sf-view-table` 1.29.2, `sf-view-properties` 1.23.7,
  `sf-view-flow` 1.1.6, `sf-view-board` 1.1.3, `sf-view-cards` 1.0.6,
  `sf-view-calendar` 1.1.3.
- `sf-view-properties` 1.23.7: accepts `simai.property-view-port` 1.22.1
  (SIMAI Framework group build 15, A8: a save over a moved revision may be
  answered refused or conflict, both with reason `revision_moved` and the
  current revision; no new key). Either answer is a conflict to the card: it
  says so, keeps what was typed and reads the record again. `sf-view` 1.29.1
  already accepts `simai.dataview-port` 1.16.0.
- `sf-view-properties` docs: the content width at compact density is 284,
  340 and 424 px, inside the drawer's 12 px gutters (was 276, 332, 416;
  DEV's R10-1, text only).

### view round 10

Over view round 9 (round/view-r10 from round/view-r9 71f1c5a), on the same
pair `ui-b654460cad2a`: Larena R9-1 and L-4, DEV's V10-1..5.

- `sf-view` 1.29.1: a phone list (size 1/2) skeleton row is sized at text
  step 1, as the answered row is (109 px at 390, was 93); a new example
  `phone-list` (three fields, size 1/2) is in the first-paint gate (R9-1).
- `sf-view` 1.29.1: the group actions bar is made together with the list, so
  its words are the page's language from the first count, and after an action
  the view clears the selection before it gives the bar the result: the screen
  reader keeps «Готово 2 из 2» instead of «Выбор снят» (V10-1).
- `sf-view` 1.29.1: a column switched off in «Настроить вид» leaves the table
  at once (V10-2); a system view switched to another layout shows «Изменено»
  as it does after a filter change (V10-3).
- `sf-view-properties` 1.23.6: the card head's band edges, title row and
  title box are written on the elements, so at 1440 the «⋯» stands at the
  row's end from the first frame even when the component's sheet arrives
  after its code (Larena L-4; probe `property-view-head-first-frame`). The
  docs give the panel's outer width and its content width inside the
  gutters (352/416/512 and 320/384/480, V10-5).
- Compact density from 60rem (960 px) only is the density contract (C22,
  desktop only); unchanged (V10-4).
- `gates.sh` installs Playwright of the pinned ui-source's version into the
  package when none resolves, and its Chromium into the gate's own browsers
  folder (R9-G).

## 1.10.0 — 2026-11-21

View rounds 5 to 9 and the site round (round/view-r5 .. round/view-r9,
round/view-site; round 9 accepted by DEV on 2026-11-21), with the set site's
new structure (round/view-site-structure); their entries below.

- Over the SIMAI Framework pair `ui-b654460cad2a` (ui-source `049a2ba3dc7d`,
  npm `@simai-studio/ui@5.20261120.1816`, core.runtime 1.64.0). The set still
  needs core.runtime 1.51.0 or newer. Former names keep ending on 2027-01-01.
- `sf-view` 1.29.0, `sf-view-table` 1.29.2, `sf-view-properties` 1.23.5,
  `sf-view-flow` 1.1.6, `sf-view-board` 1.1.3, `sf-view-cards` 1.0.6,
  `sf-view-calendar` 1.1.3.
- Row selection through the SIMAI Framework group actions bar
  `sf-bulk-actions` (Larena L-2): «Выбрано N», the actions as buttons, «Выбрать
  все N», the host's answer in the bar.
- The view configuration contract `contracts/view-config` 1.0.1 (text only:
  whole documents per level, the merge order, host keys).

### view round 9

The set moves to the SIMAI Framework pair `ui-b654460cad2a` (npm
`@simai-studio/ui` 5.20261120.1816, ui-source `049a2ba3d`): the lock and the
passport pin its source; the units follow the pair (the page row's band is
sf-bulk-actions, three more field keys the port 1.20.0 declares, the
registry's statuses).

- `sf-view` 1.29.0: row selection through the group actions bar (Larena
  L-2, C295). While rows are marked the view draws `sf-bulk-actions` under
  the list: «Выбрано N», the actions as buttons (icons from `bulkActions`),
  «Выбрать все N» where the host acts under the filter, the cross and
  Escape. An action goes to `bulk.apply_selected` or
  `bulk.apply_under_filter` as before; the host's answer is the bar's result
  line («Готово 2 из 2», or «Готово 0 из 2 · 2 не удалось» with «Подробнее»
  and «Повторить для 2», the rows kept marked). Over a pair without the bar
  the band of before stays.
- `sf-view` 1.29.0 also holds the page row's line of arrows in its skeleton
  only where the page writes the count on `sf-pagination` (a total over one
  page, `has-next`, a page past the first): the pair's page row draws no
  arrows for one page, and a one-page list lost 48 px at 390 when its answer
  came.
- `sf-view-table` 1.29.2, `sf-view-board` 1.1.3, `sf-view-cards` 1.0.6,
  `sf-view-calendar` 1.1.3: their rules fetch `sf-bulk-actions` (lazy) now
  that the pair carries it.
- `sf-view-table` 1.29.2: the table's own menus near the window's edge keep
  the width of their rows; over the pair their box says `max-inline-size:
  100%`, which the table read as 100 px (the same fix as simai/ui-pro
  df0604f, numbered above its 1.29.1).
- `sf-view-properties` 1.23.5 (the same fix as simai/ui-pro d7c4cf6, above its 1.23.4): with sections as tabs the loading skeleton
  draws no empty panel row under the tabs' strip, as sf-tabs 1.4.5 of the
  pair draws none, so the first group no longer jumps up by 32 px (24 px at
  size 1/2) when the record comes.

### view round 8

Over the site round (round/view-r8 from round/view-site abd3ca8, not released
yet): DEV's returns of rounds 6+7 (R67-1..3) and of the site round
(VSA-1..5). The set's version is now the candidate **1.10.0**
(package/package.json): the site states the version of the build it runs.

- `sf-view` 1.28.0: a board and cards chosen in the view zone show their
  count line («1–16 из 60») — the head's rule for display kinds other than
  the table hid the footer start (R67-1). The head says what view-config/1
  says: «Сохранить представление», «Сохранить как моё» for a view the person
  cannot write (system, not shareable or with locked paths), «Сбросить»
  (R67-2). On a phone the search field no longer widens the head past its
  frame (306 px in 286, VSA-1). A layout switched to while its code is on
  the way holds only the list's place with the layout's skeleton; the head,
  the marks and the footer stay on screen (VSA-5).
- `sf-view-table` 1.28.0: beside the record panel at the normal density the
  columns nobody sized give back room down to their least width (the
  heading on one line, never below `min_width`); a value
  wider than its column stays on one line and ends in an ellipsis; the table
  scrolls sideways only when those least widths do not fit
  (R67-3: sites 935 px in 896, users 826 in 688, both fit now). The filter
  window's words: tab «Представления», «Сохранить представление»,
  «Представление сохранено» (R67-2).
- `sf-view-properties` 1.23.3: the English default of `variant-text` is
  «Look» (was «Template»).
- `sf-view-cards` 1.0.5: no card field is cut (R8-1: on the home example a
  card of 195 px cut «Новый» to «Н…» and «9 800,00 ₽» to «9 800,»). The
  least card width is a step of the width ladder (C396): S
  `--sf-measure-28`, M `-36`, L `-44` = 224, 288, 352 px at a desktop (was
  192, 240, 320), read over the base steps `--sf-f4`, `--sf-f8`, `--sf-g1`
  where the pair has no ladder yet; a field column never narrows below its
  content's least width and a value wraps at its spaces instead of an
  ellipsis; on a phone the two S cards side by side lay their fields one
  under the other.
- `sf-view` 1.28.1: the view toggle of the list head draws its glyph open
  and closed (R8-3: open, it was an empty tinted square on the site: a
  pressed button asks for the filled `view_quilt`, which the site's icon
  subset lacks). Over a pair without the toggle look the toggle is a
  disclosure button (`aria-expanded`) whose pressed look the head draws; the
  glyph stays outlined in both states.
- `sf-view-table` 1.29.0: a `date` or `datetime` column with
  `variant: "relative"` shows «сегодня», «вчера», «3 дня назад» in its cells
  in the page language, the full date in the cell's title (Larena L-3). The
  settings column's name comes from the language files (Larena L-1: it was
  the literal `settings`).
- `contracts/view-config` 1.0.1 (text only, Larena server acceptance
  LVC-4, LVC-8): each level keeps whole documents, merged by the host in the
  order system < shared < profile < personal except on locked paths; a host
  keeps its own parts under `layouts.<layout>`, a filter key starting with
  `_` is a host's service field (Larena `_archived`), `fields` is optional
  and filled by a writer that knows it; a list belongs to one host place.
- Site: page sizes 10/20/50/100 in the examples; the materializer carries
  `core/contracts/icon-names.v1.json` (VSA-2); no decision ids in the change
  history or in an example's source, and the site lint rule `history` now
  covers both (VSA-3); `build-pages.mjs --receipt` (run by `build.sh`)
  refuses a site that states another version than the build it runs
  (VSA-4); an example is held hidden only for its first paint, not while a
  layout switched to loads (VSA-5).

### view site round

Over round 7 (round/view-site from round/view-r7 0a6d6bf):
the set site's orders VS-SITE-1..14 and two items of round 7.

- `sf-view` 1.27.0: with `simai.dataview-port` 1.16.0 and
  `personal-preferences`, the view the person opened last
  (`data.preferences.view`) opens by itself on load, with the layer's page
  size and in its own layout (a board view opens as a board); opening
  another view saves it to the layer (`preferences.save` `{view}`).
- `sf-view-cards` 1.0.4: inside `sf-view`, whose footer says «1–24 из 60»,
  the grid no longer repeats «Показано 24 из 60»; the «Показать ещё 24»
  button stays, and the focus stays on it while the next page loads. Cards
  drawn on their own keep the line.

### view round 7

Over round 6 (round/view-r7 from round/view-r6 a237bbd):
VS-8 of the views study (prototypes/views-switcher-study.html) and the count
of a board and cards.

- `sf-view` 1.26.0: with the list head a view's filter fields
  (`settings.filter_fields`) are on the head row as soon as it opens, and the
  default view's from the first answer, whether or not the host echoes
  `filters_chosen`; going back to a view no longer keeps the fields of the
  view left. Adding or removing a field of a system or shared view marks it
  changed. A board and cards have no page row, yet the footer says how many:
  «1–80 из 120», the records on screen of all the host counted, in the table
  footer's words (sf-pagination `range`, `range-many`). Port
  `simai.dataview-port` 1.16.0 is accepted (1.0.0..1.16.0): saved views of
  level `package` group as system; with `personal-preferences` the page size
  and the view zone's state are the person's layer on the host
  (`data.preferences`, `preferences.save`), else the browser as before.
  DEV's round-5 returns: a page that sets no page size now asks **20**, not
  25, and its menu is exactly 10/20/50/100 (owner decision 2026-11-20; a
  host sees `per_page: 20` in the first query); the «Показать ещё» look's
  range counts every row on screen («1–12 из 12», not «11–12 из 12»);
  closing a record the host opened in its own panel (Escape or ×) gives the
  focus back to its row instead of the page's body.
- `sf-view-table` 1.27.1: an open saved filter that holds conditions tints
  the filter control as a field condition does — the phone's filter icon
  (whose name now carries the filter's name) and the desktop «Фильтр»
  button with its save segment (R5-2, Q1, C301 (3)).
- Contract `simai.view-config/1` (`contracts/view-config/`): the view
  document, the board window and answer (per_lane 20, at most 100; at most
  200 lanes), the levels, the limits `describe()` reports (20 views per list
  per level, 8 KB per view) and the words «представление», «Сохранить
  представление», «Сохранить как моё»; scopes reserved.
- `sf-view-properties` 1.23.1: the record panel paints the tab strip's ground
  itself only while the page's sheets lack SIMAI Framework component.tabs
  1.5.4, which paints it with the ground it stands on.

### view round 6

Over round 5 (round/view-r6 from round/view-r5 279c7f5):
VZ-1 (owner C393, C394, views study option D), the table's columns before
scroll and VB-1 (DEV msg-b137d217, C394 revised).

- `sf-view` 1.25.0: the list head by zones. The title row holds the list
  name only; the number of records is the footer's. The head row starts
  with a quiet view toggle (`view_quilt`; name and tooltip «Представление:
  <name>», a dot while the open view has unsaved changes, the glyph tinted
  while a view other than the default is open) that opens the view zone in
  its own frame below the row: the open view and its menu by level, the
  display kind, «Настроить вид» and «Изменено» with save for everyone, save
  as new and reset. Whether the zone is open is kept per person under
  `preferences-key`. «⋯» moved to the end of the head row. The toggle takes
  SIMAI Framework's `appearance="toggle"` where the pair carries it, else
  draws the same look itself. A page row without a look of its own leaves
  its line to the footer.
- `sf-view-table` 1.27.0: declared column widths shrink toward their
  content before the table scrolls sideways (a list beside a docked record
  panel: 1100 px of columns in a 1024 px box no longer scroll).
- `sf-view-properties` 1.23.0: in a side panel in the dark theme the
  section tabs strip and the edited group cards are no longer darker than
  the panel (C20); the light theme is unchanged. The panel widths follow the
  body text (C396): `panel-size` 1/2, 1 and 2 are the measure steps 44, 52
  and 64 (352, 416, 512 px at normal density, 308, 364, 448 at compact),
  read from `--sf-measure-N` once the pair carries it; the default is now 2
  (512 px, was 384): write `panel-size="1"` for the former default.
- Widths of text containers follow the text measure (C396), read as
  `var(--sf-measure-N, calc(N * var(--sf-text--size-1) / 2))`; px at normal
  density: the table column max, the search field and toolbar end start, the
  context menu fallback, the notice max and the record body basis 44 (352,
  were 320); the places window 52 (416, was 448); the resource list title 52
  (416, unchanged). The card sizes keep their C306 steps.

### view round 5

Over `view` 1.9.0 (round/view-r5): DEV's open items B1-B3
and the list study order LV-2..LV-13 (V1, V5, V7 and the record window not built; LV-14 is the Framework's).

- `sf-view-table` 1.25.2: a table in sf-view's shadow root opens its row
  menu through SIMAI Framework sf-menu-context 1.27.0 (`for` given the
  table's own `<table>` and list as elements); the table's own workaround
  `bindShadowRowMenu` is removed (DEV msg-b353fce8).
- `sf-view-table` 1.26.0: only «Создать» is filled in the list head;
  «Фильтр» is outlined and tonal while conditions are set (C301, LV-4). A
  phone's list head has the table settings button, the panel of the desktop
  gear (LV-6). The «Вид» tab shows the density in effect, compact on a
  compact page; another choice draws the table as a density island (C22,
  C79, LV-8).
- `sf-view-properties` 1.22.0: a docked record beside a list keeps the list
  usable with no dim; with no dock host on the page the panel marks its
  sf-view (C305 (4), LV-2). Arranging in a panel below the full step stacks
  the sections over the fields; beside them the section list takes its
  content width and the fields the rest (LV-3). Opening a record puts the
  focus on its title, ring for the keyboard only, no tooltip (LV-9). The
  arranging parts are asked of the Loader early, so arranging draws without
  a late shift (B3).
- `sf-view-board` 1.1.2: the column head buttons stand 8 apart, the gap of
  one button group (B1).
- `sf-view` 1.24.0: the calendar asks its range once (B2); the footer's
  page size menu offers 10, 20, 50 and 100 (C388, LV-12).
- C386 (LV-10, LV-11), `sf-view-properties` 1.22.0: the sections default to
  a list on the left in a side panel and to tabs on top on a page; a written
  `sections-as` wins. A side panel with the list is wider by it, so the
  fields keep the `panel-size` width.
- C388 (LV-13), `sf-view-table` 1.26.0: «Фильтр» carries the name of the
  open saved filter.

## 1.9.0 — 2026-11-19

The four layouts together: view rounds 1 to 4 (round/view-r1 .. round/view-r4,
accepted by DEV on 2026-11-19), their entries below.

- Over the SIMAI Framework pair `ui-dc9fc39aeb26` (ui-source `1dd18375cbc2`,
  npm `@simai-studio/ui@5.20261118.1205`, core.runtime 1.61.0; the rounds were
  built over `ui-1ed6b6c9a040`). The set still needs core.runtime 1.51.0 or
  newer. Former names keep ending on 2027-01-01.
- New in the set (preview): the board `sf-view-board` 1.1.1, the cards
  `sf-view-cards` 1.0.3 and the calendar `sf-view-calendar` 1.1.2. `sf-view`
  1.23.2 switches live between table, board, cards and calendar and keeps the
  marked records and the open card.
- `sf-view` 1.23.2, `sf-view-table` 1.25.1, `sf-view-properties` 1.21.0,
  `sf-view-flow` 1.1.6, `sf-view-board` 1.1.1, `sf-view-cards` 1.0.3,
  `sf-view-calendar` 1.1.2.
- `sf-view-properties` 1.21.0 is the round's 1.20.0 together with the released
  1.19.2 and 1.20.2 (1.8.2, 1.8.3): every `simai.property-view-port` 1.0.0..1.22.0
  is accepted. The record card settings (C311: `view.publish`, `view.lock`,
  `view.locked`, `view.head`, `profiles[].required`) are offered only to a host
  that declares 1.22.0, the C311 edition of SIMAI Framework group build 13; a
  host on 1.20.0 or 1.21.0 that used the round's card settings loses them with
  this release until it declares 1.22.0.
- Release numbers: `sf-view` 1.23.2, `sf-view-calendar` 1.1.2 and
  `sf-view-cards` 1.0.3 are the round's 1.23.0, 1.1.0 and 1.0.1, numbered above
  the superseded `round/view-calendar` (1.23.1, 1.1.1) and `round/view-cards`
  (1.0.2), which are not in the set; `sf-view-properties` 1.21.0 is above
  1.20.2 and ui-pro's own 1.20.1.
- Known, open: the board's head buttons stand 4 apart where the rule says 8;
  the calendar asks its range twice until the date field is named; arranging a
  card shifts the layout once.

### round/view-r4 (the four layouts together)

Round/view-cards and round/view-calendar merged onto round/view-returns;
Larena's view-config/1 keys (msg-75b451e2); C311 (5); the list head's filter
window (C310); DEV's round 3 returns VR3-1..VR3-4.

- `sf-view` 1.21.0 and 1.22.0: the cards and the calendar layouts numbered
  above round/view-returns' 1.20.0; the registry and the `layout` values hold
  table, board, cards and calendar.
- `sf-view` 1.23.0: one layout switch for every layout. The selection and
  the docked card are carried between table, board, cards and calendar;
  cards ask their own `per_page` (24 by default) and the list's is given back
  on leaving them. A layout not in the running set is hidden in the head, not
  shown disabled (VR3-1, DEV's decision); the head's menus pass separators as
  `{type: "separator"}`, the key sf-menu-context reads (VR3-2). The head's
  filter field opens the Framework's filter window
  (`SF.fieldRenderers.filterWindow.open/summary`) when the running Framework
  has it, behind a feature check; otherwise the head's own popover stays. The
  button is coloured while the filter is active, shows a count above 0 and
  says the condition in its tooltip. The list's page size is kept over the cards and the
  calendar and given back with the table or the board.
- `sf-view-calendar` 1.1.0: view-config/1 `layouts.calendar.span_days`
  (31 by default, up to 366) and `rules[]` -- `past`, `weekdays {days}` (ISO
  1..7 allowed), `locked {field, in}`, `ability {ability}` and per-record
  `can.update`. Refusals `storage_calendar_update_*` are said in words from
  the language packs, never as the code.
- `sf-view-properties` 1.20.0: the «⋯ → Вид» submenu is gone for everyone
  (C311 (5)); a reader who cannot arrange the card chooses a view in a
  select-only sf-profile-picker above the fields. The views list and the
  naming row of the former submenu are removed.
  The card accepts simai.property-view-port 1.0.0..1.20.0: the record card
  settings of C311 are port 1.20.0 (called 1.19.0 on ui-source
  `round/property-view-port-1.19`; group build 12 holds 1.19.0, money C294),
  so «Сохранить для всех» and the locks are offered to a 1.20.0 host only.
  Group build 13 numbers that edition 1.22.0 (1.20.0 type templates and
  1.21.0 form fields came first): the card accepts 1.0.0..1.22.0 and offers
  the card settings to a 1.22.0 host only.
- `sf-view-table` 1.25.1: the column head menu's separators draw as
  separators (VR3-2).
- DEV's acceptance of the cards and the calendar: `sf-view-calendar` 1.1.0
  opens in `layouts.calendar.mode` when no `mode` is written (VCL-1); «+N»
  is a text row at the event line height, so the month is 672 px instead of
  750 (VCL-3); a phone's day rows are two lines with the second field at the
  end of the title line and «…» on long values (VCL-4). `sf-view` 1.23.0
  never sends a calendar range with `date_field: null` (VCL-2).
  `sf-view-cards` 1.0.1: a number in the first «Кратко» column stays at its
  start (VC-1).
- The phone's month (C307 (3), (4)): `sf-view-calendar` 1.1.0 puts + on the
  chosen day's heading under the month (always shown there) and a «Без даты N»
  item that shows the records without a date in place of the day's list; a
  held row, Shift+F10 or the context menu opens the event menu, where
  «Перенести на…» sets the date. The pick window hears the pair's
  `sf-input-date` (`sf-change`); before, «Перенести на…» moved nothing.
- `sf-view-properties` 1.20.0 against the Larena backend's C311 contract:
  view refusals (`admin_record_layout_shared_denied`, `admin_record_view_own`,
  `admin_record_view_unknown`, `admin_record_view_required`,
  `admin_record_layout_lock_invalid`, `admin_record_layout_head_invalid`,
  `admin_record_layout_icon_invalid`, `view_invalid`) are said in the pack's
  words; a publish conflict keeps the personal layer it carries; a lock
  answer's `required` updates the view; a required view disables the
  reader's view chooser.
- Tests: the STATUS test reads only the branches the candidate carries
  (`SET_LIVE_BRANCHES=1` reads live origin, VR3-3). Site: the view-table
  example of former tags uses `sf-view-table` (VR3-4).

### round/view-returns (record card settings)

Owner decision C311 on the levels of C298 (RC-1..RC-4, RC-6..RC-10, TB-1;
RC-5 is Larena's).

- `sf-view-properties` 1.19.0: the card is arranged in the card itself. Own
  edits are written to the personal layer at once; «Сохранить для всех»
  (`view.publish`), «Вернуть как у всех» in the profile picker (the personal
  layer only), «Сохранить как моё» (`view.create` shared false), locks per
  setting (`view.locked`, `view.lock`) and a required profile
  (`profiles[].required`). The head line: the stage as a tonal badge and up
  to two fields (`view.head`). The mode: the picker and a hint over the
  fields, «Вкладки» with handles and a «⋯» per tab, «+ Вкладка» with a
  «Поля» area, a field to another tab from its «⋯» at every width, one way
  to hide (the eye and «Скрытые поля»), no template per view (C302 (2)),
  «Новое поле…» for the host's field editor
  (`sf-view-properties-structure`); the foot «Готово», «Сохранить для всех»,
  «Отменить». Port 1.19.0 (ui-source `round/property-view-port-1.19`) is
  accepted; the declared contract stays 1.18.0 until a pair carries 1.19.0,
  and the new intents go only to a 1.19.0 host.
- `sf-view` 1.20.0: «Настройки полей записи» opens the first record in the
  card's arranging mode (`openRecordSettings()`); the head's own record
  fields drawer and `entity.fields.save` are gone.
- Site: the card page's «Настройка карточки» with a host of port 1.19.0 and
  its request log.

### round/view-returns

DEV's returns of round 2 (VR2-1..VR2-9) and C306.

- `sf-view` 1.19.0: under the list head the table keeps its column head menu
  (sort, «Закрепить», «Скрыть колонку», «Все колонки…» and the width, C296);
  «Все колонки…» opens «Настроить вид» (`openCustomize()`). The record card
  beside the list closes on × and Escape (the view answers its close request
  with `open="false"`). Alt+Down / Alt+Up from the list step the card and move
  the list's place with it. The head's windows carry roles (`head-sheet`,
  `head-record`): their path ids no longer collide with the record card's
  drawer, which drew them inside the head; the phone sheet opens. The table
  inside gets `total` and `row-offset`. The board asks the cards and every
  lane total in one request (C304; no `lane-sums` query). A page table under
  `layout="board"` is parked with one console warning. Cards size S / M / L,
  M by default (C306); the layout values list names `board`.
- `sf-view-table` 1.25.0: `row-offset` (with `total`, every row's
  `aria-rowindex` is its place in the list); the grid's open record row takes
  the primary 12 % fill (24 % dark); the grid ignores Alt+Down / Alt+Up.
- `sf-view-properties` 1.18.2: Alt+Down / Alt+Up step the record while the
  focus is on the card's panel itself (the phone).
- `sf-view-board` 1.1.1: `sums-pending` is for a page that computes the sums
  after the cards; `sf-view` does not set it.
- Site: property examples wait for the loader's `sf-loader-init` event
  instead of a timer (VR2-6); every example holds its recorded drawn height
  from its first frame (`scripts/record-example-heights.mjs`,
  `config/example-heights.json`, VR2-7); the board example answers the lane
  totals with the cards.

### round/view-r3

- `sf-view` 1.18.0 (view round 3, item 2): the list head's «Таблица» /
  «Доска» switches the layout live. `switchLayout(kind)` swaps the view-made
  table or board, parks the page's own `sf-view-table` while a board draws
  and brings it back, keeps the marked records and the record card beside,
  draws what is known at once and asks the host once with the new layout's
  query; a `layout` attribute written later does the same. `canDrawLayout`
  says which kinds the set draws; the head shows cards, calendar and tree
  disabled with their reason. A view saved as a board opens as one.
- `sf-view-properties` 1.18.1: a group named `''` draws no empty head row
  (read 36 px, edited 29 px); its «Изменить», rare mark and arranging tools
  still bring the head back.
- Site: the property examples show their four sections at once, when every
  part in them has drawn (frame layout shift 0.55-1.22 -> 0.01-0.03); pages
  «Доска» and «Шапка списка» in «Компоненты».

### round/view-cards

- `sf-view-cards` 1.0.0, new (owner decisions C297, C306, CD-1..CD-8): the
  cards layout. Records as `.sf-card` in a grid whose columns follow its
  width (sizes S, M, L: least width 12, 15, 20rem; on a phone S two columns,
  M and L one), a cover the layout draws in a frame of one ratio (cover crops,
  contain shows it whole on a tint; lazy pictures, no jump), the title in two
  lines and up to four fields in the «Кратко» place by the Framework field
  renderers; «Показать ещё» and «Показано N из M» are `sf-pagination` in its
  more look; one Tab stop with the arrows by rows, Enter opens, Space marks,
  Shift+F10 the card menu, Escape clears; the marks go to `sf-bulk-actions`
  where the pair has it; empty lists are `sf-empty-state`.
- `sf-view` 1.21.0 (said 1.19.0 on its branch): `layout="cards"` draws `sf-view-cards` (the layout
  registry), only where the author turned it on (C297); the query carries
  `window {page, per_page: 24}`, «Показать ещё» continues the list; a press
  on a card opens the record card beside the list (C305) and the grid
  narrows; the first paint holds a grid of cards. The wiring lives in
  `view/js/cards.js`; `index.js` only calls it at its hook points.

### round/view-calendar

- `sf-view-calendar` 1.0.0 (owner decision C307, CA-1..CA-10; study
  ui-control `control/research/2026-11-18-calendar-view`): a new layout of
  the set, preview. Records sit on the days of their date field in a month
  of six weeks, a week or a day of hours, or a list; a record is moved and
  stretched by mouse, touch and keys (Ctrl+Shift+arrows), shown at once and
  pale until the host answers; a refusal puts it back and says why. Days a
  rule of the date field refuses dim with the reason while a record is held.
  Past `per_day` a day says «+N», which opens its list in place; «Без даты N»
  opens a column of undated records, dragged to a day and back; «+» on a day
  creates a record with its date. On a phone the month has dots and the
  chosen day's list under it. One Tab stop for the grid (the W3C date grid),
  PageUp/PageDown the period, Shift+F10 the event menu with disabled items
  and their reasons. Week start and time zone are the request's, never the
  view's.
- `sf-view` 1.22.0 (said 1.18.0 on its branch): `layout="calendar"` draws it. The query carries window
  `{range: [from, to), date_field, end_field}` and context `{timeZone,
  weekStart, locale}`; the undated records are a second `query.change`
  (reason `undated`); a move is `record.set {record_id, key, value, patch,
  revision}`; the first paint holds the month grid. The list head's calendar
  settings write `color_field` and offer no week start.

### round/view-r2

- `sf-view-table` 1.24.0 (owner decision C296, view round 2, VT-1..VT-18):
  the table draws columns and rows. A column head's menu (right press,
  Enter, Shift+F10) is sort, pin, hide and «Все колонки», then the width
  entries; the columns window is the SIMAI Framework `sf-settings` panel at
  the gear, without the table's own full-screen portal. With
  `inline-edit`, a short field (choice, a person with options, date,
  number, money) edits at the cell on a double press or F2 -- the
  Framework's menu or a small popover with the field of its type -- and
  emits `cell-set`; longer fields stay the record card's. A totals row at
  the foot shows the host's `totals` for the columns marked `total`. New:
  `total` (the grid's `aria-rowcount`, «all N»), `sort="key:dir"`, the
  `open` event `{id, newTab}`, `scrollToRow`, the `empty` and `error`
  slots, eight public `--sf-view-table-*` variables (the `--sf-table-*`
  names stay until 2027-01-01). Rows say `aria-selected`, a selectable
  grid `aria-multiselectable`; a title without an address is a button,
  not `href="#"`; the hover fill is the 8 % state; a status badge is at
  most the row less 8 and takes its option's scheme; the width grip is a
  24 zone; the empty-state action has air below it; numbers follow the
  page language; head cells never wrap letter by letter; the phone list is
  C259's («≡» after the box, status and amount at the end, «all on the
  page» box) with one Tab stop. The toolbar, search, filter, templates,
  create, layout switch, `pagin` and `setBulkActions` are dated former
  settings until 2027-01-01, noted in `SF.deprecations` on a table
  standing alone. Behind feature checks (parts not yet in a released
  pair): `sf-bulk-actions` after the rows of a table standing alone, and
  `SF.fieldRenderers.dateFilter` for date filters (C293 DF-1, DF-4, DF-6).
- `sf-view` 1.17.0, one number above the round's branches (1.15.0 head,
  1.15.1 table, 1.16.0 board, 1.16.0 card), carrying all four:
  - the list head, `head="list"` (C297 head part, C299, C300, C301; study
    2026-11-17-list-head-filters): a title row (name and count, the views
    menu, the display kind as `sf-segmented`, «Настроить вид», «⋯» by right)
    and a head row («Фильтр» with its bookmark, joined filter field buttons,
    «Очистить», the search up to 20rem, «Создать» the only filled button with
    its split menu); no gear in the table. A phone gets one icon row, a
    sideways row of fields and bottom sheets (`sf-drawer`); a desktop gets
    `sf-popover` windows. «Настроить вид» by kind with the C298 levels;
    record field settings in a side drawer. Intents `filter.*`,
    `settings.save`, `entity.fields.save`, `view.create_record`; the port's
    `describe()`; events `display-change` and `settings-open`. Without
    `head` nothing changes. Long saved filter names are cut only when
    `sf-button` has `overflow="truncate"` (feature check);
  - the layout registry; `layout="board"` (Larena's `kanban`) draws
    `sf-view-board`, an unknown layout warns once and draws the table; the
    board's first paint holds lanes, not a table, and stays until the board
    has drawn them (and the lane switcher's row on a phone), so nothing
    jumps;
  - `recordBeside(id, direction)` gives the next or the previous record id in
    the order the view shows (a board's: its lanes'), for a card that steps;
  - the skeleton of a selectable view on a phone holds the list's page box
    over its records (with `sf-view-table` 1.24.0, VT-2);
  - and, at the merge, `record-card="<id>"`: a record opened from the table,
    the list or the board opens in that `sf-view-properties` panel beside the
    list (docked from 64rem; the view marks itself
    `data-sf-drawer-dock-host` when the page marked nothing), Alt+Down /
    Alt+Up step through the view's order, closing gives the focus back to the
    row; without it the host's `record.open` as before. The board asks its
    lanes' counts with the cards (`window.totals: ["count"]`) and the money
    sums in a second `query.change` (reason `lane-sums`, `per_lane: 0`) once
    the board is drawn: count at once, sum when it arrives (agreed with
    Larena).
- `sf-view-board` 1.1.0: `sums-pending` holds each lane head's sum line
  while the sums come after the cards; `setLaneTotals([{value, totals}])`
  takes them without touching the cards or the cursors. 1.0.0 (preview, on
  `round/view-r2-board`) is the board layout (owner decisions C298, C304):
  lanes by one field from the host's lane window (the first `per_lane`
  records of every lane in one query; the sums, since the merge, in a second),
  cards with up to four fields in the «Кратко» place, a move as a change of the
  lane field the host settles, soft limits, folded and hidden lanes, one lane
  per screen on a phone, one Tab stop with the arrows inside. Options under
  `layouts.board` of `simai.view-config/1`.
- `sf-view-properties` 1.18.0, the record card by C305 (round 2, RC-1..RC-7):
  `edit` = `group` | `group+quick` | `none`. A group edits in SIMAI Framework
  `sf-form` (label above in the panel, beside in the full screen; Save
  first); a group with a picker, an upload or a set keeps the card's own form
  until `sf-form` takes them. A short field (choice, date, time, yes/no,
  number) edits in a window at its value and saves one value through
  `group.save`; «Изменить всё» is in the menu; a press on a long value opens
  its group with the focus there. `history` = `auto` | `off`: «История
  изменений» is a level of the same panel on `sf-list-timeline` (by day,
  before and after by the field's template, «Показать ещё», a filter in its
  menu), asked through the new port intent `record.history` (capability
  `record-history`); `SfPropertyView.historyFromRevisions` answers it from
  stored revisions. From 64rem the panel docks beside a list marked
  `data-sf-drawer-dock-host` (no scrim; `modal="true"` keeps it), the full
  screen shows the history as a 24rem column from 80rem, Alt+Down / Alt+Up
  step through the list (`sf-view-properties-step`), closing over unsaved
  entries asks first. Seven public `--sf-view-properties-*` variables;
  `--sf-property-view--sections-width` is a former name until 2027-01-01.
- Site, «Свойства» (owner decisions C300 and C302, round 2 page helper): one
  page template for every type, written whole by
  `site/scripts/build-properties.mjs` -- what the type stores and its
  templates (id, default, which of the four places each changes), one live
  example of four sections «Показ», «Кратко», «Правка», «Фильтр» (three
  samples; the compact form in a table column and on cards with a small edit
  window for short fields; the edit with «Сервер получит», then empty and
  required, a real error and read only; the open filter with «В запрос
  уйдёт»), a template switch that keeps the value and the server lines, then
  «Значение и сервер» with the field description, «Настройки», «Где
  хранится» (Larena, Bitrix) and the neighbours. Gone: the «Телефон» block,
  the three state cards, pagination, search, «Запись», «Свойства» and
  «Сохранить» in the examples, the HTML/CSS/JS tabs with the whole catalogue,
  variants as bottom text. Phone and password have pages of their own
  (C302 (1)); this pair draws them as string variants. The example reads the
  templates from the Framework registry (`templates`, `template`) and falls
  back to the former `variant` names.

### round/view-r1 (for 1.9.0)

- Over the SIMAI Framework pair `ui-1ed6b6c9a040` (npm 5.20261117.1612,
  ui-source `acc113415d98`, core.runtime 1.60.0; the round's helpers built
  over `ui-24d64b7f6eb7`, npm 5.20261117.1311); the site on Docara 3.17.0
  (was 3.14.1). Former names keep ending on 2027-01-01.
- `sf-view-table` 1.23.1 and `sf-view-flow` 1.1.6 follow the Framework files
  of the pair `ui-1ed6b6c9a040` they build in (`src/smart/pagination/index.js`
  takes its words from its language module, C282;
  `src/smart/helpers/confirm-surface.js` draws the status sign at 1/3, C151
  (1)); nothing of their own.
- `sf-view-properties` 1.17.0, the record card by C289 (round 1 group 2):
  a panel lays its sections out by width (an underline tab line with
  «Ещё (n)»; the section column in a full panel; a list of rows with «←» on
  a phone) and is drawn at a step of the drawer ladder, never wider;
  `panel-width` is a dated former name until 2027-01-01, mapped to the
  nearest step with a console notice. A record to read is an
  `sf-list-description` (label beside value, groups as headings) with no
  foot: «Удалить», «Копировать ссылку» and «Открыть на всю страницу» are
  rows of the head's «⋯», nothing stands outside the panel. The head is one
  row; a record opened from another shows «← <record>» above its title,
  and a panel with no `panel-label` is headed by `record.label` or
  `record.title` (it showed the record id).
  Save is never disabled: empty required fields are refused with a summary
  of links, a host's confirmation is asked with `sf-confirm`. No layout
  shift on the first paint, value buttons 24px on a phone, and the view asks
  the Loader for every tag it draws (no `defineFieldsOf` needed).
- `sf-view-table` 1.21.2 follows the Framework file it builds in
  (`src/smart/pagination/index.js` moved in the pair); nothing of its own.
- `sf-view` 1.13.2 and `sf-view-properties` 1.16.9 ask `sf-dropdown` for
  `appearance="bordered"`, the field look's current name (FM-9; `outlined`
  is its dated former name until 2027-01-01). The same look.
- `sf-view` 1.13.3: the bulk band orders its actions and marks a deleting
  one with SIMAI Framework `sf-pagination`'s own `isDestructiveAction` and
  `orderActions`; the set's copy is gone (Framework first, A3).
- `sf-view` 1.13.4, `sf-view-table` 1.21.3 and `sf-view-properties` 1.16.10:
  every former name that ended on 2026-12-01 (23 in `aliases.json`: view-table
  16, view 3, view-properties 4) now ends on 2027-01-01, after Larena moves to
  `data-sf-sets="admin view"` on 2026-12-15 with two weeks' margin (§13.4,
  G1). The old names keep coming; nothing to change for a host.
- `sf-view` 1.13.5, `sf-view-table` 1.21.4 and `sf-view-properties` 1.16.11
  ask their icon buttons and buttons for the look `ghost` where they asked
  for `link`, its former name (component.icon-buttons 1.14.0, RG-IB-1..3,
  C213): the printed row menu's `sf-icon-button--link` raised a console
  warning over the pair. The same look.
- `sf-view-table` 1.23.0 (view round 1 D1, D3, D5-D8, PD-9): create, the
  view's actions, the list's sort and a saved view's «⋯» open the SIMAI
  Framework's shared menu (`SF.menu.open`), not windows of the table; the
  filter, save-template and chip windows put «Применить» first and
  «Сбросить» after it; the toolbar's button groups walk by arrows
  (`roving.js`); every toolbar word is in `lang/`; the filter count is
  `sf-button-icon` `badge-count`; the Create row is one scheme; a date is
  the field renderers' reading in `<time datetime>` (the set's
  `format-value.js` is gone); a link cell is `sf-reference-link`; a date
  chip says «Позже», «Не раньше», «Раньше», «Не позже». The filter window
  keeps its menu and its two tabs, and the save-template, filter and chip
  windows still place themselves, until `sf-settings` has the parts (new
  order) and the Framework's filter window comes (FO-5).
- `sf-view` 1.14.0 (D4, D5): nothing of its own in the shadow root (the
  fallback search, view select and save and delete buttons are gone; the
  toolbar part shows only a toolbar the page slots); the default table and
  page row are light DOM, where the page's styles reach them (the table's
  search text stood 6 px from the icon there instead of the Framework's 8);
  the move dialog chooses through `sf-input-choice`. A page that slotted an
  empty `<span slot="toolbar">` to hide the fallback toolbar no longer needs
  it.
- `sf-view-flow` 1.1.5 (D10): «Отправить» first, «Отмена» after it, the
  status line after both (C159 (4)); dates are the field renderers'.
- `sf-view-properties` 1.17.2: dates are the host's or the field renderers'
  reading; a percent is the Framework's `formatPercent`, «12,5 %» and
  «12.5 %» (C203 (3)). One version above the card group's 1.17.0 and the
  table group's 1.17.1 (a branch number, not a set version), which met in
  the round's merge.
- `sf-view-properties` 1.16.4 (VP-5, VP-8) and 1.16.5: the page buttons in
  the drawer head beside the close are size 1/3, 8 apart (C205 (2)); the
  filled head of a phone panel clears them (taken back from ui-pro f29d4bf).
- `sf-view-table` 1.19.9 and `sf-view-flow` 1.1.3 follow the Framework files
  of the new pair they build in.
- `sf-view-table` 1.20.0, the table with actions on a phone (C259): below
  44rem a table whose host offers row actions keeps the box, «≡» and the
  columns marked `key_cell: true`, at the container's width with no sideways
  scroll; `key_line` names the column drawn as the key cell's second line.
  Every action of a row is in one menu, `sf-menu-context` bound with `for`
  to the rows of the table and the list: «≡», a list row's «⋯», the right
  button, the menu key, Shift+F10 and a long press open the same list
  (C164). Row menus follow the host's row actions, not `row-actions`.
- `sf-view-table` 1.20.1: the list toolbar's field, view buttons (filter
  and sort) and «Создать» stand `--sf-space-1` apart, 12 on a phone (C144;
  were 8); `sf-view` 1.12.4 prints its first-paint list toolbar the same way.
- `sf-view` 1.12.5, `sf-view-table` 1.20.2, `sf-view-flow` 1.1.4 and
  `sf-view-properties` 1.16.6 name the utility classes their templates write
  as relations, so the Loader asks for them with the component (a SIMAI
  Framework component gets them from the Loader's own list): the bulk band no
  longer gains its gap and moves 8 px down after the first paint (#172).
- `sf-view-table` 1.20.3: a resource row's «⋯» names its record («Ещё
  действия: <name>»), as «≡» does (PRO-ADM-9).
- `sf-view-properties` 1.16.7: a record opened to read starts with the focus
  on its title, not on the favourite star whose tooltip covered the title
  (PRO-ADM-16); a record with a field keeps that field.
- The browser test of saved views' first paint watches six pages at a time
  and fails a refresh that never settles (3 loads: 22 min to 4 min).
- `sf-view` 1.13.0, the list's footer of its own (owner decision C97 (5)):
  one row «41–60 из 240 · По 20 ▾ · ‹ [3] из 12 ›». The view draws the range
  (with «посчитать» where the host counts on request) and the page size, a
  quiet button «По 20 ▾» with a menu; the page row is `sf-pagination`
  `appearance="field"`, navigation only, its end buttons dimmed, not gone,
  so the row keeps its width while a person pages. A page row given without
  an appearance is given `field`: the view no longer relies on
  `sf-pagination`'s compatible footer, which retires on 2027-01-01. The
  state stays the page row's (`page-sizes`, its words, `sf-pagination-change`,
  `sf-pagination-count`); on a phone the field takes a line of its own and
  ends it. «Показать ещё» above the row, which a page row without
  `top="false"` drew, is not part of the footer (C97 (1)). The first paint
  draws the same row.
- `sf-view-table` 1.21.0, a column's width from the keyboard (C158 (5)): the
  table stays one Tab stop, the arrows walk the heads, and Enter (Shift+F10,
  the menu key, the right button) on a head with an edge opens «Изменить
  ширину · По содержимому · По умолчанию». «Изменить ширину» takes the focus
  to the edge, whose arrows are SIMAI Framework's `SF.Resizer.attach`
  (`sf-resizer` 1.3.0); Enter or Escape go back to the head. «По содержимому»
  fits the column to its content; «По умолчанию» drops the person's width,
  as a double click on the edge still does. The edge says its share («16 %») and
  its name from the language files (it was Russian in the template). Space on
  a sort button still sorts; Enter there opens the menu.
- SIMAI Pro products batch, the view's part (2026-11-17). `sf-view` 1.13.1:
  the move and confirm window's footer puts the main action first at the
  start and a quiet «Отмена» last, 8 apart, 4 compact (C159 (4), C144; it
  was an outline «Отмена» first and the main button at the end, 20 apart).
  `sf-view-table` 1.21.1: filter chips stand 4 apart (C105 H5; were 8) and
  use the tag's current names (`kind`, `active`, `sf-tag-close`; `type`,
  `root-class="active"` and `close` were the former ones, `close` a dated
  alias until 2026-12-01); the search fields have the glass at the start,
  the field's own clear (Escape clears too) and an accessible name (C123,
  C153 (6)); a group action's button in a row («Опубликовать») and a host
  action whose `menu` is `row-settings` open the one standard row menu, the
  group's members alone for a group (C164 (2)): the table's hand-drawn second
  row menu is gone. `sf-view-properties` 1.16.8: the count beside «Неразмещённые»
  is a grey tonal `sf-badge` (C140 (3)), not a tag.
- `sf-view-table` 1.22.0, the gear's window on SIMAI Framework `sf-settings`
  (owner decision C106): the column settings are `sf-settings look="panel"`,
  not `sf-menu-context` tabs with rows the table drew. «Поля» is the panel's
  fields list with its search: a shown column has the theme's light fill and
  a check at the end, the handle stands at the start (drag or Alt+arrows),
  the pin is the Framework's pin button and pinned columns stay on top.
  «Вид» holds the density as a choice (the fill alone) and switches for the
  lines, one line, the held head and «Для всех моих таблиц». Everything still
  applies at once with the same events (`save {kind: columns}` with reason
  `column-visibility`, `column-pin` or `column-order`; `view-change`);
  «Сбросить» puts the fields back as the window opened with them, or the
  view to its defaults, by the tab it stands on; the window reopens on the
  tab it was closed on. The panel draws at the gear's density (C22): the
  handles and pins the table wrote at 1/2 by hand are gone, a size reaches
  it only when the host wrote one; on a phone it is the bottom sheet. The
  labels `column-move-label`, `pin-column-label`, `unpin-column-label`,
  `column-search-placeholder` and `column-search-empty-text` are no longer
  read by the gear: `sf-settings` says its own words in the page language.
  The filter window keeps its tabs: its saved views need a sortable,
  pinnable choice of one with a row menu and a rename in place, which
  `sf-settings` does not offer yet.

## 1.8.3 — 2026-11-18

- Over the same SIMAI Framework pair `ui-141822273efe`.
- `sf-view-properties` 1.20.2: the panel accepts a host that declares
  `simai.property-view-port` 1.20.0, 1.21.0 or 1.22.0 (SIMAI Framework group
  build 13). The three versions only add: field settings `template`,
  `templateParams`, `decimals`, `holder` and new type names (1.20.0), the
  record history and neighbours behind their own capabilities and the
  refusal `revision_moved` (1.21.0), publishing and locking a view and the
  view's head, locks and required profiles (1.22.0); 1.19.0's conformance
  cases are unchanged. Nothing the panel reads or writes changes: it asks for
  none of the new things, a field sent with `template` alone is drawn with
  its type's default, a type name it does not know is not offered for
  editing and nothing is written for it, and `revision_moved` is shown as a
  refusal with nothing written. A 1.22.0 host reads this panel's shared view
  saves and a layer's `variant` until 2027-01-01. Without this, a page on the
  SIMAI Framework pair that carries 1.22.0 would refuse the panel's host.
  (1.20.0 is a version on an unreleased branch and 1.20.1 ui-pro's own copy;
  neither is in this set.)

## 1.8.2 — 2026-11-18

- Over the same SIMAI Framework pair `ui-141822273efe`.
- `sf-view-properties` 1.19.2: the panel accepts a host that declares
  `simai.property-view-port` 1.19.0 (owner decision C294). 1.19.0 adds two
  optional money settings (`currencies`, `currencyDisplay`) and drops a
  percent's default bounds; its conformance cases are 1.18.0's, unchanged,
  so nothing the panel reads or writes changes. The panel does not read the
  two money settings yet, and a percent without `min` and `max` still stops
  at 0..100 while typed; a value the host sends is shown and kept as it is.
  Without this, a page on the SIMAI Framework pair that carries 1.19.0 would
  refuse the panel's host. (1.19.0 is a version on an unreleased branch and
  1.19.1 ui-pro's own copy; neither is in this set.)

## 1.8.1 — 2026-11-15

- Over the same SIMAI Framework pair `ui-141822273efe`.
- `sf-view-table` 1.19.6: a checked row box draws its tick at once. The
  tick was in the row (1.19.0) but its glyph waited for an icon font that
  had it: an unchecked box names no glyph, so the page's first font had no
  «check» and the first box checked stayed empty for a second font (0.6 s on
  a fast line, more on a slow one; DEV recipes p1). A table with boxes asks
  for «check» and «remove» with its first font, and a drawing hands a newly
  checked box's tick to the Loader. The bulk buttons were already per C116
  (regular, «Удалить» outlined danger and last; measured again).
- `sf-view-properties` 1.16.0, the record panel against the drawer decisions
  (R243 study; C14, C96, C99, C144, C148, C153, C157, C159): one head with
  the SIMAI Framework's `sf-button-close` last in it (it was a round button
  of the panel's own on the scrim); on a phone a section opened from the
  list is a level of the panel with «Назад» and the section's name in that
  head (it was a second head row); the title on the window step, the heading-4 role
  as in sf-drawer and sf-modal (20/24 at any density, 16 on a phone; it was
  24/32); action rows 8 apart, 4 compact (were
  20 and 16); «Отмена» and «Вернуться к правке» quiet; «Изменить» with a
  capital; while a group is edited the labels and their «*» in the text
  colour; no lines between the phone's section rows; the section column is
  vertical `sf-tabs` (C96 (5), TR-13) without the tree's folder icons. The
  strip beside the panel keeps copy-link and open-full and is gone without
  them. A host that found the close in `.sf-property-view-edge` finds
  `[data-action="close"]` in `.sf-property-view-head`; a host that read
  `.sf-tree-item` in `.sf-property-view-sections` reads `[role="tab"]`.
- `sf-view-properties` 1.16.3: the panel's head row is laid out by the
  component's own sheet, not by the `grow` and `gap-1/3` utilities, which
  the Loader asks for only after the first render. On the first open of a
  panel the close was drawn beside the star and moved to the row's end
  113-124 ms later (94-118 px at 1440); it stands at the end from the first
  drawn frame now. (1.16.1 and 1.16.2 are the versions of ui-pro's own
  patched copies; they are not in this set.)
- Known limit, as in 1.8.0: the `view-flow/ask` first-paint case at 390 px
  stays on the set's known-failure list. The `sf-input-date` fix (its
  wrapper aligned to the top) is not in a released SIMAI Framework pair yet;
  the case is dropped at the repin on the pair that carries it.

## 1.8.0 — 2026-11-15

- Pinned to SIMAI Framework `ui-141822273efe` (ui-source `f92aeee74518`,
  npm `@simai-studio/ui@5.20261115.29`, core.runtime 1.56.0); the set still
  needs core.runtime 1.51.0 or newer. The pair carries what the entries
  below needed (sf-menu-context's point anchor, utility.table 1.3.0,
  field-renderers 1.9.0 with sf-input-lookup 1.10.0, sf-spinner 1.4.0).
  1.7.2 was never released: its entries (`sf-view-table` 1.18.2) are
  folded into this one, at the end.
- `sf-view-table` 1.19.5: the printed first paint and the drawn table lay
  the columns out by one rule (gate 24): every data column at its content
  width on one line, the last data column nobody sized taking the spare
  room, the select, settings and actions columns at their declared widths.
  The printed table shared the spare room between every column and drew the
  select column as wide as its box's label wanted, and the measured widths
  were rounded up to a 4 px grid, so every printed cell moved when the code
  measured (CLS 0.035 at 1280, 0.041 at 1440). A table with rows is
  content-sized from its first render, and a content-sized table takes no
  column floor (its last column stood at 160 on a phone). The column
  window's footer stands on the menu's own inset (C105 H4, C106): its
  buttons stood at 11 from the panel's padding edge beside the search and
  the rows at 15, where the Framework's panel rows put their text.
- `sf-view` 1.12.3: the first paint's control blocks (the saved-views place,
  the layout switch, the create split arrow, the actions button) are the
  controls' boxes again. The pair's skeleton draws a text bar at the capitals'
  height (C136 (1)), which held them at 30 of 40 (24 of 32 compact).
  The page row of the first paint is sf-pagination 1.5's compatible footer
  (C97): on a phone the view no longer grows 48 px when its answer comes.
- `sf-view-table` 1.19.4: a size 1/2 table is 32 again (28 compact and on a
  phone): the row holds the step and its cells follow it. The pair's class
  table puts the step-1 control height on every cell (utility.table 1.4.0,
  C146 (1)), which held size 1/2 rows and the head at 40 (36 on a phone).
  The toolbar holds its own gaps: a table drawn before its sheets moved its
  search field by 12 px when the gap utility came.
- `sf-view-properties` 1.15.2: the bar of actions stands on the drawer's
  floor again (sf-drawer 1.10.5 keeps no stable scrollbar gutter, C105 H6;
  the panel's foot stood 14 px below it), and the skeleton's tab strip stands
  over the hairline as sf-tabs' underline strip does (it was a pixel taller).
- `sf-view-table` 1.19.3: a list row's context menu (right click,
  context-menu key, Shift+F10) follows the table's selection rule (C164 (3)):
  on a selected row it acts on the whole selection under «Выбрано N» with the
  actions all of them offer; a row outside the selection becomes the
  selection first. Table and list share one code path. Before, the list left
  the selection alone and opened only the row's own button list.
- `sf-view-table` 1.19.2: the toolbar's view actions and a filter template's
  actions draw ⋯ (`more_horiz`), not ⋮ (C155 (2), TL-1). A right click on a
  row opens its menu at the pointer (C164 (1); sf-menu-context's point
  anchor), not under the row's ≡; the keys still open it at the ≡. The list's
  rows get the same right click, context-menu key and Shift+F10, with the
  list their own button opens. `sf-view` 1.12.2: the bulk band's Apply over a
  deleting action writes `status="danger"`, not the former `error` (same look;
  the destructive rule is sf-pagination 1.6.0's).
- `sf-view-table` 1.19.1: every menu of the table is on the table's step
  (owner remark 2026-11-15): the row menu, which lives on `<body>` or in the
  open dialog, takes the table's resolved size (the attribute, else 1) and the
  density of the table's area on every opening; it had no size and opened at
  the menu's own 1/2 (32 px rows, 14 px text) beside a size-1 table. The
  menus the table draws itself take the resolved size too. `sf-view-properties`
  1.15.1: its «⋯» and view menu the same. Works on the released pair.
- `sf-view-table` 1.19.0: `--sf-table--row-text-inset` is the cell spacing
  plus `--sf-space-1` (16 at 1440, 12 compact and on a phone), the edge
  inset the SIMAI Framework table gives the first cell from utility.table
  1.3.0 (C77, C105 H6); it was the cell spacing plus `--sf-a8`. A related
  list in `sf-view-properties` keeps its row text on the field-label axis.
- `sf-view-table` 1.19.0, the table of owner decision C146: rows 40 (32 at
  `size="1/2"` and compact, 48 with a second line), the head as tall, quiet
  (medium, `--sf-on-surface-variant`, no fill); number columns end-aligned
  with tabular digits and no wrap; lines, hover and selection fill, stripes
  only by the author's new `stripes` attribute (the person's «Вид» no longer
  offers it); row actions as variant В (R239): «≡» at the row's start holds
  every action, the hover-only «Действия» column is gone, the main field is
  the link that opens the record, the right button, Shift+F10 and the menu
  key open the same «≡» menu (on a selected row it acts on the whole
  selection, «Выбрано N»; «Удалить» last after a divider, C164); bulk
  actions are regular buttons, the deleting one outlined danger and last
  (C116; also the Apply of `sf-view`'s bulk band, 1.12.1); a checked row box
  draws its tick again; cell badges tonal (C140); the sort mark only on the sorted column; a title up to two
  lines, then an ellipsis and a tooltip; a table with actions is a grid with
  one Tab stop and arrow keys, column-resize edges are no Tab stops (RS-10);
  `layout` defaults to `auto` (a list below `list-below`), a plain table on a
  phone scrolls in its frame with its first column pinned, and the empty
  state stays in view (TB-11, TB-12). Density now moves a table with a size
  too (C79), and the published `--sf-table-*-block-size-1/2` names follow
  it (28 on a compact page; they held 40 there).
- `sf-view-properties` 1.15.0: a record, a relation, a user and a paged
  lookup field are edited in `sf-input-lookup` (owner decision C139 (1)):
  focus shows the host's first page, typing searches through the host,
  «Показать ещё» follows the cursor, the value is written as
  `{value, label}`. The rule relates `cl-input-lookup` (lazy). A short list
  given whole stays `sf-dropdown`.
- `sf-view-table` 1.18.2: rows name their fill to the SIMAI Framework core
  mix `sf-place-fill` (C43 D3, D4). A hovered, selected, open and
  selected-and-hovered row, in the table and in the phone list, declares
  `--sf-surface-underlay` as the row's own opaque base and
  `--sf-surface-place-fill` as the tint it paints: a tonal badge on the row
  keeps its tone, and an anchored badge's ring takes the row's tint, where
  on a hovered row it cut the tint out to the bare place colour.
- `sf-view-table` 1.18.2: the busy overlay's spinner carries its words as
  `label` with `label-hidden` (owner decision C138) instead of an empty
  label and an `aria-label`; the status region says them once.
- `sf-view-table` 1.18.2: a list empty only because of its filters draws
  `filter_alt_off` in its «nothing found» brick (owner decision C120 (3));
  a search, or a search with filters, keeps `search_off`.

## 1.7.1 — 2026-11-12

- Built over SIMAI Framework `ui-7fb26d395af2` (ui-source `8c13bf45aeca`,
  npm `@simai-studio/ui@5.20261112.1807`, core.runtime 1.54.2); the set
  still needs core.runtime 1.51.0 or newer. That pair's journal records the
  former save names of `sf-view` (`event-view-save-kind-view`), so the set
  no longer keeps them pending.
- `sf-view-table` 1.18.1, also: the shadow at the end of the pinned columns
  is the surface role `--sf-surface-state-select` (the 8% state step) in
  place of `--sf-alpha-8`. The Framework's components read the surface
  roles since that pair (DEV acceptance 2026-11-10 Q3), so the shadow
  follows a coloured place too; on a neutral place it is the theme's
  neutral at 8% where it was black or white at 8%.
- `sf-view-table` 1.18.1: the toolbar holds still from its first frame when
  the page declares saved views (DEV decision msg-e39bb812). The table that
  is an `sf-view`'s content no longer draws on its own while the view's
  code is still on its way: the Loader defines the table first, and for a
  frame or two it showed its own toolbar (the search field across the whole
  row, the filter button and the saved-views control coming a frame later)
  before the view's skeleton replaced it, so the toolbar moved by the
  controls' width (182 px with saved views declared and 142 px without at
  1440; at 390 the bar went from 80 to 36 px tall). It draws once `sf-view`
  is defined, and the first toolbar on the page is the skeleton, whose
  saved-views slot (since 1.6.1) is the drawn control's place. Static
  markup a server printed is adopted as before. Probe
  `data-view-saved-views-first-paint` watches it frame by frame through the
  real Loader: sheets in the head, withheld and late, three loads, light and
  dark, 1440 and 390, with saved views and without.
- `sf-view-table` 1.18.1, also: on a phone the first drawn frame is the
  compact toolbar and the list when the answer was in before the code was
  defined (Core's early port call answered quickly, the normal case on a
  fast host; DEV acceptance D1). The table chose its layout by a width it
  read only after the first paint, so for one or two frames it drew the
  desktop toolbar (the search field across the row, Create and Filter on
  the rows below, 80-124 px, then 36; the field moved 88 px and Create 322
  px), also over a server-printed table. It reads its box's width before
  the first render now. Probe `data-view-saved-views-first-paint` adds the
  data-first order (the answer at once) beside skeleton-first.
- `sf-view-table` 1.18.1, also: the content table waits for `sf-view` at
  most 3 s, or half a second after the view's script fails to load (the
  Loader tries the other form once), and then draws on its own, without the
  view's toolbar, with one console warning; a view whose code never came
  left the area blank for the page's life (D2). Probe
  `data-view-table-without-view`.
- The site page «Изменения» lists every version since 1.2.0 (it stopped at
  1.1.0).
- Known limit: at 1440 the filter button, the saved-views control and the
  search field's start still move 1.1 px once, with saved views and
  without, in the frame the icon font's subset is replaced (R078): the
  button's label is set again 1.1 px wider. It is the SIMAI Framework's
  font loading, not the set's; the probe reports it as a font step.

## 1.7.0 — 2026-11-11

Carries 1.6.1, which was not published on its own.

- `sf-view` 1.12.0:
  - A page asks the view to save a shared saved view with `save`
    (`sf-view-save {kind: "view", key, label, revision?, roles?}`,
    vocabulary 1.1.5 §9). The view raises `view.save_shared` as before; a
    save of another kind is left alone. The former names
    `sf-view-saved-view-intent` and `sf-data-view-saved-view-intent` are
    dated aliases until 2027-01-01: still heard, their detail read as a
    view, each use noted in `SF.deprecations`. The new name sent without
    `kind` is read as a view too and is not noted.
  - The first paint holds the optional toolbar controls known before the
    answer: the layout switch (`layout-switch`), and the create kinds' arrow
    and the toolbar actions' button when the page gave its table
    `createItems` or `toolbarActions` before the first paint. On a desktop
    table the search field no longer moves when they are drawn. The list's
    sort button is still drawn with the answer (its column is the port's),
    so a compact list with a sortable column still moves the field: see the
    known limits below.
- `sf-view-table` 1.18.0: the table's own windows by their C32 kind, from
  the Framework's popup widths: the filter with its saved views and the
  column settings are panels (`--sf-popup-panel-width`, 20rem, 18rem
  compact, or the trigger's width when wider); saving a template and a
  chip's filter are forms (`--sf-popup-form-width`, 20rem, 18rem compact;
  they were as wide as their content). The menus keep `sf-menu-context`'s
  widths.
- `sf-view-flow` 1.1.2 (preview): over the new pair a declined answer says
  nothing (SIMAI Framework C35/R067): the status line is empty where it
  said «Отменено». Probe `p2-cancel` follows.
- Known limits:
  - The list's sort button is not held by the first paint. A compact list
    with a sortable column (every phone list by default, and a desktop
    `layout="list"`) moves the search field when the answer draws the sort
    button: 44 px at size 1 (48 in a desktop list), 36 px at size 1/2 and
    under compact density. It moved 132 px on a phone in 1.6.0. The fix
    needs a first-paint hint in a later `simai.dataview-port`.
  - Controls the page gives after the first paint (`setCreateItems`,
    `setToolbarActions` once the skeleton is on screen) are not held.
  - A table forced to `layout="table"` on a phone opens its forms (saving a
    template, a chip's filter) as a 320 px window at the trigger, not as the
    bottom sheet SIMAI Framework C32 asks for on a phone (open, C19). The
    phone list (`layout="auto"`) opens its filter as a full-width bottom
    sheet and offers no template saving.
  - On a page where the icon font arrives late, a date field drawn by
    `sf-view-flow` (its `sf-input-date`) is 1 px shorter once the icon font
    is in (29 → 28 px line, the flow 339 → 338 at 390). The date control's
    wrapper sits on the baseline of the calendar icon, which the SIMAI
    Framework holds at size 0 until its font is loaded. The fix is in the
    SIMAI Framework (`sf-input-date`'s wrapper aligned to the top); the
    first-paint gate lists `view-flow/ask` as a known failure until the set
    is repinned on the pair that carries it (DEV waiver, this release only).

## 1.6.1 — not published (carried by 1.7.0)

- Built over SIMAI Framework `ui-2bd5a3ab478a` (ui-source `d25a01f9989d`,
  npm `@simai-studio/ui@5.20261110.1541`, core.runtime 1.51.0); the set now
  needs core.runtime 1.51.0 or newer, the pair that carries the roles
  `--sf-surface-underlay` and `--sf-surface-place-solid` the C43 rows read.
- `sf-view-table` 1.17.1:
  - The head row is on the ladder: a one-line row of its step, 40 at size
    1/2 and 48 at size 1 beside rows with the box and menu, with or without
    the box and the sortable column controls (it was 45 and 57 with them,
    33 to 41 without). `--sf-table-head-block-size-*` say 40 and 48.
  - The published box agrees with the tables under page density (C22): the
    `-1/2` names are the `size="1/2"` table on every page, 40/48/40 on a
    compact page too (they said 36/40/29); the `-1` names are the table
    without a size in the density they are read in. They are also declared
    on every element with `data-sf-density`, so a normal region of a compact
    page reads the normal box.
  - A draw reads the column settings once (simai/ui-pro#1, counted over
    one `setRows()` draw: 268 reads for 8 rows and 343 for 60, now 4), and an
    idle row's actions cell is the bare cell (simai/ui-pro#2: 29 nodes a row,
    was 31).
  - A selected row, a selected list item and the open record give a tonal
    badge on them a solid base
    (`--sf-surface-underlay: var(--sf-surface-place-solid, var(--sf-surface-place))`,
    C43), so a warning or error fact keeps its colour there (pair
    `ui-2bd5a3ab478a` and newer).
- `sf-view` 1.11.1: when the page declares saved views before the first
  answer, the first paint holds the saved-views control's place in the
  toolbar, and the search field no longer moves when the control is drawn
  (it moved 54px at 1280); the skeleton's head and toolbar gap follow the
  table. The skeleton's toolbar is the drawn one: the filter at the start,
  the field and the create button at the end, the buttons as wide as their
  labels make them (they were a fixed three controls, 9.72 / 16.5 px short),
  and in the compact list the field first with the two as squares after it
  (the field moved 116 / 92 px on a phone). The search field no longer moves
  from the first paint to the drawn toolbar, except where the list's sort
  button is drawn: a phone list with a sortable column still moves it 44 px
  (36 px at size 1/2), see the 1.7.0 known limits.
- `sf-view-properties` 1.13.3: the controls the panel draws (the open-all
  bar, the group and section buttons, the section tabs, the profile picker,
  the edge controls) carry the panel's size only when it has one (C22), as
  `sf-view` and `sf-view-table` do since 1.6.0: under compact density a
  panel with no size draws them at 32, size 1 keeps 40. Probe
  `property-view-density-controls`. Nothing to change for a host.
- Proposal, not built: a section rail in the `sf-view-properties` skeleton
  (package/README.md).

## 1.6.0 — 2026-11-10

- Built over SIMAI Framework `ui-a0370c0c99fb` (ui-source `7d2f4dc74fdf`,
  npm `@simai-studio/ui@5.20261110.34`, core.runtime 1.49.0); the set still
  needs core.runtime 1.43.0 or newer.
- The list of resources (owner decision C31), with no new tag.
  `sf-view-table` 1.17.0:
  - `columns[].list` gives a column its role in a list row: `status` (an
    `.sf-dot` whose word is its tooltip and its accessible text), `title`,
    `supporting` (joined into the second line), `fact` (an unlabelled
    `sf-badge` in columns of one width, quiet when fine, warning or error
    when not) or `hidden`. A column without a role stays out of the list.
  - `quick-actions` puts up to three row actions in the row as icon buttons,
    always shown; the rest are in a `more_horiz` menu in place of ≡, and
    below a 37.5rem container the quick ones fold into it.
  - `row-open="row"` opens the record from anywhere in the row, through the
    same `view` intent as the title link; the row's buttons keep their own
    work, ↑/↓, Home and End move between the rows, a double click opens once.
  - `layout-switch` draws a list/table `sf-segmented` in the toolbar, not
    below `list-below`; the choice is kept per person (`SF.Preferences` field
    `layout`) and said by `sf-view-table-layout-change {layout}`; the action
    `set-layout {layout}` sets it.
  - On a phone (below 32rem) a list row is `--sf-ui-3--control-height` and
    keeps only its most worrying fact.
  - A list row is a rung of the ladder: 48 at size 1/2, 56 at size 1.
  - One row model for every table: a body cell's padding comes from the
    rung of two lines of the step's text, and a row stands on the rung
    below it. Size 1/2: one line 40 (was 45), two lines 48 (a link with its
    subtext was 48, a wrapped text 53). Size 1: one line with the row menu
    48 (was 73), two lines 56. The size-1 head is 41, 57 with its box (was
    57 and 73). The published `--sf-table-row-*-block-size-*` follow.
  - A column with a list role draws the same in a table cell: a status as
    the dot with its word, a fact as its badge.
  - The row the person is on (`data-current`, where the keys and a press
    leave them) is kept apart from the record the page has open (`current`,
    `aria-current`): the keys no longer move the open record, and list rows
    carry `aria-current` too.
  - Under compact density (`data-sf-density="compact"`, desktop) a table
    without a size takes the ladder one rung down: 40 with its controls, 48
    with a supporting line (they were 57 and 61).
  - The list's look points (owner, 2026-11-09): the title in the text colour,
    medium, underlined on hover; the open record filled with
    `--sf-primary-container` beside `aria-current`, the keyboard's row with
    the focus ring only; «more» 36 on a phone; the search field, Create and
    the rows on one line (R077).
  - The controls inside are relative (C22, a Larena report): a table without
    a size writes no size on its toolbar, menus and row controls, so compact
    page density gives them 32 at 1280 (they stayed 40); a host with a size
    still hands it down.
- `sf-view` 1.11.0 passes its own `layout` on (it used to set `auto` for a
  page's list and `table` for an embedded one), and `layout-switch`,
  `list-below`, `quick-actions` and `row-open` with it; `list-roles="key:role,…"`
  gives the columns their list roles for a host on `simai.dataview-port`
  1.14.0 or earlier. The view speaks 1.15.0, whose columns carry `list`, and
  passes it on; `list-roles` is a dated alias until 2027-01-01, noted in
  `SF.deprecations`. A saved view carries the layout in `settings.layout` and
  opening it puts the layout back; the first paint draws the person's choice.
  A view without a size writes none on its table, page row, selection band or
  Show all (C22): under compact density they follow the page.

## 1.5.1 — 2026-11-09

- Built over SIMAI Framework `ui-b4a77681f0a7` (ui-source `a29cc9989beb`,
  npm `@simai-studio/ui@5.20261109.1121`, core.runtime 1.47.0); the set
  still needs core.runtime 1.43.0 or newer.
- `sf-view-table` 1.16.1: the avatar's `max-width` reads
  `--sf-table-avatar--max-width` with the fallback `none`, what it drew when
  no page set it; the pair range lists no variable bound by the page.
- `sf-view-properties` 1.13.2 (with the skeleton fix next): the arranging bar's section title
  reads rung 1 of the text ladder (`--sf-text--size-1`,
  `--sf-text--height-1`), 16/24 at sizes 1 and 1/2, what it drew while it
  named `--sf-title-small`, a role the Framework has no token for.
- Probes: `table-behaviour`, `table-list-layout`, `data-view-declared-port`
  and `data-view-reloads` load the icons sheet, which draws an icon as one
  glyph on a page with no Loader (ui-source `ea3a53ca`); over the earlier
  pairs the icons drew nothing, so these probes measured controls 0 wide.
  `table-list-layout` also loads `sf-input` and the control sheets and
  requires every toolbar control drawn; `data-view-declared-port` lets the
  toolbar move when a port brings a capability more (a control comes in) and
  holds everything outside it still. Nothing changes on the page.

- `sf-view-properties` 1.13.2: the loading skeleton's strip of section tabs
  takes the box `sf-tabs` takes (simai/ui-pro#3): a tab's height (the
  control height of the view's size), the tabs' hairline and their empty
  panel, from the tabs' own sheet. It was one text line, so with
  `sections-as="tabs"` the record moved down by 49px at size 1 (41px at
  1/2) when it came; now the first group stands where the skeleton drew it.
  `skeleton.html` prints the same markup. Nothing to change for a host.
  Probe `property-view-pro-issues-3-4` holds #3 and #4 in both themes.

## 1.5.0 — 2026-11-09

- Built over SIMAI Framework `ui-cb287da78ab1` (ui-source `44a5efda6649`,
  npm `@simai-studio/ui@5.20261109.559`, core.runtime 1.45.0); the set now
  needs core.runtime 1.43.0 or newer (it was 1.25.0): it names the theme
  roles by their C16 names and the shadow places of C20.
- `sf-view-table` 1.16.0: `sf-view-table-template-save` carries
  `{templates}`, a list of one template (saved from the form) or several
  (Apply on the Templates tab), each `{key, label, selected, data,
  settings}`, at least one (decision «Event detail that is not a flat
  object», 2026-11-09). The detail used to be the template itself or an
  array of them; `sf-table-template-save` (until 2027-01-01) and
  `onTemplateSave` (until 2026-12-01) keep that detail through the
  element's adapter. A host listening to `sf-view-table-template-save` reads
  `detail.templates`.
- `sf-view` 1.10.0: reads `detail.templates` of the table's template save,
  and a bare template or array from an older table until 2027-01-01.
- `sf-view-properties` 1.13.1 and `sf-view-flow` 1.1.1: a choice drawn as
  buttons relates `cl-segmented`, the rule that serves `sf-segmented` and
  `sf-button-group` since the pair `ui-d6f01121baca` (`cl-button-group` is
  its forwarded former name).
- All four: the theme roles and the background utility by their C16 names
  (`--sf-surface-page`, `--sf-surface-area`, `--sf-surface-popup`,
  `--sf-shadow-popup`, `--sf-primary-outline`, `--sf-primary-state-select`,
  `bg-surface-page`; the former names are dated aliases of the same values);
  the buttons ask for `appearance="ghost"`, `scheme="on-surface-variant"`
  and `status="danger"` (link, secondary and error are their former names,
  drawn the same). The reference names one `args` object per action
  (standard §4.4); the methods already took that form beside the fields in
  order. First-paint snapshots retaken over the pair. Nothing changes on the
  page.
- `sf-view-table` 1.15.2: its windows (filter, field and settings windows,
  menus) are a surface of the one layer stack: a press outside and Escape
  reach them through the stack, only while they are on top, and they are
  drawn at the stack's height; Escape on a window inside a record panel no
  longer closes the panel too. `--sf-table-context-menu--z-index` still wins.
- `sf-view-properties` 1.13.0 (1.12.0 and 1.13.0 in one step, two branches
  merged; port 1.18.0 and titles in 1.12.0, the layer stack in 1.13.0):
  speaks `simai.property-view-port` 1.18.0 beside 1.0.0-1.17.0. The port
  declares the settings the set-drawn types read since 1.11.0 (`currency`,
  `columns`, `minRows`, `maxRows`, `parts`) and a number field's `min`,
  `max`, `step` and `precision`, all optional; the SIMAI Framework field
  renderers (module.smart-field-renderers 1.5.0) draw the cells and filters
  of money, percent and items and keep a number whose value is a string a
  decimal string. Titles read the text ladder, not the heading roles, under
  the heading ladder (C21): the title at size 1/2 keeps rung 2 and a group
  title rung 1; unchanged on the page. The panels stand on SIMAI Framework's
  one layer stack (core `layer-stack.js`), the stack `sf-modal`, the drawers
  and the menus share, instead of a list, an Escape listener and a dim of
  their own. Escape reaches the top layer only: over an `sf-modal` or a menu
  opened from a panel it closes that, not the panel, and of two stacked
  panels the upper one. A panel below another is dimmed by the overlay of
  the one above (the drawer's scrim), with no opacity of its own. A panel
  still never closes itself: every close its drawer starts is asked of the
  host as `sf-view-properties-close` with `unsaved_fields`, now also with
  `reason` `outside` for a press on the dimmed page, which closed the drawer
  and left the panel open before. Escape in a naming row leaves the row
  only. Same pair and core.runtime floor (1.25.0).

## 1.4.0 — 2026-11-08

- `sf-view` 1.9.0: speaks `simai.dataview-port` 1.14.0 beside 1.0.0-1.13.0;
  a selected bulk action the host asks to confirm is asked of the person and,
  confirmed, sent again with the digest (`payload.confirm`), as single writes
  already were.

- `sf-view-table` 1.15.1: a filter option drawn as a badge is a tight badge
  (`sf-badge` `tight`, SIMAI Framework `sf-badge` 1.3.0, pair
  `ui-2a671352d67b`), as a cell's choice badge is; on an older pair the
  attribute is ignored.
- `sf-view-properties` 1.11.1: the record's title keeps rung 3 and the views'
  list heading rung 4, where they fell back to the heading-4 and heading-3
  roles that the content heading ladder (`tokens.typography` 1.2.0, docs
  review R022) moves to smaller rungs; unchanged on the page.
- Built over SIMAI Framework `ui-0c23f6a0af12` (ui-source `da48ba8fde77`,
  npm `@simai-studio/ui@5.20261108.1449`, core.runtime 1.39.0), the pair
  with the content heading ladder and `simai.dataview-port` 1.14.0; still
  runs with core.runtime 1.25.0 or newer (the tight badge needs
  `ui-2a671352d67b` or newer).

## 1.3.0 — 2026-11-07

- `sf-view-properties` 1.11.0: five property types drawn by the set from
  SIMAI Framework controls (Larena property types standard, notes of
  2026-11-03): `money` {amount, currency} (the currency's sign, or a currency
  choice; minor digits by ISO 4217), `percent`, `items` (rows over columns:
  typed and computed cells, totals, rows added, moved and removed within
  `minRows`/`maxRows`, a card a row where narrow), `compound` and
  `ru.requisites` (checked part by part and together). Decimal strings
  throughout, never a float; an entry that is not a value yet holds the save.
  Their settings are due in `simai.property-view-port` 1.18.0. The row
  bounds Larena writes `min_rows` and `max_rows` are read as `minRows` and
  `maxRows`, as every field key of the port is camelCase; a column's `type`
  and `settings` are read beside `propertyType`.
- `sf-view-flow` 1.1.0: draws the same five types through the shared field
  value.
- Same SIMAI Framework pair `ui-1e5ec795a1ce` (ui-source `54c89e61ef9b`, npm
  `@simai-studio/ui@5.20261106.1146`); needs core.runtime 1.25.0 or newer.

## 1.2.0 — 2026-11-06

- `sf-view-flow` 1.0.0 (preview): a few properties as a block in a
  flow (a chat, a feed): shows a record's fields, or asks for a few and sends
  them, then keeps the answer read-only. Same field descriptors as
  `sf-view-properties`; the answer is the event
  `sf-view-flow-answer {id, accepted, values}` and the host settles
  it with `settle()`. Design: `docs/design/sf-view-flow.md`.
- `sf-view-properties` 1.10.1: the field value moved into
  `js/field-value.js`, shared with the new block; no change in behaviour.
- `sf-view` 1.8.2: its first paint snapshots retaken over the new pair
  (`sf-dropdown` 1.6.0 prints its empty-state placeholder); no change in
  behaviour.
- Built over SIMAI Framework `ui-1e5ec795a1ce` (ui-source `54c89e61ef9b`,
  npm `@simai-studio/ui@5.20261106.1146`, core.runtime 1.30.0), the pair that
  registers `sf-view-flow`; still runs with core.runtime 1.25.0 or newer.

## 1.1.0 — 2026-11-05

- `sf-view` 1.8.1: a table the host wrote `selectable="false"` or
  `settings="false"` on keeps it; the view's chrome wrote over both, and a
  list came back with row boxes and a settings column (Larena, the sites
  list).
- `sf-view-table` 1.15.0: dates, dates with a time and times the host does
  not format read in the page's language (SIMAI Framework `format-date`); an
  `html` cell shows its text, not its markup; a cell of several files shows
  each file's name with its icon (it was empty); the settings column is left
  out when it would open nothing (no column settings, no row actions, no row
  reordering).
- `sf-view-properties` 1.10.0: a `datetime` and a `time` are edited with one
  `sf-input-date` (mode `datetime`, `time`) instead of the view's own pair;
  dates shown read in the page's language; a colour palette wraps inside a
  half-width field; a closed panel draws nothing (its close button and shadow
  stayed over the page); a value brought back to what the record holds is no
  change.
- Same SIMAI Framework pair `ui-62b1d9b6dc8d`; needs core.runtime 1.25.0 or
  newer.

## 1.0.0 — 2026-11-05

- First version of the set: `sf-view` (1.8.0), `sf-view-table` (1.14.0) and
  `sf-view-properties` (1.9.1), moved from the SIMAI Pro package (ui-pro
  `c2a3b48d140f`) with no change in behaviour.
- Built over SIMAI Framework `ui-62b1d9b6dc8d` (ui-source `ec2f29dfa5df`,
  core.runtime 1.28.0); needs core.runtime 1.25.0 or newer.
- Former tags `sf-data-view`, `sf-table`, `sf-property-view` work until
  2027-01-01.
