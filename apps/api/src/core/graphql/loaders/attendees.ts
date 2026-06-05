import type {
  AssignedItem,
  Attendee,
  AttendeeCustomFieldValue,
  AttendeeRemark,
  RelatedAttendee,
} from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createNullableByIdLoader, groupBy } from "./utils";

/** Batches attendee lookups by id; missing keys resolve to null. */
export const createAttendeeByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Attendee | null> =>
  createNullableByIdLoader((ids) => deps.repos.attendees.findByIds({ ids }));

/** Batches an attendee's custom-field value rows. */
export const createAttendeeCustomFieldValuesByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, AttendeeCustomFieldValue[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.attendeeCustomFieldValues.listByAttendeeIds({
      attendeeIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.attendeeId);
    return keys.map((id) => grouped.get(id) ?? []);
  });

/** Batches an attendee's non-deleted notes. */
export const createAttendeeRemarksByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, AttendeeRemark[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.attendeeRemarks.listByAttendeeIds({
      attendeeIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.attendeeId);
    return keys.map((id) => grouped.get(id) ?? []);
  });

/** Batches an attendee's related-attendee rows. */
export const createRelatedAttendeesByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, RelatedAttendee[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.relatedAttendees.listByAttendeeIds({
      attendeeIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.attendeeId);
    return keys.map((id) => grouped.get(id) ?? []);
  });

/** Batches non-deleted attendee counts by guestlist id; missing keys resolve to 0. */
export const createAttendeeCountByGuestlistIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, number> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.attendees.countActiveByGuestlistIds({
      guestlistIds: keys,
    });
    const byGuestlistId = new Map(
      rows.map((row) => [row.guestlistId, row.count]),
    );
    return keys.map((id) => byGuestlistId.get(id) ?? 0);
  });

/**
 * Batches an attendee's non-deleted assigned-item rows across ALL lifecycle
 * statuses (pending/approved/declined/revoked). The authorized dashboard owns
 * status visibility — it hides revoked from the default view and surfaces it
 * only under the explicit Revoked filter. Soft-deleted rows are excluded.
 */
export const createAssignedItemsByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, AssignedItem[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.assignedItems.listByAttendeeIds({
      attendeeIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.attendeeId);
    return keys.map((id) => grouped.get(id) ?? []);
  });
