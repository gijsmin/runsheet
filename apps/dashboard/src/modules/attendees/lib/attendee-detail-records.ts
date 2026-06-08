import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";

/** One internal attendee remark. */
export type AttendeeRemark = AttendeeDetailRecord["remarks"][number];

/** One same-event related-attendee link. */
export type AttendeeRelated = AttendeeDetailRecord["relatedAttendees"][number];
