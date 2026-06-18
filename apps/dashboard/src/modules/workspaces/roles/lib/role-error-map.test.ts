import { describe, expect, it } from "vitest";
import {
  mapCreateRoleError,
  mapDeleteRoleError,
  mapRestoreRoleError,
  mapUpdateRoleError,
  mapUpdateRolePermissionsError,
} from "./role-error-map";

const detail = (code: string, override: Record<string, unknown> = {}) => ({
  details: { code, ...override },
});

describe("role mutation error maps", () => {
  it("maps create and update role field errors", () => {
    expect(mapCreateRoleError({ code: "CONFLICT" }).field).toBe("name");
    expect(
      mapUpdateRoleError({ code: "INVALID_INPUT", path: ["name"] }).key,
    ).toBe("roles.errors.roleNameInvalid");
    expect(
      mapUpdateRoleError({
        code: "INVALID_INPUT",
        path: ["description"],
      }).field,
    ).toBe("description");
  });

  it("maps permission-set errors by details.code, not message text", () => {
    expect(
      mapUpdateRolePermissionsError({
        code: "INVALID_INPUT",
        ...detail("UNKNOWN_PERMISSION", { permission: "bogus" }),
      }),
    ).toMatchObject({
      key: "roles.errors.rolePermissionKeyUnknown",
      kind: "permission-warning",
    });
    expect(
      mapUpdateRolePermissionsError({
        code: "INVALID_INPUT",
        ...detail("DUPLICATE_PERMISSION"),
      }).key,
    ).toBe("roles.errors.rolePermissionKeyDuplicate");
    expect(
      mapUpdateRolePermissionsError({
        code: "INVALID_INPUT",
        ...detail("CROSS_SCOPE_PERMISSION"),
      }),
    ).toMatchObject({
      key: "roles.errors.rolePermissionKeyWrongScope",
      kind: "permission-warning",
    });
    expect(
      mapUpdateRolePermissionsError({
        code: "INVALID_INPUT",
        ...detail("EMPTY_ASSIGNED_ROLE"),
      }),
    ).toMatchObject({
      key: "roles.errors.permissionsEmptyWithAssignments",
      linkTarget: "assigned-users",
    });
  });

  it("maps delete and restore special cases", () => {
    expect(mapDeleteRoleError({ code: "CONFLICT" }).key).toBe(
      "roles.errors.roleInUse",
    );
    expect(mapRestoreRoleError({ code: "CONFLICT" }).key).toBe(
      "roles.errors.roleNameConflictOnRestore",
    );
    expect(
      mapUpdateRoleError({ code: "FORBIDDEN", ...detail("ROLE_IS_SYSTEM") })
        .key,
    ).toBe("roles.errors.roleIsSystem");
    expect(
      mapDeleteRoleError({ code: "FORBIDDEN", ...detail("ROLE_IS_SYSTEM") })
        .key,
    ).toBe("roles.errors.roleIsSystem");
  });

  it("maps permission denial and unknown errors", () => {
    expect(mapDeleteRoleError({ code: "FORBIDDEN" }).key).toBe(
      "roles.errors.permissionDenied",
    );
    expect(mapRestoreRoleError({ code: "UNKNOWN" }).key).toBe(
      "roles.errors.unknown",
    );
    expect(mapUpdateRolePermissionsError({ code: "FORBIDDEN" }).key).toBe(
      "roles.errors.permissionDenied",
    );
  });
});
