import { describe, expect, it } from "vitest";
import { parseRolesDrawerRoute } from "@/modules/workspaces/roles/lib/parse-role-route";

describe("parseRolesDrawerRoute", () => {
  it("parses list, create, detail, tab, and duplicate routes", () => {
    expect(parseRolesDrawerRoute({})).toEqual({ kind: "list" });
    expect(parseRolesDrawerRoute({ drawerSegment: "new" })).toEqual({
      kind: "create",
    });
    expect(parseRolesDrawerRoute({ drawerSegment: "role_1" })).toEqual({
      kind: "detail",
      roleId: "role_1",
      tab: "overview",
    });
    expect(
      parseRolesDrawerRoute({
        drawerSegment: "role_1",
        drawerDetailSegment: "permissions",
      }),
    ).toEqual({
      kind: "detail",
      roleId: "role_1",
      tab: "permissions",
    });
    expect(
      parseRolesDrawerRoute({
        drawerSegment: "role_1",
        drawerDetailSegment: "assigned-users",
      }),
    ).toEqual({
      kind: "detail",
      roleId: "role_1",
      tab: "assigned-users",
    });
    expect(
      parseRolesDrawerRoute({
        drawerSegment: "role_1",
        drawerDetailSegment: "duplicate",
      }),
    ).toEqual({
      kind: "duplicate",
      sourceId: "role_1",
    });
  });

  it("rejects unsupported extra segments", () => {
    expect(
      parseRolesDrawerRoute({
        drawerSegment: "new",
        drawerDetailSegment: "permissions",
      }),
    ).toEqual({ kind: "list" });
    expect(
      parseRolesDrawerRoute({
        drawerSegment: "role_1",
        drawerDetailSegment: "unknown",
      }),
    ).toEqual({ kind: "list" });
    expect(
      parseRolesDrawerRoute({
        drawerSegment: "role_1",
        drawerDetailSegment: "permissions",
        drawerTabSegment: "extra",
      }),
    ).toEqual({ kind: "list" });
  });
});
