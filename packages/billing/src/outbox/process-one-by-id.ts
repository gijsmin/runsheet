import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { logger as defaultLogger, type Logger } from "@runsheet/observability";
import { processOutboxRow } from "./process-row";
import {
  type BillingActionOutboxWorkerContext,
  DEFAULT_LEASE_SECONDS,
  DEFAULT_MAX_ATTEMPTS,
  type ProcessOutcome,
} from "./shared";

export type ProcessBillingOutboxRowByIdArgs = {
  outboxId: string;
  workerId?: string;
  now?: Date;
  leaseSeconds?: number;
  maxAttempts?: number;
  logger?: Logger;
};

/**
 * Processes a single billing action outbox row by id — the worker side of the
 * `billing.action.requested.v1` trigger. Claims the row (`FOR UPDATE SKIP
 * LOCKED`) and, when claimable, runs the existing `processOutboxRow` (identical
 * Stripe dispatch + retry/backoff/idempotency semantics as the poller). Returns
 * `"skipped"` when the row is already processed, missing, or not due. A fresh
 * `processing` lock throws so Pub/Sub keeps redelivering until the lease can be
 * reclaimed.
 *
 * `processOutboxRow` settles the row internally; an unexpected settle/DB error
 * propagates (not swallowed) so the caller can surface it. The row stays
 * `processing` until a later redelivery reclaims the expired lease by id.
 */
export const processBillingOutboxRowById = async (
  ctx: BillingActionOutboxWorkerContext,
  args: ProcessBillingOutboxRowByIdArgs,
): Promise<ProcessOutcome | "skipped"> => {
  const now = args.now ?? new Date();
  const workerId =
    args.workerId ?? `${hostname()}-${process.pid}-${randomUUID()}`;
  const log = args.logger ?? defaultLogger;
  const maxAttempts = args.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const leaseSeconds = args.leaseSeconds ?? DEFAULT_LEASE_SECONDS;
  const staleProcessingCutoff = new Date(now.getTime() - leaseSeconds * 1000);

  const claimed = await ctx.db.transaction(async ({ repos }) =>
    repos.billingActionOutbox.claimById(workerId, args.outboxId, now, {
      staleProcessingCutoff,
    }),
  );

  if (!claimed) {
    const existing = await ctx.repos.billingActionOutbox.findById(
      args.outboxId,
    );
    if (existing?.status === "processing") {
      log.debug({
        msg: "billing.outbox.trigger_locked",
        outbox_id: args.outboxId,
        worker_id: workerId,
        locked_by: existing.lockedBy,
        locked_at: existing.lockedAt,
        stale_processing_cutoff: staleProcessingCutoff,
      });
      throw new Error("Billing action outbox row is still locked");
    }
    log.debug({
      msg: "billing.outbox.trigger_skipped",
      outbox_id: args.outboxId,
      worker_id: workerId,
      reason: "not_claimable",
    });
    return "skipped";
  }

  return processOutboxRow(ctx, claimed, { log, maxAttempts, now });
};
