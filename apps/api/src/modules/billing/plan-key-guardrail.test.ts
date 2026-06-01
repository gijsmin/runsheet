import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");

const SCANNED_DIRS = ["apps/api/src", "apps/dashboard/src"];

const ALLOWED_PREFIXES = [
  "apps/api/src/modules/billing/",
  "apps/dashboard/src/modules/workspaces/billing/",
];

const FORBIDDEN_PLAN_COMPARISON =
  /\b(?:plan|planKey|targetPlanKey|pendingPlanKey)\s*(?:={2,3}|!={1,2})\s*["'](?:free|pro|scale|enterprise|FREE|PRO|SCALE|ENTERPRISE)["']|["'](?:free|pro|scale|enterprise|FREE|PRO|SCALE|ENTERPRISE)["']\s*(?:={2,3}|!={1,2})\s*\b(?:plan|planKey|targetPlanKey|pendingPlanKey)\b/g;

const GUARDRAIL_TEST_TIMEOUT_MS = 20_000;

describe("plan-key guardrail", () => {
  it(
    "keeps plan-key comparisons inside billing modules",
    async () => {
      const files = (
        await Promise.all(
          SCANNED_DIRS.map((dir) =>
            collectSourceFiles(path.join(REPO_ROOT, dir)),
          ),
        )
      ).flat();
      const violations: string[] = [];

      for (const file of files) {
        const relativePath = toRelativePath(file);
        if (isAllowedPath(relativePath) || isTestFile(relativePath)) continue;

        const source = await readFile(file, "utf8");
        for (const match of source.matchAll(FORBIDDEN_PLAN_COMPARISON)) {
          const line = lineNumberForIndex(source, match.index ?? 0);
          violations.push(`${relativePath}:${line}: ${match[0]}`);
        }
      }

      expect(violations).toEqual([]);
    },
    GUARDRAIL_TEST_TIMEOUT_MS,
  );
});

async function collectSourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) return collectSourceFiles(fullPath);
      if (entry.isFile() && /\.[cm]?[tj]sx?$/.test(entry.name)) {
        return [fullPath];
      }
      return [];
    }),
  );
  return nested.flat();
}

function toRelativePath(file: string): string {
  return path.relative(REPO_ROOT, file).split(path.sep).join("/");
}

function isAllowedPath(relativePath: string): boolean {
  return ALLOWED_PREFIXES.some((prefix) => relativePath.startsWith(prefix));
}

function isTestFile(relativePath: string): boolean {
  return (
    relativePath.endsWith(".test.ts") ||
    relativePath.endsWith(".test.tsx") ||
    relativePath.endsWith(".integration.test.ts") ||
    relativePath.endsWith(".integration.test.tsx")
  );
}

function lineNumberForIndex(source: string, index: number): number {
  return source.slice(0, index).split("\n").length;
}
