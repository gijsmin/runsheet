import type { BillingStripeSdkGetter } from "./sdk";
import type { BillingStripeConfig } from "./types";
import { BillingStripeConfigurationError } from "./config";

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
