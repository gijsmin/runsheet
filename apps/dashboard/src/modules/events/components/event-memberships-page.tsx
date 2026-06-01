import { useTranslation } from "@runsheet/i18n";
import { useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import { canManageEventMembers } from "@/lib/permissions";
import { useEventMembershipOptions } from "@/modules/events/api/use-event-membership-options";
import {
  type EventMembershipRecord,
  useEventMembershipsQuery,
} from "@/modules/events/api/use-event-memberships-query";
import { EventMembersView } from "@/modules/events/components/event-members-view";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { mapEventMembershipSettingsError } from "@/modules/events/lib/event-membership-error-map";
import {
  getRoleChangeOptionsForMember,
  getRolesNotHeldByMember,
  memberHasGrantableRole,
} from "@/modules/events/lib/event-membership-options";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useGrantEventMembership } from "@/modules/workspaces/members/api/use-grant-event-membership";
import { useRevokeEventMembership } from "@/modules/workspaces/members/api/use-revoke-event-membership";
import {
  createEventRoleChangePlan,
  createPartialFailureRetryPlan,
  type EventRoleChangeRetryPlan,
  runEventRoleChangePlan,
} from "@/modules/workspaces/members/lib/event-role-change-plan";

type RoleChangeSubmitResult =
  | { kind: "changed" }
  | { kind: "partial-failure"; retryInput: EventRoleChangeRetryPlan };

/** Settings → Members container: hooks + state; delegates rendering to EventMembersView. */
export const EventMembershipsPage = () => {
  const t = useTranslation();
  const { event, isArchived } = useActiveEvent();
  const workspace = useActiveWorkspace();
  const canManage = canManageEventMembers(event.permissions);
  const canMutateMemberships = canManage && !isArchived;

  const { memberships, fetching, error, refetch } = useEventMembershipsQuery(
    workspace.id,
    event.id,
  );
  const options = useEventMembershipOptions(
    canMutateMemberships ? event.id : null,
  );
  const { grantEventMembership, fetching: granting } =
    useGrantEventMembership();
  const { revokeEventMembership, fetching: revoking } =
    useRevokeEventMembership();

  const [addOpen, setAddOpen] = useState(false);
  const [changing, setChanging] = useState<EventMembershipRecord | null>(null);
  const [removing, setRemoving] = useState<EventMembershipRecord | null>(null);
  const [retryGrant, setRetryGrant] = useState<EventRoleChangeRetryPlan | null>(
    null,
  );
  const [retryGrantErrorKey, setRetryGrantErrorKey] = useState<ReturnType<
    typeof mapEventMembershipSettingsError
  > | null>(null);
  const busy = granting || revoking;

  const candidateMembers = options.members.filter((member) =>
    memberHasGrantableRole(options.roles, memberships, member.id),
  );
  const rolesForChangingMember = changing
    ? getRoleChangeOptionsForMember(options.roles, memberships, changing)
    : [];

  const handleGrant = async (memberId: string, roleId: string) => {
    await grantEventMembership({
      workspaceMembershipId: memberId,
      eventId: event.id,
      roleId,
    });
    toast.success(t("events.settings.memberships.granted"));
    refetch();
  };

  const handleChangeRole = async (
    membership: EventMembershipRecord,
    nextRoleId: string,
  ): Promise<RoleChangeSubmitResult> => {
    const plan = createEventRoleChangePlan({
      eventMembershipId: membership.id,
      workspaceMembershipId: membership.workspaceMember.id,
      eventId: event.id,
      currentRoleId: membership.role.id,
      nextRoleId,
    });
    if (plan.kind === "noop") return { kind: "changed" };

    let revokeError: unknown;
    let retryInput: EventRoleChangeRetryPlan | null = null;
    const result = await runEventRoleChangePlan({
      plan,
      revokeEventMembership,
      grantEventMembership,
      onChanged: () => undefined,
      onRevokeFailed: (caught) => {
        revokeError = caught;
      },
      onGrantFailed: (grantInput) => {
        retryInput = grantInput;
      },
    });

    if (result === "revoke-failed") {
      throw revokeError ?? new Error("Role change revoke failed");
    }

    if (result === "grant-failed") {
      const input = retryInput ?? plan.grantInput;
      setRetryGrant(input);
      setRetryGrantErrorKey(null);
      refetch();
      return { kind: "partial-failure", retryInput: input };
    }

    toast.success(t("events.settings.memberships.roleChanged"));
    refetch();
    return { kind: "changed" };
  };

  const handleRetryGrant = async (input: EventRoleChangeRetryPlan) => {
    await grantEventMembership(createPartialFailureRetryPlan(input));
    toast.success(t("events.settings.memberships.roleChanged"));
    setRetryGrant((current) => (current === input ? null : current));
    setRetryGrantErrorKey(null);
    refetch();
  };

  const handleRevoke = async (membership: EventMembershipRecord) => {
    await revokeEventMembership(membership.id);
    toast.success(t("events.settings.memberships.revoked"));
    refetch();
  };

  const readOnlyReason = canMutateMemberships
    ? null
    : isArchived
      ? "archived"
      : "permission";

  return (
    <EventMembersView
      eventName={event.name}
      memberships={memberships}
      fetching={fetching}
      loadError={error}
      canMutate={canMutateMemberships}
      readOnlyReason={readOnlyReason}
      busy={busy}
      candidateMembers={candidateMembers}
      loadingOptions={options.fetching}
      optionsError={options.error}
      rolesForMember={(memberId) =>
        getRolesNotHeldByMember(options.roles, memberships, memberId)
      }
      rolesForChangingMember={rolesForChangingMember}
      addOpen={addOpen}
      changing={changing}
      removing={removing}
      retryGrant={retryGrant}
      retryGrantErrorKey={retryGrantErrorKey}
      addDisabled={
        Boolean(options.error) ||
        (candidateMembers.length === 0 && !options.fetching)
      }
      onOpenAdd={() => setAddOpen(true)}
      onCloseAdd={() => setAddOpen(false)}
      onGrant={handleGrant}
      onCloseChange={() => setChanging(null)}
      onSelectForChange={setChanging}
      onChangeRole={handleChangeRole}
      onCloseRevoke={() => setRemoving(null)}
      onSelectForRevoke={setRemoving}
      onRevoke={handleRevoke}
      onRetryGrant={handleRetryGrant}
      onRetryGrantFailed={(caught) =>
        setRetryGrantErrorKey(
          mapEventMembershipSettingsError(coerceAppError(caught)),
        )
      }
      onRetryLoad={() => refetch()}
    />
  );
};
