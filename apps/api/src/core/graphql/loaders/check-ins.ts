import type { CheckIn } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";

/**
 * Batches each attendee's active (not-undone) check-in; missing keys resolve to
 * null. At most one active row per attendee is guaranteed by the partial unique
 * index, so the first row per attendee is the active one. Gated by `checkin.view`
 * at the field-resolver layer.
 */
export const createActiveCheckInByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, CheckIn | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.checkIns.listActiveByAttendeeIds({
      attendeeIds: keys,
    });
    const byAttendeeId = new Map<string, CheckIn>();
    for (const row of rows) {
      if (!byAttendeeId.has(row.attendeeId))
        byAttendeeId.set(row.attendeeId, row);
    }
    return keys.map((id) => byAttendeeId.get(id) ?? null);
  });

/**
 * Batches each attendee's active (not-undone) check-ins — 0..n per attendee, one
 * per checked-in date, most-recent first. Backs the `Attendee.checkIns` field;
 * gated by `checkin.view` at the field-resolver layer.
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
