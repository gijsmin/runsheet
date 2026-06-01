import { describe, expect, it, vi } from "vitest";
import { buildScripts } from "./script-runner";

describe("buildScripts", () => {
  it("runs every script when no known flags are present", async () => {
    const docker = vi.fn(async () => {});
    const worker = vi.fn(async () => {});

    await buildScripts({ docker, worker }, { argv: ["node", "build.ts"] });

    expect(docker).toHaveBeenCalledTimes(1);
    expect(worker).toHaveBeenCalledTimes(1);
  });

  it("runs only scripts selected by matching flags", async () => {
    const docker = vi.fn(async () => {});
    const worker = vi.fn(async () => {});

    await buildScripts(
      { docker, worker },
      { argv: ["node", "build.ts", "--docker"] },
    );

    expect(docker).toHaveBeenCalledTimes(1);
    expect(worker).not.toHaveBeenCalled();
  });
});
