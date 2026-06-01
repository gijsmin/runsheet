import { describe, expect, it } from "vitest";
import {
  formatTemplateKey,
  isTemplateKey,
  parseTemplateKey,
} from "./template-key";

describe("template-key", () => {
  it("parses a valid system template key", () => {
    expect(parseTemplateKey("system.workspace_invitation.v1")).toEqual({
      namespace: "system",
      name: "workspace_invitation",
      version: 1,
    });
  });

  it("parses dotted system template names", () => {
    expect(parseTemplateKey("system.billing.payment_failed.v1")).toEqual({
      namespace: "system",
      name: "billing.payment_failed",
      version: 1,
    });
  });

  it("parses a valid event template key", () => {
    expect(parseTemplateKey("event.briefing.v3")).toEqual({
      namespace: "event",
      name: "briefing",
      version: 3,
    });
  });

  it("rejects invalid namespaces", () => {
    expect(() => parseTemplateKey("marketing.foo.v1")).toThrow();
  });

  it("rejects malformed names", () => {
    expect(() => parseTemplateKey("system.Foo.v1")).toThrow();
    expect(() => parseTemplateKey("system.123foo.v1")).toThrow();
  });

  it("rejects malformed versions", () => {
    expect(() => parseTemplateKey("system.foo.v01")).toThrow();
    expect(() => parseTemplateKey("system.foo.v0")).toThrow();
    expect(() => parseTemplateKey("system.foo.vA")).toThrow();
  });

  it("round-trips parse and format", () => {
    const key = "system.workspace_ready.v1";
    expect(formatTemplateKey(parseTemplateKey(key))).toBe(key);
  });

  it("isTemplateKey narrows valid strings", () => {
    expect(isTemplateKey("system.workspace_invitation.v1")).toBe(true);
    expect(isTemplateKey("system.billing.payment_failed.v1")).toBe(true);
    expect(isTemplateKey("system.foo bar.v1")).toBe(false);
    expect(isTemplateKey("system.not_registered.v1")).toBe(false);
    expect(isTemplateKey("event.briefing.v3")).toBe(false);
  });
});
