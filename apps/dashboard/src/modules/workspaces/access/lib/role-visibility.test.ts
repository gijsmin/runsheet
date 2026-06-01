import { describe, expect, it } from "vitest";
import {
  getAssignableWorkspaceRoles,
  isCallerOwner,
} from "@/modules/workspaces/access/lib/role-visibility";

const ROLES = [
  { id: "1", key: "owner", name: "Owner" },
  { id: "2", key: "admin", name: "Admin" },
  { id: "3", key: null, name: "Custom" },
] as const;

describe("isCallerOwner", () => {
  it("recognises the Owner system role key", () => {
    expect(isCallerOwner("owner")).toBe(true);
  });

  it("fails closed for non-Owner or missing role keys", () => {
    expect(isCallerOwner("admin")).toBe(false);
    expect(isCallerOwner(null)).toBe(false);
    expect(isCallerOwner(undefined)).toBe(false);
  });
});

describe("getAssignableWorkspaceRoles", () => {
  it("returns every role for an Owner caller", () => {
    const assignable = getAssignableWorkspaceRoles(ROLES, "owner");
    expect(assignable.map((role) => role.key)).toEqual([
      "owner",
      "admin",
      null,
    ]);
  });

  it("hides the Owner role for non-Owner callers", () => {
    const assignable = getAssignableWorkspaceRoles(ROLES, "admin");
    expect(assignable.map((role) => role.key)).toEqual(["admin", null]);
  });

  it("hides the Owner role when the caller has no resolved role (fail closed)", () => {
    const assignable = getAssignableWorkspaceRoles(ROLES, undefined);
    expect(assignable.map((role) => role.key)).toEqual(["admin", null]);
  });

  it("does not mutate the source array", () => {
    const source = [...ROLES];
    getAssignableWorkspaceRoles(source, "admin");
    expect(source.map((role) => role.key)).toEqual(["owner", "admin", null]);
  });
});
