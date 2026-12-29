# Manifest and tool contract

Agy-Squad exposes two MCP tools (`dispatch_squad` in `mcp/dispatch.mjs` and `squad_planner` in `mcp/planner.mjs`) alongside the offline governance CLI (`bin/agy-squad.mjs`, backed by `mcp/briefs.mjs`, `mcp/handoffs.mjs`, and `mcp/verdicts.mjs`).

## `dispatch_squad` (`mcp/dispatch.mjs`)

`dispatch_squad` is the `invoke_subagent` compiler and returns a JSON object with a native `Subagents` array. Each call compiles one stage.

| Argument | Purpose |
| --- | --- |
| `squadId` | Required. Use `all_l1` for working leads, `integrity_auditor` (or `integrity_auditor:<targetSquad>`) for the canonical flat independent integrity auditor, or a squad ID for that squad's specialists. Legacy `adversarial_l1`, `adversarial_flat`, and `adversarial_review` stages have been removed. |
| `manifestPath` | Optional. A relative or absolute path inside the configured workspace. Symlinks must also resolve inside the workspace. |
| `workspace` | Optional. Active repository directory path; overrides MCP initialize roots, `AGY_SQUAD_WORKSPACE`, and server `cwd` when running from a global plugin install. |

`mcp/index.js` captures MCP `initialize` workspace roots (`workspaceFolders`/`rootUri`/`rootPath`) as the session default and passes `args.workspace`, that initialize root, `AGY_SQUAD_WORKSPACE`, or `process.cwd()` into `mcp/dispatch.mjs` and `mcp/planner.mjs`. If explicit and session roots are absent and `process.cwd()` resolves inside an installed `Agy-Squad` plugin directory (`isInstalledPluginDir`), `mcp/index.js` fails closed and asks for an explicit `workspace` path. With no explicit `manifestPath`, `dispatch_squad` searches for `task-01-manifest.json`, `swarm-manifest.json`, `.scratch/swarm-manifest.json`, and `suite-manifest.json` in that order and loads the first valid squad manifest. `agy-squad setup` installs the plugin into `~/.gemini/config/plugins/agy-squad` (auto-discovering `skills/` and `mcp_config.json`, while sweeping any duplicate global `agy-squad` MCP entry).

## `squad_planner` (`mcp/planner.mjs` & `agy-squad plan`)

![squad_planner and dispatch_squad inputs, checks, and outputs](assets/manifest-and-modes.svg)

`squad_planner` pairs Agy-Squad governance with Antigravity native `/swarm` (`executionMode: "swarm"`, default) or `invoke_subagent` (`executionMode: "subagent"`), replacing the retired `agy-squad run` PTY launcher. Provide **exactly one** of `manifestPath`, `manifest` (inline `{ squads }`), or `task` (plus optional `scopeFiles`, `roles`, `readOnly`, `roleScopes`), alongside optional `workspace` (active repository root when MCP `cwd` differs from your repo), `readOnlySubagent` (uses the packaged `agy-squad-readonly` type for read-only specialists; requires `executionMode: "subagent"`), `squadId` (omit to plan all squads; `all_l1` is valid only in `dispatch_squad`/`agy-squad dispatch`), `topology` (`flat` | `layered`), `executionMode`, `model`, `workspaceIsolation` (`inherit` | `share` | `branch`), `includeIntegrityAuditor`, `reportRoot`, `knownModels`, `occupiedWorkerNames`, `boardSince`, `boardSeqs`, `outPath`, `swarmPaneOutPath`, `emitWave` (`1` | `2` | `3`), `replace`, and `compact`. `topology.defaultBias` describes default selection: inline `task` requests always compile as a single `flat` squad, manifests where all squads define `lead` compile `layered` waves (`waves: { wave1, wave2, wave3 }`), and multi-squad manifests mixing squads with `lead` and squads without `lead` compile `compiledPattern: "mixed"` when `topology` is omitted (passing `topology: "flat"` strips leads; passing `topology: "layered"` requires leads on all squads; `topology: "mixed"` is not a flag value).

### Scope overlaps, slice hints, and model provenance

- Under `executionMode: "swarm"`, `mcp/planner.mjs` compiles `swarmAdd` entries with explicit per-role or cohort `model` IDs, validates pinned IDs in `< 10 ms` against `knownModels` (`--known-model` from `swarm{action: "models"}`), and instructs live confirmation via `swarm{action: "status"}`. Under `executionMode: "subagent"`, Agy-Squad's planner compiles only `inherit`, `flash`, `flash_lite`, or `pro`; `modelProvenance` records when a non-subagent model ID falls back to `inherit`.
- `mcp/planner.mjs` scans up to 128 scoped files on disk in `< 10 ms`, injects `Large files (slice <=600L, <45KiB)` line and byte hints into briefs for files exceeding `750` lines or `42 KiB`, and partitions scope overlaps in `O(S log S)` time (including symlinks through non-existent paths) across writable `topology.siblingOverlaps`, sequential `topology.leadSpecialistOverlaps`, and read-only `topology.readerSiblingOverlaps` (warning when read-only siblings share `> 25%` of files or duplicate paths).
- Compilation emits `workers`, `integrityAuditPlan`, and copy-pasteable `verificationPipeline` shell commands without copying `.system_generated/` transcripts into `scratch/`; `agy-squad bundle-init --plan <plan.json>` derives `<bundle-record.json>` directly from `plan.workers` (with optional `--provenance` or `--id-map` overrides).

