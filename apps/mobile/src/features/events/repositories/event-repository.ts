import { permissionKeyArraySchema } from "@runsheet/validation";
import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import {
  assignedItems,
  attendeeCustomFieldValues,
  attendees,
  checkIns,
  eventDates,
  events,
  guestlists,
  outboxOperations,
  workspaceSyncState,
} from "@/db/schema";
import type {
  SyncEventNode,
  SyncGuestlistNode,
} from "@/features/attendees/attendee.types";
import type { LocalEvent } from "../event.types";

const nowIso = () => new Date().toISOString();

export const parsePermissions = (json: string): readonly string[] => {
  try {
    const parsed = permissionKeyArraySchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
};

/** Returns an event's last-synced permissions, or none when no cache exists. */
export const getEventPermissions = (
  db: AppDb,
  eventId: string,
): readonly string[] => {
  const rows = db
    .select({ permissionsJson: events.permissionsJson })
    .from(events)
    .where(eq(events.id, eventId))
    .all();
  return parsePermissions(rows[0]?.permissionsJson ?? "[]");
};

/** Upserts the events overview page for a workspace. */
export const upsertEventsOverview = (
  db: AppDb,
  scope: { accountId: string; workspaceId: string },
  nodes: readonly {
    id: string;
    slug: string;
    name: string;
    timezone: string;
    status: string;
    scheduleState: string | null;
    permissions: readonly string[];
    firstStartsAt: string | null;
    updatedAt: string;
  }[],
): void => {
  db.transaction((tx) => {
    for (const node of nodes) {
      tx.insert(events)
        .values({
          id: node.id,
          accountId: scope.accountId,
          workspaceId: scope.workspaceId,
          slug: node.slug,
          name: node.name,
          timezone: node.timezone,
          status: node.status,
          scheduleState: node.scheduleState,
          permissionsJson: JSON.stringify(node.permissions),
          firstStartsAt: node.firstStartsAt,
          serverUpdatedAt: node.updatedAt,
        })
        .onConflictDoUpdate({
          target: events.id,
          set: {
            slug: node.slug,
            name: node.name,
            timezone: node.timezone,
            status: node.status,
            scheduleState: node.scheduleState,
            permissionsJson: JSON.stringify(node.permissions),
            firstStartsAt: node.firstStartsAt,
            serverUpdatedAt: node.updatedAt,
          },
        })
        .run();
    }
  });
};

/** Upserts one event's sync scope: event row, dates, guestlists (+ field defs). */
export const upsertEventScope = (
  db: AppDb,
  scope: { accountId: string; workspaceId: string },
  event: SyncEventNode,
  eventGuestlists: readonly SyncGuestlistNode[],
): void => {
  const firstStartsAt =
    [...event.dates].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]
      ?.startsAt ?? null;

  db.transaction((tx) => {
    tx.insert(events)
      .values({
        id: event.id,
        accountId: scope.accountId,
        workspaceId: scope.workspaceId,
        slug: event.slug,
        name: event.name,
        timezone: event.timezone,
        status: event.status,
        scheduleState: event.scheduleState,
        firstStartsAt,
        permissionsJson: JSON.stringify(event.permissions),
        serverUpdatedAt: event.updatedAt,
        syncedAt: nowIso(),
      })
      .onConflictDoUpdate({
        target: events.id,
        set: {
          slug: event.slug,
          name: event.name,
          timezone: event.timezone,
          status: event.status,
          scheduleState: event.scheduleState,
          firstStartsAt,
          permissionsJson: JSON.stringify(event.permissions),
          serverUpdatedAt: event.updatedAt,
          syncedAt: nowIso(),
        },
      })
      .run();

    // Dates and guestlists are wholly server-owned: replace-by-event.
    tx.delete(eventDates).where(eq(eventDates.eventId, event.id)).run();
    for (const date of event.dates) {
      tx.insert(eventDates)
        .values({
          id: date.id,
          workspaceId: scope.workspaceId,
          eventId: event.id,
          startsAt: date.startsAt,
          endsAt: date.endsAt,
          name: date.name,
          isShowDay: date.isShowDay ? 1 : 0,
        })
        .run();
    }

    tx.delete(guestlists).where(eq(guestlists.eventId, event.id)).run();
    for (const guestlist of eventGuestlists) {
      tx.insert(guestlists)
        .values({
          id: guestlist.id,
          workspaceId: scope.workspaceId,
          eventId: event.id,
          name: guestlist.name,
          slug: guestlist.slug,
          codePrefix: guestlist.codePrefix,
          color: guestlist.color,
          status: guestlist.status,
          sortOrder: guestlist.sortOrder,
          customFieldsJson: JSON.stringify(guestlist.customFields),
        })
        .run();
    }
  });
};

