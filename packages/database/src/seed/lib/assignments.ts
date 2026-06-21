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

/** Resolved attendee facts the assignment + relation logic needs. */
export type SeedAttendeeInfo = {
  id: string;
  guestlistRef: string;
  status: AttendeeStatus;
  /** Event-date ids the attendee attends. */
  dateIds: readonly string[];
  /** Backdated creation instant (used to time related-attendee links). */
  createdAt: Date;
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
    // Every attendee gets their core access item (wristband / ticket).
    case "access":
      return 1;
    case "voucher":
      return 0.85;
    case "logistics":
      return 0.5;
    default:
      return 0.8;
  }
};

const intersect = (a: readonly string[], b: readonly string[]): string[] => {
  const set = new Set(b);
  return a.filter((id) => set.has(id));
};

/**
 * Builds the bulk assigned-item rows for an event. Every attendee receives the
 * items their guestlist is entitled to — core access items are guaranteed, so no
 * attendee is left empty — and the assigned-item status follows the attendee
 * (approved → mostly approved, pending → pending, declined → revoked). Each row
 * satisfies the invariants: the item targets the attendee's guestlist, and a
 * date-pinned `eventDateId` is one of the attendee's dates ∩ the item's dates.
 * Whole-run access items get a single null-date row; per-date consumables get one
 * row per eligible date, and vouchers / entrance tickets are sometimes issued in
 * pairs so some attendees hold multiple units of an item.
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

  const statusFor = (attendeeStatus: AttendeeStatus): AssignedItemStatus => {
    if (attendeeStatus === "declined") return "revoked";
    if (attendeeStatus === "pending") return "pending";
    return faker.datatype.boolean({ probability: 0.9 })
      ? "approved"
      : "pending";
  };

  // Some consumables/tickets are handed out in pairs (a +1 or extra tokens).
  const unitsFor = (item: SeedItemInfo): number => {
    if (item.category === "voucher")
      return faker.datatype.boolean({ probability: 0.3 }) ? 2 : 1;
    if (item.name === "Entrance Ticket")
      return faker.datatype.boolean({ probability: 0.15 }) ? 2 : 1;
    return 1;
  };

  const push = (
    attendee: SeedAttendeeInfo,
    itemId: string,
    eventDateId: string | null,
    units: number,
  ) => {
    for (let u = 0; u < units; u++) {
      rows.push({
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        attendeeId: attendee.id,
        itemId,
        eventDateId,
        status: statusFor(attendee.status),
        createdBy: args.createdBy,
      });
    }
  };

  for (const attendee of args.attendees) {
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
      const units = unitsFor(item);

      if (item.appliesToMode === "not_date_specific") {
        push(attendee, item.id, null, units);
        continue;
      }
      const eligible = intersect(item.dateIds, attendee.dateIds);
      if (eligible.length === 0) continue;

      if (item.limitMode === "per_date") {
        for (const dateId of eligible) push(attendee, item.id, dateId, units);
      } else if (item.dateIds.length === 1) {
        // Single-date access item -> pin to its date (one unit).
        push(attendee, item.id, eligible[0] ?? null, 1);
      } else {
        // Whole-run access item -> one row across the run.
        push(attendee, item.id, null, 1);
      }
    }
  }

  return rows;
};
