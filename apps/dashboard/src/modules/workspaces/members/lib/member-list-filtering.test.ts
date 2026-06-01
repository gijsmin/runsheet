import { describe, expect, it } from "vitest";
import {
  filterMemberListRows,
  isOpenPendingInvitation,
  type MemberListFilters,
  type MemberListRowForFiltering,
  readMemberListSortDirection,
  readMemberListSortKey,
  sortMemberListRows,
} from "@/modules/workspaces/members/lib/member-list-filtering";

const baseFilters: MemberListFilters = {
  search: "",
  roleId: "all",
  status: "all",
  eventAccess: "all",
  sort: "member",
  dir: "asc",
};

describe("member-list filtering", () => {
  const rows: MemberListRowForFiltering[] = [
    row(
      "member",
      "Ada Lovelace",
      "ada@example.com",
      "owner",
      "Owner",
      "all-events",
    ),
    row(
      "invitation",
      "pending@example.com",
      "pending@example.com",
      "viewer",
      "Viewer",
      "unavailable",
    ),
    row(
      "member",
      "Grace Hopper",
      "grace@example.com",
      "viewer",
      "Viewer",
      "specific-events",
    ),
  ];

  it("searches by name and email", () => {
    expect(
      filterMemberListRows(rows, { ...baseFilters, search: "hopper" }).map(
        (item) => item.email,
      ),
    ).toEqual(["grace@example.com"]);
    expect(
      filterMemberListRows(rows, { ...baseFilters, search: "pending@" }).map(
        (item) => item.email,
      ),
    ).toEqual(["pending@example.com"]);
  });

  it("filters by status, role, and event access", () => {
    expect(
      filterMemberListRows(rows, { ...baseFilters, status: "pending" }),
    ).toHaveLength(1);
    expect(
      filterMemberListRows(rows, { ...baseFilters, roleId: "viewer" }),
    ).toHaveLength(2);
    expect(
      filterMemberListRows(rows, {
        ...baseFilters,
        eventAccess: "specific-events",
      }).map((item) => item.email),
    ).toEqual(["grace@example.com"]);
    expect(
      filterMemberListRows(rows, {
        ...baseFilters,
        eventAccess: "no-event-access",
      }),
    ).toEqual([]);
  });

  it("sorts active members above pending invitations", () => {
    const sorted = sortMemberListRows([
      { ...rows[1]!, createdAt: "2026-01-03T00:00:00.000Z" },
      { ...rows[2]!, createdAt: "2026-01-01T00:00:00.000Z" },
      { ...rows[0]!, createdAt: "2026-01-02T00:00:00.000Z" },
    ]);
    expect(sorted.map((item) => item.email)).toEqual([
      "ada@example.com",
      "grace@example.com",
      "pending@example.com",
    ]);
  });

  it("sorts members by name descending when requested", () => {
    const sorted = sortMemberListRows(rows, { sort: "member", dir: "desc" });

    expect(sorted.map((item) => item.email)).toEqual([
      "grace@example.com",
      "ada@example.com",
      "pending@example.com",
    ]);
  });

  it("sorts members by role while keeping pending invitations grouped last", () => {
    const sorted = sortMemberListRows(
      [
        row(
          "member",
          "Grace Hopper",
          "grace@example.com",
          "viewer",
          "Viewer",
          "specific-events",
        ),
        row(
          "member",
          "Ada Lovelace",
          "ada@example.com",
          "owner",
          "Owner",
          "all-events",
        ),
        row(
          "invitation",
          "pending@example.com",
          "pending@example.com",
          "admin",
          "Admin",
          "unavailable",
        ),
      ],
      { sort: "role", dir: "asc" },
    );

    expect(sorted.map((item) => item.email)).toEqual([
      "ada@example.com",
      "grace@example.com",
      "pending@example.com",
    ]);
  });

  it("keeps only unexpired pending invitations", () => {
    const now = new Date("2026-05-15T12:00:00.000Z");
    expect(
      isOpenPendingInvitation(
        {
          status: "PENDING",
          expiresAt: "2026-05-15T12:01:00.000Z",
        },
        now,
      ),
    ).toBe(true);
    expect(
      isOpenPendingInvitation(
        {
          status: "PENDING",
          expiresAt: "2026-05-15T11:59:00.000Z",
        },
        now,
      ),
    ).toBe(false);
  });

  it("coerces route sort values back to supported defaults", () => {
    expect(readMemberListSortKey("role")).toBe("role");
    expect(readMemberListSortKey("created")).toBe("member");
    expect(readMemberListSortDirection("desc")).toBe("desc");
    expect(readMemberListSortDirection("sideways")).toBe("asc");
  });
});

function row(
  kind: "member" | "invitation",
  name: string,
  email: string,
  roleId: string,
  roleName: string,
  eventAccess: MemberListRowForFiltering["eventAccess"],
): MemberListRowForFiltering {
  return {
    kind,
    name,
    email,
    roleId,
    roleName,
    eventAccess,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}
