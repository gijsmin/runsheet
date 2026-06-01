import { describe, expect, it } from "vitest";
import {
  mapLeaveWorkspaceError,
  mapTransferOwnershipError,
} from "@/modules/workspaces/members/lib/member-error-map";

describe("workspace ownership error maps", () => {
  it("maps the last-owner leave rejection to the documented helper key", () => {
    expect(
      mapLeaveWorkspaceError({
        code: "FORBIDDEN",
        message: "A workspace must always have at least one active Owner.",
      }),
    ).toBe("members.errors.lastOwnerProtected");
  });

  it("maps transfer ownership canonical rejections", () => {
    expect(
      mapTransferOwnershipError({
        code: "FORBIDDEN",
        message: "Only Owner can manage Owner memberships.",
      }),
    ).toBe("members.errors.ownerTargetProtected");
    expect(
      mapTransferOwnershipError({
        code: "INVALID_INPUT",
        message: "Member is already the Owner.",
      }),
    ).toBe("members.errors.transferOwnership.targetAlreadyOwner");
    expect(
      mapTransferOwnershipError({
        code: "INVALID_INPUT",
        message: "Cannot transfer ownership to yourself.",
      }),
    ).toBe("members.errors.transferOwnership.selfTarget");
  });

  it("maps missing targets and invalid roles to documented fallbacks", () => {
    expect(
      mapTransferOwnershipError({ code: "NOT_FOUND", message: "Not found" }),
    ).toBe("members.errors.memberNotFound");
    expect(
      mapTransferOwnershipError({
        code: "INVALID_INPUT",
        message: "Invalid role",
      }),
    ).toBe("members.errors.roleInvalid");
  });
});
