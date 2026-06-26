import { describe, expect, it } from "vitest";
import { templateArchiveNeedsImpactWarning } from "./template-archive-impact";

describe("templateArchiveNeedsImpactWarning", () => {
  it("warns when the template is referenced by at least one guestlist", () => {
    expect(templateArchiveNeedsImpactWarning(1)).toBe(true);
    expect(templateArchiveNeedsImpactWarning(5)).toBe(true);
  });

  it("does not warn when the template is unreferenced", () => {
    expect(templateArchiveNeedsImpactWarning(0)).toBe(false);
  });
});
