# `full-review`: Non-Diff Audits, Evidence Triage & Direction Decisions

Use `full-review` to audit a whole repository, subsystem, log bundle, or commit history, or to answer an architectural **Direction decision** (merge vs. rework, option selection, sequencing) under [PR Review Standard v1.5.0](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/pr-review/references/pr-review-standard.md).

| Reference | Location |
| --- | --- |
| Source skill | [`skills/full-review/SKILL.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/full-review/SKILL.md) |
| References | [`evidence-intake.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/full-review/references/evidence-intake.md), [`report-template.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/full-review/references/report-template.md), [`review-roles.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/skills/full-review/references/review-roles.md) |
| Role map and closure gate | [Roles, skill workflows, and runtime closure](../roles-and-workflows.md) |

## Run in Antigravity chat

```text
# Whole-subsystem audit or architectural direction decision
/full-review Decide whether to split src/auth into token and session modules

# Multi-area repository audit split across governed /swarm specialists
/swarm Use swarm-governance and /full-review to audit security, MCP, and CLI boundaries
```

## When to use `full-review`

- Auditing a repository, subsystem, or multi-artifact evidence bundle (logs, CI runs, transcripts, benchmarks) beyond a single PR diff
- Resolving a **Direction decision** with explicit constraints, options, falsifiers, and ordered next steps
- Use [`pr-review`](pr-review.md) for standard PR diffs and [`day-one-review`](day-one-review.md) for cold first-time-user launch audits

## Workflow

1. **Frame and catalog evidence:** State the review or decision question in one sentence, pin session provenance, and list examined artifacts with sizes/hashes in an evidence manifest (`evidence-intake.md`).
2. **Evaluate all 11 categories:** Trace architecture contracts before runtime behavior across `ARCH`, `DOC`, `SKILL`, `MCP`, `RUN`, `SVC`, `DB`, `SCRIPT`, `TEST`, `DEP`, and `SEC`, marking unassessed or non-applicable categories explicitly, and issue a provisional content verdict.
3. **Direction decision (when requested):** Document constraints, candidate options (including status quo and minimal change), supporting evidence, falsifiers, ordered next actions, and explicit non-goals.
4. **Integrity check (multi-agent runs):** When paired with [`swarm-governance`](swarm-governance.md), verify worker transcripts and file hashes (`CLEAN` vs. `INTEGRITY VIOLATION`) before issuing the final verdict.
5. **Deliver report:** Format with `report-template.md` and deliver in chat, an Antigravity artifact, or `docs/reviews/<review-slug>.md` when requested or already adopted.
