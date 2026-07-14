import { eq } from "drizzle-orm";
import type { AppDb } from "./client";
import {
  accountCache,
  appMeta,
  assignedItems,
  attendeeCustomFieldValues,
  attendeeRelations,
  attendeeRemarks,
  attendees,
  checkIns,
  eventDates,
  events,
  guestlists,
  items,
  outboxOperations,
  syncConflicts,
  workspaceCache,
  workspaceSyncState,
} from "./schema";

const LAST_USER_KEY = "last_user_id";

const localDataOwnerId = (db: AppDb): string | null =>
  db
    .select({ value: appMeta.value })
    .from(appMeta)
    .where(eq(appMeta.key, LAST_USER_KEY))
    .all()[0]?.value ?? null;

/** True when local writes still belong to this account (or are not owned yet). */
export const isLocalDataOwnedBy = (db: AppDb, accountId: string): boolean => {
  const ownerId = localDataOwnerId(db);
  return ownerId === null || ownerId === accountId;
};

/** Clears every account-scoped table. Used on cross-account login only. */
export const wipeAllLocalData = (db: AppDb): void => {
  db.transaction((tx) => {
    tx.delete(outboxOperations).run();
    tx.delete(syncConflicts).run();
    tx.delete(checkIns).run();
    tx.delete(assignedItems).run();
    tx.delete(attendeeRemarks).run();
    tx.delete(attendeeRelations).run();
    tx.delete(attendeeCustomFieldValues).run();
    tx.delete(attendees).run();
    tx.delete(items).run();
    tx.delete(guestlists).run();
    tx.delete(eventDates).run();
    tx.delete(events).run();
    tx.delete(workspaceSyncState).run();
    tx.delete(workspaceCache).run();
    tx.delete(accountCache).run();
  });
};

/** Removes every locally cached row and queued operation for one revoked workspace. */
export const evictWorkspaceData = (db: AppDb, workspaceId: string): void => {
  db.transaction((tx) => {
    tx.delete(outboxOperations)
      .where(eq(outboxOperations.workspaceId, workspaceId))
      .run();
    tx.delete(syncConflicts)
      .where(eq(syncConflicts.workspaceId, workspaceId))
      .run();
    tx.delete(attendees).where(eq(attendees.workspaceId, workspaceId)).run();
    tx.delete(items).where(eq(items.workspaceId, workspaceId)).run();
    tx.delete(guestlists).where(eq(guestlists.workspaceId, workspaceId)).run();
    tx.delete(eventDates).where(eq(eventDates.workspaceId, workspaceId)).run();
    tx.delete(events).where(eq(events.workspaceId, workspaceId)).run();
    tx.delete(workspaceSyncState)
      .where(eq(workspaceSyncState.workspaceId, workspaceId))
      .run();
    tx.delete(workspaceCache)
      .where(eq(workspaceCache.workspaceId, workspaceId))
      .run();
  });
};

/** Removes downloaded attendee state and queued intent after confirmed event access loss. */
export const evictEventData = (db: AppDb, eventId: string): void => {
  db.transaction((tx) => {
    tx.delete(outboxOperations)
      .where(eq(outboxOperations.eventId, eventId))
      .run();
    tx.delete(syncConflicts).where(eq(syncConflicts.eventId, eventId)).run();
    tx.delete(attendees).where(eq(attendees.eventId, eventId)).run();
    tx.delete(items).where(eq(items.eventId, eventId)).run();
    tx.delete(guestlists).where(eq(guestlists.eventId, eventId)).run();
    tx.delete(eventDates).where(eq(eventDates.eventId, eventId)).run();
    tx.delete(workspaceSyncState)
      .where(eq(workspaceSyncState.eventId, eventId))
      .run();
    tx.delete(events).where(eq(events.id, eventId)).run();
  });
};

/** Removes attendee records and queued intent while retaining visible event metadata. */
export const evictEventAttendeeData = (db: AppDb, eventId: string): void => {
  db.transaction((tx) => {
    tx.delete(outboxOperations)
      .where(eq(outboxOperations.eventId, eventId))
      .run();
    tx.delete(syncConflicts).where(eq(syncConflicts.eventId, eventId)).run();
    // Child records cascade from attendees.
    tx.delete(attendees).where(eq(attendees.eventId, eventId)).run();
    tx.delete(workspaceSyncState)
      .where(eq(workspaceSyncState.eventId, eventId))
      .run();
  });
};

/**
 * Cross-account isolation guard: when a different user signs in, every trace
 * of the previous account's local data is removed before any new data lands.
 * Same-user re-login keeps local data (including pending outbox operations).
 * Returns true when a wipe happened.
 */
export const ensureAccountIsolation = (db: AppDb, userId: string): boolean => {
  const previousUserId = localDataOwnerId(db);

  if (previousUserId !== null && previousUserId !== userId) {
    wipeAllLocalData(db);
  }
  db.insert(appMeta)
    .values({ key: LAST_USER_KEY, value: userId })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: userId } })
    .run();
  return previousUserId !== null && previousUserId !== userId;
};
