import { describe, expect, it } from "vitest";
import { getPreloadErrorReloadDecision } from "@/lib/preload-error";

describe("getPreloadErrorReloadDecision", () => {
  it("reloads only before a reload has already been attempted", () => {
    expect(getPreloadErrorReloadDecision({ alreadyReloaded: false })).toBe(
      "reload",
    );
    expect(getPreloadErrorReloadDecision({ alreadyReloaded: true })).toBe(
      "ignore",
    );
  });
});
