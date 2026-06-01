import { describe, expect, it } from "vitest";
import { selectDeleteRoleBranch } from "./delete-role-branch";

describe("selectDeleteRoleBranch", () => {
  it("confirms when no assignments reference the role", () => {
    expect(
      selectDeleteRoleBranch({
        assignedMemberCount: 0,
        openInvitationCount: 0,
        eventMembershipCount: 0,
      }),
    ).toEqual({ kind: "confirm" });
  });

  it("rejects when any assignment source references the role", () => {
    expect(
      selectDeleteRoleBranch({
        assignedMemberCount: 2,
        openInvitationCount: 1,
        eventMembershipCount: 0,
      }),
    ).toEqual({
      kind: "rejection",
      counts: {
        assignedMemberCount: 2,
        openInvitationCount: 1,
        eventMembershipCount: 0,
      },
    });
  });
});
