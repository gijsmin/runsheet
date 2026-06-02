import { toSdkOptions } from "./config";
import type { BillingStripeSdkGetter } from "./sdk";
import type {
  BillingStripeRequestOptions,
  CreateBillingStripePortalSessionInput,
} from "./types";

export const createStripePortalClient = (getSdk: BillingStripeSdkGetter) => ({
  createPortalSession: async (
    input: CreateBillingStripePortalSessionInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> => {
    const session = await getSdk().billingPortal.sessions.create(
      {
        customer: input.customerId,
        return_url: input.returnUrl,
      },
      toSdkOptions(options),
    );
    return { url: session.url };
  },
});
