<p align="center">
  <img src="assets/logo.svg" width="140" alt="Agy-Squad hexagonal crest enclosing three squad nodes and a SHA-256 diamond seal">
</p>

<h1 align="center">Agy-Squad</h1>

<p align="center"><strong>Run bounded agent squads. Verify every report with SHA-256.</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/agy-squad"><img src="https://img.shields.io/npm/v/agy-squad.svg" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/"><img src="https://img.shields.io/badge/docs-Zensical-purple.svg" alt="Docs"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml"><img src="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql"><img src="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql/badge.svg" alt="CodeQL"></a>
</p>

Agy-Squad makes multi-agent runs in Google Antigravity leaner and easier to trust. It plans the whole run first, gives each agent a fixed set of files and its own report file, and, by default, has a separate auditor check every report against SHA-256 hashes before you get an answer. You can skip the audit for quick exploratory research.

Type one of these in Antigravity chat:

- `/swarm` with `swarm-governance` to split a large task across agents with files that do not overlap.
- `/pr-review` to review a branch or pull request.
- `/full-review` to diagnose a problem or decide a direction across a repository.
- `/day-one-review` to audit the project as a first-time user would.

Agy-Squad starts with safe defaults. It asks a question only when two writers would edit the same files, when something destructive is unclear, or when you ask to customize the run. The same flow works unattended with `agy -p`.

Unstructured multi-agent runs in Google Antigravity burn subscription quota fast when workers re-read overlapping files, broadcast long replies into every teammate's context window, and spend extra turns chasing unverified claims. Agy-Squad turns `/swarm` and subagents into a fast, low-token division of labor for `agy` and Desktop IDE on Linux, macOS, and Windows (Node.js 22+, zero external npm dependencies). Read the [ranked feature breakdown](https://paragon-ux.github.io/Agy-Squad/features/) and [benchmarks](https://paragon-ux.github.io/Agy-Squad/benchmarks/).

![Agy-Squad benchmark turn savings and parallel read-only review fan-out](docs/assets/tier-1-quota-and-readonly.svg)

## Quickstart

You need Node.js 22 or newer and Google Antigravity Desktop IDE or CLI (`agy`). Setup installs the plugin, skills, the `agy-squad` CLI, and on-demand planning tools that add 0 bytes of idle schema overhead to everyday single-agent chats and child workers.

```bash
# Install the plugin, skills, planning tools, and agy-squad CLI
npx --package=agy-squad agy-squad setup

# Check installation and PATH status
npx --package=agy-squad agy-squad status
```

Reload Antigravity Desktop IDE after setup finishes so the planning tools and skills load, then run a prompt directly in Antigravity chat:

```text
/swarm Use swarm-governance to split backend and frontend changes with disjoint scopes
/pr-review
/full-review Decide whether to split src/auth into token and session modules
/day-one-review single-round
```

