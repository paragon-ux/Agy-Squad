# Stopping agents

`Agy-Squad` uses Google Antigravity's native stop controls and separates evidence collection and `scratch/` cleanup from worker termination.

## How to pause, resume, or stop a run (Desktop IDE & CLI)

Use plain chat messages or Antigravity's built-in agent panels whenever you want to pause or cancel an active run:

| What you want to do | What to type or click | What happens to quota and files |
| --- | --- | --- |
| **Pause a `/swarm` run** | Reply `"Pause the swarm"` in chat | The coordinator posts `[done]` to cancel background monitor crons so the parked swarm costs **zero idle tokens** while keeping worker history and worktrees intact |
| **Resume a paused `/swarm`** | Reply `"Resume the swarm"` in chat | The coordinator wakes leads and workers top-down so each agent continues from where it left off without rushing partial reports |
| **Stop all agents right now** | Reply `"Stop all agents now"` in chat, or stop workers from the Swarm UI / CLI `/agents` panel | The coordinator terminates `/swarm` workers (including `monitor`) or subagents right away without waiting on bundling; already-saved `scratch/` reports stay on disk, while uncollected edits inside isolated `share` or `branch` worktrees are discarded |
| **Start a fresh `/swarm` wave** | Open a new Antigravity conversation | Gives your next wave a clean `/swarm` board because Antigravity keeps retired worker entries in the previous conversation's history |

!!! warning
    Right after Turn 1 launches `/swarm` workers and emits `open_board`, the Antigravity UI may show `"waiting for my reply"` or `"waiting for user reply"` while workers run. Leave the chat idle unless you want to intervene; native Reactive Wakeup wakes the coordinator automatically when a worker posts `@coordinator` or `swarm_monitor` fires (never schedule a polling timer on `/swarm`).

## Coordinator teardown order for `/swarm` and subagents

When you ask to stop or kill workers early, the coordinator calls `swarm{action: "kill", name: "<worker>"}` (including `monitor`) or `manage_subagents(Action='kill', ConversationIds=[...])` right away and never delays a user-requested stop for bundling, auditing, or worktree merges.

When a run finishes normally, the coordinator collects and verifies reports **before** terminating workers so isolated worktrees and local slots are not deleted early:

| Step | Native `/swarm` workers | `invoke_subagent` cohorts |
| --- | --- | --- |
| **1. Preserve evidence** | Confirm `lead/report.md`, specialist reports, and `integrity_auditor` reports exist under `scratch/agy-squad/` (or collect them from `share`/`branch` worktrees first). | Check `/agents` or `manage_subagents(Action='list')` for pending approvals or still-running children before stopping silent subagents. |
| **2. Bundle and verify** | Run `agy-squad collect` (when isolated), `bundle-init --digest`, and `agy-squad finalize <record.json> [--prune [--keep-reports]]` (or granular `fingerprint`, `inspect`, `digest`, `bundle`, `verify`, `prune`). | Run `agy-squad bundle-init --digest` and `agy-squad finalize <record.json> [--prune]` (and `rm -rf scratch/agy-squad` after archiving findings into `docs/reviews/<slug>.md` on `self-diagnosis` runs). |
| **3. Stop workers and monitors** | Post `[done] <summary>` (no `@`) whenever queued worker work finishes (both before pausing for user input and before shutdown), then call `swarm{action: "kill", name: "<worker>"}` for every worker **and `monitor` (or any `monitor-*` peer from `swarm status`)** when ending the session (`kill` stops the `*/3` cron at once and deletes `share` or `branch` worktrees). Emit verbatim `open_board` on launch turns, resume turns, and when asked what an active swarm is doing, without repeating it on routine wakeups. | Use the CLI `/agents` panel or `manage_subagents(Action='kill', ConversationIds=[...])` with the conversation IDs recorded at launch. |
| **4. Run the closure check** | Complete the 4-check runtime closure gate below (`swarm status`, `manage_subagents`, `manage_task`, child OS commands). | Confirm child sessions stopped, `manage_task` reports zero active tasks, and any child OS commands exited. |

## Four-check runtime closure checklist

`agy-squad finalize`, `agy-squad bundle`, and `agy-squad verify` validate SHA-256 digests on disk rather than live Antigravity processes. Coordinators run all four checks before ending a governed session:

1. Call `swarm{action: "status"}` on `/swarm` runs and confirm every non-coordinator member (including `monitor` or any `monitor-*` peer) reports `state: "killed"`, `killed: true`.
2. Call `manage_subagents(Action='list')` when exposed and confirm `0 active subagent(s): []`.
3. Call `manage_task(Action='list')` and confirm `No background tasks are currently running.` so no `swarm_monitor` crons or timers linger.
4. Confirm any builds, dev servers, or watchers started by agents during the run have exited.

See [Roles, skill workflows, and runtime closure](roles-and-workflows.md#3-runtime-closure-checklist-and-hook-boundary) for the cross-skill role map and hook boundary.

!!! note
    `swarm{action: "kill"}` stops workers permanently and deletes their `share` or `branch` worktrees, **but retired (`killed: true`) entries and prior messages stay on that conversation's append-only `/swarm` board** (and host channels cannot be enabled from repo config when `swarm` omits `action: "channel"`). Start a new Antigravity conversation per major wave for a fresh Swarm UI board ([Shared swarm board and channel limits](concepts.md#shared-swarm-board-and-channel-limits)).

## Evidence checkpoints and command cleanup

- Inspect `/agents` or `swarm{action: "status"}` at an agreed checkpoint (`10` minutes by default) if a child worker goes quiet, catching pending tool approvals or stuck loops early.
- Confirm that stopping an agent also stops any background server or watcher it launched, using bounded test timeouts where possible.
- Preserve any partial `report.md` already written when aborting a stuck worker early, and note agent cleanup and command cleanup separately in run notes.
- Follow the [Three-scope evidence retention and teardown contract](core-workflows.md#4-three-scope-evidence-retention-and-teardown-contract) on `self-diagnosis` runs before pruning bundles or clearing `scratch/agy-squad/`.
