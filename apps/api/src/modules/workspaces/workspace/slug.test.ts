import { describe, expect, it } from "vitest";
import {
  toSlugBase,
  workspaceSlugCandidates,
  workspaceSlugForAttempt,
} from "@/modules/workspaces/workspace/slug";

describe("toSlugBase", () => {
  it("lowercases and hyphenates", () => {
    expect(toSlugBase("Hello World")).toBe("hello-world");
  });

  it("strips diacritics", () => {
    expect(toSlugBase("Café")).toBe("cafe");
    expect(toSlugBase("Niño")).toBe("nino");
  });

  it("collapses repeated separators and trims edges", () => {
    expect(toSlugBase("a___b")).toBe("a-b");
    expect(toSlugBase("a   b")).toBe("a-b");
    expect(toSlugBase("---hi---")).toBe("hi");
  });

  it("falls back to 'workspace' for empty or punctuation-only inputs", () => {
    expect(toSlugBase("")).toBe("workspace");
    expect(toSlugBase("---")).toBe("workspace");
    expect(toSlugBase("&&&")).toBe("workspace");
  });

  it("truncates to 60 chars", () => {
    const long = "a".repeat(80);
    expect(toSlugBase(long).length).toBe(60);
  });
});

describe("workspaceSlugForAttempt", () => {
  it("attempt 0 returns the base verbatim", () => {
    expect(workspaceSlugForAttempt("acme", 0)).toBe("acme");
  });

  it("attempt 1 appends -2", () => {
    expect(workspaceSlugForAttempt("acme", 1)).toBe("acme-2");
  });

  it("attempt 4 appends -5", () => {
    expect(workspaceSlugForAttempt("acme", 4)).toBe("acme-5");
  });

  it("truncates the base when total would exceed 60 chars (suffix preserved)", () => {
    const base = "a".repeat(60);
    const result = workspaceSlugForAttempt(base, 1);
    expect(result.endsWith("-2")).toBe(true);
    expect(result.length).toBeLessThanOrEqual(60);
  });
});

describe("workspaceSlugCandidates", () => {
  it("returns bounded candidates derived from the workspace name", () => {
    expect(workspaceSlugCandidates("Acme Events", 3)).toEqual([
      "acme-events",
      "acme-events-2",
      "acme-events-3",
    ]);
  });

  it("skips reserved derived candidates and keeps suffix attempts stable", () => {
    expect(workspaceSlugCandidates("API", 3)).toEqual(["api-2", "api-3"]);
  });
});