Agy-Squad runs standalone with native Antigravity, or alongside optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (`2.2.2+`, `2.3.0+` recommended). For PATH setup, local checkouts, Desktop IDE configuration details, and uninstallation, see the [Getting started guide](https://paragon-ux.github.io/Agy-Squad/getting-started/).

## Why squads?

Throw several agents at a repository in native `/swarm` and you get a noisy group chat: every worker shares one append-only board, guesses which files it owns, and writes long summaries straight into everyone else's context. Ad-hoc subagent runs do the same thing to your parent session.

Agy-Squad organizes multi-agent work into **squads**: small, bounded units of domain specialists, an optional lead to review their findings, and an independent auditor to check their execution logs. Your main Antigravity session acts as coordinator and builds one plan up front from an inline prompt or a custom team file.

Each specialist gets:

- Explicit files to inspect or edit.
- Its own local report file on disk.
- An optional role-matched model, checked before launch (faster models for broad sweeps, deeper-reasoning models for leads and auditors).

Work moves through three ordered stages so each role finishes before the next starts:

1. Specialists inspect or edit their assigned files and save detailed findings to disk.
2. If a squad includes a lead, Agy-Squad gathers specialist reports from any isolated branches and wakes the lead only once those files exist. The lead spot-checks cited lines instead of re-reading the codebase.
3. An independent auditor checks worker transcripts against SHA-256 hashes of the cited files and reports. Agy-Squad then writes your final deliverable, clears temporary `scratch/` files, and confirms every child worker and background process has exited.

Because every role hands off findings through ordinary local files, you can swap a lead, replace a squad, or skip transcript auditing on quick exploratory research. When a single agent is faster, Agy-Squad steps aside: small fixes (up to 6 to 8 files) fit `/boost`, 1-to-3 question lookups fit native `research` subagents, and scripted batch jobs fit native workflow runners.

## Read-only subagents without the telephone game

Suppose you want security, architecture, and test reviewers to inspect the exact same files at the same time. Give every worker write access and they risk colliding on disk, even inside `/swarm`. Take write tools away and you hit a different trap: the telephone game. When a read-only agent has no file-write tools and no shell, how does it deliver thorough evidence? Relaying findings through `send_message` or a shared board forces agents to paraphrase, truncate, or dump pages of prose into the parent chat.

Agy-Squad solves that trap by pairing a dedicated read-only subagent (`agy-squad-readonly`, with zero file-write or shell tools) with deterministic transcript collection (`agy-squad collect`). Each specialist finishes reading, sends a short completion pointer, and writes its full report as its final chat response. Once it goes idle, `agy-squad collect` pulls that closing report straight from the recorded transcript onto disk and records its SHA-256 hash. Multiple reviewers can now inspect the same files in parallel without disk collisions, noisy board replies, or lost detail.

## Stopping `/swarm` quota waste with `swarm-governance`

Native `/swarm` is built for tasks where multiple agents edit code or run tests at once. That is also where subscription quota disappears fastest. `swarm-governance` keeps `/swarm` runs disciplined on any multi-agent task (such as splitting a refactor and test suite across backend and frontend, including unattended `agy -p` CI jobs) or alongside the review skills below.

Before and during a `/swarm` run, `swarm-governance`:

- Checks file assignments before launch, warns if read-only teammates overlap on more than 25% of files, and isolates concurrent writers and test runners in git worktrees (resolving child repositories inside monorepos).
- Scans scoped files over 750 lines or 42 KiB ahead of time so worker briefs request bounded line slices instead of full-file reads.
- Keeps long replies off the shared board: workers save findings to local files and post one status line under 500 bytes, while the coordinator updates Antigravity's Swarm UI Overview directly without spawning a summary worker.
- Waits for completion notifications instead of polling (paused swarms sit idle at zero token cost) and lets you switch a rate-limited worker's model in place without losing chat history or worktree edits.
- Separates code review from independent transcript verification, then rescues branch reports and checks that lead summaries preserve specialist reference URLs before cleanup.

### Measured performance vs. `/teamwork`

In a matched-effort evaluation on a two-domain event-relay fixture with six planted defect categories (both arms pinned to `Gemini 4 Hydrogen (High)` on November 15, 2026), governed `/swarm` execution cut turns, log size, and runtime while matching category recall:

| Metric | Antigravity `/teamwork` | Agy-Squad `/swarm` | Difference |
| :--- | :---: | :---: | :---: |
| Wall-clock time | 22m 41s | 6m 30s | 3.49x faster |
| Assistant LLM turns | 319 | 49 | 84.6% fewer |
| Child worker logs | 773.7 KB | 183.6 KB | 76.3% smaller |
| Parent inbox wakeups | 18,322 B | 1,629 B | 91.1% fewer bytes |
| Planted defect categories | 6 / 6 (16 defects) | 6 / 6 (21 defects) | Equal category recall |

Agy-Squad finished in 4 total sessions instead of 9, kept combined end-to-end transcripts to 336.8 KB instead of 801.8 KB, and checked every report against SHA-256 digests and execution logs, whereas `/teamwork`'s own auditor approved fabricated snippets. Transcript and inbox bytes are not billed API token counts, and results vary by task and model. Read [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) for per-agent telemetry, the six planted bugs, and the historical baseline.

## Pairing with Core ACS and ACS-Transcript

Even a well-scoped squad can burn quota if one worker runs a noisy test suite, reads an oversized file whole, or polls a background task in a loop. Agy-Squad runs standalone with native Antigravity, or alongside optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (`2.2.2+`, `2.3.0+` recommended), which separates live-session guardrails from transcript recall across two independent modules.

**Core ACS** (`agy-context` + hook + `RTK`, a CLI output compressor) watches what each individual worker runs and reads. It blocks `/swarm` polling timers before they fire, trims noisy build and test logs through `RTK`, enforces bounded file reads so one verbose worker cannot fill its own context window, and blocks accidental writes to hook, config, and conversation database files.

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
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver) ([docs](https://paragon-ux.github.io/Agy-Context-Saver/)) adds Core ACS and ACS-Transcript for bounded reads, trimmed command output, and transcript recall (optional, 2.2.2 or newer).

## License

MIT License. Copyright (c) 2026 paragon-ux.
