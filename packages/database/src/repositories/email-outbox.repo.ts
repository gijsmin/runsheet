import type { DbClient } from "../types";
import { createEmailOutboxClaimRepository } from "./email-outbox.claim";
import { createEmailOutboxEnqueueRepository } from "./email-outbox.enqueue";
import { createEmailOutboxMaintenanceRepository } from "./email-outbox.maintenance";
import { createEmailOutboxReadRepository } from "./email-outbox.read";
import { createEmailOutboxSettleRepository } from "./email-outbox.settle";

export type {
  ClaimByIdOptions,
  ClaimResult,
  InsertQueuedInput,
  InsertQueuedResult,
  MarkFailedInput,
  MarkSentInput,
  ScheduleRetryInput,
} from "./email-outbox.types";

export type EmailOutboxRepository = ReturnType<
  typeof createEmailOutboxRepository
>;

/**
 * Repository for the `email_outbox` table. Mutators are intended to run inside
 * a `db.transaction(...)` callback. The two-phase claim relies on `FOR UPDATE
 * SKIP LOCKED` to coordinate multiple workers safely.
 */
export const createEmailOutboxRepository = (db: DbClient) => ({
  ...createEmailOutboxEnqueueRepository(db),
  ...createEmailOutboxClaimRepository(db),
  ...createEmailOutboxSettleRepository(db),
  ...createEmailOutboxMaintenanceRepository(db),
  ...createEmailOutboxReadRepository(db),
});
