import { and, asc, eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { items } from "@/db/schema";
import type { CatalogItem } from "../item.types";

/** The catalog node as the sync query returns it. */
export type SyncItemNode = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  icon: string | null;
  appliesToMode: string;
  assignmentScope: string;
  status: string;
  sortOrder: number;
  updatedAt: string;
  quantityLimitMode: string;
  quantityLimit: number | null;
  dates: readonly { id: string }[];
  dateLimits: readonly { eventDate: { id: string }; limit: number }[];
  targetGuestlists: readonly { id: string }[];
};

type StoredDateLimit = { eventDateId: string; limit: number };

const parseDateLimits = (json: string): StoredDateLimit[] => {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as StoredDateLimit[]) : [];
  } catch {
    return [];
  }
};

const parseIds = (json: string): string[] => {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
};

/** Replaces the event's catalog wholesale — items are read-only on the device. */
export const replaceEventItems = (
  db: AppDb,
  scope: { workspaceId: string; eventId: string },
  nodes: readonly SyncItemNode[],
): void => {
  db.transaction((tx) => {
    tx.delete(items).where(eq(items.eventId, scope.eventId)).run();
    if (nodes.length === 0) return;
    tx.insert(items)
      .values(
        nodes.map((node) => ({
          id: node.id,
          workspaceId: scope.workspaceId,
          eventId: scope.eventId,
          name: node.name,
          category: node.category,
          color: node.color,
          icon: node.icon,
          appliesToMode: node.appliesToMode,
          assignmentScope: node.assignmentScope,
          status: node.status,
          sortOrder: node.sortOrder,
          datesJson: JSON.stringify(node.dates.map((date) => date.id)),
          quantityLimitMode: node.quantityLimitMode,
          quantityLimit: node.quantityLimit,
          dateLimitsJson: JSON.stringify(
            node.dateLimits.map((entry) => ({
              eventDateId: entry.eventDate.id,
              limit: entry.limit,
            })),
          ),
          guestlistsJson: JSON.stringify(
            node.targetGuestlists.map((guestlist) => guestlist.id),
          ),
          serverUpdatedAt: node.updatedAt,
        })),
      )
      .run();
  });
};

/** Removes the cached item catalog after `item.view` is revoked. */
export const evictEventItems = (db: AppDb, eventId: string): void => {
  db.delete(items).where(eq(items.eventId, eventId)).run();
};

/** Active, attendee-assignable items of an event, in the operator's sort order. */
export const listAssignableItems = (
  db: AppDb,
  scope: { workspaceId: string; eventId: string },
): readonly CatalogItem[] =>
  db
    .select()
    .from(items)
    .where(
      and(
        eq(items.workspaceId, scope.workspaceId),
        eq(items.eventId, scope.eventId),
        eq(items.status, "ACTIVE"),
      ),
    )
    .orderBy(asc(items.sortOrder), asc(items.name))
    .all()
    // An item scoped to orders only is not assignable to an attendee at all.
    .filter(
      (row) =>
        row.assignmentScope === "ATTENDEES" ||
        row.assignmentScope === "ATTENDEES_AND_ORDERS",
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      color: row.color,
      icon: row.icon,
      appliesToMode: row.appliesToMode,
      status: row.status,
      dateIds: parseIds(row.datesJson),
      guestlistIds: parseIds(row.guestlistsJson),
      quantityLimitMode: row.quantityLimitMode,
      quantityLimit: row.quantityLimit,
      dateLimits: parseDateLimits(row.dateLimitsJson),
    }));
