import { readdirSync, readFileSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = resolve(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../..",
);

describe("runtime package boundaries", () => {
  it("keeps the worker independent from the API app", () => {
    const violations = findSourceFiles(resolve(repoRoot, "apps/worker")).filter(
      (file) => {
        const source = readFileSync(file, "utf8");
        return (
          /from\s+["']apps\/api/.test(source) ||
          /from\s+["']@runsheet\/api/.test(source)
        );
      },
    );

    expect(toRelative(violations)).toEqual([]);
  });

  it("keeps packages independent from apps and app-local aliases", () => {
    const violations = findSourceFiles(resolve(repoRoot, "packages")).filter(
      (file) => {
        const source = readFileSync(file, "utf8");
        return (
          /from\s+["']apps\//.test(source) || /from\s+["']@\//.test(source)
        );
      },
    );

    expect(toRelative(violations)).toEqual([]);
  });

  it("keeps email and billing packages decoupled", () => {
    const emailViolations = findSourceFiles(
      resolve(repoRoot, "packages/email"),
    ).filter((file) =>
      readFileSync(file, "utf8").includes("@runsheet/billing"),
    );
    const billingViolations = findSourceFiles(
      resolve(repoRoot, "packages/billing"),
    ).filter((file) => readFileSync(file, "utf8").includes("@runsheet/email"));

    expect(toRelative([...emailViolations, ...billingViolations])).toEqual([]);
  });

  it("keeps apps/api free of worker-runtime constructors and worker entrypoints", () => {
    const bannedPatterns = [
      /createEmailWorker/,
      /createBillingActionOutboxWorker/,
      /createOverLimitReconciliationWorker/,
      /startOutboxWorker/,
      /from\s+["']@runsheet\/email\/worker["']/,
      /from\s+["']@runsheet\/billing\/outbox\/worker["']/,
    ];
    const violations = findSourceFiles(resolve(repoRoot, "apps/api")).filter(
      (file) => {
        const source = readFileSync(file, "utf8");
        return bannedPatterns.some((pattern) => pattern.test(source));
      },
    );

    expect(toRelative(violations)).toEqual([]);
  });

  it("keeps @runsheet/database free of upstream runtime imports", () => {
    const banned =
      /from\s+["']@runsheet\/(events|email|billing)["']|from\s+["']apps\//;
    const violations = findSourceFiles(
      resolve(repoRoot, "packages/database"),
    ).filter((file) => banned.test(readFileSync(file, "utf8")));

    expect(toRelative(violations)).toEqual([]);
  });

  it("keeps apps/api email and billing module facades free of worker symbols", () => {
    const banned =
      /createEmailWorker|createBillingActionOutboxWorker|createOverLimitReconciliationWorker|startOutboxWorker/;
    const files = [
      "apps/api/src/modules/email/module.ts",
      "apps/api/src/modules/billing/module.ts",
    ].map((rel) => resolve(repoRoot, rel));

    const violations = files.filter((file) =>
      banned.test(readFileSync(file, "utf8")),
    );

    expect(toRelative(violations)).toEqual([]);
  });

  it("does not start any recurring outbox/relay poller from the worker runtime", () => {
    const serverSource = readFileSync(
      resolve(repoRoot, "apps/worker/src/server.ts"),
      "utf8",
    );
    // Pub/Sub push is the only automatic trigger. These poller/relay starters
    // must not appear in the worker runtime entrypoint (the single-row processors
    // they wrapped stay in the packages for the push handlers + manual tooling).
    const bannedPollerStarts = [
      "startEmailWorker",
      "startBillingOutboxWorker",
      "createDomainEventRelay",
      "buildDispatcher",
    ];
    const present = bannedPollerStarts.filter((name) =>
      serverSource.includes(name),
    );

    expect(present).toEqual([]);
  });
});

const toRelative = (files: string[]): string[] =>
  files.map((file) => relative(repoRoot, file)).sort();

const findSourceFiles = (root: string): string[] =>
  walk(root).filter((file) => /\.(ts|tsx)$/.test(file));

const walk = (root: string): string[] => {
  const entries = readdirSync(root);
  const files: string[] = [];
  for (const entry of entries) {
    if (entry === "node_modules" || entry === "dist") continue;
    const path = resolve(root, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
};
