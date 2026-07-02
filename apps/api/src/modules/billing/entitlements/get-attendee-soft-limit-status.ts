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
 * Attendee soft-limit placeholder. Aggregate attendee usage is counted in the
 * workspace billing read model; no direct soft-limit caller consumes this yet.
 * @public
 */
export const getAttendeeSoftLimitStatus = async (
  _repos: Repositories,
  _eventId: string,
): Promise<AttendeeSoftLimitStatus> => ({ ok: true });
