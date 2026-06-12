import type {
  AssignedItemStatus,
  CreateAssignedItemInput,
  Repositories,
} from "@runsheet/database";
import { seedAssignedItemActivityDemo } from "./assigned-item-activity";

/** Attendee index modulus per assignable item — staggers a realistic spread. */
const ASSIGN_EVERY = [2, 3, 4, 5] as const;

/**
 * Seeds approved assigned items (spec 0029 foundation slice) across the event's
 * attendees. Assigns only active, attendee-scoped, not-date-specific items (no
 * guestlist/date targeting on the seeded items), so every assignment is eligible
 * and `event_date_id` stays null. Deterministic spread: item N goes to every
 * ASSIGN_EVERY[N]-th attendee, so some attendees get several and some none.
 *
 * No-op when the event's attendees already have assigned items, so reseeding
 * never duplicates.
 */
export const seedAppAssignedItems = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
  },
): Promise<void> => {
  const attendees = await repos.attendees.listForEvent({
    eventId: args.eventId,
  });
  if (attendees.length === 0) return;

  const existing = await repos.assignedItems.listByAttendeeIds({
    attendeeIds: attendees.map((attendee) => attendee.id),
  });
  if (existing.length > 0) return;

  const items = await repos.items.listForEvent({
    eventId: args.eventId,
    filter: { status: "active" },
  });
  const assignable = items.filter(
    (item) =>
      item.appliesToMode === "not_date_specific" &&
      (item.assignmentScope === "attendees" ||
        item.assignmentScope === "attendees_and_orders"),
  );
  if (assignable.length === 0) return;

  const rows: CreateAssignedItemInput[] = [];
  attendees.forEach((attendee, attendeeIndex) => {
    assignable.forEach((item, itemIndex) => {
      const everyN = ASSIGN_EVERY[itemIndex] ?? 3;
      if (attendeeIndex % everyN !== 0) return;
      rows.push({
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        attendeeId: attendee.id,
        itemId: item.id,
        eventDateId: null,
        status: "approved",
        createdByUserId: args.createdBy,
      });
    });
  });

  // Showcase row set on the first attendee so the live dashboard exercises the
  // full grouped Items-tab UI: a single-date item, a quantity > 1 item repeated
  // across two dates as separate rows, and a date-specific item spread across
  // every event date with differing statuses (the many-date + lifecycle case).
  const showcaseAttendee = attendees[0];
  if (showcaseAttendee) {
    const eventDates = await repos.eventDates.listForEvent(args.eventId);
    // Date-pinned assignments must stay within the attendee's selected dates,
    // so the showcase only uses dates the showcase attendee actually attends.
    const showcaseDateIds = new Set(
      (
        await repos.attendeeDates.listByAttendeeIds({
          attendeeIds: [showcaseAttendee.id],
        })
      ).map((link) => link.eventDateId),
    );
    const showDateIds = eventDates
      .filter((date) => date.isShowDay && showcaseDateIds.has(date.id))
      .map((date) => date.id);
    const allDateIds = eventDates
      .filter((date) => showcaseDateIds.has(date.id))
      .map((date) => date.id);
    const byName = (name: string) =>
      items.find((item) => item.name === name && item.status === "active");
    const meal = byName("Meal Voucher");
    const drink = byName("Drink Tokens");
    const dayPass = byName("Day Crew Pass");

    const showcaseRow = (
      itemId: string,
      eventDateId: string | null,
      status: AssignedItemStatus = "approved",
    ): CreateAssignedItemInput => ({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      attendeeId: showcaseAttendee.id,
      itemId,
      eventDateId,
      status,
      createdByUserId: args.createdBy,
    });

    // Single-date, quantity 1.
    if (drink && showDateIds[0]) {
      rows.push(showcaseRow(drink.id, showDateIds[0]));
    }
    // Quantity 2 on each show date — two separate item/date rows.
    if (meal) {
      for (const dateId of showDateIds) {
        rows.push(showcaseRow(meal.id, dateId), showcaseRow(meal.id, dateId));
      }
    }
    // One copy per event date with rotating statuses — multi-date rows that
    // differ in lifecycle state (pending/approved/declined cycle).
    if (dayPass) {
      const cycle: AssignedItemStatus[] = ["approved", "pending", "declined"];
      allDateIds.forEach((dateId, index) => {
        rows.push(showcaseRow(dayPass.id, dateId, cycle[index % cycle.length]));
      });
    }
  }

  // A second attendee (skipped by the bulk spread) carries the clean
  // single-status lifecycle rows plus one mixed-status group, so every state is
  // demoable: pending review, declined, revoked (Revoked filter only), and a
  // qty-2 group that mixes pending + approved.
  const lifecycleAttendee = attendees[1];
  if (lifecycleAttendee) {
    const lifecycleRow = (
      itemId: string,
      status: AssignedItemStatus,
    ): CreateAssignedItemInput => ({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      attendeeId: lifecycleAttendee.id,
      itemId,
      eventDateId: null,
      status,
      createdByUserId: args.createdBy,
    });
    const [mixedItem, declinedItem, revokedItem] = assignable;
    if (mixedItem) {
      rows.push(
        lifecycleRow(mixedItem.id, "approved"),
        lifecycleRow(mixedItem.id, "pending"),
      );
    }
    if (declinedItem) rows.push(lifecycleRow(declinedItem.id, "declined"));
    if (revokedItem) rows.push(lifecycleRow(revokedItem.id, "revoked"));
  }

  const created = await repos.assignedItems.createMany(rows);

  // Populate the Activity tab for the lifecycle attendee using the real
  // recorders, so a fresh seed demonstrates grouped created + every status verb.
  if (lifecycleAttendee) {
    await seedAssignedItemActivityDemo(repos, {
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      actorUserId: args.createdBy,
      rows: created.filter((row) => row.attendeeId === lifecycleAttendee.id),
    });
  }
};
