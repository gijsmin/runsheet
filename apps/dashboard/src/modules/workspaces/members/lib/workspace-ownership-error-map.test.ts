import { describe, expect, it } from "vitest";
import {
  mapLeaveWorkspaceError,
  mapTransferOwnershipError,
} from "@/modules/workspaces/members/lib/member-error-map";

describe("workspace ownership error maps", () => {
  it("maps the last-owner leave rejection by details.code", () => {
    expect(
      mapLeaveWorkspaceError({
        code: "FORBIDDEN",
        details: { code: "LAST_OWNER_PROTECTED" },
      }),
    ).toBe("members.errors.lastOwnerProtected");
  });

  it("maps transfer ownership rejections by details.code", () => {
    expect(
      mapTransferOwnershipError({
        code: "FORBIDDEN",
        details: { code: "OWNER_TARGET_PROTECTED" },
      }),
    ).toBe("members.errors.ownerTargetProtected");
    expect(
      mapTransferOwnershipError({
        code: "INVALID_INPUT",
        details: { code: "TARGET_ALREADY_OWNER" },
      }),
    ).toBe("members.errors.transferOwnership.targetAlreadyOwner");
    expect(
      mapTransferOwnershipError({
        code: "INVALID_INPUT",
        details: { code: "SELF_TRANSFER_TARGET" },
      }),
    ).toBe("members.errors.transferOwnership.selfTarget");
  });

  it("maps missing targets and invalid roles to documented fallbacks", () => {
    expect(mapTransferOwnershipError({ code: "NOT_FOUND" })).toBe(
      "members.errors.memberNotFound",
    );
    expect(mapTransferOwnershipError({ code: "INVALID_INPUT" })).toBe(
      "members.errors.roleInvalid",
    );
  });
});
