# Getting started (Desktop IDE & CLI)

`Agy-Squad` installs across **Linux, macOS, and Windows** (`Node.js >= 22`, zero external npm dependencies) for **Antigravity Desktop IDE** and the **Antigravity CLI (`agy`)**. Setup registers the plugin, four user-facing skills ([`pr-review`](skills/pr-review.md), [`full-review`](skills/full-review.md), [`day-one-review`](skills/day-one-review.md), and [`swarm-governance`](skills/swarm-governance.md)), lazy MCP planning tools, and the `agy-squad` CLI.

## Compatibility

| Requirement | Supported versions | Check command |
| --- | --- | --- |
| Operating system | Linux, macOS, or Windows (Node 22/24 CI matrix; live `agy` verified on Linux/WSL2) | `node -p "process.platform + ' ' + process.arch"` |
| Node.js | `>= 22.0.0` (22 and 24 tested in CI) | `node --version` |
| Antigravity | Desktop IDE or CLI (`agy`) with `/swarm` or `invoke_subagent`. The maintainer environment runs `agy` 1.6.1 on Linux (WSL2). | `agy --version` |
| Agy-Context-Saver (optional) | `>= 2.3.0` recommended (`>= 2.2.2` supported without `analyze --jq` and with a 150-line spillover cap; adds `RTK` CLI log compression, file/transcript guards, and bounded forensic CLI) | `agy-context status` |

---

## 1. Install via NPX

Run one command to install the plugin, skills, MCP registration, and `~/.gemini/antigravity/bin/agy-squad` CLI shim:

```bash
npx --package=agy-squad agy-squad setup
npx --package=agy-squad agy-squad status
```

- Reload Antigravity Desktop IDE (or start a new `agy` session) if it was open during `setup` so the MCP server and skills load.
- `Agy-Squad` runs standalone by default with zero companion prompts.
- When upgrading to a new release, run `npx --package=agy-squad@latest agy-squad setup`.

### What setup changes on your machine

- Links or copies the plugin bundle into `~/.gemini/config/plugins/agy-squad` (including the four user-facing skills, the read-only subagent, and plugin-scoped `mcp_config.json`).
- Removes any duplicate global `agy-squad` entry from `~/.gemini/config/mcp_config.json` (writing `~/.gemini/config/mcp_config.json.agy-squad.bak` before editing) so plugin-scoped MCP remains canonical.
- Updates `~/.gemini/config/config.json` only if `agy-squad` was explicitly disabled (writing `config.json.agy-squad.bak` first).
- Installs executable `agy-squad` CLI shims in `~/.gemini/antigravity/bin/`.
- Installs **zero** entries in `~/.gemini/config/hooks.json`.

To run `agy-squad` directly without `npx`, add `~/.gemini/antigravity/bin` to your `PATH` (add the command to `~/.bashrc` or `~/.zshrc`, or to your persistent Windows User `PATH`, so future terminals keep it):

=== "macOS / Linux"
    ```bash
    export PATH="$HOME/.gemini/antigravity/bin:$PATH"
    ```

=== "Windows (PowerShell)"
    ```powershell
    $env:PATH = "$HOME\.gemini\antigravity\bin;$env:PATH"
    ```

### Source checkout and maintainer skills (optional)

Cloning the repository gives anyone access to the maintainer skills ([`self-diagnosis`](skills/self-diagnosis.md) and [`platform-fit`](skills/platform-fit.md)), the test suites, and the optional `zensical==0.0.74` docs site (`python3 -m zensical build --clean --strict`):

```bash
git clone https://github.com/paragon-ux/Agy-Squad.git
cd Agy-Squad
npm run setup
npm run preflight
npm test
npm run verify:package
```

After setup from a checkout, `agy plugin list` can omit linked skills from its component summary. Antigravity loads them from the plugin, and `agy plugin validate --strict ~/.gemini/config/plugins/agy-squad` shows the installed skill count.

### Uninstall and backup restore

```bash
# Pause without uninstalling
agy plugin disable agy-squad

# Remove plugin, MCP registration, and CLI shims
agy-squad uninstall

# Remove and merge-restore *.agy-squad.bak config entries (preserves third-party plugins)
agy-squad uninstall --restore-backups

# Or run without PATH configured
npx --package=agy-squad agy-squad uninstall
```

Other plugins, third-party MCP servers, repository `scratch/` outputs, `.bak` backup files, and manual `PATH` entries stay untouched. Reload Antigravity Desktop IDE (or start a new `agy` session) after uninstalling so removed tools and skills clear cleanly.

---

## 2. Run your first skill in Antigravity chat

