import type { Repositories } from "@runsheet/database";
import type { LimitViolation } from "./limit-usage";

export type PublishEventLimitCheck =
  | { ok: true; violations: [] }
  | { ok: false; reason: "limit"; violations: LimitViolation[] };

/** Publish-limit placeholder until the publish-event mutation exists. */
export const canPublishEvent = async (
  _repos: Repositories,
  _eventId: string,
): Promise<PublishEventLimitCheck> => ({ ok: true, violations: [] });
