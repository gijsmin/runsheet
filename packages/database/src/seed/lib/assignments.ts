import type { Faker } from "@faker-js/faker";
import type {
  AssignedItemStatus,
  AttendeeStatus,
  ItemCategory,
} from "../../index";

/** Resolved item facts the assignment logic needs. */
export type SeedItemInfo = {
  id: string;
  name: string;
  category: ItemCategory;
  appliesToMode: "specific_dates" | "not_date_specific";
  /** Event-date ids the item covers (empty when not date-specific). */
  dateIds: readonly string[];
  /** Guestlist refs the item targets; null => all guestlists. */
  targetGuestlistRefs: ReadonlySet<string> | null;
  limitMode: "unlimited" | "total" | "per_date";
};

/** Resolved attendee facts the assignment logic needs. */
export type SeedAttendeeInfo = {
  id: string;
  guestlistRef: string;
  status: AttendeeStatus;
  /** Event-date ids the attendee attends. */
  dateIds: readonly string[];
};

export type AssignmentRow = {
  workspaceId: string;
  eventId: string;
  attendeeId: string;
  itemId: string;
  eventDateId: string | null;
  status: AssignedItemStatus;
  createdBy: string;
};

/** Probability an eligible attendee actually receives an item of this category. */
const grabRate = (category: ItemCategory): number => {
  switch (category) {
    case "access":
      return 0.95;
    case "voucher":
      return 0.85;
    case "logistics":
      return 0.4;
    default:
      return 0.7;
  }
};

const intersect = (a: readonly string[], b: readonly string[]): string[] => {
  const set = new Set(b);
  return a.filter((id) => set.has(id));
};

/**
 * Builds the bulk assigned-item rows for an event. Only approved attendees
 * receive assignments. Each produced row satisfies the invariants: the item
 * targets the attendee's guestlist, and a date-pinned `eventDateId` is one of
 * the attendee's dates ∩ the item's dates. Whole-run access items get a single
 * null-date row; per-date consumables get one row per eligible date.
 */
export const buildAssignmentRows = (
  faker: Faker,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
    attendees: readonly SeedAttendeeInfo[];
    itemsByName: ReadonlyMap<string, SeedItemInfo>;
    guestlistItemNames: ReadonlyMap<string, readonly string[]>;
  },
): AssignmentRow[] => {
  const rows: AssignmentRow[] = [];
  const status = (): AssignedItemStatus =>
    faker.datatype.boolean({ probability: 0.92 }) ? "approved" : "pending";

  const push = (
    attendeeId: string,
    itemId: string,
    eventDateId: string | null,
  ) =>
    rows.push({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      attendeeId,
      itemId,
      eventDateId,
      status: status(),
      createdBy: args.createdBy,
    });

  for (const attendee of args.attendees) {
    if (attendee.status !== "approved") continue;
    const itemNames = args.guestlistItemNames.get(attendee.guestlistRef) ?? [];
    for (const name of itemNames) {
      const item = args.itemsByName.get(name);
      if (!item) continue;
      if (
        item.targetGuestlistRefs &&
        !item.targetGuestlistRefs.has(attendee.guestlistRef)
      ) {
        continue;
      }
      if (!faker.datatype.boolean({ probability: grabRate(item.category) })) {
        continue;
      }

      if (item.appliesToMode === "not_date_specific") {
        push(attendee.id, item.id, null);
        continue;
      }
      const eligible = intersect(item.dateIds, attendee.dateIds);
      if (eligible.length === 0) continue;

      if (item.limitMode === "per_date") {
        for (const dateId of eligible) push(attendee.id, item.id, dateId);
      } else if (item.dateIds.length === 1) {
        // Single-date access item -> pin to its date.
        push(attendee.id, item.id, eligible[0] ?? null);
      } else {
        // Whole-run access item -> one row across the run.
        push(attendee.id, item.id, null);
      }
    }
  }

  return rows;
};
