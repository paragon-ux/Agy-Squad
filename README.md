<p align="center">
  <img src="https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/assets/logo.svg" width="140" alt="Agy-Squad hexagonal crest enclosing three squad nodes and a SHA-256 diamond seal">
</p>

<h1 align="center">Agy-Squad</h1>

<p align="center"><strong>Run bounded agent squads. Verify every report with SHA-256.</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/agy-squad"><img src="https://img.shields.io/npm/v/agy-squad.svg" alt="npm version"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/"><img src="https://img.shields.io/badge/docs-Zensical-1d4ed8.svg" alt="Docs"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml"><img src="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql"><img src="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql/badge.svg" alt="CodeQL"></a>
</p>

**Agy-Squad** governs Google Antigravity's `/swarm` teams and `invoke_subagent` cohorts alongside three ready-to-run review commands. Paired with optional Agy-Context-Saver in an early matched run against `/teamwork`, it finished **3.49x faster** with **84.6%** fewer turns, **58.0%** smaller end-to-end transcripts, and **91.1%** fewer parent inbox bytes (equal 6/6 defect-category recall). Each run plans non-overlapping file scopes up front, writes worker output to local report files, and uses an independent auditor to verify worker transcripts and SHA-256 evidence digests before delivery.

## What you type & what you get

