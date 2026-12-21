# Core workflows: orchestrate, review, and tear down

`Agy-Squad` centers on four connected workflows across **Antigravity Desktop IDE** and the **Antigravity CLI (`agy`)**:

1. Read-only subagent transcript cohorts (`agy-squad-readonly`) and governed `/swarm` orchestration (`swarm-governance` plus `agy-squad` planning and bundling)
2. Structured repository and launch reviews ([`pr-review`](skills/pr-review.md), [`full-review`](skills/full-review.md), [`day-one-review`](skills/day-one-review.md))
3. Evidence retention and clean scratch teardown
4. Self-optimizing harness efficiency ([`self-diagnosis`](skills/self-diagnosis.md) and [`platform-fit`](skills/platform-fit.md) in source checkouts)

For the role inventory and 4-check closure checklist, see [Roles, skill workflows, and runtime closure](roles-and-workflows.md). For full CLI flags and JSON schemas, see [Manifest and tool contract](tools.md).

---

## 1. Orchestrate `/swarm` or subagent cohorts

![Six-step swarm lifecycle and dual-verdict gate](assets/swarm-lifecycle.svg)

### Step 0: Defaults and overlap check

Read-only reviews and cohorts with non-overlapping file scopes launch on Turn 1 without a setup questionnaire. The coordinator calls `ask_question` only if concurrent writable workers share files on `inherit` or if you ask to customize run settings:

| Setting | Default | Override |
| --- | --- | --- |
| Topology | `flat` for inline tasks; `layered` or `mixed` when a manifest defines `lead` blocks on all or selected squads | `--topology flat` (strips leads) or `--topology layered` (requires leads on all squads; omit `--topology` for `mixed` manifests) |
| Execution target | Native `/swarm` (`--mode swarm`) | `--mode subagent` (add `--readonly-subagent` for zero-write `agy-squad-readonly` specialists) |
| Workspace isolation | `inherit` (shared workspace for read-only or disjoint edits) | `--workspace-isolation share` or `branch` (`/swarm` concurrent edits) |
| Worker model | Active coordinator model (or per-role `model` in a manifest) | `--model <id>` validated pre-flight via `swarm{action: "models"}` + `--known-model <id>`, then checked live via `swarm{action: "status"}` |
| Integrity audit | Independent transcript audit enabled | `--no-integrity` paired with `--allow-unaudited` |
| Report cleanup | Prune verified specialist reports after synthesis (`--prune`) | `--keep-reports` |

### Pathway 1: Read-only subagent cohorts and transcript collection

Use `--mode subagent --readonly-subagent` when you want Security, Architecture, Performance, UX, or Test lenses to inspect the **exact same files simultaneously** with zero file-write tools, zero shell tools, and linear `O(N)` scaling (`plan` defaults to `--mode swarm` and rejects `--readonly-subagent` unless `--mode subagent` is also passed):

```bash
# 1. Compile a multi-lens read-only subagent cohort
agy-squad plan --mode subagent --readonly-subagent --scope src \
  --role "Security" --role "Architecture" \
  --out scratch/plan.json --replace "Audit auth module across overlapping lenses"

# 2. Spawn compiled Subagent specs via invoke_subagent. Each specialist completes all
#    read_file calls first, sends a <= 500 B pointer via send_message, and emits
#    "# Evidence Report" as a standalone closing chat turn with zero tool calls.
#    Confirm specialists reached idle via manage_subagents(Action='list') (if send_message
#    woke the parent before the closing turn flushed to disk, send a 1-line ACK ping
#    or retry if collect reports a retryable lifecycle state).
#    In subagent mode, handoffs[].sender in scratch/handoffs.json must be each child's
#    strict conversation UUID (not a worker name):
agy-squad collect --plan scratch/plan.json --handoffs scratch/handoffs.json \
  --id-map security=<security-uuid> --id-map architecture=<architecture-uuid>
```

