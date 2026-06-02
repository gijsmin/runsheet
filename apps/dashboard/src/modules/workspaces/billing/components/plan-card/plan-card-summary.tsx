import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { formatLimit } from "@/modules/workspaces/billing/lib/format-limit";
import type { PlanCardViewModel } from "@/modules/workspaces/billing/lib/plan-card-view-model";

type PlanLimits = PlanCatalogEntry["limits"];

export const PlanCardSummary = ({
  limits,
  viewModel,
}: {
  limits: PlanLimits;
  viewModel: PlanCardViewModel;
}) => {
  const t = useTranslation();
  return (
    <>
      <div className="hidden flex-col gap-5 md:flex">
        <div className="flex items-baseline gap-2">
          <span className="font-heading text-4xl font-semibold leading-none">
            {viewModel.priceText}
          </span>
          {viewModel.isFree ? null : (
            <span className="text-sm text-text-3">
              {t("billing.interval.perMonth")}
            </span>
          )}
        </div>
        <p className="text-xs text-text-3">{viewModel.desktopBillingNote}</p>
        <dl className="flex flex-col gap-2 border-border-1 border-y py-4 text-sm text-text-2">
          <PlanLimitLine
            labelKey="billing.limits.attendeesPerEvent"
            limit={limits.attendeesPerEvent}
          />
          <PlanLimitLine
            labelKey="billing.limits.activeEvents"
            limit={limits.activeEvents}
          />
          <PlanLimitLine
            labelKey="billing.limits.workspaceUsers"
            limit={limits.workspaceUsers}
          />
        </dl>
      </div>

      <div className="flex flex-col gap-4 md:hidden">
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
          <span className="font-heading text-base text-text-2">
            {viewModel.mobilePriceParts.currency}
          </span>
          <span className="font-heading text-4xl font-semibold leading-none">
            {viewModel.mobilePriceParts.amount}
          </span>
          <span className="text-base text-text-3">
            {t("billing.interval.perMonth")} · {viewModel.mobilePriceMeta}
          </span>
        </div>

        <dl className="flex flex-wrap gap-x-5 gap-y-2 border-border-1 border-y border-dashed py-3 text-sm text-text-2">
          <PlanMetric
            labelKey="billing.plans.metrics.attendees"
            limit={limits.attendeesPerEvent}
          />
          <PlanMetric
            labelKey={
              limits.activeEvents === 1
                ? "billing.plans.metrics.event"
                : "billing.plans.metrics.events"
            }
            limit={limits.activeEvents}
          />
          <PlanMetric
            labelKey={
              limits.workspaceUsers === 1
                ? "billing.plans.metrics.user"
                : "billing.plans.metrics.users"
            }
            limit={limits.workspaceUsers}
          />
        </dl>
      </div>
    </>
  );
};

const PlanLimitLine = ({
  labelKey,
  limit,
}: {
  labelKey: TranslationKey;
  limit: number | null;
}) => {
  const t = useTranslation();
  const formatted = formatLimit(limit);
  return (
    <div className="flex items-baseline gap-4">
      <dt className="order-2 text-text-3">{t(labelKey)}</dt>
      <dd className="order-1 min-w-20 font-mono font-semibold text-text-1 text-xs tabular-nums">
        {formatted.kind === "unlimited"
          ? t("billing.limits.unlimitedLabel")
          : formatted.value}
      </dd>
    </div>
  );
};

const PlanMetric = ({
  labelKey,
  limit,
}: {
  labelKey: TranslationKey;
  limit: number | null;
}) => {
  const t = useTranslation();
  const formatted = formatLimit(limit);
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="order-2">{t(labelKey)}</dt>
      <dd className="order-1 font-mono font-semibold text-text-1 text-xs tabular-nums">
        {formatted.kind === "unlimited"
          ? t("billing.limits.unlimitedLabel")
          : formatted.value}
      </dd>
    </div>
  );
};
