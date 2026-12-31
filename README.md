<p align="center">
  <img src="https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/assets/logo.svg" width="140" alt="Agy-Squad hexagonal crest enclosing three squad nodes and a SHA-256 diamond seal">
</p>

<h1 align="center">Agy-Squad</h1>

<p align="center"><strong>Multi-Agent /swarm Governance, Review Commands &amp; SHA-256 Audit Plugin for Google Antigravity</strong></p>

<p align="center">
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/CHANGELOG.md"><img src="https://img.shields.io/github/v/tag/paragon-ux/Agy-Squad?label=version&amp;sort=semver&amp;style=flat-square&amp;color=38BDF8&amp;labelColor=0F172A" alt="version"></a>
  <a href="https://www.npmjs.com/package/agy-squad"><img src="https://img.shields.io/npm/v/agy-squad?style=flat-square&amp;logo=npm&amp;logoColor=white&amp;color=CB3837&amp;labelColor=0F172A" alt="npm version"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/getting-started/"><img src="https://img.shields.io/badge/node-%3E%3D22-22C55E?style=flat-square&amp;logo=node.js&amp;logoColor=white&amp;labelColor=0F172A" alt="Node.js >= 22"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/package.json"><img src="https://img.shields.io/badge/runtime%20deps-0-38BDF8?style=flat-square&amp;labelColor=0F172A" alt="Runtime Dependencies: 0"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/getting-started/"><img src="https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20Windows-64748B?style=flat-square&amp;labelColor=0F172A" alt="Platforms: Linux, macOS, Windows"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&amp;labelColor=0F172A" alt="License: MIT"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/paragon-ux/Agy-Squad/ci.yml?branch=main&amp;label=CI&amp;style=flat-square&amp;labelColor=0F172A" alt="CI"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql"><img src="https://img.shields.io/github/actions/workflow/status/paragon-ux/Agy-Squad/github-code-scanning%2Fcodeql?branch=main&amp;label=CodeQL&amp;style=flat-square&amp;labelColor=0F172A" alt="CodeQL"></a>
</p>

<p align="center"><strong>English</strong> &middot; <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/README.zh-CN.md">简体中文</a> &middot; <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/README.zh-TW.md">繁體中文</a> &middot; <a href="#quick-start">Quick Start</a> &middot; <a href="#how-squads-separate-roles-and-stop-swarm-waste">Roles</a> &middot; <a href="#measured-against-teamwork">Benchmarks</a> &middot; <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/CHANGELOG.md">Changelog</a></p>

**Agy-Squad** coordinates Google Antigravity `/swarm` teams and subagent review groups, alongside three ready-to-run commands (`/pr-review`, `/full-review`, `/day-one-review`). Each run assigns non-overlapping file scopes up front, saves worker findings to local reports, and independently verifies worker transcripts and SHA-256 file hashes before delivery.

| End-to-End Speedup | Assistant LLM Turns | Total Transcript Size | Parent Inbox Traffic |
| :---: | :---: | :---: | :---: |
| **`3.49x` faster**<br><sub>`6m 30s` vs. `22m 41s` vs. `/teamwork`</sub> | **`-84.6%`**<br><sub>`49` vs. `319` turns &middot; `4` vs. `9` sessions</sub> | **`-58.0%`**<br><sub>`336.8 KB` vs. `801.8 KB` &middot; `6/6` recall</sub> | **`-91.1%`**<br><sub>`1.6 KB` vs. `18.3 KB` &middot; SHA-256 audited</sub> |

## What you type & what you get

