import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";

/** One `approved` assigned-item row exposed on the attendee detail (no issuing fields). */
export type AttendeeAssignedItem =
  AttendeeDetailRecord["assignedItems"][number];

/** One internal attendee note. */
export type AttendeeNote = AttendeeDetailRecord["notes"][number];

/** One same-event related-attendee link. */
export type AttendeeRelated = AttendeeDetailRecord["relatedAttendees"][number];
