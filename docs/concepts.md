# Concepts and terminology

Short definitions for the terms used across `Agy-Squad` skills, CLI commands, and reports.

## Execution lifecycle

```mermaid
flowchart LR
  P["Parent Session (agy)"] -->|"1. Plan"| C["Scoped Cohort (/swarm or subagents)"]
  C -->|"2. Execute"| S["Specialists Write report.md Slots"]
  S -->|"3. <= 500B Receipt"| L["Lead + Auditor Verify"]
  L -->|"4. Finalize & Kill"| D["SHA-256 Proof Bundle"]
```

### Role separation and dual-verdict gate

![Role separation and dual-verdict bundle gate](assets/role-and-verdict-gate.svg)

Agy-Squad splits code evaluation from execution-trace auditing:

- The **lead** (or coordinator in flat runs) inspects cited source files and test runs to write a single `Content Verdict` line in `lead/report.md`.
- An independent **integrity auditor** checks worker session transcripts (standalone over local Antigravity JSONL logs, or via `agy-context transcript` when optional `Agy-Context-Saver` is installed) to write `Integrity Verdict: CLEAN` or `INTEGRITY VIOLATION`.
- `agy-squad finalize` (and `bundle`) requires both verdicts before writing `lead/report.sources.json` unless `--allow-unaudited` is passed. See [Roles and skill workflows](roles-and-workflows.md).

---

## Core orchestration terms

### Parent session
The top-level Antigravity conversation in Desktop IDE or CLI (`agy`) that approves plans, spawns `/swarm` workers or subagents, receives one-line receipts, and delivers the final report (the legacy `agy-squad run` PTY launcher was retired).

### Shared swarm board and channel limits
Antigravity attaches one append-only board (`board: "local"`) to each conversation. Every `swarm{action: "add"}` call, board post, and retired worker stays in that conversation's history:

- Channels (`swarm{action: "channel"}`) are controlled by the Antigravity host runtime and cannot be enabled in user settings when the host omits `channel`.
- Even when channels exist, `main` stays shared and retired members remain in conversation history.
- Start a fresh Antigravity conversation per major `/swarm` wave for a clean board, or use `invoke_subagent` for small follow-up checks. See [Stopping agents](stopping-agents.md) and [Runtime closure checklist](roles-and-workflows.md#3-runtime-closure-checklist-and-hook-boundary).

### Squad lead
A Wave 2 reviewer in `layered` `/swarm` runs (or `all_l1` in `dispatch_squad`) that checks its specialists' cited files, writes a single `Content Verdict` line in `lead/report.md`, and pairs with an independent integrity auditor before SHA-256 bundling.

### Specialist
A worker assigned a dedicated `scopeFiles` slice and report path (`scratch/agy-squad/.../specialist-<N>/report.md`). On `/swarm`, specialists run in `inherit`, `share`, or `branch` workspaces; on `invoke_subagent`, specialists write to `inherit` slots directly or return a standalone `# Evidence Report` chat response via `agy-squad-readonly` that `agy-squad collect` saves to the assigned slot (see [Manifest and tool contract](tools.md)).

### Stage (`all_l1` vs. `<squadId>`)
In `dispatch_squad` (`invoke_subagent`), `<squadId>` compiles working specialists for one squad, while `all_l1` compiles squad leads (`squad_planner` compiles all squads in one plan when `squadId` is omitted).

### Manifest
A workspace JSON file defining `squads`, each with optional `lead` settings and a `specialists` list (`role`, `objective`, `scopeFiles`). See [Manifest and tool contract](tools.md#manifest-structure-rules).

### Report slot
The workspace-relative file path (`scratch/agy-squad/.../specialist-<N>/report.md` or `lead/report.md`) where a worker writes full findings so large Markdown reports stay out of parent chat context.

### Pointer-Over-Wire receipt (`<= 500` UTF-8 bytes)
The single-line completion message a worker sends back (`READY <slot> -- <observation>`, `PARTIAL <slot> -- <reason>`, or `NO_REPORT -- <reason>`, also accepting ` - `).

### Evidence bundle (`report.sources.json`)
The SHA-256 verification archive written alongside `lead/report.md` by `agy-squad finalize` or `bundle`. It records hashes and snapshots of `lead/report.md`, specialist reports, `integrityAudits`, and `verifiedFiles` so `agy-squad verify` can re-check integrity even after loose specialist reports are pruned.

---

## Companion and review terms

### Reactive Wakeup
Antigravity's event-driven notification when a background task, subagent, or `/swarm` `@mention` completes, removing the need for status-polling loops.

### `Agy-Context-Saver` (`ACS`: Core ACS, ACS-Transcript, and `RTK`)
[Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (**ACS**, `2.2.2+` supported, `2.3.0+` recommended) is an optional companion plugin split into two modules: **Core ACS** pairs live tool hooks with `RTK` (`>= 1.1.0`, a CLI output compressor) to trim noisy test/build logs, enforce bounded `read_file` slices, block `/swarm` polling timers, and protect hook/config/database files; **ACS-Transcript** (`agy-context transcript`) handles child chat isolation (`self-only`, `deny`, `allowlist`), bounded trace queries, and redacted exports. Neither module is required for standalone `Agy-Squad` runs.

### Harness efficiency skills (`self-diagnosis` & `platform-fit`)
Two skills in `Agy-Squad` source checkouts (usable by anyone who clones or forks the repo; omitted from npm installs to keep unrelated workspaces uncluttered) dedicated to shrinking the harness's own token footprint and turn counts: [`self-diagnosis`](skills/self-diagnosis.md) profiles skill token budgets, links, and compiled prompt/MCP byte caps (`diagnose.mjs` + 3-squad efficiency audits), and [`platform-fit`](skills/platform-fit.md) benchmarks `Agy-Squad` cold against native Antigravity surfaces to cut overhead and friction.

### PR Review Standard `v1.5.0` (`/pr-review`)
Agy-Squad's review specification covering commit and session provenance, architecture-first tracing, 11 categories (`ARCH`, `DOC`, `SKILL`, `MCP`, `RUN`, `SVC`, `DB`, `SCRIPT`, `TEST`, `DEP`, `SEC`), and `1 ID = 1 Row` structured reports delivered in chat, an Antigravity artifact, or `docs/reviews/<slug>.md` when requested or already adopted in the repository.

### Section 8 residuals
The human decision section in PR Review Standard `v1.5.0` and Platform-Fit Standard `v1.0.0` reports. Multi-round `/day-one-review` and `platform-fit` runs auto-fix concrete in-repo `P0`-`P3` defects and pause for human input only on `Section 8` items: external dependencies, intentional contract tradeoffs, policy-gated files, or subjective polish.

### Day-one review (`/day-one-review`)
A cold first-time-user launch audit under `scratch/day-one-review/` that packs and tests the release artifact in a fresh consumer project, assigns a 4-tier ship verdict, auto-fixes confirmed in-repo defects, and supports cumulative follow-up passes (running without `/swarm` by default, with flat `/swarm` opt-in).
