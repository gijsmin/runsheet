import type { TranslationKey } from "@runsheet/i18n";

export type RoleErrorInput = {
  code?: string | null | undefined;
  message?: string | null | undefined;
  path?: readonly string[] | undefined;
};

export type RoleErrorMapping = {
  key: TranslationKey;
  field?: "name" | "description" | undefined;
  kind?: "field" | "toast" | "permission-warning" | "rejection";
  linkTarget?: "assigned-users" | undefined;
};

/** Maps create-role mutation errors to localized roles.* keys. */
export const mapCreateRoleError = (
  error: RoleErrorInput | null | undefined,
): RoleErrorMapping => mapNameDescriptionError(error);

/** Maps update-role mutation errors to localized roles.* keys. */
export const mapUpdateRoleError = (
  error: RoleErrorInput | null | undefined,
): RoleErrorMapping => mapNameDescriptionError(error);

/** Maps updateRolePermissions errors to localized roles.* keys and actions. */
export const mapUpdateRolePermissionsError = (
  error: RoleErrorInput | null | undefined,
): RoleErrorMapping => {
  if (isSystemRoleError(error)) {
    return { key: "roles.errors.roleIsSystem", kind: "toast" };
  }
  if (error?.message === "Unknown permission key") {
    return {
      key: "roles.errors.rolePermissionKeyUnknown",
      kind: "permission-warning",
    };
  }
  if (error?.message === "Duplicate permission key") {
    return {
      key: "roles.errors.rolePermissionKeyDuplicate",
      kind: "toast",
    };
  }
  if (error?.message === "Permission key is not valid for this role scope") {
    return {
      key: "roles.errors.rolePermissionKeyWrongScope",
      kind: "permission-warning",
    };
  }
  if (error?.message === "Assigned roles must keep at least one permission") {
    return {
      key: "roles.errors.permissionsEmptyWithAssignments",
      kind: "toast",
      linkTarget: "assigned-users",
    };
  }
  if (error?.code === "FORBIDDEN") {
    return { key: "roles.errors.permissionDenied", kind: "toast" };
  }
  return { key: "roles.errors.unknown", kind: "toast" };
};

/** Maps delete-role mutation errors to localized roles.* keys. */
export const mapDeleteRoleError = (
  error: RoleErrorInput | null | undefined,
): RoleErrorMapping => {
  if (isSystemRoleError(error)) {
    return { key: "roles.errors.roleIsSystem", kind: "toast" };
  }
  switch (error?.code) {
    case "CONFLICT":
      return { key: "roles.errors.roleInUse", kind: "rejection" };
    case "FORBIDDEN":
      return { key: "roles.errors.permissionDenied", kind: "toast" };
    default:
      return { key: "roles.errors.unknown", kind: "toast" };
  }
};

/** Maps restore-role mutation errors to localized roles.* keys. */
export const mapRestoreRoleError = (
  error: RoleErrorInput | null | undefined,
): RoleErrorMapping => {
  if (isSystemRoleError(error)) {
    return { key: "roles.errors.roleIsSystem", kind: "toast" };
  }
  switch (error?.code) {
    case "CONFLICT":
      return {
        key: "roles.errors.roleNameConflictOnRestore",
        kind: "toast",
      };
    case "FORBIDDEN":
      return { key: "roles.errors.permissionDenied", kind: "toast" };
    default:
      return { key: "roles.errors.unknown", kind: "toast" };
  }
};

const mapNameDescriptionError = (
  error: RoleErrorInput | null | undefined,
): RoleErrorMapping => {
  if (error?.code === "CONFLICT") {
    return {
      key: "roles.errors.roleNameTaken",
      field: "name",
      kind: "field",
    };
  }
  if (isSystemRoleError(error)) {
    return { key: "roles.errors.roleIsSystem", kind: "toast" };
  }
  if (pathIncludes(error, "name")) {
    return {
      key: "roles.errors.roleNameInvalid",
      field: "name",
      kind: "field",
    };
  }
  if (
    error?.code === "role_description_too_long" ||
    pathIncludes(error, "description")
  ) {
    return {
      key: "roles.errors.roleDescriptionTooLong",
      field: "description",
      kind: "field",
    };
  }
  if (error?.code === "FORBIDDEN") {
    return { key: "roles.errors.permissionDenied", kind: "toast" };
  }
  return { key: "roles.errors.unknown", kind: "toast" };
};

const isSystemRoleError = (error: RoleErrorInput | null | undefined): boolean =>
  error?.message?.startsWith("System role") ?? false;

const pathIncludes = (
  error: RoleErrorInput | null | undefined,
  field: string,
): boolean => error?.path?.includes(field) ?? false;
