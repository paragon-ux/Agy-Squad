# Changelog

All notable changes to `Agy-Squad` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.6] - 2026-12-28

### Added

- Added branded Zensical styling (`docs/stylesheets/extra.css`, `docs/assets/logo.svg`), OpenGraph metadata (`overrides/main.html`), an npm footer link, and a `<= 255`-character package description guard in `scripts/release-preflight.mjs`.

### Changed

- Tightened `README.md` around `What you type & what you get`, `Quickstart` + `To undo it` (listing exact files setup touches and leaves untouched), inline definitions for `flat`/`layered`/`mixed` and dual verdicts (`Content Verdict` vs. `Integrity Verdict: CLEAN | INTEGRITY VIOLATION`), `Key runtime mechanics`, and end-to-end transcript metrics with an early-results note.
- Switched README image and license links to absolute GitHub URLs so they render on `npmjs.com`, and aligned the header badges with the Royal Blue (`#1d4ed8`) docs accent.
- Updated `package.json`, `plugin.json`, and `zensical.toml` descriptions, keywords, `author.url`, and `suggestedPrompts` to highlight `/swarm` governance, turnkey code-review commands (`/pr-review`, `/full-review`, `/day-one-review`), MCP planning, and SHA-256 verification without colliding with `Agy-Orchestrator`.
- Refined `assets/logo.svg` on native `128x128` coordinates in Royal Blue (`#1D4ED8`) with WCAG-safe light and dark contrast and SVG accessibility metadata (`role`, `<title>`, `<desc>`).
- Updated `docs/index.md` and `docs/features.md` to match the end-to-end transcript figures and `N=1` / `Agy-Context-Saver 2.0.1` caveats, added `Agy-Orchestrator` cross-links, and moved source-checkout-only maintainer skills (`self-diagnosis`, `platform-fit`) into a dedicated Zensical navigation section.
- Updated `docs/assets/architecture-overview.svg` Layer 3 labels to `Optional ACS:`, updated `docs/getting-started.md` (including `--id-map` sender rules, `.system_generated/swarm/plan.json` MCP/`write_file` path, and `subagent` model alias scope), and added CLI version, `"Google Antigravity"`, and review command summaries to `agy-squad --help`.
- Ignored local `wt/` directories in `.gitignore` and excluded `docs/assets/social-preview.png` from published npm tarballs and copied plugin installs.

### Fixed

- Replaced `CODE_OF_CONDUCT.md` to direct conduct reports strictly to private reporting channels rather than public repository issues, and added disposable-profile (`AGY_TEST_PROFILE_DIR`) and transcript-redaction warnings to `CONTRIBUTING.md`.
- Updated `install.ps1` `Write-Error` calls with `-ErrorAction Continue` to avoid noisy PowerShell stack traces on missing or old Node.js, added `@latest` consistently to `agy-squad status` next-step commands, and updated `diagnose.mjs` to recognize `zensical.toml` logo references.

## [0.2.5] - 2026-12-21

### Changed

- Added a Related projects section to the README that links Agy-Squad, Agy-Orchestrator, and Agy-Context-Saver and notes that each works alone and together.
- Updated the package, plugin, and docs site descriptions to say the plugin is standalone and compatible with the other two.

## [0.2.4] - 2026-12-09

### Changed
- Modernized integrity auditor briefs and governance references for bounded `Agy-Context-Saver` transcript retrieval (`list --parent --lineage`, `health --parent`/`--id`, inline `query --summary --include-tools` and `--roles error`, batched `step <N,M> --field ...`, `read --last-turns`, and bounded `analyze --jq`, omitting bare `--full` without a `< 10 KiB` read-only pipe or `--out`), while preserving standalone native JSONL inspection, direct `read_file` inspection on `10-45 KiB` `output.txt` spills, child-session edit limits, and the distinction between agent-safe `--sanitized` exports and user-only `--user-export` archives.
- Updated `agy-squad collect` restrictive-policy remediation hints and documentation to recommend unclamped tool-metadata-preserving exports (`query --last-turns 1 --include-tools --full --json --out` or `step <closingStep> --field all --full --json --out`) while preserving backward compatibility with `--field content` projections, and aligned companion version guidance to support `Agy-Context-Saver` `2.2.2+` with `2.3.0+` recommended.
- Moved the four shipped user-facing skills (`pr-review`, `full-review`, `day-one-review`, and `swarm-governance`) into the root `skills/` directory alongside `.agents/skills.json`, while keeping maintainer-only `self-diagnosis` and `platform-fit` under `.agents/skills/`, so `agy plugin install` and `agy plugin list` discover every shipped skill directly without running `agy-squad setup` first.
- Added a portable `mcp_config.json` at the repository root using `"command": "node"` and `"args": ["${PLUGIN_ROOT}/mcp/index.js"]`. During `agy-squad setup`, the installer keeps that portable configuration when Node.js `>= 22` is available on GUI and shell paths, falling back to a local Node `>= 22` launcher only when needed.
- Declared explicit `tools: [read_file, search_web, send_message]` and `inheritMcp: false` on `agents/agy-squad-readonly.md`, replaced cross-skill `SKILL.md` links with slash-command names, and added the `$schema` URL in `plugin.json` plus extra border padding in `assets/logo.svg`.

