#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { text } from "node:stream/consumers";
import { fileURLToPath } from "node:url";
import { stripCode } from "../mcp/verdicts.mjs";
import { MAINTAINER_SKILLS } from "../scripts/install-register.mjs";
import { extractMarkdownLinks, stripHtmlComments } from "../.agents/skills/self-diagnosis/scripts/diagnose.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

const REQUIRED = [
  "package.json",
  "plugin.json",
  "mcp_config.json",
  "agents/agy-squad-readonly.md",
  "assets/logo.svg",
  "README.md",
  "README.zh-CN.md",
  "README.zh-TW.md",
  "CHANGELOG.md",
  "LICENSE",
  "install.sh",
  "install.ps1",
  "bin/agy-squad.mjs",
  "scripts/install-register.mjs",
  "mcp/index.js",
  "mcp/dispatch.mjs",
  "mcp/briefs.mjs",
  "mcp/planner.mjs",
  "mcp/handoffs.mjs",
  "mcp/verdicts.mjs",
  "skills/day-one-review/SKILL.md",
  "skills/day-one-review/references/day-one-protocol.md",
  "skills/full-review/SKILL.md",
  "skills/full-review/references/evidence-intake.md",
  "skills/full-review/references/report-template.md",
  "skills/full-review/references/review-roles.md",
  "skills/pr-review/SKILL.md",
  "skills/pr-review/references/pr-review-standard.md",
  "skills/swarm-governance/SKILL.md",
  "skills/swarm-governance/references/bundling-and-wire-format.md",
  "skills/swarm-governance/references/ecosystem-and-modifiers.md",
  "skills/swarm-governance/references/intake-and-planning.md",
  "skills/swarm-governance/references/large-swarms.md",
  "docs/benchmarks.md",
  "docs/concepts.md",
  "docs/core-workflows.md",
  "docs/getting-started.md",
  "docs/index.md",
  "docs/roles-and-workflows.md",
  "docs/skills/day-one-review.md",
  "docs/skills/full-review.md",
  "docs/skills/pr-review.md",
  "docs/skills/self-diagnosis.md",
  "docs/skills/swarm-governance.md",
  "docs/stopping-agents.md",
  "docs/tools.md",
  "docs/assets/architecture-overview.svg",
  "docs/assets/logo.svg",
  "docs/assets/manifest-and-modes.svg",
  "docs/assets/role-and-verdict-gate.svg",
  "docs/assets/skill-role-workflows.svg",
  "docs/assets/swarm-lifecycle.svg",
  "docs/assets/swarm-vs-agy-squad-roles.svg",
  "docs/stylesheets/extra.css"
];

const RETIRED_DENYLIST = [
  "bin/terminal.py",
  "mcp/run-state.mjs",
  "mcp/subagent-brief.mjs"
];

