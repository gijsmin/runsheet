import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { cn } from "@runsheet/ui/lib/utils";
import { TriangleAlertIcon } from "lucide-react";

type Props = {
  targetPlanName: string;
  violations?: readonly DowngradeViolation[];
  fetching?: boolean;
  compact?: boolean;
};

type DowngradeViolation = {
  resource: string;
  current: number;
  targetLimit: number;
};

const RESOURCE_LABEL_KEYS: Record<string, TranslationKey> = {
  active_events: "billing.limits.activeEvents",
  workspace_users: "billing.limits.workspaceUsers",
  attendees_per_event: "billing.limits.attendeesPerEvent",
  guestlists_per_event: "billing.limits.guestlistsPerEvent",
  partner_orders_per_event: "billing.limits.partnerOrdersPerEvent",
};

export const DowngradeWarning = ({
  targetPlanName,
  violations = [],
  fetching = false,
  compact = false,
}: Props) => {
  const t = useTranslation();
  return (
    <AlertMessage
      tone="warning"
      role="alert"
      className={cn("mb-0 rounded-lg px-4", compact ? "py-4" : "py-3")}
      icon={
        <span
          aria-hidden="true"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-md bg-status-yellow-soft text-text-1",
            compact ? "size-12" : "size-9",
          )}
        >
          <TriangleAlertIcon className={compact ? "size-6" : "size-4"} />
        </span>
      }
    >
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "font-heading font-semibold",
            compact ? "text-base leading-6" : "text-sm leading-5",
          )}
        >
          {t("billing.modal.downgrade.warning.title", {
            plan: targetPlanName,
          })}
        </p>
        <p
          className={cn(
            "text-text-2",
            compact ? "mt-1 text-base leading-6" : "mt-1 text-sm leading-5",
          )}
        >
          {t("billing.modal.downgrade.warning.overLimit", {
            plan: targetPlanName,
          })}
        </p>
        {fetching ? (
          <p className="mt-2 text-sm text-text-2">
            {t("billing.modal.downgrade.warning.loading")}
          </p>
        ) : null}
        {violations.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm text-text-2">
            {violations.map((violation) => {
              const labelKey = RESOURCE_LABEL_KEYS[violation.resource];
              const label = labelKey ? t(labelKey) : violation.resource;
              return (
                <li key={violation.resource}>
                  {t("billing.modal.downgrade.warning.violation", {
                    resource: label,
                    current: violation.current,
                    limit: violation.targetLimit,
                  })}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </AlertMessage>
  );
};
