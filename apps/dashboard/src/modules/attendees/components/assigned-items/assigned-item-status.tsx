import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";
import { ASSIGNED_ITEM_STATUS_LABEL_KEY } from "@/modules/attendees/lib/assigned-items-constants";
import type { AssignedItemStatus } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Status display matching the design's `dotlabel` (colored dot + colored text)
 * plus an optional muted sub-line ("Issued Jun 15", "Assigned Jun 14",
 * "2 issued"). Not a filled pill — that is reserved for the attendee header.
 */
const STATUS_TEXT_CLASS: Record<AssignedItemStatus, string> = {
  PENDING: "text-status-yellow-fg",
  APPROVED: "text-status-green-fg",
  DECLINED: "text-status-red-fg",
  REVOKED: "text-text-3",
};

export const AssignedItemStatusDot = ({
  status,
  className,
}: {
  status: AssignedItemStatus;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium text-[11.5px] leading-tight",
        STATUS_TEXT_CLASS[status],
        className,
      )}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      {t(ASSIGNED_ITEM_STATUS_LABEL_KEY[status] as TranslationKey)}
    </span>
  );
};

/** Right-aligned status cell: a {@link AssignedItemStatusDot} over a sub-line. */
export const AssignedItemStatusCell = ({
  status,
  subline,
}: {
  status: AssignedItemStatus;
  subline?: ReactNode | undefined;
}) => (
  <div className="flex flex-col items-end gap-px whitespace-nowrap text-right">
    <AssignedItemStatusDot status={status} />
    {subline ? (
      <span className="text-[11px] text-text-3 leading-tight">{subline}</span>
    ) : null}
  </div>
);
