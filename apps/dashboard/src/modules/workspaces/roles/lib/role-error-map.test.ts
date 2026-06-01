import { describe, expect, it } from "vitest";
import {
  mapCreateRoleError,
  mapDeleteRoleError,
  mapRestoreRoleError,
  mapUpdateRoleError,
  mapUpdateRolePermissionsError,
} from "./role-error-map";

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

  it("maps permission-set errors to form toasts and assigned-user links", () => {
    expect(
      mapUpdateRolePermissionsError({
        code: "INVALID_INPUT",
        message: "Permission key is not valid for this role scope",
      }),
    ).toMatchObject({
      key: "roles.errors.rolePermissionKeyWrongScope",
      kind: "permission-warning",
    });
    expect(
      mapUpdateRolePermissionsError({
        code: "INVALID_INPUT",
        message: "Assigned roles must keep at least one permission",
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
      mapUpdateRoleError({
        code: "FORBIDDEN",
        message: "System role cannot be modified",
      }).key,
    ).toBe("roles.errors.roleIsSystem");
  });

  it("maps permission denial and unknown errors", () => {
    expect(mapDeleteRoleError({ code: "FORBIDDEN" }).key).toBe(
      "roles.errors.permissionDenied",
    );
    expect(mapRestoreRoleError({ code: "UNKNOWN" }).key).toBe(
      "roles.errors.unknown",
    );
  });
});
