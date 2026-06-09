import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";
import { ASSIGNED_ITEM_GROUP_STATUS_LABEL_KEY } from "@/modules/attendees/lib/assigned-items-constants";
import type { AssignedItemGroupStatus } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Status display matching the design's `dotlabel` (colored dot + colored text)
 * plus an optional muted sub-line ("Issued Jun 15", "Assigned Jun 14",
 * "2 issued"). Not a filled pill — that is reserved for the attendee header.
 */
export const STATUS_TONE_CLASS: Record<AssignedItemGroupStatus, string> = {
  PENDING: "text-status-yellow-fg",
  APPROVED: "text-status-green-fg",
  DECLINED: "text-status-red-fg",
  REVOKED: "text-text-3",
  MIXED: "text-text-2",
};

/**
 * Colored dot + arbitrary label, in a status tone. Used for derived labels the
 * status enum doesn't cover ("1 pending review", "Mixed status").
 */
export const AssignedItemStatusLabel = ({
  tone,
  children,
  className,
}: {
  tone: AssignedItemGroupStatus;
  children: ReactNode;
  className?: string | undefined;
}) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 font-medium text-[11.5px] leading-tight",
      STATUS_TONE_CLASS[tone],
      className,
    )}
  >
    <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
    {children}
  </span>
);

export const AssignedItemStatusDot = ({
  status,
  className,
}: {
  status: AssignedItemGroupStatus;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  return (
    <AssignedItemStatusLabel tone={status} className={className}>
      {t(ASSIGNED_ITEM_GROUP_STATUS_LABEL_KEY[status] as TranslationKey)}
    </AssignedItemStatusLabel>
  );
};

/** Right-aligned status cell: a {@link AssignedItemStatusDot} over a sub-line. */
export const AssignedItemStatusCell = ({
  status,
  subline,
}: {
  status: AssignedItemGroupStatus;
  subline?: ReactNode | undefined;
}) => (
  <div className="flex flex-col items-end gap-px whitespace-nowrap text-right">
    <AssignedItemStatusDot status={status} />
    {subline ? (
      <span className="text-[11px] text-text-3 leading-tight">{subline}</span>
    ) : null}
  </div>
);
