#!/usr/bin/env node
// Repo-specific source-boundary checks that are awkward to express through
// TypeScript or Biome alone. Keep this dependency-free so it can run early in
// local and CI validation.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const apiSrcRoot = join(repoRoot, "apps/api/src");
const dashboardSrcRoot = join(repoRoot, "apps/dashboard/src");
const workerSrcRoot = join(repoRoot, "apps/worker/src");

const sourceFilePattern = /\.[cm]?[jt]sx?$/;
const testFilePattern = /\.(?:test|spec|integration\.test)\.[cm]?[jt]sx?$/;
const storyFilePattern = /\.stories(?:\.[cm]?[jt]sx?)?$/;
const importSpecifierPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[^"'()]*?\s+from\s+)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

const ignoredSegments = new Set([
  "generated",
  "migrations",
  "dist",
  "coverage",
  ".turbo",
]);

const isInside = (path, parent) => {
  const relativePath = relative(parent, path);
  return (
    relativePath === "" ||
    (!relativePath.startsWith("..") && !isAbsolute(relativePath))
  );
};

const hasIgnoredSegment = (path) =>
  relative(repoRoot, path)
    .split("/")
    .some((segment) => ignoredSegments.has(segment));

const isCheckedSourceFile = (path) =>
  sourceFilePattern.test(path) &&
  !testFilePattern.test(path) &&
  !storyFilePattern.test(path) &&
  !hasIgnoredSegment(path);

const walk = (dir, files = []) => {
  if (!existsSync(dir)) return files;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!ignoredSegments.has(entry.name)) walk(path, files);
      continue;
    }
    if (isCheckedSourceFile(path)) files.push(path);
  }

  return files;
};

const getLineNumber = (source, index) =>
  source.slice(0, index).split("\n").length;

const toRepoPath = (path) => relative(repoRoot, path);

const isDashboardComponentFile = (path) => {
  if (!isInside(path, dashboardSrcRoot)) return false;
  const rel = relative(dashboardSrcRoot, path);
  return rel.startsWith("components/") || rel.includes("/components/");
};

const isForbiddenDashboardComponentImport = (specifier) =>
  specifier === "urql" ||
  specifier.startsWith("@/graphql/") ||
  specifier === "@/lib/graphql" ||
  specifier === "@/lib/urql-client";

const allowedActivityWriter = join(apiSrcRoot, "core/activity/record.ts");
const allowedGetDbRuntimeFiles = new Set([
  join(apiSrcRoot, "core/http/readiness.routes.ts"),
]);

const isAllowedGetDbFile = (path) =>
  allowedGetDbRuntimeFiles.has(path) ||
  relative(apiSrcRoot, path).startsWith("modules/billing/scripts/");

const failures = [];
const files = [
  ...walk(apiSrcRoot),
  ...walk(workerSrcRoot),
  ...walk(dashboardSrcRoot),
];

for (const file of files) {
  const source = readFileSync(file, "utf8");

  if (isDashboardComponentFile(file)) {
    for (const match of source.matchAll(importSpecifierPattern)) {
      const specifier = match[1] ?? match[2];
      if (specifier && isForbiddenDashboardComponentImport(specifier)) {
        failures.push(
          `${toRepoPath(file)}:${getLineNumber(
            source,
            match.index ?? 0,
          )} dashboard components must import module API hooks/types instead of ${specifier}`,
        );
      }
    }
  }

  if (
    isInside(file, apiSrcRoot) &&
    file !== allowedActivityWriter &&
    source.includes("repos.activityLog.insert")
  ) {
    failures.push(
      `${toRepoPath(file)} writes activity rows directly; use core/activity/record.ts`,
    );
  }

  if (
    (isInside(file, apiSrcRoot) || isInside(file, workerSrcRoot)) &&
    !isAllowedGetDbFile(file) &&
    /\.getDb\s*\(/.test(source)
  ) {
    failures.push(
      `${toRepoPath(file)} calls getDb(); use repos/transaction boundaries instead`,
    );
  }
}

if (failures.length > 0) {
  console.error("source-boundary checks FAILED:");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  `source-boundary checks OK: ${files.length} production source file(s) scanned.`,
);
