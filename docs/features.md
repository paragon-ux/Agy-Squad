# Features and Capabilities

`Agy-Squad` organizes multi-agent runs in Google Antigravity (`agy` and Desktop IDE) around quota conservation, fast turnaround, custom workflow extensibility, and verified execution. Capabilities below are ranked from `#1` to `#20` across four tiers based on day-to-day impact for Antigravity and optional [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/) (`ACS`, split into Core ACS and ACS-Transcript) users.

---

## Tier 1: Immediate Everyday Quota, Speed, and Zero-Friction Wins (`#1` to `#6`)

![Tier 1: Quota savings and collision-free read-only subagents](assets/tier-1-quota-and-readonly.svg)

### 1. Headline turn, transcript, and wall-clock savings
- Cuts assistant LLM turns by **`84.6%` (`49` vs. `319`)** and total agent steps by **`72.8%` (`178` vs. `655`)** in an early matched `/swarm` run against native `/teamwork` paired with optional `Agy-Context-Saver 2.0.1` (`N=1` on one fixture; transcript bytes, not billed tokens; [Benchmarks](benchmarks.md)).
- Shrinks end-to-end transcripts by **`58.0%` (`336.8 KB` vs. `801.8 KB`)** and worker transcripts by **`76.3%` (`183.6 KB` vs. `773.7 KB`)**, reduces parent wakeup payloads by **`91.1%` (`1,629 B` vs. `18,322 B`)**, and finishes **`3.49x` faster (`6m 30s` vs. `22m 41s`)**.
- Matches **`6/6` planted defect categories** (`21` vs. `16` itemized defects) while catching fabricated worker claims via independent SHA-256 and transcript audits.

### 2. Zero idle MCP token tax
- Registers `squad_planner` and `dispatch_squad` in plugin `mcp_config.json` during `agy-squad setup`; Antigravity loads MCP tools lazily by default without requiring per-tool flags.
- Adds **`0 B` of `tools/list` schema overhead** to everyday single-agent chats and child workers when squad planning is not invoked.

### 3. Ready-to-use workspace slash skills
- Installs four task and governance skills into any repository via `npx` without requiring custom manifest files:
  - [`/pr-review`](skills/pr-review.md) checks architecture contracts before runtime behavior across 11 review and security categories, tracking one atomic finding ID per table row (`1 ID = 1 Row`).
  - [`/full-review`](skills/full-review.md) triages whole-repository, subsystem, or log evidence and structures architectural direction choices with explicit falsifiers.
  - [`/day-one-review`](skills/day-one-review.md) runs a cold consumer-install launch audit across 5 first-time user workflows, auto-fixes confirmed in-repo defects in multi-round mode, and delivers a 4-tier ship verdict without `/swarm` board overhead by default.
  - [`swarm-governance`](skills/swarm-governance.md) configures native `/swarm` runs with Turn-1 launch, wave staging, `<= 500 B` board receipts, and clean worker teardown.

