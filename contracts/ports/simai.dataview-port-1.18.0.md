# simai.dataview-port 1.18.0: accepted by sf-view 1.53.0

Status: **accepted by sf-view 1.53.0 ahead of the pair** that carries the
edition, as 1.16.0 and 1.17.0 were. The edition itself (port.json, kit of 70
cases, change-journal record) is SIMAI Framework's: simai/ui-source
`src/core/contracts/ports/simai.dataview-port/1.18.0/`, branch
`feat/dataview-port-1.18.0`, commit `995bf089c` (over GB37
`ui-c7171b8d176b`; desk acceptance ui-control `748cca49f`). It was written
from what sf-view 1.52.0 sends and reads; this file records what the set
does with it, not the edition's text.

## What the set does

1. `sf-view` accepts a host that declares `version: "1.18.0"`:
   `SUPPORTED_PORT_VERSIONS` (index.js), `x-port.supports` (component.json)
   and `composition.declarative.host_port.supported_versions`
   (smart.manifest.json) carry it. Before, `setHostPort` threw (desk note N5).
   Nothing else is sent or read differently: the edition is additive and was
   written from sf-view 1.52.0's own payloads. The declared contract stays
   the pair's edition (1.15.0) until a pair carries 1.18.0.
2. The capability `saved-filters` is read as before (`hostOffers`). The
   second reading -- a sent `data.saved_filters` list (an empty one too)
   counts as the capability -- is the edition's transition rule:
   `compatibility.deprecated`, read until **2027-02-01**, journal record
   `behaviour-dataview-saved-filters-list-as-capability` (stage compat,
   owner ui-source). In `offersSavedFilters()` it is marked `COMPAT until
   2027-02-01` with the record id. It is not removed now; the sweep of that
   day removes it here (order it to the View set before the day), and a
   host that keeps saved filters announces `saved-filters` before it.
3. A conflict on `filter.update` (desk note N4): the view takes the host's
   latest word on that saved filter -- `data.saved_filters` when the
   conflict carries it, else `current_revision` -- so «Сохранить» pressed
   again sends the host's revision, not the stale one of the list. The
   conflict notice stays; the person decides to write over.

## Who implements the port (port gate: implementers first)

| Implementer | What it must do for 1.18.0 |
|:---|:---|
| View set (this) | sf-view 1.53.0, released before the pair (target view 1.28.2) |
| ui-pro | re-source sf-view (pro carries 1.47.4) and release a pro-<12> |
| SIMAI Framework | take 1.18.0 into a pair with the port gate green, no ALLOW |
| Larena | declare 1.18.0 and announce `saved-filters` before 2027-02-01 |
