import type { Logger } from "@runsheet/observability";
import { logOutboxExhausted } from "./logging";
import {
  computeBillingOutboxNextRetryAt,
  isBillingOutboxExhausted,
} from "./retry";
import type { BillingActionOutboxWorkerContext } from "./shared";

export const reclaimStaleProcessingRows = async (
  ctx: BillingActionOutboxWorkerContext,
  args: {
    batchSize: number;
    leaseSeconds: number;
    log: Logger;
    maxAttempts: number;
    now: Date;
  },
): Promise<number> => {
  const cutoff = new Date(args.now.getTime() - args.leaseSeconds * 1000);
  return ctx.db.transaction(async ({ repos }) => {
    const stale = await repos.billingActionOutbox.listStaleProcessingForUpdate(
      cutoff,
      args.batchSize,
    );
    for (const row of stale) {
      const attempts = row.attempts + 1;
      const lastErrorRedacted =
        row.lastErrorRedacted ?? "Billing outbox row was reclaimed";
      if (isBillingOutboxExhausted(attempts, args.maxAttempts)) {
        await repos.billingActionOutbox.markExhausted({
          id: row.id,
          attempts,
          lastErrorRedacted,
          updatedAt: args.now,
        });
        logOutboxExhausted(args.log, row, lastErrorRedacted, attempts);
      } else {
        await repos.billingActionOutbox.markFailed({
          id: row.id,
          attempts,
          nextRetryAt: computeBillingOutboxNextRetryAt(attempts, args.now),
          lastErrorRedacted,
          updatedAt: args.now,
        });
      }
      args.log.warn({
        outbox_id: row.id,
        workspace_id: row.workspaceId,
        action_type: row.actionType,
        attempts,
        msg: "billing.outbox.reclaimed",
      });
    }
    return stale.length;
  });
};
