# simai.property-view-port 1.24.0 (draft edition): the client key of a save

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

1. **Payload `client_key`** on `record.create`, `record.save` and `group.save`
   (the name every SIMAI port gives the client's idempotency key: backend data
   standard D15, sf.data SPEC 8.3 `key`):

   ```json
   "client_key": {
     "type": "string",
     "pattern": "^[0-9a-f]{32}$",
     "description": "Since 1.24.0, optional. The client key of one press of the save or create button, made by the component from crypto.getRandomValues (128 bits, lowercase hex). The same values sent again to the same place while the outcome is unknown (the host threw, answered unavailable, or the answer was lost) carry the same client key; an answer that says what happened (applied, conflict, refused) or any change of what is sent makes the next one new. The revision and the confirmation digest do not identify a client key."
   }
   ```

   Added to each of the three `payload.properties`; not in `required`.

2. **Capability `client-key-replay`**:

   ```json
   "client-key-replay": {
     "summary": "The host answers a repeated client key with what the first request did (1.24.0): a create pressed again after a lost answer makes no second record, a save pressed again is not refused by the revision the first save moved. The host keeps a key at least 24 hours (sf.data SPEC 8.3). A host without it treats every request as new, as before; the component sends the same client key either way.",
     "intents": ["record.create", "record.save", "group.save"]
   }
   ```

3. **Refusal reasons** a host may answer: `record_invalid` (a `client_key`
   that is not 32 lowercase hex digits, nothing written) and
   `client_key_reused` (a client key seen before with other values; the
   component never sends one; sf.data's `key-reused`).

4. **Compatibility**: a 1.23.0 host is a 1.24.0 host that ignores
   `client_key`. The revision check is not relaxed: a host with
   `client-key-replay` answers a replay of an applied client key with the
   stored answer, and every other save is compared against its revision as
   before -- a real conflict is still the answer of the data's owner. A
   component gives `client_key` only to a host that declares 1.24.0 or later
   (earlier payloads are closed, `additionalProperties: false`).

   recheck line: "a press again after a lost answer carries the same client
   key, so the host can answer it with what the first press did rather than a
   second record or a conflict with itself".

## Kit cases (to add under kit/cases)

- `save-pressed-again-carries-the-same-client-key` (group.save): a lost
  answer, the same values pressed again -> the same `client_key`; with
  `client-key-replay` the answer is the first one's (`applied`, same
  revision), nothing written twice.
- `create-pressed-again-makes-one-record` (record.create,
  `client-key-replay`): the replay answers the first `record_id`.
- `a-changed-value-is-a-new-client-key` (record.save): a value changed after
  an error -> a new `client_key`.
- `an-applied-save-ends-the-client-key` (group.save): the next save after
  `applied` carries a new `client_key`.
- `client-key-is-32-lowercase-hex` (record.create): `client_key: "abc"` is
  refused `record_invalid`.
- `client-key-without-replay-is-ignored` (record.save, no
  `client-key-replay`): the host answers as a 1.23.0 host would.

## Who implements the port (port gate: implementers first)

| Implementer | Where | What it must do for 1.24.0 |
|:---|:---|:---|
| ui-admin host | simai/ui-admin `src/ports/property-view-host.mjs` | declare `version: "1.24.0"` only after accepting `client_key` on the three intents (pass it through or ignore it); declare `client-key-replay` only if it replays |
| ui-pro copy | simai/ui-pro, its copy of this set's `view-properties` folder | take sf-view-properties 1.40.0 (SUPPORTED_PORT_VERSIONS + 1.24.0, js/client-key.js) when it next copies the set |
| Larena | larena-admin `PropertyViewPort`, larena-server-update | validate `client_key`, key the replay (kept at least 24 hours), declare 1.24.0 and `client-key-replay` (handoff in ui-control `control/evidence/2026-12-16-property-view-attempt/README.md`) |
| SIMAI Framework | simai/ui-source `src/core/contracts/ports/simai.property-view-port/1.24.0/` | write the edition from this text (port.json + kit), ship it in a group build |

Until a host declares 1.24.0 nothing changes for it.
