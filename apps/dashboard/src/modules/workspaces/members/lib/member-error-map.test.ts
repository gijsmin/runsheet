import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  mapEventAccessError,
  mapRemoveMemberError,
  mapRoleChangeError,
  mapTransferOwnershipError,
} from "@/modules/workspaces/members/lib/member-error-map";

const withDetailCode = (code: AppError["code"], detailCode: string) =>
  new AppError({
    code,
    message: "backend copy that must not be matched",
    details: { code: detailCode },
  });

describe("member error maps", () => {
  it("maps the last-owner rejection by details.code, not message text", () => {
    const error = withDetailCode("FORBIDDEN", "LAST_OWNER_PROTECTED");
    expect(mapRoleChangeError(error)).toBe("members.errors.lastOwnerProtected");
    expect(mapRemoveMemberError(error)).toBe(
      "members.errors.lastOwnerProtected",
    );
  });

  it("maps the Owner-target rejection by details.code", () => {
    const error = withDetailCode("FORBIDDEN", "OWNER_TARGET_PROTECTED");
    expect(mapRoleChangeError(error)).toBe(
      "members.errors.ownerTargetProtected",
    );
    expect(mapRemoveMemberError(error)).toBe(
      "members.errors.ownerTargetProtected",
    );
  });

  it("maps permission and invalid role failures by code", () => {
    expect(mapRoleChangeError({ code: "FORBIDDEN" })).toBe(
      "members.errors.permissionDenied",
    );
    expect(mapRoleChangeError({ code: "INVALID_INPUT" })).toBe(
      "members.errors.roleInvalid",
    );
  });

  it("maps event-access failures to event-access copy", () => {
    expect(mapEventAccessError({ code: "FORBIDDEN" })).toBe(
      "members.eventAccess.errors.permissionDenied",
    );
    expect(mapEventAccessError({ code: "INVALID_INPUT" })).toBe(
      "members.eventAccess.errors.roleInvalid",
    );
    expect(mapEventAccessError({ code: "NOT_FOUND" })).toBe(
      "members.eventAccess.errors.eventNotFound",
    );
  });

  it("maps transfer-ownership detail codes to dedicated keys", () => {
    expect(
      mapTransferOwnershipError(
        withDetailCode("FORBIDDEN", "OWNER_TARGET_PROTECTED"),
      ),
    ).toBe("members.errors.ownerTargetProtected");
    expect(
      mapTransferOwnershipError(
        withDetailCode("INVALID_INPUT", "TARGET_ALREADY_OWNER"),
      ),
    ).toBe("members.errors.transferOwnership.targetAlreadyOwner");
    expect(
      mapTransferOwnershipError(
        withDetailCode("INVALID_INPUT", "SELF_TRANSFER_TARGET"),
      ),
    ).toBe("members.errors.transferOwnership.selfTarget");
  });

  it("falls back to generic when no detail code matches", () => {
    expect(mapRoleChangeError({ code: "INTERNAL_SERVER_ERROR" })).toBe(
      "members.errors.generic",
    );
    expect(mapTransferOwnershipError(null)).toBe("members.errors.generic");
  });
});
