# simai.dataview-port 1.20.0: an action under the filter carries the search

Status: **accepted by sf-view 1.57.0 (view 1.30.0) ahead of the pair** that carries the
edition; no released pair has it yet. The edition itself (port.json, kit, change-journal record) is SIMAI Framework's, in simai/ui-source
`src/core/contracts/ports/simai.dataview-port/1.20.0/`; it is not written. This file says
what it has to add and what the set does with it.

## What the edition adds

`bulk.apply_under_filter` has an optional `search`, a string: the search the list is
narrowed by, the name and the value it has in `query.count` and `query.change`. An empty
string, or no `search`, is no search. The rest of the payload is as it was:

```json
{"action_id": "archive", "filters": {}, "search": "coffee", "confirmed_total": 3}
```

The host acts on the records its list gives for these `filters` and this `search`
together, and compares `confirmed_total` with their number. `current_total` of a conflict
is their number too.

## Why

Up to 1.19.0 the payload is closed and has the filters alone. A person who searched, saw 3
records and pressed «Для всех (3)» was answered with a conflict and the number of the whole
list, 22; the second press acted on the 22.

## What the set does

1. `sf-view` accepts a host that declares `version: "1.20.0"`: `SUPPORTED_PORT_VERSIONS`
   (index.js), `x-port.supports` (component.json) and
   `composition.declarative.host_port.supported_versions` (smart.manifest.json).
2. It knows that a host reads `search` by the version the host declares (`version` of
   `setHostPort`, 1.20.0 or later). There is no capability and no attribute for it.
3. Such a host is sent `search` with every action under the filter, empty when there is no
   search, and is offered «Для всех (N)» under a search as without one.
4. A host of an earlier edition is never sent `search`. Without a search it is offered and
   sent what it was. Under a search the action is not offered, and is not sent whoever asks
   for it: `{answer: "unavailable", reason: "search-not-read"}`.

## What a host must do before it declares 1.20.0

Read `search` of `bulk.apply_under_filter` and count with it. A host that declares the
edition and ignores `search` acts on records the person does not see.

A host whose page adds `search` to the payload itself keeps working: the view gives the
value of its `query.search`, unchanged, which is where such a page takes it from. The page
can stop adding it once it declares 1.20.0.

Until it declares 1.20.0 its people are not offered the action under a search. So it takes
the edition together with the release of the set, not after it.

## Another list under the same view

Not a change of the edition, a rule of the set that a host meets. A page that shows another
list in the same element writes `collection` (or the owner, record and group of a list in a
card) and calls `setHostPort`. `collection` written alone is not observed: the view goes on
showing the list it has, with its marks, until `setHostPort` is called.

Until the new list has answered, `openView` of a view the list before had too is refused
(`list-loading`): the key may mean either list. A page opens a view after the first answer.

## Kit cases the edition needs

- `bulk-under-filter-search`: 22 records, 3 found by the search; `confirmed_total` 3 is
  applied to the 3.
- `bulk-under-filter-search-count-changed`: a stale number under a search is a conflict,
  `current_total` counts the records found.
- `bulk-under-filter-without-search`: no key `search` is as an empty one.

## Who implements the port (port gate: implementers first)

| Implementer | What it must do for 1.20.0 |
|:---|:---|
| View set (this) | sf-view 1.57.0, released before the pair |
| Larena | read `search` on every list that offers the action, then declare 1.20.0 |
| ui-pro | its own copy of the view, or the View release that carries this |
| SIMAI Framework | write the edition and take it into a pair with the port gate green |
