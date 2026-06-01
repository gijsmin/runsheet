import type { BillingActionOutbox } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import { redactStripeError } from "../redact-stripe-error";
import { dispatchOutboxAction } from "./dispatch";
import { logOutboxExhausted, logOutboxLeaseLost } from "./logging";
import {
  computeBillingOutboxNextRetryAt,
  isBillingOutboxExhausted,
} from "./retry";
import type {
  BillingActionOutboxWorkerContext,
  ProcessOutcome,
} from "./shared";

export const processOutboxRow = async (
  ctx: BillingActionOutboxWorkerContext,
  row: BillingActionOutbox,
  args: {
    log: Logger;
    maxAttempts: number;
    now: Date;
  },
): Promise<ProcessOutcome> => {
  try {
    const result = await dispatchOutboxAction(ctx, row, args.log);
    const held = await ctx.db.transaction(async ({ repos }) =>
      repos.billingActionOutbox.markProcessed({
        id: row.id,
        processedAt: args.now,
        expectedLockedBy: row.lockedBy,
      }),
    );
    if (!held) {
      logOutboxLeaseLost(args.log, row);
      return "processed";
    }
    args.log.info({
      outbox_id: row.id,
      workspace_id: row.workspaceId,
      action_type: row.actionType,
      no_op_reason: result.noOpReason ?? null,
      msg: "billing.outbox.processed",
    });
    return "processed";
  } catch (err) {
    const attempts = row.attempts + 1;
    const lastErrorRedacted = redactStripeError(
      err,
      "Billing outbox processing failed",
    );
    if (isBillingOutboxExhausted(attempts, args.maxAttempts)) {
      const held = await ctx.db.transaction(async ({ repos }) =>
        repos.billingActionOutbox.markExhausted({
          id: row.id,
          attempts,
          lastErrorRedacted,
          updatedAt: args.now,
          expectedLockedBy: row.lockedBy,
        }),
      );
      if (!held) {
        logOutboxLeaseLost(args.log, row);
        return "exhausted";
      }
      logOutboxExhausted(args.log, row, lastErrorRedacted, attempts);
      return "exhausted";
    }

    const held = await ctx.db.transaction(async ({ repos }) =>
      repos.billingActionOutbox.markFailed({
        id: row.id,
        attempts,
        nextRetryAt: computeBillingOutboxNextRetryAt(attempts, args.now),
        lastErrorRedacted,
        updatedAt: args.now,
        expectedLockedBy: row.lockedBy,
      }),
    );
    if (!held) {
      logOutboxLeaseLost(args.log, row);
      return "failed";
    }
    args.log.warn({
      outbox_id: row.id,
      workspace_id: row.workspaceId,
      action_type: row.actionType,
      attempts,
      error_message_redacted: lastErrorRedacted,
      msg: "billing.outbox.failed",
    });
    return "failed";
  }
};
