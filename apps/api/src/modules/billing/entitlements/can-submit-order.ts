import type { Repositories } from "@runsheet/database";
import type { LimitCheckResult } from "./can-create-active-event";

/**
 * Partner-order enforcement placeholder. Kept for the planned order mutation
 * call site so the entitlement surface remains stable.
 * @public
 */
export const canSubmitOrder = async (
  _repos: Repositories,
  _eventId: string,
): Promise<LimitCheckResult> => ({ ok: true });
