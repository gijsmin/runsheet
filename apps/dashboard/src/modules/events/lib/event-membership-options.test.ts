import { describe, expect, it } from "vitest";
import {
  getAddableMembers,
  getRoleChangeOptionsForMember,
  getRolesNotHeldByMember,
  memberHasGrantableRole,
} from "@/modules/events/lib/event-membership-options";

const roles = [{ id: "r1" }, { id: "r2" }, { id: "r3" }];

const memberships = [
  { id: "m1", workspaceMember: { id: "alice" }, role: { id: "r1" } },
  { id: "m2", workspaceMember: { id: "alice" }, role: { id: "r2" } },
  { id: "m3", workspaceMember: { id: "bob" }, role: { id: "r1" } },
];

describe("getRolesNotHeldByMember", () => {
  it("excludes roles the member already holds", () => {
    expect(
      getRolesNotHeldByMember(roles, memberships, "alice").map((r) => r.id),
    ).toEqual(["r3"]);
  });

  it("returns all roles for a member with none", () => {
    expect(
      getRolesNotHeldByMember(roles, memberships, "carol").map((r) => r.id),
    ).toEqual(["r1", "r2", "r3"]);
  });
});

describe("getRoleChangeOptionsForMember", () => {
  it("keeps the current role and adds roles not held by the same member", () => {
    const membership = memberships[0]; // alice / r1
    expect(
      getRoleChangeOptionsForMember(roles, memberships, membership!).map(
        (r) => r.id,
      ),
    ).toEqual(["r1", "r3"]);
  });

  it("does not exclude a role another member holds (per-member uniqueness)", () => {
    const membership = memberships[2]; // bob / r1
    expect(
      getRoleChangeOptionsForMember(roles, memberships, membership!).map(
        (r) => r.id,
      ),
    ).toEqual(["r1", "r2", "r3"]);
  });
});

describe("memberHasGrantableRole", () => {
  it("is false when the member holds every role", () => {
    const allHeld = [
      { id: "m1", workspaceMember: { id: "x" }, role: { id: "r1" } },
      { id: "m2", workspaceMember: { id: "x" }, role: { id: "r2" } },
      { id: "m3", workspaceMember: { id: "x" }, role: { id: "r3" } },
    ];
    expect(memberHasGrantableRole(roles, allHeld, "x")).toBe(false);
  });

  it("is true when at least one role is open", () => {
    expect(memberHasGrantableRole(roles, memberships, "alice")).toBe(true);
  });
});

describe("getAddableMembers", () => {
  const members = [
    { id: "alice", status: "ACTIVE" },
    { id: "bob", status: "ACTIVE" },
    { id: "inactive", status: "REMOVED" },
  ];

  it("includes only active members with a grantable role", () => {
    expect(
      getAddableMembers(members, roles, memberships).map((m) => m.id),
    ).toEqual(["alice", "bob"]);
  });

  it("excludes active members who already hold every role", () => {
    const fullRoles = [{ id: "r1" }];
    const onlyRole = [
      { id: "m1", workspaceMember: { id: "alice" }, role: { id: "r1" } },
    ];
    expect(
      getAddableMembers(
        [{ id: "alice", status: "ACTIVE" }],
        fullRoles,
        onlyRole,
      ),
    ).toEqual([]);
  });
});
