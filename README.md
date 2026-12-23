<p align="center">
  <img src="assets/logo.svg" width="140" alt="Agy-Squad hexagonal crest enclosing three squad nodes and a SHA-256 diamond seal">
</p>

<h1 align="center">Agy-Squad</h1>

<p align="center"><strong>Scoped multi-agent runs and structured reviews for Google Antigravity, with every report checked against SHA-256 hashes.</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/agy-squad"><img src="https://img.shields.io/npm/v/agy-squad.svg" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/"><img src="https://img.shields.io/badge/docs-Zensical-purple.svg" alt="Docs"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml"><img src="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql"><img src="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql/badge.svg" alt="CodeQL"></a>
</p>

Agy-Squad is a plugin for Google Antigravity (`agy` CLI and Desktop IDE). It governs both Antigravity multi-agent orchestration patterns, native `/swarm` teams (`swarm-governance`, `squad_planner`, and `agy-squad plan`) and `invoke_subagent` cohorts (`dispatch_squad`, `agy-squad dispatch`, and `agy-squad-readonly`), and adds three ready-to-run review commands (`/pr-review`, `/full-review`, and `/day-one-review`). Each run plans scopes first, assigns every agent its own files and report file, and, by default, has a separate auditor verify worker transcripts and SHA-256 evidence digests before you get an answer.

## What you type, what you get

| Type in Antigravity chat | What you get |
| :--- | :--- |
| `/swarm Use swarm-governance to split backend and frontend changes` | A multi-agent run where each worker owns non-overlapping files, posts one short status line, and writes its findings to its own report file. An auditor checks the reports, then you get one final deliverable. |
| `/pr-review` | A review of your current branch or pull request across 11 categories (architecture through dependencies, plus security), with one table row per finding and an approve, request-changes, or incomplete verdict. |
| `/full-review Decide whether to split src/auth into token and session modules` | A diagnosis or a direction decision across a repository, backed by cited evidence. |
| `/day-one-review single-round` | A cold first-time-user install and ship-readiness audit. `single-round` is read-only. `multi-round` edits your repository to fix confirmed bugs, so commit first. |

Agy-Squad starts with safe defaults. It asks a question only when two writers would edit the same files, when something destructive is unclear, or when you ask to customize the run. The same flow works unattended with `agy -p`.

Reports are written under `scratch/agy-squad/`. Add `scratch/` to your `.gitignore`.

## Install

You need Node.js 22 or newer and Google Antigravity (the `agy` CLI or Desktop IDE).

```bash
npx --package=agy-squad agy-squad setup
npx --package=agy-squad agy-squad status
```

Setup registers the plugin, the four shipped skills, a lazy MCP planning server (`0 B` of `tools/list` schema overhead on idle chats that do not call squad planning), and an `agy-squad` CLI shim in `~/.gemini/antigravity/bin`. Reload Antigravity Desktop IDE afterward so the skills and planning tools load. To remove the plugin, MCP registration, and CLI shim, run `npx --package=agy-squad agy-squad uninstall`.

