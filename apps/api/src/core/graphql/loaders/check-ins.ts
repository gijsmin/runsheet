import type { CheckIn } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader } from "./utils";

/**
 * Batches each attendee's active (not-undone) check-ins — 0..n per attendee (one
 * per checked-in event date; the partial unique indexes cap it at one active row
 * per (attendee, date) plus one date-less row), most-recent first. Backs both the
 * `Attendee.checkIns` field and the singular `Attendee.activeCheckIn` (which takes
 * the first/most-recent row). Gated by `checkin.view` at the field-resolver layer.
 */
export const createActiveCheckInsByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, CheckIn[]> =>
  createGroupedLoader(
    (attendeeIds) =>
      deps.repos.checkIns.listActiveByAttendeeIds({ attendeeIds }),
    (row) => row.attendeeId,
  );
