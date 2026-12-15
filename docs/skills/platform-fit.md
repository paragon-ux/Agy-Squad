# `platform-fit`: Cold Native Benchmark and Root-Cause Optimization (Standard v1.0.0)

!!! note
    `platform-fit` runs inside an `Agy-Squad` source checkout or fork (`package.json` with `"name": "agy-squad"`). Setup excludes it from published npm tarballs so unrelated consumer repositories stay uncluttered. To review or govern an external project, use [`pr-review`](pr-review.md), [`full-review`](full-review.md), [`day-one-review`](day-one-review.md), or [`swarm-governance`](swarm-governance.md).

`platform-fit` audits and optimizes `Agy-Squad` cold against native Google Antigravity primitives (`/swarm`, `/teamwork`, `/boost`, `invoke_subagent`, `run_workflow`, plugins, and hooks) under Platform-Fit Standard `v1.0.0` before [`self-diagnosis`](self-diagnosis.md) or [`day-one-review`](day-one-review.md).

| Reference | Location |
| --- | --- |
| Source skill | [`.agents/skills/platform-fit/SKILL.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/platform-fit/SKILL.md) |
| Normative protocol | [`platform-fit-protocol.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/platform-fit/references/platform-fit-protocol.md) |
| Companion profiler | [`self-diagnosis`](self-diagnosis.md) |
| Role map and closure gate | [Roles, skill workflows, and runtime closure](../roles-and-workflows.md) |

## Execution rules

- Launches 3 disjoint read-only specialists in parallel via `invoke_subagent` (`TypeName: "self"`, `Model: "inherit"`, `Workspace: "inherit"`) on `r1`, `r2+`, and `raw-final`, never `/swarm`.
- Enforces cold anti-anchoring: when `Agy-Context-Saver` is installed, the coordinator prepends `[agy-transcript-access: self-only]` on line 1 of child prompts or runs `agy-context transcript access --self-only` before dispatch so specialists read only their own session (except S3, which inspects the prior cohort UUIDs recorded in `telemetry.md`).
- Requires every drag finding (`P0` to `P3` and `Section 8`) to prove four steps in order before proposing any cut:
  1. State the Solution Hypothesis (which native Antigravity failure mode the mechanism solves).
  2. Prove the Empirical Root Problem from code and step-level traces.
  3. Design a Mechanism or Native-Leveraging Optimization (`Fix Root Mechanism`, `Exploit Native Primitive`, or `Simplify Friction`).
  4. Apply Falsification and Last-Resort Cut rules by verifying native edge cases in `native-baseline.md` first and cutting only if a native primitive already guarantees the same outcome at lower cost.

## Four-stage workflow

### Stage 1: Cadence intake and neutral pre-flight
- Ask only for cadence (`r1` only, `r1` then remediate then `r2+`, or full gate ending with `raw-final`) and target stop tier (`BEATS NATIVE` or `STRONG CORE: MINOR FRICTION`) without suggesting bug hypotheses.
- Resolve `<checkoutRoot>`, pin git branch and `HEAD`, and write factual `native-baseline.md` plus optional raw `telemetry.md` (via `agy-context transcript health --id <uuids> --json` with zero root-cause commentary) under gitignored `scratch/platform-fit/<YYYY-MM-DD>-<short-sha>/`.

### Stage 2: Cold initial audit (`r1`)
- Skip `docs/reviews/*`, `docs/plans/*`, `git log`, and prior `platform-fit-r*.md` before live CLI/MCP dogfooding.
- Dispatch three directory-scoped specialists (`<= 800`-line `read_file` slices, `<= 8` atomic `1 ID = 1 Row` findings each, `<= 500 B` summary):
  - S1 (`FIT-NNN` in `r<N>-10-platform.md`) grades `NATIVE` and `SIGNAL` across `README.md`, `package.json`, `plugin.json`, `mcp/`, `skills/*/SKILL.md`, maintainer skills under `.agents/skills/`, and `docs/`.
  - S2 (`FLOW-NNN` in `r<N>-11-workflow.md`) grades `WORKFLOW` and `SAFETY` across `bin/`, `install.*`, `scripts/`, and skill references.
  - S3 (`ROI-NNN` in `r<N>-12-quota.md`) grades `OVERHEAD` and `CONTEXT` using `diagnose.mjs --json`, `benchmarks/`, and step-level trace forensics on `telemetry.md` UUIDs.
- Record the 5-Workflow Head-to-Head Trace Matrix in `platform-fit-r1.md` and assign one 4-tier gate verdict:
  - `BEATS NATIVE`: `0` open `P0` to `P3` drags and `0` unresolved blocking `Section 8` items.
  - `STRONG CORE: MINOR FRICTION`: `0` open `P0`/`P1` drags, `0` unresolved blocking `Section 8` items, and `<= 2` localized `P2`/`P3` items.
  - `SIMPLIFY BEFORE BENCHMARKING`: `0` open `P0`/`P1` or blocking `Section 8` drags, but `>= 3` open `P2`/`P3` friction items.
  - `REALIGN AGAINST NATIVE`: any open `P0`/`P1` or blocking `Section 8` drag leaving `Agy-Squad` slower or more fragile than native Antigravity.

### Stage 3: Auto-fix P0 to P3 and pause only on Section 8
- Checkpoint git state, serialize shared skill or contract edits through one coding subagent (because plugin skills symlink live to `skills/`, while checkout-only maintainer skills live in `.agents/skills/`), and fix concrete non-breaking `P0` to `P3` items automatically.
- Pause for human input only on `Section 8` architecture, contract, benchmark, or last-resort cut decisions.
- Replace incremental prompt patches with a deterministic check, stage gate, or host-enforced primitive if any ID remains `Open` in `r3`.
- Resume only interrupted workers via `manage_subagents(Action='list')` on interruption, and run `diagnose.mjs --json`, `npm test`, `npm run verify:package`, and `node scripts/release-preflight.mjs` before confirming the target tier.

### Stage 4: Cumulative `r2+` and unanchored `raw-final`
- Re-run the 3 flat specialists on changed surfaces and open IDs to write `platform-fit-r2.md` (`r3`...), compacting earlier `Closed` items to 1-line rows in Section 7.
- Under the full gate, spawn 3 fresh unanchored specialists (`[agy-transcript-access: self-only]`) to write `platform-fit-raw-final.md`, then confirm `manage_subagents` and `manage_task` report zero active entries.
