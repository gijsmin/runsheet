import type { AttendeeStatusFilter } from "@/modules/attendees/lib/attendee-list-search";
import { ATTENDEE_STATUS_GROUP_ORDER } from "@/modules/attendees/lib/status-groups";

/** Status filter values shown in attendee toolbar controls. */
export const ATTENDEE_STATUS_FILTER_VALUES: readonly AttendeeStatusFilter[] = [
  "all",
  ...ATTENDEE_STATUS_GROUP_ORDER,
];

/** Narrows an arbitrary dropdown value to a supported attendee status filter. */
export const isAttendeeStatusFilter = (
  value: string,
): value is AttendeeStatusFilter =>
  ATTENDEE_STATUS_FILTER_VALUES.includes(value as AttendeeStatusFilter);
