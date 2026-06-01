import { describe, expect, it } from "vitest";
import { formatLimit } from "@/modules/workspaces/billing/lib/format-limit";

describe("formatLimit", () => {
  it("returns { kind: 'unlimited' } for null", () => {
    expect(formatLimit(null)).toEqual({ kind: "unlimited" });
  });

  it("returns { kind: 'value' } with a number string for finite limits", () => {
    expect(formatLimit(750)).toEqual({ kind: "value", value: "750" });
    expect(formatLimit(1)).toEqual({ kind: "value", value: "1" });
    expect(formatLimit(5000)).toEqual({ kind: "value", value: "5,000" });
  });

  it("treats zero as a finite limit, not unlimited", () => {
    expect(formatLimit(0)).toEqual({ kind: "value", value: "0" });
  });
});
