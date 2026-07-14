import { describe, expect, it } from "vitest";
import { describeLogoutRisk } from "./logout-guard";

describe("describeLogoutRisk", () => {
  it("passes through with a clean queue", () => {
    expect(describeLogoutRisk({ pending: 0, failed: 0 })).toEqual({
      requiresChoice: false,
    });
  });

  it("requires an explicit choice with undelivered work", () => {
    const risk = describeLogoutRisk({ pending: 3, failed: 0 });
    expect(risk.requiresChoice).toBe(true);
    if (!risk.requiresChoice) throw new Error("expected choice");
    expect(risk.message).toContain("3 updates saved only on this device");
    expect(risk.message).toContain("across this account");
    expect(risk.message).toContain("discard all downloaded data");
  });

  it("mentions failed work distinctly and uses singular forms", () => {
    const risk = describeLogoutRisk({ pending: 1, failed: 1 });
    if (!risk.requiresChoice) throw new Error("expected choice");
    expect(risk.message).toContain("1 update saved only on this device");
    expect(risk.message).toContain("1 update that needs attention");
  });
});
