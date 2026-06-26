#!/usr/bin/env node
// Fail CI on destructive DB migration statements unless explicitly acknowledged with a
// `-- safe-destructive: <reason>` marker in the SAME migration file. The marker does NOT make a
// migration safe — it forces a human to acknowledge the risk; production still requires the prd
// GitHub Environment approval before it runs. Plain Node, no deps (the repo requires Node >=24).
//
// Usage: node scripts/check-migrations-safety.mjs [baseRef]
//   baseRef: a git ref/sha to diff against (default: env MIGRATION_CHECK_BASE, else origin/main).
// Scans ADDED/MODIFIED *.sql under packages/database/migrations changed since baseRef. If git or the
// base ref is unavailable it falls back to scanning all tracked migration files (conservative).

import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const MIG_DIR = "packages/database/migrations";

// Each pattern is tested against a SINGLE statement so an ALTER ... ADD followed later by an
// unrelated DROP in another statement can't false-positive.
const DESTRUCTIVE = [
  { re: /\bDROP\s+TABLE\b/i, what: "DROP TABLE" },
  { re: /\bDROP\s+SCHEMA\b/i, what: "DROP SCHEMA" },
  { re: /\bDROP\s+COLUMN\b/i, what: "DROP COLUMN" },
  { re: /\bALTER\s+TABLE\b[\s\S]*\bDROP\b/i, what: "ALTER TABLE ... DROP" },
  { re: /\bTRUNCATE\b/i, what: "TRUNCATE" },
  { re: /\bDROP\s+TYPE\b/i, what: "DROP TYPE" },
];
const MARKER = /--\s*safe-destructive:\s*\S/i;

function sh(cmd) {
  return execSync(cmd, { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] }).trim();
}

const base = process.argv[2] || process.env.MIGRATION_CHECK_BASE || "origin/main";

let files;
let scope;
try {
  const out = sh(`git diff --name-only --diff-filter=AM ${base}...HEAD -- ${MIG_DIR}`);
  files = out ? out.split("\n").filter((f) => f.endsWith(".sql")) : [];
  scope = `changed since ${base}`;
} catch {
  try {
    files = sh(`git ls-files ${MIG_DIR}/*.sql`).split("\n").filter(Boolean);
    scope = "all tracked migrations (no git base)";
  } catch {
    files = [];
    scope = "none";
  }
}

if (files.length === 0) {
  console.log(`migration-safety: no migration files to check (${scope}).`);
  process.exit(0);
}

let failures = 0;
for (const file of files) {
  let sql;
  try {
    sql = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const statements = sql.split(/-->\s*statement-breakpoint|;/i);
  const hits = new Set();
  for (const stmt of statements) {
    for (const d of DESTRUCTIVE) if (d.re.test(stmt)) hits.add(d.what);
  }
  if (hits.size === 0) continue;
  const list = [...hits].join(", ");
  if (MARKER.test(sql)) {
    console.log(`ok (acknowledged): ${file} — ${list}`);
  } else {
    failures++;
    console.error(`::error file=${file}::destructive migration (${list}) without a '-- safe-destructive: <reason>' marker`);
  }
}

if (failures > 0) {
  console.error(`\nmigration-safety: ${failures} destructive migration file(s) need a '-- safe-destructive: <reason>' acknowledgement.`);
  console.error("The marker only ACKNOWLEDGES the risk; it does not make the migration safe. Production still requires approval.");
  process.exit(1);
}
console.log(`migration-safety: ${files.length} file(s) checked (${scope}); no unacknowledged destructive statements.`);
