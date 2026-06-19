import {
  ASSIGNABLE_WORKSPACE_PERMISSIONS,
  EVENT_PERMISSIONS,
  PERMISSION_KEYS,
  type RoleScope,
} from "@runsheet/auth/permissions";
import { ApiError } from "@/core/errors/api-error";

export type ValidatePermissionSetArgs = {
  scope: RoleScope;
  permissions: readonly string[];
  hasAssignments?: boolean;
};

export type PermissionSetValidationResult =
  | { ok: true; permissions: string[] }
  | {
      ok: false;
      code:
        | "UNKNOWN_PERMISSION"
        | "DUPLICATE_PERMISSION"
        | "CROSS_SCOPE_PERMISSION"
        | "EMPTY_ASSIGNED_ROLE";
      permission?: string;
    };

const KNOWN = new Set<string>(PERMISSION_KEYS);
const WORKSPACE_ALLOWED = new Set<string>(ASSIGNABLE_WORKSPACE_PERMISSIONS);
const EVENT_ALLOWED = new Set<string>(EVENT_PERMISSIONS);

export const validatePermissionSet = (
  args: ValidatePermissionSetArgs,
): PermissionSetValidationResult => {
  const hasAssignments = args.hasAssignments ?? false;
  const allowed =
    args.scope === "workspace" ? WORKSPACE_ALLOWED : EVENT_ALLOWED;
  const seen = new Set<string>();

  for (const key of args.permissions) {
    if (!KNOWN.has(key)) {
      return { ok: false, code: "UNKNOWN_PERMISSION", permission: key };
    }
    if (seen.has(key)) {
      return { ok: false, code: "DUPLICATE_PERMISSION", permission: key };
    }
    if (!allowed.has(key)) {
      return { ok: false, code: "CROSS_SCOPE_PERMISSION", permission: key };
    }
    seen.add(key);
  }

  // Empty permissions are allowed only while the role is unassigned.
  if (args.permissions.length === 0 && hasAssignments) {
    return { ok: false, code: "EMPTY_ASSIGNED_ROLE" };
  }

  return { ok: true, permissions: [...args.permissions] };
};

/** Validates a role permission set and returns the normalized permission keys. */
export const assertValidPermissionSet = (
  args: ValidatePermissionSetArgs,
): string[] => {
  const validation = validatePermissionSet(args);
  if (!validation.ok) {
    throw new ApiError(
      "INVALID_INPUT",
      permissionErrorMessage(validation.code),
      {
        details: {
          code: validation.code,
          ...(validation.permission !== undefined
            ? { permission: validation.permission }
            : {}),
        },
        exposeDetails: true,
      },
    );
  }
  return validation.permissions;
};

const permissionErrorMessage = (
  code: Exclude<PermissionSetValidationResult, { ok: true }>["code"],
): string => {
  switch (code) {
    case "UNKNOWN_PERMISSION":
      return "Unknown permission key";
    case "DUPLICATE_PERMISSION":
      return "Duplicate permission key";
    case "CROSS_SCOPE_PERMISSION":
      return "Permission key is not valid for this role scope";
    case "EMPTY_ASSIGNED_ROLE":
      return "Assigned roles must keep at least one permission";
  }
};
