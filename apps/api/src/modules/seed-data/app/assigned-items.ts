import type { CreateAssignedItemInput, Repositories } from "@runsheet/database";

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
  // every event date (the many-date case). All approved (the loader surfaces
  // only approved rows today).
  const showcaseAttendee = attendees[0];
  if (showcaseAttendee) {
    const eventDates = await repos.eventDates.listForEvent(args.eventId);
    const showDateIds = eventDates
      .filter((date) => date.isShowDay)
      .map((date) => date.id);
    const allDateIds = eventDates.map((date) => date.id);
    const byName = (name: string) =>
      items.find((item) => item.name === name && item.status === "active");
    const meal = byName("Meal Voucher");
    const drink = byName("Drink Tokens");
    const dayPass = byName("Day Crew Pass");

    const showcaseRow = (
      itemId: string,
      eventDateId: string | null,
    ): CreateAssignedItemInput => ({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      attendeeId: showcaseAttendee.id,
      itemId,
      eventDateId,
      status: "approved",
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
    // One copy per event date — the many-date list/summary case.
    if (dayPass) {
      for (const dateId of allDateIds) {
        rows.push(showcaseRow(dayPass.id, dateId));
      }
    }
  }

  await repos.assignedItems.createMany(rows);
};
