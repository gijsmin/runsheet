import { existsSync, readdirSync, readFileSync } from "node:fs";
import {
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const dashboardRoot = join(repoRoot, "apps/dashboard");
const dashboardSrcRoot = join(dashboardRoot, "src");
const uiSrcRoot = join(repoRoot, "packages/ui/src");

const sourceRoots = [dashboardSrcRoot, uiSrcRoot];
const storybookOnlyRoots = [
  join(dashboardRoot, ".storybook"),
  join(dashboardSrcRoot, "storybook"),
  join(uiSrcRoot, "storybook"),
];
const aliasRoots = [
  { prefix: "@/", root: dashboardSrcRoot },
  { prefix: "@runsheet/ui/", root: uiSrcRoot },
];

const sourceFilePattern = /\.[cm]?[jt]sx?$/;
const testFilePattern = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const storyFilePattern = /\.stories(?:\.[cm]?[jt]sx?)?$/;
const mdxFilePattern = /\.mdx$/;
const importSpecifierPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[^"'()]*?\s+from\s+)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

const isInside = (path, parent) => {
  const relativePath = relative(parent, path);
  return (
    relativePath === "" ||
    (!relativePath.startsWith("..") && !isAbsolute(relativePath))
  );
};

const isAllowedImportingFile = (path) =>
  storybookOnlyRoots.some((root) => isInside(path, root)) ||
  storyFilePattern.test(path) ||
  testFilePattern.test(path);

const resolveImportCandidates = (specifier, importer) => {
  if (specifier.startsWith(".")) {
    return [resolve(dirname(importer), specifier)];
  }

  const alias = aliasRoots.find(({ prefix }) => specifier.startsWith(prefix));
  if (!alias) return [];

  return [join(alias.root, specifier.slice(alias.prefix.length))];
};

const isForbiddenImport = (specifier, importer) => {
  if (specifier.includes(".storybook/") || specifier.includes(".storybook\\"))
    return true;
  if (storyFilePattern.test(specifier)) return true;
  if (mdxFilePattern.test(specifier)) return true;

  const candidates = resolveImportCandidates(specifier, importer);
  return candidates.some(
    (path) =>
      storybookOnlyRoots.some((root) => isInside(path, root)) ||
      storyFilePattern.test(path) ||
      extname(path) === ".mdx",
  );
};

const getLineNumber = (source, index) =>
  source.slice(0, index).split("\n").length;

const sourceFiles = [];

const walk = (dir) => {
  if (!existsSync(dir)) return;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(path);
      continue;
    }
    if (sourceFilePattern.test(entry.name)) sourceFiles.push(path);
  }
};

for (const root of sourceRoots) walk(root);

const failures = [];

for (const file of sourceFiles) {
  if (isAllowedImportingFile(file)) continue;

  const source = readFileSync(file, "utf8");
  const matches = source.matchAll(importSpecifierPattern);

  for (const match of matches) {
    const specifier = match[1] ?? match[2];
    if (specifier && isForbiddenImport(specifier, file)) {
      failures.push(
        `${relative(repoRoot, file)}:${getLineNumber(
          source,
          match.index ?? 0,
        )} imports ${specifier}`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error("Production files must not import Storybook-only modules:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
