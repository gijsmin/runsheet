export type CheckoutRedirectAction =
  | "none"
  | "renderSuccess"
  | "toastCancelledAndStrip"
  | "silentStrip";

/**
 * Decides how the billing settings page should react to its `?checkout=…`
 * query parameter. The route layer interprets the action and runs the
 * appropriate navigation / render.
 */
export const parseCheckoutRedirectParams = (
  search: Record<string, unknown>,
): CheckoutRedirectAction => {
  if (!Object.hasOwn(search, "checkout")) return "none";
  const value = search.checkout;
  if (typeof value !== "string") return "silentStrip";
  switch (value) {
    case "success":
      return "renderSuccess";
    case "cancelled":
      return "toastCancelledAndStrip";
    default:
      return "silentStrip";
  }
};
