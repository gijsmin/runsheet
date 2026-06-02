import { InvitationEventAccessEditor } from "@/modules/workspaces/invitations/components/invitation-event-access-editor";
import type {
  DrawerRoleOption,
  EventOption,
  InvitationEventAccessRow,
} from "@/modules/workspaces/invitations/components/invitation-event-access-editor/types";

type InviteMemberEventAccessSectionProps = {
  rowErrorId: string | undefined;
  rows: readonly InvitationEventAccessRow[];
  eventOptions: readonly EventOption[];
  eventRoles: readonly DrawerRoleOption[];
  canManageInvitations: boolean;
  busy: boolean;
  allEventsBranch: boolean;
  hasMoreEvents: boolean;
  loadingMoreEvents: boolean;
  canManageEvent: (eventId: string) => boolean;
  onLoadMoreEvents: () => void;
  onAddGrant: (grant: { eventId: string; roleId: string }) => void;
  onRemoveGrant: (grant: { eventId: string; roleId: string }) => void;
  onChangeRole: (change: {
    eventId: string;
    currentRoleId: string;
    nextRoleId: string;
  }) => void;
};

export const InviteMemberEventAccessSection = ({
  rowErrorId,
  rows,
  eventOptions,
  eventRoles,
  canManageInvitations,
  busy,
  allEventsBranch,
  hasMoreEvents,
  loadingMoreEvents,
  canManageEvent,
  onLoadMoreEvents,
  onAddGrant,
  onRemoveGrant,
  onChangeRole,
}: InviteMemberEventAccessSectionProps) => (
  <div className="-mx-5 -mt-4" aria-describedby={rowErrorId}>
    <InvitationEventAccessEditor
      mode={{
        kind: "dialog",
        onAddGrant,
        onRemoveGrant: ({ eventId, roleId }) =>
          onRemoveGrant({ eventId, roleId }),
        onChangeRole,
      }}
      rows={rows}
      availableEvents={eventOptions}
      eventRoles={eventRoles}
      canManageInvitations={canManageInvitations}
      canManageEvent={canManageEvent}
      busy={busy}
      eventPagination={{
        hasMore: hasMoreEvents,
        loading: loadingMoreEvents,
        onLoadMore: onLoadMoreEvents,
      }}
      allEventsBranch={allEventsBranch}
    />
  </div>
);