Under restrictive `Agy-Context-Saver` transcript policies (`self-only` or `deny`), export authorized JSON via `agy-context transcript query` (or single-step `step <closing-step> --field all --full --json --out`) and pass `--transcript-json <slot=json>` to `agy-squad collect` ([Read-only transcript collection and companion policies](tools.md#read-only-transcript-collection-and-companion-policies)).

### Pathway 2: Governed swarm and writable cohorts

- `agy-squad plan --out scratch/plan.json` compiles scoped worker briefs (injecting `< 10 ms` slice hints for files exceeding `750` lines or `42 KiB`), writes `scratch/plan.wave1.json` and `scratch/plan.wave2.json` sidecars (`--mode swarm`), and populates the Swarm UI Overview via `--swarm-pane-out`.
- Wave 1 specialists launch from `scratch/plan.wave1.json`, inspect or edit their assigned scope, write `scratch/agy-squad/squad-<id>/specialist-<N>/report.md`, and post one `<= 500` B receipt (`READY`, `PARTIAL`, or `NO_REPORT`).
- In layered or mixed cohorts, `agy-squad collect` rescues isolated `share` or `branch` slots first, and Wave 2 leads launch from `scratch/plan.wave2.json` to cite-check specialist claims and write `lead/report.md` with a `Content Verdict` line (in flat squads, the coordinator writes `lead/report.md`).
- `agy-squad bundle-init --plan scratch/plan.json --all-squads --handoffs scratch/handoffs.json --id-map <worker=uuid> --from-scope --digest` computes the 64-hex `Evidence Digest` and outputs pre-bound `auditSwarmAdd` briefs (`auditSwarmAdds` when multiple auditors apply) for Wave 3 (`audit-<id>`). When `Agy-Context-Saver` locks specialists to `[agy-transcript-access: self-only]` or `deny`, grant `@audit-*` via `agy-context transcript access --mode allowlist --allow @audit-*` or run `agy-context transcript export --parent <parent-uuid> --sanitized` ([Companion transcript access](skills/swarm-governance.md#companion-transcript-access-and-wave-3-audits)).
- `agy-squad finalize` (without `--prune`) seals SHA-256 digests into `lead/report.sources.json` once the content verdict is passing and the independent audit confirms the evidence digest, letting the coordinator deliver verified findings (carrying forward `## Sources` URLs) before running two-phase `prune` and retiring workers.

### Hot-swapping leads and squads mid-run

- Any replacement agent, parent coordinator, or external CLI orchestrator can take over a Wave 2 lead mid-run simply by writing `scratch/agy-squad/squad-<id>/lead/report.md` with a `Content Verdict` line, because `record.json` binds sender identities in `assignments` and `handoffs` only for specialists, never for the lead slot.
- Replacing a specialist or re-running a single squad mid-flight requires either updating that slot's `assignments` and `handoffs` entries or re-planning that squad via `agy-squad plan --manifest <path> --squad <id> --occupied-worker <retired-name>` so active `/swarm` roster names do not collide ([Hot-swapping leads and squads](tools.md#hot-swapping-leads-and-squads)).

---

## 2. Review pull requests, repositories, and launches (`v1.5.0`)

[`pr-review`](skills/pr-review.md), [`full-review`](skills/full-review.md), and [`day-one-review`](skills/day-one-review.md) share the [PR Review Standard v1.5.0](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/pr-review/references/pr-review-standard.md):

| Section | What reviewers check |
| --- | --- |
| **1. Provenance** | Base/head commits, dirty working-tree state, CI runs, and session provenance |
| **2-3. Architecture first** | Repository architecture docs and ADRs traced to public interfaces, code, and tests before runtime behavior |
| **4. Eleven categories** | Every changed surface mapped once across `ARCH`, `DOC`, `SKILL`, `MCP`, `RUN`, `SVC`, `DB`, `SCRIPT`, `TEST`, `DEP`, and `SEC` (security and trust boundaries) |
| **7-9. One ID per row** | Atomic `P0`-`P3` findings (no umbrella IDs), post-fix residuals isolated in Section 8, and bundle SHA-256 digests in Section 9 when cohorts ran |

---

## 3. Measure and optimize harness efficiency (`self-diagnosis` & `platform-fit`)

Anyone working in an `Agy-Squad` clone or fork can run two built-in efficiency skills designed to shrink the harness's own token footprint, prompt sizes, and turn counts (omitted from npm installs so they do not clutter unrelated projects):

```bash
node .agents/skills/self-diagnosis/scripts/diagnose.mjs --json
```

!!! warning
    `diagnose.mjs` checks skill structure, links, hygiene, and byte budgets inside an `Agy-Squad` checkout. It does not replace independent code review.

See [Self-diagnosis skill guide](skills/self-diagnosis.md) for 3-squad efficiency audits and [Platform-fit skill guide](skills/platform-fit.md) for cold root-cause benchmarking against native Antigravity.

---

## 4. Three-scope evidence retention and teardown contract

![Role separation and dual-verdict bundle gate](assets/role-and-verdict-gate.svg)

Agy-Squad separates worker teardown, proof bundling, and scratch cleanup across three scopes:

| Scope | Tool | Cleaned up | Retained until verified |
| --- | --- | --- | --- |
| **1. Worker workspaces** | Native `/swarm` + `agy-squad collect` | `share` and `branch` worktrees when `swarm kill` runs (the retired `agy-squad run` launcher is not used) | Collected `scratch/agy-squad/squad-<id>/` reports in the coordinator workspace |
| **2. Proof bundle** | `agy-squad finalize` / `prune` | Loose `specialist-<N>/report.md` files after bundle verification passes (unless `--keep-reports` is set) | `lead/report.md`, `lead/report.sources.json` SHA-256 archive, and verified audit reports |
| **3. Review archive** | `agy-squad prune --records` | Temporary `<record.json>` files and finished `scratch/agy-squad/` folders once findings are delivered or archived | `lead/report.sources.json` until bundle SHA-256 hashes are recorded in the deliverable or `docs/reviews/<slug>.md` |

```bash
agy-squad finalize scratch/agy-squad/squad-*/record.json
# After delivering or transcribing findings and bundle SHA-256 digests:
agy-squad prune --records <record.json>=<accepted-sha256>... --clean-records
```

Finish every run by stopping active `/swarm` workers (`swarm{action: "kill"}`) or subagents (`manage_subagents`) and confirming child processes exited ([Stopping agents](stopping-agents.md)).
