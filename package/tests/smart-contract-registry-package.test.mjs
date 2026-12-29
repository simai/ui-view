import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import test from "node:test";

// The package part of ui-source tests/smart-contract-registry.test.mjs. It runs in
// the overlay (ui-source at the pinned revision with this repository laid over
// it): sf-contract walks every smart.manifest.json under src, so the registry it
// builds there holds the free components and the four package ones together.
const root = new URL("..", import.meta.url);
// The described version is the one the component.json beside it carries.
const versionOf = (folder) => JSON.parse(readFileSync(new URL(`../src/smart/${folder}/component.json`, import.meta.url), "utf8")).version;
const run = (...args) => execFileSync(process.execPath, ["scripts/sf-contract.mjs", ...args], {cwd: root, encoding: "utf8"});

test("the package composites are generated into the searchable registry beside the free ones", () => {
  run("build");
  const registry = JSON.parse(readFileSync(new URL("../contracts/generated/smart-component-contract-registry.json", import.meta.url), "utf8"));
  assert.equal(registry.schema, "simai.smart-component-contract-registry.v2");
  // The free registry's Smart components at the pinned revision (71 at
  // ec2f29df: sf-alert-bar, sf-list and sf-list-feed joined) and the set's own
  // four (sf-view-flow joined) make 75. At 8c0b5d2b (pair ui-5edc71bd6936)
  // the free registry holds 78 (sf-language, sf-settings, sf-wizard,
  // sf-wizard-step, sf-tile-metric, sf-list-attention, sf-progress-run
  // joined): 82. At da48ba8f (pair ui-0c23f6a0af12) it holds 81
  // (sf-input-choice, sf-list-description, sf-list-timeline): 85. At 8c13bf45
  // (pair ui-7fb26d395af2) it holds 83 (sf-change, sf-time): 87. In
  // ui-078a4b4c6f6e sf-display-settings, sf-form and sf-tag-group join it:
  // 86 free and the set's 4 make 90; sf-view-board (view round 2) makes 91; sf-view-cards (view-cards) 92, sf-view-calendar (view-calendar) 93.
  // The pair ui-b654460cad2a adds sf-bulk-actions to the free registry: 94.
  assert.equal(registry.entries.length, 94);
  assert.ok(registry.entries.some((entry) => entry.id === "smart.confirm-change"), "sf-confirm-change, the Framework's");
  for (const id of ["smart.view-table", "smart.view", "smart.view-properties", "smart.view-flow", "smart.view-board", "smart.view-cards", "smart.view-calendar"]) {
    assert.ok(registry.entries.some((entry) => entry.id === id), id);
  }
  assert.ok(registry.entries.find(({id}) => id === "smart.view-table").capabilities.includes("data-view"));
  assert.ok(registry.entries.every(({contract_schema}) => contract_schema.version === 2));
});

