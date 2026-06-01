import { translate } from "@runsheet/i18n";
import type { RouteShellCrumb } from "@/components/shell/route-shell/types";

export type SettingsSectionId = "workspace" | "billing" | "pricing" | "roles";

const SETTINGS_LABEL = translate("shell.breadcrumbs.settings");

const SECTION_LABELS: Record<SettingsSectionId, string> = {
  workspace: translate("workspaceSettings.title"),
  billing: translate("billing.nav.billingAndPlan"),
  pricing: translate("billing.nav.plansAndPricing"),
  roles: translate("roles.list.title"),
};

/** Returns the compact settings breadcrumb trail for route-shell metadata. */
export const getSettingsBreadcrumbs = (
  section: SettingsSectionId,
  workspaceSlug?: string | null,
): RouteShellCrumb[] => {
  if (section === "workspace") return [{ label: SETTINGS_LABEL }];

  if (section === "pricing") {
    const billingCrumb: RouteShellCrumb = workspaceSlug
      ? {
          label: SECTION_LABELS.billing,
          to: "/$workspaceSlug/settings/billing",
          params: { workspaceSlug },
        }
      : { label: SECTION_LABELS.billing };

    return [billingCrumb, { label: SECTION_LABELS.pricing }];
  }

  const settingsCrumb: RouteShellCrumb = workspaceSlug
    ? {
        label: SETTINGS_LABEL,
        to: "/$workspaceSlug/settings",
        params: { workspaceSlug },
      }
    : { label: SETTINGS_LABEL };

  return [settingsCrumb, { label: SECTION_LABELS[section] }];
};
