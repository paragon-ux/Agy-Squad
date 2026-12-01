# Concepts and terminology

This guide defines the core terms used across Agy-Squad's CLI, MCP tools, skills, and verification workflow.

## Execution lifecycle

```mermaid
flowchart LR
  P["Parent Session (agy)"] -->|"1. squad_planner / dispatch_squad"| C["Compiled Stage (Lead, Specialists, or /swarm)"]
  C -->|"2. swarm add / invoke_subagent"| S["Specialists Write report.md Slots"]
  S -->|"3. <= 500B READY Receipt"| L["Lead / Parent + integrity_auditor Verify & Bundle SHA-256"]
  L -->|"4. finalize --prune & kill"| D["Verified Bundle (+ Optional docs/reviews/ Ledger)"]
```

### Role separation and dual-verdict gate

![Role separation and dual-verdict bundle gate](assets/role-and-verdict-gate.svg)

Agy-Squad splits content evaluation from execution-integrity auditing. The squad lead (or parent session) inspects cited source files and test runs to issue `Content Verdict: PASS`, `FAIL`, or `BLOCKED` on `lead/report.md`. Separately, an independent flat `integrity_auditor` inspects worker transcripts in one batch pass (reading `~/.gemini/antigravity*/brain/<id>/.system_generated/logs/transcript.jsonl` and matching `transcript_full.jsonl` lines directly when running standalone, or running batch `agy-context transcript` CLI calls such as `list --parent <id> --lineage`, `query --id <id> --summary`, `read --id <id> --last-turns 10`, or verifying a coordinator `export --parent <id> --sanitized --out scratch/...` index when optional `Agy-Context-Saver` `2.2.2+` is installed) to issue `Integrity Verdict: CLEAN` or `INTEGRITY VIOLATION`. `agy-squad bundle` (and `agy-squad finalize`) requires both verdicts before writing `lead/report.sources.json` (unless `--allow-unaudited` is explicitly passed). For the single canonical map of every role across all Agy-Squad skills, see [Roles, skill workflows, and runtime closure](roles-and-workflows.md).

## Core orchestration terms

### Parent session
The top-level Antigravity conversation (started via native `/swarm` or in **Antigravity Desktop (IDE)**; the legacy `agy-squad run` PTY launcher is retired). The parent session owns user approvals, invokes `squad_planner`, `dispatch_squad`, or native `swarm`, receives `<= 500` byte completion receipts, and makes the final acceptance decision.

### Shared swarm board and channel limits
Antigravity attaches one persistent board to each parent conversation (`board: "local"`). Every `swarm{action: "add"}` call, `post_message`, and retired (`killed: true`) member appends sequentially to that conversation's board history. Running multiple `/swarm` cohorts in the same chat accumulates all prior posts and retired workers in one UI payload, which slows down the Swarm UI pane on open.

