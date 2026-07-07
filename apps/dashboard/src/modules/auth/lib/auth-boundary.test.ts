import { describe, expect, it } from "vitest";
import { shouldResetAuthBoundary } from "@/modules/auth/lib/auth-boundary";

describe("shouldResetAuthBoundary", () => {
  it("does not reset the client for a normal login transition", () => {
    expect(shouldResetAuthBoundary("unauthenticated", "user:1")).toBe(false);
  });

  it("does not reset the client for a normal sign-out transition", () => {
    expect(shouldResetAuthBoundary("user:1", "unauthenticated")).toBe(false);
  });

  it("resets the client when the active user changes", () => {
    expect(shouldResetAuthBoundary("user:1", "user:2")).toBe(true);
  });
});