!!! note
    `mcp/index.js` uses newline-delimited UTF-8 JSON-RPC 2.0 over `stdio` (one message per line with no embedded newlines; non-MCP error output goes to `stderr` only), validates request IDs (`typeof id === "string"` or `Number.isSafeInteger(id)`; otherwise `-32600`), decodes frames with fatal UTF-8 (`-32700` on invalid UTF-8), and drains `stdout` cleanly on `stdin` EOF. Its `tools/list` `inputSchema` definitions omit `$schema` (defaulting to JSON Schema 2020-12 with `type: "object"`, `additionalProperties: false`, and `oneOf` on `squad_planner`), while `tools/call` returns JSON-RPC `-32602` (`Invalid params`) for malformed params, unknown tool names, or non-object `params.arguments`, and `{ isError: true }` inside tool results for schema, workspace, or manifest validation errors.

## Manifest (`mcp/briefs.mjs` & `mcp/dispatch.mjs`)

```json
{
  "squads": {
    "storage_architecture": {
      "workerPrefix": "stor",
      "lead": {
        "role": "Storage Lead",
        "objective": "Cite-check specialist storage findings and issue Content Verdict",
        "scopeFiles": ["src/storage.js", "src/wal.js"],
        "readOnly": true,
        "model": "gemini-4-pro"
      },
      "specialists": [
        {
          "role": "WAL Reviewer",
          "objective": "Audit write-ahead log durability and crash recovery",
          "scopeFiles": ["src/wal.js"],
          "readOnly": true,
          "model": "gemini-4-flash"
        }
      ]
    },
    "api_surface_sweep": {
      "workerPrefix": "api",
      "specialists": [
        {
          "role": "Route Sweep",
          "objective": "Check request validation across HTTP handlers",
          "scopeFiles": ["src/routes"],
          "readOnly": true,
          "model": "gemini-4-flash-lite"
        }
      ]
    },
    "integrity_auditor": {
      "specialists": [
        {
          "role": "Trace Auditor",
          "objective": "Verify worker tool traces and Evidence Digests across squads",
          "scopeFiles": ["scratch/agy-squad"],
          "model": "gemini-4-pro"
        }
      ]
    }
  }
}
```

Compile this mixed, heterogeneous-model manifest against the host's live model list before spawning workers:

```bash
# Omit --topology so storage_architecture runs layered (Wave 1 -> Wave 2) while api_surface_sweep runs flat:
agy-squad plan --manifest swarm-manifest.json --mode swarm \
  --known-model gemini-4-pro --known-model gemini-4-flash --known-model gemini-4-flash-lite \
  --out scratch/plan.json --replace
```

### Manifest structure rules

