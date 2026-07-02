import { describe, expect, it } from "vitest";
import { resolveEnterpriseContactHref } from "@/modules/workspaces/billing/lib/enterprise-contact";

describe("resolveEnterpriseContactHref", () => {
  it("returns the documented sales mailto", () => {
    expect(resolveEnterpriseContactHref()).toBe("mailto:sales@runsheet.events");
  });
});
