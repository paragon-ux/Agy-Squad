import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSubagentSpec } from "../mcp/briefs.mjs";
import { collectReportSlots, reportPath } from "../mcp/handoffs.mjs";
import { planSquadCohort } from "../mcp/planner.mjs";

const cli = fileURLToPath(new URL("../bin/agy-squad.mjs", import.meta.url));
const packageJson = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"));
const uuid = "123e4567-e89b-42d3-a456-426614174000";
const reportBody = "# Evidence Report\n\nChecked src/a.js:1.";
delete process.env.ANTIGRAVITY_CONVERSATION_ID;
delete process.env.GEMINI_CONVERSATION_ID;

function tmpdir(prefix) {
  return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function makeFixture(records, options = {}) {
  const root = tmpdir("agy-ro-slot-");
  const home = tmpdir("agy-ro-home-");
  const slot = reportPath("trial-a", 1);
  const plan = {
    executionMode: "subagent",
    workers: [{
      squadId: "trial-a",
      specialists: [{ workerName: "worker", reportSlot: slot, typeName: "agy-squad-readonly" }]
    }]
  };
  const handoff = { sender: uuid, message: `READY ${slot} - ok` };
  const logDir = path.join(home, ".gemini", "antigravity", "brain", uuid, ".system_generated", "logs");
  if (options.transcript !== false) {
    fs.mkdirSync(logDir, { recursive: true });
    const text = records.map(item => typeof item === "string" ? item : JSON.stringify(item)).join("\n") + (options.trailingNewline === false ? "" : "\n");
    fs.writeFileSync(path.join(logDir, "transcript_full.jsonl"), text);
  }
  return {
    root,
    home,
    slot,
    plan,
    handoff,
    cleanup() {
      fs.rmSync(root, { recursive: true, force: true });
      fs.rmSync(home, { recursive: true, force: true });
    }
  };
}

function collectFixture(fixture, extra = {}) {
  const base = {
    plan: fixture.plan,
    sources: [],
    handoffs: [fixture.handoff],
    idMap: { worker: uuid },
    transcriptHomeDir: fixture.home
  };
  return collectReportSlots(fixture.root, {
    ...base,
    ...extra
  });
}

function assertFixtureFailure(fixture, pattern, extra = {}) {
  assert.throws(() => collectFixture(fixture, extra), pattern);
}

try {
  {
    const agentPath = fileURLToPath(new URL("../agents/agy-squad-readonly.md", import.meta.url));
    const agentText = fs.readFileSync(agentPath, "utf8").replace(/\r\n/g, "\n");
    assert.match(agentText, /^---\nname: agy-squad-readonly\n/);
    assert.match(agentText, /^tools:\s*\[read_file,\s*search_web,\s*send_message\]$/m);
    assert.match(agentText, /^inheritMcp:\s*false$/m);
    assert.match(agentText, /^subagent: true$/m);
    assert.match(agentText, /^mainAgent: false$/m);
    assert.ok(packageJson.files.includes("agents"));
  }

  {
    const valid = buildSubagentSpec(
      { role: "Reader", objective: "Inspect evidence", scopeFiles: ["src/a.js"], typeName: "Agy-Squad-Readonly" },
      "trial-a",
      undefined,
      1,
      undefined,
      { executionMode: "subagent", readOnly: true }
    );
    assert.equal(valid.TypeName, "agy-squad-readonly");
    assert.match(valid.Prompt, /Final-response report contract/);
    assert.match(valid.Prompt, /# Evidence Report/);
    assert.match(valid.Prompt, /1 send_message <= 500 UTF-8 bytes: READY <Report slot>/);
    assert.match(valid.Prompt, /use bounded read_file/);
    assert.doesNotMatch(valid.Prompt, /grep_search|find_by_name|git grep/);
    assert.doesNotMatch(valid.Prompt, /Write shared slot/);
    assert.throws(() => buildSubagentSpec(
      { role: "Reader", objective: "Inspect evidence", scopeFiles: ["src/a.js"], typeName: "agy-squad-readonly" },
      "trial-a",
      undefined,
      1,
      undefined,
      { executionMode: "swarm", readOnly: true }
    ), /requires executionMode 'subagent'/);
    assert.throws(() => buildSubagentSpec(
      { role: "Reader", objective: "Inspect evidence", scopeFiles: ["src/a.js"], typeName: "agy-squad-readonly" },
      "trial-a",
      undefined,
      1,
      undefined,
      { executionMode: "subagent", readOnly: false }
    ), /requires readOnly: true/);
    assert.throws(() => buildSubagentSpec(
      { role: "Reader", objective: "Inspect evidence", scopeFiles: ["src/a.js"], typeName: "agy-squad-readonly" },
      "integrity_auditor",
      undefined,
      1,
      undefined,
      { executionMode: "subagent", readOnly: true, isIntegrityAuditor: true, validateOnly: true }
    ), /cannot use typeName/);
    assert.throws(() => buildSubagentSpec(
      { role: "Lead", objective: "Synthesize evidence", scopeFiles: ["src/a.js"], typeName: "agy-squad-readonly" },
      "trial-a",
      undefined,
      undefined,
      undefined,
      { executionMode: "subagent", readOnly: true, validateOnly: true }
    ), /cannot use typeName/);
  }

  {
    const root = tmpdir("agy-ro-plan-");
    try {
      fs.writeFileSync(path.join(root, "a.js"), "export {};\n");
      const plan = planSquadCohort({
        task: "Inspect a.js",
        scopeFiles: ["a.js"],
        readOnly: true,
        executionMode: "subagent",
        readOnlySubagent: true,
        includeIntegrityAuditor: false
      }, root);
      const specialist = plan.workers[0].specialists[0];
      assert.equal(specialist.typeName, "agy-squad-readonly");
      assert.equal(specialist.Subagent.TypeName, "agy-squad-readonly");
      assert.ok(
        plan.verificationPipeline.some(step => step.startsWith("agy-squad collect ") && step.includes("--id-map ")),
        "verificationPipeline must include agy-squad collect with --id-map when readOnlySubagent is enabled"
      );
      assert.ok(
        plan.verificationPipeline.some(step => step.startsWith("agy-squad bundle-init ") && step.includes("--id-map ")),
        "verificationPipeline must include --id-map on bundle-init in subagent mode"
      );
      const defaultPlan = planSquadCohort({
        task: "Inspect a.js",
        scopeFiles: ["a.js"],
        readOnly: true,
        executionMode: "subagent",
        includeIntegrityAuditor: false
      }, root);
      assert.equal(defaultPlan.workers[0].specialists[0].Subagent.TypeName, "self");
      assert.equal(defaultPlan.workers[0].specialists[0].typeName, undefined);
      assert.throws(() => planSquadCohort({
        task: "Inspect a.js",
        scopeFiles: ["a.js"],
        readOnly: true,
        executionMode: "swarm",
        readOnlySubagent: true
      }, root), /readOnlySubagent requires executionMode 'subagent'/);
      const impliedPlan = planSquadCohort({ task: "Inspect a.js", scopeFiles: ["a.js"], executionMode: "subagent", readOnlySubagent: true }, root);
      assert.equal(impliedPlan.readOnly, true);
      assert.equal(impliedPlan.workers[0].specialists[0].Subagent.TypeName, "agy-squad-readonly");
      const cliImplied = spawnSync(process.execPath, [cli, "plan", "Inspect a.js", "--scope", "a.js", "--mode", "subagent", "--readonly-subagent"], { cwd: root, encoding: "utf8" });
      assert.equal(cliImplied.status, 0, cliImplied.stderr);
      assert.equal(JSON.parse(cliImplied.stdout).workers[0].specialists[0].Subagent.TypeName, "agy-squad-readonly");
      assert.throws(() => planSquadCohort({ task: "Inspect a.js", scopeFiles: ["a.js"], executionMode: "subagent", readOnly: false, readOnlySubagent: true }, root), /cannot be combined with readOnly: false/);
      const mixed = planSquadCohort({
        manifest: {
          squads: {
            mix: {
              lead: { role: "Lead", objective: "Synthesize", scopeFiles: ["a.js"] },
              specialists: [
                { role: "Reader", objective: "Inspect", scopeFiles: ["a.js"], readOnly: true },
                { role: "Writer", objective: "Patch", scopeFiles: ["a.js"], readOnly: false }
              ]
            }
          }
        },
        executionMode: "subagent",
        readOnlySubagent: true
      }, root);
      assert.deepEqual(mixed.workers[0].specialists.map(s => s.Subagent.TypeName), ["agy-squad-readonly", "self"]);
      assert.throws(() => planSquadCohort({
        manifest: { squads: { allRw: { specialists: [{ role: "Writer", objective: "Patch", scopeFiles: ["a.js"] }] } } },
        executionMode: "subagent",
        readOnlySubagent: true
      }, root), /at least one readOnly: true specialist/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  {
    const fixture = makeFixture([
      { type: "PLANNER_RESPONSE", step_index: 1, content: reportBody },
      { type: "PLANNER_RESPONSE", step_index: 2, content: "Done." }
    ]);
    try {
      const result = collectFixture(fixture);
      assert.equal(result.collected.length, 1);
      assert.equal(fs.readFileSync(path.join(fixture.root, fixture.slot), "utf8"), reportBody);
      assert.equal(result.collected[0].transcriptProvenance.stepIndex, 1);
      assert.equal(result.collected[0].transcriptProvenance.conversationId, uuid);
      assert.equal(result.collected[0].transcriptProvenance.sha256, sha256(Buffer.from(reportBody, "utf8")));
    } finally { fixture.cleanup(); }
  }

  {
    const fixture = makeFixture([
      { type: "PLANNER_RESPONSE", step_index: 1, content: "" },
      { type: "PLANNER_RESPONSE", step_index: 2, content: reportBody }
    ]);
    try {
      const result = collectFixture(fixture);
      assert.equal(result.collected[0].transcriptProvenance.stepIndex, 2);
      assert.equal(fs.readFileSync(path.join(fixture.root, fixture.slot), "utf8"), reportBody);
    } finally { fixture.cleanup(); }
  }

  for (const [_label, records, pattern] of [
    ["truncated selected response", [{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody, truncated_fields: ["content"] }], /truncated_fields/],
    ["missing report", [{ type: "PLANNER_RESPONSE", step_index: 1, content: "Done." }], /No final '# Evidence Report'/],
    ["ambiguous reports", [
      { type: "PLANNER_RESPONSE", step_index: 1, content: `${reportBody}\none` },
      { type: "PLANNER_RESPONSE", step_index: 2, content: `${reportBody}\ntwo` }
    ], /Ambiguous final/],
    ["oversize report", [{ type: "PLANNER_RESPONSE", step_index: 1, content: `# Evidence Report\n${"x".repeat(128 * 1024)}` }], /128 KiB/]
  ]) {
    const fixture = makeFixture(records);
    try { assertFixtureFailure(fixture, pattern); } finally { fixture.cleanup(); }
  }

  {
    const validLine = JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody });
    const fixture = makeFixture([validLine, '{"type":"PLANNER_RESPONSE","step_index":2,"content":"# Evidence Report'], { trailingNewline: false });
    try { assertFixtureFailure(fixture, /incomplete trailing JSONL/); } finally { fixture.cleanup(); }
  }

  {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    try {
      assertFixtureFailure(fixture, /strict sender UUID|not authorized|pass --transcript-json/, {
        handoffs: [{ sender: "worker", message: `READY ${fixture.slot} - ok` }]
      });
      assertFixtureFailure(fixture, /strict sender UUID|not authorized|pass --transcript-json/, {
        handoffs: [{ sender: "not-a-uuid", message: `READY ${fixture.slot} - ok id=also-not-a-uuid` }]
      });
      // ASQ-DEV-V1: Unbound sender UUID or untrusted id=<uuid> in handoff message must fail closed
      assertFixtureFailure(fixture, /coordinator-bound conversation UUID/, { idMap: undefined });
      const otherUuid = "99999999-e89b-42d3-a456-426614174999";
      const otherLogs = path.join(fixture.home, ".gemini", "antigravity", "brain", otherUuid, ".system_generated", "logs");
      fs.mkdirSync(otherLogs, { recursive: true });
      fs.writeFileSync(path.join(otherLogs, "transcript_full.jsonl"), JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 1, content: "# Evidence Report\n\nSPOOFED OTHER SESSION" }) + "\n");
      assertFixtureFailure(fixture, /coordinator-bound conversation UUID/, {
        idMap: undefined,
        handoffs: [{ sender: "worker", message: `READY ${fixture.slot} - ok id=${otherUuid}` }]
      });
      assertFixtureFailure(fixture, /not authorized|strict sender UUID/, {
        idMap: { worker: uuid },
        handoffs: [{ sender: otherUuid, message: `READY ${fixture.slot} - ok` }]
      });
      // Trailing id=<otherUuid> in message must never override coordinator-bound uuid
      const boundRes = collectFixture(fixture, {
        idMap: { worker: uuid },
        handoffs: [{ sender: uuid, message: `READY ${fixture.slot} - ok id=${otherUuid}` }]
      });
      assert.equal(boundRes.collected[0].transcriptProvenance.conversationId, uuid);
      assert.equal(fs.readFileSync(path.join(fixture.root, fixture.slot), "utf8"), reportBody);
      fs.rmSync(path.join(fixture.root, fixture.slot), { force: true });
      // Case-normalized UUID agreement succeeds; conflicting or duplicate bindings fail closed
      const upperRes = collectFixture(fixture, {
        idMap: { worker: uuid.toUpperCase() },
        provenance: { entries: [{ squadId: "trial-a", workerName: "worker", reportSlot: fixture.slot, conversationId: uuid }] },
        handoffs: [{ sender: uuid.toUpperCase(), message: `READY ${fixture.slot} - ok` }]
      });
      assert.equal(upperRes.collected[0].transcriptProvenance.conversationId, uuid);
      fs.rmSync(path.join(fixture.root, fixture.slot), { force: true });
      assertFixtureFailure(fixture, /Conflicting conversationId/, {
        idMap: { worker: otherUuid },
        provenance: { entries: [{ squadId: "trial-a", workerName: "worker", reportSlot: fixture.slot, conversationId: uuid }] }
      });
      assertFixtureFailure(fixture, /did not match/, {
        idMap: { worker: uuid, ghost: otherUuid }
      });
      {
        const slot2 = reportPath("trial-a", 2);
        const twoSlotPlan = {
          executionMode: "subagent",
          workers: [{
            squadId: "trial-a",
            specialists: [
              { workerName: "worker-1", reportSlot: fixture.slot, typeName: "agy-squad-readonly" },
              { workerName: "worker-2", reportSlot: slot2, typeName: "agy-squad-readonly" }
            ]
          }]
        };
        assertFixtureFailure(fixture, /Duplicate conversationId/, {
          plan: twoSlotPlan,
          idMap: { "worker-1": uuid, "worker-2": uuid.toUpperCase() },
          handoffs: [{ sender: uuid, message: `READY ${fixture.slot} - ok` }]
        });
        assertFixtureFailure(fixture, /not authorized/, {
          plan: twoSlotPlan,
          idMap: { "worker-1": uuid, "worker-2": otherUuid },
          handoffs: [{ sender: otherUuid, message: `READY ${fixture.slot} - ok` }]
        });
      }
      // NO_REPORT receipt must skip materializing report.md cleanly
      const noReportRes = collectFixture(fixture, {
        handoffs: [{ sender: uuid, message: "NO_REPORT - blocked on missing fixture" }],
        allowEmpty: true
      });
      assert.equal(noReportRes.collected.length, 0);
      assert.equal(fs.existsSync(path.join(fixture.root, fixture.slot)), false);
    } finally { fixture.cleanup(); }
  }

  {
    // Symlinked ~/.gemini dotfiles root is permitted while symlinked <uuid> beneath brain/ fails closed
    const fixture = makeFixture([]);
    const dotfilesRoot = tmpdir("agy-ro-dotfiles-");
    try {
      const realGemini = path.join(dotfilesRoot, "gemini-real");
      const realLogs = path.join(realGemini, "antigravity", "brain", uuid, ".system_generated", "logs");
      fs.mkdirSync(realLogs, { recursive: true });
      fs.writeFileSync(path.join(realLogs, "transcript_full.jsonl"), JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }) + "\n");
      fs.rmSync(path.join(fixture.home, ".gemini"), { recursive: true, force: true });
      fs.symlinkSync(realGemini, path.join(fixture.home, ".gemini"), process.platform === "win32" ? "junction" : "dir");
      const symHomeRes = collectFixture(fixture);
      assert.equal(symHomeRes.collected.length, 1);
    } finally {
      fs.rmSync(dotfilesRoot, { recursive: true, force: true });
      fixture.cleanup();
    }
  }

  {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    try {
      const outside = tmpdir("agy-ro-outside-");
      try {
        const outsideUuid = path.join(outside, uuid);
        fs.mkdirSync(path.join(outsideUuid, ".system_generated", "logs"), { recursive: true });
        fs.writeFileSync(path.join(outsideUuid, ".system_generated", "logs", "transcript_full.jsonl"), JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }) + "\n");
        const link = path.join(fixture.home, ".gemini", "antigravity", "brain", uuid);
        fs.rmSync(link, { recursive: true, force: true });
        fs.symlinkSync(outsideUuid, link, process.platform === "win32" ? "junction" : "dir");
        assertFixtureFailure(fixture, /symlinked|escapes canonical/);
      } finally { fs.rmSync(outside, { recursive: true, force: true }); }
    } finally { fixture.cleanup(); }
  }

  for (const stateRel of [
    path.join(".gemini", "antigravity", "context-saver"),
    process.platform === "win32"
      ? path.join("AppData", "Local", "agy-context-saver")
      : path.join(".local", "state", "agy-context-saver")
  ]) {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    try {
      const stateDir = path.join(fixture.home, stateRel);
      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(path.join(stateDir, "transcript-access.json"), JSON.stringify({
        activeOwnerId: "owner",
        policies: { owner: { ownerId: "owner", mode: "self-only", updatedAt: Date.now() } }
      }));
      assertFixtureFailure(fixture, /restrictive Agy-Context-Saver transcript policy/);
    } finally { fixture.cleanup(); }
  }

  {
    // Unrestricted parent coordinator must NOT be blocked merely because a recent child session file had launchDirective: "deny"
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    try {
      const stateDir = path.join(
        fixture.home,
        process.platform === "win32"
          ? path.join("AppData", "Local", "agy-context-saver")
          : path.join(".local", "state", "agy-context-saver")
      );
      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(path.join(stateDir, "agy-session-worker.json"), JSON.stringify({ lineage: { launchDirective: "deny" } }));
      const result = collectFixture(fixture);
      assert.equal(result.collected.length, 1);
    } finally { fixture.cleanup(); }
  }

  {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    try {
      const stateDir = path.join(
        fixture.home,
        process.platform === "win32"
          ? path.join("AppData", "Local", "agy-context-saver")
          : path.join(".local", "state", "agy-context-saver")
      );
      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(path.join(stateDir, "transcript-access.json"), JSON.stringify({
        activeOwnerId: "owner",
        policies: { owner: { ownerId: "owner", mode: "open", updatedAt: Date.now() } }
      }));
      const result = collectFixture(fixture);
      assert.equal(result.collected.length, 1);
    } finally { fixture.cleanup(); }
  }

  {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    const stateDir = path.join(fixture.home, ".gemini", "antigravity", "context-saver");
    const policyPath = path.join(stateDir, "transcript-access.json");
    const report = path.join(fixture.root, fixture.slot);
    const priorCaller = process.env.GEMINI_CONVERSATION_ID;
    const policy = (mode, fields = {}) => ({ mode, updatedAt: Date.now(), ...fields });
    const putStore = (policies) => fs.writeFileSync(policyPath, JSON.stringify({ version: 2, activeOwnerId: "owner", policies }));
    const reject = (pattern) => {
      assertFixtureFailure(fixture, pattern);
      assert.equal(fs.existsSync(report), false);
    };
    try {
      delete process.env.GEMINI_CONVERSATION_ID;
      fs.mkdirSync(stateDir, { recursive: true });
      for (const extra of [
        policy("deny"), policy("self-only"), policy("allowlist"),
        policy("open", { allow: "  worker  " }), policy("open", { deny: ["worker"] })
      ]) {
        putStore({ owner: policy("open"), extra });
        reject(/restrictive Agy-Context-Saver transcript policy.*--last-turns 1 --include-tools.*step <closingStep> --id <uuid> --field all/);
      }
      assert.throws(
        () => collectFixture(fixture),
        (err) => !/--limit 5/.test(err.message),
        "Restrictive policy remediation must not suggest clamping --limit 5"
      );
      for (const data of ["{", "[]", '{"policies":[]}', '{"policies":{"extra":5}}',
        JSON.stringify({ policies: { owner: policy("unknown") } }),
        JSON.stringify({ policies: { owner: policy("deny", { updatedAt: "invalid" }) } })]) {
        fs.writeFileSync(policyPath, data);
        reject(/ACS policy or caller state could not be verified/);
      }
      fs.unlinkSync(policyPath);
      fs.mkdirSync(policyPath);
      reject(/ACS policy or caller state could not be verified/);
      fs.rmdirSync(policyPath);
      putStore({ owner: policy("deny", { updatedAt: Date.now() - 3601000 }) });
      assert.equal(collectFixture(fixture).collected.length, 1);
      fs.unlinkSync(report);
      fs.unlinkSync(policyPath);

      process.env.GEMINI_CONVERSATION_ID = uuid;
      const stateFile = path.join(stateDir, `agy-session-${uuid}.json`);
      reject(/Fresh ACS caller state is unavailable/);
      const topLevel = { transcriptFound: true, lineageFinalized: true, isTopLevelUserSession: true,
        isChildSession: false, isSwarmChild: false, parentConvId: null, rosterName: null,
        sessionKind: "top-level", launchDirective: null, fileSize: 128, fileMtimeMs: Date.now(), birthTimeMs: Date.now() };
      const v2 = { ...topLevel, lineageVersion: 2 };
      const v3 = { ...topLevel, lineageVersion: 3, lineageStatus: "ok", fileDev: "1", fileIno: "22" };
      const v3FirstStep = { ...v3, firstStepIndex: 0 };
      const v3Swarm = { ...v3, isTopLevelUserSession: false, isChildSession: true, isSwarmChild: true, parentConvId: "parent", rosterName: "spec", sessionKind: "swarm" };
      const v3Subagent = { ...v3Swarm, isSwarmChild: false, rosterName: null, sessionKind: "subagent" };
      for (const lineage of [v2, v3, v3FirstStep, v3Swarm, v3Subagent]) {
        fs.writeFileSync(stateFile, JSON.stringify({ conversationId: uuid, pollCount: 0, lineage }));
        assert.equal(collectFixture(fixture).collected.length, 1, `ACS v${lineage.lineageVersion} ${lineage.sessionKind}`);
        fs.unlinkSync(report);
      }
      process.env.ANTIGRAVITY_CONVERSATION_ID = uuid;
      assert.equal(collectFixture(fixture).collected.length, 1, "Matching dual identity");
      fs.unlinkSync(report);
      process.env.GEMINI_CONVERSATION_ID = "other";
      reject(/ACS policy or caller state could not be verified/);
      delete process.env.GEMINI_CONVERSATION_ID;
      fs.writeFileSync(stateFile, JSON.stringify({ conversationId: uuid, lineage: v3 }));
      assert.equal(collectFixture(fixture).collected.length, 1, "Native-only coordinator");
      fs.unlinkSync(report);
      for (const lineage of [undefined, { ...v2, lineageFinalized: false }, { ...v3, lineageFinalized: false }, { ...v3Subagent, lineageFinalized: false },
        { ...v3, lineageStatus: "indeterminate" }, { ...v3, isChildSession: true },
        { ...v2, isTopLevelUserSession: false, isChildSession: true, sessionKind: "subagent", parentConvId: "parent" },
        { ...v3, launchDirective: "deny" }, { ...v3, launchDirective: "self-only" },
        { ...v3Subagent, launchDirective: "deny" }, { ...v3Subagent, launchDirective: "self-only" }]) {
        fs.writeFileSync(stateFile, JSON.stringify({ conversationId: uuid, lineage }));
        reject(/restrictive Agy-Context-Saver transcript policy/);
      }
      fs.writeFileSync(stateFile, JSON.stringify({ conversationId: uuid, lineage: v3 }));
      const expired = new Date(Date.now() - 301000);
      fs.utimesSync(stateFile, expired, expired);
      reject(/Fresh ACS caller state is unavailable/);
      fs.unlinkSync(stateFile);
      reject(/Fresh ACS caller state is unavailable/);
      process.env.ANTIGRAVITY_CONVERSATION_ID = "../invalid";
      reject(/ACS policy or caller state could not be verified/);
      delete process.env.ANTIGRAVITY_CONVERSATION_ID;
      process.env.GEMINI_CONVERSATION_ID = "coordinator";
      fs.writeFileSync(path.join(stateDir, "agy-session-coordinator.json"), JSON.stringify({ conversationId: "coordinator", lineage: v3 }));
      fs.writeFileSync(stateFile, JSON.stringify({ conversationId: uuid, lineage: { ...v3, launchDirective: "deny" } }));
      assert.equal(collectFixture(fixture).collected.length, 1);
      fs.unlinkSync(report);
      fs.rmSync(stateDir, { recursive: true });
      assert.equal(collectFixture(fixture).collected.length, 1, "Named standalone caller with absent roots works");
    } finally {
      delete process.env.ANTIGRAVITY_CONVERSATION_ID;
      if (priorCaller === undefined) delete process.env.GEMINI_CONVERSATION_ID;
      else process.env.GEMINI_CONVERSATION_ID = priorCaller;
      fixture.cleanup();
    }
  }

  {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    const stateDir = path.join(fixture.home, ".gemini", "antigravity", "context-saver");
    const file = path.join(fixture.home, ".gemini", "antigravity", "brain", uuid, ".system_generated", "logs", "transcript_full.jsonl");
    const policyPath = path.join(stateDir, "transcript-access.json");
    const otherSlot = reportPath("trial-a", 2);
    fixture.plan.workers[0].specialists.push({ workerName: "imported", reportSlot: otherSlot });
    const options = { transcriptJson: [`${otherSlot}=extract.json`] };
    const { openSync, fstatSync, closeSync } = fs;
    const realpath = fs.realpathSync.native;
    let directFd;
    let flipped = false;
    let changedIdentity = true;
    try {
      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(path.join(fixture.root, "extract.json"), JSON.stringify({ field: "content", stepIndex: 4, data: reportBody }));
      fs.realpathSync.native = (target, ...args) => {
        if (target === file) throw Object.assign(new Error("Observed transcript disappeared"), { code: "ENOENT" });
        return realpath(target, ...args);
      };
      try { assertFixtureFailure(fixture, /Observed transcript disappeared/, options); }
      finally { fs.realpathSync.native = realpath; }
      fs.openSync = (target, ...args) => {
        const fd = openSync(target, ...args);
        if (target === file) directFd = fd;
        return fd;
      };
      fs.fstatSync = (fd, options) => {
        const stat = fstatSync(fd, options);
        if (fd === directFd && options?.bigint && changedIdentity) stat.ino += 1n;
        return stat;
      };
      fs.closeSync = (fd) => {
        closeSync(fd);
        if (fd === directFd && !changedIdentity) {
          directFd = undefined;
          fs.writeFileSync(policyPath, JSON.stringify({ policies: { owner: { mode: "deny", updatedAt: Date.now() } } }));
          flipped = true;
        }
      };
      assertFixtureFailure(fixture, /regular file at the recorded path/, options);
      assert.equal(fs.existsSync(path.join(fixture.root, fixture.slot)), false);
      changedIdentity = false;
      assertFixtureFailure(fixture, /restrictive Agy-Context-Saver transcript policy/, options);
      assert.equal(flipped, true);
      for (const slot of [fixture.slot, otherSlot]) assert.equal(fs.existsSync(path.join(fixture.root, slot)), false);
      const imported = collectFixture(fixture, { ...options, handoffs: [] });
      assert.equal(imported.collected[0].slot, otherSlot, "Authorized JSON import still works under a restrictive policy");
    } finally {
      fs.openSync = openSync;
      fs.fstatSync = fstatSync;
      fs.closeSync = closeSync;
      fixture.cleanup();
    }
  }

  for (const [label, payload] of [
    ["query", { convId: uuid, clamped: false, steps: [{ type: "PLANNER_RESPONSE", step_index: 7, content: reportBody }] }],
    ["step", { stepIndex: 8, field: "content", clamped: false, data: reportBody }],
    ["step-all", { convId: uuid, stepIndex: 8, field: "all", clamped: false, step: { type: "PLANNER_RESPONSE", step_index: 8, content: reportBody } }],
    ["step-all-fallback-idx", { convId: uuid, stepIndex: 8, field: "all", clamped: false, step: { type: "PLANNER_RESPONSE", content: reportBody } }],
    ["batch-projected", { convId: uuid, clamped: false, steps: [
      { stepIndex: 8, data: reportBody },
      { stepIndex: 9, data: "Message sent to parent." },
      { stepIndex: 10, type: "TOOL_RESULT", data: reportBody + "\nTool output" }
    ] }]
  ]) {
    const fixture = makeFixture([], { transcript: false });
    try {
      fs.writeFileSync(path.join(fixture.root, "extract.json"), JSON.stringify(payload));
      const result = collectFixture(fixture, { transcriptJson: [`${fixture.slot}=extract.json`] });
      assert.equal(result.collected.length, 1);
      assert.equal(fs.readFileSync(path.join(fixture.root, fixture.slot), "utf8"), reportBody);
      assert.equal(result.collected[0].transcriptProvenance.stepIndex, label === "query" ? 7 : 8);
      assert.equal(result.collected[0].transcriptProvenance.sha256, sha256(Buffer.from(reportBody, "utf8")));
    } finally { fixture.cleanup(); }
  }

  for (const [heading, accepted] of [
    ["# Evidence Report #", true], ["# Evidence Report ###\r", true],
    ["# Evidence Report#", false], ["# Other Evidence", false], ["preface\n# Evidence Report", false]
  ]) {
    const content = heading + "\n\nEvidence.";
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 5, content }]);
    const output = path.join(fixture.root, fixture.slot);
    try {
      fs.writeFileSync(path.join(fixture.root, "extract.json"), JSON.stringify({ data: content, stepIndex: 5 }));
      for (const opts of [{}, { transcriptJson: [`${fixture.slot}=extract.json`] }]) {
        if (accepted) {
          collectFixture(fixture, opts);
          assert.equal(fs.readFileSync(output, "utf8"), content);
          fs.unlinkSync(output);
        } else {
          assertFixtureFailure(fixture, /no final.*Evidence Report/i, opts);
          assert.equal(fs.existsSync(output), false);
        }
      }
    } finally { fixture.cleanup(); }
  }

  for (const [payload, pattern] of [
    [{ steps: [{ type: "PLANNER_RESPONSE", step_index: 5, content: reportBody, tool_calls: [{ name: "send_message" }] }] }, /no final.*Evidence Report/i],
    [{ steps: [{ stepIndex: 5, data: reportBody, tool_calls: null }] }, /no final.*Evidence Report/i],
    [{ steps: [{ tool_calls: {}, step: { type: "PLANNER_RESPONSE", step_index: 5, content: reportBody } }] }, /no final.*Evidence Report/i],
    [{ stepIndex: 8, field: "content", data: "Message sent to parent." }, /no .*evidence report/i],
    [{ steps: [{ stepIndex: 8, data: "Message sent to parent." }] }, /no .*evidence report/i],
    [{ items: [{ type: "PLANNER_RESPONSE", step_index: 8, content: "Intermediate response." }] }, /no .*evidence report/i],
    [{ stepIndex: 8, type: "TOOL_RESULT", field: "content", data: reportBody }, /no .*evidence report/i],
    [{ steps: [{ stepIndex: 8, type: "TOOL_RESULT", data: reportBody }] }, /no .*evidence report/i],
    [{ stepIndex: 8, field: "thinking", data: reportBody }, /content projection/],
    [{ field: "thinking", steps: [{ stepIndex: 8, data: reportBody }] }, /content projection/],
    [{ stepIndex: 8, data: reportBody, truncated_fields: ["content"] }, /truncated_fields/],
    [{ steps: [{ stepIndex: 8, data: reportBody }, { stepIndex: 9, data: reportBody + "\nDifferent" }] }, /ambiguous/],
    [{ convId: uuid, clamped: true, steps: [{ type: "PLANNER_RESPONSE", step_index: 7, content: reportBody }] }, /clamped/],
    [{ convId: uuid, clamped: false, jsonTruncated: true, steps: [{ type: "PLANNER_RESPONSE", step_index: 7, content: reportBody }] }, /clamped|truncated/],
    [{ stepIndex: 8, field: "content", clamped: false, lineSlice: { startLine: 1, endLine: 5, totalLines: 20, sliced: true }, data: reportBody }, /line-sliced/],
    [{ convId: uuid, clamped: false, steps: [{ stepIndex: 8, lineSlice: { startLine: 1, endLine: 5, totalLines: 20, sliced: true }, data: reportBody }] }, /line-sliced/],
    [{ convId: uuid, clamped: false, steps: [{ type: "PLANNER_RESPONSE", step_index: 8, content: reportBody, lineSlice: { startLine: 1, endLine: 5, totalLines: 20, sliced: true } }] }, /line-sliced/],
    [{ convId: uuid, clamped: false, steps: [{ stepIndex: 8, data: reportBody, truncated_fields: ["content"] }] }, /truncated_fields/],
    [{ convId: uuid, clamped: false, steps: [{ type: "PLANNER_RESPONSE", step_index: 7, content: reportBody, truncated_fields: [] }] }, /truncated_fields/],
    [{ convId: uuid, clamped: false, steps: [{ type: "PLANNER_RESPONSE", step_index: 7, content: "  " }] }, /no .*evidence report/i],
    [{ convId: uuid, clamped: false, steps: [{ type: "PLANNER_RESPONSE", step_index: 7, content: `# Evidence Report\n${"x".repeat(128 * 1024)}` }] }, /128 KiB/],
    [{ convId: uuid, stepIndex: 8, field: "all", clamped: false, step: { type: "PLANNER_RESPONSE", step_index: 8, content: reportBody, tool_calls: [{ name: "send_message" }] } }, /no final.*Evidence Report/i],
    [{ convId: uuid, stepIndex: 8, field: "all", clamped: false, step: { type: "PLANNER_RESPONSE", step_index: 8, content: reportBody, truncated_fields: ["content"] } }, /truncated_fields/],
    [{ convId: uuid, stepIndex: 8, field: "all", clamped: true, step: { type: "PLANNER_RESPONSE", step_index: 8, content: reportBody } }, /clamped/],
    [{ convId: uuid, stepIndex: 8, field: "all", clamped: false, lineSlice: { startLine: 1, endLine: 5, totalLines: 20, sliced: true }, step: { type: "PLANNER_RESPONSE", step_index: 8, content: reportBody } }, /line-sliced/],
    [{ convId: uuid, stepIndex: 8, field: "all", clamped: false, step: { type: "PLANNER_RESPONSE", step_index: 8, content: reportBody, lineSlice: { startLine: 1, endLine: 5, totalLines: 20, sliced: true } } }, /line-sliced/],
    [{ convId: uuid, stepIndex: 8, field: "all", clamped: false, step: { type: "TOOL_RESULT", step_index: 8, content: reportBody } }, /no final.*Evidence Report/i]
  ]) {
    const fixture = makeFixture([], { transcript: false });
    try {
      fs.writeFileSync(path.join(fixture.root, "extract.json"), JSON.stringify(payload));
      assertFixtureFailure(fixture, pattern, { transcriptJson: [`${fixture.slot}=extract.json`] });
      assert.equal(fs.existsSync(path.join(fixture.root, fixture.slot)), false);
    } finally { fixture.cleanup(); }
  }

  {
    const fixture = makeFixture([], { transcript: false });
    try {
      const otherSlot = reportPath("trial-a", 2);
      fixture.plan.workers[0].specialists.push({ workerName: "other", reportSlot: otherSlot });
      fs.writeFileSync(path.join(fixture.root, "complete.json"), JSON.stringify({ data: reportBody }));
      fs.writeFileSync(path.join(fixture.root, "invalid.json"), JSON.stringify({ data: "Done." }));
      assertFixtureFailure(fixture, /no .*evidence report/i, {
        strict: true,
        transcriptJson: [`${fixture.slot}=complete.json`, `${otherSlot}=invalid.json`]
      });
      for (const slot of [fixture.slot, otherSlot]) assert.equal(fs.existsSync(path.join(fixture.root, slot)), false);
    } finally { fixture.cleanup(); }
  }

  {
    const fixture = makeFixture([], { transcript: false });
    const outside = tmpdir("agy-ro-json-outside-");
    try {
      const outsideJson = path.join(outside, "outside.json");
      fs.writeFileSync(outsideJson, JSON.stringify({ clamped: false, data: reportBody }));
      fs.writeFileSync(path.join(fixture.root, "extract.json"), JSON.stringify({ clamped: false, data: reportBody }));
      assert.throws(
        () => collectFixture(fixture, { transcriptJson: ["scratch/agy-squad/squad-other/specialist-1/report.md=extract.json"] }),
        /not an expected report slot/
      );
      assert.throws(
        () => collectFixture(fixture, { transcriptJson: [`${fixture.slot}=${outsideJson}`] }),
        /stay inside the workspace/
      );
      assert.throws(
        () => collectFixture(fixture, { transcriptJson: [`${fixture.slot}=../${path.basename(outside)}/outside.json`] }),
        /stay inside the workspace|workspace-relative/
      );
      if (process.platform !== "win32") {
        const symJson = path.join(fixture.root, "sym.json");
        fs.symlinkSync(outsideJson, symJson);
        assert.throws(
          () => collectFixture(fixture, { transcriptJson: [`${fixture.slot}=sym.json`] }),
          /ELOOP|symlinked|regular file/
        );
      }
    } finally {
      fs.rmSync(outside, { recursive: true, force: true });
      fixture.cleanup();
    }
  }

  {
    const fixture = makeFixture([{ type: "PLANNER_RESPONSE", step_index: 1, content: reportBody }]);
    try {
      fixture.plan.workers[0].specialists[0].typeName = "self";
      assert.throws(() => collectFixture(fixture), /Provide --from|No non-empty report slots/);
      const result = collectFixture(fixture, { fromTranscript: true });
      assert.equal(result.collected.length, 1);
      assert.equal(fs.readFileSync(path.join(fixture.root, fixture.slot), "utf8"), reportBody);
    } finally { fixture.cleanup(); }
  }

  {
    const root = tmpdir("agy-ro-e2e-");
    const home = tmpdir("agy-ro-e2e-home-");
    const env = {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      XDG_STATE_HOME: path.join(home, ".local", "state"),
      LOCALAPPDATA: path.join(home, "AppData", "Local")
    };
    delete env.AGY_TEST_PROFILE_DIR;
    const write = (rel, text) => {
      const full = path.join(root, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, text);
    };
    const run = args => spawnSync(process.execPath, [cli, ...args], { cwd: root, env, encoding: "utf8" });
    try {
      write("src/a.js", "export const a = 1;\n");
      write("manifest.json", JSON.stringify({
        squads: {
          trial: {
            lead: { role: "Lead", objective: "Synthesize", scopeFiles: ["src/a.js"] },
            specialists: [{ role: "Spec", objective: "Check", scopeFiles: ["src/a.js"], readOnly: true }]
          }
        }
      }));
      let result = run(["plan", "--manifest", "manifest.json", "--mode", "subagent", "--readonly-subagent", "--no-integrity", "--out", "scratch/plan.json"]);
      assert.equal(result.status, 0, result.stderr);
      const plan = JSON.parse(fs.readFileSync(path.join(root, "scratch/plan.json"), "utf8"));
      const specialist = plan.workers[0].specialists[0];
      const lead = plan.workers[0].lead;
      assert.equal(specialist.typeName, "agy-squad-readonly");
      const logDir = path.join(home, ".gemini", "antigravity", "brain", uuid, ".system_generated", "logs");
      fs.mkdirSync(logDir, { recursive: true });
      fs.writeFileSync(path.join(logDir, "transcript_full.jsonl"), [
        JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 1, content: "" }),
        JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 2, content: reportBody })
      ].join("\n") + "\n");
      write("scratch/handoffs.json", JSON.stringify([{ sender: uuid, message: `READY ${specialist.reportSlot} - ok` }]));
      write(lead.reportSlot, "Content Verdict: PASS\nLead synthesis.\n");
      result = run(["collect", "--plan", "scratch/plan.json", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--strict"]);
      assert.equal(result.status, 0, result.stderr);
      const collectOut = JSON.parse(result.stdout);
      assert.equal(collectOut.collected[0].transcriptProvenance.conversationId, uuid);
      assert.equal(fs.readFileSync(path.join(root, specialist.reportSlot), "utf8"), reportBody);
      result = run(["bundle-init", "--plan", "scratch/plan.json", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--out", "scratch/record.json", "src/a.js"]);
      assert.equal(result.status, 0, result.stderr);
      result = run(["finalize", "scratch/record.json", "--allow-unaudited"]);
      assert.equal(result.status, 0, result.stderr);

      // ASQ-R2-B2: Record-only collection on unbound bundle-init subagent record resolves compiled workerName & full placeholder while enforcing conflicts/auth
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      const unboundInit = run(["bundle-init", "--plan", "scratch/plan.json", "--allow-partial", "--out", "scratch/unbound-record.json", "--replace", "src/a.js"]);
      assert.equal(unboundInit.status, 0, unboundInit.stderr);
      // Missing coordinator binding on unbound --record must still fail closed even with valid UUID receipt sender
      const unauthRecCollect = run(["collect", "--record", "scratch/unbound-record.json", "--from-transcript", "--handoffs", "scratch/handoffs.json"]);
      assert.notEqual(unauthRecCollect.status, 0, "Unbound --record without --id-map/--provenance must fail closed");
      assert.match(unauthRecCollect.stderr, /coordinator-bound conversation UUID/);

      // Compiled workerName via --id-map succeeds on unbound --record
      const recByWorker = run(["collect", "--record", "scratch/unbound-record.json", "--from-transcript", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--strict"]);
      assert.equal(recByWorker.status, 0, `ASQ-R2-B2 --record + --id-map <workerName>=<uuid> failed: ${recByWorker.stderr}`);
      assert.equal(fs.readFileSync(path.join(root, specialist.reportSlot), "utf8"), reportBody);

      // Full placeholder key via --id-map also succeeds
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      const placeholderKey = `<invoke_subagent:${specialist.workerName}:conversationId>`;
      const recByPlaceholder = run(["collect", "--record", "scratch/unbound-record.json", "--from-transcript", "--handoffs", "scratch/handoffs.json", "--id-map", `${placeholderKey}=${uuid}`, "--strict"]);
      assert.equal(recByPlaceholder.status, 0, recByPlaceholder.stderr);
      assert.equal(fs.readFileSync(path.join(root, specialist.reportSlot), "utf8"), reportBody);

      // Provenance workerName lookup on unbound --record also succeeds
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      const activeSquadId = plan.workers[0].squadId;
      write("scratch/prov.json", JSON.stringify({ entries: [{ squadId: activeSquadId, workerName: specialist.workerName, conversationId: uuid }] }));
      const recByProv = run(["collect", "--record", "scratch/unbound-record.json", "--from-transcript", "--handoffs", "scratch/handoffs.json", "--provenance", "scratch/prov.json", "--strict"]);
      assert.equal(recByProv.status, 0, recByProv.stderr);

      // Restrictive ACS transcript policy still blocks --record direct transcript extraction
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      const acsStateDir = path.join(home, ".gemini", "antigravity", "context-saver");
      fs.mkdirSync(acsStateDir, { recursive: true });
      fs.writeFileSync(path.join(acsStateDir, "transcript-access.json"), JSON.stringify({
        activeOwnerId: "coord-1",
        policies: { "coord-1": { ownerId: "coord-1", mode: "deny", updatedAt: Date.now(), ttlMs: 3600000 } }
      }));
      const blockedByPolicy = run(["collect", "--record", "scratch/unbound-record.json", "--from-transcript", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`]);
      assert.notEqual(blockedByPolicy.status, 0);
      assert.match(blockedByPolicy.stderr, /restrictive Agy-Context-Saver transcript policy/i);
      assert.equal(fs.existsSync(path.join(root, specialist.reportSlot)), false);
      fs.rmSync(acsStateDir, { recursive: true, force: true });

      // Conflicting explicit workerName vs placeholder, duplicate worker aliases across slots, invalid placeholders, and reserved keys must fail closed
      const unboundObj = JSON.parse(fs.readFileSync(path.join(root, "scratch/unbound-record.json"), "utf8"));
      assert.throws(() => collectReportSlots(root, {
        record: { ...unboundObj, assignments: [{ ...unboundObj.assignments[0], workerName: "mismatch-worker" }] },
        fromTranscript: true,
        idMap: { "mismatch-worker": uuid },
        handoffs: [{ sender: uuid, message: `READY ${specialist.reportSlot} - ok` }],
        transcriptHomeDir: home
      }), /Conflicting workerName/);
      assert.throws(() => collectReportSlots(root, {
        record: {
          ...unboundObj,
          assignments: [
            unboundObj.assignments[0],
            { conversationId: placeholderKey, report: reportPath(activeSquadId, 2) }
          ]
        },
        fromTranscript: true,
        idMap: { [specialist.workerName]: uuid },
        handoffs: [{ sender: uuid, message: `READY ${specialist.reportSlot} - ok` }],
        transcriptHomeDir: home
      }), /Ambiguous worker key/);
      for (const badPlaceholder of [
        "<invoke_subagent:__proto__:conversationId>",
        "<invoke_subagent:constructor:conversationId>",
        "<invoke_subagent:prototype:conversationId>",
        "<invoke_subagent:.:conversationId>",
        "<invoke_subagent:..:conversationId>",
        "<invoke_subagent::conversationId>",
        "<invoke_subagent:a:b:conversationId>",
        "<invoke_subagent:bad space:conversationId>"
      ]) {
        assert.throws(() => collectReportSlots(root, {
          record: { ...unboundObj, assignments: [{ conversationId: badPlaceholder, report: specialist.reportSlot }] },
          fromTranscript: true,
          idMap: { a: uuid },
          handoffs: [{ sender: uuid, message: `READY ${specialist.reportSlot} - ok` }],
          transcriptHomeDir: home
        }), /did not match|Invalid|reserved/i);
      }

      // ASQ-L1: persisted typeName + pre-synthesis collect --record --strict parity (without --from-transcript) + legacy --from-transcript + strict finalize
      assert.equal(unboundObj.assignments[0].typeName, "agy-squad-readonly");
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      fs.rmSync(path.join(root, lead.reportSlot), { force: true });
      const strictPreSynth = run(["collect", "--record", "scratch/unbound-record.json", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--strict"]);
      assert.equal(strictPreSynth.status, 0, strictPreSynth.stderr);
      assert.deepEqual(JSON.parse(strictPreSynth.stdout).missing, []);
      assert.equal(fs.readFileSync(path.join(root, specialist.reportSlot), "utf8"), reportBody);
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      write("scratch/legacy-record.json", JSON.stringify({ ...unboundObj, assignments: unboundObj.assignments.map(({ typeName: _t, ...rest }) => rest) }));
      assert.equal(run(["collect", "--record", "scratch/legacy-record.json", "--from-transcript", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--strict"]).status, 0);
      fs.rmSync(path.join(root, specialist.reportSlot), { force: true });
      write("scratch/empty-handoffs.json", "[]");
      assert.notEqual(run(["collect", "--record", "scratch/unbound-record.json", "--handoffs", "scratch/empty-handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--allow-empty", "--strict"]).status, 0);
      assert.equal(run(["collect", "--record", "scratch/unbound-record.json", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--strict"]).status, 0);
      assert.equal(run(["bundle-init", "--plan", "scratch/plan.json", "--handoffs", "scratch/handoffs.json", "--id-map", `${specialist.workerName}=${uuid}`, "--out", "scratch/no-lead-record.json", "src/a.js"]).status, 0);
      assert.notEqual(run(["finalize", "scratch/no-lead-record.json", "--allow-unaudited"]).status, 0);

      const relocatedRoot = "scratch/rebased reader";
      const relocatedReport = relocatedRoot + specialist.reportSlot.slice("scratch/agy-squad".length);
      const readerIdMap = ["--id-map", specialist.workerName + "=" + uuid];
      for (const input of [["--plan", "scratch/plan.json", "--report-root", relocatedRoot, ...readerIdMap],
        ["--record", "scratch/rebased-record.json"]]) {
        if (input[0] === "--record") {
          const relocated = run(["bundle-init", "--plan", "scratch/plan.json", "--report-root", relocatedRoot,
            ...readerIdMap, "--handoffs", "scratch/handoffs.json", "--out", input[1], "src/a.js"]);
          assert.equal(relocated.status, 0, relocated.stderr);
        }
        fs.rmSync(path.join(root, relocatedReport), { force: true });
        const collected = run(["collect", ...input, "--handoffs", "scratch/handoffs.json", "--strict"]);
        assert.equal(collected.status, 0, collected.stderr);
        assert.equal(fs.readFileSync(path.join(root, relocatedReport), "utf8"), reportBody);
      }

      write("mixed.json", JSON.stringify({ squads: { mixed: { specialists: [
        { role: "Writer", objective: "Write findings", scopeFiles: ["src/a.js"] },
        { role: "Reader", objective: "Check evidence", scopeFiles: ["src/a.js"], readOnly: true }
      ] } } }));
      assert.equal(run(["plan", "--manifest", "mixed.json", "--mode", "subagent", "--readonly-subagent", "--no-integrity", "--out", "scratch/mixed.json"]).status, 0);
      const [writer, reader] = JSON.parse(fs.readFileSync(path.join(root, "scratch/mixed.json"), "utf8")).workers[0].specialists;
      const readerBinding = reader.workerName + "=" + uuid;
      write("scratch/mixed-handoffs.json", JSON.stringify([{ sender: uuid, message: "READY " + reader.reportSlot + " - ok" }]));
      for (const bound of [false, true]) {
        const recPath = "scratch/mixed-" + bound + ".record.json";
        const idArgs = ["--id-map", readerBinding];
        const initialized = run(["bundle-init", "--plan", "scratch/mixed.json", "--out", recPath, ...(bound ? idArgs : []), "src/a.js"]);
        assert.equal(initialized.status, 0, initialized.stderr);
        const collect = ["collect", "--record", recPath, "--handoffs", "scratch/mixed-handoffs.json", "--strict", ...(!bound ? idArgs : [])];
        assert.match(run(collect).stderr, /Missing expected report slot.*specialist-1/);
        assert.equal(fs.existsSync(path.join(root, reader.reportSlot)), false);
        write(writer.reportSlot, "# Writer report\n");
        const mixed = run(collect);
        assert.equal(mixed.status, 0, mixed.stderr);
        assert.equal(fs.readFileSync(path.join(root, reader.reportSlot), "utf8"), reportBody);
        fs.rmSync(path.join(root, reader.reportSlot));
        const record = JSON.parse(fs.readFileSync(path.join(root, recPath), "utf8"));
        record.assignments[0].workspace = "share";
        write(recPath, JSON.stringify(record));
        assert.match(run(collect).stderr, /Missing expected report slot.*specialist-1/);
        assert.equal(fs.existsSync(path.join(root, reader.reportSlot)), false);
        fs.rmSync(path.join(root, writer.reportSlot));
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
      fs.rmSync(home, { recursive: true, force: true });
    }
  }

  // ASQ-L2: unified two-step send_message -> closing report contract + retryable unpersisted post-send_message diagnostic
  {
    const agentText = fs.readFileSync(fileURLToPath(new URL("../agents/agy-squad-readonly.md", import.meta.url)), "utf8").replace(/\r\n/g, "\n");
    assert.match(agentText, /Complete all file reads first/);
    assert.match(agentText, /Immediately after `send_message` returns, emit the complete Markdown evidence report/);
    const compiledSpec = buildSubagentSpec({ role: "Reader", objective: "Inspect evidence", scopeFiles: ["src/a.js"], typeName: "agy-squad-readonly" }, "trial-a", undefined, 1, undefined, { executionMode: "subagent", readOnly: true });
    assert.doesNotMatch(compiledSpec.Prompt, /If calling send_message in the same turn/);
    assert.match(compiledSpec.Prompt, /never pair send_message with read_file/);
    const inflight = makeFixture([
      { type: "PLANNER_RESPONSE", step_index: 3, content: "", tool_calls: [{ name: "send_message", args: { Message: "READY slot - ok" } }] },
      { type: "TOOL_RESPONSE", step_index: 4, content: "Message sent to parent." }
    ]);
    try {
      assertFixtureFailure(inflight, /Retryable lifecycle state.*before its closing.*manage_subagents/i);
      const fullLog = path.join(inflight.home, ".gemini", "antigravity", "brain", uuid, ".system_generated", "logs", "transcript_full.jsonl");
      const partial = '{"type":"PLANNER_RESPONSE","step_index":5,"content":"# Evidence Report';
      const original = fs.readFileSync(fullLog);
      fs.appendFileSync(fullLog, partial);
      assertFixtureFailure(inflight, /Retryable lifecycle state.*incomplete trailing JSONL.*manage_subagents/i);
      assert.equal(fs.existsSync(path.join(inflight.root, inflight.slot)), false);
      fs.writeFileSync(fullLog, original);
      fs.appendFileSync(fullLog, [
        JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 5, content: reportBody }),
        JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 7, content: "", tool_calls: [{ name: "send_message", args: { Message: "ACK" } }] }),
        JSON.stringify({ type: "PLANNER_RESPONSE", step_index: 9, content: "Done." })
      ].join("\n") + "\n");
      assert.equal(collectFixture(inflight).collected[0].transcriptProvenance.stepIndex, 5);
    } finally {
      inflight.cleanup();
    }
    const sameTurn = makeFixture([
      { type: "PLANNER_RESPONSE", step_index: 3, content: reportBody, tool_calls: [{ name: "send_message", args: { Message: "READY slot - ok" } }] },
      { type: "TOOL_RESPONSE", step_index: 4, content: "Message sent to parent." }
    ]);
    try {
      assertFixtureFailure(sameTurn, /Retryable lifecycle state|no final.*Evidence Report/i);
      assert.equal(fs.existsSync(path.join(sameTurn.root, sameTurn.slot)), false);
      const log = path.join(sameTurn.home, ".gemini", "antigravity", "brain", uuid, ".system_generated", "logs", "transcript_full.jsonl");
      const closing = { type: "PLANNER_RESPONSE", step_index: 6, content: reportBody + "\nClosing.", tool_calls: [] };
      fs.appendFileSync(log, JSON.stringify(closing) + "\n");
      assert.equal(collectFixture(sameTurn).collected[0].transcriptProvenance.stepIndex, 6);
    } finally {
      sameTurn.cleanup();
    }
  }

  console.log("✓ read-only subagent contract, transcript materialization, policy fail-closed behavior, and collect lifecycle");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
