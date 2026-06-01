import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Progress } from "@runsheet/ui/components/ui/progress";
import { cn } from "@runsheet/ui/lib/utils";
import { formatLimit } from "@/modules/workspaces/billing/lib/format-limit";
import { usageProgressPercentage } from "@/modules/workspaces/billing/lib/usage-progress-percentage";
import {
  type UsageRowFlag,
  usageRowFlag,
} from "@/modules/workspaces/billing/lib/usage-row-flag";

type Props = {
  /** i18n key for the resource label, e.g. billing.limits.activeEvents. */
  labelKey: TranslationKey;
  used: number;
  limit: number | null;
  /** Optional descriptive helper rendered below the row. */
  helperKey?: TranslationKey | undefined;
  /** Optional secondary label rendered under the row name (e.g. event name). */
  subLabel?: string | null | undefined;
};

const FLAG_BADGE: Record<
  Exclude<UsageRowFlag, "none">,
  { labelKey: TranslationKey; className: string }
> = {
  near_limit: {
    labelKey: "billing.usage.nearLimit",
    className: "bg-status-yellow-soft text-status-yellow-fg",
  },
  limit_reached: {
    labelKey: "billing.usage.limitReached",
    className: "bg-status-orange-soft text-status-orange-fg",
  },
  over_limit: {
    labelKey: "billing.status.overLimit",
    className: "bg-status-red-soft text-status-red-fg",
  },
};

const INDICATOR_CLASS_FOR_FLAG: Record<UsageRowFlag, string> = {
  none: "bg-brand",
  near_limit: "bg-status-yellow",
  limit_reached: "bg-status-orange",
  over_limit: "bg-status-red",
};

export const UsageLimitRow = ({
  labelKey,
  used,
  limit,
  helperKey,
  subLabel,
}: Props) => {
  const t = useTranslation();
  const formatted = formatLimit(limit);
  const flag = usageRowFlag(used, limit);
  const progress = usageProgressPercentage(used, limit);
  const overLimit = flag === "over_limit";

  const valueText =
    formatted.kind === "unlimited"
      ? t("billing.usage.unlimited", { count: numberFormat(used) })
      : t(
          overLimit ? "billing.usage.overLimitRow" : "billing.usage.rowFormat",
          {
            count: numberFormat(used),
            limit: formatted.value,
          },
        );

  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-b border-border-1 px-5 py-4 last:border-b-0",
        overLimit && "border-l-2 border-l-status-red pl-4",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-text-1">
              {t(labelKey)}
            </span>
            {flag !== "none" ? (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium",
                  FLAG_BADGE[flag].className,
                )}
              >
                {t(FLAG_BADGE[flag].labelKey)}
              </span>
            ) : null}
          </div>
          {subLabel ? (
            <span className="text-xs text-text-3">{subLabel}</span>
          ) : null}
        </div>
        <span className="shrink-0 pt-0.5 text-right font-mono text-xs tabular-nums text-text-2">
          {valueText}
        </span>
      </div>
      {progress.kind === "percentage" ? (
        <Progress
          value={progress.value}
          aria-valuetext={valueText}
          aria-label={t(labelKey)}
          className="block w-full"
          trackClassName="bg-surface-3"
          indicatorClassName={INDICATOR_CLASS_FOR_FLAG[flag]}
        />
      ) : null}
      {helperKey ? <p className="text-xs text-text-3">{t(helperKey)}</p> : null}
    </div>
  );
};

const numberFormatter = new Intl.NumberFormat("en-US");
const numberFormat = (value: number): string => numberFormatter.format(value);
