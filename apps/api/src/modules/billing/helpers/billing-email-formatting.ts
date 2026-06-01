type InvoiceAmountSource = {
  amount_paid?: number | null;
  amount_due?: number | null;
  amount_remaining?: number | null;
  currency?: string | null;
};

export type BillingEmailType =
  | "subscription_started"
  | "payment_succeeded"
  | "payment_failed"
  | "subscription_canceled"
  | "subscription_reactivated";

/** Formats a Stripe invoice amount as a safe display string. */
export const formatStripeInvoiceAmount = (
  invoice: InvoiceAmountSource,
  preference: "paid" | "due" = "paid",
): string => {
  const amount =
    preference === "due"
      ? (firstNumber(invoice.amount_due) ??
        firstNumber(invoice.amount_remaining) ??
        firstNumber(invoice.amount_paid))
      : (firstNumber(invoice.amount_paid) ??
        firstNumber(invoice.amount_due) ??
        firstNumber(invoice.amount_remaining));
  const currency = invoice.currency?.trim().toUpperCase();
  if (amount === null || !currency) return "See billing settings";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
};

/** Builds email outbox dedupe keys without raw Stripe identifiers. */
export const buildBillingEmailDedupeKey = (args: {
  workspaceId: string;
  emailType: BillingEmailType;
  eventIdHash?: string;
  effectiveAt?: Date | null;
}): string => {
  const discriminator =
    args.eventIdHash ?? args.effectiveAt?.toISOString() ?? "current";
  return `billing:${args.emailType}:${args.workspaceId}:${discriminator}`;
};

const firstNumber = (value: number | null | undefined): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
