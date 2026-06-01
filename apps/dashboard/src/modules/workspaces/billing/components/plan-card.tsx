import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@runsheet/ui/components/ui/card";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import {
  PLAN_CARD_COPY,
  PLAN_NAME_KEYS,
  type SelfServicePlanKey,
} from "@/modules/workspaces/billing/lib/billing-pricing-config";
import { formatLimit } from "@/modules/workspaces/billing/lib/format-limit";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";
import type { PlanCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";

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
  const isFree = plan.key === "FREE";
  const priceCents =
    interval === "YEARLY"
      ? plan.yearlyMonthlyPriceCents
      : plan.monthlyPriceCents;
  const planKey = plan.key as SelfServicePlanKey;
  const copy = PLAN_CARD_COPY[planKey];
  const priceParts = formatPriceParts(priceCents, plan.currency);
  const mobilePriceMeta = isFree
    ? t("billing.plans.free.noCardRequiredShort")
    : interval === "YEARLY"
      ? t("billing.plans.pro.billedYearlyShort")
      : t("billing.plans.pro.billedMonthlyShort");
  const ctaLabel =
    cta.kind === "currentPlan"
      ? t("billing.currentPlanBadge")
      : cta.ctaLabelKey
        ? t(cta.ctaLabelKey)
        : null;
  const isSubtleMobileCta =
    plan.key === "SCALE" && cta.kind !== "currentPlan" && !cta.disabled;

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
            {t(PLAN_NAME_KEYS[planKey])}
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
        {copy ? (
          <CardDescription>{t(copy.descriptionKey)}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 p-4 pt-0 md:gap-5 md:p-5 md:pt-5">
        <div className="hidden flex-col gap-5 md:flex">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-4xl font-semibold leading-none">
              {formatPlanPrice(priceCents, plan.currency)}
            </span>
            {isFree ? null : (
              <span className="text-sm text-text-3">
                {t("billing.interval.perMonth")}
              </span>
            )}
          </div>
          <p className="text-xs text-text-3">
            {isFree
              ? t("billing.plans.free.freeForever")
              : interval === "YEARLY"
                ? t("billing.plans.pro.billedAnnually")
                : t("billing.plans.pro.billedMonthly")}
          </p>
          <dl className="flex flex-col gap-2 border-border-1 border-y py-4 text-sm text-text-2">
            <PlanLimitLine
              labelKey="billing.limits.attendeesPerEvent"
              limit={plan.limits.attendeesPerEvent}
            />
            <PlanLimitLine
              labelKey="billing.limits.activeEvents"
              limit={plan.limits.activeEvents}
            />
            <PlanLimitLine
              labelKey="billing.limits.workspaceUsers"
              limit={plan.limits.workspaceUsers}
            />
          </dl>
        </div>

        <div className="flex flex-col gap-4 md:hidden">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <span className="font-heading text-base text-text-2">
              {priceParts.currency}
            </span>
            <span className="font-heading text-4xl font-semibold leading-none">
              {priceParts.amount}
            </span>
            <span className="text-base text-text-3">
              {t("billing.interval.perMonth")} · {mobilePriceMeta}
            </span>
          </div>

          <dl className="flex flex-wrap gap-x-5 gap-y-2 border-border-1 border-y border-dashed py-3 text-sm text-text-2">
            <PlanMetric
              labelKey="billing.plans.metrics.attendees"
              limit={plan.limits.attendeesPerEvent}
            />
            <PlanMetric
              labelKey={
                plan.limits.activeEvents === 1
                  ? "billing.plans.metrics.event"
                  : "billing.plans.metrics.events"
              }
              limit={plan.limits.activeEvents}
            />
            <PlanMetric
              labelKey={
                plan.limits.workspaceUsers === 1
                  ? "billing.plans.metrics.user"
                  : "billing.plans.metrics.users"
              }
              limit={plan.limits.workspaceUsers}
            />
          </dl>
        </div>

        <ul className="flex flex-col gap-2 text-sm text-text-2">
          {(copy?.bulletKeys ?? []).map((bulletKey) => (
            <li key={bulletKey} className="flex items-start gap-2">
              <CheckIcon
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-status-green-fg"
              />
              <span>{t(bulletKey)}</span>
            </li>
          ))}
          {(copy?.extraBulletCount ?? 0) > 0 ? (
            <li className="flex items-start gap-2 text-text-3 md:hidden">
              <span aria-hidden="true" className="shrink-0">
                +
              </span>
              <span>
                {t("billing.plans.moreFeatures", {
                  count: copy?.extraBulletCount ?? 0,
                })}
              </span>
            </li>
          ) : null}
        </ul>
      </CardContent>
      <CardFooter className="mt-auto p-4 md:p-5">
        <Button
          type="button"
          variant={
            cta.kind === "currentPlan" || cta.disabled ? "outline" : "default"
          }
          size="sm"
          className={cn(
            "w-full",
            (cta.kind === "currentPlan" || cta.disabled) &&
              "bg-surface-3 text-text-3 disabled:opacity-100",
            isSubtleMobileCta &&
              "bg-transparent text-text-1 shadow-none hover:bg-muted md:bg-primary md:text-primary-foreground md:hover:bg-primary-hover",
          )}
          onClick={onCtaClick}
          disabled={cta.disabled}
          aria-describedby={
            cta.disabled && cta.disabledReasonKey
              ? "plan-card-readonly-helper"
              : undefined
          }
        >
          {ctaLabel}
        </Button>
      </CardFooter>
    </Card>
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

const formatPriceParts = (
  amountCents: number,
  currency: string,
): { currency: string; amount: string } => {
  const major = amountCents / 100;
  const hasFractionalCents = amountCents % 100 !== 0;
  const parts = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: hasFractionalCents ? 2 : 0,
    maximumFractionDigits: hasFractionalCents ? 2 : 0,
  }).formatToParts(major);
  const currencyPart = parts.find((part) => part.type === "currency")?.value;
  const amount = parts
    .filter((part) => part.type !== "currency" && part.type !== "literal")
    .map((part) => part.value)
    .join("");

  return {
    currency: currencyPart ?? currency,
    amount,
  };
};
