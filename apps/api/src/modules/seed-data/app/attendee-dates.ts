import type { CreateAttendeeDateInput, Repositories } from "@runsheet/database";

/**
 * Seeds attendee_dates for the event's attendees with a realistic multi-day mix:
 * the showcase + lifecycle attendees (indices 0 and 1, which carry the
 * date-pinned assigned-item demo rows) attend every date; the rest vary between
 * all dates, a single show day, and all show days. Single-date events assign the
 * one date to everyone. Idempotent per row via the (attendee_id, event_date_id)
 * unique index, so reseeding never duplicates and a partial prior run self-heals.
 */
export const seedAppAttendeeDates = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
  },
): Promise<void> => {
  const [attendees, eventDates] = await Promise.all([
    repos.attendees.listForEvent({ eventId: args.eventId }),
    repos.eventDates.listForEvent(args.eventId),
  ]);
  if (attendees.length === 0 || eventDates.length === 0) return;

  const allDateIds = eventDates.map((date) => date.id);
  const showDateIds = eventDates
    .filter((date) => date.isShowDay)
    .map((date) => date.id);
  const baseShowDateIds = showDateIds.length > 0 ? showDateIds : allDateIds;

  const datesForAttendee = (index: number): readonly string[] => {
    if (allDateIds.length === 1) return allDateIds;
    // Showcase + lifecycle attendees attend everything so their date-pinned
    // assigned-item demo rows are always valid.
    if (index <= 1) return allDateIds;
    switch (index % 4) {
      case 0:
        return allDateIds;
      case 1:
        return baseShowDateIds.slice(0, 1);
      default:
        return baseShowDateIds;
    }
  };

  const rows: CreateAttendeeDateInput[] = attendees.flatMap((attendee, index) =>
    datesForAttendee(index).map((eventDateId) => ({
      workspaceId: args.workspaceId,
      attendeeId: attendee.id,
      eventDateId,
    })),
  );
  await repos.attendeeDates.createManyIgnoreConflicts(rows);
};
