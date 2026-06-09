import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { CalendarIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AssignedItemActions } from "@/modules/attendees/components/assigned-items/assigned-item-actions";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import {
  AssignedItemStatusCell,
  AssignedItemStatusDot,
} from "@/modules/attendees/components/assigned-items/assigned-item-status";
import type { AssignedItemGroupRow } from "@/modules/attendees/lib/assigned-items-types";

export type AssignedItemRowDensity = "desktop" | "mobile" | "overview";

/**
 * One flat `item × eventDate` list row: glyph · "qty× name · date" ·
 * "category · detail" · status cell · trailing actions. The leading region
 * (glyph + text + status) is the row's primary action (opens edit on the Items
 * tab, inspect on the Overview); trailing actions sit outside it so they never
 * nest interactive controls.
 */
export const AssignedItemRow = ({
  row,
  dateLabel,
  statusSubline,
  density = "desktop",
  selected = false,
  onRowClick,
  onInspect,
  onDownload,
  downloadVariant,
  moreMenu,
  rowActionLabel,
}: {
  row: AssignedItemGroupRow;
  dateLabel: string | null;
  statusSubline?: ReactNode | undefined;
  density?: AssignedItemRowDensity | undefined;
  selected?: boolean | undefined;
  onRowClick?: (() => void) | undefined;
  onInspect?: (() => void) | undefined;
  onDownload?: (() => void) | undefined;
  downloadVariant?: "icon" | "wide" | undefined;
  moreMenu?: ReactNode | undefined;
  rowActionLabel?: string | undefined;
}) => {
  const t = useTranslation();
  const isMobile = density === "mobile";
  const glyphSize = 26;
  const quantityLabel = `${row.quantity}×`;
  const description = row.item.description?.trim();
  // Needs-attention highlight: pending rows get a faint warm tint (design
  // `items-tab` / `overview-tab` both tint the pending-review row).
  const needsReview = row.statusSummary.dominant === "PENDING";

  const main = (
    <>
      <AssignedItemGlyph
        icon={row.item.icon}
        color={row.item.color}
        size={glyphSize}
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 text-text-2 text-sm tabular-nums">
            {quantityLabel}
          </span>
          <span className="truncate font-medium text-foreground text-sm">
            {row.item.name}
          </span>
          {dateLabel ? (
            // v2.5 §7 meta pill: neutral filled chip (theme-aware gray, no
            // status/category color) + calendar icon to mark the event date.
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-2 bg-foreground/10 py-0.5 pr-2 pl-1.5 font-medium text-or text-text-2">
              <CalendarIcon className="size-3 text-text-3" aria-hidden />
              {dateLabel}
            </span>
          ) : null}
        </span>
        <span className="mt-px block truncate text-[11px] text-text-3">
          <span className="font-medium text-text-2">{row.item.category}</span>
          {description ? ` · ${description}` : null}
        </span>
        {isMobile ? (
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
            <AssignedItemStatusDot status={row.statusSummary.dominant} />
            {statusSubline ? (
              <>
                <span className="text-text-4" aria-hidden>
                  ·
                </span>
                <span className="truncate text-[11px] text-text-3">
                  {statusSubline}
                </span>
              </>
            ) : null}
          </span>
        ) : null}
      </span>
    </>
  );

  return (
    <div
      className={cn(
        "group flex items-center gap-3 border-border-1 border-b last:border-b-0 px-4 last:border-b-0 hover:bg-hover",
        density === "mobile" ? "py-2.5" : "py-2",
        needsReview && "bg-status-yellow-soft/40",
        selected && "bg-surface hover:bg-surface",
      )}
      data-assigned-item-key={row.key}
    >
      {onRowClick ? (
        <Button
          type="button"
          variant="ghost"
          onClick={onRowClick}
          aria-label={
            rowActionLabel ??
            t("attendees.items.editAria", { name: row.item.name })
          }
          className="h-auto min-w-0 flex-1 shrink justify-start gap-[11px] rounded bg-transparent px-0 py-0 text-left font-normal text-foreground hover:bg-transparent dark:hover:bg-transparent"
        >
          {main}
        </Button>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-[11px]">
          {main}
        </span>
      )}

      <div className="flex shrink-0 items-center gap-3">
        {isMobile ? null : (
          <AssignedItemStatusCell
            status={row.statusSummary.dominant}
            subline={statusSubline}
          />
        )}
        <AssignedItemActions
          itemName={row.item.name}
          onInspect={onInspect}
          onDownload={onDownload}
          downloadVariant={isMobile ? "icon" : downloadVariant}
          moreMenu={moreMenu}
        />
      </div>
    </div>
  );
};
