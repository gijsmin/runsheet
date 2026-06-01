import { translate } from "@runsheet/i18n";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { readWorkspaceShellData } from "@/components/shell/route-shell/resolver";
import type { RouteShellResolverContext } from "@/components/shell/route-shell/types";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { getSettingsBreadcrumbs } from "@/modules/workspaces/settings/lib/settings-route-shell";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/settings/billing/upgrade",
)({
  staticData: {
    workspaceSection: "billing",
    routeShell: {
      title: translate("billing.plansPricing.title"),
      breadcrumbs: pricingBreadcrumbs,
    },
  },
  component: BillingUpgradeRedirectRoute,
});

function BillingUpgradeRedirectRoute() {
  const workspace = useActiveWorkspace();
  return (
    <Navigate
      to="/$workspaceSlug/settings/billing/plans"
      params={{ workspaceSlug: workspace.slug }}
      replace
    />
  );
}

function pricingBreadcrumbs(context: RouteShellResolverContext) {
  return getSettingsBreadcrumbs(
    "pricing",
    readWorkspaceShellData(context).slug,
  );
}
