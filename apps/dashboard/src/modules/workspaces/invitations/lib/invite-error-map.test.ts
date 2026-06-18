import { describe, expect, it } from "vitest";
import {
  classifyInviteError,
  mapInviteError,
  mapRevokeInvitationError,
} from "@/modules/workspaces/invitations/lib/invite-error-map";

describe("mapInviteError", () => {
  it("maps common invite failures to localized keys", () => {
    expect(mapInviteError({ code: "CONFLICT", message: "" })).toBe(
      "members.invite.errors.alreadyMember",
    );
    expect(mapInviteError({ code: "FORBIDDEN", message: "" })).toBe(
      "members.errors.permissionDenied",
    );
    expect(mapInviteError({ code: "INVALID_INPUT", message: "" })).toBe(
      "members.invite.errors.invalid",
    );
  });

  it("maps email-already-in-use to alreadyMember", () => {
    expect(mapInviteError({ code: "EMAIL_ALREADY_IN_USE", message: "" })).toBe(
      "members.invite.errors.alreadyMember",
    );
  });

  it("falls back to generic for unknown codes and null errors", () => {
    expect(mapInviteError(null)).toBe("members.errors.generic");
    expect(mapInviteError({ code: "UNKNOWN", message: "huh" })).toBe(
      "members.errors.generic",
    );
  });
});

describe("classifyInviteError — event-grant errors", () => {
  it("classifies duplicate event grant as row-level", () => {
    expect(
      classifyInviteError({
        code: "INVALID_INPUT",
        message: "Duplicate event grant",
      }),
    ).toEqual({ level: "row", key: "members.eventAccess.errors.duplicate" });
  });

  it("classifies event-not-found as row-level", () => {
    expect(
      classifyInviteError({
        code: "NOT_FOUND",
        message: "Event not found",
      }),
    ).toEqual({
      level: "row",
      key: "members.eventAccess.errors.eventNotFound",
    });
  });

  it("classifies wrong-workspace event as row-level", () => {
    expect(
      classifyInviteError({
        code: "INVALID_INPUT",
        message: "Event belongs to a different workspace",
      }),
    ).toEqual({
      level: "row",
      key: "members.eventAccess.errors.eventWrongWorkspace",
    });
  });

  it("classifies archived event as row-level", () => {
    expect(
      classifyInviteError({
        code: "INVALID_INPUT",
        message: "Event is archived",
      }),
    ).toEqual({
      level: "row",
      key: "members.eventAccess.errors.eventArchived",
    });
  });

  it("classifies role messages as row-level roleInvalid", () => {
    for (const message of [
      "Role is not available",
      "Role scope is not event",
      "Role belongs to a different workspace",
    ]) {
      expect(classifyInviteError({ code: "INVALID_INPUT", message })).toEqual({
        level: "row",
        key: "members.eventAccess.errors.roleInvalid",
      });
    }
  });

  it("classifies per-event forbidden (via details.permission) as row-level", () => {
    expect(
      classifyInviteError({
        code: "FORBIDDEN",
        message: "Missing permission",
        details: { permission: "event.members.manage" },
      }),
    ).toEqual({
      level: "row",
      key: "members.eventAccess.errors.permissionDenied",
    });
  });

  it("classifies workspace-level forbidden as form-level", () => {
    expect(
      classifyInviteError({
        code: "FORBIDDEN",
        message: "Missing permission",
        details: { permission: "workspace.members.invite" },
      }),
    ).toEqual({ level: "form", key: "members.errors.permissionDenied" });
  });

  it("classifies invalid input without a known message as form-level invalid", () => {
    expect(
      classifyInviteError({
        code: "INVALID_INPUT",
        message: "email must be a valid email",
      }),
    ).toEqual({ level: "form", key: "members.invite.errors.invalid" });
  });
});

describe("mapRevokeInvitationError", () => {
  it("maps permission denial to a localized key", () => {
    expect(mapRevokeInvitationError({ code: "FORBIDDEN" })).toBe(
      "members.errors.permissionDenied",
    );
  });

  it("maps an already-gone invitation to invitationNotFound", () => {
    for (const code of [
      "INVITATION_NOT_FOUND",
      "INVITATION_REVOKED",
      "INVITATION_EXPIRED",
      "NOT_FOUND",
    ] as const) {
      expect(mapRevokeInvitationError({ code })).toBe(
        "members.errors.invitationNotFound",
      );
    }
  });

  it("falls back to generic for unknown codes and null", () => {
    expect(mapRevokeInvitationError(null)).toBe("members.errors.generic");
    expect(mapRevokeInvitationError({ code: "INTERNAL_SERVER_ERROR" })).toBe(
      "members.errors.generic",
    );
  });
});