In everyday sessions, you do not need to write manifest JSON files or run CLI commands by hand. Open Antigravity Desktop IDE (after reloading once) or start `agy`, and run any of these four prompts in chat:

```text
# 1. Review your current branch or PR diff (11 review and security categories)
/pr-review

# 2. Triage a whole repository, subsystem, log bundle, or architectural decision
/full-review Decide whether to split src/auth into token and session modules

# 3. Run a cold first-time-user launch audit
#    Pass "single-round" for a read-only audit, or commit/stash first for "multi-round" auto-fixes
/day-one-review single-round

# 4. Split a large multi-area PR or task across governed /swarm workers
/swarm Use swarm-governance and /pr-review to review this branch by subsystem
```

| Prompt pattern | What happens automatically |
| --- | --- |
| `/pr-review` or `/full-review` | Runs directly on small diffs (`<= 6-8` files), or pairs with `swarm-governance` when you prefix `/swarm` on multi-area reviews |
| `/day-one-review <cadence>` | Packs and tests your project in a clean consumer folder (`single-round` is read-only; `multi-round` and `full launch gate` auto-fix confirmed in-repo bugs on a clean git tree and pause only on architectural tradeoffs) |
| `/swarm Use swarm-governance ...` | Launches overlap-free workers on Turn 1, keeps board posts under `500` bytes, verifies execution traces, and cleans up workers on finish |

---

## 3. What happens during a run

!!! tip
    Add `scratch/` to your repository's `.gitignore` (or `.git/info/exclude`) before running cohorts so temporary `scratch/agy-squad/` reports stay untracked.

1. The planner assigns each worker a dedicated file scope (or parallel read-only subagent lens) and a local report slot under `scratch/agy-squad/`.
2. Each specialist inspects its assigned files and posts a single-line status receipt under `500` bytes instead of pasting a long report onto the shared board:
   ```text
   READY scratch/agy-squad/squad-1/specialist-1/report.md -- gateway/gateway.mjs:10 timingSafeEqual throws RangeError on short hex
   ```
