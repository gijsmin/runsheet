import type { StatusBadgeTone } from "@runsheet/ui/components/data-display/status-badge";
import type { AttendeeStatus as StatusCircleStatus } from "@runsheet/ui/components/data-display/status-circle";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/**
 * Detail-surface mapping for the three rendered attendee statuses
 * (`PENDING`/`APPROVED`/`DECLINED` only — never `issued`/`checked-in`, spec 0029
 * §UI Notes). Mirrors the list-table maps so the drawer header + action bar use
 * the same StatusCircle slice, badge tone, and i18n label key as the list rows.
 */

const STATUS_CIRCLE: Record<AttendeeStatusGroup, StatusCircleStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  DECLINED: "declined",
};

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

export const getAttendeeStatusCircle = (
  status: AttendeeStatusGroup,
): StatusCircleStatus => STATUS_CIRCLE[status];

export const getAttendeeStatusTone = (
  status: AttendeeStatusGroup,
): StatusBadgeTone => STATUS_TONE[status];

export const getAttendeeStatusLabelKey = (
  status: AttendeeStatusGroup,
): AttendeeStatusLabelKey => STATUS_LABEL_KEY[status];
