import fs from "node:fs";
import path from "node:path";

/** Finds the relative path from the workspace root to the current directory. */
export const findRelativeWorkspaceRoot = (
  marker = "pnpm-workspace.yaml",
): string => {
  let currentDir = process.cwd();

  while (true) {
    const markerPath = path.join(currentDir, marker);

    if (fs.existsSync(markerPath)) {
      return path.relative(path.dirname(markerPath), process.cwd()) || ".";
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      throw new Error(
        `Could not resolve workspace root; unable to find ${marker}`,
      );
    }

    currentDir = parentDir;
  }
};