test("CLI discovers and describes the whole data view", () => {
  const listed = JSON.parse(run("list", "--kind", "smart", "--capability", "data-view"));
  assert.deepEqual(listed.map(({id}) => id), ["smart.view", "smart.view-table"]);
  const packet = JSON.parse(run("describe", "smart.view-table", "--format", "ai"));
  assert.equal(packet.decision.reuse_mode, "whole");
  assert.equal(packet.public_abi.custom_element, "sf-view-table");
  assert.equal(packet.conformance.compatibility.contract_schema.version, 2);
  assert.equal(packet.identity.version, versionOf('view-table'));
  assert.ok(packet.public_abi.methods.requestActionIntent);
  assert.ok(packet.public_abi.events['sf-table-action-intent']);
  for (const event of ['sf-table-create-intent', 'sf-view-table-template-select', 'sf-view-table-sort-change']) {
    assert.ok(packet.public_abi.events[event], event);
  }
  assert.ok(packet.public_abi.methods.setCreateItems && packet.public_abi.methods.setSort);
  assert.equal(packet.conformance.compatibility.migrations[0].from, '1.0.0');
  assert.equal(packet.conformance.compatibility.migrations[0].to, '1.1.0');
  assert.match(packet.backend.integration_examples.larena_php, /renderView\('dataview\.table'/);
  assert.equal(packet.host_port.port, 'simai.dataview-port');
  assert.equal(packet.host_port.version, '1.0.0');
  assert.deepEqual(packet.host_port.supported_versions, ['1.0.0']);
  assert.deepEqual(JSON.parse(run("verify", "smart.view-table")), {ok: true, verified: ["smart.view-table"]});
  const composite = JSON.parse(run("describe", "smart.view", "--format", "ai"));
  assert.equal(composite.public_abi.custom_element, "sf-view");
  // The comment here named 1.3.0 while the assertion pinned 1.5.0, two ports
  // apart: the number was updated and the sentence explaining it was not. The
  // version is now carried by the assertion alone, and what each one added is
  // recorded in the port files and the ledger rather than restated in a comment
  // that nothing holds to the truth. Every version before the current one stays
  // supported, so a host does not have to move.
  assert.equal(composite.host_port.version, "1.15.0");
  // sf-view-properties in the set: 1.16.5 (C205 (2) edge controls in the
  // drawer's head, the filled head clears them; 1.16.4 VP-5/VP-8). 1.16.1,
  // 1.16.2 and ui-pro's 1.16.4 are ui-pro's own patched copies, never this set's.
  const record = JSON.parse(run("describe", "smart.view-properties", "--format", "ai"));
  assert.equal(record.identity.version, versionOf('view-properties'));
  assert.deepEqual(composite.host_port.supported_versions, ["1.0.0", "1.1.0", "1.2.0", "1.3.0", "1.4.0", "1.5.0", "1.6.0", "1.7.0", "1.8.0", "1.9.0", "1.10.0", "1.11.0", "1.12.0", "1.13.0", "1.14.0", "1.15.0", "1.16.0", "1.17.0", "1.18.0", "1.19.0", "1.20.0"]);
});

test("table preferences remain operable through the canonical source", () => {
  const toolbar = readFileSync(new URL("../src/smart/view-table/js/templates/default.js", import.meta.url), "utf8");
  const table = readFileSync(new URL("../src/smart/view-table/index.js", import.meta.url), "utf8");
  // Column settings are reached from the gear in the table's own head; the
  // toolbar's control carries the view's actions since round three.
  assert.match(table, /this\.openContextMenu\(e, \{menu: 'table-settings'\}\)/u);
  assert.match(toolbar, /openContextMenu\(e, \{ menu: 'toolbar-actions' \}\)/u);
  assert.match(toolbar, /let value = row\[column\.key\]/);
  assert.match(toolbar, /action\?\.visible \?\? true/);
  assert.doesNotMatch(toolbar, /SF\.litHtml/);
  // The gear's columns are sf-settings' fields list (C106): shown, ordered
  // and pinned, applied as the person changes them.
  assert.match(table, /const fields = \{id: "columns", type: "fields", text: this\.text\("settingsFieldsTab"\), sortable: true, pinnable: true, options\};/u);
  assert.match(table, /if \(id === "columns"\) this\.applyColumnsSetting\(value\);/u);
  // The table had its own copy; the base owns it now, and it keeps the element
  // a position in the template already has instead of making a new one.
  const base = readFileSync(new URL("../src/core/js/smart-base.js", import.meta.url), "utf8");
  assert.doesNotMatch(table, /document\.createElement\(tagName\)/u);
  assert.match(table, /this\.renderSmartElement\(data\.type, data\.props\)/u);
  assert.match(base, /renderSmartElement\(type, props = \{\}\) \{\s*return smartElement\(type, props\);/u);
  assert.doesNotMatch(table, /SF\.litHtml/);
  assert.match(table, /portal\.contains\(target\)/);
});
