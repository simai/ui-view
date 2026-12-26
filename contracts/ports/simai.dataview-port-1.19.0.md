# simai.dataview-port 1.19.0: accepted by sf-view 1.56.0

Status: **accepted by sf-view 1.56.0 ahead of the pair** that carries the edition, as
1.16.0 to 1.18.0 were. The edition itself (port.json, kit of 75 cases, change-journal
record) is SIMAI Framework's: simai/ui-source
`src/core/contracts/ports/simai.dataview-port/1.19.0/`, branch
`feat/dataview-port-1.19.0-property-view-port-1.25.0`, commit `bf2626c06` (over the GB40
candidate `bc1b9cc0c`; not accepted by the desk yet). This file records what the set does
with it, not the edition's text.

## What the edition adds

1. `filter.default {id, default?: boolean}`. Absent or true: the saved filter becomes the
   default, as before. false: it is no longer the default, and no other becomes one.
2. `message_status` in an applied answer: `answer-message-status.md`.

## What the set does

1. `sf-view` accepts a host that declares `version: "1.19.0"`: `SUPPORTED_PORT_VERSIONS`
   (index.js), `x-port.supports` (component.json) and
   `composition.declarative.host_port.supported_versions` (smart.manifest.json). The
   declared contract stays the pair's edition (1.15.0).
2. The menu of the saved filter the list opens with has «Не открывать по умолчанию» in the
   place of the entry «По умолчанию», which could not be pressed; it raises
   `filter.default {id, default: false}`. Only for a host that declares 1.19.0 or later
   (`clearsDefaultFilter()`, by the numbers of the version), and only on that filter.
3. «Сделать по умолчанию» raises `{id}`, without `default`, whatever the host declares.
4. A host on an earlier edition sees and is sent what it was: the contract test
   `view-dataview-1-19` drives each of the nineteen.

## What a host must do before it declares 1.19.0

Read `default` of `filter.default`. A host that ignores it makes the filter the default it
was asked to clear; one with a closed payload refuses the call. The kit cases are
`filter-default-false-clears-the-mark`, `filter-default-false-on-another-keeps-the-mark`
and `filter-default-true-is-as-without-the-key`.

## Who implements the port (port gate: implementers first)

| Implementer | What it must do for 1.19.0 |
|:---|:---|
| View set (this) | sf-view 1.56.0, released before the pair |
| ui-pro | take that View release and release a pro-<12> |
| SIMAI Framework | take 1.19.0 into a pair with the port gate green |
| Larena | read `default`, then declare 1.19.0 |
