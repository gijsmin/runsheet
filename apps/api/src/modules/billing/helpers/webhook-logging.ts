import { logger } from "@runsheet/observability";
import type { StripeWebhookDispatchContext } from "../webhook/context";

export const logWebhookHandlerStarted = (
  ctx: StripeWebhookDispatchContext,
  details: Record<string, unknown> = {},
): void => {
  logger.info({
    event: "billing.webhook_handler_started",
    handler: ctx.event.type,
    event_type: ctx.event.type,
    stripe_event_id_hash: ctx.eventIdHash,
    ...details,
    msg: "billing.webhook_handler_started",
  });
};

export const logWebhookHandlerCompleted = (
  ctx: StripeWebhookDispatchContext,
  details: Record<string, unknown> = {},
): void => {
  logger.info({
    event: "billing.webhook_handler_completed",
    handler: ctx.event.type,
    event_type: ctx.event.type,
    stripe_event_id_hash: ctx.eventIdHash,
    ...details,
    msg: "billing.webhook_handler_completed",
  });
};
