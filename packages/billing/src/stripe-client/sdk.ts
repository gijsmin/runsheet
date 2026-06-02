import Stripe from "stripe";
import type { BillingStripeConfig } from "./types";
import {
  BillingStripeConfigurationError,
  STRIPE_API_VERSION,
  STRIPE_MAX_NETWORK_RETRIES,
  STRIPE_REQUEST_TIMEOUT_MS,
} from "./config";

export type BillingStripeSdkGetter = () => Stripe;

export const createBillingStripeSdkGetter = (
  config: BillingStripeConfig,
): BillingStripeSdkGetter => {
  let sdk: Stripe | null = null;

  return () => {
    if (!config.secretKey) {
      throw new BillingStripeConfigurationError("STRIPE_SECRET_KEY");
    }
    sdk ??= new Stripe(config.secretKey, {
      apiVersion: STRIPE_API_VERSION,
      timeout: STRIPE_REQUEST_TIMEOUT_MS,
      maxNetworkRetries: STRIPE_MAX_NETWORK_RETRIES,
      appInfo: {
        name: "runsheet-api",
      },
    });
    return sdk;
  };
};
