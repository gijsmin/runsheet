import { useTranslation } from "@runsheet/i18n";
import { Tabs, TabsList, TabsTrigger } from "@runsheet/ui/components/ui/tabs";
import { cn } from "@runsheet/ui/lib/utils";

type BillingInterval = "MONTHLY" | "YEARLY";

type Props = {
  value: BillingInterval;
  onChange: (next: BillingInterval) => void;
  /** Optional savings hint shown next to the yearly label. */
  yearlySavingsPercent?: number;
  className?: string;
};

export const BillingIntervalToggle = ({
  value,
  onChange,
  yearlySavingsPercent,
  className,
}: Props) => {
  const t = useTranslation();
  const percent = yearlySavingsPercent ?? 0;

  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        if (next === "MONTHLY" || next === "YEARLY") onChange(next);
      }}
      className={cn("w-fit", className)}
    >
      <TabsList className="h-9 w-full gap-0.5 rounded-lg border border-border-2 bg-surface-3 p-1">
        <TabsTrigger value="MONTHLY" className={triggerClassName}>
          {t("billing.interval.monthly")}
        </TabsTrigger>
        <TabsTrigger value="YEARLY" className={cn(triggerClassName, "gap-1.5")}>
          <span>{t("billing.interval.yearly")}</span>
          {percent > 0 ? (
            <span className="rounded-full bg-status-green-soft px-1.5 py-0.5 text-xs font-medium leading-none text-status-green-fg">
              <span className="md:hidden">
                {t("billing.interval.saveBadgeCompact", { percent })}
              </span>
              <span className="hidden md:inline">
                {t("billing.interval.saveBadge", { percent })}
              </span>
            </span>
          ) : null}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
};

const triggerClassName =
  "h-7 rounded-md border border-transparent px-3 py-0 text-xs font-medium text-text-2 hover:text-text-1 data-active:border-border-2 data-active:bg-surface data-active:text-text-1";
