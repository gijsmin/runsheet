import type { Repositories } from "@runsheet/database";

/** @public */
export type AttendeeSoftLimitStatus =
  | { ok: true }
  | {
      ok: false;
      reason: "soft_limit";
      resource: "attendees_per_event";
      current: number;
      limit: number;
    };

/**
 * Placeholder for future attendee soft-limit checks; attendees are not
 * implemented in 0022. Retained ahead of the feature that will consume it.
 * @public
 */
export const getAttendeeSoftLimitStatus = async (
  _repos: Repositories,
  _eventId: string,
): Promise<AttendeeSoftLimitStatus> => ({ ok: true });
