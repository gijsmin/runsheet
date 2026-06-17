import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/**
 * Detail-surface mapping for the three rendered attendee statuses
 * (`PENDING`/`APPROVED`/`DECLINED` only; never `issued`/`checked-in`, spec 0029
 * §UI Notes). Mirrors the list-table maps so detail surfaces use the same i18n
 * label key as the list rows.
 */

const STATUS_LABEL_KEY = {
  PENDING: "attendees.status.pending",
  APPROVED: "attendees.status.approved",
  DECLINED: "attendees.status.declined",
} as const;

export type AttendeeStatusLabelKey =
  (typeof STATUS_LABEL_KEY)[AttendeeStatusGroup];

/** Maps an attendee status group to its localized label key. */
export const getAttendeeStatusLabelKey = (
  status: AttendeeStatusGroup,
): AttendeeStatusLabelKey => STATUS_LABEL_KEY[status];
