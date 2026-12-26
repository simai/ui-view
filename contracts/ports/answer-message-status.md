# `message_status` in an applied answer (simai.dataview-port 1.19.0, simai.property-view-port 1.25.0)

Status: **read by sf-view 1.55.0 and sf-view-properties 1.46.0; the editions that name it
are accepted by sf-view 1.56.0 and sf-view-properties 1.47.0 ahead of the pair**. They are
`simai.dataview-port` 1.19.0 and `simai.property-view-port` 1.25.0, written in
simai/ui-source, branch `feat/dataview-port-1.19.0-property-view-port-1.25.0`, commits
`bf2626c06` and `2b52ca2f2`. Requested by Larena Backend (bus msg-71d20183886848ba892a).

The set reads the field whatever edition the host declares: a host on an earlier one that
does not send it is as it was.

## Why

A write can be done and still leave the person something to do: «Доступ к файлам страниц
не обновлён. Обновите его командой: …». The answer is `applied`, because the record is
written; `refused` would say it was not. An applied `message` had no weight, so a page
that shows it can only show a success, and that goes away by itself.

## What changes (additive, a minor)

One optional property of the answer, beside `message`:

```json
"message_status": {
  "type": "string",
  "description": "Optional, on an applied answer with `message`. \"warning\": the write is done and `message` names what is left to do; the component shows it as a warning that stays until a person closes it. Absent, or any other word: the component shows nothing, as before. Not read on conflict, refused and unavailable, which have their own words, nor on the reads query.change, query.count, tree.expand, node.targets, record.load, group.load, field.options, record.history and record.neighbours.",
  "examples": ["warning"]
}
```

`type: string` and not an enum: an unknown word must not make the answer invalid. The
word is of the Framework's status vocabulary, the one `SF.notify({status})` takes.

```json
{
  "answer": "applied",
  "message": "Доступ к файлам страниц не обновлён. Обновите его командой: php artisan …",
  "message_status": "warning",
  "data": {"records": [{"id": 7, "revision": "r8"}]}
}
```

`message` is plain text, one sentence or a few; markup is shown as text and line breaks
are not kept.

## What the component does

- The words go to the page's one notification area, `SF.notify({status: "warning",
  title: message, duration: 0})`: closed by its button or by Escape in it, announced
  politely, wrapped at any width, selectable text. No part of the look is the set's own.
- The same for every write of both ports: a row's action, a batch, an action under the
  filter, a move in the tree, a move on the board and in the calendar, a cell edited in
  place, a new order, a create, saved views and filters, column settings, and in the
  record card a save, a create, a delete, an upload and the card's settings. A write asked
  about first says it once, when it is applied.
- Two different messages stand together, the same one again counts up. The next answer
  of the view does not take them away.
- An answer that comes after the person left the list or the record is still said, as
  long as the document is the same one.
- `sf-view-answer` carries the whole answer, this field included, as before.

## What a host must know

- **A page that shows the message of an applied answer itself** (a listener of
  `sf-view-answer`) must leave out the answers with `message_status: "warning"`, or the
  person sees two messages. It is one condition, released with the host's first use of
  the field.
- A full page load takes the message away, as any of the area. What must not be missed
  needs a place of its own on the page.
- Not said: a write the component makes unasked (`preferences.save`, the kept view opened
  on load), and a call the host itself drops when `signal` aborts.
- `sf-view-flow` has no port: the page raises the write and gives the block the answer,
  so the page says the message.

## Kit cases

- `applied-with-work-left-is-a-warning` (record.mutate; group.save): `message` and
  `message_status: "warning"` beside `applied`; the write is made.
- `an-unknown-message-status-is-no-failure` (record.mutate): `applied` with another word
  is read as `applied` without the field.

## Who implements it

| Implementer | What it must do |
|:---|:---|
| View set (this) | read the field and accept the two editions: done, in a release before the pair |
| ui-pro | take that View release and release a pro-<12> |
| SIMAI Framework | take the two editions into a pair with the port gate green |
| Larena | send the field; leave such answers out of its own message |