### 4. Collision-free read-only subagents and automatic transcript collection
- Routes read-only subagent specialists (`--mode subagent --readonly-subagent`) to the shipped `agy-squad-readonly` custom agent, removing file-write and shell-execution tools at the agent boundary instead of relying on prompt prose (unlike built-in `research` subagents, which cannot populate report slots, or `self` subagents, which retain write and shell tools).
- Lets multiple review lenses (such as security, architecture, performance, UX, and tests) inspect the **exact same files at the same time** without edit conflicts or git worktree overhead ([Pathway 1 workflow](core-workflows.md#pathway-1-read-only-subagent-cohorts-and-transcript-collection)).
- Scales linearly (`O(N)`) instead of paying `/swarm`'s `O(N^2)` shared-board broadcast cost or extra file-write turns: each specialist sends one `<= 500 B` completion line and outputs `# Evidence Report` once as its closing turn, and `agy-squad collect` saves that report straight from the worker's transcript into its workspace slot (with built-in flush-race retry diagnostics and `--transcript-json` support under restrictive `Agy-Context-Saver` policies; see [Transcript collection](tools.md#read-only-transcript-collection-and-companion-policies)).

### 5. Shared-board suppression, large-file slice hints, and reader-overlap warnings
- Caps board and inbox status lines at `<= 500 B`, instructs workers to skip redundant Turn-1 board reads, and limits coordinator wakeups to newly arrived status receipts (`--board-since`, `--board-seq`).
- Scans up to 128 scoped files in `< 10 ms` at plan time, flags files exceeding **`750` lines or `42 KiB`**, and lists focused read slices (`<= 600` lines, `< 45 KiB`) directly inside worker briefs so agents avoid wasted turns on oversized reads or `Agy-Context-Saver` hook blocks ([Scope overlaps and slice hints](tools.md#scope-overlaps-slice-hints-and-model-provenance)).
- Resolves symlinks (including planned output paths) before launch to block concurrent write collisions and warn when read-only sibling specialists overlap on `> 25%` of files by mistake.

### 6. Proportional routing to native Antigravity tools
- Directs single-module bugs and small diffs (`<= 6-8` files) to `/boost`.
- Sends 1 to 3 quick read-only lookups to built-in `research` subagents and deterministic JSON batch jobs to `run_workflow`, reserving `Agy-Squad` for multi-area or multi-lens work.

---

## Tier 2: Custom Skill Extensibility, Workflow Optimization, and Orchestration (`#7` to `#10`)

![Tier 2: Custom workflow topologies and source-repo cost profiling](assets/tier-2-workflow-extensibility.svg)

### 7. Source-checkout and fork cost-profiling skills (`self-diagnosis` and `platform-fit`)
- Includes two harness-optimization skills usable by contributors and fork authors inside an `Agy-Squad` source checkout (omitted from `npx` tarballs only so unrelated projects stay uncluttered):
  - [`self-diagnosis`](skills/self-diagnosis.md) pairs the zero-LLM `diagnose.mjs` profiler (checking compiled brief byte caps `<= 1,200` to `2,000 B`, MCP `tools/list <= 4,096 B`, skill sizes `<= 300L / 12 KiB`, link slugs, and SVG syntax) with 3-squad harness audits that trim prompt and turn overhead.
  - [`platform-fit`](skills/platform-fit.md) benchmarks workflows cold against native Antigravity tools (`/swarm`, `/teamwork`, `/boost`, subagents, `run_workflow`) across 6 categories (`NATIVE`, `OVERHEAD`, `CONTEXT`, `WORKFLOW`, `SIGNAL`, `SAFETY`) to optimize root mechanisms before cutting features.

### 8. Custom skill and workflow extensibility beyond built-in presets
- Treats built-in slash skills and wave-gated staging as presets rather than rigid templates: inline tasks launch fast `flat` sweeps, while custom manifests choose `flat`, `layered`, or `mixed` squad topologies (omit `--topology` when mixing `lead` squads and flat squads in one manifest; see [Manifest structure rules](tools.md#manifest-structure-rules)).
- Pins non-inherited `Gemini 4` model tiers per role (such as fast sweep models on Wave-1 specialists and deep-reasoning models on Wave-2 leads or Wave-3 `integrity_auditor` overrides), keeps 24-character `/swarm` names readable with `workerPrefix`, and validates model IDs in `< 10 ms` via `--known-model` before spawning workers ([Agent field contract](tools.md#agent-field-contract)).
- Compiles the exact same manifest or inline task for either native `/swarm` or `invoke_subagent` fallback (`--mode swarm|subagent`), automatically translating wait semantics and model aliases.
- Supports lightweight exploratory workflows via `--no-integrity` and `--allow-unaudited`, skipping Wave-3 trace auditors on non-code research tasks while keeping bounded slots, `<= 500 B` pointers, and citation tracking.

### 9. Hot-swappable squads, leads, and external orchestrators
- Connects every specialist, lead, and auditor through predictable `report.md` file slots and portable JSON records (`plan.json`, `record.json`).
- Keeps `lead/report.md` decoupled from sender session IDs in `record.json`, letting operators or external orchestrators replace a squad lead mid-run, swap squads (`--squad <id> --occupied-worker`), or mix CLI and MCP steps without custom glue code ([Hot-swapping leads and squads](core-workflows.md#hot-swapping-leads-and-squads-mid-run), [Bundle record schema](tools.md#bundle-record-and-handoffs-schemas)).

### 10. Automated Wave-3 auditor compilation and CLI verification commands
- Runs `agy-squad bundle-init --plan ... --all-squads --handoffs ... --id-map <worker=uuid> --from-scope --digest` (or `--out <record.json>` for one squad) after specialists and leads finish to hash scoped files and reports into a 64-character `Evidence Digest` and generate ready-to-launch `auditSwarmAdd` / `auditSwarmAdds` briefs with file paths and mapped worker session UUIDs already filled in ([CLI subcommands](tools.md#cli-subcommands)).
- Provides fast (`< 20 ms`) CLI subcommands (`verdict`, `fingerprint`, `inspect`, `digest`, `bundle`, `verify`, `finalize`, `prune`) guarded against symlink races and concurrent bundle overwrites (`--predecessor` compare-and-swap checks; see [Manifest and tool contract](tools.md)).

---

## Tier 3: Worry-Free Reliability, Quota Failover, Setup UX, and Honest Verification (`#11` to `#16`)

![Tier 3: Mid-run quota failover, zero-cost pause, and independent safeguards](assets/tier-3-reliability-and-failover.svg)

### 11. Turn-1 zero-questionnaire startup and headless `agy -p` compatibility
- Launches read-only and overlap-free runs on Turn 1 without upfront `ask_question` interviews or reference-doc pre-reads, prompting only when concurrent writers share files.
- Runs unattended in non-interactive `agy -p` and CI pipelines using safe defaults.

### 12. In-place mid-run quota failover (`swarm model`)
- Switches `waiting` `/swarm` workers or leads onto an available model in place (`swarm{action: "model"}`) when a model hits rate or quota limits mid-run.
- Preserves full conversation history and isolated `share` or `branch` git worktrees instead of destroying state with `kill` + `add`.

### 13. Zero-cost pause and resume, fault isolation, and architectural-only human gates
- Cancels `monitor` crons when `[done]` posts to the board so paused swarms cost zero idle tokens, and resumes leads and workers top-down from where each agent left off ([Stopping agents](stopping-agents.md)).
- Keeps finished sibling reports usable (`PARTIAL` / `NO_REPORT`) if one worker hits a rate limit, and prevents worker-name clashes under Antigravity's 24-character `/swarm` name limit (`--occupied-worker`) when adding follow-up squads to an active board.
- Resumes only interrupted subagents (`manage_subagents`) during bug-fix passes, checking `git diff` and transcripts first if a worker exited mid-edit.
- Auto-fixes concrete in-repo defects during multi-round `/day-one-review` and `platform-fit` runs, pauses for human input **only on architectural tradeoffs tracked in `Section 8` of the [PR Review Standard v1.5.0](skills/pr-review.md)**, and switches from incremental patches to a structural fix if any defect remains open in round 3.

### 14. Zero-dependency `npx` setup and Desktop IDE hardening
- Ships with zero external npm dependencies on Linux, macOS, and Windows (`Node.js >= 22`).
- Wraps MCP and CLI shims to find a `Node.js >= 22` binary automatically when a GUI Desktop IDE inherits an older system `PATH` (such as Node 18 or 20), performs multi-root IDE workspace resolution, refuses to run inside the installed plugin folder itself, exits within 15s if the parent IDE crashes, and restores `*.agy-squad.bak` config entries via key-scoped merge without overwriting other plugins.

### 15. Two-plane verification and clause-aware anti-hedging verdict checks
- Separates code and test sign-off (`Content Verdict`) from an independent execution-trace audit (`Integrity Verdict`) over native JSONL logs or `agy-context transcript`, sealing inputs and reports in SHA-256 `.sources.json` bundles ([Dual-verdict gate](concepts.md#role-separation-and-dual-verdict-gate)). In the November 15 matched-effort benchmark, `/teamwork`'s own `Victory Auditor` approved Sentinel-fabricated code snippets and symbols, whereas `Agy-Squad`'s digest-bound `audit-ab-audit` verified real tool traces ([Benchmarks](benchmarks.md)).
- Parses verdicts across prose and Markdown tables with code fences stripped, distinguishing historical notes (`"Before our fix, tests failed"`) from live contradictions, rejecting hedged verdicts, and blocking auditors from issuing content sign-offs.

### 16. Deep `Agy-Context-Saver` companion protection and cold anti-anchoring
- Enforces 5-tier parent-controlled child transcript access (`open`, `allowlist`, `self-only`, `deny`, and `@roster*` globs) plus cross-plugin policy and lineage snapshot checks inside `agy-squad collect` ([Transcript collection](tools.md#read-only-transcript-collection-and-companion-policies)).
- Supports `[agy-transcript-access: self-only]` cold anti-anchoring: blocks reviewers from reading parent or sibling sessions (preventing confirmation bias) while still letting a long-running subagent query **its own** earlier steps if context compacts mid-run.
- Authorizes Wave-3 trace checks cleanly via `@audit-*` allowlists or secret-redacted exports (`agy-context transcript export --parent <uuid> --sanitized`) and blocks `/swarm` `schedule`-timer polling loops automatically ([Companion transcript access](skills/swarm-governance.md#companion-transcript-access-and-wave-3-audits)).

---

## Tier 4: Concurrent Editing Safety and Clean Workspace Closure (`#17` to `#20`)

![Tier 4: Isolated worktree rescue and clean workspace closure](assets/tier-4-worktrees-and-closure.svg)

### 17. Isolated git worktree writers, pre-`kill` report rescue, and monorepo lookup
- Isolates concurrent code writers and test runners across `inherit`, `share`, or `branch` git worktrees.
- Rescues worker reports out of isolated `share` or `branch` worktrees during `agy-squad collect` before `swarm kill` deletes temporary branches, verifying repository lineage so workers cannot spoof foreign directories ([CLI subcommands](tools.md#cli-subcommands)).
- Finds contained child git repositories automatically when you run `agy-squad` commands from a monorepo or parent workspace folder ([Three-scope teardown](core-workflows.md#4-three-scope-evidence-retention-and-teardown-contract)).

### 18. Zero-token Swarm UI Overview and silent shared board
- Writes Antigravity's Swarm UI Overview file (`swarm/plan.json`, listing the run goal, worker tasks, and squad threads) deterministically in `< 10 ms` at **zero LLM token cost**, replacing a dedicated `narrator` worker ([Stage 1 wave launch](skills/swarm-governance.md#stage-1-staged-wave-launch-and-swarm-ui-overview)).
- Saves `swarm/plan.json` atomically with restricted file permissions and symlink checks, paired with `Agy-Context-Saver`'s safe-harbor rule for the current session's Swarm UI plan file.

### 19. Wave-gated staging and cite-check lead prompts
- Emits `.wave1.json` (specialists) and `.wave2.json` (leads) launch sidecars from `agy-squad plan --out` under `--mode swarm` (plus `--emit-wave 1|2|3`) so coordinators hold Wave-2 squad leads until Wave-1 specialist reports exist on disk ([Planner flags](tools.md#agy-squad-flags-reference)).
- Scopes Wave-2 lead prompts to **cite-check only**, listing exact specialist report files so leads verify cited `file:line` claims instead of re-reading the repository.

### 20. Reference URL verification, deliverable-first cleanup, and 4-check closure
- Compares every `http(s)://` URL cited in specialist reports against `lead/report.md`, warning on dropped sources or blocking closure when `--strict-citations` is enabled.
- Seals SHA-256 verification bundles first (`finalize` without `--prune`), writes your final deliverable while specialist notes remain readable on disk, and then removes temporary `scratch/` files via two-phase `prune --records <rec>=<sha256>... --clean-records` with copy-paste recovery commands if interrupted ([Stage 3 closure](skills/swarm-governance.md#stage-3-finalize-synthesize-prune-and-close)).
- Enforces a 4-check runtime exit gate confirming that `/swarm` workers (including `monitor`), subagents, background tasks, and child OS processes have all exited cleanly ([Runtime closure checklist](roles-and-workflows.md#3-runtime-closure-checklist-and-hook-boundary)).
