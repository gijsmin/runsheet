import { useMemo } from "react";
import { canManageEventMembers } from "@/lib/permissions";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { InvitationEventAccessEditor } from "@/modules/workspaces/invitations/components/invitation-event-access-editor";
import type { GrantReplacementChange } from "@/modules/workspaces/invitations/lib/build-grant-replacement-payload";
import { classifyInvitationEventGrant } from "@/modules/workspaces/invitations/lib/classify-invitation-event-grant";
import type { WorkspaceInvitationRow } from "@/modules/workspaces/members/api/use-workspace-members";

export const DrawerInvitationEventAccess = ({
  workspace,
  invitation,
  eventRoles,
  canManageInvitations,
  busy,
  onChange,
}: {
  workspace: ActiveWorkspace;
  invitation: WorkspaceInvitationRow;
  eventRoles: readonly { id: string; name: string }[];
  canManageInvitations: boolean;
  busy: boolean;
  onChange: (change: GrantReplacementChange) => void;
}) => {
  const events = useEventsIndexQuery({
    workspaceSlug: workspace.slug,
    search: DEFAULT_EVENT_LIST_SEARCH,
    pageSize: 100,
  });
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

  const availableEvents = events.rows
    .filter(
      (event) =>
        canManageInvitations &&
        canManageEvent(event.id) &&
        event.status !== "ARCHIVED",
    )
    .map((event) => ({
      id: event.id,
      name: event.name,
      dates: event.dates,
    }));

  const rows = invitation.eventGrants.map((grant) => ({
    event: {
      id: grant.event.id,
      name: grant.event.name,
      status: grant.event.status,
      dates: grant.event.dates,
    },
    role: {
      id: grant.role.id,
      name: grant.role.name,
      isDeleted: grant.role.isDeleted ?? undefined,
    },
  }));

  return (
    <InvitationEventAccessEditor
      mode={{
        kind: "drawer",
        onAddGrant: (grant) => onChange({ kind: "add", grant }),
        onRemoveGrant: ({ eventId, roleId }) =>
          onChange({ kind: "remove", eventId, roleId }),
        onChangeRole: ({ eventId, currentRoleId, nextRoleId }) =>
          onChange({
            kind: "updateRole",
            eventId,
            currentRoleId,
            nextRoleId,
          }),
      }}
      rows={rows}
      availableEvents={availableEvents}
      eventRoles={eventRoles}
      canManageInvitations={canManageInvitations}
      canManageEvent={canManageEvent}
      busy={busy}
      eventPagination={{
        hasMore: events.hasNextPage,
        loading: events.isLoadingMore,
        onLoadMore: () => void events.loadMore(),
      }}
      allEventsBranch={invitation.eventAccessSummary.allEvents}
      classifyRow={(row) => classifyInvitationEventGrant(row)}
    />
  );
};
