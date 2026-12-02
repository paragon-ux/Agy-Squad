# `pr-review`: Pull Request & Branch Review (Standard v1.5.0)

Use `pr-review` to review a pull request, branch diff (`base..head`), or CI failure under the [Agy-Squad PR Review Standard v1.5.0](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/pr-review/references/pr-review-standard.md). Pair it with [`swarm-governance`](swarm-governance.md) when splitting a multi-area PR across `/swarm` specialists.

| Reference | Location |
| --- | --- |
| Source skill | [`.agents/skills/pr-review/SKILL.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/pr-review/SKILL.md) |
| Normative standard | [`pr-review-standard.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/pr-review/references/pr-review-standard.md) |
| Role map and closure gate | [Roles, skill workflows, and runtime closure](../roles-and-workflows.md) |

## Run in Antigravity chat

```text
# Single-agent or small-diff review (<= 6-8 files)
/pr-review

# Multi-area PR split across governed /swarm specialists
/swarm Use swarm-governance and /pr-review to review this branch against main
```

## When to use `pr-review`

- Audit a PR or branch diff against repository architecture contracts and tests.
- Re-verify fixes on an existing review before recommending merge.
- Switch to [`full-review`](full-review.md) for non-diff repository audits or architectural choices, and [`day-one-review`](day-one-review.md) for cold first-time-user launch checks.

## Core rules

1. Check architecture docs and ADRs (when present) against public interfaces, code, and tests before trusting green test output.
2. Map every changed file once across all 11 categories: `ARCH`, `DOC`, `SKILL`, `MCP`, `RUN`, `SVC`, `DB`, `SCRIPT`, `TEST`, `DEP`, and `SEC` (security and trust boundaries).
3. Keep code evaluation (`Content Verdict: PASS | FAIL | BLOCKED`) separate from independent transcript verification (`Integrity Verdict: CLEAN | INTEGRITY VIOLATION`).
4. Give each defect its own atomic row ID (`1 ID = 1 Row`) and record post-fix residuals or intentional tradeoffs in Section 8 of the report.

## Workflow

1. Run a single-agent review or `/boost` on small single-module diffs (`<= 6-8` files), or pair with [`swarm-governance`](swarm-governance.md) on `/swarm` for multi-area PRs (launches on Turn 1 with built-in defaults unless writable scopes overlap).
2. Record the repository, PR URL, base/head SHAs, dirty working-tree state, CI run IDs, and changed files.
3. Trace contracts before runtime behavior across all 11 categories (`ARCH`..`DEP`, `SEC`).
4. Run the flat Integrity Auditor (`audit-<id>`) on multi-agent cohorts to verify tool execution traces and SHA-256 digests.
5. Recommend `Approve` only when blockers are closed at the pinned commit and audit status is `CLEAN`. Deliver the report in chat or an Antigravity artifact by default, or save to `docs/reviews/<review-slug>.md` when the repository already maintains `docs/reviews/` or the user explicitly requests it.
