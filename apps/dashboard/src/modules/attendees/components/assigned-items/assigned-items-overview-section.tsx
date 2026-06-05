import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import {
  AssignedItemEditForm,
  type EditSubmit,
} from "@/modules/attendees/components/assigned-items/assigned-item-edit-form";
import { AssignedItemInspect } from "@/modules/attendees/components/assigned-items/assigned-item-inspect";
import { AssignedItemRow } from "@/modules/attendees/components/assigned-items/assigned-item-row";
import { AssignedItemsSummaryLine } from "@/modules/attendees/components/assigned-items/assigned-items-summary-line";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import { sortOverviewPreviewRows } from "@/modules/attendees/lib/assigned-items-approval";
import { OVERVIEW_PREVIEW_ROW_CAP } from "@/modules/attendees/lib/assigned-items-constants";
import {
  formatRowDateLabel,
  formatStatusSubline,
} from "@/modules/attendees/lib/assigned-items-display";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type {
  AssignmentIntent,
  AssignSpec,
} from "@/modules/attendees/lib/assigned-items-orchestration";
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
 * summary line, an Assign action, and a "View all" link to the Items tab. When
 * edit handlers are supplied and the viewer can manage items, a row click opens
 * the same inline edit form as the Items tab (the info icon still opens inspect);
 * otherwise the row click opens inspect. No filters, no search.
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
  busy = false,
  onAssign,
  onEditSubmit,
  onRemoveGroup,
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
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
  /** Persists an inline edit; when omitted, a row click opens inspect instead. */
  onEditSubmit?:
    | ((
        row: AssignedItemGroupRow,
        submit: EditSubmit,
        intent: AssignmentIntent,
      ) => void)
    | undefined;
  onRemoveGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onViewAll: () => void;
  onDownload?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDownloadCopy?: ((copyId: string) => void) | undefined;
}) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  const [inspectRow, setInspectRow] = useState<AssignedItemGroupRow | null>(
    null,
  );
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);

  // Row click edits inline (like the Items tab) when the viewer can manage and
  // an edit handler is wired; otherwise it opens inspect.
  const canEditInline = canManage && !!onEditSubmit;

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

  const isEmpty = rows.length === 0;
  const assignButton = canManage ? (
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
  ) : undefined;

  return (
    <DrawerSection
      title={t("attendees.items.sectionTitle")}
      // When empty, the add action lives inside the empty row; otherwise it sits
      // in the section header next to the list.
      action={isEmpty ? undefined : assignButton}
    >
      {isEmpty ? (
        <>
          <AttendeeSectionEmpty
            label={t("attendees.items.emptyTitle")}
            action={assignButton}
          />
          {assignDialog}
        </>
      ) : (
        <>
          <div className="overflow-hidden rounded-[10px] border border-border-2 bg-surface">
            {visibleRows.map((row) => {
              const isEditing = editingKey === row.key;
              return (
                <Fragment key={row.key}>
                  <AssignedItemRow
                    row={row}
                    density={isDesktop ? "overview" : "mobile"}
                    selected={isEditing}
                    dateLabel={formatRowDateLabel(row, timezone)}
                    statusSubline={formatStatusSubline(
                      row,
                      capabilities,
                      timezone,
                      t,
                    )}
                    onRowClick={
                      canEditInline
                        ? () => {
                            setInspectRow(null);
                            setEditingKey(row.key);
                          }
                        : () => setInspectRow(row)
                    }
                    onInspect={() => setInspectRow(row)}
                    onDownload={
                      capabilities.downloadEnabled && row.downloadableSummary
                        ? () => onDownload?.(row)
                        : undefined
                    }
                    downloadVariant={row.quantity > 1 ? "wide" : "icon"}
                  />
                  {isEditing && onEditSubmit ? (
                    <AssignedItemEditForm
                      row={row}
                      eligibleItems={eligibleItems}
                      ranges={ranges}
                      capabilities={capabilities}
                      approvalEnabled={approvalEnabled}
                      busy={busy}
                      layout={isDesktop ? "desktop" : "mobile"}
                      onCancel={() => setEditingKey(null)}
                      onRemove={() => {
                        onRemoveGroup?.(row);
                        setEditingKey(null);
                      }}
                      onSubmit={(submit, intent) => {
                        onEditSubmit(row, submit, intent);
                        setEditingKey(null);
                      }}
                    />
                  ) : null}
                </Fragment>
              );
            })}
            {/* Divider comes from the last row's border-b; the footer adds none
                (avoids a double border). */}
            <Button
              type="button"
              variant="ghost"
              onClick={onViewAll}
              className="h-auto w-full justify-center gap-1 rounded-none py-2 font-medium text-brand text-xs hover:bg-hover hover:text-brand"
            >
              {t("attendees.items.viewAssignedItems")}
              <ChevronRightIcon className="size-3.5" aria-hidden />
            </Button>
          </div>

          {/* Summary count sits below the list (design feedback 2026-06-05). */}
          <div className="mt-2">
            <AssignedItemsSummaryLine summary={summary} />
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
