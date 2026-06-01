import type { BillingActionOutbox } from "@runsheet/database";
import type { PubSubPublisher } from "@runsheet/pubsub";
import { publishBillingActionRequested } from "@/modules/billing/helpers/publish-billing-action-requested";
import type { EnqueueEmailResult } from "@/modules/email/outbox/outbox.types";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";

/**
 * An outbox row created inside the Stripe-webhook transaction whose Pub/Sub
 * trigger must be published AFTER the transaction commits (there is no poller
 * fallback). Collected during dispatch and flushed only on a committed
 * `processed` outcome.
 */
export type DeferredOutboxPublish =
  | { kind: "email"; workspaceId: string; outboxId: string }
  | { kind: "billing"; workspaceId: string; outboxId: string };

/** Records a billing action outbox row created during the webhook tx. */
export const collectBillingActionTrigger = (
  deferred: DeferredOutboxPublish[],
  row: BillingActionOutbox,
): void => {
  deferred.push({
    kind: "billing",
    workspaceId: row.workspaceId,
    outboxId: row.id,
  });
};

/** Records an owner billing email outbox row, only when it was actually queued. */
export const collectEmailTrigger = (
  deferred: DeferredOutboxPublish[],
  workspaceId: string,
  result: EnqueueEmailResult | null,
): void => {
  if (result?.status === "queued") {
    deferred.push({ kind: "email", workspaceId, outboxId: result.id });
  }
};

/**
 * Publishes the collected outbox triggers after the webhook transaction commits.
 * Best-effort per row — the producer helpers catch + log their own publish
 * failures (there is no poller fallback, so a failure here means the committed
 * row needs manual recovery; see docs/pubsub-migration.md). Never throws back
 * into the webhook response. Call only once the webhook tx is `processed`.
 */
export const publishDeferredOutboxTriggers = async (
  pubsub: PubSubPublisher,
  deferred: readonly DeferredOutboxPublish[],
  options: { correlationId?: string },
): Promise<void> => {
  for (const item of deferred) {
    if (item.kind === "email") {
      await publishEmailSendRequested(pubsub, {
        outboxId: item.outboxId,
        workspaceId: item.workspaceId,
        ...(options.correlationId
          ? { correlationId: options.correlationId }
          : {}),
      });
    } else {
      await publishBillingActionRequested(pubsub, {
        workspaceId: item.workspaceId,
        outboxId: item.outboxId,
        ...(options.correlationId
          ? { correlationId: options.correlationId }
          : {}),
      });
    }
  }
};
