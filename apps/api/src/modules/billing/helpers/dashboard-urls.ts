export const buildBillingSettingsUrl = (
  dashboardOrigin: string,
  workspaceSlug: string,
  checkout: "success" | "cancelled" | null = null,
): string => {
  const url = new URL(`/${workspaceSlug}/settings/billing`, dashboardOrigin);
  if (checkout) url.searchParams.set("checkout", checkout);
  return url.toString();
};
