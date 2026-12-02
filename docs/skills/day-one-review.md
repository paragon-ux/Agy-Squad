# `day-one-review`: Cold First-Time-User Launch Audit & Remediation

Use `day-one-review` to test a repository cold as a first-time user installing and running it tomorrow, auto-fix confirmed in-repo defects, and verify launch readiness across cumulative follow-up passes.

| Reference | Location |
| --- | --- |
| Source skill | [`.agents/skills/day-one-review/SKILL.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/day-one-review/SKILL.md) |
| Governing standard | [PR Review Standard v1.5.0](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/pr-review/references/pr-review-standard.md) |
| Role map and closure gate | [Roles, skill workflows, and runtime closure](../roles-and-workflows.md) |

> [!IMPORTANT]
> Multi-round and full-launch-gate runs **edit repository files automatically** in Stage 3 to fix confirmed defects. Commit or stash uncommitted work first, or pass `single-round` in your prompt for a strictly read-only audit.

## Run in Antigravity chat

Include your preferred cadence in the prompt to launch right away without a Stage 1 cadence prompt:

```text
# Read-only cold install audit and ship verdict (no repo edits)
/day-one-review single-round

# Audit, auto-fix confirmed in-repo bugs on a clean git tree, and re-verify
/day-one-review multi-round

# Full pre-release gate: r1 -> auto-fix -> r2 -> fresh unanchored raw-final pass
/day-one-review full launch gate
```

## Execution mode

| Mode | How it runs |
| --- | --- |
| Default (no `/swarm`) | Uses single-agent execution or direct `invoke_subagent` calls to avoid `/swarm` board overhead |
| Opt-in `/swarm` | Pairs with [`swarm-governance`](swarm-governance.md) when you explicitly prefix `/swarm`, running a flat read-only category cohort (`agy-squad plan --topology flat --read-only`) plus one flat Integrity Auditor (`audit-<id>`) |

## Four-stage workflow

### Stage 1: Cadence intake and `scratch/` anchor
If the user prompt did not already pick a cadence, ask which cadence to run without injecting bug hypotheses:

| Cadence | Scope |
| --- | --- |
| Single-round (`r1` only) | Cold read-only consumer trial and ship verdict, then stop |
| Multi-round (`r1` -> fix -> `r2`) | Fix confirmed defects and re-verify until reaching `SHIP NOW` or `SHIP WITH MINOR POLISH` |
| Full launch gate (`r1` -> fix -> `r2` -> `raw-final`) | Adds a fresh unanchored live consumer trial (`raw-final`) before release |

Write audit files under gitignored `scratch/day-one-review/` (use `docs/reviews/` only if requested) and record branch, `HEAD` SHA, and host environment.

### Stage 2: Cold initial review (`r1`) and live consumer install
- Enforce cold isolation: place `[agy-transcript-access: self-only]` (or `deny`) on line 1 of `r1` and `raw-final` subagent prompts when `Agy-Context-Saver` is installed, and skip prior review logs, `docs/plans/*`, `git log`, and PR claims before testing the product cold.
- Pack the release artifact, install it into a disposable consumer directory (normal + `--ignore-scripts`), run strict public typechecks (`skipLibCheck: false` for TypeScript SDKs), and exercise documented commands end to end:
  - First-minute onboarding (`README`, Quickstart, diagrams, `--help` output)
  - Fresh install, upgrade, off-`PATH` behavior, and clean uninstall
  - Everyday usage inside an external consumer project
  - Security and trust boundaries (`4.11 SEC`, checksums, secret redaction, `timeout 5`-bounded ReDoS probes, CI workflow permissions)
  - Tarball contents and multi-OS release gates
- Record Standard `v1.5.0` findings, the Cold Day-1 User Workflow Trace Matrix, and one **4-tier Ship Verdict**:

| Ship verdict | Criteria |
| --- | --- |
| `SHIP NOW` | `0` open actionable in-repo defects (only tracked Section 8 residuals or external deferrals remain) |
| `SHIP WITH MINOR POLISH` | `0` blockers or `SEC` issues and `<= 2` localized minor polish items with intact install, compile, and core workflows |
| `FIX BEFORE RELEASE` | `0` critical or `SEC` blockers, but `>= 3` open medium/minor items or a defect breaking install, types, or documented commands |
| `HOLD BEFORE PUBLIC RELEASE` | Any open critical blocker, unresolved `SEC` vulnerability, or unreviewed material category |

### Stage 3: Auto-fix defects and pause only on Section 8 residuals
- Fix all concrete in-repo defects automatically on a clean git checkpoint, and pause for user input **only on Section 8 residuals** (external dependencies, intentional contract tradeoffs, benchmark definitions, or subjective preferences).
- If any finding stays `Open` in `r3` after two fix rounds, replace incremental patches with a structural fix.
- Serialize edits through a single coding subagent when the repository uses local daemons, indexers, database locks, or live symlinked hooks.
- Run targeted tests plus `timeout 5` probes on narrow deltas, and run the full test, typecheck, preflight, package, docs, and `timeout 5` ReDoS gate on the `SHIP NOW` pass.
- On interruption, check `manage_subagents(Action='list')` and resume **only** interrupted workers without spawning duplicates.

### Stage 4: Cumulative follow-up (`r2`, `r3`) and `raw-final`
- Link `day-one-review-r2.md` back to `r1`, compacting previously closed items to `1-line rows` in Section 7's Closure Table while writing full 10-field cards only for findings opened, re-opened, or closed in the current round.
- Under the full launch gate, run one fresh unanchored consumer pass (`day-one-review-raw-final.md` with `[agy-transcript-access: self-only]` or `deny`) before tagging or publishing.
