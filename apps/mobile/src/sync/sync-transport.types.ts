import type {
  SyncAttendeeNode,
  SyncEventNode,
  SyncGuestlistNode,
} from "@/features/attendees/attendee.types";

export type EventScopePayload = {
  event: SyncEventNode;
  guestlists: readonly SyncGuestlistNode[];
  attendeeCount: number;
};

export type ChangesPage = {
  nodes: readonly SyncAttendeeNode[];
  endCursor: string | null;
  hasNextPage: boolean;
};

/**
 * Server transport used by the sync runners. The GraphQL implementation lives
 * in sync-transport.ts; tests inject fakes. Every method may throw AppError.
 */
export type SyncTransport = {
  fetchEventsOverview: (workspaceSlug: string) => Promise<
    readonly {
      id: string;
      slug: string;
      name: string;
      timezone: string;
      status: string;
      scheduleState: string | null;
      firstStartsAt: string | null;
      updatedAt: string;
    }[]
  >;
  fetchEventScope: (eventId: string) => Promise<EventScopePayload>;
  /**
   * Event-scoped change feed. `after: null` streams the full current state
   * (every attendee, tombstones included) — the initial download and the
   * incremental pull are the same drain loop with different cursors.
   */
  fetchEventChanges: (
    eventId: string,
    after: string | null,
    first: number,
  ) => Promise<ChangesPage>;
  fetchWorkspacePermissions: (
    workspaceSlug: string,
  ) => Promise<{ workspaceId: string; permissions: readonly string[] } | null>;
};
