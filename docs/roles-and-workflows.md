# Roles, skill workflows, and runtime closure

Canonical map of how `Agy-Squad` skills compose, what each role owns, and the four checks required before closing a run.

## Skill composition and tool map

| Surface | Options | Purpose |
| --- | --- | --- |
| **Task Spec** (what to inspect) | [`pr-review`](skills/pr-review.md), [`full-review`](skills/full-review.md), [`day-one-review`](skills/day-one-review.md), plus checkout efficiency skills [`self-diagnosis`](skills/self-diagnosis.md) & [`platform-fit`](skills/platform-fit.md) | Defines review categories, evidence rules, and verdict criteria (`day-one-review` runs without `/swarm` by default; flat `/swarm` is opt-in) |
| **Execution Modifier** (how teams run) | [`swarm-governance`](skills/swarm-governance.md) | Pairs with any Task Spec on `/swarm` to enforce disjoint scopes, `< 500 B` receipts, transcript audits, and SHA-256 bundles |
| **Topology** | `flat` (inline tasks or flat manifests), `layered` (manifests where all squads define `lead`), or `mixed` (manifests combining `lead` and flat squads with `--topology` omitted) | Launches on Turn 1 when scopes do not collide; `--topology flat` strips leads and `--topology layered` requires leads on every squad |
| **Planners & CLI** | `squad_planner` (`agy-squad plan`), `dispatch_squad` (`agy-squad dispatch`), `agy-squad` CLI | Compiles `/swarm` waves or `invoke_subagent` specs, collects worktree or transcript slots, and verifies SHA-256 bundles ([Tools contract](tools.md)) |

---

## 1. Canonical role inventory

![Native Antigravity /swarm vs. Agy-Squad roles and configuration additions](assets/swarm-vs-agy-squad-roles.svg)

| Role | Used in | Output | Responsibility |
| --- | --- | --- | --- |
| **Operator / Primary Agent** | All workflows | Plans, final user deliverable, `finalize`/`prune`, worker teardown | Owns user intake, final synthesis, and the 4-check closure gate |
| **Coordinator (`/swarm`)** | `swarm-governance` | `swarm/plan.json` Overview, staged `swarm add` waves, `lead/report.md` (flat) | Launches waves, collects isolated slots, runs `agy-squad`, and kills workers on close |
| **Working Lead** | Layered `/swarm`, `all_l1` subagents | `Content Verdict` in `lead/report.md` | Spawned after specialist receipts arrive; verifies cited files and tests (never audits its own trace) |
| **Specialist** | All skills | `specialist-<N>/report.md` + `<= 500 B` receipt | Inspects assigned `scopeFiles` with real tool calls; never guesses from memory |
| **Flat Integrity Auditor** | All multi-agent runs (`audit-<id>`) | `Target Squad: <id>`, `Evidence Digest`, `Integrity Verdict: CLEAN \| INTEGRITY VIOLATION` | Checks worker transcripts (standalone JSONL or `agy-context transcript`), scope boundaries, and hashes in one batch pass |
| **Review Lead** | `pr-review`, `full-review`, `day-one-review` | Review recommendation or 4-tier Day-1 Ship Verdict | Checks 11 categories (`ARCH`..`DEP`, `SEC`) and issues final verdict after `CLEAN` |
| **Implementer** | Remediation passes | Code, test, or doc commits | Fixes confirmed findings separately from review passes and resumes only interrupted workers |
| **Monitor (`swarm_monitor`)** | Native `/swarm` | `@coordinator [stall]` alerts | Runs a `*/3` daemon cron to unstick stalled boards; never edits files or verdicts |

---

## 2. Role workflows by skill

![Skill role workflows and dual-verdict closure flow](assets/skill-role-workflows.svg)

Every multi-agent run separates code evaluation (`Content Verdict`) from trace verification (`Integrity Verdict`), requiring both before final acceptance:

| Skill | Kind | Guide |
| --- | --- | --- |
| `pr-review` | Task Spec | [PR & branch review (Standard v1.5.0)](skills/pr-review.md) |
| `full-review` | Task Spec | [Non-diff audits, evidence triage & direction decisions](skills/full-review.md) |
| `day-one-review` | Task Spec | [Cold first-time-user launch audit & remediation](skills/day-one-review.md) |
| `swarm-governance` | Execution Modifier | [Native `/swarm` orchestration, receipts & SHA-256 bundling](skills/swarm-governance.md) |
| `self-diagnosis` | Harness Efficiency (source checkout) | [Agy-Squad harness profiler & optimization cohorts](skills/self-diagnosis.md) |
| `platform-fit` | Harness Efficiency (source checkout) | [Cold benchmark & root-cause audit vs. native Antigravity](skills/platform-fit.md) |

