import { translate } from "@runsheet/i18n";

type PlanKey = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";
type BillingInterval = "MONTHLY" | "YEARLY" | null | undefined;
type SubscriptionStatus =
  | "FREE"
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELED"
  | "UNPAID"
  | "INCOMPLETE";

type PaymentMethodSummary = {
  brand: string | null | undefined;
  last4: string | null | undefined;
  expMonth?: number | null | undefined;
  expYear?: number | null | undefined;
} | null;

export type BillingEmailDisplay =
  | { kind: "value"; text: string }
  | { kind: "freeNotRequired" }
  | { kind: "missing" };

export type PaymentMethodDisplay =
  | {
      kind: "value";
      text: string;
      brand: string;
      last4: string;
      expiry?: string;
    }
  | { kind: "freeNone" }
  | { kind: "missing" };

export const formatBillingInterval = (
  interval: BillingInterval,
): string | null => {
  if (interval === "MONTHLY") return translate("billing.card.interval.monthly");
  if (interval === "YEARLY") return translate("billing.card.interval.yearly");
  return null;
};

export const formatPaymentMethodSummary = (
  brand: string | null | undefined,
  last4: string | null | undefined,
): string | null => {
  if (!brand || !last4) return null;
  const formattedBrand = brand
    .replace(/[_-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return translate("billing.card.paymentMethodSummary", {
    brand: formattedBrand,
    last4,
  });
};

export const formatExpiry = (
  expMonth: number | null | undefined,
  expYear: number | null | undefined,
): { month: string; year: string } | null => {
  if (
    typeof expMonth !== "number" ||
    expMonth < 1 ||
    expMonth > 12 ||
    typeof expYear !== "number" ||
    expYear <= 0
  ) {
    return null;
  }
  return {
    month: expMonth.toString().padStart(2, "0"),
    year: expYear.toString(),
  };
};

export const shouldShowPaymentRetry = (billing: {
  subscriptionStatus: SubscriptionStatus;
  nextPaymentAttemptAt: string | Date | null | undefined;
}): boolean =>
  billing.subscriptionStatus === "PAST_DUE" &&
  Boolean(billing.nextPaymentAttemptAt);

export const resolveBillingEmailDisplay = (billing: {
  planKey: PlanKey;
  billingEmail: string | null | undefined;
}): BillingEmailDisplay => {
  const email = billing.billingEmail?.trim();
  if (email) return { kind: "value", text: email };
  if (billing.planKey === "FREE") return { kind: "freeNotRequired" };
  return { kind: "missing" };
};

export const resolvePaymentMethodDisplay = (billing: {
  planKey: PlanKey;
  defaultPaymentMethod: PaymentMethodSummary;
}): PaymentMethodDisplay => {
  const paymentMethod = billing.defaultPaymentMethod;
  const brand = paymentMethod?.brand?.trim();
  const last4 = paymentMethod?.last4?.trim();
  const text = formatPaymentMethodSummary(brand, last4);
  if (text && paymentMethod && brand && last4) {
    const expiry = formatExpiry(paymentMethod.expMonth, paymentMethod.expYear);
    return {
      kind: "value",
      text,
      brand,
      last4,
      ...(expiry
        ? {
            expiry: translate("billing.paymentMethod.expires", expiry),
          }
        : {}),
    };
  }
  if (billing.planKey === "FREE") return { kind: "freeNone" };
  return { kind: "missing" };
};

export const buildCurrentPlanBillingFields = ({
  planKey,
  billingInterval,
  paymentMethod,
}: {
  planKey: PlanKey;
  billingInterval: BillingInterval;
  paymentMethod: string | null;
}) => {
  if (planKey === "FREE") {
    return {
      billingText: translate("billing.card.free.billing"),
      paymentMethodText: translate("billing.card.free.paymentMethod"),
    };
  }

  return {
    billingText:
      formatBillingInterval(billingInterval) ??
      translate("common.notAvailable"),
    paymentMethodText:
      paymentMethod ?? translate("billing.card.paymentMethodMissing"),
  };
};
