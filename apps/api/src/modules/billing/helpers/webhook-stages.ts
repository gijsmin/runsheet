import { redactStripeError } from "@runsheet/billing";
import { logger } from "@runsheet/observability";
import type { StripeWebhookDispatchContext } from "../webhook/context";

type StripeWebhookStageError = Error & {
  webhookStage?: string;
};

export const withWebhookStage = <T>(
  stage: string,
  fn: () => T,
): T extends Promise<unknown> ? T : T => {
  try {
    const result = fn();
    if (result instanceof Promise) {
      return result.catch((err) => {
        throw createWebhookStageError(stage, err);
      }) as T extends Promise<unknown> ? T : T;
    }
    return result as T extends Promise<unknown> ? T : T;
  } catch (err) {
    throw createWebhookStageError(stage, err);
  }
};

const createWebhookStageError = (
  stage: string,
  err: unknown,
): StripeWebhookStageError => {
  const message =
    err instanceof Error && err.message
      ? `${stage}: ${err.message}`
      : `${stage}: Stripe webhook handler failed`;
  const wrapped = new Error(message) as StripeWebhookStageError;
  wrapped.name = err instanceof Error && err.name ? err.name : "Error";
  wrapped.webhookStage = stage;
  return wrapped;
};

export const trySummaryWebhookStage = async <T>(
  ctx: StripeWebhookDispatchContext,
  stage: string,
  fn: () => Promise<T> | T,
): Promise<T | undefined> => {
  try {
    return await withWebhookStage(stage, fn);
  } catch (err) {
    logger.warn({
      event: "billing.webhook_summary_update_failed",
      handler: ctx.event.type,
      event_type: ctx.event.type,
      stripe_event_id_hash: ctx.eventIdHash,
      failure_stage: stage,
      error_message_redacted: redactStripeError(
        err,
        "Billing summary webhook update failed",
      ),
      msg: "billing.webhook_summary_update_failed",
    });
    return undefined;
  }
};
