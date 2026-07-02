import type { TranslationKey } from "@runsheet/i18n";

/**
 * Maps backend `ApiError.code` strings to user-facing i18n keys under
 * `billing.errors.*`; unknown codes fall back to a generic key. Enforcement
 * codes like PLAN_LIMIT_EXCEEDED are intentionally not mapped here — they are
 * handled by `plan-limit-error.ts`.
 */

const KNOWN_CODE_KEYS: Record<string, TranslationKey> = {
  BILLING_NO_SUBSCRIPTION: "billing.errors.BILLING_NO_SUBSCRIPTION",
  BILLING_INVALID_TARGET_PLAN: "billing.errors.BILLING_INVALID_TARGET_PLAN",
  BILLING_STRIPE_UPDATE_FAILED: "billing.errors.BILLING_STRIPE_UPDATE_FAILED",
  BILLING_SUBSCRIPTION_ALREADY_EXISTS:
    "billing.errors.BILLING_SUBSCRIPTION_ALREADY_EXISTS",
  BILLING_NO_CUSTOMER: "billing.errors.BILLING_NO_CUSTOMER",
  BILLING_STRIPE_CHECKOUT_FAILED:
    "billing.errors.BILLING_STRIPE_CHECKOUT_FAILED",
  BILLING_STRIPE_PORTAL_FAILED: "billing.errors.BILLING_STRIPE_PORTAL_FAILED",
  INVALID_INPUT: "billing.errors.INVALID_INPUT",
};

export const mapBillingErrorCode = (
  code: string | null | undefined,
): TranslationKey => {
  if (!code) return "billing.errors.UNKNOWN";
  return KNOWN_CODE_KEYS[code] ?? "billing.errors.UNKNOWN";
};
