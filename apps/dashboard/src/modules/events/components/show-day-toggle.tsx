import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";

type ShowDayToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean | undefined;
  className?: string | undefined;
};

/**
 * Pill toggle marking a date row as a Show day (v2.5 §schedule). Label stays
 * "Show day" in both states — the color flips, it is not a track-and-thumb
 * Switch. When disabled it stays focusable for screen-reader inspection but
 * cannot be toggled (per spec 0025 §UI Notes).
 */
export const ShowDayToggle = ({
  value,
  onChange,
  disabled,
  className,
}: ShowDayToggleProps) => {
  const t = useTranslation();
  return (
    <button
      type="button"
      aria-pressed={value}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (!disabled) onChange(!value);
      }}
      className={cn(
        "inline-flex h-7 items-center gap-2 whitespace-nowrap rounded-full border pl-2 pr-3 text-xs font-medium transition-colors",
        value
          ? "border-status-green-fg/30 bg-status-green-soft text-status-green-fg"
          : "border-border-2 bg-surface text-text-3",
        disabled
          ? "cursor-not-allowed opacity-60"
          : value
            ? "hover:bg-status-green-soft/80"
            : "hover:border-border-3 hover:text-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-4 place-items-center rounded-full border",
          value
            ? "border-solid border-status-green-fg bg-status-green-fg text-white"
            : "border-dashed border-border-3 text-transparent",
        )}
      >
        <CheckIcon aria-hidden="true" className="size-3" />
      </span>
      {t("events.dates.showDayLabel")}
    </button>
  );
};
