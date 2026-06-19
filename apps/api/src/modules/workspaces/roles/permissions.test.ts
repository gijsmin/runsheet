import { SYSTEM_WORKSPACE_ROLES } from "@runsheet/auth/permissions";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import {
  assertValidPermissionSet,
  validatePermissionSet,
} from "@/modules/workspaces/roles/permissions";

describe("validatePermissionSet", () => {
  it("rejects unknown permission keys", () => {
    const result = validatePermissionSet({
      scope: "workspace",
      permissions: ["workspace.bogus"],
    });
    expect(result).toEqual({
      ok: false,
      code: "UNKNOWN_PERMISSION",
      permission: "workspace.bogus",
    });
  });

  it("rejects duplicate permission keys", () => {
    const result = validatePermissionSet({
      scope: "workspace",
      permissions: ["workspace.view", "workspace.view"],
    });
    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE_PERMISSION",
      permission: "workspace.view",
    });
  });

  it("rejects workspace-only keys on an event-scope role", () => {
    const result = validatePermissionSet({
      scope: "event",
      permissions: ["workspace.members.invite"],
    });
    expect(result).toEqual({
      ok: false,
      code: "CROSS_SCOPE_PERMISSION",
      permission: "workspace.members.invite",
    });
  });

  it("rejects event.create on an event-scope role (it is workspace-scope)", () => {
    const result = validatePermissionSet({
      scope: "event",
      permissions: ["event.create"],
    });
    expect(result).toEqual({
      ok: false,
      code: "CROSS_SCOPE_PERMISSION",
      permission: "event.create",
    });
  });

  it("allows event.create on a workspace-scope role", () => {
    const result = validatePermissionSet({
      scope: "workspace",
      permissions: ["event.create"],
    });
    expect(result).toEqual({ ok: true, permissions: ["event.create"] });
  });

  it("rejects an empty set when the role has assignments", () => {
    const result = validatePermissionSet({
      scope: "workspace",
      permissions: [],
      hasAssignments: true,
    });
    expect(result).toEqual({ ok: false, code: "EMPTY_ASSIGNED_ROLE" });
  });

  it("allows an empty set when hasAssignments is omitted", () => {
    const result = validatePermissionSet({
      scope: "workspace",
      permissions: [],
    });
    expect(result).toEqual({ ok: true, permissions: [] });
  });

  it("accepts a valid event-scope subset", () => {
    const result = validatePermissionSet({
      scope: "event",
      permissions: ["event.view", "event.update"],
    });
    expect(result).toEqual({
      ok: true,
      permissions: ["event.view", "event.update"],
    });
  });

  it("accepts item definition permissions on event-scope roles", () => {
    const result = validatePermissionSet({
      scope: "event",
      permissions: [
        "item.view",
        "item.create",
        "item.update",
        "item.archive",
        "item.restore",
        "item.reorder",
      ],
    });
    expect(result).toEqual({
      ok: true,
      permissions: [
        "item.view",
        "item.create",
        "item.update",
        "item.archive",
        "item.restore",
        "item.reorder",
      ],
    });
  });

  it("rejects future item-use permissions on event-scope roles", () => {
    expect(
      validatePermissionSet({
        scope: "event",
        permissions: ["item.activity.view"],
      }),
    ).toEqual({
      ok: false,
      code: "UNKNOWN_PERMISSION",
      permission: "item.activity.view",
    });
    expect(
      validatePermissionSet({
        scope: "event",
        permissions: ["item.delete"],
      }),
    ).toEqual({
      ok: false,
      code: "UNKNOWN_PERMISSION",
      permission: "item.delete",
    });
  });

  it("accepts a workspace-scope subset combining roles and event keys", () => {
    const result = validatePermissionSet({
      scope: "workspace",
      permissions: ["workspace.roles.view", "event.create"],
    });
    expect(result).toEqual({
      ok: true,
      permissions: ["workspace.roles.view", "event.create"],
    });
  });

  it("rejects owner-only workspace lifecycle keys on custom roles", () => {
    const deactivate = validatePermissionSet({
      scope: "workspace",
      permissions: ["workspace.deactivate"],
    });
    const restore = validatePermissionSet({
      scope: "workspace",
      permissions: ["workspace.restore"],
    });

    expect(deactivate).toEqual({
      ok: false,
      code: "CROSS_SCOPE_PERMISSION",
      permission: "workspace.deactivate",
    });
    expect(restore).toEqual({
      ok: false,
      code: "CROSS_SCOPE_PERMISSION",
      permission: "workspace.restore",
    });
  });

  it("grants workspace lifecycle keys only to the Owner system role", () => {
    const owner = SYSTEM_WORKSPACE_ROLES.find((role) => role.key === "owner");
    const admin = SYSTEM_WORKSPACE_ROLES.find((role) => role.key === "admin");

    expect(owner?.permissions).toEqual(
      expect.arrayContaining(["workspace.deactivate", "workspace.restore"]),
    );
    expect(admin?.permissions).not.toContain("workspace.deactivate");
    expect(admin?.permissions).not.toContain("workspace.restore");
  });
});

describe("assertValidPermissionSet", () => {
  it("exposes the validation sub-code so the dashboard maps it in production", () => {
    try {
      assertValidPermissionSet({
        scope: "event",
        permissions: ["workspace.members.invite"],
      });
      throw new Error("expected assertValidPermissionSet to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiError = err as ApiError;
      expect(apiError.code).toBe("INVALID_INPUT");
      expect(apiError.details).toEqual({
        code: "CROSS_SCOPE_PERMISSION",
        permission: "workspace.members.invite",
      });
      expect(apiError.exposeDetails).toBe(true);
    }
  });
});
