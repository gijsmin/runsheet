import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { ChevronRightIcon, PackageIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import { AssignedItemInspect } from "@/modules/attendees/components/assigned-items/assigned-item-inspect";
import { AssignedItemRow } from "@/modules/attendees/components/assigned-items/assigned-item-row";
import { AssignedItemsSummaryLine } from "@/modules/attendees/components/assigned-items/assigned-items-summary-line";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";
import { sortOverviewPreviewRows } from "@/modules/attendees/lib/assigned-items-approval";
import { OVERVIEW_PREVIEW_ROW_CAP } from "@/modules/attendees/lib/assigned-items-constants";
import {
  formatRowDateLabel,
  formatStatusSubline,
} from "@/modules/attendees/lib/assigned-items-display";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import { computeAssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-summary";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
  EventDateRangeOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Overview-tab assigned-items preview: a capped (max 5) flat list with the
 * summary line, an Assign action, and a "View all" link to the Items tab. Rows
 * open the inspect dialog/sheet — no inline edit, no filters, no search.
 */
export const AssignedItemsOverviewSection = ({
  assignedItems,
  eligibleItems,
  ranges,
  timezone,
  capabilities,
  approvalEnabled,
  canManage,
  attendeeName,
  attendeeDisplayId,
  onAssign,
  onViewAll,
  onDownload,
  onDownloadCopy,
}: {
  assignedItems: readonly GroupableAssignedItem[];
  eligibleItems: readonly AssignableItemOption[];
  ranges?: readonly EventDateRangeOption[] | undefined;
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  approvalEnabled: boolean;
  canManage: boolean;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  onAssign: (specs: AssignSpec[]) => void;
  onViewAll: () => void;
  onDownload?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDownloadCopy?: ((copyId: string) => void) | undefined;
}) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  const [inspectRow, setInspectRow] = useState<AssignedItemGroupRow | null>(
    null,
  );
  const [assignOpen, setAssignOpen] = useState(false);

  const rows = useMemo(
    () =>
      groupAssignedItems(assignedItems).filter(
        (row) => row.statusSummary.total > row.statusSummary.byStatus.REVOKED,
      ),
    [assignedItems],
  );
  const summary = useMemo(() => computeAssignedItemsSummary(rows), [rows]);
  // Surface needs-attention rows (pending → approved → declined) first, then cap.
  const visibleRows = useMemo(
    () => sortOverviewPreviewRows(rows).slice(0, OVERVIEW_PREVIEW_ROW_CAP),
    [rows],
  );

  const assignDialog = (
    <AssignItemDialog
      open={assignOpen}
      onOpenChange={setAssignOpen}
      attendeeName={attendeeName}
      attendeeDisplayId={attendeeDisplayId}
      eligibleItems={eligibleItems}
      ranges={ranges}
      approvalEnabled={approvalEnabled}
      canApprove={capabilities.canApproveAssignments}
      onAssign={(specs) => {
        onAssign(specs);
        setAssignOpen(false);
      }}
    />
  );

  return (
    <DrawerSection
      title={t("attendees.items.sectionTitle")}
      action={
        canManage ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 gap-1 px-2 text-brand text-xs hover:text-brand-hover"
            onClick={() => setAssignOpen(true)}
          >
            <PlusIcon className="size-3" aria-hidden />
            {t("attendees.items.addItem")}
          </Button>
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <>
          <AttendeeTabEmptyState
            icon={<PackageIcon aria-hidden />}
            title={t("attendees.items.emptyTitle")}
            description={t("attendees.items.emptyDescription")}
          />
          {assignDialog}
        </>
      ) : (
        <>
          <div className="mb-2">
            <AssignedItemsSummaryLine summary={summary} />
          </div>
          <div className="overflow-hidden rounded-[10px] border border-border-2">
            {visibleRows.map((row) => (
              <AssignedItemRow
                key={row.key}
                row={row}
                density={isDesktop ? "overview" : "mobile"}
                dateLabel={formatRowDateLabel(row, timezone)}
                statusSubline={formatStatusSubline(
                  row,
                  capabilities,
                  timezone,
                  t,
                )}
                onRowClick={() => setInspectRow(row)}
                onInspect={() => setInspectRow(row)}
                onDownload={
                  capabilities.downloadEnabled && row.downloadableSummary
                    ? () => onDownload?.(row)
                    : undefined
                }
                downloadVariant={row.quantity > 1 ? "wide" : "icon"}
              />
            ))}
            <button
              type="button"
              onClick={onViewAll}
              className="flex w-full items-center justify-center gap-1 border-border-1 border-t py-2 font-medium text-brand text-xs hover:bg-hover"
            >
              {t("attendees.items.viewAssignedItems")}
              <ChevronRightIcon className="size-3.5" aria-hidden />
            </button>
          </div>

          <AssignedItemInspect
            row={inspectRow}
            open={inspectRow !== null}
            onOpenChange={(next) => {
              if (!next) setInspectRow(null);
            }}
            capabilities={capabilities}
            timezone={timezone}
            onDownloadAll={onDownload}
            onDownloadCopy={onDownloadCopy}
          />
          {assignDialog}
        </>
      )}
    </DrawerSection>
  );
};