| Type in Antigravity chat | What you get |
| :--- | :--- |
| `/swarm Use swarm-governance to split backend and frontend changes` | Disjoint file scopes, local per-worker reports, `<= 500 B` board receipts, independent trace auditing, and one synthesized deliverable ([swarm-governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/)). |
| `/pr-review` | Branch or pull request review across 11 review and security categories with one table row per finding and a final merge verdict ([/pr-review](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/)). |
| `/full-review Decide whether to split src/auth into token and session modules` | Cited subsystem audit, log diagnosis, or architectural tradeoff decision ([/full-review](https://paragon-ux.github.io/Agy-Squad/skills/full-review/)). |
| `/day-one-review single-round` | Cold first-time-user install and ship-readiness audit (`single-round` is read-only; `multi-round` edits confirmed bugs, so commit first) ([/day-one-review](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/)). |

Agy-Squad starts with safe defaults (including unattended `agy -p` runs) and writes reports under `scratch/agy-squad/` (add `scratch/` to `.gitignore`). It asks a question only when writable workers overlap on files, destructive intent is unclear, or you ask for a custom team plan.

When another tool fits better, step aside: use `/boost` for fixes up to 6 to 8 files, [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) (`/orchestrate`) for coupled single-coordinator coding with lightweight review, native `research` subagents for 1 to 3 lookups, and `run_workflow` for scripted batch fan-outs.

## Quickstart

Requires Node.js 22+ and Google Antigravity (`agy` CLI or Desktop IDE) on Linux, macOS, and Windows (zero runtime npm dependencies).

```bash
# Install the plugin and agy-squad CLI shim
npx --package=agy-squad agy-squad setup

# Verify installation and PATH status
npx --package=agy-squad agy-squad status
```

Setup links or copies the plugin into `~/.gemini/config/plugins/agy-squad`, bundling four skills and a plugin-scoped `mcp_config.json` with `0 B` of idle `tools/list` schema overhead in everyday chats and child workers. It also adds `~/.gemini/antigravity/bin/agy-squad` and installs 0 hooks. Setup sweeps any duplicate global `agy-squad` entry from `~/.gemini/config/mcp_config.json` and updates `~/.gemini/config/config.json` only if the plugin was disabled, writing `*.agy-squad.bak` backups before editing. Reload Antigravity Desktop IDE (or start a new `agy` session) after setup. See [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/) for `PATH` setup, local Git checkouts, and compatibility details.

### To undo it

```bash
# Pause without uninstalling
agy plugin disable agy-squad

# Remove plugin, MCP registration, and CLI shim (add --restore-backups to merge-restore *.agy-squad.bak entries)
npx --package=agy-squad agy-squad uninstall
```

Other plugins, third-party MCP servers, repository `scratch/` outputs, `.bak` backups, and manual `PATH` entries stay untouched. Reload Antigravity Desktop IDE (or start a new `agy` session) after uninstalling.

## How squads separate roles and stop `/swarm` waste

Your main session acts as coordinator and builds one plan up front from an inline prompt or custom team manifest. Squads run `flat` (coordinator synthesizes directly), `layered` (a Working Lead synthesizes before wrap-up), or `mixed` (both). Each plan assigns explicit files, local report paths, and optional role-matched models validated against your host's model list: exact model IDs in `/swarm`, or `inherit`, `flash_lite`, `flash`, and `pro` in Agy-Squad `subagent` mode.

Audited runs require two separate verdicts before acceptance. The Working Lead (`layered`) or Coordinator (`flat`) writes a `Content Verdict` for code evaluation, and an independent auditor issues `Integrity Verdict: CLEAN | INTEGRITY VIOLATION` for trace and SHA-256 verification. Exploratory research can opt out with `--no-integrity` or `--allow-unaudited`. Separating roles keeps agents from grading their own work, colliding on disk, or flooding teammates' context windows:

| Role | Owns | Why it is separate |
| :--- | :--- | :--- |
| **Coordinator** (main chat) | Plan, Swarm UI Overview (`swarm/plan.json`), wave launches, `Content Verdict` (`flat`), final deliverable, and clean teardown | Keeps your main session lean in layered runs instead of reading raw diffs or mediating noisy worker threads. |
| **Specialist** | Assigned files, `specialist-<N>/report.md`, and a `<= 500 B` receipt | Prevents overlapping reads, write collisions, and shared-board bloat. |
| **Working Lead** (`layered`) | `Content Verdict` in `lead/report.md`, deduplication, and cited-line spot checks | Wakes only after specialist receipts land; merges findings without dumping raw reports into coordinator chat and never audits its own trace. |
| **Integrity Auditor** (`audit-<id>`) | `Integrity Verdict: CLEAN \| INTEGRITY VIOLATION` and verified SHA-256 digest | Verifies worker transcripts (JSONL or `agy-context transcript`), SHA-256 hashes, and citation carry-forward in one batch pass. |
| **Review Lead / Implementer** | Final review recommendation vs. separate remediation commits | Review Leads recommend only after `CLEAN`; Implementers fix confirmed bugs in a separate pass. |

Native `/swarm` runs also use a read-only monitor (`swarm_monitor`) on a `*/3` cron to flag stalled boards without editing files or verdicts. Full 8-role inventory: [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/).

![Native Antigravity /swarm vs. Agy-Squad roles and configuration additions](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/swarm-vs-agy-squad-roles.svg)

### Key runtime mechanics

- The planner warns when read-only teammates overlap on more than 25% of files and pre-scans scoped files over 750 lines or 42 KiB so briefs request bounded slices. Concurrent writers and test runners run in isolated Git worktrees, including nested repos in monorepos.
- For read-only fan-outs, `agy-squad-readonly` runs a zero-write, zero-shell subagent (`tools: [read_file, search_web, send_message]`, `inheritMcp: false`). Deterministic `agy-squad collect` then pulls each reviewer's closing `# Evidence Report` straight from its transcript onto disk with a SHA-256 hash instead of relaying summaries over chat.
- Quiet turns park on reactive wakeups instead of polling, and rate-limited workers switch models in place via `swarm{action: "model"}` without losing history or edits.
- Before teardown, `agy-squad` rescues reports from isolated worktrees and flags dropped specialist reference URLs (`--strict-citations`).

## Measured against `/teamwork`

One matched run per arm on a two-domain event-relay fixture with six planted defect categories (`Gemini 4 Hydrogen (High)`, November 15, 2026; the Agy-Squad arm ran alongside `Agy-Context-Saver 2.0.1`):

![Agy-Squad benchmark turn savings and parallel read-only review fan-out](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/tier-1-quota-and-readonly.svg)

| Metric | Antigravity `/teamwork` | Agy-Squad `/swarm` | Difference |
| :--- | :---: | :---: | :---: |
| Wall-clock time | 22m 41s | 6m 30s | 3.49x faster |
| Assistant LLM turns | 319 | 49 | 84.6% fewer |
| End-to-end transcripts | 801.8 KB | 336.8 KB | 58.0% smaller |
| Parent inbox wakeups | 18,322 B | 1,629 B | 91.1% fewer bytes |
| Planted defect categories | 6 / 6 (16 defects) | 6 / 6 (21 defects) | Equal category recall |

Agy-Squad finished in 4 sessions instead of 9 (child worker logs `183.6 KB` vs. `773.7 KB`) and verified every report against SHA-256 digests and logs. In contrast, `/teamwork`'s auditor approved fabricated snippets that its parent caught only later.

Early results (`N=1` on one fixture, pre-scoped manifest alongside `Agy-Context-Saver 2.0.1`; transcript bytes, not billed tokens): directional only. Rerun the offline fixture check with `node benchmarks/teamwork-vs-squad/verify-benchmark.mjs` or read [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) for per-agent details.

## Pairing with Agy-Context-Saver

Agy-Squad runs standalone with native Antigravity, or alongside optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (`2.3.0+` recommended; `2.2.2` works without `analyze --jq` and keeps a 150-line spillover cap):

- **[Core ACS](https://paragon-ux.github.io/Agy-Context-Saver/core-acs/):** Guards each individual worker by blocking `/swarm` polling timers, compressing noisy test and build logs through `RTK`, capping direct file reads (`<= 800` lines / `45 KiB`), and protecting hook, config, and database files.
- **[ACS-Transcript](https://paragon-ux.github.io/Agy-Context-Saver/transcript/):** Provides a high-speed local transcript engine for child chat isolation (`self-only`, `deny`, `allowlist`), cohort telemetry (`health --parent`), exact step extraction, bounded `jq` queries, and sanitized exports.

![Agy-Squad, Antigravity, Core ACS, and ACS-Transcript architecture](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/architecture-overview.svg)

## Meta-skills (source checkouts)

Cloning or forking Agy-Squad also includes two maintainer skills excluded from published `npx` installs: [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) (zero-LLM `diagnose.mjs` budget/link/SVG checks plus three-squad audits) and [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) (cold benchmarks against native `/swarm`, `/teamwork`, `/boost`, subagents, and workflows).

## Full documentation

Read the full documentation at [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/):

- **Setup & benchmarks:** [Overview](https://paragon-ux.github.io/Agy-Squad/), [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/), [Features (Tiers 1 to 4)](https://paragon-ux.github.io/Agy-Squad/features/), [Benchmarks vs. Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/).
- **Orchestration & CLI:** [Swarm governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/), [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/), [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/), [Concepts](https://paragon-ux.github.io/Agy-Squad/concepts/), [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/), [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/).
- **Review & meta-skills:** [`/pr-review`](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/), [`/full-review`](https://paragon-ux.github.io/Agy-Squad/skills/full-review/), [`/day-one-review`](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/), [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/), [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/).

## Related projects

Standalone Antigravity plugins that work alone or together (`Agy-Squad` focuses on governed `/swarm` boards, manifest cohorts, turnkey review skills, and SHA-256 + transcript-audited evidence bundles):

- [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) ([docs](https://paragon-ux.github.io/Agy-Orchestrator/)): Pure skill (`0` hooks, `0` MCP) for single-coordinator coupled coding, live browser checks, and linear cold-context review via `/orchestrate`.
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver) ([docs](https://paragon-ux.github.io/Agy-Context-Saver/), [Context savings](https://paragon-ux.github.io/Agy-Context-Saver/context-savings/)): Optional global hook, RTK compression, and local transcript engine paired as shown above.

## License

MIT License. Copyright (c) 2026 paragon-ux.
