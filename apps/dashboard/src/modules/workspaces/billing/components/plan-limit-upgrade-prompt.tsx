import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ArrowUpRightIcon } from "lucide-react";
import { ButtonLink } from "@/components/routing/button-link";
import type { PlanLimitErrorInfo } from "@/modules/workspaces/billing/lib/plan-limit-error";

type Props = {
  workspaceSlug: string;
  info?: PlanLimitErrorInfo | null | undefined;
  className?: string | undefined;
};

const RESOURCE_LABEL_KEYS: Record<string, TranslationKey> = {
  active_events: "billing.limits.activeEvents",
  workspace_users: "billing.limits.workspaceUsers",
  attendees_per_event: "billing.limits.attendeesPerEvent",
  guestlists_per_event: "billing.limits.guestlistsPerEvent",
  partner_orders_per_event: "billing.limits.partnerOrdersPerEvent",
};

export const PlanLimitUpgradePrompt = ({
  workspaceSlug,
  info,
  className,
}: Props) => {
  const t = useTranslation();
  const labelKey = info ? RESOURCE_LABEL_KEYS[info.resource] : undefined;
  const resourceLabel = labelKey ? t(labelKey) : null;

  return (
    <AlertMessage
      tone="warning"
      title={t("billing.upgradePrompt.title")}
      className={className}
      actionPlacement="below"
      action={
        <ButtonLink
          to="/$workspaceSlug/settings/billing"
          params={{ workspaceSlug }}
          size="sm"
        >
          {t("billing.actions.goToBillingSettings")}
          <ArrowUpRightIcon data-icon="inline-end" aria-hidden="true" />
        </ButtonLink>
      }
    >
      <span>{t("billing.upgradePrompt.body")}</span>
      {resourceLabel && info ? (
        <span className="mt-1 block text-xs">
          {t("billing.upgradePrompt.usage", {
            resource: resourceLabel,
            current: info.current,
            limit: info.limit,
          })}
        </span>
      ) : null}
    </AlertMessage>
  );
};