/** Locally known events for a workspace, joined with their sync freshness. */
export const listLocalEvents = (
  db: AppDb,
  workspaceId: string,
): LocalEvent[] => {
  const rows = db
    .select({
      id: events.id,
      workspaceId: events.workspaceId,
      slug: events.slug,
      name: events.name,
      timezone: events.timezone,
      status: events.status,
      scheduleState: events.scheduleState,
      firstStartsAt: events.firstStartsAt,
      permissionsJson: events.permissionsJson,
      lastSyncAt: workspaceSyncState.lastSyncAt,
    })
    .from(events)
    .leftJoin(
      workspaceSyncState,
      and(
        eq(workspaceSyncState.workspaceId, events.workspaceId),
        eq(workspaceSyncState.eventId, events.id),
      ),
    )
    .where(eq(events.workspaceId, workspaceId))
    .all();

  return rows.map((row) => ({
    id: row.id,
    workspaceId: row.workspaceId,
    slug: row.slug,
    name: row.name,
    timezone: row.timezone,
    status: row.status,
    scheduleState: row.scheduleState,
    firstStartsAt: row.firstStartsAt,
    permissions: parsePermissions(row.permissionsJson),
    lastSyncAt: row.lastSyncAt,
  }));
};

export const listEventIdsForWorkspace = (
  db: AppDb,
  workspaceId: string,
): string[] =>
  db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.workspaceId, workspaceId))
    .all()
    .map((row) => row.id);

const workspaceRowKey = (workspaceId: string) =>
  and(
    eq(workspaceSyncState.workspaceId, workspaceId),
    eq(workspaceSyncState.eventId, ""),
  );

export const getSelectedEventId = (
  db: AppDb,
  workspaceId: string,
): string | null => {
  const rows = db
    .select({ selectedEventId: workspaceSyncState.selectedEventId })
    .from(workspaceSyncState)
    .where(workspaceRowKey(workspaceId))
    .all();
  return rows[0]?.selectedEventId ?? null;
};

export const setSelectedEventId = (
  db: AppDb,
  workspaceId: string,
  eventId: string | null,
): void => {
  db.insert(workspaceSyncState)
    .values({ workspaceId, eventId: "", selectedEventId: eventId })
    .onConflictDoUpdate({
      target: [workspaceSyncState.workspaceId, workspaceSyncState.eventId],
      set: { selectedEventId: eventId },
    })
    .run();
};

export type EventSyncMeta = {
  lastSyncAt: string | null;
  changesCursor: string | null;
  syncGeneration: number;
  fullSnapshotGeneration: number | null;
};

export const getEventSyncMeta = (
  db: AppDb,
  workspaceId: string,
  eventId: string,
): EventSyncMeta => {
  const rows = db
    .select({
      lastSyncAt: workspaceSyncState.lastSyncAt,
      changesCursor: workspaceSyncState.changesCursor,
      syncGeneration: workspaceSyncState.syncGeneration,
      fullSnapshotGeneration: workspaceSyncState.fullSnapshotGeneration,
    })
    .from(workspaceSyncState)
    .where(
      and(
        eq(workspaceSyncState.workspaceId, workspaceId),
        eq(workspaceSyncState.eventId, eventId),
      ),
    )
    .all();
  return (
    rows[0] ?? {
      lastSyncAt: null,
      changesCursor: null,
      syncGeneration: 0,
      fullSnapshotGeneration: null,
    }
  );
};

export const saveEventSyncMeta = (
  db: AppDb,
  workspaceId: string,
  eventId: string,
  meta: Partial<EventSyncMeta> & { lastSyncErrorJson?: string | null },
): void => {
  db.insert(workspaceSyncState)
    .values({ workspaceId, eventId, ...meta })
    .onConflictDoUpdate({
      target: [workspaceSyncState.workspaceId, workspaceSyncState.eventId],
      set: meta,
    })
    .run();
};

/** Forces the next sync of this event to be a full from-scratch download. */
export const resetEventSyncCursor = (
  db: AppDb,
  workspaceId: string,
  eventId: string,
): void => {
  saveEventSyncMeta(db, workspaceId, eventId, {
    changesCursor: null,
    fullSnapshotGeneration: null,
  });
};

/** Removes downloaded event data atomically, but never queued write intent. */
export const removeLocalEventData = (db: AppDb, eventId: string): boolean =>
  db.transaction((tx) => {
    const queuedOperation = tx
      .select({ id: outboxOperations.id })
      .from(outboxOperations)
      .where(eq(outboxOperations.eventId, eventId))
      .limit(1)
      .all()[0];
    if (queuedOperation) return false;

    tx.delete(attendeeCustomFieldValues)
      .where(eq(attendeeCustomFieldValues.eventId, eventId))
      .run();
    tx.delete(assignedItems).where(eq(assignedItems.eventId, eventId)).run();
    tx.delete(checkIns).where(eq(checkIns.eventId, eventId)).run();
    tx.delete(attendees).where(eq(attendees.eventId, eventId)).run();
    tx.delete(guestlists).where(eq(guestlists.eventId, eventId)).run();
    tx.delete(eventDates).where(eq(eventDates.eventId, eventId)).run();
    tx.delete(workspaceSyncState)
      .where(eq(workspaceSyncState.eventId, eventId))
      .run();
    return true;
  });
