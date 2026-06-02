import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
import {
  type DrawerRoleOption,
  EventAccessAllEventsBox,
} from "@/components/drawer/member-drawer-role-card";
import { coerceAppError } from "@/lib/app-error";
import { canManageEventMembers } from "@/lib/permissions";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import { getGrantableRolesForEvent } from "@/modules/workspaces/access/lib/event-access-options";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useGrantEventMembership } from "@/modules/workspaces/members/api/use-grant-event-membership";
import { useRevokeEventMembership } from "@/modules/workspaces/members/api/use-revoke-event-membership";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";
import { MemberEventAccessGrantForm } from "@/modules/workspaces/members/components/member-event-access-card/grant-form";
import { MemberEventAccessMembershipList } from "@/modules/workspaces/members/components/member-event-access-card/membership-list";
import { MemberEventAccessRetryAlert } from "@/modules/workspaces/members/components/member-event-access-card/retry-alert";
import {
  createEventRoleChangePlan,
  createPartialFailureRetryPlan,
  type EventRoleChangeRetryPlan,
  runEventRoleChangePlan,
} from "@/modules/workspaces/members/lib/event-role-change-plan";
import { mapEventAccessError } from "@/modules/workspaces/members/lib/member-error-map";

type Member = WorkspaceMemberDetail;

/** Event-access card inside the member details tab: lists current memberships and lets the caller grant or revoke per-event roles. */
export const MemberEventAccessCard = ({
  workspace,
  member,
  eventRoles,
  onSuccess,
}: {
  workspace: ActiveWorkspace;
  member: Member;
  eventRoles: readonly DrawerRoleOption[];
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [eventId, setEventId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [retryGrant, setRetryGrant] = useState<EventRoleChangeRetryPlan | null>(
    null,
  );
  const events = useEventsIndexQuery({
    workspaceSlug: workspace.slug,
    search: DEFAULT_EVENT_LIST_SEARCH,
    pageSize: 100,
  });
  const { grantEventMembership, fetching: granting } =
    useGrantEventMembership();
  const { revokeEventMembership, fetching: revoking } =
    useRevokeEventMembership();
  const busy = granting || revoking;
  const workspaceWideEventManager = canManageEventMembers(
    workspace.permissions,
  );
  const eventRowsById = useMemo(
    () => new Map(events.rows.map((event) => [event.id, event])),
    [events.rows],
  );
  const canManageEvent = (targetEventId: string): boolean =>
    workspaceWideEventManager ||
    canManageEventMembers(eventRowsById.get(targetEventId)?.permissions ?? []);
  const availableEvents = events.rows.filter(
    (event) =>
      canManageEvent(event.id) &&
      getGrantableRolesForEvent(eventRoles, member.eventMemberships, event.id)
        .length > 0,
  );
  const availableRolesForSelectedEvent = eventId
    ? getGrantableRolesForEvent(eventRoles, member.eventMemberships, eventId)
    : eventRoles;
  const selectedRoleId =
    roleId && availableRolesForSelectedEvent.some((role) => role.id === roleId)
      ? roleId
      : availableRolesForSelectedEvent[0]?.id || "";
  const selectedRoleLabel =
    availableRolesForSelectedEvent.find((role) => role.id === selectedRoleId)
      ?.name ?? "";
  const showEventAccessError = (error: unknown): void => {
    toast.error(t(mapEventAccessError(coerceAppError(error))));
  };

  if (member.eventAccessSummary.allEvents) {
    return (
      <DrawerSection title={t("members.eventAccess.title")}>
        <p className="mb-2 text-xs text-text-3">
          {t("members.eventAccess.workspaceRoleAllEvents")}
        </p>
        <EventAccessAllEventsBox />
      </DrawerSection>
    );
  }

  return (
    <DrawerSection
      title={t("members.eventAccess.title")}
      action={
        availableEvents.length > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs text-foreground"
            onClick={() => setExpanded((value) => !value)}
          >
            <PlusIcon className="size-3.5" aria-hidden="true" />
            {t("members.eventAccess.grant")}
          </Button>
        ) : null
      }
    >
      <p className="mb-2 text-xs text-text-3">
        {t("members.eventAccess.specificOnly")}
      </p>
      {retryGrant ? (
        <MemberEventAccessRetryAlert
          onRetry={() => {
            void grantEventMembership(createPartialFailureRetryPlan(retryGrant))
              .then(() => {
                toast.success(t("members.eventAccess.roleChanged"));
                setRetryGrant(null);
                onSuccess();
              })
              .catch(showEventAccessError);
          }}
        />
      ) : null}
      {expanded ? (
        <MemberEventAccessGrantForm
          availableEvents={availableEvents}
          availableRoles={availableRolesForSelectedEvent}
          busy={busy}
          canGrantSelectedEvent={eventId ? canManageEvent(eventId) : false}
          eventId={eventId}
          eventsHasNextPage={events.hasNextPage}
          eventsLoadingMore={events.isLoadingMore}
          roleId={selectedRoleId}
          roleLabel={selectedRoleLabel}
          onEventIdChange={(nextEventId) => {
            setEventId(nextEventId);
            setRoleId("");
          }}
          onGrant={() => {
            void grantEventMembership({
              workspaceMembershipId: member.id,
              eventId,
              roleId: selectedRoleId,
            })
              .then(() => {
                toast.success(t("members.eventAccess.granted"));
                setExpanded(false);
                setEventId("");
                setRoleId("");
                onSuccess();
              })
              .catch(showEventAccessError);
          }}
          onLoadMore={() => void events.loadMore()}
          onRoleIdChange={setRoleId}
        />
      ) : null}
      <MemberEventAccessMembershipList
        busy={busy}
        eventRoles={eventRoles}
        member={member}
        canManageEvent={canManageEvent}
        onChangeRole={(membership, nextRoleId) => {
          const plan = createEventRoleChangePlan({
            eventMembershipId: membership.id,
            workspaceMembershipId: member.id,
            eventId: membership.event.id,
            currentRoleId: membership.role.id,
            nextRoleId,
          });
          if (plan.kind === "noop") return;
          void runEventRoleChangePlan({
            plan,
            revokeEventMembership,
            grantEventMembership,
            onChanged: () => {
              toast.success(t("members.eventAccess.roleChanged"));
              onSuccess();
            },
            onRevokeFailed: () => {
              toast.error(t("members.eventAccess.roleChangeFailed"));
            },
            onGrantFailed: (grantInput) => {
              setRetryGrant(grantInput);
              onSuccess();
            },
          });
        }}
        onRevoke={(membershipId) => {
          void revokeEventMembership(membershipId)
            .then(() => {
              toast.success(t("members.eventAccess.revoked"));
              onSuccess();
            })
            .catch(showEventAccessError);
        }}
      />
    </DrawerSection>
  );
};
