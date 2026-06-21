import { useTranslation } from "@runsheet/i18n";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { cn } from "@runsheet/ui/lib/utils";

/** Mirrors `CheckInDetailContent`'s width-bounded content column. */
const CONTENT_COLUMN = "mx-auto w-full max-w-2xl";
const ITEM_ROW_KEYS = ["row-1", "row-2"] as const;
const INFO_KEYS = ["info-1", "info-2", "info-3"] as const;

/**
 * A placeholder bar with enough contrast to read on both the off-white pane and
 * the white items card (the shared `bg-muted` tone matches `surface-2`, so it
 * disappears on this surface).
 */
const Bar = ({ className }: { className?: string }) => (
  <Skeleton
    className={cn("bg-foreground/[0.08] dark:bg-foreground/10", className)}
  />
);

/** One item-row placeholder matching the 40px-glyph issue row. */
const ItemRowSkeleton = () => (
  <div className="flex items-center gap-3 border-border-1 border-b px-3 py-2.5 last:border-b-0">
    <Bar className="size-10 shrink-0 rounded-lg" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Bar className="h-3.5 w-32" />
      <Bar className="h-3 w-20 rounded-full" />
    </div>
    <Bar className="h-8 w-16" />
  </div>
);

/**
 * Loading placeholder for the selected-attendee pane: a fixed header, a
 * bounded-scroll body (date cards, alert, items card, info) and a sticky footer
 * action — row heights mirror `CheckInDetailContent` so the pane does not shift
 * when the attendee detail resolves.
 */
export const CheckInDetailSkeleton = () => {
  const t = useTranslation();

  return (
    <div className="flex h-full flex-col bg-surface-2" aria-busy="true">
      <span className="sr-only">{t("events.checkIn.loadingAttendee")}</span>

      <div className="shrink-0 border-border-1 border-b px-5 py-3.5">
        <div
          className={cn(CONTENT_COLUMN, "flex items-center justify-between")}
        >
          <div className="flex flex-col gap-1.5">
            <Bar className="h-5 w-44" />
            <Bar className="h-3 w-28" />
          </div>
          <Bar className="h-6 w-24 rounded-full" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className={cn(CONTENT_COLUMN, "flex flex-col gap-4")}>
          <div className="flex gap-2">
            <Bar className="h-14 flex-1" />
            <Bar className="h-14 flex-1" />
          </div>

          <Bar className="h-16 w-full" />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Bar className="h-3 w-24" />
              <Bar className="h-3 w-8" />
            </div>
            <div className="overflow-hidden rounded-lg border border-border-1 bg-background">
              {ITEM_ROW_KEYS.map((key) => (
                <ItemRowSkeleton key={key} />
              ))}
              <div className="flex items-center justify-between border-border-1 border-t bg-surface-2 px-3 py-2.5">
                <Bar className="h-8 w-32" />
                <Bar className="h-8 w-40" />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {INFO_KEYS.map((key) => (
              <div key={key} className="flex items-center justify-between">
                <Bar className="h-3 w-16" />
                <Bar className="h-3 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="shrink-0 border-border-1 border-t bg-surface-2 px-5 py-3">
        <div className={CONTENT_COLUMN}>
          <Bar className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
};
