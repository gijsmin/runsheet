#!/usr/bin/env node
// On a PR, require a changeset when releasable code (apps/** or packages/**, excluding tests,
// stories, and docs) changed — unless the `no-release-impact` label is set (the workflow skips
// this check when that label is present). Changesets are release METADATA only; they are NOT the
// deploy source of truth (that is the git SHA + image digest + Cloud Run revision + environment).
// Plain Node, no deps (the repo requires Node >=24).
//
// Usage: node scripts/check-changeset.mjs [baseRef]   (default base: env CHANGESET_CHECK_BASE | origin/main)

import { execSync } from "node:child_process";

const base = process.argv[2] || process.env.CHANGESET_CHECK_BASE || "origin/main";

let changed;
try {
  changed = execSync(`git diff --name-only ${base}...HEAD`, { encoding: "utf8" })
    .trim()
    .split("\n")
    .filter(Boolean);
} catch (e) {
  console.log(`changeset-check: cannot diff against ${base} (skipping): ${e.message}`);
  process.exit(0);
}

// A changeset markdown file (not the README) added/modified satisfies the check.
if (changed.some((f) => /^\.changeset\/.+\.md$/.test(f) && !/\/README\.md$/i.test(f))) {
  console.log("changeset-check: a changeset is present ✓");
  process.exit(0);
}

const isReleasable = (f) =>
  (f.startsWith("apps/") || f.startsWith("packages/")) &&
  !/(^|\/)(test|tests|__tests__|__mocks__)\//.test(f) &&
  !/\.(test|spec|stories)\.[cm]?[tj]sx?$/.test(f) &&
  !/\.stories\./.test(f) &&
  !/\.mdx?$/i.test(f) &&
  !/(^|\/)docs\//.test(f);

const releasable = changed.filter(isReleasable);
if (releasable.length === 0) {
  console.log("changeset-check: no releasable app/package code changed; no changeset needed ✓");
  process.exit(0);
}

console.error("::error::This PR changes releasable code but has no changeset.");
console.error("Add one with `pnpm changeset` (release notes / version metadata only — NOT the deploy source of truth),");
console.error("or apply the `no-release-impact` label if this PR has no user-facing release impact.");
console.error("Releasable files:");
for (const f of releasable.slice(0, 20)) console.error(`  - ${f}`);
if (releasable.length > 20) console.error(`  … and ${releasable.length - 20} more`);
process.exit(1);
