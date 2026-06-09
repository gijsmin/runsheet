import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon, DownloadIcon, InfoIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AssignedItemAllocationChips } from "@/modules/attendees/components/assigned-items/assigned-item-allocation-chips";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import { AssignedItemGroupActionsMenu } from "@/modules/attendees/components/assigned-items/assigned-item-group-actions-menu";
import { AssignedItemStatusLabel } from "@/modules/attendees/components/assigned-items/assigned-item-status";
import { ASSIGNED_ITEM_GROUP_STATUS_LABEL_KEY } from "@/modules/attendees/lib/assigned-items-constants";
import { formatStatusSubline } from "@/modules/attendees/lib/assigned-items-display";
import {
  getCollapsedChips,
  getGroupStatusDisplay,
  getIssuedSummaryLabel,
  type IssuedSummaryDisplay,
} from "@/modules/attendees/lib/assigned-items-presentation";
import type {
  AssignedItemGroupRow,
  AssignedItemGroupStatus,
  AssignedItemsCapabilities,
} from "@/modules/attendees/lib/assigned-items-types";

export type AssignedItemRowDensity = "desktop" | "mobile";

/** Collapsed item group row: glyph, name + count, metadata, allocation chips,
 *  group status + issued summary, download + more-menu. Clicking the body or a
 *  chip expands into the inline allocation editor. */
export const AssignedItemGroupRowView = ({
  row,
  timezone,
  capabilities,
  density,
  expanded,
  canManage,
  onToggle,
  onChipClick,
  onOpenDetails,
  onViewActivity,
  onDownload,
  onRemoveUnissued,
}: {
  row: AssignedItemGroupRow;
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  density: AssignedItemRowDensity;
  expanded: boolean;
  canManage: boolean;
  onToggle: () => void;
  onChipClick: (contextId: string) => void;
  onOpenDetails: () => void;
  onViewActivity?: (() => void) | undefined;
  onDownload?: (() => void) | undefined;
  onRemoveUnissued?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  const isMobile = density === "mobile";
  const isPending = row.statusSummary.byStatus.PENDING > 0;
  const metaText = [row.item.category, row.item.description?.trim()]
    .filter(Boolean)
    .join(" · ");
  const { chips, moreCount } = getCollapsedChips(row, timezone);
  const status = resolveStatusContent(row, capabilities, timezone, t);
  const showDownload =
    capabilities.downloadEnabled && row.downloadableSummary !== null;

  const statusBlock = (
    <div className="flex flex-col items-end gap-px whitespace-nowrap text-right">
      <AssignedItemStatusLabel tone={status.tone}>
        {status.label}
      </AssignedItemStatusLabel>
      {status.subline ? (
        <span className="text-[11px] text-text-3 leading-tight">
          {status.subline}
        </span>
      ) : null}
    </div>
  );

  return (
    <div
      data-assigned-item-key={row.key}
      className={cn(
        "relative border-border-1 border-b px-4 hover:bg-hover",
        isMobile ? "py-3" : "py-2.5",
        isPending && "bg-status-yellow-soft/20",
      )}
    >
      {isPending ? (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px] bg-status-yellow-fg/70"
        />
      ) : null}

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={t(
            expanded
              ? "attendees.items.collapseAria"
              : "attendees.items.expandAria",
            { name: row.item.name },
          )}
          className="flex min-w-0 flex-1 items-start gap-2.5 rounded text-left"
        >
          <ChevronRightIcon
            className={cn(
              "mt-0.5 size-4 shrink-0 text-text-3 transition-transform",
              expanded && "rotate-90",
            )}
            aria-hidden
          />
          <AssignedItemGlyph
            icon={row.item.icon}
            color={row.item.color}
            size={28}
            className="mt-px"
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate font-medium text-foreground text-sm">
                {row.item.name}
              </span>
              {row.totalAssigned > 1 ? (
                <CountBadge count={row.totalAssigned} />
              ) : null}
            </span>
            {metaText ? (
              <span className="mt-px block truncate text-[11px] text-text-3">
                {metaText}
              </span>
            ) : null}
            {isMobile ? (
              <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px]">
                <AssignedItemStatusLabel tone={status.tone}>
                  {status.label}
                </AssignedItemStatusLabel>
                {status.subline ? (
                  <span className="text-text-3">· {status.subline}</span>
                ) : null}
              </span>
            ) : null}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {isMobile ? null : statusBlock}
          {showDownload ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t("attendees.items.downloadAria", {
                name: row.item.name,
              })}
              className="size-7 text-text-3 hover:text-foreground"
              onClick={onDownload}
            >
              <DownloadIcon className="size-4" aria-hidden />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t("attendees.items.inspectAria", {
              name: row.item.name,
            })}
            className="size-7 text-text-3 hover:text-foreground"
            onClick={onOpenDetails}
          >
            <InfoIcon className="size-4" aria-hidden />
          </Button>
          <AssignedItemGroupActionsMenu
            itemName={row.item.name}
            onViewDetails={onOpenDetails}
            onViewActivity={onViewActivity}
            onRemoveUnissued={canManage ? onRemoveUnissued : undefined}
          />
        </div>
      </div>

      {chips.length > 0 ? (
        <AssignedItemAllocationChips
          chips={chips}
          moreCount={moreCount}
          onChipClick={onChipClick}
          className="mt-1.5 pl-[3.625rem]"
        />
      ) : null}
    </div>
  );
};

const CountBadge = ({ count }: { count: number }) => {
  const t = useTranslation();
  return (
    <span
      role="img"
      aria-label={t("attendees.items.countBadgeAria", { count })}
      className="inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-surface-3 px-1.5 font-medium text-[10.5px] text-text-3 leading-none tabular-nums"
    >
      {count}
    </span>
  );
};

type StatusContent = {
  tone: AssignedItemGroupStatus;
  label: ReactNode;
  subline: string | null;
};

const issuedSummaryText = (
  summary: IssuedSummaryDisplay,
  t: ReturnType<typeof useTranslation>,
): string => {
  switch (summary.kind) {
    case "all":
      return t("attendees.items.allIssued");
    case "partial":
      return t("attendees.items.subline.issuedOfTotal", {
        issued: summary.issued,
        total: summary.total,
      });
    case "none":
      return t("attendees.items.subline.notIssued");
  }
};

/** Resolves the right-rail (and mobile inline) status label + sub-line. */
const resolveStatusContent = (
  row: AssignedItemGroupRow,
  capabilities: AssignedItemsCapabilities,
  timezone: string,
  t: ReturnType<typeof useTranslation>,
): StatusContent => {
  const display = getGroupStatusDisplay(row);
  const issued = getIssuedSummaryLabel(row, capabilities);
  const fulfilmentOrAssigned = issued
    ? issuedSummaryText(issued, t)
    : formatStatusSubline(row, capabilities, timezone, t);

  if (display.kind === "pendingReview") {
    return {
      tone: "PENDING",
      label: t("attendees.items.summary.pendingReview", {
        count: display.pending,
      }),
      subline: t("attendees.items.approvedPendingBreakdown", {
        approved: display.approved,
        pending: display.pending,
      }),
    };
  }
  if (display.kind === "mixed") {
    return {
      tone: "MIXED",
      label: t("attendees.items.status.mixed"),
      subline: fulfilmentOrAssigned,
    };
  }
  return {
    tone: display.status,
    label: t(
      ASSIGNED_ITEM_GROUP_STATUS_LABEL_KEY[display.status] as TranslationKey,
    ),
    subline: fulfilmentOrAssigned,
  };
};
