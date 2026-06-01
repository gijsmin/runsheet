import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const WORKSPACE_MARKER = "pnpm-workspace.yaml";

/** Walks up from `start` to the directory holding pnpm-workspace.yaml, if any. */
const findWorkspaceRoot = (start: string): string | undefined => {
  let dir = start;
  while (!existsSync(join(dir, WORKSPACE_MARKER))) {
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
  return dir;
};

/**
 * Loads the repo-root `.env` into `process.env` as a dev convenience. No-op when
 * running under Vitest (tests own their env), when no workspace root is found
 * (e.g. a production image), or when the file is absent. `process.loadEnvFile`
 * does not override env vars already present, so real platform env always wins.
 */
export function loadRootEnv(options?: { rootDir?: string }): void {
  if (process.env.VITEST) return;
  const root = options?.rootDir ?? findWorkspaceRoot(process.cwd());
  if (!root) return;
  const envPath = join(root, ".env");
  if (!existsSync(envPath)) return;
  process.loadEnvFile(envPath);
}
