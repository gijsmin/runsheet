import { eq } from "drizzle-orm";
import type { AppDb } from "./client";
import {
  accountCache,
  appMeta,
  assignedItems,
  attendeeCustomFieldValues,
  attendees,
  checkIns,
  eventDates,
  events,
  guestlists,
  outboxOperations,
  syncConflicts,
  workspaceCache,
  workspaceSyncState,
} from "./schema";

const LAST_USER_KEY = "last_user_id";

/** Clears every account-scoped table. Used on cross-account login only. */
export const wipeAllLocalData = (db: AppDb): void => {
  db.transaction((tx) => {
    tx.delete(outboxOperations).run();
    tx.delete(syncConflicts).run();
    tx.delete(checkIns).run();
    tx.delete(assignedItems).run();
    tx.delete(attendeeCustomFieldValues).run();
    tx.delete(attendees).run();
    tx.delete(guestlists).run();
    tx.delete(eventDates).run();
    tx.delete(events).run();
    tx.delete(workspaceSyncState).run();
    tx.delete(workspaceCache).run();
    tx.delete(accountCache).run();
  });
};

/**
 * Cross-account isolation guard: when a different user signs in, every trace
 * of the previous account's local data is removed before any new data lands.
 * Same-user re-login keeps local data (including pending outbox operations).
 * Returns true when a wipe happened.
 */
export const ensureAccountIsolation = (db: AppDb, userId: string): boolean => {
  const rows = db
    .select({ value: appMeta.value })
    .from(appMeta)
    .where(eq(appMeta.key, LAST_USER_KEY))
    .all();
  const [row] = rows;
  const previousUserId = row?.value ?? null;

  if (previousUserId !== null && previousUserId !== userId) {
    wipeAllLocalData(db);
  }
  db.insert(appMeta)
    .values({ key: LAST_USER_KEY, value: userId })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: userId } })
    .run();
  return previousUserId !== null && previousUserId !== userId;
};