### Fixed
- `agy-squad collect --transcript-json` now accepts single-step `agy-context transcript step <N> --field all --full --json` outputs (`{ step: { ... } }`) in addition to `query` (`items[]`), batch `step` (`steps[]`), and `--field content` (`data`) projections while preserving standalone zero-tool, truncation, clamping, and provenance checks.
- `agy-squad setup` links `skills/` as a directory in a Git checkout and copies it in package installs. Setup can repair legacy skill layouts from an installed copy. `status` and `--check` verify shipped docs. Setup writes `config.json` only to re-enable an explicitly disabled entry, preserves existing user config modes, and creates backups with `0600` permissions on POSIX.

## [0.2.3] - 2026-12-01

### Added
- `agy-squad plan` writes full cohort plans and staged wave slices to disk with `--out`, `--emit-wave`, `--swarm-pane-out`, `--replace`, and `--compact`, emitting `swarmPane` metadata for the Antigravity Swarm UI Overview.
- `agy-squad collect` accepts `--handoffs` and `--handoff` to copy report slots directly from validated `wt=<dir>` worker worktree receipts.
- `agy-squad bundle-init` adds `--all-squads`, `--out-dir`, `--from-scope`, and `--verbose` so coordinators can initialize records across every planned squad and infer verified files from non-wildcard `scopeFiles` entries.
- `agy-squad finalize` accepts multiple record files in a single command, and `agy-squad prune` adds `--records <record.json>=<accepted-sha256>` with `--clean-records` to verify record parity and remove temporary record files after synthesis.
- Added the packaged `agy-squad-readonly` custom subagent type for read-only `invoke_subagent` specialists, exposed through `readOnlySubagent` and `--readonly-subagent`.
- `agy-squad collect` materializes final `# Evidence Report` chat responses from read-only subagent transcripts into planned report slots when paired with coordinator-bound worker UUIDs (`--id-map`, `--provenance`, or `--record`), and ingests Agy-Context-Saver JSON artifacts through `--transcript-json`.

### Changed
- `swarm-governance` starts read-only and non-overlapping `/swarm` cohorts with built-in defaults right away, prompting only when writable workers share files on `inherit` or when run settings are ambiguous.
- Layered `/swarm` cohorts stage domain leads in Wave 2 after specialist reports land on disk (collecting `share` and `branch` worktree slots before Wave 2 launches), and `bundle-init --digest` binds generated auditor commands, `Scope:` and `Report slot:` metadata, explicit `<rel-record>` and `<rel-slot>` argument placeholders, worker IDs, and the 64-character evidence digest directly into Wave 3 auditor briefs while preserving hard-coded paths in custom `instructions` literally (pass dynamic paths to embedded programs as arguments, such as `jq --arg record <rel-record>`).
- `agy-squad setup --check` and `agy-squad status` verify every required runtime module, shipped skill, and documentation file alongside `package.json` and `plugin.json` version parity so stale or incomplete copied installs exit nonzero with repair instructions. Maintainer-only skills now fail the check in both copied and linked installs.

