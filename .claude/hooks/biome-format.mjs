#!/usr/bin/env node
// PostToolUse(Edit|Write): format the edited file with Biome (formatting only,
// no lint fixes, so it never rewrites code the agent is mid-way through).
//
// Behavior:
// - Always exits 0 — a formatter failure must never block the session.
// - Only runs for Biome-handled extensions and skips generated paths.
// - Runs `biome format`, not a tool call, so it does not re-trigger PostToolUse.
import { execFileSync } from "node:child_process";
import { relative, isAbsolute, extname } from "node:path";

const done = () => process.exit(0);

if (process.env.CLAUDE_DISABLE_RUNSHEET_HOOKS === "1") done();

const EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".jsonc",
  ".css",
]);

const GENERATED = [
  "apps/api/generated/",
  "apps/api/src/core/graphql/persisted-operations.generated.json",
  "apps/api/src/core/graphql/persisted-operations.mobile.generated.json",
  "apps/dashboard/graphql-env.d.ts",
  "apps/dashboard/src/routeTree.gen.ts",
  "apps/mobile/graphql-env.d.ts",
  "apps/mobile/src/db/migrations/",
  "apps/web/src/routeTree.gen.ts",
  "packages/database/migrations/",
];

const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
};

try {
  const data = JSON.parse(await readStdin());
  const filePath = data.tool_input?.file_path;
  if (!filePath) done();

  const cwd = data.cwd || process.cwd();
  const rel = (isAbsolute(filePath) ? relative(cwd, filePath) : filePath)
    .split("\\")
    .join("/");

  if (!EXTENSIONS.has(extname(rel))) done();
  if (GENERATED.some((g) => rel === g || rel.startsWith(g))) done();

  execFileSync(
    "pnpm",
    [
      "--silent",
      "exec",
      "biome",
      "format",
      "--write",
      "--no-errors-on-unmatched",
      "--files-ignore-unknown=true",
      filePath,
    ],
    { cwd, stdio: "ignore", timeout: 30000 },
  );
} catch {
  // Never block on formatter failure.
}
process.exit(0);
