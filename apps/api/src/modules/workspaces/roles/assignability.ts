import type { PermissionKey } from "@runsheet/auth/permissions";
import type { Role } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { MembershipAccess } from "../members/access";

const OWNER_ONLY_ASSIGNMENT_PERMISSIONS: ReadonlySet<PermissionKey> = new Set([
  "workspace.roles.create",
  "workspace.roles.update",
  "workspace.roles.delete",
  "workspace.roles.restore",
  "workspace.roles.permissions.update",
  "workspace.deactivate",
  "workspace.restore",
]);

/** Asserts the role exists, is an active workspace-scope role, and belongs to (or is shared with) the given workspace. */
export function assertAssignableWorkspaceRole(
  role: Role | null,
  workspaceId: string,
): asserts role is Role {
  if (!role) {
    throw new ApiError("INVALID_INPUT", "Role not found");
  }
  if (role.scope !== "workspace") {
    throw new ApiError("INVALID_INPUT", "Role must be workspace-scoped");
  }
  if (role.deletedAt !== null) {
    throw new ApiError("INVALID_INPUT", "Role is deleted");
  }
  if (role.workspaceId !== null && role.workspaceId !== workspaceId) {
    throw new ApiError(
      "INVALID_INPUT",
      "Role belongs to a different workspace",
    );
  }
}

/** Asserts that a caller may assign a workspace role to a member or invitation. */
export const assertCallerCanAssignWorkspaceRole = (args: {
  caller: MembershipAccess;
  role: Role;
}): void => {
  if (isWorkspaceOwner(args.caller.role)) return;

  const ownerOnlyPermission = args.role.permissions.find((permission) =>
    OWNER_ONLY_ASSIGNMENT_PERMISSIONS.has(permission as PermissionKey),
  );
  if (ownerOnlyPermission) {
    throw new ApiError("FORBIDDEN", "Only Owner can assign this role");
  }

  const unheldPermission = args.role.permissions.find(
    (permission) => !args.caller.permissionKeys.has(permission),
  );
  if (unheldPermission) {
    throw new ApiError(
      "FORBIDDEN",
      "Cannot assign permissions you do not hold",
    );
  }
};

const isWorkspaceOwner = (role: Role): boolean =>
  role.scope === "workspace" && role.isSystem && role.key === "owner";
