import type {
  SyncAttendeeNode,
  SyncEventNode,
  SyncGuestlistNode,
} from "@/features/attendees/attendee.types";
import type { SyncItemNode } from "@/features/items/repositories/item-catalog-repository";

export type EventScopePayload = {
  event: SyncEventNode;
  guestlists: readonly SyncGuestlistNode[];
  attendeeCount: number;
};

export type ChangesPage = {
  nodes: readonly SyncAttendeeNode[];
  endCursor: string | null;
  /**
   * Cursor to persist, held behind `endCursor` by the server so a write that
   * commits after this page was read is not stepped over. Page with
   * `endCursor`, store this. Null on an empty page — keep the stored cursor.
   */
  resumeCursor: string | null;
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
      permissions: readonly string[];
      firstStartsAt: string | null;
      updatedAt: string;
    }[]
  >;
  fetchEventScope: (eventId: string) => Promise<EventScopePayload>;
  /**
   * Event-scoped change feed. `after: null` streams the full current state
   * (every attendee, tombstones included) — the initial download and the
   * incremental pull are the same drain loop with different cursors.
   *
   * `withItems` selects `assignedItems`, which the server *throws* on without
   * `item.view` or `item.assign`. The scope pull runs first and carries the
   * permissions, so the caller always knows before it asks.
   */
  fetchEventChanges: (
    eventId: string,
    after: string | null,
    first: number,
    withItems: boolean,
    withRemarks: boolean,
    withRelated: boolean,
  ) => Promise<ChangesPage>;
  /** The event's item catalog. Only callable with `item.view`. */
  fetchEventItems: (eventId: string) => Promise<readonly SyncItemNode[]>;
  fetchWorkspacePermissions: (
    workspaceSlug: string,
  ) => Promise<{ workspaceId: string; permissions: readonly string[] } | null>;
};
