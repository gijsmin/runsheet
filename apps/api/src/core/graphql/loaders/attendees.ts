import type {
  AssignedItem,
  Attendee,
  AttendeeCustomFieldValue,
  AttendeeRemark,
  RelatedAttendee,
} from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import {
  createCountByIdLoader,
  createGroupedLoader,
  createNullableByIdLoader,
} from "./utils";

/** Batches attendee lookups by id; missing keys resolve to null. */
export const createAttendeeByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Attendee | null> =>
  createNullableByIdLoader((ids) => deps.repos.attendees.findByIds({ ids }));

/** Batches an attendee's custom-field value rows. */
export const createAttendeeCustomFieldValuesByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, AttendeeCustomFieldValue[]> =>
  createGroupedLoader(
    (attendeeIds) =>
      deps.repos.attendeeCustomFieldValues.listByAttendeeIds({ attendeeIds }),
    (row) => row.attendeeId,
  );

/** Batches an attendee's non-deleted notes. */
export const createAttendeeRemarksByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, AttendeeRemark[]> =>
  createGroupedLoader(
    (attendeeIds) =>
      deps.repos.attendeeRemarks.listByAttendeeIds({ attendeeIds }),
    (row) => row.attendeeId,
  );

/** Batches an attendee's related-attendee rows. */
export const createRelatedAttendeesByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, RelatedAttendee[]> =>
  createGroupedLoader(
    (attendeeIds) =>
      deps.repos.relatedAttendees.listByAttendeeIds({ attendeeIds }),
    (row) => row.attendeeId,
  );

/** Batches non-deleted attendee counts by guestlist id; missing keys resolve to 0. */
export const createAttendeeCountByGuestlistIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, number> =>
  createCountByIdLoader(
    (guestlistIds) =>
      deps.repos.attendees.countActiveByGuestlistIds({ guestlistIds }),
    (row) => row.guestlistId,
  );

/** Batches non-deleted attendee counts by event id; missing keys resolve to 0. */
export const createAttendeeCountByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, number> =>
  createCountByIdLoader(
    (eventIds) => deps.repos.attendees.countActiveByEventIds({ eventIds }),
    (row) => row.eventId,
  );

/**
 * Batches an attendee's non-deleted assigned-item rows across ALL lifecycle
 * statuses (pending/approved/declined/revoked). The authorized dashboard owns
 * status visibility — it hides revoked from the default view and surfaces it
 * only under the explicit Revoked filter. Soft-deleted rows are excluded.
 */
export const createAssignedItemsByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, AssignedItem[]> =>
  createGroupedLoader(
    (attendeeIds) =>
      deps.repos.assignedItems.listByAttendeeIds({ attendeeIds }),
    // listByAttendeeIds returns scope='attendee' rows only, so attendee_id is
    // always set; "" can never match a requested key.
    (row) => row.attendeeId ?? "",
  );
