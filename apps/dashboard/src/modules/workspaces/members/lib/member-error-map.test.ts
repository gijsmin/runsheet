import { describe, expect, it } from "vitest";
import {
  mapEventAccessError,
  mapRemoveMemberError,
  mapRoleChangeError,
} from "@/modules/workspaces/members/lib/member-error-map";

describe("member error maps", () => {
  it("preserves the canonical last-owner rejection copy", () => {
    const error = {
      code: "FORBIDDEN" as const,
      message: "A workspace must always have at least one active Owner.",
    };
    expect(mapRoleChangeError(error)).toBe("members.errors.lastOwnerProtected");
    expect(mapRemoveMemberError(error)).toBe(
      "members.errors.lastOwnerProtected",
    );
  });

  it("maps permission and invalid role failures", () => {
    expect(
      mapRoleChangeError({ code: "FORBIDDEN", message: "Missing permission" }),
    ).toBe("members.errors.permissionDenied");
    expect(
      mapRoleChangeError({ code: "INVALID_INPUT", message: "Invalid role" }),
    ).toBe("members.errors.roleInvalid");
  });

  it("maps event-access failures to event-access copy", () => {
    expect(
      mapEventAccessError({ code: "FORBIDDEN", message: "Missing permission" }),
    ).toBe("members.eventAccess.errors.permissionDenied");
    expect(
      mapEventAccessError({ code: "INVALID_INPUT", message: "Invalid role" }),
    ).toBe("members.eventAccess.errors.roleInvalid");
    expect(
      mapEventAccessError({ code: "NOT_FOUND", message: "Missing event" }),
    ).toBe("members.eventAccess.errors.eventNotFound");
  });

  it("maps the Owner-target rejection wording to a dedicated key", () => {
    const error = {
      code: "FORBIDDEN" as const,
      message: "Only Owner can manage Owner memberships",
    };
    expect(mapRoleChangeError(error)).toBe(
      "members.errors.ownerTargetProtected",
    );
    expect(mapRemoveMemberError(error)).toBe(
      "members.errors.ownerTargetProtected",
    );
  });
});
