import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@runsheet/ui/components/ui/card";
import { cn } from "@runsheet/ui/lib/utils";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { PlanCardCtaButton } from "@/modules/workspaces/billing/components/plan-card/plan-card-cta-button";
import { PlanCardFeatureList } from "@/modules/workspaces/billing/components/plan-card/plan-card-feature-list";
import { PlanCardSummary } from "@/modules/workspaces/billing/components/plan-card/plan-card-summary";
import type { SelfServicePlanKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import type { PlanCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";
import { buildPlanCardViewModel } from "@/modules/workspaces/billing/lib/plan-card-view-model";

type BillingInterval = "MONTHLY" | "YEARLY";

type Props = {
  plan: PlanCatalogEntry;
  interval: BillingInterval;
  cta: PlanCardCtaState;
  onCtaClick: () => void;
  highlight?: boolean;
};

export const PlanCard = ({
  plan,
  interval,
  cta,
  onCtaClick,
  highlight,
}: Props) => {
  const t = useTranslation();
  const planKey = plan.key as SelfServicePlanKey;
  const viewModel = buildPlanCardViewModel({
    plan: {
      key: planKey,
      currency: plan.currency,
      monthlyPriceCents: plan.monthlyPriceCents,
      yearlyMonthlyPriceCents: plan.yearlyMonthlyPriceCents,
    },
    interval,
    cta,
  });

  return (
    <Card
      className={cn(
        "relative flex min-h-full flex-col overflow-visible",
        highlight && "border-brand/30 ring-1 ring-brand/20",
      )}
    >
      {highlight && !cta.showCurrentPlanBadge ? (
        <Badge className="-top-3 absolute left-5 hidden bg-brand text-primary-foreground uppercase md:inline-flex">
          {t("billing.plans.pro.mostPopular")}
        </Badge>
      ) : null}
      <CardHeader className="gap-2 p-4 md:px-5 md:pb-3 md:pt-6">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="font-heading text-base">
            {viewModel.planName}
          </CardTitle>
          {cta.showCurrentPlanBadge ? (
            <Badge className="bg-foreground text-background uppercase md:bg-status-green-soft md:text-status-green-fg md:normal-case">
              {t("billing.currentPlanBadge")}
            </Badge>
          ) : null}
          {highlight && !cta.showCurrentPlanBadge ? (
            <Badge className="bg-brand text-primary-foreground uppercase md:hidden">
              {t("billing.plans.pro.mostPopular")}
            </Badge>
          ) : null}
        </div>
        <CardDescription>{viewModel.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 p-4 pt-0 md:gap-5 md:p-5 md:pt-5">
        <PlanCardSummary limits={plan.limits} viewModel={viewModel} />
        <PlanCardFeatureList viewModel={viewModel} />
      </CardContent>
      <CardFooter className="mt-auto p-4 md:p-5">
        <PlanCardCtaButton
          cta={cta}
          viewModel={viewModel}
          onClick={onCtaClick}
        />
      </CardFooter>
    </Card>
  );
};
