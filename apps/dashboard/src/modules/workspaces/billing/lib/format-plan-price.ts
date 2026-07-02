type Options = {
  /** Append the spec's ", excl. VAT" suffix used in billing-success copy. */
  withExclVat?: boolean;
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
  const major = amountCents / 100;
  const hasFractionalCents = amountCents % 100 !== 0;
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: hasFractionalCents ? 2 : 0,
    maximumFractionDigits: hasFractionalCents ? 2 : 0,
  }).format(major);

  return options.withExclVat ? `${formatted}, excl. VAT` : formatted;
};
