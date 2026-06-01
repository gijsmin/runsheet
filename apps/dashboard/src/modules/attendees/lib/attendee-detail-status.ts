import type { StatusBadgeTone } from "@runsheet/ui/components/data-display/status-badge";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/**
 * Detail-surface mapping for the three rendered attendee statuses
 * (`PENDING`/`APPROVED`/`DECLINED` only; never `issued`/`checked-in`, spec 0029
 * §UI Notes). Mirrors the list-table maps so the drawer header + action bar use
 * the same badge tone and i18n label key as the list rows.
 */

const STATUS_TONE: Record<AttendeeStatusGroup, StatusBadgeTone> = {
  PENDING: "warning",
  APPROVED: "success",
  DECLINED: "danger",
};

const STATUS_LABEL_KEY = {
  PENDING: "attendees.status.pending",
  APPROVED: "attendees.status.approved",
  DECLINED: "attendees.status.declined",
} as const;

export type AttendeeStatusLabelKey =
  (typeof STATUS_LABEL_KEY)[AttendeeStatusGroup];

/** Maps an attendee status group to the drawer badge tone. */
export const getAttendeeStatusTone = (
  status: AttendeeStatusGroup,
): StatusBadgeTone => STATUS_TONE[status];

/** Maps an attendee status group to its localized label key. */
export const getAttendeeStatusLabelKey = (
  status: AttendeeStatusGroup,
): AttendeeStatusLabelKey => STATUS_LABEL_KEY[status];