- **Channels are host-gated, not user-configurable:** Antigravity's built-in `native_swarm` skill documents `swarm{action: "channel"}` conditionally (*"When the `swarm` tool offers the `channel` action..."*). When the host's `swarm` schema exposes only `status`, `models`, `add`, `model`, `kill`, and `title` (`post_message` accepts only `text`, and `read_board` has no `channel` filter), channels are disabled by the host runtime. Neither Antigravity settings nor Agy-Squad config can enable `channel` or `channels`.
- **Channels partition wakeups, not board databases:** Even on hosts that expose `channel`, `main` remains shared by all members, archived channel history stays readable, and retired workers remain in conversation history.
- **How to keep boards fast:** Start a fresh Antigravity conversation per major `/swarm` wave when you want a clean Swarm UI board (`#1`), or run repeated follow-up cohorts through `invoke_subagent` (`pr-review` / `self-diagnosis`), which does not append to the `/swarm` board. See [Stopping agents](stopping-agents.md) and [Runtime closure checklist and hook boundary](roles-and-workflows.md#3-runtime-closure-checklist-and-hook-boundary).

### Squad lead
An intermediate subagent compiled when `dispatch_squad` (`agy-squad dispatch`) runs with `squadId: "all_l1"` on a manifest defining one or more squads (or a `/swarm` lead in `Layered` mode). Each squad lead inspects its specialists' cited files, writes `scratch/agy-squad/.../lead/report.md` (`Content Verdict: PASS`, `FAIL`, or `BLOCKED`; bare `Verdict:` is accepted only as a legacy alias), pairs with an independent flat integrity auditor (`audit-<id>` on `/swarm`, `integrity_auditor` via slot; emits `Integrity Verdict: CLEAN` or `INTEGRITY VIOLATION`), and bundles SHA-256 digests via `agy-squad finalize` or `agy-squad bundle`.

### Specialist
A focused worker compiled for a single squad (`squadId: "<id>"`). Under `invoke_subagent`, `dispatch_squad` defaults `typeName` to `"self"` (rejecting `"research"`, `"browser"`, and `"image-generator"`) and enforces `Workspace: "inherit"` so it can inspect its assigned `scopeFiles` and write its evidence report to `scratch/agy-squad/.../specialist-<N>/report.md`. A read-only specialist can instead use the packaged `agy-squad-readonly` type in `subagent` mode. That worker returns the complete Markdown report (starting with `# Evidence Report`, with optional closing `#` hashes, in a standalone closing turn with zero tool calls) as its final chat response, and `agy-squad collect` materializes the response into the same report slot before verification. Under `/swarm`, `squad_planner` supports `workspaceIsolation` (`inherit`, `share`, or `branch`) while mapping worker report slots under `scratch/agy-squad/` (or custom `reportRoot`).

### Stage (`all_l1` vs. `<squadId>`)
A single compilation step returned by `dispatch_squad` (`agy-squad dispatch`) for `invoke_subagent` (in `squad_planner` / `agy-squad plan`, omit `squadId` to compile all squads; `all_l1` is not used in `squad_planner`):

- **Direct specialist stage (`squadId: "<id>"`):** Returns the `Subagents` array for that manifest squad.
- **Lead stage (`squadId: "all_l1"`):** Returns one lead subagent per squad defined in the manifest (`1` or more squads).

### Manifest
A JSON file inside the workspace that defines `squads`, each containing an optional `lead` and a required `specialists` array (`role`, `objective`, `scopeFiles`, and optional `instructions`, `expectedDeliverable`, or `model`). When no explicit manifest path is given, `dispatch_squad` searches in order for `task-01-manifest.json`, `swarm-manifest.json`, `.scratch/swarm-manifest.json`, and `suite-manifest.json`. See [Manifest and tool contract](tools.md).

### Report slot
The deterministic workspace-relative path assigned to each specialist (`scratch/agy-squad/.../specialist-<N>/report.md`) or lead (`scratch/agy-squad/.../lead/report.md`). Writing full evidence to report slots keeps large markdown payloads out of the parent conversation context.

### Pointer-Over-Wire receipt (`<= 500` UTF-8 bytes)
The single-line message a child sends back to its parent when it finishes (`send_message` for `invoke_subagent`, or `post_message` for `/swarm`). `mcp/handoffs.mjs` accepts spaced ASCII ` - ` or ` -- ` alongside ` — ` (`U+2014`):

- `READY <report-path> -- <concrete observation>` (or ` - ` / ` — `)
- `PARTIAL <report-path> -- <reason>` (or ` - ` / ` — `)
- `NO_REPORT -- <reason>` (or ` - ` / ` — `)

`mcp/handoffs.mjs` enforces the `500` UTF-8 byte ceiling and single-line format.

### Evidence bundle (`report.sources.json`)
A JSON archive written by `agy-squad bundle` (or `agy-squad finalize`) alongside `lead/report.md`. It records `schemaVersion: 2`, `auditPolicy` (`"required"` or `"unaudited-explicit"`), the SHA-256 digest and archived Markdown snapshot of `lead/report.md` and every `specialist-<N>/report.md`, `integrityAudits` (`path`, `sha256`, `evidenceDigest`, `verdict: "CLEAN"`, `targetSquad`), and every workspace file digest listed in `verifiedFiles`. Running `agy-squad verify` validates the persisted `auditPolicy`, checks archived Markdown verdicts and SHA-256 digests against the bundle and final workspace files, and verifies any loose reports that still remain on disk (allowing pruned loose reports to be absent).

## Companion and governance terms

### Reactive Wakeup
Antigravity's event-driven resumption mechanism: when a background task or subagent calls `send_message` (or finishes), or a `/swarm` worker posts an `@mention`, the parent agent wakes automatically without polling `manage_task(Action='status')` in a loop.

### RTK (`Rust Token Killer`) and optional `Agy-Context-Saver`
`RTK` (`>= 1.1.0`) is an optional command-line binary provisioned by optional `Agy-Context-Saver` (`2.2.2+` recommended); neither is required for standalone `Agy-Squad` runs. When `Agy-Context-Saver` `v2.2.2+` is installed, its single global `~/.gemini/config/hooks.json` hook (`hooks.json` inside the plugin is `{}`) runs a narrow high-ROI RTK pre-gate on noisy runners (test suites, linters, builds, `git status`/`push`/`pull`) while leaving `rg`, `grep`, `find`, `ls`, `wc`, `diff`, and `git diff` native and lossless, unblocks native `grep_search`/`find_by_name`/`list_dir` on workspaces, allows `<= 800`-line / `<= 45 KiB` `read_file` calls without bounds (`<= 800`-line slices on larger files), and keeps `<= 150`-line `read_file` or `rtk read` for `.system_generated/` step spillovers and completed task logs.

### Self-diagnosis (`/self-diagnosis`, repo-only)
Agy-Squad's repo-only maintainer harness diagnostic and optimization skill (`.agents/skills/self-diagnosis/SKILL.md`, excluded from end-user npm installs). It provides a zero-subagent local profiler (`diagnose.mjs`) and three targeted specialist cohorts that audit skills, runtime contracts, and token budgets inside an `Agy-Squad` source checkout under operator supervision.

### PR Review Standard `v1.5.0` (`/pr-review`)
Agy-Squad's review specification (`.agents/skills/pr-review/SKILL.md` and `.agents/skills/pr-review/references/pr-review-standard.md`). It requires commit and session provenance, architecture-before-runtime tracing, coverage across eleven categories (`ARCH`, `DOC`, `SKILL`, `MCP`, `RUN`, `SVC`, `DB`, `SCRIPT`, `TEST`, `DEP`, and `SEC` for security, trust boundaries, and vulnerabilities), and `1 ID = 1 Row` structured reports delivered in chat, an Antigravity artifact, or `docs/reviews/<slug>.md` when requested or already adopted in the repository.

### Day-one review (`/day-one-review`)
Agy-Squad's raw, unguided first-time-user launch-readiness skill (`.agents/skills/day-one-review/SKILL.md`). It runs without `/swarm` by default (using direct `invoke_subagent` or single-agent audits under `scratch/day-one-review/`), starts with an unanchored cold review under PR Review Standard `v1.5.0`, remediates findings with selective resume of interrupted subagents only, builds follow-up reviews cumulatively on the initial pass, and supports an explicit flat category-specialist + flat auditor `/swarm` opt-in for any target repository.
