import { describe, expect, it } from "vitest";
import { isAllowedAssignedItemTransition } from "./assigned-item-transitions";

describe("isAllowedAssignedItemTransition", () => {
  it("allows the four legal transitions", () => {
    expect(isAllowedAssignedItemTransition("pending", "approved")).toBe(true);
    expect(isAllowedAssignedItemTransition("pending", "declined")).toBe(true);
    expect(isAllowedAssignedItemTransition("approved", "revoked")).toBe(true);
    expect(isAllowedAssignedItemTransition("revoked", "pending")).toBe(true);
  });

  it("rejects illegal transitions", () => {
    expect(isAllowedAssignedItemTransition("declined", "approved")).toBe(false);
    expect(isAllowedAssignedItemTransition("revoked", "approved")).toBe(false);
    expect(isAllowedAssignedItemTransition("approved", "declined")).toBe(false);
    expect(isAllowedAssignedItemTransition("approved", "pending")).toBe(false);
    expect(isAllowedAssignedItemTransition("pending", "revoked")).toBe(false);
    expect(isAllowedAssignedItemTransition("declined", "pending")).toBe(false);
    expect(isAllowedAssignedItemTransition("declined", "revoked")).toBe(false);
  });

  it("treats same-status as not a transition (no-ops are handled separately)", () => {
    expect(isAllowedAssignedItemTransition("pending", "pending")).toBe(false);
    expect(isAllowedAssignedItemTransition("approved", "approved")).toBe(false);
    expect(isAllowedAssignedItemTransition("declined", "declined")).toBe(false);
    expect(isAllowedAssignedItemTransition("revoked", "revoked")).toBe(false);
  });
});