If `agy-squad status` reports `command not found`, add `~/.gemini/antigravity/bin` to your `PATH`. The [Getting started guide](https://paragon-ux.github.io/Agy-Squad/getting-started/) covers `PATH` setup, local checkouts, and the version table. CI runs on Linux, macOS, and Windows with Node.js 22 and 24. Live `agy` testing is on Linux (WSL2).

## Why squads? And how a run works

Your main Antigravity session acts as coordinator and builds one plan up front from an inline prompt or a custom team file (a manifest choosing `flat`, `layered`, or `mixed` squad topologies). That plan runs on either native `/swarm` (`squad_planner` / `agy-squad plan`) or `invoke_subagent` (`dispatch_squad` / `agy-squad dispatch`). Each specialist gets:

- Explicit files to inspect or edit.
- Its own local report file on disk.
- An optional role-matched model validated before launch via `knownModels` (faster models for broad sweeps, deeper-reasoning models for leads and auditors).

Work then moves in order:

1. Specialists save detailed findings to disk and post a status line under 500 bytes.
2. If the squad has a lead, Agy-Squad gathers specialist reports from any isolated worktrees and wakes the lead only once those files exist. The lead spot-checks the cited lines instead of re-reading the codebase.
3. An independent auditor checks worker transcripts against the cited lines and outputs and verifies the SHA-256 evidence digest of the files and reports. The coordinator then writes your deliverable, clears temporary report files under `scratch/`, and confirms every worker and background process has exited.

### Roles and why they are separated

Agy-Squad splits multi-agent work into distinct roles so no agent grades its own homework, collides on disk, or floods another agent's context window:

| Role | Owns | Why it is separate |
| :--- | :--- | :--- |
| **Operator / Coordinator** (your main chat) | Up-front plan, `swarm/plan.json` Overview, wave launches, `lead/report.md` (`flat`), final deliverable, and 4-check teardown | Keeps your main session lean and warm; owns lifecycle and cleanup instead of reading raw diffs or mediating noisy worker threads. |
| **Specialist** | Assigned `scopeFiles`, `specialist-<N>/report.md`, and a `<= 500 B` receipt | Eliminates overlapping reads, write collisions, and shared-board bloat; inspects files with real tool calls instead of guessing from memory. |
| **Working Lead** (`layered` / `all_l1`) | **`Content Verdict`** in `lead/report.md`, deduplication, and cited-line checks | Spawned only after specialist receipts arrive; merges overlapping findings and resolves flat-mode ID collisions without dumping raw specialist reports into the coordinator's chat, and never audits its own trace. |
| **Flat Integrity Auditor** (`audit-<id>`) | **`Integrity Verdict: CLEAN \| INTEGRITY VIOLATION`** and `Evidence Digest` | Verifies worker transcripts (JSONL or `agy-context transcript`), `record.json` SHA-256 hashes, file reads, and lead carry-forward in one batch pass, catching fabricated snippets without re-doing the code review. |
| **Review Lead / Implementer** | Final review verdict (`pr-review`, `full-review`, `day-one-review`) vs. separate remediation commits | Review Leads issue the final recommendation only after `CLEAN`; Implementers fix confirmed findings in a separate pass so reviewers never grade their own edits. |

Every multi-agent run requires both code evaluation (**`Content Verdict`**) and trace verification (**`Integrity Verdict: CLEAN`**) before acceptance. A branch review can return **`Content Verdict: FAIL`** (real defects found) alongside **`Integrity Verdict: CLEAN`** (every report, hash, and transcript verified). Native `/swarm` runs also use a read-only **Monitor (`swarm_monitor`)** on a `*/3` cron to flag stalled boards (`@coordinator [stall]`) without editing files or verdicts. See [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/) for the full 8-role inventory and 4-check runtime closure gate.

![Native Antigravity /swarm vs. Agy-Squad roles and configuration additions](docs/assets/swarm-vs-agy-squad-roles.svg)

Because every role hands off findings through ordinary local files and `record.json`, you can swap a lead, replace a squad, or skip the transcript audit on exploratory research (`--no-integrity` / `--allow-unaudited`). For a small fix (up to 6 to 8 files), use `/boost`. For one to three quick lookups, use native `research` subagents. For scripted batch jobs, use native workflow runners (`run_workflow`).

## Stopping `/swarm` quota waste with `swarm-governance`

- Checks file assignments before launch, warns when read-only teammates share more than 25% of their files, and isolates concurrent writers and test runners in git worktrees (resolving contained child repositories inside monorepos).
- Scans scoped files over 750 lines or 42 KiB ahead of time and tells workers to read bounded line slices instead of full-file reads.
- Keeps long replies off the shared board: workers write findings to local files and post one status line under 500 bytes, while the coordinator updates Antigravity's Swarm UI Overview (`swarm/plan.json`) directly without spawning a summary worker.
- Waits for completion notifications instead of polling (paused swarms sit idle at zero token cost), and switches a rate-limited worker to another model in place (`swarm{action: "model"}`) without losing its chat history or worktree edits.
- Separates code review from independent transcript verification, rescues reports from isolated worktrees before `swarm kill` deletes temporary branches, and checks that lead summaries preserve specialist reference URLs (`citations.uncarriedUrls`, `--strict-citations`).

## Read-only subagents without the telephone game

To have security, architecture, and test reviewers read the same files at once without write collisions, Agy-Squad uses `agy-squad-readonly`, an `invoke_subagent` worker with `tools: [read_file, search_web, send_message]` and `inheritMcp: false` (no file-write or shell tools). It scales linearly (`O(N)`) instead of paying shared-board broadcast overhead: each reviewer sends a short completion pointer under 500 bytes and emits its full `# Evidence Report` once as its final chat response. `agy-squad collect` saves that report from the recorded transcript to disk and records its SHA-256 hash.

## Measured against `/teamwork`

![Agy-Squad benchmark turn savings and parallel read-only review fan-out](docs/assets/tier-1-quota-and-readonly.svg)

The benchmark is one run per arm on a two-domain event-relay fixture with six planted defect categories. Both arms used `Gemini 4 Hydrogen (High)` on November 15, 2026, and the Agy-Squad arm ran with Agy-Context-Saver 2.0.1.

| Metric | Antigravity `/teamwork` | Agy-Squad `/swarm` | Difference |
| :--- | :---: | :---: | :---: |
| Wall-clock time | 22m 41s | 6m 30s | 3.49x faster |
| Assistant LLM turns | 319 | 49 | 84.6% fewer |
| Child worker logs | 773.7 KB | 183.6 KB | 76.3% smaller |
| Parent inbox wakeups | 18,322 B | 1,629 B | 91.1% fewer bytes |
| Planted defect categories | 6 / 6 (16 defects) | 6 / 6 (21 defects) | Equal category recall |

Agy-Squad used 4 sessions instead of 9. In the `/teamwork` run, its own auditor approved fabricated snippets that the parent agent later caught. Transcript and inbox bytes are not billed API token counts, and results vary by task and model. The [benchmarks page](https://paragon-ux.github.io/Agy-Squad/benchmarks/) has per-agent telemetry, the six planted bugs, and an earlier baseline. You can rerun the offline fixture check with `node benchmarks/teamwork-vs-squad/verify-benchmark.mjs`.

## Complementary architecture: pairing Agy-Squad with Agy-Context-Saver

Agy-Squad runs standalone with native Antigravity, and pairing it with [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (2.2.2 or newer, 2.3.0 or newer recommended) prevents the context burn, test and polling doom loops, repetition, and bloated output that make multi-agent runs expensive. Agy-Context-Saver splits live guardrails and transcript recall across two isolated modules that reinforce Agy-Squad's team layer:

**Core ACS** (`agy-context`, the global `PreToolUse` hook, and `RTK`) watches what every worker runs and reads. It blocks `/swarm` polling timers before they fire, trims noisy build and test logs through `RTK`, enforces 800-line / 45 KiB read bounds so one verbose worker cannot fill its context window, and blocks accidental writes to hook, config, and conversation database files.

**ACS-Transcript** (`agy-context transcript`) handles log recall, child chat isolation, and trace audits. Cold reviewers stay isolated from parent and teammate chats while keeping their own memory across compactions. When it is time to audit, you can grant the final auditor scoped log access (exact tool-call extraction, bounded `jq` queries, and redacted exports) so trace checks stay fast without exposing unrelated sessions.

![Agy-Squad, Antigravity, Core ACS, and ACS-Transcript architecture](docs/assets/architecture-overview.svg)

## Built-in review skills

On top of team orchestration, Agy-Squad includes three ready-to-run review skills you can invoke directly in Antigravity chat without writing a team file. Pair any of them with `/swarm` and `swarm-governance` when a diff or subsystem is large enough to split across workers:

| Skill | What it does |
| :--- | :--- |
| [`/pr-review`](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/) | Reviews your current branch or pull request diff across 11 review and security categories. |
| [`/full-review`](https://paragon-ux.github.io/Agy-Squad/skills/full-review/) | Audits a subsystem, log bundle, or architectural tradeoff and weighs concrete direction choices. |
| [`/day-one-review`](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/) | Runs a cold first-time-user install and ship-readiness audit. Pass `single-round` for a read-only pass, or commit first and run `multi-round` so it can fix confirmed bugs. |

## Meta-skills for recursive improvement (source checkouts)

Anyone cloning or forking Agy-Squad gets two meta-skills built to audit, benchmark, and tighten the plugin itself against native Antigravity tools. Setup leaves both out of published `npx` installs so unrelated consumer projects stay clean:

| Meta-skill | What it does |
| :--- | :--- |
| [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) | Runs a zero-LLM local checker (`diagnose.mjs`) over skill line and byte budgets, doc links, prose hygiene, SVG assets, and compiled brief sizes, followed by three-squad audits to cut token overhead. |
| [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) | Benchmarks Agy-Squad cold against native Antigravity tools (`/swarm`, `/teamwork`, `/boost`, subagents, and workflows) to expose friction and confirm where orchestration beats native execution. |

## Documentation

Read the full guides and CLI reference at [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/):

**Orchestration and governance**

- [Swarm governance (`swarm-governance`)](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/)
- [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/)
- [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/)
- [Concepts and terminology](https://paragon-ux.github.io/Agy-Squad/concepts/)
- [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/)
- [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/)

**Review and meta-skills**

- [PR review (`/pr-review`)](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/)
- [Full review (`/full-review`)](https://paragon-ux.github.io/Agy-Squad/skills/full-review/)
- [Day-one review (`/day-one-review`)](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/)
- [Self-diagnosis (`self-diagnosis`, source checkout)](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/)
- [Platform fit (`platform-fit`, source checkout)](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/)

**Setup, features, and benchmarks**

- [Overview](https://paragon-ux.github.io/Agy-Squad/)
- [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/)
- [Features and capabilities (Tiers 1 to 4)](https://paragon-ux.github.io/Agy-Squad/features/)
- [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/)

## Related projects

Agy-Squad, Agy-Orchestrator, and Agy-Context-Saver are standalone Antigravity plugins. Each works on its own, and all three are compatible when installed together.

- [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) ([docs](https://paragon-ux.github.io/Agy-Orchestrator/)) adds `/orchestrate`, model-aware subagent delegation for multi-step coding, porting, and refactoring.
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver) ([docs](https://paragon-ux.github.io/Agy-Context-Saver/)) adds Core ACS and ACS-Transcript for doom-loop guards, bounded reads, trimmed command output, and cross-session transcript recall.

## License

MIT License. Copyright (c) 2026 paragon-ux.
