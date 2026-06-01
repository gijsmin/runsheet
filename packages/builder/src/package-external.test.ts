import { describe, expect, it } from "vitest";
import { shouldExternalizeImport } from "./package-external";

const options = {
  bundledWorkspaceScopes: ["@runsheet"],
  internalImportPrefixes: ["@/", "@generated/"],
};

describe("shouldExternalizeImport", () => {
  it("keeps workspace packages bundled", () => {
    expect(shouldExternalizeImport("@runsheet/database", options)).toBe(false);
    expect(shouldExternalizeImport("@runsheet/email/worker", options)).toBe(
      false,
    );
  });

  it("keeps app path aliases bundled", () => {
    expect(shouldExternalizeImport("@/app/config", options)).toBe(false);
    expect(shouldExternalizeImport("@generated/resolvers", options)).toBe(
      false,
    );
  });

  it("externalizes third-party and built-in imports", () => {
    expect(shouldExternalizeImport("@fastify/cookie", options)).toBe(true);
    expect(shouldExternalizeImport("postgres", options)).toBe(true);
    expect(shouldExternalizeImport("node:fs", options)).toBe(true);
  });
});
