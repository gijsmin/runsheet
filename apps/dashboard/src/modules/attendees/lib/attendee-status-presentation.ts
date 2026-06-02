import type { AttendeeStatus as StatusCircleStatus } from "@runsheet/ui/components/data-display/status-circle";
import type { DataTableGroupTone } from "@runsheet/ui/data-table";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/** Maps the stored `AttendeeStatus` to the StatusCircle's lifecycle slice. */
const STATUS_CIRCLE: Record<AttendeeStatusGroup, StatusCircleStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  DECLINED: "declined",
};

/** Status-tinted group-header accent per rendered status. */
const STATUS_TONE: Record<AttendeeStatusGroup, DataTableGroupTone> = {
  PENDING: "warning",
  APPROVED: "success",
  DECLINED: "danger",
};

/** i18n key per rendered status; copy stays out of `@runsheet/ui`. */
export const ATTENDEE_STATUS_LABEL_KEY = {
  PENDING: "attendees.status.pending",
  APPROVED: "attendees.status.approved",
  DECLINED: "attendees.status.declined",
} as const;

export const getAttendeeStatusTone = (
  status: AttendeeStatusGroup,
): DataTableGroupTone => STATUS_TONE[status];

export const getAttendeeStatusCircleStatus = (
  status: AttendeeStatusGroup,
): StatusCircleStatus => STATUS_CIRCLE[status];