### Fixed
- `agy-squad collect` extracts only complete closing `# Evidence Report` responses (with optional closing `#` hashes) from transcripts and exports, rejects turns containing tool calls, `truncated_fields`, non-`content` projected fields, and clamped or line-sliced inputs, and explains when a partial transcript write calls for a retry. Compatibility note: `agy-context transcript` omits `tool_calls` metadata in `--field content` projections; `collect --transcript-json` still accepts authorized `--field content` exports, while `query --mode full --include-tools --full --json` or multi-step `step <N,M> --field all --full --json` verifies that the closing turn ran zero tools.
- Preserve shared specialist placement and receipt paths when collecting from a record or relocating reports. Bind the auditor's generated scope even when custom text contains its own Scope heading.
- `agy-squad bundle-init --from-scope` skips generated `--out` and `--out-dir` record paths during directory walks so `--replace` runs do not invalidate `verifiedFiles` hashes, while failing closed if an explicit `--file` input collides with a generated record path.
- Multi-record `agy-squad finalize --prune` and `agy-squad prune` validate and verify every entry before unlinking any report or record file and emit workspace-scoped `agy-squad prune --workspace ...` recovery commands with accepted SHA-256 digests if a filesystem error interrupts Phase 2, `planSquadCohort` rejects `swarmPaneOutPath` collisions with `--out` plan and wave sidecar files before writing, and `verificationPipeline` and bound Wave 3 auditor briefs single-quote generated slot paths, `<placeholder>` tokens, and `--id-map` bindings once without quoting `Scope:` or `Report slot:` metadata lines.
- `agy-squad collect --record` registers explicit `integrityAuditSlots` and `integrityReport` entries before applying `--provenance` UUID bindings (rejecting mismatching imported report UUIDs before writing), resolves compiled worker names from `<invoke_subagent:<worker>:conversationId>` placeholders on unbound subagent records while rejecting conflicting or duplicate worker aliases, persists `typeName: "agy-squad-readonly"` on record assignments while retaining `--from-transcript` for legacy records, and treats pre-synthesis lead and Wave 3 integrity audit slots as optional during `--record --strict` collection without weakening finalization checks.
- `agy-squad plan` implies `readOnly: true` when `--readonly-subagent` (`readOnlySubagent: true`) is passed on inline tasks, preserves mixed-capability manifests, and rejects `readOnly: false` or manifests with zero eligible read-only specialists.
- `agy-squad-readonly` briefs and `agents/agy-squad-readonly.md` sequence file reads before `send_message` and emit `# Evidence Report` immediately as the standalone closing response, `agy-squad collect` reports a retryable lifecycle error when a subagent sent its receipt before its closing turn flushed to `transcript_full.jsonl` (guiding coordinators to check `manage_subagents` or queue a short `send_message` ping since `send_message` suppresses automatic idle wakeups), and `--transcript-json` rejects clamped, truncated, or line-sliced single-step and batch-step JSON files.
- `agy-squad collect` and `bundle-init` parse `wt=<dir>` only at the start of validated `READY` and `PARTIAL` receipt notes (supporting spaced report roots, preserving quoted path spaces, ignoring `worktree` fields when `message` is missing or `NO_REPORT`, rejecting malformed or conflicting receipts from bound cohort workers, and never collecting leftover files on `NO_REPORT`).

### Security
- `agy-squad` verifies regular files without following symlinks (`O_NOFOLLOW`) across transcripts, Agy-Context-Saver policy and session state, report slots, and proof bundles within a user-space single-OS-account cooperating-writer boundary. Direct transcript collection in `agy-squad collect` checks every owner entry in `transcript-access.json` before reading and before writing, enforces Tier-4 child launch restrictions, and resolves caller identity from `ANTIGRAVITY_CONVERSATION_ID` with fallback to `GEMINI_CONVERSATION_ID` (failing closed on conflicts and requiring finalized `v2` or `v3` unrestricted caller lineage).
- `agy-squad collect` requires an explicit, conflict-checked, bijective coordinator UUID binding (`--id-map <worker=uuid>`, `--provenance <scaffold.json>`, or `--record <record.json>`) plus a matching sender UUID before extracting reports directly from local session transcripts, ignoring untrusted UUID tokens inside worker receipt messages.
- Worktree receipt validation verifies both `git rev-parse --git-common-dir` repository membership and `git rev-parse --show-toplevel` canonical worktree root identity while excluding the coordinator root, filtering unassigned or cross-squad senders before filesystem or Git probes, and rejecting conflicting isolated worktree claims across distinct worker slots.

