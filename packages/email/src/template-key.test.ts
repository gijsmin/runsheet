import { describe, expect, it } from "vitest";
import { isTemplateKey } from "./template-key";

describe("template-key", () => {
  it("isTemplateKey narrows valid strings", () => {
    expect(isTemplateKey("system.workspace_invitation.v1")).toBe(true);
    expect(isTemplateKey("system.billing.payment_failed.v1")).toBe(true);
    expect(isTemplateKey("system.foo bar.v1")).toBe(false);
    expect(isTemplateKey("system.not_registered.v1")).toBe(false);
    expect(isTemplateKey("event.briefing.v3")).toBe(false);
  });
});
