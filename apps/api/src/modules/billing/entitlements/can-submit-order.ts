import type { Repositories } from "@runsheet/database";
import type { LimitCheckResult } from "./can-create-active-event";

/**
 * Placeholder for future partner-order enforcement; partner orders are not
 * implemented in 0022. Retained ahead of the feature that will consume it.
 * @public
 */
export const canSubmitOrder = async (
  _repos: Repositories,
  _eventId: string,
): Promise<LimitCheckResult> => ({ ok: true });
