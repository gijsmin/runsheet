import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";
import {
  getAuthBoundaryKey,
  shouldResetAuthBoundary,
} from "@/modules/auth/lib/auth-boundary";

const authenticatedState = (id: string): AppBootstrapState =>
  ({
    status: "authenticated",
    me: { id },
    memberships: [],
  }) as unknown as AppBootstrapState;

describe("auth boundary helpers", () => {
  it("keys authenticated sessions by viewer id", () => {
    expect(getAuthBoundaryKey(authenticatedState("usr_1"))).toBe("user:usr_1");
  });

  it("keys unauthenticated sessions without treating loading and error as sessions", () => {
    expect(getAuthBoundaryKey({ status: "unauthenticated" })).toBe(
      "unauthenticated",
    );
    expect(getAuthBoundaryKey({ status: "loading" })).toBeNull();
    expect(
      getAuthBoundaryKey({
        status: "error",
        error: new AppError({
          code: "UNKNOWN",
          message: "Unable to load dashboard.",
        }),
      }),
    ).toBeNull();
  });

  it("resets only after a known session boundary changes", () => {
    expect(shouldResetAuthBoundary(null, "user:usr_1")).toBe(false);
    expect(shouldResetAuthBoundary("user:usr_1", "user:usr_1")).toBe(false);
    expect(shouldResetAuthBoundary("user:usr_1", "user:usr_2")).toBe(true);
    expect(shouldResetAuthBoundary("user:usr_1", "unauthenticated")).toBe(true);
  });
});