| Type in Antigravity chat | What you get |
| :--- | :--- |
| `/swarm Use swarm-governance to split backend and frontend changes` | Separate file scopes, local per-worker reports, short (`<= 500 B`) completion summaries, independent transcript and SHA-256 audit, and one combined deliverable ([swarm-governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/)). |
| `/pr-review` | Branch or pull request review across 11 review and security categories with one table row per finding and a final merge verdict ([/pr-review](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/)). |
| `/full-review Decide whether to split src/auth into token and session modules` | Cited subsystem audit, log diagnosis, or architecture tradeoff decision ([/full-review](https://paragon-ux.github.io/Agy-Squad/skills/full-review/)). |
| `/day-one-review single-round` | First-time-user install and ship-readiness audit (`single-round` is read-only; `multi-round` edits confirmed bugs, so commit first) ([/day-one-review](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/)). |

Agy-Squad starts with safe defaults (including unattended `agy -p` runs) and writes reports under `scratch/agy-squad/` (add `scratch/` to `.gitignore`). It asks a question only when writable workers overlap on files, destructive intent is unclear, or you ask for a custom team plan.

When another tool fits better, use it instead: `/boost` for fixes up to 6 to 8 files, [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) (`/orchestrate`) for connected single-coordinator coding with lightweight review, native `research` subagents for 1 to 3 lookups, and `run_workflow` for scripted batch jobs.

## Quick Start

Requires Node.js 22+ and Google Antigravity (`agy` CLI or Desktop IDE) on Linux, macOS, and Windows (zero runtime npm dependencies).

```bash
# Install the plugin and agy-squad CLI shortcut
npx --package=agy-squad agy-squad setup

# Verify installation and PATH status
npx --package=agy-squad agy-squad status
```

Running `setup` registers the plugin, four commands, and the `agy-squad` terminal shortcut with zero hooks and adds zero idle tool definitions to everyday chats or child workers. Reload Antigravity Desktop IDE (or start a new `agy` session) after setup, or read [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/) for `PATH` setup, local Git checkouts, and compatibility details.

<details>
<summary><strong>What setup changes on your machine</strong></summary>

- Links or copies the plugin into `~/.gemini/config/plugins/agy-squad` with four bundled skills and a plugin-scoped `mcp_config.json` (adds zero idle tool definitions to everyday chats or child workers).
- Installs the terminal shortcut at `~/.gemini/antigravity/bin/agy-squad` and adds `0` hooks.
- Removes any duplicate global `agy-squad` entry from `~/.gemini/config/mcp_config.json` and updates `~/.gemini/config/config.json` only if the plugin was disabled, writing `*.agy-squad.bak` backups before editing either file.

</details>

### To undo it

```bash
# Pause without uninstalling
agy plugin disable agy-squad

# Remove plugin, MCP registration, and CLI shortcut (add --restore-backups to merge-restore *.agy-squad.bak entries)
npx --package=agy-squad agy-squad uninstall
```

Other plugins, third-party MCP servers, repository `scratch/` outputs, `.bak` backups, and manual `PATH` entries stay untouched. Reload Antigravity Desktop IDE (or start a new `agy` session) after uninstalling.

## How squads separate roles and stop `/swarm` waste

Your main chat acts as coordinator, plans explicit file scopes and local report paths up front, and assigns optional per-role models validated against your host (exact model IDs in `/swarm`; `inherit`, `flash_lite`, `flash`, or `pro` in `subagent` mode):

- Teams run `flat` (coordinator merges findings directly), `layered` (a Working Lead merges findings before wrap-up), or `mixed` (both).
- Audited runs require two separate sign-offs: a `Content Verdict` for the code review from the Working Lead (`layered`) or Coordinator (`flat`), and an `Integrity Verdict: CLEAN | INTEGRITY VIOLATION` from an independent auditor checking worker transcripts and SHA-256 hashes (exploratory research can opt out with `--no-integrity` or `--allow-unaudited`).

| Role | Owns | Why it is separate |
| :--- | :--- | :--- |
| **Coordinator** (main chat) | Plan, Swarm UI Overview (`swarm/plan.json`), launches, `Content Verdict` (`flat`), final deliverable, and teardown | Keeps main chat lean instead of reading raw diffs or noisy threads. |
| **Specialist** | Assigned files, `specialist-<N>/report.md`, and a short (`<= 500 B`) completion summary | Stops overlapping reads, write collisions, and chat bloat. |
| **Working Lead** (`layered`) | `Content Verdict` in `lead/report.md`, deduplication, and line spot-checks | Merges specialist findings after they finish and never audits its own trace. |
| **Integrity Auditor** (`audit-<id>`) | `Integrity Verdict: CLEAN \| INTEGRITY VIOLATION` and verified SHA-256 hash | Checks worker transcripts (JSONL or `agy-context transcript`) and SHA-256 hashes, making sure cited links are not dropped. |
| **Review Lead / Implementer** | Final merge recommendation vs. separate bug-fix commits | Review Leads sign off only after `CLEAN`; Implementers fix confirmed bugs in a separate pass. |

Native `/swarm` runs also add a read-only monitor (`swarm_monitor`) that checks every 3 minutes for stalled boards without editing files or verdicts. Full 8-role inventory: [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/).

![Native Antigravity /swarm vs. Agy-Squad roles and configuration additions](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/swarm-vs-agy-squad-roles.svg)

### Key runtime mechanics

- The planner warns when read-only teammates overlap on more than 25% of files and pre-scans scoped files over 750 lines or 42 KiB so briefs request bounded slices. Concurrent writers and test runners work in isolated Git worktrees, including nested repos in monorepos.
- Read-only reviews use read-only subagents (`agy-squad-readonly`) with file writes, shell commands, and MCP tools disabled; `agy-squad collect` saves each reviewer's closing report straight to disk with a SHA-256 hash instead of relaying summaries over chat.
- Idle workers wait for notifications instead of polling in loops, and rate-limited workers switch models mid-run via `/swarm` without losing history or edits.
- Before teardown, `agy-squad` rescues reports from isolated worktrees and flags dropped specialist reference URLs (`--strict-citations`).

## Measured against `/teamwork`

One matched run per arm on a two-domain event-relay test case with six planted defect categories (`Gemini 4 Hydrogen (High)`, November 15, 2026; the Agy-Squad arm ran alongside `Agy-Context-Saver 2.0.1`):

![Agy-Squad benchmark turn savings and parallel read-only review fan-out](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/tier-1-quota-and-readonly.svg)

| Metric | Antigravity `/teamwork` | Agy-Squad `/swarm` | Difference |
| :--- | :---: | :---: | :---: |
| Wall-clock time | 22m 41s | 6m 30s | 3.49x faster |
| Assistant LLM turns | 319 | 49 | 84.6% fewer |
| End-to-end transcripts | 801.8 KB | 336.8 KB | 58.0% smaller |
| Parent chat message traffic | 18,322 B | 1,629 B | 91.1% fewer bytes |
| Planted defect categories | 6 / 6 (16 defects) | 6 / 6 (21 defects) | Equal category recall |

Agy-Squad finished in 4 sessions instead of 9 (child worker logs `183.6 KB` vs. `773.7 KB`) and verified every report against SHA-256 hashes and logs. In contrast, `/teamwork`'s auditor approved fabricated snippets that its parent caught only later.

Early results (`N=1` on one test case, pre-scoped manifest alongside `Agy-Context-Saver 2.0.1`; transcript bytes, not billed tokens): directional only. Rerun the offline check with `node benchmarks/teamwork-vs-squad/verify-benchmark.mjs` or read [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) for per-agent details.

## Pairing with Agy-Context-Saver

Agy-Squad works standalone with native Antigravity, or alongside optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (`3.0.0+` recommended for Visual Context Pack and `2.3.0+` transcript tools).

| Component | What it adds for each worker |
| :--- | :--- |
| **[Core ACS](https://paragon-ux.github.io/Agy-Context-Saver/core-acs/)** + Visual Context Pack (`v3.0+`) | Blocks `/swarm` polling timers, compresses noisy build and test logs via `RTK`, caps direct reads (`<= 800` lines / `45 KiB`), packs bulk multi-file code reads (`agy-context pack` and `read_many_files` auto-pack), and protects hook, config, and database files. |
| **[ACS-Transcript](https://paragon-ux.github.io/Agy-Context-Saver/transcript/)** | Fast local transcript search with child chat isolation (`self-only`, `deny`, `allowlist`), team telemetry (`health --parent`), exact step extraction, bounded `jq` queries, and sanitized exports. |

Legacy `2.2.2` still works without `analyze --jq` or Visual Context Pack, with a 150-line limit on saved command-output logs.

![Agy-Squad, Antigravity, Core ACS, and ACS-Transcript architecture](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/architecture-overview.svg)

## Meta-skills (source checkouts)

Cloning or forking Agy-Squad also includes two maintainer skills excluded from published `npx` installs: [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) (offline `diagnose.mjs` link/size/SVG checks plus multi-squad self-audits) and [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) (matched benchmarks against native `/swarm`, `/teamwork`, `/boost`, subagents, and workflows).

## Full documentation

Read the full documentation at [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/):

| Section | Guides |
| :--- | :--- |
| **Setup &amp; benchmarks** | [Overview](https://paragon-ux.github.io/Agy-Squad/) &middot; [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/) &middot; [Features (Tiers 1 to 4)](https://paragon-ux.github.io/Agy-Squad/features/) &middot; [Benchmarks vs. Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) |
| **Orchestration &amp; CLI** | [Swarm governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/) &middot; [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/) &middot; [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/) &middot; [Concepts](https://paragon-ux.github.io/Agy-Squad/concepts/) &middot; [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/) &middot; [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/) |
| **Review &amp; meta-skills** | [`/pr-review`](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/) &middot; [`/full-review`](https://paragon-ux.github.io/Agy-Squad/skills/full-review/) &middot; [`/day-one-review`](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/) &middot; [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) &middot; [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) |

## Related projects

Standalone Antigravity plugins that work alone or together (`Agy-Squad` focuses on governed `/swarm` teams, subagent review groups, ready-to-run review commands, and SHA-256 + transcript audits):

- [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) ([docs](https://paragon-ux.github.io/Agy-Orchestrator/)): Pure skill (`0` hooks, `0` MCP) for single-coordinator coding, live browser checks, and fresh-context review via `/orchestrate`.
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver) ([docs](https://paragon-ux.github.io/Agy-Context-Saver/), [Context savings](https://paragon-ux.github.io/Agy-Context-Saver/context-savings/)): Optional global hook, RTK compression, Visual Context Pack (`v3.0+`), and local transcript engine paired as shown above.

## License

MIT License. Copyright (c) 2026 paragon-ux.
