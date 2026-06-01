import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CompactSelect,
  DrawerSection,
} from "@/components/drawer/drawer-section";
import {
  type DrawerRoleOption,
  EventAccessAllEventsBox,
} from "@/components/drawer/member-drawer-role-card";
import { coerceAppError } from "@/lib/app-error";
import { canManageEventMembers } from "@/lib/permissions";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import {
  eventSwatchClassName,
  formatEventDateLabel,
} from "@/modules/events/lib/format-event-display";
import {
  getGrantableRolesForEvent,
  getRoleChangeOptionsForMembership,
} from "@/modules/workspaces/access/lib/event-access-options";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useGrantEventMembership } from "@/modules/workspaces/members/api/use-grant-event-membership";
import { useRevokeEventMembership } from "@/modules/workspaces/members/api/use-revoke-event-membership";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";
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
        <div className="mt-3">
          <AlertMessage
            tone="warning"
            title={t("members.errors.eventRoleChangePartialFailure")}
          >
            {t("members.eventAccess.retryGrant")}
          </AlertMessage>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void grantEventMembership(
                createPartialFailureRetryPlan(retryGrant),
              )
                .then(() => {
                  toast.success(t("members.eventAccess.roleChanged"));
                  setRetryGrant(null);
                  onSuccess();
                })
                .catch(showEventAccessError);
            }}
          >
            {t("members.eventAccess.retryGrant")}
          </Button>
        </div>
      ) : null}
      {expanded ? (
        <div className="mb-3 grid gap-2 rounded-lg border border-border-1 bg-surface-2 p-3">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-center">
            <CompactSelect
              ariaLabel={t("members.eventAccess.eventLabel")}
              value={eventId}
              valueLabel={
                availableEvents.find((event) => event.id === eventId)?.name ??
                t("members.eventAccess.eventPlaceholder")
              }
              options={availableEvents}
              className="w-full"
              contentClassName="w-max min-w-(--anchor-width) max-w-[calc(100vw-2rem)]"
              contentAlignItemWithTrigger={false}
              onValueChange={(nextEventId) => {
                setEventId(nextEventId);
                setRoleId("");
              }}
            />
            <CompactSelect
              ariaLabel={t("members.eventAccess.roleLabel")}
              value={selectedRoleId}
              valueLabel={selectedRoleLabel}
              options={availableRolesForSelectedEvent}
              disabled={availableRolesForSelectedEvent.length === 0}
              className="w-full sm:w-[150px]"
              onValueChange={setRoleId}
            />
            <Button
              type="button"
              size="sm"
              className="w-full sm:w-auto"
              disabled={
                !eventId || !selectedRoleId || busy || !canManageEvent(eventId)
              }
              onClick={() => {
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
            >
              {t("members.eventAccess.grant")}
            </Button>
          </div>
          {events.hasNextPage ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-self-start px-2"
              disabled={busy || events.isLoadingMore}
              onClick={() => void events.loadMore()}
            >
              {events.isLoadingMore
                ? t("common.loading")
                : t("members.eventAccess.loadMoreEvents")}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
        {member.eventMemberships.length === 0 ? (
          <div className="px-3 py-5 text-center text-xs text-text-3">
            {t("members.eventAccess.none")}
          </div>
        ) : (
          member.eventMemberships.map((membership) => {
            const canManageThisEvent = canManageEvent(membership.event.id);
            const roleOptionsForMembership = getRoleChangeOptionsForMembership(
              eventRoles,
              member.eventMemberships,
              membership,
            );
            return (
              <div
                key={membership.id}
                className="grid grid-cols-[22px_minmax(0,1fr)_176px_28px] items-center gap-3 border-border-1 border-b px-3 py-2.5 last:border-b-0"
              >
                <span
                  className={cn(
                    "size-[22px] rounded-md",
                    eventSwatchClassName(membership.event.id),
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">
                    {membership.event.name}
                  </div>
                  <div className="truncate text-or text-text-3">
                    {formatEventDateLabel(membership.event)}
                  </div>
                </div>
                {canManageThisEvent ? (
                  <CompactSelect
                    ariaLabel={t("members.eventAccess.roleLabel")}
                    value={membership.role.id}
                    valueLabel={membership.role.name}
                    options={roleOptionsForMembership}
                    disabled={busy}
                    className="w-full"
                    onValueChange={(nextRoleId) => {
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
                          toast.error(
                            t("members.eventAccess.roleChangeFailed"),
                          );
                        },
                        onGrantFailed: (grantInput) => {
                          setRetryGrant(grantInput);
                          onSuccess();
                        },
                      });
                    }}
                  />
                ) : (
                  <div className="text-xs text-text-3">
                    {membership.role.name}
                  </div>
                )}
                {canManageThisEvent ? (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="size-7 text-text-3 hover:text-destructive"
                    onClick={() => {
                      void revokeEventMembership(membership.id)
                        .then(() => {
                          toast.success(t("members.eventAccess.revoked"));
                          onSuccess();
                        })
                        .catch(showEventAccessError);
                    }}
                  >
                    <Trash2Icon aria-hidden="true" />
                    <span className="sr-only">
                      {t("members.eventAccess.revoke")}
                    </span>
                  </Button>
                ) : (
                  <span aria-hidden="true" />
                )}
              </div>
            );
          })
        )}
      </div>
    </DrawerSection>
  );
};
