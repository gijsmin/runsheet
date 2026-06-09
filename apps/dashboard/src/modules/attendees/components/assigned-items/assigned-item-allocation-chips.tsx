import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { AllocationChip } from "@/modules/attendees/lib/assigned-items-presentation";

/**
 * Collapsed-row allocation chips ("1× Jun 1", "2× Sat Jun 20", "1× Jun 21 ·
 * pending") plus a "+N more" overflow. Chips are only emitted for real date
 * contexts (never for the not-date-specific group). When `onChipClick` is
 * provided each chip is a button that opens that date's allocation row.
 */
export const AssignedItemAllocationChips = ({
  chips,
  moreCount,
  onChipClick,
  className,
}: {
  chips: readonly AllocationChip[];
  moreCount: number;
  onChipClick?: ((contextId: string) => void) | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  if (chips.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-1", className)}>
      {chips.map((chip) => {
        const chipClass = cn(
          "inline-flex h-[22px] items-center rounded-md border px-1.5 font-medium text-[11px] leading-none transition-colors",
          chip.pending
            ? "border-status-yellow-soft bg-status-yellow-soft/50 text-status-yellow-fg"
            : "border-border-2 bg-surface text-text-2",
          onChipClick && "cursor-pointer hover:bg-hover",
        );
        return onChipClick ? (
          <button
            key={chip.contextId}
            type="button"
            className={chipClass}
            aria-label={t("attendees.items.chipAria", {
              label: chip.dateLabel,
            })}
            onClick={(event) => {
              event.stopPropagation();
              onChipClick(chip.contextId);
            }}
          >
            <ChipBody chip={chip} />
          </button>
        ) : (
          <span key={chip.contextId} className={chipClass}>
            <ChipBody chip={chip} />
          </span>
        );
      })}
      {moreCount > 0 ? (
        <span className="inline-flex h-[22px] items-center px-0.5 text-[11px] text-text-3">
          {t("attendees.items.chipMore", { count: moreCount })}
        </span>
      ) : null}
    </div>
  );
};

const ChipBody = ({ chip }: { chip: AllocationChip }) => {
  const t = useTranslation();
  return (
    <span className="tabular-nums">
      {t("attendees.items.chipLabel", {
        count: chip.count,
        label: chip.dateLabel,
      })}
      {chip.pending ? (
        <span className="font-normal">
          {" · "}
          {t("attendees.items.chipPending")}
        </span>
      ) : null}
    </span>
  );
};
