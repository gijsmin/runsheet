import { describe, expect, it } from "vitest";
import { parseStableEmailType } from "./email-type";

describe("parseStableEmailType", () => {
  it("strips only the final version suffix from dotted template names", () => {
    expect(parseStableEmailType("system.workspace_deactivated.v1")).toBe(
      "system.workspace_deactivated",
    );
    expect(parseStableEmailType("system.billing.payment_failed.v1")).toBe(
      "system.billing.payment_failed",
    );
    expect(parseStableEmailType("system.foo.bar.v12")).toBe("system.foo.bar");
  });

  it("rejects malformed keys without a final version suffix", () => {
    expect(() => parseStableEmailType("system.workspace_ready")).toThrow(
      /Invalid email template key/,
    );
    expect(() => parseStableEmailType("system.workspace_ready.v0")).toThrow(
      /Invalid email template key/,
    );
    expect(() =>
      parseStableEmailType("system.workspace_ready.v1.extra"),
    ).toThrow(/Invalid email template key/);
  });
});