## [0.2.2] - 2026-11-24

### Added
- `agy-squad bundle-init --digest`, `digest`, `bundle`, and `finalize` now report a deterministic `citations` summary (`specialistUrls`, `synthesisUrls`, `uncarriedUrls`) and print a warning on stderr before pruning when specialist URLs are missing from the synthesis report.
- Added `--strict-citations` on `agy-squad bundle` and `agy-squad finalize` to fail closed before bundling or pruning if any specialist URL is not carried into the synthesis report.

### Changed
- Layered squad leads now focus strictly on content verification (specialist reports, cited files, and checks) without running duplicate transcript forensics before independent integrity auditors.
- Integrity auditor briefs and the swarm governance wire guide now specify explicit `agy-context transcript` flags (`--id`, `--include-tools`, `--full`, `--out`) and read-only `|` pipe usage alongside the standalone native JSONL transcript path.
- Swarm governance Stage 3 now directs coordinators to synthesize verified specialist and lead reports into the final deliverable before pruning loose reports (or to retain them with `--keep-reports`) and to carry forward `## Sources` citations.

## [0.2.1] - 2026-11-24

### Changed
- Agy-Squad runs standalone with native Antigravity, auditing worker execution directly from `~/.gemini/antigravity*/brain/<id>/.system_generated/logs/transcript.jsonl` and `transcript_full.jsonl` without companion setup steps. Running `agy-squad setup` and `agy-squad status` no longer probes for or prompts about companion tools, while optional pairing with Agy-Context-Saver 2.1.2+ remains supported.
- `agy-squad restore-backups` and `agy-squad uninstall --restore-backups` perform key-scoped merge-restore from namespaced `*.agy-squad.bak` backups (with a read-only fallback for legacy `*.bak` files), preserving third-party plugins and MCP servers. `agy-squad uninstall` also reminds you to reload Antigravity Desktop IDE after removing the plugin.
- The published npm package now ships only the four user-facing skills (`pr-review`, `full-review`, `day-one-review`, and `swarm-governance`) and defines an explicit `"exports"` map in `package.json` exposing `.` and `./package.json`. Maintainer-only tools, internal plans, and review logs no longer ship in end-user tarballs or installer copies. Undocumented deep imports such as `agy-squad/mcp/*` no longer resolve; CLI binaries and root imports remain unchanged.
- `swarm-governance` prompts once for only the swarm settings missing from your request, standardizes top-down resume for paused swarms, accepts spaced ASCII `-` and `--` separators plus optional `[done]` markers in one-line board receipts, and trims skill and compiled brief overhead.
- `day-one-review` confirms review depth and stop criteria upfront before starting a cold audit, replaces broad quick-fix buckets with explicit launch thresholds, runs live packed-artifact consumer installs and time-bounded regex safety checks, and defaults multi-file remediation to a single worker when shared daemons or symlinked hooks exist.
- Internal file I/O, hashing, and scope-overlap checks run faster without changing public CLI or MCP interfaces through lazy CLI module loading, cached directory containment checks, single-pass hashing in `bundle-init --digest`, and sorted prefix overlap sweeps.

### Fixed
- `agy-squad-mcp` resolves relative, absolute, symlink-aliased, and omitted default manifests across multi-root workspaces while deduplicating workspace aliases and blocking outbound symlinks, directory shadowing, and Windows drive-relative paths.
- `agy-squad collect` treats lead synthesis and integrity auditor slots as inherit-capable under isolated worktrees, handles corrupt destination files cleanly under `--overwrite`, and resolves worker-name provenance entries in slimmed subagent plans.
- `agy-squad restore-backups` retains primary `*.agy-squad.bak` backups with a warning when a live config file is missing and the backup contains third-party settings, while still recovering owned entries from mixed legacy `*.bak` backups without modifying the legacy file.
- `agy-squad status` reports stale global-MCP-only profiles as partial installations with repair steps, and CLI `--help` parsing rejects conflicting option combinations cleanly across subcommands.
- `agy-squad verdict` and bundle verification fail closed on malformed or incomplete archives, handle backticked `Evidence Digest` values and `verdict --integrity` checks consistently, and separate colon-delimited expectation labels from real failure statements in prose.
- Release automation verifies existing GitHub Release assets by SHA-256 on retry instead of overwriting uploads.

