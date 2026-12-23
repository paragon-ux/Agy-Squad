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

Agy-Squad is a plugin for Google Antigravity (`agy` and Desktop IDE). It adds three review commands (`/pr-review`, `/full-review`, `/day-one-review`) and `swarm-governance` for `/swarm`. Each one plans the work first, gives every agent its own files and its own report, and, by default, has a separate auditor check the reports and their SHA-256 digest before you get an answer.

## What you type, what you get

| Type in Antigravity chat | What you get |
| :--- | :--- |
| `/swarm Use swarm-governance to split backend and frontend changes` | A multi-agent run where each worker owns files that do not overlap, posts one short status line, and writes its findings to its own report file. An auditor checks the reports, then you get one final deliverable. |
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

Setup registers the plugin, the four skills, a lazy MCP planning server, and an `agy-squad` CLI shim in `~/.gemini/antigravity/bin`. Reload Antigravity Desktop IDE afterward so the skills and planning tools load. To remove the plugin, MCP registration, and CLI shim, run `npx --package=agy-squad agy-squad uninstall`.

If `agy-squad status` reports `command not found`, add `~/.gemini/antigravity/bin` to your `PATH`. The [Getting started guide](https://paragon-ux.github.io/Agy-Squad/getting-started/) covers PATH setup, local checkouts, and the version table. CI runs on Linux, macOS, and Windows with Node.js 22 and 24. Live `agy` testing is on Linux (WSL2).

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

## How a run works

Your main Antigravity session acts as coordinator and builds one plan up front. Each specialist gets explicit files to inspect or edit and its own report file. Work then moves in order:

1. Specialists save detailed findings to disk and post a status line under 500 bytes.
2. If the squad has a lead, the lead spot-checks the cited lines instead of re-reading the codebase.
3. An independent auditor checks worker transcripts against the cited lines and outputs and verifies the SHA-256 evidence digest of the files and reports. The coordinator then writes your deliverable, clears temporary report files under `scratch/`, and confirms every worker has exited.

For a small fix (up to 6 to 8 files), use `/boost`. For one to three quick lookups, use native `research` subagents. Agy-Squad is for work that splits across areas. You can skip the transcript audit for exploratory research.

## What `swarm-governance` adds to `/swarm`

- Checks file assignments before launch, warns when read-only teammates share more than 25% of their files, and isolates concurrent writers in git worktrees.
- Scans scoped files over 750 lines or 42 KiB and tells workers to read bounded line slices.
- Keeps long replies off the shared board: workers write findings to files and post one status line.
- Waits for completion notifications instead of polling, and switches a rate-limited worker to another model in place without losing its chat or worktree edits.

## Parallel read-only reviewers

To have security, architecture, and test reviewers read the same files at once without write collisions, Agy-Squad uses `agy-squad-readonly`, a subagent with no file-write or shell tools. Each reviewer sends a short completion pointer and gives its full report as its final chat response. `agy-squad collect` then copies that report from the recorded transcript to disk and records its SHA-256 hash.

## Optional: Agy-Context-Saver

Agy-Squad works on its own. Alongside [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (2.2.2 or newer, 2.3.0 or newer recommended) you also get bounded file reads, trimmed command output, and transcript recall for auditors.

## Documentation

Full guides and CLI reference: [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/)

- [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/)
- [Features](https://paragon-ux.github.io/Agy-Squad/features/)
- [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/)
- [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/)
- [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/)
- Skill pages: [swarm-governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/), [pr-review](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/), [full-review](https://paragon-ux.github.io/Agy-Squad/skills/full-review/), [day-one-review](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/)

Source checkouts also include two maintainer skills, `self-diagnosis` and `platform-fit`, that audit the plugin itself. See the [Getting started guide](https://paragon-ux.github.io/Agy-Squad/getting-started/).

## Related projects

Agy-Squad, Agy-Orchestrator, and Agy-Context-Saver are standalone Antigravity plugins. Each works on its own, and all three are compatible when installed together.

- [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) ([docs](https://paragon-ux.github.io/Agy-Orchestrator/)) adds `/orchestrate`, model-aware subagent delegation for multi-step coding, porting, and refactoring.
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver) ([docs](https://paragon-ux.github.io/Agy-Context-Saver/)) adds bounded reads, trimmed command output, and transcript recall.

## License

MIT License. Copyright (c) 2026 paragon-ux.
