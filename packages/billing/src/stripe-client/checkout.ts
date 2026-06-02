import { toSdkOptions } from "./config";
import type { BillingStripeSdkGetter } from "./sdk";
import type {
  BillingStripeRequestOptions,
  CreateBillingStripeCheckoutSessionInput,
} from "./types";

export const createStripeCheckoutClient = (getSdk: BillingStripeSdkGetter) => ({
  createCheckoutSession: async (
    input: CreateBillingStripeCheckoutSessionInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ url: string }> => {
    const session = await getSdk().checkout.sessions.create(
      {
        mode: "subscription",
        customer: input.customerId,
        line_items: [{ price: input.priceId, quantity: 1 }],
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        metadata: input.metadata,
        client_reference_id: input.workspaceId,
      },
      toSdkOptions(options),
    );
    if (!session.url) {
      throw new Error("Stripe Checkout Session did not include a URL");
    }
    return { url: session.url };
  },
});
