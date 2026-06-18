import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertCallerCanManageOwnerTarget } from "@/modules/workspaces/members/owner-target";

const OWNER = "owner-role-id";
const OTHER = "admin-role-id";

describe("assertCallerCanManageOwnerTarget", () => {
  it("rejects a non-Owner caller acting on an Owner target", () => {
    expect(() =>
      assertCallerCanManageOwnerTarget({
        callerRoleId: OTHER,
        targetCurrentRoleId: OWNER,
        ownerRoleId: OWNER,
      }),
    ).toThrow(ApiError);
    try {
      assertCallerCanManageOwnerTarget({
        callerRoleId: OTHER,
        targetCurrentRoleId: OWNER,
        ownerRoleId: OWNER,
      });
    } catch (err) {
      const apiError = err as ApiError;
      expect(apiError.code).toBe("FORBIDDEN");
      // Stable sub-code the dashboard keys on; must survive prod masking.
      expect(apiError.details).toEqual({ code: "OWNER_TARGET_PROTECTED" });
      expect(apiError.exposeDetails).toBe(true);
    }
  });

  it("rejects a non-Owner caller assigning Owner as the next role", () => {
    expect(() =>
      assertCallerCanManageOwnerTarget({
        callerRoleId: OTHER,
        targetCurrentRoleId: OTHER,
        targetNextRoleId: OWNER,
        ownerRoleId: OWNER,
      }),
    ).toThrow(ApiError);
  });

  it("allows an Owner caller acting on an Owner target", () => {
    expect(() =>
      assertCallerCanManageOwnerTarget({
        callerRoleId: OWNER,
        targetCurrentRoleId: OWNER,
        ownerRoleId: OWNER,
      }),
    ).not.toThrow();
  });

  it("allows a non-Owner caller acting on a non-Owner target with no next role", () => {
    expect(() =>
      assertCallerCanManageOwnerTarget({
        callerRoleId: OTHER,
        targetCurrentRoleId: OTHER,
        ownerRoleId: OWNER,
      }),
    ).not.toThrow();
  });
});
