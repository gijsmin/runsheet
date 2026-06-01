import { describe, expect, it } from "vitest";
import {
  parseMembersListSearch,
  toMembersListSearchParams,
} from "@/modules/workspaces/members/lib/members-list-search";

describe("members-list search params", () => {
  it("accepts canonical keys and legacy aliases", () => {
    expect(
      parseMembersListSearch({
        q: "ada",
        role: "owner",
        status: "pending",
        access: "specific-events",
        sort: "role",
        dir: "desc",
      }),
    ).toEqual({
      search: "ada",
      roleId: "owner",
      status: "pending",
      eventAccess: "specific-events",
      sort: "role",
      dir: "desc",
    });
  });

  it("falls back to defaults for invalid enum values", () => {
    expect(
      parseMembersListSearch({
        search: "",
        roleId: "all",
        status: "removed",
        eventAccess: "private-events",
        sort: "createdAt",
        dir: "sideways",
      }),
    ).toEqual({
      search: "",
      roleId: "all",
      status: "all",
      eventAccess: "all",
      sort: "member",
      dir: "asc",
    });
  });

  it("omits default values when serializing", () => {
    expect(
      toMembersListSearchParams({
        search: "  grace  ",
        roleId: "all",
        status: "active",
        eventAccess: "all",
        sort: "member",
        dir: "asc",
      }),
    ).toEqual({
      q: "grace",
      role: undefined,
      status: "active",
      access: undefined,
      sort: undefined,
      dir: undefined,
    });
  });
});
