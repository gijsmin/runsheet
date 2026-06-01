import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadRootEnv } from "./load-env";

const SENTINEL = "RUNSHEET_CONFIG_LOAD_ENV_TEST";

describe("loadRootEnv", () => {
  afterEach(() => {
    process.env.VITEST = "true";
    delete process.env[SENTINEL];
  });

  it("is a no-op under Vitest (tests own their env)", () => {
    // VITEST is set while this suite runs, so loading must not touch process.env.
    const dir = mkdtempSync(join(tmpdir(), "cfg-vitest-"));
    try {
      writeFileSync(join(dir, ".env"), `${SENTINEL}=from-file\n`);
      loadRootEnv({ rootDir: dir });
      expect(process.env[SENTINEL]).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("loads <rootDir>/.env when not under Vitest", () => {
    const dir = mkdtempSync(join(tmpdir(), "cfg-load-"));
    try {
      writeFileSync(join(dir, ".env"), `${SENTINEL}=from-file\n`);
      delete process.env.VITEST;
      loadRootEnv({ rootDir: dir });
      expect(process.env[SENTINEL]).toBe("from-file");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("is a no-op when the root .env is absent", () => {
    const dir = mkdtempSync(join(tmpdir(), "cfg-missing-"));
    try {
      delete process.env.VITEST;
      expect(() => loadRootEnv({ rootDir: dir })).not.toThrow();
      expect(process.env[SENTINEL]).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