3. The squad lead (or coordinator in flat runs) spot-checks cited `file:line` locations and writes `lead/report.md`. Next, an independent auditor checks worker transcripts to confirm tools ran, and `agy-squad finalize` seals SHA-256 digests into `lead/report.sources.json` (for zero-write `agy-squad-readonly` cohorts, see [Pathway 1 in Core workflows](core-workflows.md#pathway-1-read-only-subagent-cohorts-and-transcript-collection)).
4. The coordinator delivers your synthesized report, cleans up temporary `scratch/` files, and stops all workers and child processes ([Stopping agents](stopping-agents.md)).

!!! note
    When a `/swarm` run launches on Turn 1 and opens the Swarm UI pill (`open_board`), Antigravity Desktop IDE may display `"waiting for my reply"` or `"waiting for user reply"` while workers run in the background. You do not need to send a reply; native Reactive Wakeup wakes the coordinator automatically as soon as workers post `@coordinator` receipts.

---

## 4. Advanced: CLI Planner and Manual MCP Setup

![Six-step swarm lifecycle and dual-verdict gate](assets/swarm-lifecycle.svg)

When scripting CI pipelines or custom orchestrators, you can run `agy-squad` subcommands directly from your terminal (run `agy-squad <command> --help` or see [Manifest and tool contract](tools.md)).

### Generate a `/swarm` plan, audit, and proof bundle

```bash
# 1. Plan a read-only /swarm cohort and save scratch/plan.json (also writes scratch/plan.wave1.json
#    for Wave 1 specialists, plus .wave2.json when using layered leads)
agy-squad plan --mode swarm --read-only --scope src \
  --role "Security" --role "Test Audit" \
  --out scratch/plan.json --replace "Audit authentication flow"

# 2. After Wave 1 specialists finish, write the flat-mode synthesis report at
#    workers[0].synthesisSlot (scratch/agy-squad/squad-task_squad/lead/report.md)
#    containing the Content Verdict line (Wave 2 lead synthesis is skipped in flat runs).
#    Then initialize the bundle record and pre-bound audit-wave (Wave 3) auditor brief
#    (--from-scope hashes scoped files):
agy-squad bundle-init --plan scratch/plan.json --handoffs scratch/handoffs.json \
  --from-scope --digest --out scratch/record.json --replace

# 3. Spawn the emitted auditSwarmAdd payload via swarm{action: "add"}; once audit-task writes
#    its CLEAN report, finalize (or omit --prune first to embed bundle hashes before pruning):
agy-squad finalize scratch/record.json --replace --prune
```

`scratch/handoffs.json` pairs each worker identifier from `scratch/plan.json` with its one-line `<= 500` byte receipt (see [Bundle record and handoffs schemas](tools.md#bundle-record-and-handoffs-schemas)). If you pass `--id-map security=<uuid> --id-map test-audit=<uuid>` to `bundle-init` to bind runtime session UUIDs into `auditSwarmAdd`, set `"sender"` in `scratch/handoffs.json` to those same mapped `<uuid>` values (matching `assignments[].conversationId`); omitting `--id-map` uses the roster names shown below:

```json
[
  {
    "sender": "security",
    "message": "@coordinator READY scratch/agy-squad/squad-task_squad/specialist-1/report.md -- src/auth.js:42 token check verified"
  },
  {
    "sender": "test-audit",
    "message": "@coordinator READY scratch/agy-squad/squad-task_squad/specialist-2/report.md -- auth unit tests cover expiry edge cases"
  }
]
```

Or compile a multi-squad cohort from a workspace manifest file (for zero-write `agy-squad-readonly` subagent transcript collection, see [Transcript collection](tools.md#read-only-transcript-collection-and-companion-policies)):

```bash
agy-squad plan --manifest swarm-manifest.json --mode swarm
```

### Manual workspace MCP registration (optional)

If you skip `agy-squad setup`, you can register the MCP server manually in `.agents/mcp_config.json` (Antigravity loads MCP tools lazily by default, keeping idle chats at `0 B` of tool-schema cost without extra per-tool flags):

```json
{
  "mcpServers": {
    "agy-squad": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/Agy-Squad/mcp/index.js"],
      "env": {
        "AGY_SQUAD_WORKSPACE": "/absolute/path/to/workspace"
      }
    }
  }
}
```

---

## When to use Agy-Squad vs. alternatives

| Tool | Best when... | Use Agy-Squad instead when... |
| --- | --- | --- |
| **Native `/swarm` alone** | You want open-ended collaboration on the shared board without formal gates | You want disjoint scopes, worktree report collection before `kill`, `< 500 B` receipts, and SHA-256 bundles |
| **Antigravity `/boost`** | You are fixing a bug or building a feature in one area (`<= 6-8` files) | You are splitting a review or change across multiple subsystems |
| **Antigravity `run_workflow`** | You are fanning out a scripted batch job (`10-50+` items) returning JSON | You want completed reports preserved if one worker fails, or transcript audits |
| **Antigravity `/teamwork`** | You want a long autonomous multi-milestone campaign | You want fast 2-to-4 worker cohorts, `< 500 B` wakeups, and [PR Review Standard `v1.5.0`](skills/pr-review.md) review tables ([Benchmarks](benchmarks.md)) |
| **Native `invoke_subagent`** | You need 1 to 3 quick read-only `research` lookups | You want manifest scopes, local report slots, and bundle verification |
| **[Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator) (`/orchestrate`)** | You want single-coordinator coupled coding, live browser checks, and linear cold-context review with zero MCP or hook overhead | You want governed `/swarm` boards, turnkey `/pr-review`, `/full-review`, or `/day-one-review`, or SHA-256 + transcript-audited evidence bundles |

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `'agy-squad run' was retired` | Use `agy-squad plan` with native `/swarm` (the legacy PTY launcher was removed). |
| Desktop IDE cannot start `agy-squad` MCP (`spawn node ENOENT` or Node `< 22`) | Re-run `npx --package=agy-squad@latest agy-squad setup` from a shell with Node `>= 22`, check `agy-squad status`, and reload the IDE. |
| Large `read_file` denied when optional `Agy-Context-Saver` is installed | Search first with `grep_search`, `find_by_name`, or `rg`, then pass `StartLine`/`EndLine` slices (`<= 800` lines) to `read_file`. |
| `agy-squad plan --swarm-pane-out .../.system_generated/swarm/plan.json` denied when `Agy-Context-Saver` is installed | ACS's shell guard blocks `.system_generated/` paths in `run_command`. Write `.system_generated/swarm/plan.json` through the MCP tool `squad_planner({ swarmPaneOutPath })` or native `write_file` instead. |
| `Requested explicit model ... cannot be pinned under executionMode 'subagent'` | Use `--mode swarm` (`executionMode: "swarm"`) to pin exact model IDs; Agy-Squad's `subagent` planner mode compiles only `inherit`, `flash`, `flash_lite`, or `pro`. |
| Swarm UI board feels slow after multiple waves | Start a fresh Antigravity conversation per major `/swarm` wave ([Shared swarm board limits](concepts.md#shared-swarm-board-and-channel-limits)). |
| Worker stops responding | Check `swarm status` or `manage_subagents` for a pending permission prompt, or stop stuck processes ([Stopping agents](stopping-agents.md)). |
