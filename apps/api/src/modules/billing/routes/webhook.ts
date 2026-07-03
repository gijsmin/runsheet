import { logger } from "@runsheet/observability";
import { z } from "@runsheet/validation";
import type { FastifyPluginAsync } from "fastify";
import type Stripe from "stripe";
import type { AppContext } from "@/app/app-context";
import { responseSchemas } from "@/core/http/schemas";
import { hashStripeEventId } from "../webhook/dispatch";
import { processStripeWebhookEvent } from "../webhook/process";

export type RegisterStripeWebhookRouteOptions = {
  appContext: AppContext;
};

// Stripe only reads the `received` flag; the status code carries the retry
// signal. No request `body` schema: the raw payload is preserved for signature
// verification (a JSON body schema would parse/mutate it and break the check).
const webhookResponseSchema = z.object({ received: z.boolean() }).strict();

/** Registers the unauthenticated Stripe webhook endpoint. */
export const registerStripeWebhookRoute: FastifyPluginAsync<
  RegisterStripeWebhookRouteOptions
> = async (app, { appContext }) => {
  app.removeContentTypeParser("application/json");
  app.addContentTypeParser(
    "application/json",
    { parseAs: "buffer" },
    (_request, body, done) => {
      done(null, body);
    },
  );

  app.post(
    "/webhooks/stripe",
    {
      schema: {
        response: responseSchemas({
          200: webhookResponseSchema,
          400: webhookResponseSchema,
          500: webhookResponseSchema,
        }),
      },
    },
    async (request, reply) => {
      const signature = readStripeSignature(
        request.headers["stripe-signature"],
      );
      const rawBody = readRawBody(request.body);
      if (!signature || !rawBody) {
        logger.warn({
          event: "billing.webhook_rejected",
          reason: "missing_signature_or_body",
          ok: false,
          msg: "billing.webhook_rejected",
        });
        return reply.code(400).send({ received: false });
      }

      let event: Stripe.Event;
      try {
        event = appContext.billingStripe.constructWebhookEvent(
          rawBody,
          signature,
        );
      } catch {
        logger.warn({
          event: "billing.webhook_rejected",
          reason: "invalid_signature",
          ok: false,
          msg: "billing.webhook_rejected",
        });
        return reply.code(400).send({ received: false });
      }

      logger.info({
        event: "billing.webhook_received",
        event_type: event.type,
        stripe_event_id_hash: hashStripeEventId(event.id),
        ok: true,
        msg: "billing.webhook_received",
      });

      const outcome = await processStripeWebhookEvent(appContext, event);
      if (outcome.status === "retry_later" || outcome.status === "failed") {
        return reply.code(500).send({ received: false });
      }

      return reply.send({ received: true });
    },
  );
};

const readStripeSignature = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim().length > 0) return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return null;
};

const readRawBody = (value: unknown): Buffer | null => {
  if (Buffer.isBuffer(value)) return value;
  if (typeof value === "string") return Buffer.from(value);
  return null;
};
