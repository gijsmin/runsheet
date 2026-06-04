import type { EventDate, Repositories } from "@runsheet/database";

/**
 * Audit snapshots for assigned-item activity. Item name and event-date label are
 * captured at record time and stored in the activity metadata so a row stays
 * readable even if the item is later renamed/deleted or the date is renamed
 * (mirrors the guestlist-move `from_display_id`/`to_display_id` precedent). All
 * values are non-secret and pass the activity metadata denylist.
 */

/**
 * Formats the audit-snapshot label for an event date: its given name, else the
 * date formatted in the event timezone (mirrors the dashboard `formatEventDate`
 * so the Activity tab reads the same as the Items tab). Null when the assignment
 * is not date-scoped.
 */
export const formatActivityEventDateLabel = (
  eventDate: EventDate | null,
  timezone: string,
): string | null => {
  if (!eventDate) return null;
  const name = eventDate.name?.trim();
  if (name) return name;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(eventDate.startsAt);
};

/** Item-name + event-date-label snapshot accessors for a resolved batch. */
export type AssignedItemActivityLookups = {
  /** Snapshot item name, or "" when the item could not be resolved. */
  itemNameFor: (itemId: string) => string;
  /** Snapshot date label, or null when the assignment is not date-scoped. */
  eventDateLabelFor: (eventDateId: string | null) => string | null;
};

/**
 * Resolves item-name and event-date-label snapshots for a batch of assigned-item
 * activity rows in two id-batched reads (no N+1). `item.findByIds` returns rows
 * without lifecycle filtering, so a later soft-deleted item still resolves; a
 * missing name falls back to an empty string and the frontend renders a generic
 * label.
 */
export const buildAssignedItemActivityLookups = async (
  repos: Repositories,
  args: {
    itemIds: readonly string[];
    eventDateIds: readonly (string | null)[];
    timezone: string;
  },
): Promise<AssignedItemActivityLookups> => {
  const itemIds = [...new Set(args.itemIds)];
  const items = itemIds.length
    ? await repos.items.findByIds({ ids: itemIds })
    : [];
  const itemNameById = new Map(items.map((item) => [item.id, item.name]));

  const eventDateIds = [
    ...new Set(args.eventDateIds.filter((id): id is string => id !== null)),
  ];
  const eventDates = eventDateIds.length
    ? await repos.eventDates.findByIds({ ids: eventDateIds })
    : [];
  const eventDateLabelById = new Map(
    eventDates.map((date) => [
      date.id,
      formatActivityEventDateLabel(date, args.timezone),
    ]),
  );

  return {
    itemNameFor: (itemId) => itemNameById.get(itemId) ?? "",
    eventDateLabelFor: (eventDateId) =>
      eventDateId ? (eventDateLabelById.get(eventDateId) ?? null) : null,
  };
};
