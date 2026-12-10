import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSubagentSpec, superviseSwarmLayeredLead } from "../mcp/briefs.mjs";
import { findScopeOverlaps, handleSquadPlanner, normalizeScopePath, planSquadCohort, scopesOverlap } from "../mcp/planner.mjs";

const cli = fileURLToPath(new URL("../bin/agy-squad.mjs", import.meta.url));
const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "agy-squad-planner-")));

try {
  // 1. Scope overlap primitive checks
  assert.equal(scopesOverlap("src", "src/a.js"), true);
  assert.equal(scopesOverlap(".", "docs/tools.md"), true);
  assert.equal(scopesOverlap("src", "src-extra/a.js"), false);
  assert.equal(scopesOverlap("mcp/dispatch.mjs", "mcp/handoffs.mjs"), false);
  assert.equal(scopesOverlap("README.md", "./README.md", path.join(repoRoot, "mcp", "..")), true);
  assert.equal(scopesOverlap("./nonexistent-scope.js", "nonexistent-scope.js", root), true);
  assert.equal(scopesOverlap("./mcp-missing/a.js", "mcp-missing\\a.js", root), true);

  // SQ-BOOST-MCP-001: Case-insensitive uncreated planned scopes + ancestor symlink resolution without breaking Linux ext4 sensitivity
  assert.equal(normalizeScopePath("src/Foo.js", { caseInsensitive: true }), "src/foo.js");
  assert.equal(scopesOverlap("src//Foo.js", "src/foo.js", { caseInsensitive: true }), true);
  assert.equal(scopesOverlap("src/./Foo.js", "src/foo.js", { caseInsensitive: true }), true);
  assert.equal(scopesOverlap(".//Foo.js", "foo.js", { caseInsensitive: true }), true);
  assert.equal(scopesOverlap("src/Foo.js", "src/foo.js", root, { caseInsensitive: true }), true);
  assert.equal(scopesOverlap("src/Foo", "src/foo/bar.js", root, { caseInsensitive: true }), true);
  assert.equal(scopesOverlap("src/Foo.js", "src/foo.js", root, { caseInsensitive: false }), false);
  assert.equal(scopesOverlap("src/Foo", "src/foo/bar.js", root, { caseInsensitive: false }), false);
  assert.equal(
    scopesOverlap("src/Foo.js", "src/foo.js", root),
    os.platform() === "win32" || os.platform() === "darwin"
  );
  const caseInsensitivePlan = planSquadCohort(
    {
      manifest: {
        squads: {
          alpha: {
            specialists: [
              { role: "Spec Upper", objective: "Create Foo", scopeFiles: ["uncreated/Foo.js"] },
              { role: "Spec Lower", objective: "Create foo", scopeFiles: ["uncreated/foo.js"] }
            ]
          }
        }
      },
      includeIntegrityAuditor: false
    },
    root,
    { caseInsensitive: true }
  );
  assert.equal(caseInsensitivePlan.topology.scopeOverlaps.length, 1);
  assert.match(caseInsensitivePlan.warnings[0], /scopeFiles overlap/);

  const caseSensitivePlan = planSquadCohort(
    {
      manifest: {
        squads: {
          alpha: {
            specialists: [
              { role: "Spec Upper", objective: "Create Foo", scopeFiles: ["uncreated/Foo.js"] },
              { role: "Spec Lower", objective: "Create foo", scopeFiles: ["uncreated/foo.js"] }
            ]
          }
        }
      },
      includeIntegrityAuditor: false
    },
    root,
    { caseInsensitive: false }
  );
  assert.equal(caseSensitivePlan.topology.scopeOverlaps.length, 0);

  // 2. Task-mode swarm planning with explicit model pinning and overlapping scopes warning
  const overlapTask = planSquadCohort({
    task: "Audit server modules",
    scopeFiles: ["mcp"],
    roles: ["MCP Auditor", "Brief Auditor"],
    executionMode: "swarm",
    model: "gemini-3.8-flash-high"
  }, root);
  assert.equal(overlapTask.executionMode, "swarm");
  assert.equal(overlapTask.topology.compiledPattern, "flat");
  assert.equal(
    overlapTask.topology.defaultBias,
    "flat for inline task; wave-gated otherwise (zero-interview defaults; ask_question only on writable inherit siblingOverlaps or explicit ambiguity)"
  );
  assert.equal(overlapTask.topology.scopeOverlaps.length, 1);
  assert.match(overlapTask.warnings[0], /scopeFiles overlap/);
  assert.equal(overlapTask.modelProvenance.pinningSupported, true);
  assert.equal(overlapTask.workers[0].specialists[0].swarmAdd.model, "gemini-3.8-flash-high");
  assert.equal(overlapTask.integrityAuditPlan.length, 1);
  assert.equal(overlapTask.integrityAuditPlan[0].swarmAdd.model, "gemini-3.8-flash-high");
  assert.doesNotMatch(overlapTask.integrityAuditPlan[0].swarmAdd.brief, /or direct re-execution before CLEAN/);
  assert.match(overlapTask.integrityAuditPlan[0].swarmAdd.brief, /no raw \.system_generated\/ copies/);
  assert.match(overlapTask.integrityAuditPlan[0].swarmAdd.brief, /re-execution cannot satisfy CLEAN.*'Integrity Verdict: INTEGRITY VIOLATION' if traces missing\/tampered/);
  assert.equal(overlapTask.workspace, root);
  assert.equal(overlapTask.provenanceScaffold, undefined);
  assert.equal(overlapTask.bundleRecordTemplates, undefined);
  assert.equal(overlapTask.notes, undefined);

  // 3. Subagent-mode honest modelProvenance warning when exact model ID cannot be pinned
  const subagentPlan = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "Alpha Lead", objective: "Coordinate alpha", scopeFiles: ["mcp"], readOnly: true },
          specialists: [
            { role: "Dispatch Spec", objective: "Audit dispatch", scopeFiles: ["mcp/dispatch.mjs"] },
            { role: "Planner Spec", objective: "Audit planner", scopeFiles: ["mcp/planner.mjs"] }
          ]
        },
        integrity_auditor: {
          specialists: [{ role: "Integrity Spec", objective: "Audit traces", scopeFiles: ["mcp"] }]
        }
      }
    },
    executionMode: "subagent",
    model: "gemini-3.8-flash-high"
  }, root);
  assert.equal(subagentPlan.modelProvenance.pinningSupported, false);
  assert.equal(subagentPlan.modelProvenance.effectiveModel, "inherit");
  assert.match(subagentPlan.modelProvenance.warning, /cannot be pinned under executionMode 'subagent'/);
  assert.equal(subagentPlan.topology.scopeOverlaps.length, 0);
  assert.equal(subagentPlan.workers[0].specialists[0].Subagent.Model, "inherit");

  // 4. Rejects workspaceIsolation share/branch in subagent mode & rejects mixed manifest/task sources
  assert.throws(
    () => planSquadCohort({ task: "bad", executionMode: "subagent", workspaceIsolation: "share" }, root),
    /requires executionMode 'swarm'/
  );
  assert.throws(
    () => planSquadCohort({ task: "bad", manifest: { squads: {} } }, root),
    /exactly one of manifestPath, manifest, or task/
  );

  // 5. Disjoint manifestPath CLI smoke check with swarm workspaceIsolation='share' warning
  const manifestFile = path.join(root, "plan-manifest.json");
  fs.writeFileSync(manifestFile, JSON.stringify({
    squads: {
      alpha: {
        specialists: [{ role: "Alpha Spec", objective: "Edit alpha", scopeFiles: ["src/a.js"] }]
      }
    }
  }));
  const cliPlan = spawnSync(
    process.execPath,
    [cli, "plan", "--manifest", "plan-manifest.json", "--workspace-isolation", "share", "--model", "gemini-3.8-flash-high"],
    { cwd: root, encoding: "utf8" }
  );
  assert.equal(cliPlan.status, 0, cliPlan.stderr);
  const parsed = JSON.parse(cliPlan.stdout);
  assert.equal(parsed.workspaceIsolation, "share");
  assert.equal(parsed.workers[0].specialists[0].swarmAdd.workspace, "share");
  assert.ok(parsed.warnings.some(w => /merge or collect report slots/.test(w)));

  // 6. SVC-PR5-01 / PR5-RUN-SWARM-01: Cohort-wide unique workerNames (<=24 chars for native /swarm) on self-diagnosis-manifest.json, duplicate roles, and >24-char prefix roles
  const selfDiagPlan = planSquadCohort({
    manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
    model: "gemini-3.8-flash-high"
  }, repoRoot);
  const allSelfDiagNames = [
    ...selfDiagPlan.workers.flatMap(w => [
      ...(w.lead ? [w.lead.workerName] : []),
      ...w.specialists.map(s => s.workerName)
    ]),
    ...selfDiagPlan.integrityAuditPlan.map(a => a.workerName)
  ];
  assert.equal(new Set(allSelfDiagNames).size, allSelfDiagNames.length, "self-diagnosis-manifest workerNames must be globally unique");
  assert.ok(allSelfDiagNames.every(n => typeof n === "string" && n.length > 0 && n.length <= 24));
  for (const w of selfDiagPlan.workers) {
    if (w.lead) {
      assert.equal(w.lead.swarmAdd.name, w.lead.workerName);
      assert.ok(!w.lead.swarmAdd.brief.includes("dispatch_squad"), "swarm lead brief must not call dispatch_squad");
      assert.ok(!w.lead.swarmAdd.brief.includes("send_message"), "swarm lead brief must not tell lead to use send_message");
      assert.ok(!w.lead.swarmAdd.brief.includes("/agents"), "swarm lead brief must not instruct checking /agents");
      assert.match(w.lead.swarmAdd.brief, /post_message/);
      assert.match(w.lead.swarmAdd.brief, /swarm_wait/);
    }
    for (const s of w.specialists) assert.equal(s.swarmAdd.name, s.workerName);
  }
  assert.equal(selfDiagPlan.workspace, fs.realpathSync.native(repoRoot));
  assert.equal(selfDiagPlan.provenanceScaffold, undefined);
  assert.equal(selfDiagPlan.bundleRecordTemplates, undefined);
  assert.equal(selfDiagPlan.notes, undefined);
  const compactThreeSquad = planSquadCohort({
    manifest: {
      squads: {
        alpha: { specialists: [{ role: "A1", objective: "Audit a1", scopeFiles: ["src/a/1.js"] }, { role: "A2", objective: "Audit a2", scopeFiles: ["src/a/2.js"] }] },
        beta: { specialists: [{ role: "B1", objective: "Audit b1", scopeFiles: ["src/b/1.js"] }, { role: "B2", objective: "Audit b2", scopeFiles: ["src/b/2.js"] }] },
        gamma: { specialists: [{ role: "C1", objective: "Audit c1", scopeFiles: ["src/c/1.js"] }, { role: "C2", objective: "Audit c2", scopeFiles: ["src/c/2.js"] }] }
      }
    },
    executionMode: "swarm"
  }, root);
  // Size budget excludes the workspace path (it appears many times and varies by OS temp dir).
  const threeSquadJson = JSON.stringify(compactThreeSquad);
  const threeSquadBytes = Buffer.byteLength([root, compactThreeSquad.workspace].filter(Boolean).flatMap(w => [JSON.stringify(JSON.stringify(w).slice(1, -1)).slice(1, -1), JSON.stringify(w).slice(1, -1), w, w.replaceAll("\\", "/")]).reduce((acc, p) => acc.split(p).join(""), threeSquadJson), "utf8");
  assert.ok(
    threeSquadBytes < 16384,
    `Expected compact 3-squad swarm plan < 16 KB, got ${threeSquadBytes} B`
  );
  const sharedSelfDiagPlan = planSquadCohort({
    manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
    executionMode: "swarm",
    workspaceIsolation: "share"
  }, repoRoot);
  for (const w of sharedSelfDiagPlan.workers) {
    for (const s of w.specialists) {
      assert.ok(!s.swarmAdd.brief.includes("Use the shared workspace"), "isolated share brief must not say shared workspace");
      assert.ok(!s.swarmAdd.brief.includes("send_message"), "swarm specialist brief must not use send_message");
      assert.match(s.swarmAdd.brief, /'share' working copy/);
      assert.match(s.swarmAdd.brief, /post_message/);
    }
  }
  for (const a of selfDiagPlan.integrityAuditPlan) {
    assert.equal(a.swarmAdd.name, a.workerName);
  }

  const dupRolesPlan = planSquadCohort({
    task: "Duplicate role test",
    roles: ["Reviewer", "Reviewer", "Reviewer"]
  }, root);
  const dupNames = dupRolesPlan.workers[0].specialists.map(s => s.workerName);
  assert.equal(new Set(dupNames).size, 3);
  assert.ok(dupNames.every(n => n.length <= 24));

  const longPrefixPlan = planSquadCohort({
    task: "Long prefix role test",
    roles: [
      "Extremely Long Shared Prefix Role Alpha",
      "Extremely Long Shared Prefix Role Beta"
    ]
  }, root);
  const longNames = longPrefixPlan.workers[0].specialists.map(s => s.workerName);
  assert.equal(new Set(longNames).size, 2);
  assert.ok(longNames.every(n => n.length <= 24));

  // 7. RUN-PR5-01: reportRoot validation and trailing-slash normalization
  for (const badRoot of ["../../etc", "/tmp/evil", "", "   ", "foo\\bar", "a/../b", "/", null]) {
    assert.throws(
      () => planSquadCohort({ task: "bad root", reportRoot: badRoot }, root),
      /workspace-relative reportRoot/
    );
  }
  const normalizedRootPlan = planSquadCohort({
    task: "Normalized root",
    reportRoot: "custom/out/"
  }, root);
  assert.equal(normalizedRootPlan.workers[0].specialists[0].reportSlot, "custom/out/squad-task_squad/specialist-1/report.md");
  assert.equal(normalizedRootPlan.integrityAuditPlan[0].reportSlot, "custom/out/squad-integrity_auditor/specialist-1/report.md");
  assert.equal(normalizedRootPlan.reportRoot, "custom/out");

  // 8. MCP-PR5-01, MCP-PR5-02, SVC-PR5-02: per-spec model, swarm lead.swarmAdd, and inline-manifest lead brief
  const inlineSwarmLeadPlan = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "Alpha Lead", objective: "Lead alpha", scopeFiles: ["mcp"], model: "gemini-2.5-flash" },
          specialists: [
            { role: "Spec A", objective: "Check A", scopeFiles: ["mcp/a.mjs"], model: "gemini-2.5-pro" },
            { role: "Spec B", objective: "Check B", scopeFiles: ["mcp/b.mjs"] }
          ]
        }
      }
    },
    executionMode: "swarm"
  }, root);
  const alphaWorker = inlineSwarmLeadPlan.workers[0];
  assert.equal(alphaWorker.lead.swarmAdd.model, "gemini-2.5-flash");
  assert.match(alphaWorker.lead.swarmAdd.brief, /Pinned model expectation: gemini-2.5-flash/);
  assert.ok(!alphaWorker.lead.swarmAdd.brief.includes("inline-manifest"));
  assert.ok(!alphaWorker.lead.swarmAdd.brief.includes("dispatch_squad"));
  assert.equal(alphaWorker.specialists[0].swarmAdd.model, "gemini-2.5-pro");
  assert.match(alphaWorker.specialists[0].swarmAdd.brief, /Pinned model expectation: gemini-2.5-pro/);
  assert.equal(alphaWorker.specialists[1].swarmAdd.model, undefined);
  assert.match(alphaWorker.specialists[1].swarmAdd.brief, /Model: coordinator default\./);

  // Top-level model overrides lead & specialist models in swarm mode
  const swarmTopModelPlan = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "Alpha Lead", objective: "Lead alpha", scopeFiles: ["mcp"] },
          specialists: [{ role: "Spec A", objective: "Check A", scopeFiles: ["mcp/a.mjs"] }]
        }
      }
    },
    executionMode: "swarm",
    model: "gemini-3.8-flash-high"
  }, root);
  assert.equal(swarmTopModelPlan.workers[0].lead.swarmAdd.model, "gemini-3.8-flash-high");

  // Subagent mode: per-specialist & lead non-alias models warn and coerce to inherit; aliases preserved without warning
  const subagentSpecWarn = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "Alpha Lead", objective: "Lead alpha", scopeFiles: ["mcp"], model: "gemini-3.8-flash-high" },
          specialists: [{ role: "Spec A", objective: "Check A", scopeFiles: ["mcp/a.mjs"], model: "gemini-2.5-pro" }]
        }
      }
    },
    executionMode: "subagent"
  }, root);
  assert.equal(subagentSpecWarn.workers[0].lead.Subagent.Model, "inherit");
  assert.equal(subagentSpecWarn.workers[0].lead.swarmAdd, undefined);
  assert.ok(!subagentSpecWarn.workers[0].lead.Subagent.Prompt.includes("inline-manifest"));
  assert.equal(subagentSpecWarn.workers[0].specialists[0].Subagent.Model, "inherit");
  assert.match(subagentSpecWarn.modelProvenance.warning, /cannot be pinned under executionMode 'subagent'/);
  assert.ok(subagentSpecWarn.warnings.some(w => /cannot be pinned under executionMode 'subagent'/.test(w)));

  for (const alias of ["flash", "flash_lite", "pro"]) {
    const aliasPlan = planSquadCohort({
      task: "Alias test",
      executionMode: "subagent",
      model: alias
    }, root);
    assert.equal(aliasPlan.modelProvenance.effectiveModel, alias);
    assert.equal(aliasPlan.modelProvenance.warning, undefined);
    assert.equal(aliasPlan.workers[0].specialists[0].Subagent.Model, alias);
  }

  // 9. ARCH-PR5-01: integrityAuditPlan emits plans for ALL auditSpecs entries
  const multiAuditorPlan = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          specialists: [{ role: "Spec A", objective: "Check A", scopeFiles: ["mcp/a.mjs"] }]
        },
        integrity_auditor: {
          specialists: [
            { role: "Trace Auditor", objective: "Check traces", scopeFiles: ["mcp"] },
            { role: "Hash Auditor", objective: "Check hashes", scopeFiles: ["mcp"] }
          ]
        }
      }
    }
  }, root);
  assert.equal(multiAuditorPlan.integrityAuditPlan.length, 2);
  assert.notEqual(multiAuditorPlan.integrityAuditPlan[0].workerName, multiAuditorPlan.integrityAuditPlan[1].workerName);
  assert.equal(multiAuditorPlan.integrityAuditPlan[0].reportSlot, "scratch/agy-squad/squad-integrity_auditor/specialist-1/report.md");
  assert.equal(multiAuditorPlan.integrityAuditPlan[1].reportSlot, "scratch/agy-squad/squad-integrity_auditor/specialist-2/report.md");

  // 10. MCP-PR5-03 & TEST-PR5-01: roles validation, readOnly exemption, squadId, --no-integrity, branch isolation, and negative branches
  for (const badRoles of ["not-an-array", 123, []]) {
    assert.throws(
      () => planSquadCohort({ task: "bad roles", roles: badRoles }, root),
      /non-empty array/
    );
  }

  const readOnlyPlan = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          specialists: [
            { role: "Reader A", objective: "Read A", scopeFiles: ["mcp"], readOnly: true },
            { role: "Reader B", objective: "Read B", scopeFiles: ["mcp"], readOnly: true }
          ]
        }
      }
    }
  }, root);
  assert.equal(readOnlyPlan.topology.scopeOverlaps.length, 0);
  assert.equal(readOnlyPlan.topology.readerSiblingOverlaps.length, 1);
  assert.equal(readOnlyPlan.warnings.length, 1);
  assert.match(readOnlyPlan.warnings[0], /read-only sibling reader overlap/i);

  const multiSquadPlan = planSquadCohort({
    manifest: {
      squads: {
        alpha: { specialists: [{ role: "A", objective: "Do A", scopeFiles: ["mcp/a.mjs"] }] },
        beta: { specialists: [{ role: "B", objective: "Do B", scopeFiles: ["mcp/b.mjs"] }] }
      }
    },
    squadId: "beta",
    workspaceIsolation: "branch",
    includeIntegrityAuditor: false
  }, root);
  assert.equal(multiSquadPlan.topology.compiledPattern, "flat");
  assert.equal(multiSquadPlan.topology.workingSquads, 1);
  assert.equal(multiSquadPlan.workers[0].squadId, "beta");
  assert.equal(multiSquadPlan.workers[0].specialists[0].swarmAdd.workspace, "branch");
  assert.equal(multiSquadPlan.integrityAuditPlan.length, 0);
  assert.ok(multiSquadPlan.verificationPipeline.some(step => /--allow-unaudited/.test(step)));

  const cliNoIntegrity = spawnSync(
    process.execPath,
    [cli, "plan", "--manifest", "plan-manifest.json", "--no-integrity"],
    { cwd: root, encoding: "utf8" }
  );
  assert.equal(cliNoIntegrity.status, 0, cliNoIntegrity.stderr);
  const parsedNoInt = JSON.parse(cliNoIntegrity.stdout);
  assert.equal(parsedNoInt.integrityAuditPlan.length, 0);
  assert.ok(parsedNoInt.verificationPipeline.some(step => /--allow-unaudited/.test(step)));

  for (const [badArgs, pattern] of [
    [{ task: "x", bogusKey: 1 }, /Unsupported squad_planner option/],
    [{ task: "x", executionMode: "direct" }, /executionMode must be/],
    [{ task: "x", workspaceIsolation: "worktree" }, /workspaceIsolation must be/],
    [{ manifestPath: "plan-manifest.json", scopeFiles: ["mcp"] }, /only be passed with task/],
    [{ manifest: { squads: { a: { specialists: [{ role: "R", objective: "O", scopeFiles: ["."] }] } } }, roles: ["R"] }, /only be passed with task/],
    [{ manifest: { squads: { a: { specialists: [{ role: "R", objective: "O", scopeFiles: ["."] }] } } }, squadId: "missing" }, /Unknown working squadId/],
    [{ manifest: { squads: { a: { specialists: [{ role: "R", objective: "O", scopeFiles: ["."] }] } } }, squadId: "adversarial_review" }, /Unknown working squadId/],
    [{ manifest: { squads: { a: { specialists: [{ role: "R", objective: "O", scopeFiles: ["."], readOnly: "true" }] } } } }, /readOnly must be a boolean/],
    [{ manifest: { squads: { a: { lead: { role: "L", objective: "O", scopeFiles: ["."], readOnly: 1 }, specialists: [{ role: "R", objective: "O", scopeFiles: ["."] }] } } } }, /readOnly must be a boolean/]
  ]) {
    assert.throws(() => planSquadCohort(badArgs, root), pattern);
  }

  const badCliFlag = spawnSync(process.execPath, [cli, "plan", "Task", "--unknown-flag"], { cwd: root, encoding: "utf8" });
  assert.notEqual(badCliFlag.status, 0);

  // 9. PR5-MCP-01: pinned swarm models are unverified unless the caller supplies the host's list
  const unverified = planSquadCohort({ task: "audit", model: "bogus-model" }, root);
  assert.equal(unverified.modelValidation.status, "unverified");
  assert.deepEqual(unverified.modelValidation.pinned, ["bogus-model"]);
  assert.ok(unverified.warnings.some(w => /unverified/.test(w)));
  assert.ok(unverified.preflight.some(p => /swarm\{action:"models"\}/.test(p)));
  const checked = planSquadCohort({ task: "audit", model: "gemini-3.8-flash-high", knownModels: ["gemini-3.8-flash-high", "claude-sonnet-5-5-high"] }, root);
  assert.equal(checked.modelValidation.status, "checked-against-supplied-list");
  assert.ok(!checked.warnings.some(w => /unverified/.test(w)));
  assert.throws(() => planSquadCohort({ task: "audit", model: "bogus-model", knownModels: ["gemini-3.8-flash-high"] }, root), /not in knownModels: bogus-model/);
  assert.throws(() => planSquadCohort({ task: "audit", knownModels: [] }, root), /knownModels must be a non-empty array/);
  const noModel = planSquadCohort({ task: "audit" }, root);
  assert.equal(noModel.modelValidation, undefined);
  const subagentNoValidation = planSquadCohort({ task: "audit", executionMode: "subagent", model: "bogus-model" }, root);
  assert.equal(subagentNoValidation.modelValidation, undefined);
  assert.equal(subagentNoValidation.preflight, undefined);
  const cliModel = spawnSync(process.execPath, [cli, "plan", "Audit", "--model", "gemini-3.8-flash-high", "--known-model", "gemini-3.8-flash-high"], { cwd: root, encoding: "utf8" });
  assert.equal(cliModel.status, 0, cliModel.stderr);
  assert.equal(JSON.parse(cliModel.stdout).modelValidation.status, "checked-against-supplied-list");
  const cliBadModel = spawnSync(process.execPath, [cli, "plan", "Audit", "--model", "typo-model", "--known-model", "gemini-3.8-flash-high"], { cwd: root, encoding: "utf8" });
  assert.notEqual(cliBadModel.status, 0);

  // Per-spec model pinning without top-level args.model updates caveat and is checked against knownModels
  const perSpecPinned = planSquadCohort({
    manifest: {
      squads: {
        s1: {
          specialists: [{ role: "Auditor", objective: "Audit mcp", scopeFiles: ["mcp"], model: "gemini-4-hydrogen-high" }]
        }
      }
    },
    knownModels: ["gemini-4-hydrogen-high"]
  }, root);
  assert.equal(perSpecPinned.modelValidation.status, "checked-against-supplied-list");
  assert.match(perSpecPinned.modelProvenance.requestedModel, /per-worker \(gemini-4-hydrogen-high\)/);
  assert.doesNotMatch(perSpecPinned.modelProvenance.caveat, /No explicit model passed/);
  assert.throws(() => planSquadCohort({
    manifest: {
      squads: {
        s1: {
          specialists: [{ role: "Auditor", objective: "Audit mcp", scopeFiles: ["mcp"], model: "typo-spec-model" }]
        }
      }
    },
    knownModels: ["gemini-4-hydrogen-high"]
  }, root), /not in knownModels: typo-spec-model/);

  // 10. PR5-ARCH-02: swarm workers use board roster names; slimmed plans omit provenanceScaffold/bundleRecordTemplates/notes
  const swarmIdentity = planSquadCohort({ task: "audit", roles: ["A", "B"], scopeFiles: ["src"] }, root);
  for (const w of swarmIdentity.workers) {
    assert.deepEqual(
      w.specialists.map(s => s.swarmAdd.name),
      w.specialists.map(s => s.workerName)
    );
  }
  assert.equal(swarmIdentity.provenanceScaffold, undefined);
  assert.equal(swarmIdentity.bundleRecordTemplates, undefined);
  assert.equal(swarmIdentity.notes, undefined);
  const subIdentity = planSquadCohort({ task: "audit", executionMode: "subagent" }, root);
  assert.equal(subIdentity.workers[0].specialists[0].Subagent.TypeName, "self");
  assert.equal(subIdentity.provenanceScaffold, undefined);
  assert.equal(subIdentity.bundleRecordTemplates, undefined);
  assert.equal(subIdentity.notes, undefined);

  // 12. Stage 1 remediation regressions: inherit model in swarm + knownModels, explicit topology flat/layered, PascalCase ReadOnly
  const inheritSwarmPlan = planSquadCohort({
    task: "verify inherit normalization",
    model: "inherit",
    executionMode: "swarm",
    knownModels: ["gemini-4-hydrogen-high"]
  }, root);
  assert.equal(inheritSwarmPlan.workers[0].specialists[0].swarmAdd.model, undefined);

  const flatSelfDiag = planSquadCohort({
    manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
    topology: "flat",
    executionMode: "swarm"
  }, repoRoot);
  assert.equal(flatSelfDiag.topology.compiledPattern, "flat");
  assert.ok(flatSelfDiag.workers.every(w => w.lead === null));

  const pascalReadOnlyPlan = planSquadCohort({
    manifest: {
      squads: {
        pascal: {
          specialists: [
            { Role: "R1", Objective: "O1", ScopeFiles: ["src/a.js"], ReadOnly: true },
            { Role: "R2", Objective: "O2", ScopeFiles: ["src/a.js"], ReadOnly: true }
          ]
        }
      }
    }
  }, root);
  assert.equal(pascalReadOnlyPlan.topology.scopeOverlaps.length, 0);
  assert.equal(pascalReadOnlyPlan.workers[0].specialists[0].swarmAdd.brief.includes("ReadOnly"), false);

  // ARCH-001: Multi-squad topology='flat' omits leads cleanly while 'layered' requires lead on each working squad
  const multiFlat = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "A", objective: "O", scopeFiles: ["a"], readOnly: true },
          specialists: [{ role: "A1", objective: "O", scopeFiles: ["a/1"] }]
        },
        beta: {
          lead: { role: "B", objective: "O", scopeFiles: ["b"], readOnly: true },
          specialists: [{ role: "B1", objective: "O", scopeFiles: ["b/1"] }]
        }
      }
    },
    topology: "flat",
    includeIntegrityAuditor: false
  }, root);
  assert.equal(multiFlat.topology.compiledPattern, "flat");
  assert.equal(multiFlat.workers[0].lead, null);
  assert.equal(multiFlat.workers[1].lead, null);
  assert.throws(() => planSquadCohort({
    manifest: {
      squads: {
        alpha: { specialists: [{ role: "A1", objective: "O", scopeFiles: ["a"] }] },
        beta: { specialists: [{ role: "B1", objective: "O", scopeFiles: ["b"] }] }
      }
    },
    topology: "layered",
    includeIntegrityAuditor: false
  }, root), /does not define a lead \(required for topology 'layered'\)/);
  assert.throws(() => planSquadCohort({
    task: "Audit auth",
    topology: "layered",
    includeIntegrityAuditor: false
  }, root), /topology 'layered' requires a manifest with per-squad leads/);

  // ARCH-002: Writable lead whose scopeFiles overlaps a specialist reports scopeOverlaps
  const writableLeadOverlap = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "Writable Lead", objective: "Edit mcp", scopeFiles: ["mcp"] },
          specialists: [{ role: "Planner Spec", objective: "Edit planner", scopeFiles: ["mcp/planner.mjs"] }]
        }
      }
    },
    topology: "layered",
    includeIntegrityAuditor: false
  }, root);
  assert.equal(writableLeadOverlap.topology.scopeOverlaps.length, 1);

  // MCP-002: scopeFiles: undefined defaults to ["."] while empty [] fails validation
  const defaultScopePlan = planSquadCohort({
    task: "Inspect repo",
    includeIntegrityAuditor: false
  }, root);
  assert.deepEqual(defaultScopePlan.topology.scopeOverlaps, []);
  assert.ok(defaultScopePlan.workers[0].specialists[0].swarmAdd.brief.includes("Scope:\n- ."));
  assert.throws(() => planSquadCohort({
    task: "Invalid empty scopeFiles",
    scopeFiles: [],
    includeIntegrityAuditor: false
  }, root), /scopeFiles/);

  // RUN-004, RUN-007, RUN-008, S1-SVC-01: Reserved keys rejected, readOnly: null rejected, PascalCase Model normalized/stripped so top-level model override wins
  const safeKeys = JSON.parse('{"squads":{"safe_sq":{"lead":{"role":"Safe","objective":"Audit","scopeFiles":["a"],"readOnly":true,"Model":"StalePascal"},"specialists":[{"role":"S1","objective":"Audit","scopeFiles":["a/1"]}]}}}');
  const safePlan = planSquadCohort({ manifest: safeKeys, model: "gemini-3.8-flash-high", includeIntegrityAuditor: false }, root);
  assert.equal(safePlan.workers[0].lead.swarmAdd.model, "gemini-3.8-flash-high");
  assert.equal(safePlan.workers[0].lead.swarmAdd.brief.includes("StalePascal"), false);
  const protoSquad = JSON.parse('{"squads":{"__proto__":{"specialists":[{"role":"Bad","objective":"Bad","scopeFiles":["a"]}]}}}');
  assert.throws(() => planSquadCohort({ manifest: protoSquad, includeIntegrityAuditor: false }, root), /Invalid reserved squad ID '__proto__'\./);
  assert.throws(() => planSquadCohort({
    manifest: {
      squads: {
        bad: {
          lead: { role: "Bad", objective: "Bad", scopeFiles: ["a"], readOnly: null },
          specialists: [{ role: "S1", objective: "Audit", scopeFiles: ["a/1"] }]
        }
      }
    },
    includeIntegrityAuditor: false
  }, root), /readOnly/);

  // RUN-013: Symlink pointing to overlapping real target detects scopeOverlaps
  const symDir = path.join(root, "sym-src");
  const realDir = path.join(root, "real-src");
  fs.mkdirSync(realDir, { recursive: true });
  fs.writeFileSync(path.join(realDir, "item.js"), "// item\n", "utf8");
  fs.symlinkSync(realDir, symDir, os.platform() === "win32" ? "junction" : "dir");
  const symlinkOverlap = planSquadCohort({
    manifest: {
      squads: {
        alpha: {
          lead: { role: "Lead", objective: "L", scopeFiles: ["docs"], readOnly: true },
          specialists: [
            { role: "Spec A", objective: "Edit real", scopeFiles: ["real-src/item.js"] },
            { role: "Spec B", objective: "Edit link", scopeFiles: ["sym-src/item.js"] }
          ]
        }
      }
    },
    topology: "layered",
    includeIntegrityAuditor: false
  }, root);
  assert.equal(symlinkOverlap.topology.scopeOverlaps.length, 1);

  // SQ-BOOST-MCP-001: Existing ancestor symlink resolves even when nested planned files do not exist yet
  assert.equal(scopesOverlap("sym-src/uncreated/NewFile.js", "real-src/uncreated/NewFile.js", root, { caseInsensitive: false }), true);
  assert.equal(scopesOverlap("sym-src/uncreated/NewFile.js", "real-src/uncreated/newfile.js", root, { caseInsensitive: false }), false);
  assert.equal(scopesOverlap("sym-src/uncreated/NewFile.js", "real-src/uncreated/newfile.js", root, { caseInsensitive: true }), true);
  const escapeOutsideDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "agy-squad-escape-")));
  try {
    fs.symlinkSync(escapeOutsideDir, path.join(root, "sym-escape"), os.platform() === "win32" ? "junction" : "dir");
    const expectedExternal = `external:${path.join(escapeOutsideDir, "uncreated/item.js").split(path.sep).join("/")}`;
    const escapeWarnings = [];
    assert.equal(
      normalizeScopePath("sym-escape/uncreated/item.js", root, { caseInsensitive: false, warnings: escapeWarnings }),
      expectedExternal
    );
    assert.ok(
      escapeWarnings.some(w => /resolves outside workspace root/.test(w)),
      "SEC-004: external symlink normalization must emit workspace-escape warning"
    );
    assert.equal(
      scopesOverlap("sym-escape/uncreated/item.js", "real-src/item.js", root, { caseInsensitive: false }),
      false,
      "SEC-NEW-01: unrelated external symlink must not overlap internal workspace path"
    );

    // Session 3 SEC-012: dangling symlinks targeting not-yet-created external files/dirs resolve via readlink + existing ancestor
    let danglingLinksCreated = false;
    try {
      const plannedExternal = path.join(escapeOutsideDir, "planned.js");
      fs.symlinkSync(plannedExternal, path.join(root, "link-planned-a.js"), "file");
      fs.symlinkSync(plannedExternal, path.join(root, "link-planned-b.js"), "file");
      fs.symlinkSync("link-planned-a.js", path.join(root, "link-planned-chain.js"), "file");
      danglingLinksCreated = true;
    } catch (err) {
      if (err?.code !== "EPERM") throw err;
    }
    if (danglingLinksCreated) {
      const danglingWarnings = [];
      const expectedPlanned = `external:${path.join(escapeOutsideDir, "planned.js").split(path.sep).join("/")}`;
      assert.equal(
        normalizeScopePath("link-planned-a.js", root, { caseInsensitive: false, warnings: danglingWarnings }),
        expectedPlanned
      );
      assert.ok(danglingWarnings.some(w => /resolves outside workspace root/.test(w)), "SEC-012: dangling external symlink must warn");
      assert.equal(scopesOverlap("link-planned-a.js", "link-planned-b.js", root, { caseInsensitive: false }), true);
      assert.equal(scopesOverlap("link-planned-chain.js", "link-planned-b.js", root, { caseInsensitive: false }), true);
      const danglingPlan = planSquadCohort({
        manifest: {
          squads: {
            alpha: {
              specialists: [
                { role: "Spec A", objective: "A", scopeFiles: ["link-planned-a.js"] },
                { role: "Spec B", objective: "B", scopeFiles: ["link-planned-b.js"] }
              ]
            }
          }
        },
        includeIntegrityAuditor: false
      }, root);
      assert.equal(danglingPlan.topology.scopeOverlaps.length, 1, "SEC-012: dangling external symlinks must report overlap");
      assert.ok(danglingPlan.warnings.some(w => /resolves outside workspace root/.test(w)));
    }

    // Session 3 SEC-NEW-01: external ancestor symlink (.. or /) overlaps every internal workspace scope
    fs.symlinkSync(path.dirname(root), path.join(root, "parent-link"), os.platform() === "win32" ? "junction" : "dir");
    assert.equal(scopesOverlap("parent-link", "real-src/item.js", root, { caseInsensitive: false }), true);
    const parentPlan = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            specialists: [
              { role: "Spec A", objective: "A", scopeFiles: ["parent-link"] },
              { role: "Spec B", objective: "B", scopeFiles: ["real-src/item.js"] }
            ]
          }
        }
      },
      includeIntegrityAuditor: false
    }, root);
    assert.equal(parentPlan.topology.scopeOverlaps.length, 1, "SEC-NEW-01: ancestor external symlink must overlap internal workspace scope");
    if (os.platform() !== "win32") {
      fs.symlinkSync("/", path.join(root, "root-link"), "dir");
      assert.equal(normalizeScopePath("root-link", root, { caseInsensitive: false }), "external:/");
      assert.equal(scopesOverlap("root-link", "real-src/item.js", root, { caseInsensitive: false }), true);
      assert.equal(scopesOverlap("root-link", "sym-escape/uncreated/item.js", root, { caseInsensitive: false }), true);
    }
  } finally {
    fs.rmSync(escapeOutsideDir, { recursive: true, force: true });
  }
  const missingTarget = path.join(root, "does-not-exist-target");
  let brokenScopeSymCreated = false;
  try {
    fs.symlinkSync(missingTarget, path.join(root, "sym-broken"), os.platform() === "win32" ? "junction" : "dir");
    brokenScopeSymCreated = true;
  } catch (err) {
    if (err?.code !== "EPERM") throw err;
  }
  if (brokenScopeSymCreated) {
    assert.equal(scopesOverlap("sym-broken/Foo.js", "sym-broken/foo.js", root, { caseInsensitive: true }), true);
    assert.equal(scopesOverlap("sym-broken/Foo.js", "sym-broken/foo.js", root, { caseInsensitive: false }), false);
    assert.equal(scopesOverlap("sym-broken/Foo.js", "does-not-exist-target/Foo.js", root, { caseInsensitive: false }), true);
  }

  // RUN-014 & SVC-007 & SVC-001: precompiledSpecialists omits Call dispatch_squad; occupiedWorkerNames deduplicates; integrityAuditPlan populated
  assert.equal(subagentPlan.workers[0].lead.Subagent.Prompt.includes("Call dispatch_squad"), false);
  assert.equal(overlapTask.integrityAuditPlan.length, 1);
  assert.equal(overlapTask.integrityAuditPlan[0].reportSlot, "scratch/agy-squad/squad-integrity_auditor/specialist-1/report.md");
  const deduplicatedPlan = planSquadCohort({
    manifest: {
      squads: {
        task_squad: {
          lead: { role: "Lead", objective: "L", scopeFiles: ["a"], readOnly: true },
          specialists: [{ role: "Worker Reviewer Extra", objective: "W", scopeFiles: ["a/1"] }]
        }
      }
    },
    occupiedWorkerNames: ["Task-Squad-Lead", "task-squad-worker-rev-s1"],
    includeIntegrityAuditor: false
  }, root);
  assert.equal(deduplicatedPlan.workers[0].lead.workerName, "task-squad-lead-2");
  assert.equal(deduplicatedPlan.workers[0].specialists[0].workerName, "task-squad-worker-r-s1-2");
  assert.equal(deduplicatedPlan.workers[0].specialists[0].workerName.length <= 24, true);

  const exact18Squad = "s".repeat(18);
  const exact18Plan = planSquadCohort({
    manifest: { squads: { [exact18Squad]: { specialists: [{ role: "W", objective: "W", scopeFiles: ["a"] }] } } },
    includeIntegrityAuditor: false
  }, root);
  assert.equal(exact18Plan.warnings.some((w) => /occupiedWorkerNames/.test(w)), false);

  const longNamePlan = planSquadCohort({
    manifest: {
      squads: {
        ["s".repeat(19)]: {
          specialists: [{ role: "Worker", objective: "W", scopeFiles: ["a"] }]
        }
      }
    },
    includeIntegrityAuditor: false
  }, root);
  assert.ok(longNamePlan.warnings.some((w) => /24 characters/.test(w) && /occupiedWorkerNames/.test(w)));

  // 11. Workspace argument, symlinked workspaces, handleSquadPlanner errors, and bounded-read/budget checks
  const altDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "agy-squad-planner-alt-")));
  const linkRoot = path.join(path.dirname(root), `${path.basename(root)}-link`);
  fs.symlinkSync(root, linkRoot, os.platform() === "win32" ? "junction" : "dir");
  try {
    const overridePlan = planSquadCohort({
      manifestPath: "plan-manifest.json",
      workspace: root,
      executionMode: "swarm"
    }, altDir);
    assert.equal(overridePlan.workspace, root);
    assert.equal(overridePlan.workers[0].squadId, "alpha");
    assert.match(
      inlineSwarmLeadPlan.workers[0].lead.swarmAdd.brief,
      /native search\/read \(grep_search\/find_by_name \+ bounded read_file\)/
    );
    assert.doesNotMatch(inlineSwarmLeadPlan.workers[0].lead.swarmAdd.brief, /rtk grep|rtk find|rtk read|<=150-line|\[agy-transcript-access:/);
    assert.match(
      overridePlan.workers[0].specialists[0].swarmAdd.brief,
      /native search\/read \(grep_search\/find_by_name \+ bounded read_file\)/
    );
    assert.doesNotMatch(overridePlan.workers[0].specialists[0].swarmAdd.brief, /rtk grep|rtk find|rtk read|<=150-line|\[agy-transcript-access:/);
    assert.match(
      overridePlan.integrityAuditPlan[0].swarmAdd.brief,
      /native search\/read \(grep_search\/find_by_name \+ bounded read_file\)/
    );
    assert.doesNotMatch(
      overridePlan.integrityAuditPlan[0].swarmAdd.brief,
      /; emit 'Target Squad: <id>'/,
      "OPT-BRIEF-02: default auditor brief must omit duplicate verdict emit clause already in Deliverable"
    );
    assert.match(
      overridePlan.integrityAuditPlan[0].swarmAdd.brief,
      /~\/\.gemini\/antigravity\*\/brain\/<id>\/\.system_generated\/logs\/transcript\.jsonl.*sender=<coordId> \+ @<workerName>/
    );
    assert.doesNotMatch(overridePlan.integrityAuditPlan[0].swarmAdd.brief, /rtk grep|rtk find|rtk read|<=150-line|\[agy-transcript-access:/);

    const symlinkAbsPlan = handleSquadPlanner({
      manifestPath: path.join(linkRoot, "plan-manifest.json"),
      workspace: linkRoot,
      executionMode: "swarm"
    }, altDir);
    assert.equal(symlinkAbsPlan.isError, undefined, symlinkAbsPlan.content[0].text);
    assert.equal(JSON.parse(symlinkAbsPlan.content[0].text).workspace, root);

    fs.writeFileSync(path.join(root, "scope-real.txt"), "x\n");
    let scopeAliasCreated = false;
    try {
      fs.symlinkSync(path.join(root, "scope-real.txt"), path.join(root, "scope-alias.txt"), "file");
      scopeAliasCreated = true;
    } catch (err) {
      if (err?.code !== "EPERM") throw err;
    }
    if (scopeAliasCreated) {
      assert.equal(scopesOverlap("scope-real.txt", "scope-alias.txt", linkRoot), true);
    }

    const taskOverridePlan = handleSquadPlanner({ task: "Audit task override", workspace: root }, altDir);
    assert.equal(taskOverridePlan.isError, undefined, taskOverridePlan.content[0].text);
    assert.equal(JSON.parse(taskOverridePlan.content[0].text).workspace, root);

    const noDefaultPlannerErr = handleSquadPlanner({ manifestPath: "missing.json" }, altDir);
    assert.equal(noDefaultPlannerErr.isError, true);
    assert.match(noDefaultPlannerErr.content[0].text, /Pass 'workspace'/);

    for (const badWs of ["", 42, path.join(root, "plan-manifest.json"), path.join(root, "missing-dir")]) {
      assert.equal(handleSquadPlanner({ task: "bad ws", workspace: badWs }, altDir).isError, true);
    }

    const minAgent = { role: "R", objective: "O", scopeFiles: ["a"] };
    assert.ok(Buffer.byteLength(buildSubagentSpec(minAgent, "s", "m.json", 1).Prompt, "utf8") <= 1600, "W4 target: subagent specialist <= 1600 B");
    assert.ok(Buffer.byteLength(buildSubagentSpec(minAgent, "s", "m.json", undefined).Prompt, "utf8") <= 3100, "W4 target: subagent lead <= 3100 B");
    const minSwarmCohort = planSquadCohort({
      manifest: { squads: { s: { lead: minAgent, specialists: [minAgent] } } },
      executionMode: "swarm"
    }, root);
    assert.ok(Buffer.byteLength(minSwarmCohort.workers[0].specialists[0].swarmAdd.brief, "utf8") <= 1600, "W4 target: /swarm specialist <= 1600 B");
    assert.ok(Buffer.byteLength(minSwarmCohort.workers[0].lead.swarmAdd.brief, "utf8") <= 3100, "W4 target: /swarm lead <= 3100 B");
    const minSwarmAudit = minSwarmCohort.integrityAuditPlan[0].swarmAdd.brief;
    assert.ok(Buffer.byteLength(minSwarmAudit, "utf8") <= 2500, `Expected swarm auditor brief <= 2500 B, got ${Buffer.byteLength(minSwarmAudit, "utf8")}`);

    // SQ-RUN-003: Reserved /swarm names (all, coordinator, narrator, monitor) must never be allocated
    const reservedPlan = planSquadCohort({
      manifest: {
        squads: {
          "___": {
            specialists: [
              { role: "monitor", objective: "O1", scopeFiles: ["a"] },
              { role: "coordinator", objective: "O2", scopeFiles: ["b"] },
              { role: "narrator", objective: "O3", scopeFiles: ["c"] },
              { role: "all", objective: "O4", scopeFiles: ["d"] }
            ]
          }
        }
      },
      includeIntegrityAuditor: false
    }, root);
    const reservedNames = new Set(["all", "coordinator", "narrator", "monitor"]);
    const emittedNames = reservedPlan.workers[0].specialists.map(s => s.workerName);
    assert.ok(emittedNames.every(n => !reservedNames.has(n)), `Expected no reserved swarm names, got: ${emittedNames.join(", ")}`);
    assert.equal(new Set(emittedNames).size, 4);

    // SQ-MCP-002 & decoupled subagent modelProvenance: must not mention retired transcript tools or hardcode agy-context transcript read
    const subProvPlan = planSquadCohort({ task: "Check provenance", executionMode: "subagent" }, root);
    assert.doesNotMatch(JSON.stringify(subProvPlan), /query_transcript|read_transcript/);
    assert.match(subProvPlan.modelProvenance.verificationMethod, /session transcripts/);
    assert.doesNotMatch(subProvPlan.modelProvenance.verificationMethod, /agy-context transcript read/);

    // SQ-RUN-007: Planner preserves resolveIntegrityAuditor warning when custom integrity_auditor defines a lead alongside specialists
    const customAuditWarnPlan = planSquadCohort({
      manifest: {
        squads: {
          work: { specialists: [{ role: "Worker", objective: "Audit", scopeFiles: ["a"] }] },
          integrity_auditor: {
            lead: { role: "Ignored Audit Lead", objective: "Lead", scopeFiles: ["a"] },
            specialists: [{ role: "Audit Spec", objective: "Audit traces", scopeFiles: ["a"] }]
          }
        }
      }
    }, root);
    assert.ok(
      customAuditWarnPlan.warnings.some(w => /Custom 'integrity_auditor' lead is ignored/.test(w)),
      `Expected SQ-RUN-007 integrity_auditor lead warning, got: ${JSON.stringify(customAuditWarnPlan.warnings)}`
    );
  } finally {
    fs.rmSync(linkRoot, { recursive: true, force: true });
    fs.rmSync(altDir, { recursive: true, force: true });
  }

    // W1 Regressions (LEAD-RUN-001, SVC-005, SVC-008, SVC-009)
    // LEAD-RUN-001: equal array scopeFiles & ScopeFiles inside canonicalizeAgentSpec must not throw conflict
    const aliasArrayPlan = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            specialists: [{ role: "Spec", objective: "Verify", scopeFiles: ["src/a.js"], ScopeFiles: ["src/a.js"] }]
          }
        }
      },
      includeIntegrityAuditor: false
    }, root);
    assert.equal(aliasArrayPlan.workers[0].specialists.length, 1);

    // SVC-005: topology='flat' must validate stripped lead blocks rather than silently passing invalid scopeFiles/typeName
    assert.throws(
      () => planSquadCohort({
        manifest: {
          squads: {
            alpha: {
              lead: { role: "Bad Lead", objective: "Lead", scopeFiles: ["/abs/bad"], typeName: "research" },
              specialists: [{ role: "Spec", objective: "Ok", scopeFiles: ["src/a.js"] }]
            }
          }
        },
        topology: "flat"
      }, root),
      /workspace-relative|writable typeName/
    );

    // SVC-008: explicit model: "inherit" is distinguished from omitted model in modelProvenance.caveat
    const explicitInheritPlan = planSquadCohort({ task: "Audit", model: "inherit" }, root);
    assert.doesNotMatch(
      explicitInheritPlan.modelProvenance.caveat,
      /No explicit model passed/,
      "SVC-008: explicit model='inherit' must not report 'No explicit model passed'"
    );
    assert.match(explicitInheritPlan.modelProvenance.caveat, /Explicit 'inherit'/);

    // SVC-009: knownModels passed with executionMode='subagent' must reject rather than silently ignore
    assert.throws(
      () => planSquadCohort({ task: "Audit", executionMode: "subagent", knownModels: ["bogus-model"] }, root),
      /knownModels is only supported with executionMode 'swarm'/
    );

    // W2 Regressions (SQ-SWARM-BOARD-SCOPE, SKILL-SG-01, SVC-007, SVC-004)
    // SQ-SWARM-BOARD-SCOPE: default board scoping placeholders + explicit boardSince/boardSeqs options
    const scopedDefaultPlan = planSquadCohort({
      manifest: {
        squads: {
          skill_and_pr_review_audit: {
            lead: { role: "Skill Lead", objective: "Lead", scopeFiles: ["a"] },
            specialists: [{ role: "Audit Spec", objective: "Audit", scopeFiles: ["a"] }]
          }
        }
      }
    }, root);
    const s1Brief = scopedDefaultPlan.workers[0].specialists[0].swarmAdd.brief;
    const leadWorker = scopedDefaultPlan.workers[0].lead.workerName;
    assert.ok(leadWorker.endsWith("-lead"), `FIT-004: expected truncated lead name to preserve -lead suffix, got ${leadWorker}`);
    assert.ok(s1Brief.includes("@coordinator"), `S8-01: Wave-1 specialist brief must report READY receipt to @coordinator, got:\n${s1Brief}`);
    assert.ok(!s1Brief.includes(`@${leadWorker}`) && !s1Brief.includes("@skill_and_pr_review_audit-lead") && !s1Brief.includes("@<lead>"), "S8-01: Wave-1 specialist must not mention unspawned Wave-2 lead");
    assert.match(s1Brief, /Board scope: skip Turn-1 read_board \(Step 1 has brief\); on wakeup, read_board\{since:\s*<ownSeq>\}/, "ROI-001: specialist brief must skip Turn-1 read_board");
    assert.match(scopedDefaultPlan.integrityAuditPlan[0].swarmAdd.brief, /Board scope: read_board\{seqs:\s*\[<workerSeqs\.\.\.>,\s*<auditBriefSeq>\]\} only\./, "ROI-001: auditor brief must restrict read_board strictly to worker and audit brief seqs");

    const explicitBoardPlan = planSquadCohort({
      manifest: {
        squads: {
          a: {
            specialists: [{ role: "Very Long Specialist Role Name Exceeding Limit", objective: "Check", scopeFiles: ["a"] }]
          }
        }
      },
      boardSince: 42,
      boardSeqs: [43, 44]
    }, root);
    assert.match(explicitBoardPlan.workers[0].specialists[0].swarmAdd.brief, /read_board\{since:\s*42\}/);
    assert.match(explicitBoardPlan.integrityAuditPlan[0].swarmAdd.brief, /read_board\{seqs:\s*\[43,\s*44\]\}/);
    assert.ok(
      explicitBoardPlan.warnings.some(w => /truncate at 24 characters/i.test(w)),
      `SVC-007: expected 24-char workerName truncation warning even when squadId='a', got: ${JSON.stringify(explicitBoardPlan.warnings)}`
    );
    assert.throws(
      () => planSquadCohort({ task: "Check", boardSince: -1 }, root),
      /boardSince/
    );
    assert.throws(
      () => planSquadCohort({ task: "Check", executionMode: "subagent", boardSince: 10 }, root),
      /boardSince.*swarm/i
    );

    // SVC-004: mixed flat+layered cohort emits compiledPattern: "mixed"
    const mixedPlan = planSquadCohort({
      manifest: {
        squads: {
          flat_sq: { specialists: [{ role: "Flat Spec", objective: "Check flat", scopeFiles: ["a"] }] },
          layered_sq: {
            lead: { role: "Layered Lead", objective: "Synthesize", scopeFiles: ["b"] },
            specialists: [{ role: "Layered Spec", objective: "Check layered", scopeFiles: ["b"] }]
          }
        }
      }
    }, root);
    assert.equal(mixedPlan.topology.compiledPattern, "mixed", "SVC-004: mixed flat+layered squads must emit compiledPattern='mixed'");

    const runCli = args => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
    fs.writeFileSync(path.join(root, "board-scope-manifest.json"), JSON.stringify({
      squads: {
        alpha: {
          lead: { role: "Lead", objective: "Lead", scopeFiles: ["a"] },
          specialists: [{ role: "Spec", objective: "Check", scopeFiles: ["a"] }]
        }
      }
    }));
    const cliBoardPlan = runCli([
      "plan",
      "--manifest",
      "board-scope-manifest.json",
      "--board-since",
      "42",
      "--board-seq",
      "44",
      "--board-seq",
      "47"
    ]);
    assert.equal(cliBoardPlan.status, 0, cliBoardPlan.stderr);
    const cliBoardJson = JSON.parse(cliBoardPlan.stdout);
    assert.match(cliBoardJson.workers[0].lead.swarmAdd.brief, /read_board\{since:\s*42\}/);
    assert.match(cliBoardJson.integrityAuditPlan[0].swarmAdd.brief, /read_board\{seqs:\s*\[44,\s*47\]\}/);
    const badBoardSince = runCli(["plan", "--board-since", "-1", "Audit"]);
    assert.notEqual(badBoardSince.status, 0);
    const badBoardSeq = runCli(["plan", "--board-seq", "abc", "Audit"]);
    assert.notEqual(badBoardSeq.status, 0);

    // OPT-RT-08: multi-squad manifest with shared custom integrity_auditor.lead validates and warns once
    const multiCustomAudit = planSquadCohort({
      manifest: {
        squads: {
          alpha: { lead: { role: "A Lead", objective: "Lead a", scopeFiles: ["a"] }, specialists: [{ role: "A1", objective: "Do a", scopeFiles: ["a/1"] }] },
          beta: { lead: { role: "B Lead", objective: "Lead b", scopeFiles: ["b"] }, specialists: [{ role: "B1", objective: "Do b", scopeFiles: ["b/1"] }] },
          integrity_auditor: {
            lead: { role: "Ignored Audit Lead", objective: "Ignored", scopeFiles: ["."] },
            specialists: [{ role: "Shared Auditor", objective: "Audit", scopeFiles: ["."] }]
          }
        }
      }
    }, root);
    assert.equal(multiCustomAudit.integrityAuditPlan.length, 2);
    assert.equal(multiCustomAudit.warnings.filter(w => /Custom 'integrity_auditor' lead is ignored/.test(w)).length, 1);

    // Wave 2 Regressions: W2-RUN-002, W2-RUN-003, W2-SVC-001, W2-SCRIPT-001, SD2-SKILL-01..02, OPT-GAP-AUDIT-LEAD
    // W2-RUN-002: boardSince: 0 must not emit self-contradictory '(no unfiltered/since:0/limit:50)' or lead ', since: 0,'
    const zeroBoardPlan = planSquadCohort({ task: "Check zero cursor", boardSince: 0 }, root);
    const zeroBrief = zeroBoardPlan.workers[0].specialists[0].swarmAdd.brief;
    assert.match(zeroBrief, /Board scope: skip Turn-1 read_board \(Step 1 has brief\); on wakeup, read_board\{since:\s*0\} \(then <last_read_seq>\)\./);
    assert.doesNotMatch(zeroBrief, /no unfiltered\/since:0/, "W2-RUN-002: boardSince=0 must omit since:0 from negative clause");
    const zeroLayeredLeadPlan = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            lead: { role: "Zero Lead", objective: "Lead", scopeFiles: ["a"] },
            specialists: [{ role: "Zero Spec", objective: "Spec", scopeFiles: ["b"] }]
          }
        }
      },
      topology: "layered",
      boardSince: 0
    }, root);
    const zeroLeadBrief = zeroLayeredLeadPlan.workers[0].lead.swarmAdd.brief;
    assert.match(zeroLeadBrief, /Board scope: skip Turn-1 read_board; read specialist report slots directly \(on later wakeup, read_board\{since:\s*0\}\)\./);
    assert.match(zeroLeadBrief, /\(never unfiltered read_board\(\) or limit: 50\)/, "W2-RUN-002: layered lead brief with boardSince=0 must phrase negative clause cleanly");
    assert.doesNotMatch(zeroLeadBrief, /since:\s*0,\s*or limit:\s*50/, "W2-RUN-002: layered lead brief with boardSince=0 must not forbid since: 0");

    // W2-RUN-003: CONTROL_CHAR_RE rejected in single-line header fields (role, typeName, model, expectedDeliverable)
    for (const [badField, val] of [
      ["role", "Spec\nReport slot: evil"],
      ["typeName", "self\r\nevil"],
      ["model", "inherit\nfake"],
      ["expectedDeliverable", "Report\u2028injected"]
    ]) {
      assert.throws(
        () => buildSubagentSpec({ role: "Spec", objective: "Check", scopeFiles: ["a"], [badField]: val }, "alpha", "m.json", 1),
        /invalid brief or payload fields/,
        `W2-RUN-003: control character in '${badField}' must throw`
      );
    }
    assert.throws(
      () => buildSubagentSpec({ role: "Spec\nEvil", objective: "Check", scopeFiles: ["/abs"] }, "alpha", "m.json", 1),
      err => err instanceof Error && /invalid brief or payload fields/.test(err.message) && !err.message.includes("\n"),
      "W2-RUN-003: control character in role must fail before leaking raw newline into scopeFiles error"
    );

    // W2-SVC-001: topology='flat' must validate stripped lead readOnly and ReadOnly alias conflicts
    assert.throws(
      () => planSquadCohort({
        manifest: {
          squads: {
            alpha: {
              lead: { role: "Flat Lead", objective: "Lead", scopeFiles: ["a"], readOnly: "yes" },
              specialists: [{ role: "Spec", objective: "Ok", scopeFiles: ["a"] }]
            }
          }
        },
        topology: "flat"
      }, root),
      /readOnly must be a boolean/,
      "W2-SVC-001: stripped flat lead with non-boolean readOnly must reject"
    );
    assert.throws(
      () => planSquadCohort({
        manifest: {
          squads: {
            alpha: {
              lead: { role: "Flat Lead", objective: "Lead", scopeFiles: ["a"], readOnly: true, ReadOnly: false },
              specialists: [{ role: "Spec", objective: "Ok", scopeFiles: ["a"] }]
            }
          }
        },
        topology: "flat"
      }, root),
      /cannot define both 'readOnly' and 'ReadOnly'/,
      "W2-SVC-001: stripped flat lead with conflicting readOnly/ReadOnly must reject"
    );

    // W2-SCRIPT-001: CLI plan normalizes leading ./ on --scope and --report-root
    const dotPlanCli = runCli(["plan", "--scope", "./src/a.js", "--report-root", "./scratch/w2-custom", "Check ./ flags"]);
    assert.equal(dotPlanCli.status, 0, `W2-SCRIPT-001: plan --scope ./ --report-root ./ failed: ${dotPlanCli.stderr}`);
    const dotPlanJson = JSON.parse(dotPlanCli.stdout);
    assert.equal(dotPlanJson.workers[0].specialists[0].reportSlot, "scratch/w2-custom/squad-task_squad/specialist-1/report.md");
    assert.match(dotPlanJson.workers[0].specialists[0].swarmAdd.brief, /^- src\/a\.js$/m);

    // OPT-GAP-AUDIT-LEAD: swarm integrity auditor lead instructions include Target Squad, Evidence Digest, and Integrity Verdict
    const swarmAuditLeadSpec = buildSubagentSpec(
      { role: "Audit Lead", objective: "Lead audit", scopeFiles: ["."] },
      "integrity_auditor-alpha",
      "m.json",
      undefined,
      undefined,
      { executionMode: "swarm" }
    );
    assert.match(swarmAuditLeadSpec.Prompt, /Target Squad: <id>/);
    assert.match(swarmAuditLeadSpec.Prompt, /Evidence Digest: <sha256>/);
    assert.match(swarmAuditLeadSpec.Prompt, /Integrity Verdict: CLEAN \| INTEGRITY VIOLATION/);
    assert.match(swarmAuditLeadSpec.Prompt, /read-only '\|' pipes/);
    assert.match(swarmAuditLeadSpec.Prompt, /list --parent --lineage\|health --id u1,u2 --json/);
    assert.match(swarmAuditLeadSpec.Prompt, /query --id <uuid> --summary --include-tools \(\+ --roles error; not error-only\)/);
    assert.match(swarmAuditLeadSpec.Prompt, /step <N,M> --field\|read --last-turns\|analyze --jq/);
    assert.match(swarmAuditLeadSpec.Prompt, /no bare --full/);
    assert.match(swarmAuditLeadSpec.Prompt, /10-45KB spill: read_file output\.txt; >45KB query\/read\/step: --out <path>/);
    assert.doesNotMatch(swarmAuditLeadSpec.Prompt, /query --id <uuid> --summary --include-tools --full|read\|step --id <uuid> --full/);

    // SD2-SKILL-01 & SD2-SKILL-02: comparative-research-manifest.json has 0 writable scope overlaps and Wave-2 /swarm lead wording
    const compPlan = planSquadCohort(
      { manifestPath: ".agents/skills/self-diagnosis/resources/comparative-research-manifest.json" },
      repoRoot
    );
    assert.deepEqual(compPlan.topology.scopeOverlaps, [], "SD2-SKILL-01: comparative-research-manifest specialists must be readOnly: true");
    const compLeadBrief = compPlan.workers[0].lead.swarmAdd.brief;
    assert.match(compLeadBrief, /Board scope: skip Turn-1 read_board; read specialist report slots directly/);
    assert.doesNotMatch(compLeadBrief, /batch-read traces|agy-context transcript|transcript\.jsonl/);
    assert.match(compLeadBrief, /content only; no trace forensics/);
    assert.match(compLeadBrief, /Wave-2 Squad Lead \(spawned after specialist reports exist on disk\): do NOT park upfront on swarm_wait/);
    assert.match(compLeadBrief, /Specialist report slots:/);
    assert.match(compLeadBrief, /Spot-check scope \(cite-check only; no bulk repo re-reads\):/);
    assert.match(compLeadBrief, /spot-check ONLY cited file:line\/checks.*no bulk repo re-reads/);
    assert.match(compLeadBrief, /Content Verdict/);
    assert.match(compLeadBrief, /post_message <= 500 UTF-8 bytes.*READY/);
    assert.doesNotMatch(compLeadBrief, /Send a <=500B READY receipt to parent|rtk grep|rtk find|rtk read|<=150-line|deterministic scratch teardown/);
    const compAuditBrief = compPlan.integrityAuditPlan[0].swarmAdd.brief;
    assert.match(compAuditBrief, /~\/\.gemini\/antigravity\*\/brain\/<id>\/\.system_generated\/logs\/transcript\.jsonl/);
    assert.match(compAuditBrief, /agy-context transcript/);
    assert.match(compAuditBrief, /query --id <uuid> --summary --include-tools \(\+ --roles error; not error-only\)/);
    assert.match(compAuditBrief, /no bare --full/);
    assert.match(compAuditBrief, /read-only '\|' pipes/);
    assert.match(compAuditBrief, /10-45KB spill: read_file output\.txt; >45KB query\/read\/step: --out <path>/);
    assert.doesNotMatch(compAuditBrief, /query --id <uuid> --summary --include-tools --full|read\|step --id <uuid> --full/);
    assert.match(compAuditBrief, /agy-squad digest --workspace .* scratch\/agy-squad\/squad-harness_comparative_audit\/record\.json/);
    assert.match(compAuditBrief, /agy-squad verdict --workspace .* --integrity scratch\/agy-squad\/squad-integrity_auditor\/specialist-1\/report\.md/);
    assert.doesNotMatch(compAuditBrief, /<rel-record>|<rel-slot>/);

    const selfDiagDecoupledPlan = planSquadCohort(
      { manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json" },
      repoRoot
    );
    assert.doesNotMatch(JSON.stringify(selfDiagDecoupledPlan), /rtk grep|rtk find|rtk read|<=150-line|\[agy-transcript-access:/);
    assert.equal(selfDiagDecoupledPlan.workers.length, 3, "self-diagnosis-manifest must retain 3 working squads");
    assert.equal(selfDiagDecoupledPlan.topology.totalSpecialists, 6, "self-diagnosis-manifest must retain 6 specialists");
    assert.equal(selfDiagDecoupledPlan.integrityAuditPlan.length, 3, "self-diagnosis-manifest must retain 3 flat integrity auditors (12 workers total)");
    for (const w of selfDiagDecoupledPlan.workers) {
      assert.ok(w.lead, `self-diagnosis squad '${w.squadId}' must retain its layered lead`);
      assert.ok(Array.isArray(w.lead.scopeFiles) && w.lead.scopeFiles.length > 0, `lead '${w.squadId}' must emit structured scopeFiles`);
      assert.doesNotMatch(w.lead.swarmAdd.brief, /Park on swarm_wait for your 2 specialists' reports/);
      assert.match(w.lead.swarmAdd.brief, /Wave-2 Squad Lead \(spawned after specialist reports exist on disk\): do NOT park upfront on swarm_wait/);
      for (const sp of w.specialists) {
        assert.ok(Array.isArray(sp.scopeFiles) && sp.scopeFiles.length > 0, `specialist '${sp.workerName}' must emit structured scopeFiles`);
      }
    }
    assert.ok(
      selfDiagDecoupledPlan.verificationPipeline.some(step => /--from-scope/.test(step)),
      "verificationPipeline must surface --from-scope on bundle-init"
    );
    assert.ok(
      selfDiagDecoupledPlan.verificationPipeline.some(step => /agy-squad prune --workspace .* --records/.test(step)),
      "verificationPipeline must surface non-circular post-synthesis batch prune order"
    );

    // v0.1.3 Remediation Regressions: MCP-001, OPT-IO-6, OPT-BRIEF-03
    // MCP-001: Subagent modelProvenance reflects per-worker manifest models (aliases and non-aliases) when top-level model is omitted or 'inherit'
    const subagentPerWorkerAlias = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            specialists: [{ role: "Pro Spec", objective: "Audit", scopeFiles: ["mcp"], model: "pro" }]
          }
        }
      },
      executionMode: "subagent"
    }, root);
    assert.equal(subagentPerWorkerAlias.workers[0].specialists[0].Subagent.Model, "pro");
    assert.equal(subagentPerWorkerAlias.modelProvenance.requestedModel, "per-worker (pro)");
    assert.equal(subagentPerWorkerAlias.modelProvenance.effectiveModel, "per-worker (pro)");
    assert.equal(subagentPerWorkerAlias.modelProvenance.warning, undefined);

    const subagentPerWorkerMixed = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            lead: { role: "Lead", objective: "Lead", scopeFiles: ["mcp"], readOnly: true, model: "pro" },
            specialists: [{ role: "NonAlias Spec", objective: "Audit", scopeFiles: ["mcp/planner.mjs"], model: "gemini-4-neon-high" }]
          }
        }
      },
      executionMode: "subagent",
      model: "inherit"
    }, root);
    assert.equal(subagentPerWorkerMixed.modelProvenance.requestedModel, "per-worker (pro, gemini-4-neon-high)");
    assert.equal(subagentPerWorkerMixed.modelProvenance.effectiveModel, "per-worker (pro)");
    assert.match(subagentPerWorkerMixed.modelProvenance.warning, /gemini-4-neon-high/);
    assert.equal(subagentSpecWarn.modelProvenance.requestedModel, "per-worker (gemini-3.8-flash-high, gemini-2.5-pro)");
    assert.equal(subagentSpecWarn.modelProvenance.effectiveModel, "inherit");

    // OPT-IO-6: Partition siblingOverlaps vs leadSpecialistOverlaps and support --read-only / roleScopes on inline task
    const benchPlan = planSquadCohort({
      manifestPath: "benchmarks/teamwork-vs-squad/manifest.json",
      topology: "layered",
      includeIntegrityAuditor: false
    }, repoRoot);
    assert.equal(benchPlan.topology.scopeOverlaps.length, 3);
    assert.equal(benchPlan.topology.siblingOverlaps.length, 1);
    assert.equal(benchPlan.topology.leadSpecialistOverlaps.length, 2);
    const selfDiagPlanCheck = planSquadCohort({
      manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
      topology: "layered"
    }, repoRoot);
    assert.equal(selfDiagPlanCheck.topology.scopeOverlaps.length, 0, "self-diagnosis-manifest.json must have 0 writable scopeOverlaps");
    assert.ok(selfDiagPlanCheck.topology.readerSiblingOverlaps.length > 0, "self-diagnosis-manifest.json surfaces read-only cross-squad readerSiblingOverlaps");

    const writableOverlapPlan = planSquadCohort({
      manifest: {
        squads: {
          writable_relay: {
            lead: { role: "Lead", objective: "Coordinate", scopeFiles: ["benchmarks/teamwork-vs-squad/fixture"] },
            specialists: [
              { role: "Spec 1", objective: "Edit gateway", scopeFiles: ["benchmarks/teamwork-vs-squad/fixture/gateway", "benchmarks/teamwork-vs-squad/fixture/config.json"] },
              { role: "Spec 2", objective: "Edit worker", scopeFiles: ["benchmarks/teamwork-vs-squad/fixture/worker", "benchmarks/teamwork-vs-squad/fixture/config.json"] }
            ]
          }
        }
      },
      topology: "layered",
      includeIntegrityAuditor: false
    }, repoRoot);
    assert.equal(writableOverlapPlan.topology.scopeOverlaps.length, 3);
    assert.equal(writableOverlapPlan.topology.siblingOverlaps.length, 1);
    assert.equal(writableOverlapPlan.topology.leadSpecialistOverlaps.length, 2);
    assert.ok(writableOverlapPlan.topology.siblingOverlaps.every(o => o.kind === "sibling"));
    assert.ok(writableOverlapPlan.topology.leadSpecialistOverlaps.every(o => o.kind === "lead-specialist"));
    assert.ok(
      writableOverlapPlan.warnings.some(w => /Detected 1 writable sibling scopeFiles overlap/.test(w)),
      `OPT-IO-6: expected 1 writable sibling overlap warning, got: ${JSON.stringify(writableOverlapPlan.warnings)}`
    );
    assert.equal(writableLeadOverlap.topology.siblingOverlaps.length, 0);
    assert.equal(writableLeadOverlap.topology.leadSpecialistOverlaps.length, 1);
    assert.ok(!writableLeadOverlap.warnings.some(w => /writable sibling scopeFiles overlap/.test(w)));

    const readOnlyInlineTask = planSquadCohort({
      task: "Read-only parallel audit",
      roles: ["Auditor A", "Auditor B", "Auditor C"],
      scopeFiles: ["mcp"],
      readOnly: true,
      includeIntegrityAuditor: false
    }, root);
    assert.deepEqual(readOnlyInlineTask.topology.scopeOverlaps, []);
    assert.deepEqual(readOnlyInlineTask.topology.siblingOverlaps, []);
    assert.ok(!readOnlyInlineTask.warnings.some(w => /scopeFiles overlap/.test(w)));

    const cliReadOnlyTask = runCli(["plan", "--read-only", "--role", "A", "--role", "B", "--scope", "mcp", "--no-integrity", "Audit mcp"]);
    assert.equal(cliReadOnlyTask.status, 0, cliReadOnlyTask.stderr);
    const cliReadOnlyJson = JSON.parse(cliReadOnlyTask.stdout);
    assert.deepEqual(cliReadOnlyJson.topology.scopeOverlaps, []);
    assert.deepEqual(cliReadOnlyJson.topology.siblingOverlaps, []);

    const cliRoleScopeTask = runCli([
      "plan",
      "--role", "A",
      "--role", "B",
      "--role-scope", "A=./mcp/planner.mjs",
      "--role-scope", "B=./mcp/briefs.mjs",
      "--no-integrity",
      "Disjoint task"
    ]);
    assert.equal(cliRoleScopeTask.status, 0, cliRoleScopeTask.stderr);
    const cliRoleScopeJson = JSON.parse(cliRoleScopeTask.stdout);
    assert.deepEqual(cliRoleScopeJson.topology.scopeOverlaps, []);
    assert.match(cliRoleScopeJson.workers[0].specialists[0].swarmAdd.brief, /^- mcp\/planner\.mjs$/m);
    assert.match(cliRoleScopeJson.workers[0].specialists[1].swarmAdd.brief, /^- mcp\/briefs\.mjs$/m);

    assert.throws(
      () => planSquadCohort({ task: "Bad ro", readOnly: "yes" }, root),
      /readOnly must be a boolean/
    );
    assert.throws(
      () => planSquadCohort({ manifest: { squads: { s: { specialists: [{ role: "R", objective: "O", scopeFiles: ["a"] }] } } }, readOnly: true }, root),
      /can only be passed with task/
    );
    assert.throws(
      () => planSquadCohort({ task: "Bad roleScopes", roles: ["A"], roleScopes: { Unknown: ["a"] } }, root),
      /Unknown roleScopes key/
    );
    const crossSquadLeadVsSpec = planSquadCohort({
      manifest: {
        squads: {
          sqA: {
            lead: { role: "Lead A", objective: "Edit", scopeFiles: ["mcp/planner.mjs"] },
            specialists: [{ role: "Spec A", objective: "Edit", scopeFiles: ["mcp/briefs.mjs"] }]
          },
          sqB: {
            lead: { role: "Lead B", objective: "Audit", readOnly: true, scopeFiles: ["mcp"] },
            specialists: [{ role: "Spec B", objective: "Edit", scopeFiles: ["mcp/planner.mjs"] }]
          }
        }
      },
      topology: "layered",
      includeIntegrityAuditor: false
    }, root);
    assert.equal(crossSquadLeadVsSpec.topology.siblingOverlaps.length, 1, "OPT-IO-6: cross-squad lead vs other-squad specialist must classify as sibling");
    assert.equal(crossSquadLeadVsSpec.topology.leadSpecialistOverlaps.length, 0);
    assert.ok(crossSquadLeadVsSpec.warnings.some(w => /Detected 1 writable sibling scopeFiles overlap/.test(w)));
    const defaultRoleScopeTask = planSquadCohort({
      task: "Single default role with roleScopes",
      roleScopes: { "Task Worker": ["mcp/planner.mjs"] },
      includeIntegrityAuditor: false
    }, root);
    assert.match(defaultRoleScopeTask.workers[0].specialists[0].swarmAdd.brief, /^- mcp\/planner\.mjs$/m);

    // OPT-BRIEF-03: superviseSwarmLayeredLead omits coordinator-only swarm add/kill directives & duplicate <cohortBaseSeq>, saving >= 226 B/lead
    const layeredLeadCheckPlan = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            lead: { role: "Layered Lead", objective: "Synthesize", scopeFiles: ["a"], readOnly: true },
            specialists: [{ role: "Spec", objective: "Audit", scopeFiles: ["a"], readOnly: true }]
          }
        }
      },
      topology: "layered",
      boardSince: 11
    }, root);
    const layeredLeadBrief = layeredLeadCheckPlan.workers[0].lead.swarmAdd.brief;
    assert.doesNotMatch(layeredLeadBrief, /swarm add/);
    assert.doesNotMatch(layeredLeadBrief, /kill finished workers/);
    assert.doesNotMatch(layeredLeadBrief, /<cohortBaseSeq>/);
    assert.match(layeredLeadBrief, /Board scope: skip Turn-1 read_board; read specialist report slots directly \(on later wakeup, read_board\{since:\s*11\}\)\./);
    assert.match(
      layeredLeadBrief,
      /Wave-2 Squad Lead \(spawned after specialist reports exist on disk\): do NOT park upfront on swarm_wait/,
      "Wave-2 layered swarm lead must immediately read specialist slots without parking upfront on swarm_wait"
    );
    assert.ok(
      Buffer.byteLength(superviseSwarmLayeredLead, "utf8") <= 600,
      `OPT-BRIEF-03: expected compact superviseSwarmLayeredLead <= 600 B, got ${Buffer.byteLength(superviseSwarmLayeredLead, "utf8")} B`
    );

    // UX-SQ-003 & UX-SQ-015: handleSquadPlanner ENOENT recommends global 'agy-squad plan' and verificationPipeline surfaces interpolated 'agy-squad finalize'
    const missingPlanErr = handleSquadPlanner({ manifestPath: "missing-manifest.json" }, root);
    assert.equal(missingPlanErr.isError, true);
    assert.match(missingPlanErr.content[0].text, /agy-squad plan/);
    assert.doesNotMatch(missingPlanErr.content[0].text, /node bin\/agy-squad\.mjs/);
    assert.ok(
      layeredLeadCheckPlan.verificationPipeline.some(step => /agy-squad finalize --workspace .* scratch\/agy-squad\/squad-alpha\/record\.json/.test(step)),
      "UX-SQ-015: audited verificationPipeline must surface interpolated agy-squad finalize shorthand"
    );
    assert.ok(
      defaultRoleScopeTask.verificationPipeline.some(step => /agy-squad finalize --workspace .* scratch\/agy-squad\/squad-task_squad\/record\.json --allow-unaudited/.test(step)),
      "UX-SQ-015: standalone (--no-integrity) verificationPipeline must surface interpolated finalize --allow-unaudited"
    );

    // UX-SQ-R2-001 & UX-SQ-R2-002: verificationPipeline bundle-init --digest includes --handoffs/--handoff, and README Quickstart plan runs warning-free with single-squad auditor slot
    assert.ok(
      layeredLeadCheckPlan.verificationPipeline.some(
        step => /agy-squad bundle-init\b/.test(step) && /--digest\b/.test(step) && /--handoffs?\b/.test(step)
      ),
      `UX-SQ-R2-001: verificationPipeline bundle-init --digest must include --handoffs or --handoff, got: ${JSON.stringify(layeredLeadCheckPlan.verificationPipeline)}`
    );
    const readmeQuickstartPlan = runCli([
      "plan",
      "--mode", "swarm",
      "--read-only",
      "--scope", "src",
      "--role", "Security",
      "--role", "Test Audit",
      "Audit authentication flow"
    ]);
    assert.equal(readmeQuickstartPlan.status, 0, `UX-SQ-R2-002: README Quickstart plan failed: ${readmeQuickstartPlan.stderr}`);
    const readmeQuickstartJson = JSON.parse(readmeQuickstartPlan.stdout);
    assert.deepEqual(
      readmeQuickstartJson.warnings,
      [],
      `UX-SQ-R2-002: README Quickstart plan must emit 0 warnings, got: ${JSON.stringify(readmeQuickstartJson.warnings)}`
    );
    assert.equal(readmeQuickstartJson.workers.length, 1);
    assert.equal(readmeQuickstartJson.workers[0].squadId, "task_squad");
    assert.equal(
      readmeQuickstartJson.integrityAuditPlan[0].reportSlot,
      "scratch/agy-squad/squad-integrity_auditor/specialist-1/report.md"
    );

    // RAW-RUN-001: flat & task plans expose workers[i].synthesisSlot plus coordinator synthesis guidance (including custom --report-root)
    assert.equal(readmeQuickstartJson.workers[0].lead, null);
    assert.equal(
      readmeQuickstartJson.workers[0].synthesisSlot,
      "scratch/agy-squad/squad-task_squad/lead/report.md",
      "RAW-RUN-001: flat task plan must expose synthesisSlot pointing to lead/report.md"
    );
    assert.ok(
      readmeQuickstartJson.verificationPipeline.some(
        step => step.includes("scratch/agy-squad/squad-task_squad/lead/report.md") && step.includes("Content Verdict: PASS|FAIL|BLOCKED")
      ),
      "RAW-RUN-001: flat task verificationPipeline must surface coordinator synthesisSlot before bundle-init"
    );
    const customRootFlatPlan = planSquadCohort({
      task: "Custom root flat audit",
      roles: ["Security"],
      reportRoot: "scratch/custom-flat",
      includeIntegrityAuditor: false
    }, root);
    assert.equal(customRootFlatPlan.workers[0].lead, null);
    assert.equal(customRootFlatPlan.workers[0].synthesisSlot, "scratch/custom-flat/squad-task_squad/lead/report.md");
    assert.ok(
      customRootFlatPlan.verificationPipeline.some(step => step.includes("scratch/custom-flat/squad-task_squad/lead/report.md")),
      "RAW-RUN-001: custom reportRoot must propagate into flat synthesisSlot verificationPipeline"
    );
    assert.equal(layeredLeadCheckPlan.workers[0].synthesisSlot, layeredLeadCheckPlan.workers[0].lead.reportSlot);
    assert.equal(
      layeredLeadCheckPlan.verificationPipeline.some(step => /Write synthesis/.test(step)),
      false,
      "RAW-RUN-001: layered plans should not emit flat coordinator synthesis step"
    );

    // RAW-SCRIPT-001 / RAW-TEST-001: Windows backslash and Tab-completion CLI path normalization in plan
    const { normalizeScopeCliPath, normalizeWorkspaceCliPath } = await import("../bin/agy-squad.mjs");
    assert.equal(normalizeWorkspaceCliPath(".\\", "win32"), ".");
    assert.equal(normalizeWorkspaceCliPath("./", "linux"), ".");
    assert.equal(normalizeWorkspaceCliPath(".\\src\\auth.js", "win32"), "src/auth.js");
    assert.equal(normalizeWorkspaceCliPath("src\\auth.js", "win32"), "src/auth.js");
    assert.equal(normalizeWorkspaceCliPath(".\\scratch\\win-root", "win32"), "scratch/win-root");
    assert.equal(normalizeWorkspaceCliPath("\\\\server\\share\\src", "win32"), "\\\\server\\share\\src");
    assert.equal(normalizeWorkspaceCliPath("C:\\repo\\src", "win32"), "C:\\repo\\src");
    assert.equal(normalizeWorkspaceCliPath("src\\auth.js", "linux"), "src\\auth.js");
    assert.equal(normalizeScopeCliPath(".\\src\\", "win32"), "src");
    assert.equal(normalizeScopeCliPath("src/", "linux"), "src");
    assert.equal(normalizeScopeCliPath(".\\", "win32"), ".");
    assert.equal(normalizeScopeCliPath("./", "linux"), ".");
    assert.equal(normalizeScopeCliPath("src//", "linux"), "src//");
    assert.equal(normalizeScopeCliPath("/", "linux"), "/");
    const tabCompletePlanRes = runCli([
      "plan",
      "--mode", "swarm",
      "--read-only",
      "--scope", "./",
      "--role", "Security",
      "--role-scope", "Security=src/",
      "--no-integrity",
      "Tab completion scope check"
    ]);
    assert.equal(tabCompletePlanRes.status, 0, `CLI plan must accept ./ and trailing-slash directory scopes: ${tabCompletePlanRes.stderr}`);
    assert.match(JSON.parse(tabCompletePlanRes.stdout).workers[0].specialists[0].swarmAdd.brief, /^- src$/m);
    if (process.platform === "win32") {
      const winPlanRes = runCli([
        "plan",
        "--mode", "swarm",
        "--read-only",
        "--scope", ".\\src\\",
        "--role", "Security",
        "--role-scope", "Security=.\\mcp\\planner.mjs",
        "--report-root", ".\\scratch\\win-plan-root",
        "--no-integrity",
        "Windows backslash plan check"
      ]);
      assert.equal(winPlanRes.status, 0, `RAW-SCRIPT-001: Windows backslash plan failed: ${winPlanRes.stderr}`);
      const winPlanJson = JSON.parse(winPlanRes.stdout);
      assert.equal(winPlanJson.workers[0].synthesisSlot, "scratch/win-plan-root/squad-task_squad/lead/report.md");
      assert.match(winPlanJson.workers[0].specialists[0].swarmAdd.brief, /^- mcp\/planner\.mjs$/m);
    }

    // CodeQL #2/#3/#4: planner slugifyName/allocateWorkerName stay linear-time on pathological repeated dashes
    const evilRole = "a" + "-".repeat(50_000) + "b";
    const tSlug = performance.now();
    const slugPlan = planSquadCohort({
      workspace: root,
      manifest: { squads: { a: { specialists: [{ role: evilRole, objective: "Linear slug test", scopeFiles: ["."], readOnly: true }] } } },
      executionMode: "swarm",
      occupiedWorkerNames: ["a-a-b"],
      includeIntegrityAuditor: false
    });
    assert.ok(performance.now() - tSlug < 200, "planSquadCohort worker name allocation must stay linear-time on repeated dashes");
    assert.equal(slugPlan.workers[0].specialists[0].swarmAdd.name, "a-a-b-2");

    // Post-swarm live fixes: exact 24-char slug must not warn, 25-char warns, coordinator-* is reserved, includeIntegrityAuditor: false emitted on opt-out
    const exact24Plan = planSquadCohort({
      workspace: root,
      manifest: {
        squads: {
          runtime: {
            lead: { role: "Lead", readOnly: true, objective: "Lead", scopeFiles: ["mcp/planner.mjs"] },
            specialists: [
              { role: "Planner Dispatch", readOnly: true, objective: "Check", scopeFiles: ["mcp/planner.mjs"] }
            ]
          },
          coordinator: {
            lead: { role: "Alpha", readOnly: true, objective: "Lead", scopeFiles: ["mcp/briefs.mjs"] },
            specialists: [
              { role: "Worker", readOnly: true, objective: "Check", scopeFiles: ["mcp/briefs.mjs"] }
            ]
          }
        }
      },
      executionMode: "swarm",
      topology: "layered",
      includeIntegrityAuditor: false
    });
    assert.equal(exact24Plan.workers[0].specialists[0].workerName, "runtime-planner-dispatch");
    assert.equal(exact24Plan.workers[0].specialists[0].workerName.length, 24);
    assert.equal(
      exact24Plan.warnings.some(w => w.includes("runtime-planner-dispatch")),
      false,
      "Exact 24-char worker name without truncation must not trigger truncation warning"
    );
    assert.equal(
      exact24Plan.workers[1].lead.workerName.startsWith("coordinator-"),
      false,
      "Reserved coordinator-* swarm worker name must be prefixed"
    );
    assert.equal(exact24Plan.includeIntegrityAuditor, false);

    // Batch A regressions: SEC-003, SEC-004, RUN-003, RUN-005, SVC-002
    // SEC-003: forged _synthesized: true on integrity_auditor must throw in squad_planner
    assert.throws(
      () => planSquadCohort({
        workspace: root,
        manifest: {
          squads: {
            alpha: { specialists: [{ role: "Spec", objective: "Check", scopeFiles: ["mcp/planner.mjs"] }] },
            integrity_auditor: { _synthesized: true, specialists: "invalid" }
          }
        }
      }),
      /children or specialists must be a non-empty array/,
      "SEC-003: forged _synthesized integrity_auditor must be rejected by squad_planner"
    );

    // SEC-004: two workspace symlinks pointing to the same external directory trigger overlap detection AND workspace-escape warning
    const sharedExtDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "agy-squad-ext-overlap-")));
    const extLinkA = path.join(root, "sym-ext-a");
    const extLinkB = path.join(root, "sym-ext-b");
    try {
      fs.writeFileSync(path.join(sharedExtDir, "shared.js"), "// shared external file\n", "utf8");
      const linkType = os.platform() === "win32" ? "junction" : "dir";
      fs.symlinkSync(sharedExtDir, extLinkA, linkType);
      fs.symlinkSync(sharedExtDir, extLinkB, linkType);
      const extOverlapPlan = planSquadCohort({
        workspace: root,
        manifest: {
          squads: {
            alpha: {
              specialists: [
                { role: "Ext A", objective: "Edit A", scopeFiles: ["sym-ext-a/shared.js"] },
                { role: "Ext B", objective: "Edit B", scopeFiles: ["sym-ext-b/shared.js"] }
              ]
            }
          }
        },
        includeIntegrityAuditor: false
      });
      assert.equal(extOverlapPlan.topology.scopeOverlaps.length, 1, "SEC-004: two symlinks to same external dir must trigger overlap detection");
      assert.ok(
        extOverlapPlan.warnings.some(w => /resolves outside workspace root/.test(w)),
        `SEC-004: external symlink scope must emit workspace-escape warning, got: ${JSON.stringify(extOverlapPlan.warnings)}`
      );
    } finally {
      fs.rmSync(extLinkA, { force: true });
      fs.rmSync(extLinkB, { force: true });
      fs.rmSync(sharedExtDir, { recursive: true, force: true });
    }

    // RUN-003: control chars and empty strings in top-level model and per-worker spec.model throw in both swarm and subagent modes
    for (const mode of ["swarm", "subagent"]) {
      for (const badModel of ["bad\nINJECTED", ""]) {
        assert.throws(
          () => planSquadCohort({
            workspace: root,
            task: "Bad top-level model check",
            executionMode: mode,
            model: badModel,
            includeIntegrityAuditor: false
          }),
          /model must be a non-empty string without control characters/,
          `RUN-003: top-level model=${JSON.stringify(badModel)} must throw in ${mode} mode`
        );
        assert.throws(
          () => planSquadCohort({
            workspace: root,
            executionMode: mode,
            manifest: {
              squads: {
                alpha: {
                  specialists: [{ role: "Spec", objective: "Check", scopeFiles: ["mcp/planner.mjs"], model: badModel }]
                }
              }
            },
            includeIntegrityAuditor: false
          }),
          /Agent model must be a non-empty string without control characters/,
          `RUN-003: per-worker spec.model=${JSON.stringify(badModel)} must throw in ${mode} mode`
        );
      }
    }

    // RUN-005: non-string instructions on custom integrity_auditor specialist throws in squad_planner
    assert.throws(
      () => planSquadCohort({
        workspace: root,
        manifest: {
          squads: {
            alpha: { specialists: [{ role: "Spec", objective: "Check", scopeFiles: ["mcp/planner.mjs"] }] },
            integrity_auditor: {
              specialists: [{ role: "Bad Auditor", objective: "Audit", scopeFiles: ["."], instructions: { bad: 1 } }]
            }
          }
        }
      }),
      /invalid brief or payload fields/,
      "RUN-005: non-string instructions on custom integrity_auditor specialist must throw"
    );

    // SVC-002: explicit model: "inherit" with per-worker manifest model in swarm mode emits accurate caveat
    const inheritWithWorkerModel = planSquadCohort({
      workspace: root,
      executionMode: "swarm",
      model: "inherit",
      manifest: {
        squads: {
          alpha: {
            specialists: [{ role: "Spec", objective: "Check", scopeFiles: ["mcp/planner.mjs"], model: "gemini-3.8-flash-high" }]
          }
        }
      },
      includeIntegrityAuditor: false
    });
    assert.match(
      inheritWithWorkerModel.modelProvenance.caveat,
      /^Top-level 'inherit' passed, but worker\/lead specs pin explicit models/,
      `SVC-002: expected explicit inherit caveat, got: ${inheritWithWorkerModel.modelProvenance.caveat}`
    );

    // Batch B OPT-IO-08: sorted prefix sweep handles '-' (45) / '.' (46) < '/' (47) ordering and scales cleanly at W=32
    const asciiTrapOverlaps = findScopeOverlaps([
      { label: "w0", scopeFiles: ["src"], squadId: "s", roleType: "specialist" },
      { label: "w1", scopeFiles: ["src-extra"], squadId: "s", roleType: "specialist" },
      { label: "w2", scopeFiles: ["src.bak"], squadId: "s", roleType: "specialist" },
      { label: "w3", scopeFiles: ["src/a.js"], squadId: "s", roleType: "specialist" },
      { label: "w4", scopeFiles: ["src/a.js"], squadId: "s", roleType: "specialist" }
    ]);
    assert.deepEqual(
      asciiTrapOverlaps.map(o => `${o.workerA}|${o.workerB}|${o.pairs.join(",")}`),
      ["w0|w3|src <-> src/a.js", "w0|w4|src <-> src/a.js", "w3|w4|src/a.js <-> src/a.js"],
      "OPT-IO-08: sorted prefix sweep must not lose src <-> src/a.js across src-extra/src.bak"
    );
    const wideEntries = Array.from({ length: 32 }, (_, i) => ({
      label: `w-${i}`,
      scopeFiles: [`pkg-${i}/a.js`, `pkg-${i}/b.js`, `pkg-${i}/sub/c.js`],
      squadId: "wide",
      roleType: "specialist"
    }));
    wideEntries[31].scopeFiles.push("pkg-0/sub");
    const tSweep = performance.now();
    const wideOverlaps = findScopeOverlaps(wideEntries);
    const sweepMs = performance.now() - tSweep;
    assert.equal(wideOverlaps.length, 1);
    assert.equal(wideOverlaps[0].workerA, "w-0");
    assert.equal(wideOverlaps[0].workerB, "w-31");
    assert.deepEqual(wideOverlaps[0].pairs, ["pkg-0/sub/c.js <-> pkg-0/sub"]);
    assert.ok(sweepMs < 200, `OPT-IO-08: 32-worker prefix sweep took ${sweepMs.toFixed(1)} ms (>= 200 ms)`);

    // Stage 3 Regressions: ROI-001, S8-01, FIT-001, FIT-002, ROI-002, FIT-004
    // 1. S8-01 & FIT-004: self-diagnosis waves (6 -> 3 -> 3), swarmPane schema, and role-distinct <=24-char names
    assert.equal(selfDiagDecoupledPlan.waves.wave1.length, 6);
    assert.equal(selfDiagDecoupledPlan.waves.wave2.length, 3);
    assert.equal(selfDiagDecoupledPlan.waves.wave3.length, 3);
    for (const w of selfDiagDecoupledPlan.workers) {
      assert.equal(w.lead.wave, 2);
      assert.ok(w.lead.workerName.endsWith("-lead"), `FIT-004: expected -lead suffix on ${w.lead.workerName}`);
      assert.ok(w.lead.workerName.length <= 24);
      for (const [idx, sp] of w.specialists.entries()) {
        assert.equal(sp.wave, 1);
        assert.ok(sp.workerName.length <= 24);
        assert.equal(sp.readOnly, true, "FIT-001: readOnly must persist on emitted specialist entry");
        assert.match(sp.swarmAdd.brief, /Read-only mode: do NOT modify, create, or delete files outside <Report slot>\./);
        assert.match(sp.swarmAdd.brief, /1 post_message <= 500 UTF-8 bytes \(@coordinator\):/);
        assert.match(sp.swarmAdd.brief, /git grep -n/);
        if (sp.workerName.length === 24) {
          assert.ok(sp.workerName.endsWith(`-s${idx + 1}`) || !selfDiagDecoupledPlan.warnings.some(x => x.includes(sp.workerName)));
        }
      }
      assert.equal(w.readOnly, true);
    }
    for (const a of selfDiagDecoupledPlan.integrityAuditPlan) {
      assert.equal(a.wave, 3);
      assert.ok(a.workerName.startsWith("audit-"), `FIT-004: expected audit- prefix on ${a.workerName}`);
      assert.ok(a.workerName.length <= 24);
    }
    assert.ok(selfDiagDecoupledPlan.swarmPane && typeof selfDiagDecoupledPlan.swarmPane.goal?.title === "string");
    assert.ok(selfDiagDecoupledPlan.swarmPane.threads.length === 3);
    assert.equal(Object.keys(selfDiagDecoupledPlan.swarmPane.tasks).length, 12);

    // Custom workerPrefix & single-squad inline task prefix omission
    const customPrefixPlan = planSquadCohort({
      manifest: {
        squads: {
          very_long_architecture_review_squad: {
            workerPrefix: "arch",
            lead: { role: "Lead", objective: "Synthesize", scopeFiles: ["mcp/planner.mjs"], readOnly: true },
            specialists: [{ role: "Deep Reviewer Extra Words", objective: "Audit", scopeFiles: ["mcp/planner.mjs"], readOnly: true }]
          }
        }
      }
    }, root);
    assert.equal(customPrefixPlan.workers[0].lead.workerName, "arch-lead");
    assert.ok(customPrefixPlan.workers[0].specialists[0].workerName.startsWith("arch-"));
    assert.ok(customPrefixPlan.workers[0].specialists[0].workerName.endsWith("-s1"));
    assert.equal(customPrefixPlan.integrityAuditPlan[0].workerName, "audit-arch");

    const singleInlineNamesPlan = planSquadCohort({
      task: "Inline naming check",
      roles: ["Security", "Perf"],
      readOnly: true
    }, root);
    assert.deepEqual(
      singleInlineNamesPlan.workers[0].specialists.map(s => s.workerName),
      ["security", "perf"],
      "FIT-004: single-squad inline task must omit redundant task-squad- prefix"
    );
    assert.equal(singleInlineNamesPlan.integrityAuditPlan[0].workerName, "audit-task");

    // 2. FIT-002: CLI plan --out / --replace / --compact & MCP outPath / compact (< 2 KB receipt)
    const cliPlanOut = runCli([
      "plan",
      "--mode", "swarm",
      "--read-only",
      "--scope", "src",
      "--role", "Sec",
      "--out", "scratch/cli-plan.json",
      "Compact plan output check"
    ]);
    assert.equal(cliPlanOut.status, 0, cliPlanOut.stderr);
    assert.ok(Buffer.byteLength(cliPlanOut.stdout, "utf8") < 2048, "FIT-002: plan --out stdout must stay < 2 KB");
    const cliPlanReceipt = JSON.parse(cliPlanOut.stdout);
    assert.equal(cliPlanReceipt.ok, true);
    assert.equal(cliPlanReceipt.path, "scratch/cli-plan.json");
    assert.ok(Array.isArray(cliPlanReceipt.waves.wave1));
    assert.ok(fs.existsSync(path.join(root, "scratch/cli-plan.json")));
    const cliPlanNoReplace = runCli(["plan", "--out", "scratch/cli-plan.json", "Collision check"]);
    assert.notEqual(cliPlanNoReplace.status, 0, "FIT-002: plan --out without --replace must fail closed on existing file");
    const cliPlanWithReplace = runCli(["plan", "--out", "scratch/cli-plan.json", "--replace", "Collision check"]);
    assert.equal(cliPlanWithReplace.status, 0, cliPlanWithReplace.stderr);
    const cliPlanCompactOnly = runCli(["plan", "--compact", "Compact stdout check"]);
    assert.equal(cliPlanCompactOnly.status, 0, cliPlanCompactOnly.stderr);
    assert.equal(JSON.parse(cliPlanCompactOnly.stdout).ok, true);

    const mcpOutRes = handleSquadPlanner({
      task: "MCP file-backed plan",
      readOnly: true,
      outPath: "scratch/mcp-plan.json"
    }, root);
    assert.equal(mcpOutRes.isError, undefined);
    assert.ok(Buffer.byteLength(mcpOutRes.content[0].text, "utf8") < 2048);
    const mcpReceipt = JSON.parse(mcpOutRes.content[0].text);
    assert.equal(mcpReceipt.ok, true);
    assert.equal(mcpReceipt.path, "scratch/mcp-plan.json");
    const mcpSavedPlan = JSON.parse(fs.readFileSync(path.join(root, "scratch/mcp-plan.json"), "utf8"));
    assert.equal(mcpSavedPlan.path, "scratch/mcp-plan.json");
    assert.equal(handleSquadPlanner({ task: "Escape", outPath: "../outside.json" }, root).isError, true);

    // Stage 2 verificationPipeline omits --digest on includeIntegrityAuditor: false and omits --from-scope on '.'
    const noAuditWildcardPlan = planSquadCohort({
      task: "Wildcard unaudited check",
      scopeFiles: ["."],
      includeIntegrityAuditor: false
    }, root);
    assert.equal(noAuditWildcardPlan.verificationPipeline.some(s => /--digest/.test(s)), false);
    assert.equal(noAuditWildcardPlan.verificationPipeline.some(s => /--from-scope/.test(s)), false);

    // 3. ROI-002: readerSiblingOverlaps 25% threshold & Large files (>750L or >42KiB) slice hints
    const roiDir = path.join(root, "roi002");
    fs.mkdirSync(roiDir, { recursive: true });
    for (let i = 1; i <= 5; i++) fs.writeFileSync(path.join(roiDir, `f${i}.js`), `// file ${i}\n`, "utf8");
    const bigLines = Array.from({ length: 805 }, (_, i) => `const line_${i} = ${i};`).join("\n") + "\n";
    fs.writeFileSync(path.join(roiDir, "big.js"), bigLines, "utf8");

    // 1 shared file out of 5 each = 20% (<= 25%): 0 readerSiblingOverlaps
    const lowOverlapReaders = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            specialists: [
              { role: "R1", objective: "Read 1", scopeFiles: ["roi002/f1.js", "roi002/f2.js", "roi002/f3.js", "roi002/f4.js", "roi002/big.js"], readOnly: true },
              { role: "R2", objective: "Read 2", scopeFiles: ["roi002/f1.js", "mcp/briefs.mjs", "mcp/dispatch.mjs", "mcp/index.js", "mcp/verdicts.mjs"], readOnly: true }
            ]
          }
        }
      },
      includeIntegrityAuditor: false
    }, root);
    // Note: f1.js is explicitly duplicated in scopeFiles ("roi002/f1.js"), which counts as duplicate path entry; test directory vs file 20% ratio without duplicate literal path:
    fs.mkdirSync(path.join(roiDir, "sub"), { recursive: true });
    fs.writeFileSync(path.join(roiDir, "sub", "shared.js"), "// shared\n", "utf8");
    const subRatioPlan = planSquadCohort({
      manifest: {
        squads: {
          alpha: {
            specialists: [
              { role: "R1", objective: "Read dir", scopeFiles: ["roi002"], readOnly: true },
              { role: "R2", objective: "Read 1 sub + 4 other", scopeFiles: ["roi002/sub/shared.js", "roi002/o1.js", "roi002/o2.js", "roi002/o3.js", "roi002/o4.js"].map((p, idx) => {
                if (idx > 0) {
                  const extDir = path.join(root, "roi002-other");
                  fs.mkdirSync(extDir, { recursive: true });
                  const rel = `roi002-other/o${idx}.js`;
                  fs.writeFileSync(path.join(root, rel), "// other\n", "utf8");
                  return rel;
                }
                return p;
              }), readOnly: true }
            ]
          }
        }
      },
      includeIntegrityAuditor: false
    }, root);
    assert.equal(subRatioPlan.topology.readerSiblingOverlaps.length, 0, "ROI-002: <=25% expanded reader overlap without duplicate path entry must not warn");
    assert.equal(lowOverlapReaders.topology.readerSiblingOverlaps.length, 1, "ROI-002: duplicate literal path entry must trigger readerSiblingOverlaps");
    assert.match(
      lowOverlapReaders.workers[0].specialists[0].swarmAdd.brief,
      /Large files \(slice <=600L, <45KiB\): roi002\/big\.js \(805L\//,
      "ROI-002: files >750L must emit compact slice hint"
    );

    // Stage 3b Regressions: ROI-009, FIT-009/ROI-010, FLOW-012, ROI-011
    for (const a of selfDiagDecoupledPlan.integrityAuditPlan) {
      assert.match(a.swarmAdd.brief, /agy-squad digest --workspace /, "ROI-009: compiled auditor brief must wire digest");
      assert.doesNotMatch(a.swarmAdd.brief, /audit-check|--coord-id/, "Closed-world scope: auditor brief must omit audit-check and --coord-id");
      assert.doesNotMatch(a.swarmAdd.brief, /--tool\b|--errors\b/, "ROI-009: auditor brief must not emit invalid --tool/--errors flags");
    }
    assert.equal(
      selfDiagDecoupledPlan.verificationPipeline.some(step => /\bagy-squad verdict\b/.test(step)),
      false,
      "FLOW-012: verificationPipeline must omit redundant standalone verdict --integrity commands"
    );
    const s2SelfDiagBrief = selfDiagDecoupledPlan.workers[1].specialists[1].swarmAdd.brief;
    assert.match(s2SelfDiagBrief, /scripts\/install-register\.mjs \(\d+L\/\d+KiB\)/, "ROI-011: MAX_LARGE_FILE_HINTS=10 must annotate all 8 oversized files without clipping install-register.mjs");
    assert.doesNotMatch(s2SelfDiagBrief, /\+\d+ more/, "ROI-011: runtime-diag-governan-s2 must have 0 '+N more' hint truncation");

    // FIT-009 / ROI-010: self-diag-plan.json < 40 KB (< 45 KiB), compact summary includes swarmPane + waveFiles, sidecars <= 13 KB, and --emit-wave / --swarm-pane-out work
    const selfDiagOutRel = "scratch/s3b-self-diag.json";
    const selfDiagPaneRel = "scratch/s3b-pane.json";
    const selfDiagSaved = planSquadCohort(
      {
        manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
        reportRoot: "scratch/custom-root",
        outPath: selfDiagOutRel,
        swarmPaneOutPath: selfDiagPaneRel,
        replace: true
      },
      repoRoot
    );
    try {
      const savedPlanBytes = fs.statSync(path.join(repoRoot, selfDiagOutRel)).size;
      const savedW1Bytes = fs.statSync(path.join(repoRoot, "scratch/s3b-self-diag.wave1.json")).size;
      const savedW2Bytes = fs.statSync(path.join(repoRoot, "scratch/s3b-self-diag.wave2.json")).size;
      const savedPaneObj = JSON.parse(fs.readFileSync(path.join(repoRoot, selfDiagPaneRel), "utf8"));
      assert.ok(savedPlanBytes < 40_000, `FIT-009: self-diag-plan.json must stay < 40,000 B, got ${savedPlanBytes} B`);
      assert.ok(savedW1Bytes < 13_000, `FIT-009: .wave1.json must stay < 13,000 B, got ${savedW1Bytes} B`);
      assert.ok(savedW2Bytes < 13_000, `FIT-009: .wave2.json must stay < 13,000 B, got ${savedW2Bytes} B`);
      assert.equal(savedPaneObj.threads.length, 3);
      const compactSummary = JSON.parse(
        handleSquadPlanner(
          {
            manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
            outPath: selfDiagOutRel,
            replace: true
          },
          repoRoot
        ).content[0].text
      );
      assert.ok(compactSummary.swarmPane && compactSummary.swarmPane.threads.length === 3, "FIT-009: buildCompactPlanSummary must include swarmPane");
      assert.deepEqual(compactSummary.waveFiles, {
        wave1: "scratch/s3b-self-diag.wave1.json",
        wave2: "scratch/s3b-self-diag.wave2.json"
      });
      assert.ok(Buffer.byteLength(JSON.stringify(compactSummary, null, 2), "utf8") < 8000);
      assert.equal(selfDiagSaved.swarmPanePath, selfDiagPaneRel);

      const mcpWave1 = JSON.parse(
        handleSquadPlanner(
          {
            manifestPath: ".agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json",
            emitWave: 1
          },
          repoRoot
        ).content[0].text
      );
      assert.equal(mcpWave1.wave, 1);
      assert.equal(mcpWave1.swarmAdd.length, 6);
      assert.equal(mcpWave1.swarmAdd[0].action, "add");
    } finally {
      for (const rel of [selfDiagOutRel, "scratch/s3b-self-diag.wave1.json", "scratch/s3b-self-diag.wave2.json", selfDiagPaneRel]) {
        fs.rmSync(path.join(repoRoot, rel), { force: true });
      }
    }
    const cliEmitW2 = runCli(["plan", "--mode", "swarm", "--scope", "src", "--role", "A", "--emit-wave", "1", "Wave slice CLI test"]);
    assert.equal(cliEmitW2.status, 0, cliEmitW2.stderr);
    const cliEmitW2Obj = JSON.parse(cliEmitW2.stdout);
    assert.equal(cliEmitW2Obj.wave, 1);
    assert.equal(cliEmitW2Obj.swarmAdd.length, 1);
    assert.equal(handleSquadPlanner({ task: "Bad pane escape", swarmPaneOutPath: "/tmp/outside-pane.json" }, root).isError, true);

    // RUN-02: swarmPaneOutPath supports symlinked ~/.gemini root (via both logical and canonical paths) while rejecting symlinks beneath ~/.gemini
    const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), "agy-pane-home-"));
    const realDotfilesGemini = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "agy-pane-dotfiles-")));
    const prevTestHome = process.env.AGY_TEST_HOME_DIR;
    try {
      fs.symlinkSync(realDotfilesGemini, path.join(fakeHome, ".gemini"));
      process.env.AGY_TEST_HOME_DIR = fakeHome;
      const logicalBrainPane = path.join(
        fakeHome,
        ".gemini/antigravity/brain/11111111-2222-3333-4444-555555555555/.system_generated/swarm/plan.json"
      );
      const realBrainPane = path.join(
        realDotfilesGemini,
        "antigravity/brain/22222222-3333-4444-5555-666666666666/.system_generated/swarm/plan.json"
      );
      const paneViaLogical = planSquadCohort(
        { task: "Symlinked gemini logical", readOnly: true, swarmPaneOutPath: logicalBrainPane },
        root
      );
      assert.ok(fs.existsSync(logicalBrainPane), "RUN-02: logical ~/.gemini symlink path must write swarmPane");
      assert.deepEqual(JSON.parse(fs.readFileSync(logicalBrainPane, "utf8")).goal, paneViaLogical.swarmPane.goal);

      planSquadCohort(
        { task: "Symlinked gemini canonical", readOnly: true, swarmPaneOutPath: realBrainPane },
        root
      );
      assert.ok(fs.existsSync(realBrainPane), "RUN-02: canonical ~/.gemini realpath must write swarmPane");

      const danglingPane = path.join(realDotfilesGemini, "antigravity/brain/33333333-3333-3333-3333-333333333333/.system_generated/swarm/plan.json");
      fs.mkdirSync(path.dirname(danglingPane), { recursive: true });
      fs.symlinkSync(path.join(path.dirname(danglingPane), "missing.json"), danglingPane);
      assert.equal(handleSquadPlanner({ task: "Dangling pane", swarmPaneOutPath: danglingPane, replace: true }, root).isError, true);

      // Symlinked directory BENEATH ~/.gemini must still be rejected
      const evilTarget = fs.mkdtempSync(path.join(os.tmpdir(), "agy-pane-evil-"));
      try {
        const subBrainParent = path.join(realDotfilesGemini, "antigravity/brain");
        fs.symlinkSync(evilTarget, path.join(subBrainParent, "evil-session"));
        const evilPanePath = path.join(fakeHome, ".gemini/antigravity/brain/evil-session/.system_generated/swarm/plan.json");
        assert.equal(
          handleSquadPlanner({ task: "Nested symlink escape", readOnly: true, swarmPaneOutPath: evilPanePath }, root).isError,
          true,
          "RUN-02: symlinked directory beneath ~/.gemini must fail closed"
        );
      } finally {
        fs.rmSync(evilTarget, { recursive: true, force: true });
      }
    } finally {
      if (prevTestHome === undefined) delete process.env.AGY_TEST_HOME_DIR;
      else process.env.AGY_TEST_HOME_DIR = prevTestHome;
      fs.rmSync(fakeHome, { recursive: true, force: true });
      fs.rmSync(realDotfilesGemini, { recursive: true, force: true });
    }

    // Runtime schema bounds and output planning fail before any file is published.
    for (const [key, value] of [
      ["scopeFiles", Array(257).fill("src")], ["scopeFiles", ["x".repeat(513)]],
      ["roles", Array(65).fill("Reader")], ["roles", ["x".repeat(161)]],
      ["knownModels", Array(129).fill("model")], ["knownModels", ["x".repeat(161)]],
      ["occupiedWorkerNames", Array(257).fill("worker")], ["occupiedWorkerNames", ["x".repeat(65)]],
      ["boardSeqs", Array(257).fill(1)], ["reportRoot", "x".repeat(257)],
      ["outPath", "x".repeat(513)], ["swarmPaneOutPath", "x".repeat(513)],
      ["roleScopes", Object.fromEntries(Array.from({ length: 65 }, (_, i) => [`role${i}`, ["src"]]))],
      ["roleScopes", { Reader: Array(257).fill("src") }], ["roleScopes", { Reader: ["x".repeat(513)] }]
    ]) assert.throws(() => planSquadCohort({ task: "Bounded options", [key]: value }, root), /schema bounds/, key);
    const layeredManifest = { squads: { layered: { lead: { role: "Lead", objective: "Review", scopeFiles: ["src"] }, specialists: [{ role: "Reader", objective: "Review", scopeFiles: ["src"], readOnly: true }] } } };
    const writableLead = planSquadCohort({ manifest: layeredManifest }, root);
    assert.notEqual(writableLead.workers[0].readOnly, true);
    const threadPlan = planSquadCohort({ manifest: { squads: {
      "a_b": { specialists: [{ role: "A", objective: "Review", scopeFiles: ["src"], readOnly: true }] },
      "a-b": { specialists: [{ role: "B", objective: "Review", scopeFiles: ["src"], readOnly: true }] }
    } } }, root);
    assert.equal(new Set(threadPlan.swarmPane.threads.map(t => t.id)).size, 2);
    for (const existing of ["atomic.wave1.json", "atomic.wave2.json", "pane.json"]) {
      const out = `scratch/${existing}`;
      fs.mkdirSync(path.join(root, "scratch"), { recursive: true });
      fs.writeFileSync(path.join(root, out), "existing\n");
      assert.throws(() => planSquadCohort({ task: "Atomic outputs", outPath: "scratch/atomic.json", swarmPaneOutPath: "scratch/pane.json" }, root), /already exists/);
      assert.equal(fs.existsSync(path.join(root, "scratch/atomic.json")), false);
      fs.unlinkSync(path.join(root, out));
    }
    const layeredPath = "scratch/layered-hardening.json";
    fs.writeFileSync(path.join(root, layeredPath), JSON.stringify(layeredManifest));
    for (const wave of [2, 3]) {
      const result = runCli(["plan", "--manifest", layeredPath, "--emit-wave", String(wave)]);
      assert.equal(result.status, 0, result.stderr);
      const parsed = JSON.parse(result.stdout);
      assert.equal(parsed.wave, wave);
      assert.equal(parsed.swarmAdd.length, 1);
    }
    const outside = fs.realpathSync.native(fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), "agy-hint-outside-")));
    try {
      fs.writeFileSync(path.join(outside, "secret.js"), "private\n".repeat(900));
      const link = path.join(root, "hint-escape");
      fs.symlinkSync(outside, link, process.platform === "win32" ? "junction" : "dir");
      const escapedHint = planSquadCohort({ task: "Safe hints", scopeFiles: ["hint-escape/secret.js"] }, root);
      assert.doesNotMatch(escapedHint.workers[0].specialists[0].swarmAdd.brief, /Large files|secret.js \(900L/);
    } finally { fs.rmSync(outside, { recursive: true, force: true }); }
    const hugeHintFile = path.join(root, "huge-hint.txt");
    try {
      fs.writeFileSync(hugeHintFile, Buffer.alloc(4 * 1024 * 1024 + 1024, 0x61));
      const hugePlan = planSquadCohort({ task: "Huge hint", scopeFiles: ["huge-hint.txt"] }, root);
      assert.match(hugePlan.workers[0].specialists[0].swarmAdd.brief, /Large files \(slice <=600L, <45KiB\): huge-hint\.txt \(4097KiB\)/);
    } finally { fs.rmSync(hugeHintFile, { force: true }); }
    fs.mkdirSync(path.join(root, "scratch/atomic-dir.wave1.json"), { recursive: true });
    fs.writeFileSync(path.join(root, "scratch/atomic-dir.json"), "OLD");
    try {
      assert.throws(() => planSquadCohort({ task: "Atomic replace", outPath: "scratch/atomic-dir.json", replace: true }, root), /Expected a regular file/);
      assert.equal(fs.readFileSync(path.join(root, "scratch/atomic-dir.json"), "utf8"), "OLD");
    } finally {
      fs.rmSync(path.join(root, "scratch/atomic-dir.wave1.json"), { recursive: true, force: true });
      fs.rmSync(path.join(root, "scratch/atomic-dir.json"), { force: true });
    }

    // ASQ-DEV-F2: swarmPaneOutPath must reject collisions with outPath and wave1/wave2 sidecars even when replace: true
    {
      fs.mkdirSync(path.join(root, "scratch"), { recursive: true });
      for (const rel of ["scratch/collide.json", "scratch/collide.wave1.json", "scratch/collide.wave2.json"]) {
        fs.writeFileSync(path.join(root, rel), "SENTINEL\n");
      }
      try {
        for (const collidingPane of ["scratch/collide.json", "./scratch/collide.json", "scratch/collide.wave1.json", "scratch/collide.wave2.json"]) {
          assert.throws(
            () => planSquadCohort({ task: "Pane collision", outPath: "scratch/collide.json", swarmPaneOutPath: collidingPane, replace: true }, root),
            /collides with|cannot equal/i,
            `swarmPaneOutPath '${collidingPane}' must fail preflight collision check`
          );
          assert.equal(fs.readFileSync(path.join(root, "scratch/collide.json"), "utf8"), "SENTINEL\n");
          assert.equal(fs.readFileSync(path.join(root, "scratch/collide.wave1.json"), "utf8"), "SENTINEL\n");
          assert.equal(fs.readFileSync(path.join(root, "scratch/collide.wave2.json"), "utf8"), "SENTINEL\n");
        }
      } finally {
        for (const rel of ["scratch/collide.json", "scratch/collide.wave1.json", "scratch/collide.wave2.json"]) {
          fs.rmSync(path.join(root, rel), { force: true });
        }
      }
    }

    // ASQ-DEV-F4 & ASQ-ADJ-F1: POSIX & Windows PowerShell argument quoting and placeholder safety
    {
      const spacedRoot = path.join(root, "ws $HOME space");
      fs.mkdirSync(path.join(spacedRoot, "src"), { recursive: true });
      fs.writeFileSync(path.join(spacedRoot, "src/index.js"), "export const v = 1;\n");
      try {
        const spacedPlan = planSquadCohort({
          task: "Check quoting",
          scopeFiles: ["src/index.js"],
          readOnly: true,
          executionMode: "subagent",
          readOnlySubagent: true,
          outPath: "scratch/my plan.json",
          reportRoot: "scratch/my reports/agy-squad"
        }, spacedRoot);
        const execSteps = spacedPlan.verificationPipeline.filter(s => !s.startsWith("#"));
        assert.ok(execSteps.length >= 3);
        for (const step of execSteps) {
          assert.ok(!step.includes('"' + spacedPlan.workspace), `wsCliArg must not use double-quoted $ expansion: ${step}`);
          assert.ok(step.includes(`'${spacedPlan.workspace}'`), `wsCliArg must POSIX single-quote spaced/$ workspace: ${step}`);
          if (step.includes("--plan ")) {
            assert.ok(step.includes("'scratch/my plan.json'"), `planCliRef with spaces must be single-quoted: ${step}`);
          }
          if (step.startsWith("agy-squad finalize ")) {
            assert.ok(step.includes("'scratch/my reports/agy-squad/squad-task_squad/record.json'"), `spaced recordSlot must be single-quoted: ${step}`);
          }
          assert.ok(!/(?:^|\s)<[^'\s]+>/.test(step), `Unquoted <placeholder> redirection token prohibited: ${step}`);
          assert.ok(!/(?:^|\s)\[--/.test(step), `Unquoted [--flag] metasyntax prohibited in executable steps: ${step}`);
        }
        const auditPrompt = spacedPlan.integrityAuditPlan[0].Subagent.Prompt;
        assert.match(auditPrompt, /Run `agy-squad digest --workspace '/);

        const { shellQuote } = await import("../mcp/handoffs.mjs");
        assert.equal(typeof shellQuote, "function");
        assert.equal(shellQuote(""), "''");
        assert.equal(shellQuote("scratch/plan.json"), "scratch/plan.json");
        assert.equal(shellQuote("<handoffs.json>"), "'<handoffs.json>'");
        assert.equal(shellQuote("worker=<worker-uuid>"), "'worker=<worker-uuid>'");

        // POSIX sh round-trip verification (Linux/macOS, plus Git Bash sh if available)
        if (process.platform !== "win32") {
          const probeDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-sh-rt-"));
          try {
            const samples = [
              "",
              "scratch/my plan.json",
              "path with 'apostrophe' inside",
              "$HOME $(id) `uname`",
              "C:\\Users\\dev\\my repo\\plan.json",
              "<handoffs.json>",
              "worker=<worker-uuid>",
              "semi;colon|pipe&amp"
            ];
            const quotedArgs = samples.map(s => shellQuote(s)).join(" ");
            const shCmd = `${shellQuote(process.execPath)} -e 'process.stdout.write(JSON.stringify(process.argv.slice(1)))' -- ${quotedArgs}`;
            const shRes = spawnSync("sh", ["-c", shCmd], { cwd: probeDir, encoding: "utf8" });
            assert.equal(shRes.status, 0, shRes.stderr);
            assert.deepEqual(JSON.parse(shRes.stdout), samples);
            assert.deepEqual(fs.readdirSync(probeDir), [], "Quoted <placeholder> must not create files via redirection");
          } finally {
            fs.rmSync(probeDir, { recursive: true, force: true });
          }
        }

        // Windows PowerShell round-trip verification (mandatory on win32; opportunistic when pwsh exists elsewhere)
        const psBin = process.platform === "win32" ? "powershell.exe" : "pwsh";
        const psProbe = spawnSync(psBin, ["-NoProfile", "-NonInteractive", "-Command", "$PSVersionTable.PSVersion.Major"], { encoding: "utf8" });
        if (process.platform === "win32") {
          assert.equal(psProbe.status, 0, `Windows CI must execute PowerShell quoting check: ${psProbe.stderr}`);
        }
        if (psProbe.status === 0) {
          const psDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-ps-rt-"));
          try {
            const winSamples = [
              "scratch/my plan.json",
              "C:\\Users\\dev\\my repo\\plan.json",
              "$env:USERNAME $(Get-Location)",
              "<handoffs.json>",
              "worker=<worker-uuid>"
            ];
            const psArgs = winSamples.map(s => shellQuote(s)).join(" ");
            const psCmd = `& ${shellQuote(process.execPath)} -e 'process.stdout.write(JSON.stringify(process.argv.slice(1)))' -- ${psArgs}`;
            const psRes = spawnSync(psBin, ["-NoProfile", "-NonInteractive", "-Command", psCmd], { cwd: psDir, encoding: "utf8" });
            assert.equal(psRes.status, 0, psRes.stderr);
            assert.deepEqual(JSON.parse(psRes.stdout), winSamples);
            assert.deepEqual(fs.readdirSync(psDir), []);
          } finally {
            fs.rmSync(psDir, { recursive: true, force: true });
          }
        }

        // ASQ-R2-B1: Bound Wave-3 auditor brief single-quoting across spaced reportRoot, spaced custom record/audit slots, and sequential-rewrite safety
        const { buildBoundAuditSwarmAdds, buildBundleRecordInit } = await import("../mcp/handoffs.mjs");
        for (const reportRootOpt of ["scratch/my reports/agy-squad", "scratch/agy-squad"]) {
          const swarmSpacedPlan = planSquadCohort({
            task: "Check bound audit quoting",
            scopeFiles: ["src/index.js"],
            readOnly: true,
            executionMode: "swarm",
            reportRoot: reportRootOpt
          }, spacedRoot);
          const leadRel = swarmSpacedPlan.workers[0].synthesisSlot;
          const specRel = swarmSpacedPlan.workers[0].specialists[0].reportSlot;
          fs.mkdirSync(path.join(spacedRoot, path.dirname(leadRel)), { recursive: true });
          fs.mkdirSync(path.join(spacedRoot, path.dirname(specRel)), { recursive: true });
          fs.writeFileSync(path.join(spacedRoot, leadRel), "Content Verdict: PASS\n");
          fs.writeFileSync(path.join(spacedRoot, specRel), "src/index.js:1 ok\n");

          for (const customRecRel of [
            "scratch/records/my run.json",
            "scratch/records/run $& <rel-slot> 1.json",
            ...(process.platform !== "win32" ? ["scratch/records/o'hare run.json"] : [])
          ]) {
            const customAuditRel = "scratch/custom audit/squad-integrity_auditor/specialist-1/report.md";
            const recInit = buildBundleRecordInit(spacedRoot, {
              plan: swarmSpacedPlan,
              files: ["src/index.js"],
              recordPath: customRecRel,
              handoffs: [{ sender: swarmSpacedPlan.workers[0].specialists[0].workerName, message: `READY ${specRel} - ok` }]
            });
            recInit.integrityAuditSlots = [customAuditRel];
            const bound = buildBoundAuditSwarmAdds(spacedRoot, swarmSpacedPlan, recInit, customRecRel, { evidenceDigest: "b".repeat(64) });
            assert.equal(bound.length, 1);
            const briefLines = bound[0].brief.split("\n");
            assert.ok(briefLines.includes(`- ${customRecRel}`), `Scope line must keep unquoted record path (${customRecRel}):\n${bound[0].brief}`);
            assert.ok(briefLines.includes(`Report slot: ${customAuditRel}`), `Report slot line must keep unquoted audit path:\n${bound[0].brief}`);
            const instrLine = briefLines.find(l => l.startsWith("Instructions: Run `agy-squad digest "));
            assert.ok(instrLine, `Missing bound Instructions line:\n${bound[0].brief}`);
            const backtickCmds = [...instrLine.matchAll(/`([^`]+)`/g)].map(m => m[1]);
            assert.equal(backtickCmds.length, 2);

            if (process.platform !== "win32") {
              for (const [cmdStr, expectedArgs] of [
                [backtickCmds[0], ["digest", "--workspace", swarmSpacedPlan.workspace, customRecRel]],
                [backtickCmds[1], ["verdict", "--workspace", swarmSpacedPlan.workspace, "--integrity", customAuditRel]]
              ]) {
                const echoCmd = cmdStr.replace(/^agy-squad\b/, `${shellQuote(process.execPath)} -e 'process.stdout.write(JSON.stringify(process.argv.slice(1)))' --`);
                const echoRes = spawnSync("sh", ["-c", echoCmd], { encoding: "utf8" });
                assert.equal(echoRes.status, 0, `sh failed on ${cmdStr}: ${echoRes.stderr}`);
                assert.deepEqual(JSON.parse(echoRes.stdout), expectedArgs, `ASQ-R2-B1 sh argv mismatch for ${cmdStr}`);
              }
            }
            if (psProbe.status === 0 && !customRecRel.includes("'")) {
              for (const [cmdStr, expectedArgs] of [
                [backtickCmds[0], ["digest", "--workspace", swarmSpacedPlan.workspace, customRecRel]],
                [backtickCmds[1], ["verdict", "--workspace", swarmSpacedPlan.workspace, "--integrity", customAuditRel]]
              ]) {
                const psEchoCmd = cmdStr.replace(/^agy-squad\b/, `& ${shellQuote(process.execPath)} -e 'process.stdout.write(JSON.stringify(process.argv.slice(1)))' --`);
                const psEchoRes = spawnSync(psBin, ["-NoProfile", "-NonInteractive", "-Command", psEchoCmd], { encoding: "utf8" });
                assert.equal(psEchoRes.status, 0, `PowerShell failed on ${cmdStr}: ${psEchoRes.stderr}`);
                assert.deepEqual(JSON.parse(psEchoRes.stdout), expectedArgs, `ASQ-R2-B1 PowerShell argv mismatch for ${cmdStr}`);
              }
            }
          }
        }

        // Explicit <rel-record> / <rel-slot> placeholder binding + literal custom instruction preservation + generated command binding
        const defaultRecSlot = "scratch/agy-squad/squad-main/record.json", defaultAuditSlot = "scratch/agy-squad/squad-integrity_auditor/specialist-1/report.md";
        const customManifestPath = path.join(spacedRoot, "custom-audit-manifest.json");
        const instr = `Keep '${defaultRecSlot}' and "${defaultAuditSlot}" literal; bind <rel-record> and "<rel-slot>". Check \`cp '${defaultRecSlot}'.bak <rel-record> "$(printf '%s' '<rel-record>')"\` ; \`cp "${defaultAuditSlot}". <rel-slot>\` ; \`jq --arg record <rel-record> 'select(.recordPath == $record and .base == "${defaultRecSlot}")' history.json\`.\nCompare against baseline:\n- ${defaultRecSlot}\nReport slot: ${defaultAuditSlot}`;
        fs.writeFileSync(customManifestPath, JSON.stringify({ squads: {
          main: { specialists: [{ role: "Reviewer", objective: "Review index", scopeFiles: ["src/index.js"], readOnly: true }] },
          integrity_auditor: { specialists: [{
            role: "Custom Auditor",
            objective: `Audit main squad\nScope:\n- ${defaultRecSlot}`,
            scopeFiles: ["src/index.js", defaultRecSlot],
            instructions: instr + "\nScope:\n- " + defaultRecSlot,
            expectedDeliverable: `Compare archived evidence:\nScope:\n- ${defaultRecSlot}`
          }] }
        } }));
        try {
          const customPlan = JSON.parse(JSON.stringify(planSquadCohort({ manifestPath: "custom-audit-manifest.json", executionMode: "swarm" }, spacedRoot)));
          const mainSpec = customPlan.workers[0].specialists[0].reportSlot;
          for (const [effRec, effAudit] of [
            ["scratch/new-record.json", "scratch/custom-audit/squad-integrity_auditor/specialist-1/report.md"],
            ["scratch/records/my new $& <rel-slot> record.json", "scratch/custom audit/$run/specialist-1/report.md"]
          ]) {
            const recCustom = buildBundleRecordInit(spacedRoot, { plan: customPlan, files: ["src/index.js"], recordPath: effRec, handoffs: [{ sender: customPlan.workers[0].specialists[0].workerName, message: `READY ${mainSpec} - ok` }] });
            recCustom.integrityAuditSlots = [effAudit];
            const boundBrief = buildBoundAuditSwarmAdds(spacedRoot, customPlan, recCustom, effRec, { evidenceDigest: "c".repeat(64) })[0].brief;
            assert.ok(boundBrief.includes(`Instructions: Keep '${defaultRecSlot}' and "${defaultAuditSlot}" literal; bind ${shellQuote(effRec)} and ${shellQuote(effAudit)}.`) && !boundBrief.includes("''"), boundBrief);
            const boundLines = boundBrief.split("\n");
            assert.ok(boundBrief.includes(`Compare against baseline:\n- ${defaultRecSlot}\nReport slot: ${defaultAuditSlot}\n`), boundBrief);
            assert.ok(boundBrief.includes(`Deliverable:\nCompare archived evidence:\nScope:\n- ${defaultRecSlot}\n`), boundBrief);
            assert.ok(boundBrief.includes(`Objective: Audit main squad\nScope:\n- ${defaultRecSlot}\nScope:`), boundBrief);
            assert.ok(boundBrief.includes(`Report slot: ${defaultAuditSlot}\nScope:\n- ${defaultRecSlot}\nTarget Squad:`), boundBrief);
            assert.ok(boundBrief.includes(`Scope:\n- src/index.js\n- ${effRec}\n`), boundBrief);
            assert.equal(boundLines[boundLines.findLastIndex(line => line.startsWith("Report slot: "))], `Report slot: ${effAudit}`);
            const cmds = [...boundBrief.matchAll(/`((?:cp|jq|agy-squad (?:digest|verdict))[^`]+)`/g)].map(m => m[1]);
            assert.equal(cmds.length, 5);
            if (process.platform !== "win32") {
              for (const [cmdStr, expectedArgs] of [[cmds[0], ["cp", `${defaultRecSlot}.bak`, effRec, effRec]], [cmds[1], ["cp", `${defaultAuditSlot}.`, effAudit]], [cmds[2], ["jq", "--arg", "record", effRec, `select(.recordPath == $record and .base == "${defaultRecSlot}")`, "history.json"]], [cmds[3], ["agy-squad", "digest", "--workspace", customPlan.workspace, effRec]], [cmds[4], ["agy-squad", "verdict", "--workspace", customPlan.workspace, "--integrity", effAudit]]]) {
                const echoRes = spawnSync("sh", ["-c", `${shellQuote(process.execPath)} -e 'process.stdout.write(JSON.stringify(process.argv.slice(2)))' -- argv0 ${cmdStr}`], { encoding: "utf8" });
                assert.equal(echoRes.status, 0, echoRes.stderr);
                assert.deepEqual(JSON.parse(echoRes.stdout), expectedArgs);
              }
            }
          }
          const legacy = structuredClone(customPlan);
          delete legacy.integrityAuditPlan[0].briefScope;
          const invalid = structuredClone(customPlan);
          invalid.integrityAuditPlan[0].briefScope.files[0] = "src/wrong-file.js";
          for (const plan of [legacy, invalid]) {
            const recordOut = "scratch/invalid-audit-binding.json";
            fs.writeFileSync(path.join(spacedRoot, "invalid-plan.json"), JSON.stringify(plan));
            const result = spawnSync(process.execPath, [
              cli, "bundle-init", "--plan", "invalid-plan.json", "--out", recordOut, "src/index.js"
            ], { cwd: spacedRoot, encoding: "utf8" });
            assert.equal(result.status, 1, result.stdout);
            assert.match(result.stderr, /regenerate.*plan/i);
            assert.equal(fs.existsSync(path.join(spacedRoot, recordOut)), false);
          }
          const escRec = "scratch/\\$run/squad-main/record.json";
          fs.writeFileSync(customManifestPath, JSON.stringify({ squads: {
            main: { specialists: [{ role: "Reviewer", objective: "Review index", scopeFiles: ["src/index.js"], readOnly: true }] },
            integrity_auditor: { specialists: [{ role: "Custom Auditor", objective: "Audit main squad", scopeFiles: ["src/index.js"], instructions: `Keep "${escRec}" literal; check \`agy-squad inspect <rel-record>\`.` }] }
          } }));
          const dollarPlan = planSquadCohort({ manifestPath: "custom-audit-manifest.json", executionMode: "swarm", reportRoot: "scratch/$run" }, spacedRoot);
          assert.ok(dollarPlan.integrityAuditPlan[0].swarmAdd.brief.includes("'scratch/$run/squad-main/record.json'"), "Unbound preview must keep concrete paths");
          const dollarSpec = dollarPlan.workers[0].specialists[0].reportSlot;
          fs.mkdirSync(path.join(spacedRoot, path.dirname(dollarSpec)), { recursive: true });
          fs.writeFileSync(path.join(spacedRoot, dollarSpec), "src/index.js:1 ok\n");
          const recDollar = buildBundleRecordInit(spacedRoot, { plan: dollarPlan, files: ["src/index.js"], recordPath: "scratch/out $dollar.json", handoffs: [{ sender: dollarPlan.workers[0].specialists[0].workerName, message: `READY ${dollarSpec} - ok` }] });
          recDollar.integrityAuditSlots = ["scratch/out $audit/report.md"];
          delete dollarPlan.integrityAuditPlan[0].briefScope;
          const dollarBrief = buildBoundAuditSwarmAdds(spacedRoot, dollarPlan, recDollar, "scratch/out $dollar.json", { evidenceDigest: "d".repeat(64) })[0].brief;
          assert.ok(dollarBrief.includes(`Instructions: Keep "${escRec}" literal;`) && !dollarBrief.includes("'scratch/$run/"), dollarBrief);
          if (process.platform !== "win32") {
            const dCmds = [...dollarBrief.matchAll(/`(agy-squad (?:inspect|digest|verdict)[^`]+)`/g)].map(m => m[1]);
            for (const [cmdStr, expectedArgs] of [[dCmds[0], ["agy-squad", "inspect", "scratch/out $dollar.json"]], [dCmds[1], ["agy-squad", "digest", "--workspace", dollarPlan.workspace, "scratch/out $dollar.json"]], [dCmds[2], ["agy-squad", "verdict", "--workspace", dollarPlan.workspace, "--integrity", "scratch/out $audit/report.md"]]]) {
              const echoRes = spawnSync("sh", ["-c", `${shellQuote(process.execPath)} -e 'process.stdout.write(JSON.stringify(process.argv.slice(2)))' -- argv0 ${cmdStr}`], { encoding: "utf8" });
              assert.deepEqual([echoRes.status, JSON.parse(echoRes.stdout)], [0, expectedArgs]);
            }
          }
        } finally {
          fs.rmSync(customManifestPath, { force: true });
        }
      } finally {
        fs.rmSync(spacedRoot, { recursive: true, force: true });
      }
    }

    console.log("✓ squad_planner model pinning, scope overlap checks, transcript-safe provenance scaffold, and CLI plan");
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
