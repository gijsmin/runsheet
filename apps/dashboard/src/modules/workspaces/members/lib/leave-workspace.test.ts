import { describe, expect, it } from "vitest";
import {
  canLeaveWorkspace,
  getLeaveWorkspaceNavigationTarget,
} from "@/modules/workspaces/members/lib/leave-workspace";

describe("leave workspace helpers", () => {
  it("allows non-owners and owners when another owner remains", () => {
    expect(
      canLeaveWorkspace({ callerIsOwner: false, activeOwnerCount: 1 }),
    ).toEqual({ enabled: true });
    expect(
      canLeaveWorkspace({ callerIsOwner: true, activeOwnerCount: 2 }),
    ).toEqual({ enabled: true });
  });

  it("blocks the sole owner with the documented helper reason", () => {
    expect(
      canLeaveWorkspace({ callerIsOwner: true, activeOwnerCount: 1 }),
    ).toEqual({ enabled: false, reason: "last-owner" });
  });

  it("routes to the workspace picker when memberships remain", () => {
    expect(getLeaveWorkspaceNavigationTarget([{ id: "membership-1" }])).toBe(
      "/workspaces",
    );
  });

  it("routes to workspace creation when no memberships remain", () => {
    expect(getLeaveWorkspaceNavigationTarget([])).toBe("/workspaces/new");
  });
});
