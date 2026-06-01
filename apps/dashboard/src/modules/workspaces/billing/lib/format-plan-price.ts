type Options = {
  /** Append the spec's ", excl. VAT" suffix used in billing-success copy. */
  withExclVat?: boolean;
  locale?: string;
};

/**
 * Formats a Stripe-style integer cent amount as a localized currency string.
 * Hides trailing zero cents (so "4900 EUR" prints as "€49" not "€49.00").
 */
export const formatPlanPrice = (
  amountCents: number,
  currency: string,
  options: Options = {},
): string => {
  const locale = options.locale ?? "en-US";
  const major = amountCents / 100;
  const hasFractionalCents = amountCents % 100 !== 0;
  const formatted = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: hasFractionalCents ? 2 : 0,
    maximumFractionDigits: hasFractionalCents ? 2 : 0,
  }).format(major);

  return options.withExclVat ? `${formatted}, excl. VAT` : formatted;
};
