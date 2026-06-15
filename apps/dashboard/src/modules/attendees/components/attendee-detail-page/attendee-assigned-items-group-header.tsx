import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { CalendarIcon } from "lucide-react";
import { itemsCountLabel } from "@/modules/attendees/lib/attendee-detail-item-counts";

/**
 * Compact date-group header shared by the Overview and Items tabs: a colored dot
 * per event date (brand for show days, neutral otherwise) + label + item count,
 * or a calendar glyph + "General" + the right-aligned "Not tied to a specific
 * date" helper for the not-date-specific group.
 */
export const AssignedItemsDateGroupHeader = ({
  kind,
  label,
  isShowDay,
  count,
}: {
  kind: "date" | "general";
  /** Date label — required for `kind: "date"`. */
  label?: string | undefined;
  isShowDay?: boolean | undefined;
  /** Number of rows in the group (rendered via the plural-safe items label). */
  count: number;
}) => {
  const t = useTranslation();
  const countLabel = itemsCountLabel(count);
  const countText = t(countLabel.key, countLabel.params);

  if (kind === "general") {
    return (
      <div className="flex items-center gap-2 px-0.5 pb-1.5 text-xxs">
        <CalendarIcon
          className="size-3 shrink-0 text-text-4"
          aria-hidden="true"
        />
        <span className="font-medium text-text-2">
          {t("attendees.items.generalGroup")}
        </span>
        <span className="text-text-4 tabular-nums">{countText}</span>
        <span className="flex-1" />
        <span className="truncate font-medium text-text-4 uppercase tracking-wide max-sm:hidden">
          {t("attendees.items.generalGroupHint")}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-0.5 pb-1.5 text-xxs">
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          isShowDay ? "bg-brand" : "bg-text-4",
        )}
        aria-hidden="true"
      />
      <span className="truncate font-medium text-text-2">{label}</span>
      <span className="shrink-0 text-text-4 tabular-nums">{countText}</span>
    </div>
  );
};
