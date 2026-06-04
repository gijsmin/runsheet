import { createStripeCheckoutClient } from "./stripe-client/checkout";
import { createStripeCustomerClient } from "./stripe-client/customers";
import { createStripeInvoiceClient } from "./stripe-client/invoices";
import { createStripePortalClient } from "./stripe-client/portal";
import { createBillingStripeSdkGetter } from "./stripe-client/sdk";
import { createStripeSubscriptionClient } from "./stripe-client/subscriptions";
import type {
  BillingStripeClient,
  BillingStripeConfig,
} from "./stripe-client/types";
import { createStripeWebhookClient } from "./stripe-client/webhooks";

export {
  BillingStripeConfigurationError,
  isBillingStripeConfigurationError,
  resolveStripePriceId,
  STRIPE_API_VERSION,
  STRIPE_MAX_NETWORK_RETRIES,
  STRIPE_REQUEST_TIMEOUT_MS,
} from "./stripe-client/config";
export type {
  BillingStripeClient,
  BillingStripeConfig,
  BillingStripeInvoice,
  BillingStripePriceConfig,
  BillingStripeRequestOptions,
  BillingStripeRetrieveOptions,
  CreateBillingStripeCheckoutSessionInput,
  CreateBillingStripeCustomerInput,
  CreateBillingStripePortalSessionInput,
  CreateStripeSubscriptionScheduleInput,
  ListBillingStripeInvoicesInput,
  SetStripeSubscriptionCancelAtPeriodEndInput,
  UpdateStripeSubscriptionPriceInput,
  UpdateStripeSubscriptionScheduleInput,
} from "./stripe-client/types";

export const createBillingStripeClient = (
  config: BillingStripeConfig,
): BillingStripeClient => {
  const getSdk = createBillingStripeSdkGetter(config);
  return {
    ...createStripeWebhookClient({ config, getSdk }),
    ...createStripeCustomerClient(getSdk),
    ...createStripeSubscriptionClient(getSdk),
    ...createStripeCheckoutClient(getSdk),
    ...createStripePortalClient(getSdk),
    ...createStripeInvoiceClient(getSdk),
  };
};
