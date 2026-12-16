# simai.property-view-port 1.24.0 (draft edition): the attempt of a save

Status: **draft, accepted by sf-view-properties 1.40.0 ahead of the pair**, as
1.19.0 and 1.23.0 were. The edition itself (port.json, kit, changelog) is
SIMAI Framework's and is written in simai/ui-source by the Framework; this file
is the text it is written from. Requested by Larena (T-039, update-server
cabinet «Клиенты», bus msg-86e8e830fbdd4add9f07).

## Why

record.create carried nothing that names the press, so a create retried after
a lost answer could make a second record (Larena keyed it by person + title +
a two-minute window). A record.save retried after a lost answer was refused by
the revision check («Запись уже изменена») although the first save had gone
through.

## What changes (additive, a minor)

1. **Payload `attempt`** on `record.create`, `record.save` and `group.save`:

   ```json
   "attempt": {
     "type": "string",
     "pattern": "^[0-9a-f]{32}$",
     "description": "Since 1.24.0, optional. One press of the save or create button, made by the component from crypto.getRandomValues (128 bits, lowercase hex). The same values sent again to the same place while the outcome is unknown (the host threw, answered unavailable, or the answer was lost) carry the same attempt; an answer that says what happened (applied, conflict, refused) or any change of what is sent makes the next one new. The revision and the confirmation digest do not identify an attempt."
   }
   ```

   Added to each of the three `payload.properties`; not in `required`.

2. **Capability `attempt-replay`**:

   ```json
   "attempt-replay": {
     "summary": "The host answers a repeated attempt with what the first one did (1.24.0): a create pressed again after a lost answer makes no second record, a save pressed again is not refused by the revision the first save moved. A host without it treats every request as new, as before; the component sends the same attempt either way.",
     "intents": ["record.create", "record.save", "group.save"]
   }
   ```

3. **Refusal reasons** a host may answer: `record_invalid` (an `attempt` that
   is not 32 lowercase hex digits, nothing written) and `attempt_reused` (an
   attempt seen before with other values; the component never sends one).

4. **Compatibility**: a 1.23.0 host is a 1.24.0 host that ignores `attempt`.
   The revision check is not relaxed: a host with `attempt-replay` answers a
   replay of an applied attempt with the stored answer, and every other save
   is compared against its revision as before -- a real conflict is still the
   answer of the data's owner. A component gives `attempt` only to a host that
   declares 1.24.0 or later (earlier payloads are closed,
   `additionalProperties: false`).

   recheck line: "a press again after a lost answer carries the same attempt,
   so the host can answer it with what the first press did rather than a
   second record or a conflict with itself".

## Kit cases (to add under kit/cases)

- `save-pressed-again-carries-the-same-attempt` (group.save): a lost answer,
  the same values pressed again -> the same `attempt`; with `attempt-replay`
  the answer is the first one's (`applied`, same revision), nothing written
  twice.
- `create-pressed-again-makes-one-record` (record.create, `attempt-replay`):
  the replay answers the first `record_id`.
- `a-changed-value-is-a-new-attempt` (record.save): a value changed after an
  error -> a new `attempt`.
- `an-applied-save-ends-the-attempt` (group.save): the next save after
  `applied` carries a new `attempt`.
- `attempt-is-32-lowercase-hex` (record.create): `attempt: "abc"` is refused
  `record_invalid`.
- `attempt-without-replay-is-ignored` (record.save, no `attempt-replay`): the
  host answers as a 1.23.0 host would.

## Who implements the port (port gate: implementers first)

| Implementer | Where | What it must do for 1.24.0 |
|:---|:---|:---|
| ui-admin host | simai/ui-admin `src/ports/property-view-host.mjs` | declare `version: "1.24.0"` only after accepting `attempt` on the three intents (pass it through or ignore it); declare `attempt-replay` only if it replays |
| ui-pro copy | simai/ui-pro, its copy of this set's `view-properties` folder | take sf-view-properties 1.40.0 (SUPPORTED_PORT_VERSIONS + 1.24.0, js/attempt.js) when it next copies the set |
| Larena | larena-admin `PropertyViewPort`, larena-server-update | validate `attempt`, key the replay, declare 1.24.0 and `attempt-replay` (handoff in ui-control `control/evidence/2026-12-16-property-view-attempt/README.md`) |
| SIMAI Framework | simai/ui-source `src/core/contracts/ports/simai.property-view-port/1.24.0/` | write the edition from this text (port.json + kit), ship it in a group build |

Until a host declares 1.24.0 nothing changes for it.