---

## 3. Runtime closure checklist and hook boundary

`agy-squad finalize` and `verify` check **files and SHA-256 hashes on disk**; they do not stop live agents or OS processes. Run all four checks before reporting completion:

1. Call `swarm{action: "status"}` on `/swarm` runs and confirm every non-coordinator member (including `monitor` or `monitor-*`) shows `killed: true`. Explicitly call `swarm{action: "kill", name: "monitor"}` after posting `[done]` so its `*/3` cron does not linger.
2. Call `manage_subagents(Action='list')` when exposed and confirm `0 active subagent(s): []`.
3. Call `manage_task(Action='list')` and confirm `No background tasks are currently running.`
4. Confirm any dev servers, watchers, or test runners started during the run exited ([Stopping agents](stopping-agents.md)).

### Hook boundary

- `Agy-Squad` installs **zero** Antigravity hooks of its own, so worker teardown is governed by the 4-check gate above.
- When optional `Agy-Context-Saver` (`2.3.0+` recommended; `2.2.2` works without `analyze --jq` and keeps a 150-line spillover cap) is installed, its `~/.gemini/config/hooks.json` `PreToolUse` hook compresses noisy commands via `RTK`, bounds large `read_file` calls, and enforces optional transcript access policies without blocking `swarm` lifecycle calls.
- Workers in restricted child sessions cannot edit the guard's own files, and edits to the transcript CLI source (`lib/transcript-core.mjs`, `bin/agy-context.mjs`) ask the user to confirm. (That confirmation behavior applies on `Agy-Context-Saver` `2.3.0+`.)

---

## 4. Scaling swarms, custom role configurations, and limits

`Agy-Squad` imposes **no hardcoded upper limit** on squad count or specialists per squad:

- Pass repeatable `--role "<title>"` and optional `--role-scope <role=path>` flags to `agy-squad plan` for quick inline `flat` cohorts (inline tasks always compile as a single `flat` squad).
- Author custom manifests (`--manifest`) under `squads.<id>` to configure per-specialist `objective`, `scopeFiles`, `readOnly`, non-inherited `Gemini 4` `model` IDs, `workerPrefix` (`1..16` alphanumeric, `-`, or `_` characters to keep `/swarm` worker slugs readable within 24 characters), and optional `lead` blocks. Omit `--topology` when a manifest mixes `lead` squads and lead-free `flat` squads so `squad_planner` compiles a `mixed` cohort (`compiledPattern: "mixed"`).
- Pass `--occupied-worker <name>` for existing board names when adding a follow-up cohort or replacement specialist to an active `/swarm` conversation so 24-character worker names do not collide.

| Boundary | Rule | Reference |
| --- | --- | --- |
| **Squads & specialists** | Minimum `1` squad and `1` specialist per squad; no hardcoded maximum | [Tools contract](tools.md#manifest-structure-rules) |
| **Swarm worker name** | `<= 24` lowercase `[a-z0-9-]+` characters (deduplicated with `-2`, `-3`, ...) | [Tools contract](tools.md) |
| **Squad ID** | Alphanumeric/`_`/`.`/`-` (no trailing `.` or reserved words like `all_l1`); directory `<= 255` B | [Tools contract](tools.md) |
| **Board receipt** | Single line, `<= 500` UTF-8 bytes (`READY`, `PARTIAL`, or `NO_REPORT` with `--` or `-`) | [Tools contract](tools.md#bundle-record-and-handoffs-schemas) |
| **MCP stdio payload** | `10 MiB` default ceiling | [Tools contract](tools.md) |
| **Models & isolation** | `/swarm` supports arbitrary model IDs and `inherit`/`share`/`branch`; Agy-Squad's `subagent` planner compiles `inherit`/`flash_lite`/`flash`/`pro` on `inherit` only | [Tools contract](tools.md) |
| **Board scaling** | Every board post broadcasts to active workers; split cohorts above ~8 workers or start a fresh conversation per major wave | [Shared swarm board limits](concepts.md#shared-swarm-board-and-channel-limits) |
