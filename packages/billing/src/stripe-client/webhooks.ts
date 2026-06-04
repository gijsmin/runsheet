import { BillingStripeConfigurationError } from "./config";
import type { BillingStripeSdkGetter } from "./sdk";
import type { BillingStripeConfig } from "./types";

export const createStripeWebhookClient = ({
  config,
  getSdk,
}: {
  config: BillingStripeConfig;
  getSdk: BillingStripeSdkGetter;
}) => ({
  constructWebhookEvent: (rawBody: Buffer, signature: string) => {
    if (!config.webhookSecret) {
      throw new BillingStripeConfigurationError("STRIPE_WEBHOOK_SECRET");
    }
    return getSdk().webhooks.constructEvent(
      rawBody,
      signature,
      config.webhookSecret,
    );
  },
});
