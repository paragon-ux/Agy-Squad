# `swarm-governance`: Native `/swarm` Execution Modifier

Pair `swarm-governance` with [`pr-review`](pr-review.md), [`full-review`](full-review.md), opt-in flat [`day-one-review`](day-one-review.md), or any multi-agent task whenever running teams on Antigravity native `/swarm` (also pairs with source-checkout [`self-diagnosis`](self-diagnosis.md)).

| Reference | Location |
| --- | --- |
| Source skill | [`skills/swarm-governance/SKILL.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/swarm-governance/SKILL.md) |
| Role map and 4-check closure gate | [Roles, skill workflows, and runtime closure](../roles-and-workflows.md) |
| CLI flags and JSON schemas | [Manifest and tool contract](../tools.md) |

## Run in Antigravity chat

Include `swarm-governance` in your `/swarm` prompt alongside a review skill or custom task:

```text
# Governed multi-agent PR review
/swarm Use swarm-governance and /pr-review to review this branch by subsystem

# Governed whole-repo or architecture triage
/swarm Use swarm-governance and /full-review to audit security, MCP, and CLI boundaries

# Ad-hoc multi-agent task with disjoint scopes and <= 500 B board receipts
/swarm Use swarm-governance to split refactoring and tests across backend and frontend
```

![Native Antigravity /swarm vs. Agy-Squad roles and configuration additions](../assets/swarm-vs-agy-squad-roles.svg)

## Workflow stages

### Step 0: Defaults and overlap check
- Read-only reviews and non-overlapping scopes launch on Turn 1 with built-in defaults (`flat` for inline tasks, staged `layered` or `mixed` waves when a manifest defines `lead` blocks, active coordinator model, `inherit`, `--prune`, and an Integrity Audit).
- The coordinator calls `ask_question` only when concurrent writable workers share files on `inherit`, destructive state is unclear, or you ask to customize run settings.

### Stage 1: Staged wave launch and Swarm UI Overview
- Compile the cohort with `agy-squad plan --out scratch/plan.json` (or `squad_planner`), which writes `scratch/plan.wave1.json` (specialists) and `scratch/plan.wave2.json` (leads) sidecars in `/swarm` mode (`--emit-wave 1|2|3` prints one wave slice on demand), and write `swarmPane` via `--swarm-pane-out <appDataDir>/brain/<convId>/.system_generated/swarm/plan.json` to populate the Swarm UI Overview at zero LLM token cost without a `narrator` worker.
- Launch Wave 1 specialists from `scratch/plan.wave1.json` via `swarm{action: "add"}`, emit `open_board` on launch and resume turns, and wait with `swarm_wait` (no polling timers).
- In layered or mixed cohorts, collect isolated `share` or `branch` reports after specialist `READY` receipts arrive (`agy-squad collect --plan scratch/plan.json --handoffs scratch/handoffs.json`), merge writable worker diffs, and spawn Wave 2 domain leads from `scratch/plan.wave2.json` so leads cite-check finished report slots instead of re-reading the repository.

!!! note
    Right after Turn 1 emits `open_board`, Antigravity Desktop IDE may display `"waiting for user reply"` while `/swarm` workers run in the background. Leave the chat idle; native Reactive Wakeup wakes the coordinator automatically when workers post `@coordinator` receipts.

### Stage 2: Slot reports, digest, and Wave 3 integrity audit
- Each specialist writes `scratch/agy-squad/squad-<id>/specialist-<N>/report.md` and posts one single-line `<= 500` B receipt (`@coordinator READY <slot> -- <observation>`, prefixed with `wt="<abs-worktree-root>" ` under `share` or `branch`).
- In flat squads, the coordinator verifies cited `file:line` claims and writes `lead/report.md` with a `Content Verdict` line.
- Run `agy-squad bundle-init --plan scratch/plan.json --all-squads --handoffs scratch/handoffs.json --id-map <worker=uuid> --from-scope --digest` (or `--out scratch/record.json` for one squad) to verify scoped files, compute the 64-character `Evidence Digest`, and emit pre-bound `auditSwarmAdd` payloads (`auditSwarmAdds` when multiple auditors target a squad; `--id-map` or `--provenance` supplies `/swarm` worker UUIDs so `u1,u2` binds cleanly).
- Spawn Wave 3 (`audit-<id>`) from `auditSwarmAdd` to audit worker transcripts in one batch pass and write `Target Squad: <id>`, `Evidence Digest: <64-hex>`, and `Integrity Verdict: CLEAN | INTEGRITY VIOLATION` (unless `--no-integrity` was requested).

### Stage 3: Finalize, synthesize, prune, and close
- Run `agy-squad finalize` without `--prune` first (or when planned with `--no-integrity`, pass `--allow-unaudited`) so verified bundle SHA-256 hashes are ready while specialist reports remain on disk.
- Synthesize all verified `lead/report.md` outputs into one complete user-facing deliverable (carrying forward `## Sources` citations and placing bundle SHA-256 hashes in a short verification footer).
- When pruning is enabled, remove verified loose reports and temporary records via `agy-squad prune --records <record.json>=<accepted-sha256>... --clean-records` (or `finalize --prune` when bundle hashes are not needed beforehand).
- Post `[done] <summary>` before pausing or closing, kill all workers plus `monitor` (`swarm{action: "kill"}`), and complete the [four-check runtime closure gate](../roles-and-workflows.md#3-runtime-closure-checklist-and-hook-boundary).

### Companion transcript access and Wave 3 audits
- `Agy-Squad` emits zero transcript-access tags by default so standalone Antigravity runs require no companion setup.
- When optional `Agy-Context-Saver` (`2.2.2+`, `2.3.0+` recommended) is installed, prepend `[agy-transcript-access: self-only]`, `[agy-transcript-access: deny]`, or `[agy-transcript-access: allow]` on line 1 of a child brief (or configure cohort access via `agy-context transcript access`). `self-only` blocks child reviewers from reading parent or sibling sessions while letting a long-running worker query its own earlier steps after context compaction.
- When specialists run under `self-only` or `deny`, authorize Wave 3 trace audits without opening sibling access by either granting `@audit-*` (`agy-context transcript access --mode allowlist --allow @audit-*`) or exporting a secret-redacted tool trace from the parent (`agy-context transcript export --parent <parent-uuid> --sanitized`). Keep `export --user-export` strictly for explicitly requested user archives rather than agent evidence collection.
