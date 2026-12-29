# Agy-Squad

Unstructured multi-agent runs in **Google Antigravity** (`agy` and Desktop IDE) burn subscription quota quickly when workers re-read overlapping files, broadcast long replies across the `/swarm` board, and spend extra turns checking unverified claims.

`Agy-Squad` turns `/swarm` and subagents into a governed division of labor with separate file scopes, turnkey review commands, and SHA-256 verification across Linux, macOS, and Windows (`Node.js >= 22`, zero external npm dependencies). In an early matched run against `/teamwork` paired with optional `Agy-Context-Saver 2.0.1` (`N=1` on one fixture; transcript bytes, not billed tokens), `Agy-Squad` cut assistant LLM turns by **`84.6%` (`49` vs. `319`)**, end-to-end transcripts by **`58.0%` (`336.8 KB` vs. `801.8 KB`; worker transcripts `76.3%` smaller)**, parent wakeup bytes by **`91.1%`**, and wall-clock time by **`3.49x` (`6m 30s` vs. `22m 41s`)** with equal `6/6` defect-category recall (`21` vs. `16` itemized defects; [Features](features.md), [Benchmarks](benchmarks.md)).

![Agy-Squad, Antigravity, Core ACS, and ACS-Transcript architecture](assets/architecture-overview.svg)

## Quickstart

=== "NPX"
    ```bash
    npx --package=agy-squad agy-squad setup
    ```

=== "Local checkout"
    ```bash
    npm run setup
    ```

=== "Check status"
    ```bash
    agy-squad status
    # Or without editing PATH:
    npx --package=agy-squad agy-squad status
    ```

Reload Antigravity Desktop IDE after setup finishes so the lazy MCP planning tools (`0 B` idle schema cost) and skills load, then run a skill directly in Antigravity chat:

```text
/pr-review
/full-review Decide whether to split src/auth into token and session modules
/day-one-review single-round
/swarm Use swarm-governance and /pr-review to review this branch by subsystem
```

## Start here

| Guide | What you will find |
| --- | --- |
| [Features and capabilities (Tiers 1 to 4)](features.md) | Ranked breakdown of quota savings, parallel read-only subagents, custom workflow extensibility, quota failover, and clean closure |
| [Getting started](getting-started.md) | Prerequisites, `npx` install, copy-paste chat prompts, `PATH` setup, and clean uninstall |
| [Core workflows](core-workflows.md) | Read-only subagent cohorts, wave-staged `/swarm` execution, structured reviews, and scratch cleanup |
| [Roles and skill workflows](roles-and-workflows.md) | Side-by-side `/swarm` role diagram and how [`pr-review`](skills/pr-review.md), [`full-review`](skills/full-review.md), [`day-one-review`](skills/day-one-review.md), and [`swarm-governance`](skills/swarm-governance.md) compose |
| [Concepts and terminology](concepts.md) | Plain-English definitions for cohorts, report slots, one-line status receipts, and SHA-256 bundles |
| [Manifest and tool contract](tools.md) | Complete MCP schemas, CLI subcommands, flags, and JSON record formats |
| [Stopping agents](stopping-agents.md) | How to pause, resume, or stop running agents in Desktop IDE and `agy` CLI |
| [Benchmarks](benchmarks.md) | Matched-effort `/swarm` comparison against Antigravity `/teamwork` with per-agent turn and byte telemetry |

## Two execution pathways and custom workflow extensibility

- Runs multiple read-only review lenses across the exact same files at once using dedicated read-only subagents with zero file-write and zero shell tools, achieving linear `O(N)` scaling without shared-board chatter and collecting reports straight from worker transcripts ([Core workflows](core-workflows.md#pathway-1-read-only-subagent-cohorts-and-transcript-collection)).
- Launches governed read/write `/swarm` and subagent tasks (`swarm-governance`) on Turn 1, flags large files in worker briefs so agents read focused line slices, isolates concurrent writers in git worktrees, stages Wave 1 specialists before Wave 2 cite-check leads and independent trace auditors, caps board receipts at `<= 500 B`, and populates the Swarm UI Overview at zero LLM token cost. See [Roles and skill workflows](roles-and-workflows.md) for the side-by-side `/swarm` role diagram.
- Lets you author custom manifests with `flat`, `layered`, or `mixed` topologies (plus fast inline `flat` tasks), distinct `Gemini 4` models per role, hot-swappable leads, and an optional lightweight research mode, while source checkouts also include [`self-diagnosis`](skills/self-diagnosis.md) and [`platform-fit`](skills/platform-fit.md) to measure and shrink harness cost per task.

![Tier 1: Quota savings and collision-free read-only subagents](assets/tier-1-quota-and-readonly.svg)

## Optional companion: Agy-Context-Saver (ACS)

`Agy-Squad` runs 100% standalone with native Antigravity. Pairing it with optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (**ACS**, `2.2.2+` supported, `2.3.0+` recommended) splits live-session protection and transcript recall across two independent modules that complement `Agy-Squad`'s team scoping:

- **Core ACS** (`agy-context` + hook + `RTK`, a CLI output compressor) trims noisy build and test logs, enforces bounded line-slice `read_file` calls, blocks `/swarm` polling timers, and guards protected hook, config, and conversation database files.
- **ACS-Transcript** (`agy-context transcript`) governs child transcript access across 5 permission tiers, isolates cold reviewers from parent or teammate chats while keeping each worker's own memory across compactions, and gives Wave 3 auditors scoped access (exact tool-call extraction, bounded `jq` queries, auditor allowlists, and redacted exports) without exposing unrelated sessions ([Companion transcript access](skills/swarm-governance.md#companion-transcript-access-and-wave-3-audits), [Transcript collection](tools.md#read-only-transcript-collection-and-companion-policies)).

```bash
npx --package=agy-context-saver@latest agy-context setup
```

## Related projects

`Agy-Squad`, `Agy-Orchestrator`, and `Agy-Context-Saver` are standalone Google Antigravity plugins that work alone or together:

- **[Agy-Orchestrator](https://paragon-ux.github.io/Agy-Orchestrator/):** Pure skill (`0` hooks, `0` MCP) for single-coordinator coupled coding, live browser checks, and linear cold-context review via `/orchestrate`.
- **[Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/):** Optional global `PreToolUse` hook, `RTK` output compression, and local transcript engine running underneath any session.
