# `self-diagnosis`: Source-Checkout Harness Profiler and Efficiency Audit

> [!NOTE]
> `self-diagnosis` runs inside an `Agy-Squad` source checkout or fork (`diagnose.mjs` verifies that `package.json` has `"name": "agy-squad"`). Setup excludes it from published npm tarballs so unrelated projects stay uncluttered. Pair it with [`platform-fit`](platform-fit.md) when optimizing a checkout or fork, and use [`pr-review`](pr-review.md), [`full-review`](full-review.md), [`day-one-review`](day-one-review.md), or [`swarm-governance`](swarm-governance.md) to review external repositories.

`self-diagnosis` profiles and shrinks `Agy-Squad` token overhead, prompt byte budgets, skill sizes, link integrity, and SVG hygiene using a deterministic zero-LLM check (`diagnose.mjs`) plus 3-squad source audits.

| Reference | Location |
| --- | --- |
| Source specification | [`.agents/skills/self-diagnosis/SKILL.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/self-diagnosis/SKILL.md) |
| References and scripts | [`diagnose.mjs`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/self-diagnosis/scripts/diagnose.mjs), [`self-diagnosis-manifest.json`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json), [`optimization-and-review-rubric.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/self-diagnosis/references/optimization-and-review-rubric.md), [`execution-and-teardown.md`](https://github.com/paragon-ux/Agy-Squad/blob/main/.agents/skills/self-diagnosis/references/execution-and-teardown.md) |
| Canonical role map and closure gate | [Roles, skill workflows, and runtime closure](../roles-and-workflows.md) |

## Workflow

1. Run the zero-LLM local profiler first from the repository root:

   ```bash
   node .agents/skills/self-diagnosis/scripts/diagnose.mjs [--json]
   ```

   `diagnose.mjs` (`[--json] [--help]`) validates shipped `SKILL.md` frontmatter and line/byte budgets, relative and hosted doc links, retired-symbol and em-dash hygiene, `docs/assets/*.svg` XML and reference checks, and compiled brief plus MCP `tools/list` byte budgets.

2. Compile the three diagnostic squads from `self-diagnosis-manifest.json` via `agy-squad plan --manifest .agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json` (primary `/swarm`; manifests with `lead` blocks compile `layered` waves on `inherit` unless `--topology flat` is passed) or `agy-squad dispatch --manifest .agents/skills/self-diagnosis/resources/self-diagnosis-manifest.json --squad <all_l1|squadId>` (`invoke_subagent` fallback):
   - `skill_and_pr_review_audit` (`Skill & PR-Review Standard Lead` plus 2 `readOnly: true` specialists covering `SKILL`, `DOC`, `ARCH`, and `SCRIPT`).
   - `runtime_and_contract_diagnosis` (`Runtime & Contract Diagnostics Lead` plus 2 `readOnly: true` specialists covering `MCP`, `RUN`, `SVC`, `SCRIPT`, `TEST`, `DEP`, and `SEC`).
   - `token_and_execution_optimization` (`Token & Execution Optimization Lead` plus 2 `readOnly: true` specialists covering `RUN`, `SKILL`, `SVC`, and `ARCH`).
3. Have specialists write `specialist-<N>/report.md` and send `<= 500` B `READY` receipts; leads (or the coordinator) verify claims against source files and `npm test`, emit `Content Verdict: PASS`, and pair with flat `audit-<id>` (`Integrity Verdict: CLEAN`) before bundling via `agy-squad finalize <record.json> --prune [--keep-reports]`.
4. Transcribe every `P0` to `P3` item `1-to-1` into `docs/reviews/<slug>.md` (Sections 1, 8, and 9), prune verified specialist reports via `agy-squad finalize <record.json> --prune` (and clear finished `scratch/agy-squad/` directories via `rm -rf scratch/agy-squad` once findings and bundle SHA-256 digests are archived), keep spawned workers alive to re-verify fixes in place, close verified ledger rows, stop workers (`swarm{action: "kill"}` or `manage_subagents`), and pass the [four-check runtime closure gate](../roles-and-workflows.md#3-runtime-closure-checklist-and-hook-boundary).
