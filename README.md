# Agy-Squad

[![npm version](https://img.shields.io/npm/v/agy-squad.svg)](https://www.npmjs.com/package/agy-squad)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-Zensical-purple.svg)](https://paragon-ux.github.io/Agy-Squad/)
[![CI](https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml/badge.svg)](https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml)
[![CodeQL](https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql)

Unstructured multi-agent runs in Google Antigravity burn subscription quota fast when workers re-read overlapping files, broadcast long replies into every teammate's context window, and spend extra turns chasing unverified claims. `Agy-Squad` turns `/swarm` and subagents into a fast, low-token division of labor for `agy` and Desktop IDE on Linux, macOS, and Windows (Node.js 22+, zero external npm dependencies). Read the [ranked feature breakdown](https://paragon-ux.github.io/Agy-Squad/features/) and [benchmarks](https://paragon-ux.github.io/Agy-Squad/benchmarks/).

## Quickstart

Requires Node.js 22+ and Google Antigravity Desktop IDE or CLI (`agy`). `Agy-Squad` runs standalone, or pairs with optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (`2.2.2+`, `2.3.0+` recommended for cross-session search, enriched cohort health, caller pointers, and bounded `analyze`): `Agy-Context-Saver` bounds what each agent reads and logs per tool call, while `Agy-Squad` stops multiple agents from duplicating file scopes, flooding the shared board, or fabricating results.

```bash
# Install the plugin, skills, lazy MCP planning tools (0 B idle schema cost), and agy-squad CLI
npx --package=agy-squad agy-squad setup

# Verify installation and PATH status
npx --package=agy-squad agy-squad status
```

Reload Antigravity Desktop IDE after setup so the MCP server and skills load. See the [Getting started guide](https://paragon-ux.github.io/Agy-Squad/getting-started/) for `PATH` setup, CLI options, and uninstallation.

### Run in Antigravity chat

Type any of these prompts directly in the Antigravity chat box (no JSON manifest or CLI setup required):

```text
# 1. Review your current branch or PR diff across 11 review and security categories
/pr-review

# 2. Audit a subsystem, log bundle, or architectural tradeoff
/full-review Decide whether to split src/auth into token and session modules

# 3. Run a cold first-time-user install audit (pass "single-round" for read-only,
#    or commit/stash first so "multi-round" can auto-fix confirmed bugs)
/day-one-review single-round

# 4. Split a large multi-area review or task across governed /swarm workers
/swarm Use swarm-governance and /pr-review to review this branch by subsystem
```

## Tier 1: Everyday quota, speed, and zero-friction wins

![Tier 1: Quota savings and collision-free read-only subagents](docs/assets/tier-1-quota-and-readonly.svg)

- Cuts assistant LLM turns by **`84.6%` (`49` vs. `319`)**, shrinks worker transcripts by **`76.3%`**, reduces parent wakeups by **`91.1%`**, and finishes **`3.49x` faster (`6m 30s` vs. `22m 41s`)** while catching more real bugs (`21` vs. `16`) than `/teamwork`
- Registers lazy MCP planning tools that add **`0 B` of idle schema cost** to everyday single-agent chats and child workers
- Ships 4 ready-to-run workspace skills via `npx`: [`/pr-review`](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/) (11-category diff and security review), [`/full-review`](https://paragon-ux.github.io/Agy-Squad/skills/full-review/) (repository triage and direction choices), [`/day-one-review`](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/) (cold consumer-install audit with optional automatic bug fixes), and [`swarm-governance`](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/) (turn-1 `/swarm` scoping, `<= 500 B` status receipts, and independent trace checks)
- Runs multiple read-only review lenses across the **exact same files at once** through dedicated read-only subagents with zero file-write and zero shell tools, scaling linearly (`O(N)`) with zero shared-board chatter and automatic report collection from worker transcripts
- Caps board and inbox status lines at `<= 500 B`, scans scoped files exceeding `750` lines or `42 KiB` before launch so briefs list focused read slices (`<= 600` lines, `< 45 KiB`), and warns when read-only sibling specialists overlap on `> 25%` of files by mistake
- Routes small single-module fixes (`<= 6-8` files) to `/boost`, quick 1-to-3 question lookups to native `research` subagents, and scripted JSON batch jobs to native workflow runners instead of spawning unnecessary swarms

## Tier 2: Custom skill extensibility and workflow optimization

![Tier 2: Custom workflow topologies and source-repo cost profiling](docs/assets/tier-2-workflow-extensibility.svg)

- Lets you author custom manifests beyond built-in presets using `flat`, `layered`, or `mixed` squad topologies (plus fast inline `flat` tasks), distinct `Gemini 4` models per role (fast sweep models for specialists, deep-reasoning models for leads and auditors, validated before launch), readable worker name prefixes, `/swarm` and subagent portability, and an optional lightweight research mode that skips trace auditing on exploratory tasks
- Connects specialists, leads, and auditors through predictable local report files and sender-decoupled lead synthesis, so you or an external orchestrator can swap a lead, replace a squad, or mix CLI and MCP steps mid-run
- Generates ready-to-launch auditor briefs with SHA-256 file and report digests plus mapped worker session IDs already filled in, requiring zero manual prompt editing
- Includes two harness-profiling skills in a source checkout or fork (omitted from `npx` installs so consumer projects stay clean): [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) (zero-LLM byte/token budget checks plus 3-squad harness audits) and [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) (cold root-cause benchmarks against native Antigravity tools)

## Tier 3: Worry-free reliability, quota failover, and honest verification

![Tier 3: Mid-run quota failover, zero-cost pause, and independent safeguards](docs/assets/tier-3-reliability-and-failover.svg)

- Launches overlap-free runs on Turn 1 (including unattended `agy -p` CI jobs), switches rate-limited `/swarm` workers onto an available model in place (`swarm{action: "model"}`) without losing chat history or isolated worktrees, and parks paused swarms at zero idle token cost
- Separates code review sign-off from an independent execution-trace check (catching fabricated test runs, hedged verdicts, and `/teamwork` Sentinel-style fabricated symbols missed by `Victory Auditor`), while hardening Desktop IDE setup with automatic Node `22+` GUI shims, multi-root IDE workspace resolution, and key-scoped backup merges
- Pairs with [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) for `RTK` shell log compression, `/swarm` polling-timer blocks, 5-tier child transcript access control, and per-worker transcript isolation that prevents reviewers from peeking at parent or teammate chats while preserving each agent's own memory across context compactions

## Tier 4: Concurrent editing safety and clean workspace closure

![Tier 4: Isolated worktree rescue and clean workspace closure](docs/assets/tier-4-worktrees-and-closure.svg)

- Isolates concurrent code writers and test runners in dedicated git worktrees, rescues worker reports from isolated branches automatically before worktree teardown, and resolves child git repositories automatically when you run commands from a monorepo parent folder
- Populates Antigravity's Swarm UI Overview directly at zero LLM token cost (without spawning a `narrator` worker), and holds Wave 2 squad leads until Wave 1 specialist reports land on disk so leads spot-check cited lines instead of re-reading the repository
- Checks that lead summaries keep every reference URL gathered by specialists, writes your final deliverable before cleaning up temporary `scratch/` files, and verifies at exit that all swarm workers, subagents, background tasks, and child OS processes have stopped

## Documentation

Read the full guides and CLI reference at [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/):

- [Features and capabilities (Tiers 1 to 4)](https://paragon-ux.github.io/Agy-Squad/features/)
- [Overview](https://paragon-ux.github.io/Agy-Squad/) and [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/)
- [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/) and [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/)
- [Skill guides](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/) ([pr-review](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/), [full-review](https://paragon-ux.github.io/Agy-Squad/skills/full-review/), [day-one-review](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/), [swarm-governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/), [self-diagnosis](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/), [platform-fit](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/))
- [Concepts](https://paragon-ux.github.io/Agy-Squad/concepts/), [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/), and [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/)
- [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/)

## License

MIT License. Copyright (c) 2026 paragon-ux.
