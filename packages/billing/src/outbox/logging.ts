import type { BillingActionOutbox } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";

export const logOutboxExhausted = (
  log: Logger,
  row: BillingActionOutbox,
  lastErrorRedacted: string,
  attempts: number,
): void => {
  log.error({
    outbox_id: row.id,
    workspace_id: row.workspaceId,
    action_type: row.actionType,
    attempts,
    error_message_redacted: lastErrorRedacted,
    msg: "billing.outbox.exhausted",
  });
};

export const logOutboxLeaseLost = (
  log: Logger,
  row: BillingActionOutbox,
): void => {
  log.warn({
    outbox_id: row.id,
    workspace_id: row.workspaceId,
    action_type: row.actionType,
    msg: "billing.outbox.lease_lost",
  });
};
