import type { Repositories } from "@runsheet/database";
import type { LimitViolation } from "./limit-usage";

export type PublishEventLimitCheck =
  | { ok: true; violations: [] }
  | { ok: false; reason: "limit"; violations: LimitViolation[] };

/** Returns the future per-event publish-limit result; no countable per-event resources exist in 0022. */
export const canPublishEvent = async (
  _repos: Repositories,
  _eventId: string,
): Promise<PublishEventLimitCheck> => ({ ok: true, violations: [] });
