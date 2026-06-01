import { describe, expect, it } from "vitest";
import {
  createEventRoleChangePlan,
  createPartialFailureRetryPlan,
  runEventRoleChangePlan,
} from "@/modules/workspaces/members/lib/event-role-change-plan";

describe("event role-change plan", () => {
  it("does nothing when the selected role is unchanged", () => {
    expect(
      createEventRoleChangePlan({
        eventMembershipId: "em_1",
        workspaceMembershipId: "wm_1",
        eventId: "ev_1",
        currentRoleId: "role_1",
        nextRoleId: "role_1",
      }),
    ).toEqual({ kind: "noop" });
  });

  it("plans revoke followed by grant for a role change", () => {
    expect(
      createEventRoleChangePlan({
        eventMembershipId: "em_1",
        workspaceMembershipId: "wm_1",
        eventId: "ev_1",
        currentRoleId: "role_1",
        nextRoleId: "role_2",
      }),
    ).toEqual({
      kind: "replace",
      revokeEventMembershipId: "em_1",
      grantInput: {
        workspaceMembershipId: "wm_1",
        eventId: "ev_1",
        roleId: "role_2",
      },
    });
  });

  it("retries only the grant after partial failure", () => {
    expect(
      createPartialFailureRetryPlan({
        workspaceMembershipId: "wm_1",
        eventId: "ev_1",
        roleId: "role_2",
      }),
    ).toEqual({
      workspaceMembershipId: "wm_1",
      eventId: "ev_1",
      roleId: "role_2",
    });
  });

  it("does not grant or prepare retry when revoke fails", async () => {
    const calls: string[] = [];
    const plan = createEventRoleChangePlan({
      eventMembershipId: "em_1",
      workspaceMembershipId: "wm_1",
      eventId: "ev_1",
      currentRoleId: "role_1",
      nextRoleId: "role_2",
    });
    if (plan.kind !== "replace") throw new Error("expected replace plan");

    const result = await runEventRoleChangePlan({
      plan,
      revokeEventMembership: async () => {
        calls.push("revoke");
        throw new Error("revoke failed");
      },
      grantEventMembership: async () => {
        calls.push("grant");
      },
      onChanged: () => calls.push("changed"),
      onRevokeFailed: () => calls.push("revoke-failed"),
      onGrantFailed: () => calls.push("grant-failed"),
    });

    expect(result).toBe("revoke-failed");
    expect(calls).toEqual(["revoke", "revoke-failed"]);
  });

  it("prepares retry only after revoke succeeds and grant fails", async () => {
    const calls: string[] = [];
    const plan = createEventRoleChangePlan({
      eventMembershipId: "em_1",
      workspaceMembershipId: "wm_1",
      eventId: "ev_1",
      currentRoleId: "role_1",
      nextRoleId: "role_2",
    });
    if (plan.kind !== "replace") throw new Error("expected replace plan");

    const result = await runEventRoleChangePlan({
      plan,
      revokeEventMembership: async () => {
        calls.push("revoke");
      },
      grantEventMembership: async () => {
        calls.push("grant");
        throw new Error("grant failed");
      },
      onChanged: () => calls.push("changed"),
      onRevokeFailed: () => calls.push("revoke-failed"),
      onGrantFailed: (grantInput) => calls.push(`retry:${grantInput.roleId}`),
    });

    expect(result).toBe("grant-failed");
    expect(calls).toEqual(["revoke", "grant", "retry:role_2"]);
  });
});
