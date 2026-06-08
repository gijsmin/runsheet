import type { AttendeeGroupCount } from "@/modules/attendees/api/use-attendees-list";

/**
 * Lifecycle statuses the attendee list renders, in deterministic group order
 * (spec 0029 §UI Notes: `pending → approved → declined`). Stored values are the
 * GraphQL `AttendeeStatus` enum (uppercase); the design's `issued`/`checked-in`
 * groups are never rendered by this slice.
 */
export const ATTENDEE_STATUS_GROUP_ORDER = [
  "PENDING",
  "APPROVED",
  "DECLINED",
] as const;

export type AttendeeStatusGroup = (typeof ATTENDEE_STATUS_GROUP_ORDER)[number];

/** A status section with the server facet count to render in its header. */
export type AttendeeStatusGroupCount = {
  status: AttendeeStatusGroup;
  count: number;
};

export const isRenderedStatus = (
  status: string,
): status is AttendeeStatusGroup =>
  (ATTENDEE_STATUS_GROUP_ORDER as readonly string[]).includes(status);

/**
 * Projects the connection's `groupCounts` onto the fixed status order, filling
 * any missing status with `0`. `groupCounts` are server facet counts for the
 * active non-status filter state; a status MAY be absent (zero-count omitted
 * server-side) yet its section must still render with `0`. The rows connection —
 * not these counts — remains the source of truth for which rows render, so a
 * status with a positive count but no loaded rows is expected and handled by the
 * DataTable grouping config (`showEmptyGroups`).
 */
export const fillAttendeeStatusGroupCounts = (
  groupCounts: readonly AttendeeGroupCount[],
): AttendeeStatusGroupCount[] => {
  const byStatus = new Map<AttendeeStatusGroup, number>();
  for (const entry of groupCounts) {
    if (isRenderedStatus(entry.status)) {
      byStatus.set(entry.status, entry.count);
    }
  }
  return ATTENDEE_STATUS_GROUP_ORDER.map((status) => ({
    status,
    count: byStatus.get(status) ?? 0,
  }));
};

/** Looks up a single status's facet count, defaulting to `0` when absent. */
export const getAttendeeStatusGroupCount = (
  groupCounts: readonly AttendeeGroupCount[],
  status: AttendeeStatusGroup,
): number => {
  for (const entry of groupCounts) {
    if (entry.status === status) return entry.count;
  }
  return 0;
};
