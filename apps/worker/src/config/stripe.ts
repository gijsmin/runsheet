import {
  type ConfigContext,
  type InferFields,
  stripeSecretField,
  validateStripeSecretKeyFormat,
} from "@runsheet/config";

export const stripeFields = {
  ...stripeSecretField,
};

/** Worker Stripe client config. */
export function buildStripe(
  env: InferFields<typeof stripeFields>,
  ctx: ConfigContext,
) {
  validateStripeSecretKeyFormat(env.STRIPE_SECRET_KEY, ctx);
  return {
    stripe: {
      // The worker only makes subscription/customer Stripe calls; it never
      // verifies webhooks or resolves price IDs, so those BillingStripeConfig
      // fields are intentionally null here.
      secretKey: env.STRIPE_SECRET_KEY ?? null,
      webhookSecret: null,
      priceIds: {
        pro: { monthly: null, yearly: null },
        scale: { monthly: null, yearly: null },
      },
    },
  };
}
