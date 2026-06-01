import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { storybookCoverageConfig } from "./storybook-coverage.config.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const reportLimit = 40;

const toPosixPath = (path) => path.split("\\").join("/");
const fromRepoRoot = (path) => toPosixPath(relative(repoRoot, path));

const isInside = (path, parent) => {
  const relativePath = relative(parent, path);
  return (
    relativePath === "" ||
    (!relativePath.startsWith("..") && !isAbsolute(relativePath))
  );
};

const walkFiles = (dir) => {
  if (!existsSync(dir)) return [];

  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(path));
      continue;
    }
    files.push(path);
  }
  return files;
};

const matchesPattern = (relativePath, pattern) => {
  const normalizedPath = toPosixPath(relativePath);
  const segments = normalizedPath.split("/");

  if (pattern === "*.tsx") {
    return segments.length === 1 && normalizedPath.endsWith(".tsx");
  }

  if (pattern === "**/*.tsx") {
    return normalizedPath.endsWith(".tsx");
  }

  if (pattern === "**/components/*.tsx") {
    return (
      normalizedPath.endsWith(".tsx") &&
      segments.length >= 2 &&
      segments.at(-2) === "components"
    );
  }

  throw new Error(`Unsupported Storybook coverage pattern: ${pattern}`);
};

const hasColocatedStory = (file) => {
  const componentName = basename(file, ".tsx");
  const storyPath = join(dirname(file), `${componentName}.stories.tsx`);
  if (existsSync(storyPath)) return true;

  return readdirSync(dirname(file), { withFileTypes: true }).some((entry) => {
    if (!entry.isFile() || !entry.name.endsWith(".stories.tsx")) return false;

    const source = readFileSync(join(dirname(file), entry.name), "utf8");
    const importSpecifierPattern =
      /\b(?:import|export)\s+(?:type\s+)?(?:[^"'()]*?\s+from\s+)?["']([^"']+)["']/g;

    for (const match of source.matchAll(importSpecifierPattern)) {
      const specifier = match[1]?.replace(/\.tsx$/, "");
      if (!specifier) continue;
      if (specifier === `./${componentName}`) return true;
      if (specifier.endsWith(`/${componentName}`)) return true;
    }

    return false;
  });
};

const isNonCandidateFile = (relativePath) =>
  relativePath.endsWith(".stories.tsx") ||
  relativePath.endsWith(".test.tsx") ||
  relativePath.endsWith(".spec.tsx") ||
  relativePath.includes("/storybook/");

const ignoreEntries = storybookCoverageConfig.ignore.map((entry) => ({
  ...entry,
  absolutePath: join(repoRoot, entry.path),
}));

const findIgnoreEntry = (file) =>
  ignoreEntries.find((entry) => isInside(file, entry.absolutePath));

const scanScope = (scope) => {
  const root = join(repoRoot, scope.root);
  const rootFiles = walkFiles(root);
  const candidates = [];
  const skipped = [];

  for (const file of rootFiles) {
    const relativeToRoot = toPosixPath(relative(root, file));
    const relativeToRepo = fromRepoRoot(file);

    if (!matchesPattern(relativeToRoot, scope.pattern)) continue;
    if (isNonCandidateFile(relativeToRepo)) continue;

    const ignoreEntry = findIgnoreEntry(file);
    if (ignoreEntry) {
      skipped.push({
        file: relativeToRepo,
        reason: ignoreEntry.reason,
      });
      continue;
    }

    candidates.push({
      file: relativeToRepo,
      hasStory: hasColocatedStory(file),
    });
  }

  return {
    ...scope,
    candidates,
    skipped,
    found: candidates.filter((candidate) => candidate.hasStory),
    missing: candidates.filter((candidate) => !candidate.hasStory),
  };
};

const printFileList = (title, rows) => {
  if (rows.length === 0) return;

  console.log(`  ${title}:`);
  for (const row of rows.slice(0, reportLimit)) {
    console.log(
      typeof row === "string" ? `    - ${row}` : `    - ${row.file}: ${row.reason}`,
    );
  }
  if (rows.length > reportLimit) {
    console.log(`    ...and ${rows.length - reportLimit} more`);
  }
};

const printScopeReport = (label, report) => {
  console.log(`${label}: ${report.root} (${report.pattern})`);
  console.log(`  total candidates: ${report.candidates.length}`);
  console.log(`  stories found: ${report.found.length}`);
  console.log(`  missing stories: ${report.missing.length}`);
  console.log(`  skipped files: ${report.skipped.length}`);
  printFileList(
    "covered",
    report.found.map((candidate) => candidate.file),
  );
  printFileList(
    "missing",
    report.missing.map((candidate) => candidate.file),
  );
  printFileList("skipped", report.skipped);
};

const strictReports = storybookCoverageConfig.strict.map(scanScope);
const advisoryReports = storybookCoverageConfig.advisory.map(scanScope);

console.log("Storybook coverage report");
console.log("");

for (const report of strictReports) {
  printScopeReport("Strict", report);
  console.log("");
}

for (const report of advisoryReports) {
  printScopeReport("Advisory", report);
  console.log("");
}

const strictMissing = strictReports.flatMap((report) => report.missing);

if (strictMissing.length > 0) {
  console.error(
    `Storybook coverage check failed: ${strictMissing.length} strict candidate(s) are missing colocated stories.`,
  );
  process.exit(1);
}
