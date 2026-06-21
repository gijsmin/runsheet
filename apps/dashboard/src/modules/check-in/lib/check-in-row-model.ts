import type { CheckInAttendeeStatus, CheckInRowView } from "./types";

/** Minimal structural shape of a roster edge (the query result is compatible). */
export type CheckInRosterEdgeInput = {
  remarkCount: number;
  itemSummary: { assigned: number; issued: number; issuable: number };
  node: {
    id: string;
    displayId: string;
    name: string;
    status: CheckInAttendeeStatus;
    guestlist: { name: string; color: string | null };
    eventDates: ReadonlyArray<{ id: string }>;
    /** Active check-ins — one per checked-in date; the row matches the active one. */
    checkIns: ReadonlyArray<{
      checkedInAt: string;
      eventDate: { id: string } | null;
    }>;
  };
};

/**
 * Derives a queue row for the active date. In single-date mode every attendee is
 * implicitly in scope; in multi-date mode a row is muted when the attendee is
 * declined or is not attending the active date.
 */
export const toCheckInRow = (
  edge: CheckInRosterEdgeInput,
  context: { activeDateId: string | null; single: boolean },
): CheckInRowView => {
  const { node } = edge;
  const attendingActiveDate =
    context.single || context.activeDateId === null
      ? true
      : node.eventDates.some((date) => date.id === context.activeDateId);
  // Each date is checked in independently — match the attendee's check-ins to the
  // active operational date (null = the date-less check-in).
  const activeCheckIn =
    node.checkIns.find(
      (checkIn) => (checkIn.eventDate?.id ?? null) === context.activeDateId,
    ) ?? null;
  const checkedIn = activeCheckIn !== null;

  return {
    id: node.id,
    displayId: node.displayId,
    name: node.name,
    guestlistName: node.guestlist.name,
    guestlistColor: node.guestlist.color,
    status: node.status,
    checkedIn,
    checkedInAt: activeCheckIn?.checkedInAt ?? null,
    attendingActiveDate,
    muted: node.status === "DECLINED" || !attendingActiveDate,
    items: edge.itemSummary,
    remarkCount: edge.remarkCount,
  };
};
