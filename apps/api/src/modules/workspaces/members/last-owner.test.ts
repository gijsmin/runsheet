import { describe, expect, it } from "vitest";
import { wouldRemoveLastOwner, wouldRemoveOwnerRole } from "./last-owner";

const OWNER_ROLE_ID = "role-owner";
const ADMIN_ROLE_ID = "role-admin";

describe("wouldRemoveOwnerRole", () => {
  it("returns true when removing an Owner membership", () => {
    expect(
      wouldRemoveOwnerRole({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: undefined,
        action: "remove",
      }),
    ).toBe(true);
  });

  it("returns true when changing an Owner membership to a non-Owner role", () => {
    expect(
      wouldRemoveOwnerRole({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: ADMIN_ROLE_ID,
        action: "change_role",
      }),
    ).toBe(true);
  });

  it("returns false when changing an Owner membership to Owner", () => {
    expect(
      wouldRemoveOwnerRole({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: OWNER_ROLE_ID,
        action: "change_role",
      }),
    ).toBe(false);
  });

  it("returns false when the target membership is not an Owner", () => {
    expect(
      wouldRemoveOwnerRole({
        targetRoleId: ADMIN_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: undefined,
        action: "remove",
      }),
    ).toBe(false);
  });
});

describe("wouldRemoveLastOwner", () => {
  it("returns true when removing the only active Owner", () => {
    expect(
      wouldRemoveLastOwner({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: undefined,
        action: "remove",
        activeOwnerCount: 1,
      }),
    ).toBe(true);
  });

  it("returns true when a sole Owner leaves their own workspace", () => {
    expect(
      wouldRemoveLastOwner({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: null,
        action: "remove",
        activeOwnerCount: 1,
      }),
    ).toBe(true);
  });

  it("returns true when demoting the only active Owner", () => {
    expect(
      wouldRemoveLastOwner({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: ADMIN_ROLE_ID,
        action: "change_role",
        activeOwnerCount: 1,
      }),
    ).toBe(true);
  });

  it("returns false when another active Owner remains", () => {
    expect(
      wouldRemoveLastOwner({
        targetRoleId: OWNER_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: ADMIN_ROLE_ID,
        action: "change_role",
        activeOwnerCount: 2,
      }),
    ).toBe(false);
  });

  it("returns false when the target does not lose Owner status", () => {
    expect(
      wouldRemoveLastOwner({
        targetRoleId: ADMIN_ROLE_ID,
        ownerRoleId: OWNER_ROLE_ID,
        nextRoleId: undefined,
        action: "remove",
        activeOwnerCount: 1,
      }),
    ).toBe(false);
  });
});
