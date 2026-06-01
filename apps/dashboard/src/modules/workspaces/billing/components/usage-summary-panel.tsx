import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import { Link } from "@tanstack/react-router";
import { UsageLimitRow } from "@/modules/workspaces/billing/components/usage-limit-row";
import { resolveUsageSummaryHeaderCtas } from "@/modules/workspaces/billing/lib/billing-settings-cta-layout";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";
import type { UsageLimitRowViewModel } from "@/modules/workspaces/billing/lib/usage-limit-rows";

type Props = {
  rows: UsageLimitRowViewModel[];
  usagePeriodStart: string | null;
  workspaceSlug?: string | undefined;
};

export const UsageSummaryPanel = ({
  rows,
  usagePeriodStart,
  workspaceSlug,
}: Props) => {
  const t = useTranslation();
  const periodStart = formatBillingDate(usagePeriodStart);
  const ctas = resolveUsageSummaryHeaderCtas();

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="billing-usage-heading"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2
            id="billing-usage-heading"
            className="text-sm font-medium text-foreground"
          >
            {t("billing.usage.title")}
          </h2>
          {periodStart ? (
            <p className="text-xs text-text-3">
              {t("billing.usage.subtitle", { date: periodStart })}
            </p>
          ) : null}
        </div>
        {ctas.showCompareAllPlans && workspaceSlug ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto shrink-0 self-start p-0 text-text-2 hover:text-foreground sm:self-auto"
            nativeButton={false}
            render={
              <Link
                to="/$workspaceSlug/settings/billing/plans"
                params={{ workspaceSlug }}
              />
            }
          >
            {t("billing.actions.compareAllPlans")}
          </Button>
        ) : null}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="flex flex-col">
            {rows.map((row) => (
              <UsageLimitRow
                key={row.key}
                labelKey={row.labelKey}
                used={row.used}
                limit={row.limit}
                helperKey={row.helpTextKey}
                subLabel={row.subLabel}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
};
