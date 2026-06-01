import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
  requireAllInProduction,
  stripeSecretField,
  validateStripeSecretKeyFormat,
} from "@runsheet/config";

export const stripeFields = {
  ...stripeSecretField,
  STRIPE_WEBHOOK_SECRET: optionalNonEmptyString,
  STRIPE_PRICE_PRO_MONTHLY: optionalNonEmptyString,
  STRIPE_PRICE_PRO_YEARLY: optionalNonEmptyString,
  STRIPE_PRICE_SCALE_MONTHLY: optionalNonEmptyString,
  STRIPE_PRICE_SCALE_YEARLY: optionalNonEmptyString,
};

type StripeEnv = InferFields<typeof stripeFields>;

/** Stripe Billing config: request-time API key, webhook secret, and price IDs. */
export function buildStripe(env: StripeEnv, ctx: ConfigContext) {
  validateStripeSecretKeyFormat(env.STRIPE_SECRET_KEY, ctx);
  requireAllInProduction(
    ctx,
    [
      ["STRIPE_SECRET_KEY", env.STRIPE_SECRET_KEY],
      ["STRIPE_WEBHOOK_SECRET", env.STRIPE_WEBHOOK_SECRET],
      ["STRIPE_PRICE_PRO_MONTHLY", env.STRIPE_PRICE_PRO_MONTHLY],
      ["STRIPE_PRICE_PRO_YEARLY", env.STRIPE_PRICE_PRO_YEARLY],
      ["STRIPE_PRICE_SCALE_MONTHLY", env.STRIPE_PRICE_SCALE_MONTHLY],
      ["STRIPE_PRICE_SCALE_YEARLY", env.STRIPE_PRICE_SCALE_YEARLY],
    ],
    (key) => `${key} must be set to enable Stripe Billing in production`,
  );
  return {
    stripe: {
      secretKey: env.STRIPE_SECRET_KEY ?? null,
      webhookSecret: env.STRIPE_WEBHOOK_SECRET ?? null,
      priceIds: {
        pro: {
          monthly: env.STRIPE_PRICE_PRO_MONTHLY ?? null,
          yearly: env.STRIPE_PRICE_PRO_YEARLY ?? null,
        },
        scale: {
          monthly: env.STRIPE_PRICE_SCALE_MONTHLY ?? null,
          yearly: env.STRIPE_PRICE_SCALE_YEARLY ?? null,
        },
      },
    },
  };
}
