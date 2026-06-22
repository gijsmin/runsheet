import type { CheckIn } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";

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
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.checkIns.listActiveByAttendeeIds({
      attendeeIds: keys,
    });
    const byAttendeeId = new Map<string, CheckIn[]>();
    for (const row of rows) {
      const list = byAttendeeId.get(row.attendeeId);
      if (list) list.push(row);
      else byAttendeeId.set(row.attendeeId, [row]);
    }
    return keys.map((id) => byAttendeeId.get(id) ?? []);
  });
