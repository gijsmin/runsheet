import { translate, useTranslation } from "@runsheet/i18n";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { readWorkspaceShellData } from "@/components/shell/route-shell/resolver";
import type { RouteShellResolverContext } from "@/components/shell/route-shell/types";
import { canChangePlan } from "@/lib/permissions";
import { PlansPricingPage } from "@/modules/workspaces/billing/components/plans-pricing-page";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { getSettingsBreadcrumbs } from "@/modules/workspaces/settings/lib/settings-route-shell";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/settings/billing/plans",
)({
  staticData: {
    workspaceSection: "billing",
    routeShell: {
      title: translate("billing.plansPricing.title"),
      breadcrumbs: pricingBreadcrumbs,
    },
  },
  component: BillingPlansRoute,
});

function BillingPlansRoute() {
  const t = useTranslation();
  const workspace = useActiveWorkspace();

  if (!canChangePlan(workspace.permissions)) {
    return (
      <Navigate
        to="/$workspaceSlug/settings/billing"
        params={{ workspaceSlug: workspace.slug }}
        replace
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col py-5 md:px-10 md:py-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="hidden font-semibold text-2xl leading-tight text-foreground tracking-tight md:block">
          {t("billing.plansPricing.title")}
        </h1>
      </header>
      <PlansPricingPage workspace={workspace} />
    </div>
  );
}

function pricingBreadcrumbs(context: RouteShellResolverContext) {
  return getSettingsBreadcrumbs(
    "pricing",
    readWorkspaceShellData(context).slug,
  );
}
