import { describe, expect, it } from "vitest";
import { humanizeCategory, initialsFromName } from "./template-editor-display";

describe("initialsFromName", () => {
  it("uses first letters from the first two words", () => {
    expect(initialsFromName("Mainstage Fest 2026")).toBe("MF");
  });

  it("uses the first two letters for a single word", () => {
    expect(initialsFromName("North")).toBe("NO");
  });

  it("returns undefined for blank names", () => {
    expect(initialsFromName("   ")).toBeUndefined();
  });
});

describe("humanizeCategory", () => {
  it("turns enum-ish values into title-case labels", () => {
    expect(humanizeCategory("VIP_ACCESS")).toBe("Vip Access");
  });
});
