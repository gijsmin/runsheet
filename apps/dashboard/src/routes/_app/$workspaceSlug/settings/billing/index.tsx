import { translate, useTranslation } from "@runsheet/i18n";
import { createFileRoute, Navigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { readWorkspaceShellData } from "@/components/shell/route-shell/resolver";
import type { RouteShellResolverContext } from "@/components/shell/route-shell/types";
import { canViewBilling } from "@/lib/permissions";
import { BillingSettingsPage } from "@/modules/workspaces/billing/components/billing-settings-page";
import { BillingSuccessPage } from "@/modules/workspaces/billing/components/billing-success-page";
import { parseCheckoutRedirectParams } from "@/modules/workspaces/billing/lib/parse-checkout-redirect-params";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { getSettingsBreadcrumbs } from "@/modules/workspaces/settings/lib/settings-route-shell";

type BillingSearch = { checkout?: "success" | "cancelled" | string };

export const Route = createFileRoute("/_app/$workspaceSlug/settings/billing/")({
  staticData: {
    workspaceSection: "billing",
    routeShell: {
      title: translate("billing.nav.billingAndPlan"),
      breadcrumbs: billingBreadcrumbs,
    },
  },
  validateSearch: (search: Record<string, unknown>): BillingSearch => {
    const value = search.checkout;
    if (typeof value === "string") return { checkout: value };
    return {};
  },
  component: BillingSettingsRoute,
});

function BillingSettingsRoute() {
  const t = useTranslation();
  const workspace = useActiveWorkspace();
  const router = useRouter();
  const search = Route.useSearch();
  const action = parseCheckoutRedirectParams(search);

  useEffect(() => {
    if (action === "toastCancelledAndStrip") {
      toast.info(t("billing.success.cancelledToast"));
    }
    if (action === "toastCancelledAndStrip" || action === "silentStrip") {
      void router.navigate({
        to: "/$workspaceSlug/settings/billing",
        params: { workspaceSlug: workspace.slug },
        replace: true,
      });
    }
  }, [action, router, workspace.slug, t]);

  if (!canViewBilling(workspace.permissions)) {
    return (
      <Navigate
        to="/$workspaceSlug/settings"
        params={{ workspaceSlug: workspace.slug }}
        replace
      />
    );
  }

  if (action === "renderSuccess") {
    return (
      <div className="flex w-full flex-1">
        <BillingSuccessPage workspace={workspace} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col py-6 md:px-10">
      <header className="mb-6 md:mb-9 flex flex-col gap-1.5">
        <h1 className="text-lg md:text-2xl font-semibold leading-tight tracking-tight text-foreground">
          {t("billing.settings.title")}
        </h1>
        <p className="max-w-150 text-xs text-text-3">
          {t("billing.settings.subtitle", { workspaceName: workspace.name })}
        </p>
      </header>
      <BillingSettingsPage workspace={workspace} />
    </div>
  );
}

function billingBreadcrumbs(context: RouteShellResolverContext) {
  return getSettingsBreadcrumbs(
    "billing",
    readWorkspaceShellData(context).slug,
  );
}
