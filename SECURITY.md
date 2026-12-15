# Security Policy

## Supported releases

Security fixes target the latest `0.2.x` release series.

## Reporting a vulnerability

Do **not** report exploitable details in a public issue or pull request.

Use GitHub's **private vulnerability reporting** from this repository's Security tab. Include the affected version or commit, operating system, Node.js version, impact, minimal reproduction steps, and redacted logs. Never attach raw Antigravity transcript files or user credentials.

## Response targets

Maintainers aim to acknowledge reports within 7 calendar days and provide a status update within 14 calendar days.

## Security-sensitive areas

`Agy-Squad` compiles `/swarm` and `invoke_subagent` briefs, enforces workspace-relative path containment on report slots and `.sources.json` proof bundles, verifies SHA-256 `Evidence Digest` hashes, and registers the `agy-squad` MCP server and CLI shim in user-level Antigravity configuration files.

## Transcript and trust boundaries

- `Agy-Squad` verifies regular files without following symlinks (`O_NOFOLLOW`) across transcripts, policy and session state, report slots, and proof bundles within a user-space single-OS-account cooperating-writer boundary, not an OS kernel sandbox.
- Direct transcript extraction in `agy-squad collect` checks active `transcript-access.json` policies across all owners (including multi-owner files, `open` policies with `allow` or `deny` patterns, and `deny` mode set via `--deny-children`) and child launch restrictions (`deny`, `self-only`, missing `transcriptFound`, or unfinalized lineage). It reads caller identity from `ANTIGRAVITY_CONVERSATION_ID` with fallback to `GEMINI_CONVERSATION_ID`, rejects conflicting values, and requires a fresh, finalized `v2` or `v3` (`lineageFinalized: true`) unrestricted caller session whenever an Agy-Context-Saver state directory and caller ID are present.
- `agy-squad collect --transcript-json` enforces workspace path containment and rejects clamped, truncated (`truncated_fields` or `jsonTruncated`), line-sliced, and tool-bearing exports. `agy-context transcript` omits `tool_calls` metadata in `--field content` projections; `collect --transcript-json` still accepts authorized `--field content` exports for backward compatibility, so pass `query --id <worker-uuid> --roles assistant --mode full --last-turns 1 --include-tools --full --json --out <json>` or single-step `step <closing-step> --id <worker-uuid> --field all --full --json --out <json>` when you want `collect` to verify that the closing `# Evidence Report` turn ran zero tools.