function validate(packages, { rootDir = repoRoot, fileContents = null } = {}) {
  assert.ok(Array.isArray(packages) && packages.length === 1 && packages[0] && typeof packages[0] === "object",
    "Expected one npm pack JSON package record");
  const entries = packages[0].files;
  assert.ok(Array.isArray(entries) && entries.length > 0,
    "Expected a nonempty npm pack file list");
  const names = entries.map(entry => entry?.path);
  assert.ok(names.every(name => typeof name === "string" && name.length > 0),
    "Every npm pack file must have a nonempty path");
  assert.equal(new Set(names).size, names.length, "Duplicate package paths");

  const unsafe = names.filter(name =>
    name.startsWith("/") || name.includes("\\") ||
    name.split("/").some(part => !part || part === "." || part === "..")
  );
  assert.deepEqual(unsafe, [], `Unsafe package paths: ${unsafe.join(", ")}`);

  const hasBadSubpath = (name) => {
    const lower = name.toLowerCase();
    const segments = lower.split("/");
    return (
      lower.endsWith(".tgz") ||
      lower.endsWith(".log") ||
      lower.endsWith(".bak") ||
      lower.endsWith(".tmp") ||
      segments.some(seg => seg === ".env" || seg.startsWith(".env.") || seg === ".ds_store") ||
      /(?:^|\/)scratch(?:\/|$)/.test(lower) ||
      lower === "docs/plans" ||
      lower.startsWith("docs/plans/") ||
      lower === "docs/reviews" ||
      lower.startsWith("docs/reviews/") ||
      lower === "docs/assets/social-preview.png" ||
      lower === ".agents" ||
      lower.startsWith(".agents/") ||
      lower === "scripts/release-preflight.mjs" ||
      lower === "scripts/diagnose.mjs" ||
      MAINTAINER_SKILLS.some((skill) => {
        const prefix = `skills/${skill.toLowerCase()}`;
        return lower === prefix || lower.startsWith(`${prefix}/`);
      })
    );
  };
  const allowed = names.filter(name =>
    !hasBadSubpath(name) &&
    (name === "package.json" || name === "plugin.json" || name === "mcp_config.json" ||
      name === "README.md" || name === "README.zh-CN.md" || name === "README.zh-TW.md" || name === "CHANGELOG.md" ||
      name === "install.sh" || name === "install.ps1" ||
      name === "LICENSE" || name === "LICENSE.md" || name === "LICENSE.txt" ||
      name.startsWith("agents/") || name.startsWith("assets/") || name.startsWith("bin/") || name.startsWith("mcp/") ||
      name.startsWith("scripts/") ||
      name.startsWith("skills/") || name.startsWith("docs/"))
  );
  const forbidden = names.filter(name => !allowed.includes(name) || RETIRED_DENYLIST.includes(name));
  assert.deepEqual(forbidden, [],
    `Forbidden npm package contents: ${forbidden.join(", ")}`);

  const present = new Set(names);
  for (const file of REQUIRED) {
    assert.ok(present.has(file), `Missing required npm package file: ${file}`);
  }

  // SKILL-002: Verify every local relative link in packaged skills/**/*.md resolves within its own skill directory
  const brokenSkillLinks = [];
  for (const name of names) {
    if (!name.startsWith("skills/") || !name.endsWith(".md")) continue;
    const skillFolder = name.split("/").slice(0, 2).join("/");
    const markdown =
      fileContents && Object.hasOwn(fileContents, name)
        ? fileContents[name]
        : fs.readFileSync(path.join(rootDir, name), "utf8");
    const stripped = stripCode(stripHtmlComments(markdown));
    const baseDir = path.posix.dirname(name);
    for (const { target: rawTarget } of extractMarkdownLinks(stripped)) {
      const cleanTarget = rawTarget.split("?")[0];
      if (!cleanTarget || /^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|\/)/.test(cleanTarget)) continue;
      if (cleanTarget.includes("\\")) {
        brokenSkillLinks.push(`${name} -> ${rawTarget}`);
        continue;
      }
      const resolved = path.posix.normalize(path.posix.join(baseDir, cleanTarget));
      const crossesSkillEntry = !resolved.startsWith(`${skillFolder}/`) && path.posix.basename(resolved) === "SKILL.md";
      if (resolved === ".." || resolved.startsWith("../") || !resolved.startsWith("skills/") || crossesSkillEntry) {
        brokenSkillLinks.push(`${name} -> ${rawTarget} (escapes ${skillFolder}/: ${resolved})`);
      } else if (!present.has(resolved)) {
        brokenSkillLinks.push(`${name} -> ${rawTarget} (absent from package: ${resolved})`);
      }
    }
  }
  assert.deepEqual(brokenSkillLinks, [], `Broken or unpackaged relative skill links: ${brokenSkillLinks.join(", ")}`);

  return names.length;
}

