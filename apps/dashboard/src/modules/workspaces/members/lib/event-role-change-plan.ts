export type EventRoleChangeInput = {
  eventMembershipId: string;
  workspaceMembershipId: string;
  eventId: string;
  currentRoleId: string;
  nextRoleId: string;
};

export type EventRoleChangePlan =
  | { kind: "noop" }
  | {
      kind: "replace";
      revokeEventMembershipId: string;
      grantInput: {
        workspaceMembershipId: string;
        eventId: string;
        roleId: string;
      };
    };

export type EventRoleChangeRetryPlan = Extract<
  EventRoleChangePlan,
  { kind: "replace" }
>["grantInput"];

/** Outcome of a role-change submit: fully changed, or revoked-but-grant-failed. */
export type EventRoleChangeSubmitResult =
  | { kind: "changed" }
  | { kind: "partial-failure"; retryInput: EventRoleChangeRetryPlan };

/** Plans the revoke-then-grant orchestration required for event role changes. */
export const createEventRoleChangePlan = (
  input: EventRoleChangeInput,
): EventRoleChangePlan => {
  if (input.currentRoleId === input.nextRoleId) return { kind: "noop" };
  return {
    kind: "replace",
    revokeEventMembershipId: input.eventMembershipId,
    grantInput: {
      workspaceMembershipId: input.workspaceMembershipId,
      eventId: input.eventId,
      roleId: input.nextRoleId,
    },
  };
};

/** Returns the single grant call needed after a revoke succeeded but grant failed. */
export const createPartialFailureRetryPlan = (
  grantInput: EventRoleChangeRetryPlan,
): EventRoleChangeRetryPlan => ({ ...grantInput });

type ReplaceEventRoleChangePlan = Extract<
  EventRoleChangePlan,
  { kind: "replace" }
>;

type RunEventRoleChangePlanArgs = {
  plan: ReplaceEventRoleChangePlan;
  revokeEventMembership: (eventMembershipId: string) => Promise<unknown>;
  grantEventMembership: (
    input: ReplaceEventRoleChangePlan["grantInput"],
  ) => Promise<unknown>;
  onChanged: () => void;
  onRevokeFailed: (error: unknown) => void;
  onGrantFailed: (
    grantInput: ReplaceEventRoleChangePlan["grantInput"],
    error: unknown,
  ) => void;
};

export type EventRoleChangeResult =
  | "changed"
  | "revoke-failed"
  | "grant-failed";

/** Runs revoke-then-grant without offering grant retry unless revoke succeeded. */
export const runEventRoleChangePlan = async ({
  plan,
  revokeEventMembership,
  grantEventMembership,
  onChanged,
  onRevokeFailed,
  onGrantFailed,
}: RunEventRoleChangePlanArgs): Promise<EventRoleChangeResult> => {
  try {
    await revokeEventMembership(plan.revokeEventMembershipId);
  } catch (error) {
    onRevokeFailed(error);
    return "revoke-failed";
  }

  try {
    await grantEventMembership(plan.grantInput);
  } catch (error) {
    onGrantFailed(plan.grantInput, error);
    return "grant-failed";
  }

  onChanged();
  return "changed";
};
