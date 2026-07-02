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

export const isRenderedStatus = (
  status: string,
): status is AttendeeStatusGroup =>
  (ATTENDEE_STATUS_GROUP_ORDER as readonly string[]).includes(status);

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