function selfTest() {
  const fixture = extra => [{ files: [...REQUIRED, ...extra].map(p => ({ path: p })) }];
  assert.equal(validate(fixture(["docs/extra-guide.md"])), REQUIRED.length + 1);
  const badCases = [
    "tests/leaked.mjs",
    "benchmarks/private.json",
    "scratch/trace.log",
    "docs/scratch/leak.md",
    "docs/plans",
    "docs/plans/LEDGER.md",
    "docs/plans/pr3-option-b-fixes.md",
    "docs/reviews",
    "docs/reviews/pr5-reconciled-review.md",
    "docs/assets/social-preview.png",
    "docs/package.tgz",
    "mcp/debug.log",
    "mcp/.env",
    "mcp/.ENV",
    "mcp/.env/secret",
    "scripts/.env.local",
    "docs/.DS_Store",
    "docs/.ds_store",
    "scripts/foo.bak",
    "scripts/FOO.BAK",
    "bin/bar.tmp",
    ".agents/teamwork/session.json",
    "other/private.txt",
    "../outside.txt",
    "bin/terminal.py",
    "mcp/run-state.mjs",
    "mcp/subagent-brief.mjs",
    "scripts/release-preflight.mjs",
    "scripts/diagnose.mjs",
    ".agents",
    ".agents/skills.json",
    ".agents/skills/self-diagnosis",
    ".agents/skills/self-diagnosis/SKILL.md",
    ".agents/skills/self-diagnosis/scripts/diagnose.mjs",
    ".agents/skills/platform-fit",
    ".agents/skills/platform-fit/SKILL.md",
    ".agents/skills/platform-fit/references/platform-fit-protocol.md"
  ];
  for (const bad of badCases) {
    assert.throws(() => validate(fixture([bad])),
      /Forbidden npm package contents|Unsafe package paths/,
      `Expected synthetic package with ${bad} to be rejected`);
  }
  assert.throws(() => validate([{ files: REQUIRED
    .filter(p => p !== "mcp/index.js").map(p => ({ path: p })) }]),
    /Missing required npm package file: mcp\/index.js/);

  // SKILL-002 self-test: cross-skill, broken, or escaping relative link in a packaged skill file must fail closed; valid/code-fenced links pass
  assert.throws(
    () => validate(fixture([]), {
      fileContents: {
        "skills/swarm-governance/SKILL.md": "See [pr-review](../pr-review/SKILL.md).\n"
      }
    }),
    /Broken or unpackaged relative skill links:.*escapes skills\/swarm-governance\//,
    "Cross-skill relative link escaping skills/swarm-governance/ must be rejected"
  );
  assert.throws(
    () => validate(fixture([]), {
      fileContents: {
        "skills/swarm-governance/SKILL.md": "See [platform-fit](../../.agents/skills/platform-fit/SKILL.md).\n"
      }
    }),
    /Broken or unpackaged relative skill links:.*escapes skills\/swarm-governance\//,
    "Relative link to .agents/skills/platform-fit/SKILL.md must be rejected"
  );
  assert.throws(
    () => validate(fixture([]), {
      fileContents: {
        "skills/pr-review/SKILL.md": "See [missing](./references/does-not-exist.md#sec).\n"
      }
    }),
    /Broken or unpackaged relative skill links:.*does-not-exist\.md/,
    "SKILL-002: broken relative link in packaged skill file must be rejected"
  );
  assert.throws(
    () => validate(fixture([]), {
      fileContents: {
        "skills/pr-review/SKILL.md": "See [tools](../../docs/tools.md).\n"
      }
    }),
    /Broken or unpackaged relative skill links:.*escapes skills\/pr-review\//,
    "PR15-TEST-002: relative link escaping skills/pr-review/ into packed docs/ must be rejected"
  );
  assert.equal(
    validate(fixture([]), {
      fileContents: {
        "skills/pr-review/SKILL.md":
          "See [standard](./references/pr-review-standard.md#top) and [docs](https://paragon-ux.github.io/Agy-Squad/).\n" +
          "```md\n[ignored](../../.agents/skills/self-diagnosis/SKILL.md)\n```\n"
      }
    }),
    REQUIRED.length
  );

  // R1-SEC-004: linear-time Markdown link scanning on pathological unclosed link payloads (< 500 ms)
  const tLinks = performance.now();
  assert.equal(
    validate(fixture([]), {
      fileContents: {
        "skills/pr-review/SKILL.md":
          "[a](b".repeat(20_000) + "\n" + "[a](b ".repeat(20_000) + ")\n" + "[a](b \"".repeat(20_000) + "\n"
      }
    }),
    REQUIRED.length
  );
  const linksMs = performance.now() - tLinks;
  assert.ok(linksMs < 500, `R1-SEC-004: verify-package link scanner took ${linksMs.toFixed(1)} ms (>= 500 ms)`);

  console.log(`Package verifier self-test passed (positive + ${badCases.length + 5} negatives)`);
}

if (process.argv[2] === "--self-test") {
  selfTest();
} else {
  const usage = "Usage: node tests/verify-package.mjs [<npm-pack-json> | - | --self-test]";
  assert.ok(process.argv.length === 2 || process.argv.length === 3, usage);
  const useStdin = process.argv.length === 2 || process.argv[2] === "-";
  if (process.argv.length === 2 && process.stdin.isTTY) {
    assert.fail(usage);
  }
  const raw = useStdin
    ? await text(process.stdin)
    : fs.readFileSync(process.argv[2], "utf8");
  const packages = JSON.parse(raw);
  console.log(`Package boundary verified (${validate(packages)} files)`);
}