### Security
- Installer file writes preserve existing POSIX file permissions across atomic renames and create `*.agy-squad.bak` backups and recreated missing config targets with mode `0600`.
- `agy-squad-mcp` enforces multi-chunk stdio payload caps before buffering and pauses stdin during stdout backpressure.
- `agy-squad verify <bundle> --prune` requires `--expected-sha256 <sha256>` so pruning cannot run against an unintended bundle digest.
- Report parsers reject spoofed declarations inside fenced or indented code blocks and replace backtracking regexes with linear-time scanners across verdict, Markdown link, heading, SVG, and glob checks.
- Scope normalization resolves workspace-escaping, dangling, and ancestor symlinks so overlapping paths warn accurately, Windows `.cmd` shims disable delayed expansion, and GitHub Actions workflows pin actions to 40-character commit SHAs with least-privilege permissions.

## [0.2.0] - 2026-11-19

### Added
- Added a dedicated security and trust-boundaries category (`4.11 SEC`) to the PR Review Standard (v1.5.0) while keeping backward compatibility with older review formats.
- Added the `day-one-review` skill for cold first-time-user launch audits under `scratch/day-one-review/`, with a user-journey trace matrix, ship-readiness summary, interruption-safe subagent resume, cumulative follow-up rounds, and optional `/swarm` execution.

### Changed
- Promoted the native `/swarm` comparison diagram and skill overview table into `README.md`, split per-skill guides into dedicated pages under `docs/skills/`, and updated installer and packaging checks across all skills.

## [0.1.3] - 2026-11-19

### Added
- Added `agy-squad finalize <record.json>` to inspect, bundle, verify, and optionally prune reports in one command, along with grouped `agy-squad --help`, `--version` / `-v`, per-subcommand help, and cross-platform `PATH` diagnostics in `setup` and `status`.
- Added `--board-since` and `--board-seq` board scoping on `squad_planner` and `agy-squad plan`, batched `bundle-init --digest` and `verify --prune` workflows, and compact MCP responses.

### Changed
- Generalized `pr-review` and `full-review` to target any active repository and deliver reports in chat, an Antigravity artifact, or an opt-in review path when requested, added the `assets/logo.svg` plugin icon, simplified `README.md`, and trimmed skill context footprints.

### Fixed
- Tightened CLI argument and path normalization across Windows and POSIX, fixed Quickstart `bundle-init --digest` flags, namespaced installer backups to `*.agy-squad.bak` with legacy `.bak` fallback, surfaced malformed JSON config files during setup and status checks, and hardened verdict parsing and MCP request validation.

## [0.1.2] - 2026-11-16

### Added
- Added `agy-squad collect` for isolated `/swarm` worktree report recovery and `agy-squad bundle-init` for bundle record scaffolding.
- Added `--allow-non-passing` and `--allow-partial` archival flags, `plugin.json` metadata (`displayName`, `homepage`, `suggestedPrompts`), canonical plugin `mcp_config.json` registration, and richer installation state reporting in `agy-squad status`.

### Fixed
- Hardened cross-platform installer shims (`install.ps1` dynamic Node lookup, UTF-8 Windows `.cmd` shims, broken-symlink cleanup), rejected ambiguous multi-root default manifests, guarded bundle overwrites with predecessor checks, and normalized cross-platform scope path comparisons.

## [0.1.1] - 2026-11-15

### Fixed
- Added optional `workspace` parameters and MCP `initialize` root fallbacks on `dispatch_squad` and `squad_planner` with actionable missing-manifest diagnostics when the server starts outside a project root.
- Added bounded file-read guidance across compiled worker, lead, and auditor briefs and tightened release preflight and package allowlist checks.

### Documentation
- Added the November 15, 2026 matched-effort benchmark comparison against Antigravity `/teamwork`, scoped platform guidance, and standardized documentation links.

## [0.1.0] - 2026-11-15

### Added
- Initial release with zero-clone `npx --package=agy-squad agy-squad setup` (`status`, `uninstall`, `--check`, `restore-backups`), the `squad_planner` and `dispatch_squad` MCP server, one-line receipt and SHA-256 proof-bundle CLI commands, structured review and swarm-governance skills, and automated npm publishing with provenance.