- Compiling one working squad (`--squad <id>`) validates its specialists and its own `lead` (when defined) without rebuilding unrelated sibling squads.
- Inline `task` + `--role` (plus optional `--read-only` or `--role-scope <role=path>`) always compiles one `flat` squad (`task_squad`); use a manifest (`--manifest` or inline `manifest`) whenever workflows need `layered` or `mixed` topologies, per-role `Gemini 4` `model` pinning, `workerPrefix`, custom per-worker `instructions`, or multiple squads. Passing `roles`, `scopeFiles`, `readOnly`, or `roleScopes` alongside `manifest`/`manifestPath` is rejected.
- Multi-squad manifests compile `compiledPattern: "mixed"` automatically when some squads define `lead` and others omit `lead` and `--topology` is omitted. Passing `--topology flat` validates and strips all `lead` blocks; passing `--topology layered` requires every working squad to define a `lead` block; passing `--topology mixed` throws a validation error.
- Each working squad accepts an optional `workerPrefix` (`1..16` ASCII alphanumeric, `-`, or `_` characters starting with a letter or digit) to keep `/swarm` 24-character worker names (`<prefix>-lead`, `<prefix>-<role>`) readable when `squadId` is long.
- `children` is an alias for `specialists` (a squad cannot define both). You can place lead fields directly on the squad object instead of under `lead`, provided you do not mix both forms. `all_l1` and retired `adversarial_*` keys cannot be used as squad IDs. Exact `integrity_auditor` and `integrity_auditor-<targetSquad>` keys are allowed as optional flat Wave 3 auditor overrides (define custom `model` or `instructions` inside a `specialists` or `children` array) and are filtered out of working squads; malformed or case-variant `integrity_auditor*` keys are rejected.
- Agent fields in `mcp/briefs.mjs` plus `readOnly` in `mcp/planner.mjs` accept camelCase and non-conflicting PascalCase aliases compared with `util.isDeepStrictEqual`.
- Code enforces `MAX_SWARM_NAME_LENGTH = 24` chars (deduplicated with `-2`, `-3`, ...; pass `occupiedWorkerNames` / `--occupied-worker` across multi-wave `/swarm` additions), `squad-<encodeURIComponent(id)>` directory names `<= 255` UTF-8 bytes, `reportPath()` slot headroom `<= 451` UTF-8 bytes (`PARTIAL <path> ` plus separator, reserving `33` B for `@<24-char-name> [done] ` and `16` B minimum observation within `<= 500` B), and `MAX_STDIO_PAYLOAD_BYTES = 10 MiB` (`AGY_MAX_STDIO_PAYLOAD_BYTES`). See [Scaling swarms, custom role configurations, and limits](roles-and-workflows.md#4-scaling-swarms-custom-role-configurations-and-limits).

### Agent field contract

| Field | Requirement | Rules and defaults |
| --- | --- | --- |
| `objective` | Required | Plain task statement for the worker, lead, or auditor override. |
| `scopeFiles` | Required (`>= 1`) | Workspace-relative files or directories without trailing `/` (`"."` and `"docs"` are valid; `"docs/"`, absolute paths, `\` separators, `.` or `..` segments, and newlines are rejected). |
| `role`, `instructions`, `expectedDeliverable` | Optional | Optional role label, custom guidance, and deliverable description. Custom `integrity_auditor` `instructions` are preserved literally during `bundle-init` path binding; pass `<rel-record>` and `<rel-slot>` as standalone shell arguments (for `jq`, use `jq --arg record <rel-record> 'select(.recordPath == $record)' ...`). |
| `readOnly` | Optional | Boolean (`ReadOnly` alias supported). Exempts read-only specialists or leads from writable overlap checks, enables `> 25%` reader-sibling overlap warnings, and injects read-only brief rules. |
| `typeName` | Optional | Defaults to `self`. Disallowed presets (`research`, `browser`, `image-generator`) are rejected. The packaged `agy-squad-readonly` type is valid only for read-only specialists under `executionMode: "subagent"`. |
| `model` | Optional | Under `squad_planner` / `agy-squad plan --mode swarm`, pins any explicit host or `Gemini 4` model ID per specialist, lead, or `integrity_auditor` in `swarmAdd.model` (validated in `< 10 ms` when `--known-model` / `knownModels` is supplied; defaults to coordinator model when omitted). Under `--mode subagent` or `dispatch_squad`, pins `inherit`, `flash_lite`, `flash`, or `pro` directly and coerces other explicit IDs to `inherit` with a `warnings[]` / `modelProvenance` notice. |
| `workspace` | Optional | Manifest agent `workspace` must be `inherit` in both `dispatch_squad` and `squad_planner` (configure `/swarm` worktree isolation via top-level `workspaceIsolation` / `--workspace-isolation`). |

## Stages and Pointer-Over-Wire

1. Call `squad_planner` (MCP `/swarm` primary flow; omit `squadId` to compile all working squads with optional `topology`, `workspaceIsolation`, `boardSince`, and `boardSeqs`) or `dispatch_squad` (`invoke_subagent` fallback via `all_l1` or a squad ID). Review the compiled payload, pass each entry verbatim, and record the operator, shared workspace, acceptance criteria, report slots, `<ownSeq>` cursor, and native child IDs from launch receipts.
2. Have each writable or `/swarm` worker write one evidence report at `scratch/agy-squad/squad-<encoded-id>/lead/report.md` or `specialist-N/report.md` (or under custom `reportRoot`). Keep slot `report.md` paths absent before launch (never pre-create empty `report.md` files, which collide with `no overwrite` briefs and `NO_REPORT` loose-file rejection), use fresh squad IDs on retries, include source locations or command outputs with exit codes, and preserve contradictions or gaps.
3. Require each child to send one single-line receipt of at most `500` UTF-8 bytes accepting optional leading `@mention` prefixes and an optional `[done]` token (`@coordinator [done] READY <slot> - <obs>`) plus spaced ASCII ` - ` or ` -- ` alongside Unicode `U+2014`: `READY <report-path> -- <concrete observation>`, `PARTIAL <report-path> -- <observation and blocker>`, or `NO_REPORT -- <reason>`.
4. Wait via Reactive Wakeup, then inspect `/agents` or `swarm{action: "status"}` at the evidence checkpoint (`10` minutes by default). Extend work showing progress, allow for approval waits, and redirect or stop work stuck on identical output.
5. Spawn Wave 2 squad leads after Wave 1 specialist `READY` receipts arrive on disk (under `share` or `branch`, run `agy-squad collect --plan scratch/plan.json --handoffs scratch/handoffs.json` and merge writable worker diffs first). Each squad lead (or flat-mode coordinator) reads specialist reports first, spot-checks cited `file:line` claims against final files, and writes a single `Content Verdict` line using the [content verdict format](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/swarm-governance/references/bundling-and-wire-format.md#canonical-auditor-slots-and-verdicts).
6. Run the flat independent integrity auditor after working squads finish:
   - On `/swarm`, spawn `audit-<id>` (`scratch/agy-squad/squad-integrity_auditor/specialist-1/report.md` for single-squad plans or `scratch/agy-squad/squad-integrity_auditor-<targetSquad>/specialist-1/report.md` for multi-squad plans) using `auditSwarmAdd` from `agy-squad bundle-init --digest` with `--out <record.json>` or `--all-squads`. On `invoke_subagent`, call `dispatch_squad({ squadId: "integrity_auditor:<targetSquad>" })` (or `integrity_auditor` for single-squad manifests). Each auditor records `Target Squad: <targetSquad>`, `Evidence Digest: <64-hex>`, and strictly `Integrity Verdict: CLEAN` or `Integrity Verdict: INTEGRITY VIOLATION`. Legacy `adversarial_l1`, `adversarial_flat`, and `adversarial_review` stages have been removed.
   - `agy-squad bundle <record.json>` (and `agy-squad finalize <record.json>`) enforces `requireIntegrityAudit: true` by default (pass `--allow-unaudited` or `requireIntegrityAudit: false` to opt out), hashes all matching integrity audit reports into v2 `lead/report.sources.json` (`auditPolicy`: `"required"` | `"unaudited-explicit"`), and guards against silent overwrites (`--replace` / `--predecessor <sha256>`).

File scope in a brief describes the worker's assigned target paths; host-level write enforcement remains controlled by Antigravity permissions and workspace isolation.

## Governance CLI & report cleanup (`agy-squad`, `mcp/handoffs.mjs`, `mcp/verdicts.mjs`)

Run `agy-squad <command>` from the shared workspace root (inside a local `Agy-Squad` source checkout, you may also run `node bin/agy-squad.mjs <command>`; run `agy-squad help [<command>]` or `agy-squad <command> --help` for focused flags and examples; `mcp/handoffs.mjs` is the underlying JS library module whose standalone CLI entrypoint has been retired). Leading `./` workspace-relative paths (for example, `./docs/tools.md`) and Windows `\` relative paths on `win32` (for example, `.\scratch\record.json`) are normalized uniformly at the CLI boundary across downstream verbs (`plan`, `bundle-init`, `fingerprint`, `inspect`, `digest`, `bundle`, `verify`, `finalize`, `prune`, `verdict`, and `collect`), while internal JSON/API contracts keep canonical POSIX `/` paths. Generated `verificationPipeline` and `auditSwarmAdd` command templates emit POSIX `sh`/`bash`/`zsh` single-quoted arguments (`'...'` with `'\''` apostrophe escaping), which also parse as literal strings in Windows PowerShell when paths contain no apostrophes (in `cmd.exe` or PowerShell paths containing `'`, pass native argv arrays or adjust quoting for that shell). Flat and `task` plans also emit `workers[i].synthesisSlot` pointing to the coordinator-authored `lead/report.md` path. Bundling and pruning support both default (`scratch/agy-squad/squad-<id>/`) and custom `reportRoot` layouts.

### CLI subcommands

| Command | Purpose and inputs |
| --- | --- |
| `setup [--check]` | Installs or synchronizes the native plugin, 4 shipped user-facing skills (`pr-review`, `full-review`, `day-one-review`, `swarm-governance`), plugin `mcp_config.json`, and `agy-squad` CLI shims (`install` is an alias; `--check` runs read-only preflight validation of Node `>= 22`, required runtime modules including `agents/agy-squad-readonly.md`, docs, skills, config JSON, and install parity; zero companion probes). |
| `status [--json]` | Checks Node `>= 22`, live plugin link, `package.json`/`plugin.json` version parity, runtime modules (`agents/agy-squad-readonly.md` + `mcp/*`), installed skills (and absence of maintainer-skill leaks), docs, canonical plugin MCP registration, config enabled state, and CLI shim / `PATH` status (zero companion probes). MCP registration is checked on disk. Setup selects the launcher using a Node version probe. |
| `uninstall [--restore-backups]` | Removes the plugin link, MCP registration, CLI shims, and stale schema caches, and reminds you to reload Antigravity Desktop IDE; `--restore-backups` performs a validated key-scoped merge-restore of prior backups. |
| `restore-backups` | Performs a validated key-scoped merge-restore of `Agy-Squad` entries from namespaced backups (`mcp_config.json.agy-squad.bak` / `config.json.agy-squad.bak`, with read-only fallback on legacy `*.bak` files), preserving third-party plugins and foreign MCP servers. |
| `dispatch (--squad <id> \| <id>) [--manifest <path>] [--workspace <dir>]` | Exposes `dispatch_squad` (`mcp/dispatch.mjs`) for `invoke_subagent` cohorts (`all_l1`, `<squadId>`, or `integrity_auditor[:<target>]`). |
| `plan (--manifest <path> \| "<task>") [--out <plan.json>] [--swarm-pane-out <path>] [--emit-wave <1\|2\|3>] [--replace] [--compact] [--workspace <dir>] [options]` | Exposes `squad_planner` (`mcp/planner.mjs`) from the CLI. Under `--mode swarm` (default), `--out <plan.json>` writes the plan plus `<base>.wave1.json` and `<base>.wave2.json` sidecars and prints a compact summary with `swarmPane` and `waveFiles` (`--swarm-pane-out <path>` writes `swarmPane` directly; `--emit-wave 1\|2\|3` prints one `/swarm` wave slice; wave sidecars and `--emit-wave` are `/swarm`-only). |
| `collect (--plan <plan.json> \| --record <record.json> \| --squad <id>) [--handoffs <json> \| --from <worktree-dir>...]` | Collects non-empty report slots from `/swarm` `share` or `branch` worktrees (`wt="<dir>"` receipts or `--from`, verified via `git rev-parse --git-common-dir` before `swarm kill`) or materializes `agy-squad-readonly` subagent reports from `transcript_full.jsonl` (bound via `--id-map`, `--provenance`, or `--record`) and restrictive-policy `Agy-Context-Saver` JSON (`--transcript-json <slot=json>`). Supports `--workspace`, `--report-root`, `--from-transcript`, `--overwrite`, `--dry-run`, `--strict`, and `--allow-empty`; see [Read-only transcript collection and companion policies](#read-only-transcript-collection-and-companion-policies). |
| `bundle-init --plan <plan.json> [--squad <id> \| --all-squads] [options] [<verified-file>...]` | Generates one (`--out <record.json>`) or all (`--all-squads [--out-dir <dir>]`) squad `bundle-record.json` files from `plan.workers` (`--from-scope` fingerprints up to 256 non-wildcard scoped files). Pairing `--digest` verifies `Content Verdict` and computes the 64-hex `Evidence Digest`, and when combined with `--out <record.json>` or `--all-squads`, also emits pre-bound `auditSwarmAdd` (plus `auditSwarmAdds` when multiple auditors target the squad); pass `--id-map <worker=uuid>` (or `--provenance`) on `/swarm` runs so `u1,u2` in `auditSwarmAdd.brief` binds to worker session UUIDs. |
| `verdict [--workspace <dir>] [--integrity] <report.md>` | Calls `mcp/verdicts.mjs` (`parseContentVerdict` or `parseIntegrityVerdict`) to parse a strict single-line `Content Verdict` (legacy alias `Verdict: ...`), or `Integrity Verdict: CLEAN\|INTEGRITY VIOLATION` with `--integrity` (also validating and emitting `targetSquad` and `evidenceDigest` when present), rejecting hedged, malformed, or conflicting lines. |
| `fingerprint [--workspace <dir>] <file...>` | Maps workspace-relative file paths to SHA-256 digests for `verifiedFiles`. Capture hashes before and after checks on final work inputs. |
| `inspect [--workspace <dir>] <record.json>` | Checks the recorded cohort against native messages and readable reports (`workspace`, ordered `assignments` with `conversationId` and `report`, and `handoffs` with native `sender` and exact `message`). |
| `digest [--workspace <dir>] <record.json> [--allow-non-passing] [--allow-partial]` | Computes the deterministic 64-hex `Evidence Digest` binding `squadId`, `verifiedFiles`, `lead/report.md`, and specialist reports before `audit-<id>` signs `CLEAN` (opt-in `--allow-non-passing` / `--allow-partial` for non-passing or `PARTIAL`/`NO_REPORT` bundles) and emits a `citations` summary (`specialistUrls`, `synthesisUrls`, `uncarriedUrls`) with a stderr warning if specialist URLs are missing from `lead/report.md`. |
| `bundle [--workspace <dir>] <record.json> [--allow-unaudited] [--allow-non-passing] [--allow-partial] [--strict-citations] [--replace] [--predecessor <sha256>]` | Requires `squadId`, a passing synthesis verdict (or an explicit `--allow-non-passing` override), `verifiedFiles` hashes, unambiguous matching verdict in `lead/report.md`, and matching `Evidence Digest: <64-hex>` + `Integrity Verdict: CLEAN` across all matching auditor slots (unless `--allow-unaudited`). Writes v2 `lead/report.sources.json`, surfaces `citations.uncarriedUrls` (or fails closed with `--strict-citations`), and requires `--replace` or `--predecessor <sha256>` to overwrite a different existing bundle. |
| `verify [--workspace <dir>] <report.sources.json> [expected-sha256] [--expected-sha256 <sha256>] [--prune [--keep-reports]]` | Enforces persisted `auditPolicy` (failing closed on malformed v2 bundles), archived Markdown verdicts, every `integrityAudit` / `integrityAudits` digest and `Evidence Digest`, `verifiedFiles` hashes, and any remaining loose reports, emitting a `citations` summary (and stderr warning if specialist URLs were not carried into synthesis). Accepts an optional 2nd positional `[expected-sha256]` or `--expected-sha256 <sha256>` (never both) to pin the expected bundle digest; combining `--prune` requires one of them before unlinking verified loose reports in the same process. |
| `finalize [--workspace <dir>] <record.json...> [--allow-unaudited] [--allow-non-passing] [--allow-partial] [--strict-citations] [--replace] [--predecessor <sha256>] [--prune [--keep-reports]] [--compact]` | Runs `inspect`, `bundle`, and `verify` (plus optional `--prune [--keep-reports]` and `--compact` summary output) across one or more `<record.json>` files in a single command. Multi-record runs bundle and verify every record first (Phase 1) before pruning any loose reports (Phase 2), emitting copy-pasteable per-workspace `agy-squad prune` recovery commands for remaining entries if pruning fails mid-batch. |
| `prune [--workspace <dir>] (<report.sources.json> <accepted-sha256> \| <bundle>=<sha256>... \| --records <record.json>=<accepted-sha256>... [--clean-records]) [--keep-reports]` | Safely unlinks verified loose specialist reports (re-verifying inode identity and SHA-256) across one or multiple squads after `bundle` and `verify` pass, optionally cleaning temporary `<record.json>` files with `--clean-records`. Multi-entry runs verify every record/bundle first (Phase 1) before unlinking (Phase 2), skip already-removed loose reports on retry, and emit per-workspace `agy-squad prune` recovery commands on mid-batch failure. |
| `help [<command>]` | Print top-level CLI usage or focused help for a specific subcommand (equivalent to `--help` / `<command> --help`). |

### Read-only transcript collection and companion policies

For `agy-squad-readonly` specialists (`--mode subagent --readonly-subagent`), each child finishes all `read_file` calls first, sends its `<= 500` B pointer via `send_message` (which suppresses Antigravity's automatic idle wakeup), and outputs `# Evidence Report` as a standalone closing chat turn with zero tool calls. Check `manage_subagents(Action='list')` before collecting (if a child still shows `"running"`, send a 1-line ACK ping so wakeup fires after the closing turn flushes; if `collect` runs early, it returns a targeted `Retryable lifecycle state` message):

```bash
# Standard Pathway 1 collection from local transcript_full.jsonl (up to 64 MiB):
agy-squad plan --mode subagent --readonly-subagent --scope src \
  --role "Security" --role "Performance" \
  --out scratch/plan.json --replace "Audit request pipeline"
# After invoke_subagent workers reach idle (in subagent mode, handoffs[].sender
# must be each child's strict conversation UUID, matching --id-map):
agy-squad collect --plan scratch/plan.json --handoffs scratch/handoffs.json \
  --id-map security=<security-uuid> --id-map performance=<performance-uuid>
```

Before reading raw `transcript_full.jsonl`, `agy-squad collect` inspects `Agy-Context-Saver` state (`transcript-access.json` and `agy-session-<id>.json` `lineageVersion` `2`/`3` snapshots via `ANTIGRAVITY_CONVERSATION_ID` / `GEMINI_CONVERSATION_ID`) and fails closed when a restrictive policy (`self-only`, `deny`, or `allowlist`) is active. Under restrictive policies, export an unclamped, non-truncated, unsliced JSON transcript via `agy-context transcript` and pass `--transcript-json <slot=json>`. `collect` rejects closing turns that executed tools (`tool_calls`); prefer `--last-turns 1 --include-tools` (matching the CLI's remediation prompt) or single-step `step <closing-step> --field all` so the export stays unclamped and retains empty tool metadata proving the closing turn ran zero tools (authorized `--field content` projections remain supported for backward compatibility):

```bash
# Option A: unclamped last-turn export with tool metadata (matches agy-squad collect's built-in error hint)
agy-context transcript query --id <worker-uuid> --roles assistant --mode full \
  --last-turns 1 --include-tools --full --json --out scratch/worker-transcript.json

# Option B: exact closing-step extraction with full step metadata
agy-context transcript step <closing-step> --id <worker-uuid> --field all \
  --full --json --out scratch/worker-transcript.json

# Option C: backward-compatible content-only projection
agy-context transcript query --id <worker-uuid> --roles assistant --mode full \
  --field content --last-turns 1 --full --json --out scratch/worker-transcript.json

agy-squad collect --plan scratch/plan.json --handoffs scratch/handoffs.json \
  --transcript-json scratch/agy-squad/squad-<id>/specialist-1/report.md=scratch/worker-transcript.json
```

The JSON `clamped` flag is also set when a query matches more steps than `--limit`, not only when output is cut for size, and `agy-squad collect` rejects a clamped export. Prefer `--last-turns 1` (or an explicit closing `step <N>`); if you use `--limit`, set `--limit` to at least the `matchedCount` in the JSON and narrow the range with `--start <step>` so the export stays small.

When `[agy-transcript-access: self-only]` or `deny` isolates child sessions during a multi-agent run, keep Wave 3 integrity auditing unblocked by running `agy-context transcript access --mode allowlist --allow @audit-*` or generating a secret-redacted trace index from the parent session with `agy-context transcript export --parent <parent-uuid> --sanitized`. Do not use `agy-context transcript export --user-export` as an agent collection fallback; `--user-export` is strictly for explicitly requested user archives.

### Hot-swapping leads and squads

- `record.json` binds worker identities (`assignments[].conversationId` and `handoffs[].sender`) strictly for specialists, while `lead/report.md` is verified by path, SHA-256 content hash, citation carry-forward, and `Content Verdict`. Any replacement agent, parent session, or external orchestrator can hot-swap a Wave 2 lead mid-run by writing `lead/report.md` directly before `bundle-init --digest`.
- Replacing a specialist or swapping a working squad mid-run requires either updating `assignments` and `handoffs` in `<record.json>` to match the replacement sender or re-compiling that squad via `agy-squad plan --manifest <path> --squad <id> --occupied-worker <retired-name>`.

### Bundle record and handoffs schemas

Collection (`--record` and `--plan`) and record verification accept the assigned slot named in a receipt either before (`originalReport`) or after (`report`) `--report-root` rebases it; the effective slot controls where the report is read or written. `collect --plan` registers working and `integrityAuditPlan` slots before binding `provenanceScaffold` or `--provenance` entries. `collect --record` registers explicit `integrityAuditSlots` and `integrityReport` entries before binding `--provenance` UUIDs, and binds worker-only aliases (`workerName` or `<invoke_subagent:<workerName>:conversationId>`) in `--id-map` and `--provenance` onto unbound assignments. Generated records carry specialist workspace placement so strict collection can find reports written in the shared workspace. Regenerate older auditor plans if `bundle-init` reports ambiguous or invalid scope metadata.

`agy-squad bundle-init --plan <plan.json> ...` generates a `<bundle-record.json>` pre-populated from `plan.workers`, optional `--provenance` entries, and fingerprinted `verifiedFiles`. Pass specialist receipts via `--handoffs <handoffs.json>` (a JSON array of `{ sender, message }` objects) or repeatable `--handoff "<sender>=<message>"` flags.

**`--handoffs <handoffs.json>` schema (`mcp/handoffs.mjs`):**

```json
[
  {
    "sender": "storage-wal-reviewer",
    "message": "@coordinator READY scratch/agy-squad/squad-storage/specialist-1/report.md -- src/storage.js:42 fsync guard verified (npm test exit 0)"
  }
]
```

In `subagent` mode (`--mode subagent`, including `--readonly-subagent`), set `"sender"` to the child's strict conversation UUID instead of a roster worker name:

```json
[
  {
    "sender": "<security-conversation-uuid>",
    "message": "READY scratch/agy-squad/squad-task_squad/specialist-1/report.md -- src/auth.js:42 token check verified"
  }
]
```

Each entry requires nonempty `sender` (matching `assignments[].conversationId`: the compiled `workerName` in `/swarm` mode, or the strict child conversation UUID in `subagent` mode) and a single-line `<= 500` UTF-8 byte `message` accepting spaced ASCII ` - ` or ` -- ` alongside a spaced `U+2014` as the separator (`READY <slot> -- <observation>`, `PARTIAL <slot> -- <observation>`, or `NO_REPORT -- <reason>`, with optional leading `@mention` prefixes and an optional `[done]` token such as `@coordinator [done] READY <slot> - <obs>`; the parser accepts any `@mention`).

**`<bundle-record.json>` schema (`inspect`, `digest`, `bundle`, `finalize`):**

```json
{
  "squadId": "storage",
  "workspace": "/absolute/path/to/your-repo",
  "reportRoot": "scratch/agy-squad",
  "verdict": "<content verdict from lead/report.md>",
  "verifiedFiles": {
    "src/storage.js": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  },
  "assignments": [
    {
      "conversationId": "storage-wal-reviewer",
      "report": "scratch/agy-squad/squad-storage/specialist-1/report.md"
    }
  ],
  "handoffs": [
    {
      "sender": "storage-wal-reviewer",
      "message": "@coordinator READY scratch/agy-squad/squad-storage/specialist-1/report.md -- src/storage.js:42 fsync guard verified (npm test exit 0)"
    }
  ],
  "requireIntegrityAudit": true,
  "integrityAuditSlots": [
    "scratch/agy-squad/squad-integrity_auditor/specialist-1/report.md"
  ]
}
```

Use the exact verdict parsed by `agy-squad verdict <report.md>` in the `verdict` field. Optional boolean flags `allowNonPassing: true`, `allowPartial: true`, `strictCitations: true`, and `retainReports: true` mirror `--allow-non-passing`, `--allow-partial`, `--strict-citations`, and `--keep-reports`. All workspace paths inside JSON records must use canonical POSIX `/` separators.

### `agy-squad` flags reference

| Flag | Applies to | Behavior |
| --- | --- | --- |
| `--check` / `-c` | `setup`, `install` | Run read-only preflight check without writing files (cannot pair with `--restore-backups` or `--uninstall`). |
| `--restore-backups` | `uninstall` | Perform a validated key-scoped merge-restore of `Agy-Squad` entries from `*.agy-squad.bak` backups (legacy `*.bak` fallback; preserves foreign plugins/MCP servers) after removing `Agy-Squad`. |
| `--json` | `status` | Emit machine-readable installation status JSON. |
| `--manifest <path>` | `plan`, `dispatch` | Load squads from a workspace manifest file (mutually exclusive with positional `<task>` in `plan`). |
| `--squad <id>` | `plan`, `dispatch`, `collect`, `bundle-init` | Target a specific squad ID. |
| `--topology flat\|layered` | `plan` | Force `flat` (validates and strips `lead` blocks) or `layered` (requires `lead` on every squad); omit `--topology` on manifests mixing `lead` and flat squads to compile `mixed`. |
| `--mode swarm\|subagent` | `plan` | Select native `/swarm` (`swarm`, default) or `invoke_subagent` (`subagent`). |
| `--model <id>` | `plan` | Pin a model ID for workers (under `swarm` mode, marks models `unverified` unless listed via `--known-model`). |
| `--known-model <id>` | `plan` | Repeatable. Supplies allowed model IDs from `swarm{action: "models"}`; pinned models outside the list are rejected. |
| `--occupied-worker <name>` | `plan` | Repeatable. Reserves pre-existing `/swarm` roster names (`occupiedWorkerNames`) when adding cohorts to an active board. |
| `--board-since <seq>` / `--board-seq <seq>` | `plan` | Scope working `lead`/`specialists` `read_board` directives via `boardSince` (non-negative integer cursor) and integrity auditor directives via repeatable `boardSeqs` message sequence IDs. |
| `--workspace-isolation inherit\|share\|branch` | `plan` | Choose Antigravity `/swarm` worker workspace mode (`inherit`, `share`, or `branch`). |
| `--scope <path>` | `plan` | Repeatable. Workspace-relative scope paths for task-based planning. |
| `--role <title>` | `plan` | Repeatable. Specialist role titles for task-based planning. |
| `--read-only` | `plan` | Mark inline task specialists `readOnly: true` to exempt them from writable overlap warnings and add read-only brief rules. |
| `--readonly-subagent` | `plan` | Use the packaged `agy-squad-readonly` custom type for read-only specialists in `subagent` mode (implies `--read-only` on inline tasks, preserves mixed-capability manifests, and rejects explicit `readOnly: false` or manifests with zero eligible read-only specialists). |
| `--transcript-json <slot=json>` | `collect` | Materialize a restrictive-policy-safe Agy-Context-Saver JSON extraction into the named report slot. |
| `--from-transcript` | `collect` | Request direct transcript extraction for matching handoff receipts when automatic read-only materialization is not active. |
| `--role-scope <role=path>` | `plan` | Repeatable. Assign per-role workspace-relative `scopeFiles` for inline task planning (`roleScopes`). |
| `--no-integrity` | `plan` | Omit the `integrity_auditor` plan stage and emit `--allow-unaudited` in `verificationPipeline`. |
| `--report-root <path>` | `plan`, `collect`, `bundle-init` | Custom workspace-relative root for report slots instead of `scratch/agy-squad`. |
| `--workspace <dir>` | `plan`, `dispatch`, `collect`, `bundle-init`, `fingerprint`, `inspect`, `digest`, `bundle`, `verify`, `finalize`, `prune`, `verdict` | Target repository root (or set `AGY_SQUAD_WORKSPACE`); contained absolute input paths under the workspace root are normalized automatically. |
| `--out <path>` | `plan`, `bundle-init` | Write `<plan.json>` (plus `.wave1.json` and `.wave2.json` sidecars under `--mode swarm`) or `<record.json>` atomically to disk and emit a compact receipt. |
| `--swarm-pane-out <path>` | `plan` | Write `swarmPane` Overview JSON directly to a workspace `.json` path or `<appDataDir>/brain/<id>/.system_generated/swarm/plan.json` (when `Agy-Context-Saver` is active, write `.system_generated/swarm/plan.json` via MCP `squad_planner({ swarmPaneOutPath })` or native `write_file` instead of shell `run_command`). |
| `--emit-wave <1\|2\|3>` | `plan` | Emit a compact `swarmAdd` slice for Wave `1` (`specialists`), Wave `2` (`leads`), or Wave `3` (`audit-*`; incompatible with `--compact`). |
| `--compact` | `plan`, `finalize` | Emit a compact summary JSON without full worker briefs (`plan`; incompatible with `--emit-wave`) or full single-record bundle payloads (`finalize`). |
| `--plan <path>` | `collect`, `bundle-init` | Supply `squad_planner` JSON output (`-` reads stdin in `bundle-init`). |
| `--record <path>` | `collect` | Supply a `<bundle-record.json>` defining cohort slots and assignments. |
| `--from <worktree-dir>` | `collect` | Repeatable source worktree directories (`share` / `branch`) to collect slots from. |
| `--overwrite` / `--dry-run` / `--strict` / `--allow-empty` | `collect` | Overwrite differing coordinator slots, preview copies without writing, fail on missing slots, or allow zero found slots. |
| `--all-squads` / `--out-dir <dir>` | `bundle-init` | Initialize `<squadId>.record.json` files across all working squads in `plan.workers` (writing into `--out-dir <dir>` or `<reportRoot>/squad-<id>/record.json`). |
| `--provenance <path>` / `--verdict <v>` / `--file <path>` | `collect`, `bundle-init` | Merge external provenance entries (`collect` and `bundle-init`), supply the exact content verdict (`bundle-init`), and add repeatable verified file inputs (`bundle-init`, rejecting collisions with generated record outputs). |
| `--from-scope` | `bundle-init` | Infer and fingerprint regular workspace files from the selected squad's `plan.workers[].scopeFiles` (expands safe subdirectories while skipping generated record outputs and rejecting repo-wide `.`, symlinks, and > 256 files; can combine with `--file` or positional paths). |
| `--id-map <worker=id>` | `collect`, `bundle-init` | Repeatable. Maps compiled worker names (or `<invoke_subagent:<worker>:conversationId>` placeholders / slot paths in `collect`) to runtime `conversationId` UUIDs, enabling transcript extraction in `collect`, pre-binding `u1,u2` in `bundle-init --digest` `auditSwarmAdd.brief`, and preserving `workerName` for `/swarm` `@mention` checks. |
| `--handoffs <json>` / `--handoff <entry>` | `collect`, `bundle-init` | Supply handoff receipts via JSON file or repeatable inline entries (`collect` auto-extracts `wt=<worktree-dir>`; `bundle-init` reconciles `<sender>=<message>` receipts). |
| `--digest` / `--verbose` | `bundle-init` | `--digest` verifies `Content Verdict` and computes `evidenceDigest`, and when paired with `--out <record.json>` or `--all-squads`, also emits pre-bound `auditSwarmAdd` (plus `auditSwarmAdds` when multiple auditors match); `--verbose` requires `--out` or `--all-squads` and includes the full record object in stdout JSON. |
| `--integrity` | `verdict` | Parse `Integrity Verdict: CLEAN\|INTEGRITY VIOLATION` (and validate/emit `targetSquad` and `evidenceDigest` when present) instead of a content verdict. |
| `--allow-unaudited` | `bundle`, `finalize`, `bundle-init` | Opt out of the default `requireIntegrityAudit: true` gate. |
| `--allow-non-passing` | `digest`, `bundle`, `finalize`, `bundle-init` | Allow archiving/digesting a non-passing cohort (`allowNonPassing: true`). |
| `--allow-partial` | `digest`, `bundle`, `finalize`, `bundle-init` | Allow archiving/digesting cohorts containing `PARTIAL` or `NO_REPORT` specialist slots (`allowPartial: true`). |
| `--strict-citations` | `bundle`, `finalize` | Fail closed before writing or pruning a bundle if any specialist URL is missing from `lead/report.md` (`strictCitations: true`). |
| `--replace` | `plan`, `bundle`, `finalize`, `bundle-init` | Allow overwriting existing `--out` / `--swarm-pane-out` plan files, `--out` / `--all-squads` record files, or `lead/report.sources.json` bundles. |
| `--predecessor <sha256>` | `bundle`, `finalize` | Require the existing `lead/report.sources.json` bundle's SHA-256 to match `<sha256>` before overwriting (single-record only on `finalize`). |
| `--expected-sha256 <sha256>` | `verify` | Pins the expected 64-hex lowercase bundle SHA-256 digest (optional standalone; `--prune` requires either this flag or the 2nd positional `[expected-sha256]`, never both). |
| `--records <record.json>=<accepted-sha256>...` / `--clean-records` | `prune` | Pin each record to an accepted bundle digest (`<record.json>=<accepted-sha256>`), verify record parity, and prune loose reports. `--clean-records` removes temporary records unless reports are retained. |
| `--prune` / `--keep-reports` | `verify`, `finalize`, `prune` | `--prune` (on `verify` with `--expected-sha256 <sha256>` or 2nd positional `[expected-sha256]`, or on `finalize`) prunes verified loose `specialist-<N>/report.md` files in the same process; `--keep-reports` retains loose reports after verification passes (requires `--prune` on `verify` and `finalize`). |
