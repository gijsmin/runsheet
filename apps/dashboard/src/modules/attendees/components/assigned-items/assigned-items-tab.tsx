import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import {
  AssignedItemEditForm,
  type EditSubmit,
} from "@/modules/attendees/components/assigned-items/assigned-item-edit-form";
import { AssignedItemInspect } from "@/modules/attendees/components/assigned-items/assigned-item-inspect";
import { AssignedItemsList } from "@/modules/attendees/components/assigned-items/assigned-items-list";
import {
  AssignedItemsToolbar,
  type FilterChipCounts,
} from "@/modules/attendees/components/assigned-items/assigned-items-toolbar";
import { ResponsiveModal } from "@/modules/attendees/components/assigned-items/responsive-modal";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import { formatRowDateLabel } from "@/modules/attendees/lib/assigned-items-display";
import { filterAssignedItemRows } from "@/modules/attendees/lib/assigned-items-filtering";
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
  AssignedItemsFilter,
  EventDateOption,
  EventDateRangeOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const EMPTY_FILTER: AssignedItemsFilter = {
  search: "",
  status: "all",
  eventDateIds: [],
};

/**
 * Full assigned-items management surface (Items tab): toolbar + flat grouped
 * list + inline edit (desktop) / edit sheet (mobile) + assign + inspect. UI
 * state lives here; the assign/edit/remove orchestration is delegated to the
 * container so the multiple assign/remove calls run as one operation.
 */
export const AssignedItemsTab = ({
  assignedItems,
  eligibleItems,
  eventDates,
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
  onApproveGroup,
  onDeclineGroup,
  onRevokeGroup,
  onRestoreGroup,
  onDownload,
  onDownloadCopy,
}: {
  assignedItems: readonly GroupableAssignedItem[];
  eligibleItems: readonly AssignableItemOption[];
  eventDates: readonly EventDateOption[];
  ranges?: readonly EventDateRangeOption[] | undefined;
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  approvalEnabled: boolean;
  canManage: boolean;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
  onEditSubmit: (
    row: AssignedItemGroupRow,
    submit: EditSubmit,
    intent: AssignmentIntent,
  ) => void;
  onRemoveGroup: (row: AssignedItemGroupRow) => void;
  onApproveGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDeclineGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onRevokeGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onRestoreGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDownload?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDownloadCopy?: ((copyId: string) => void) | undefined;
}) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  const [filter, setFilter] = useState<AssignedItemsFilter>(EMPTY_FILTER);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [inspectRow, setInspectRow] = useState<AssignedItemGroupRow | null>(
    null,
  );
  const [assignOpen, setAssignOpen] = useState(false);

  const groupedRows = useMemo(
    () => groupAssignedItems(assignedItems),
    [assignedItems],
  );
  const filteredRows = useMemo(
    () => filterAssignedItemRows(groupedRows, filter),
    [groupedRows, filter],
  );
  const summary = useMemo(
    () => computeAssignedItemsSummary(filteredRows),
    [filteredRows],
  );
  const counts = useMemo<FilterChipCounts>(
    () => ({
      pending: groupedRows.filter((r) => r.statusSummary.byStatus.PENDING > 0)
        .length,
      approved: groupedRows.filter((r) => r.statusSummary.byStatus.APPROVED > 0)
        .length,
      declined: groupedRows.filter((r) => r.statusSummary.byStatus.DECLINED > 0)
        .length,
      downloadable: capabilities.downloadEnabled
        ? groupedRows.filter((r) => r.downloadableSummary).length
        : 0,
    }),
    [groupedRows, capabilities.downloadEnabled],
  );

  const editingRow = filteredRows.find((row) => row.key === editingKey) ?? null;

  const openEdit = (row: AssignedItemGroupRow) => {
    setInspectRow(null);
    setEditingKey(row.key);
  };
  const closeEdit = () => setEditingKey(null);

  const handleEditSubmit = (
    row: AssignedItemGroupRow,
    submit: EditSubmit,
    intent: AssignmentIntent,
  ) => {
    onEditSubmit(row, submit, intent);
    closeEdit();
  };

  const editForm = editingRow ? (
    <AssignedItemEditForm
      row={editingRow}
      eligibleItems={eligibleItems}
      ranges={ranges}
      capabilities={capabilities}
      approvalEnabled={approvalEnabled}
      busy={busy}
      layout={isDesktop ? "desktop" : "mobile"}
      onCancel={closeEdit}
      onRemove={() => {
        onRemoveGroup(editingRow);
        closeEdit();
      }}
      onSubmit={(submit, intent) =>
        handleEditSubmit(editingRow, submit, intent)
      }
    />
  ) : null;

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
      busy={busy}
      onAssign={(specs) => {
        onAssign(specs);
        setAssignOpen(false);
      }}
    />
  );

  const toolbar = (
    <AssignedItemsToolbar
      filter={filter}
      onFilterChange={setFilter}
      counts={counts}
      summary={summary}
      eventDates={eventDates}
      showDownloadableChip={capabilities.downloadEnabled}
      canAssign={canManage}
      onAssign={() => setAssignOpen(true)}
    />
  );

  if (groupedRows.length === 0) {
    return (
      <>
        {toolbar}
        <div className="px-4 py-4">
          <AttendeeSectionEmpty
            label={t("attendees.items.emptyTitle")}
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
          />
        </div>
        {assignDialog}
      </>
    );
  }

  return (
    <>
      {toolbar}

      <AssignedItemsList
        rows={filteredRows}
        timezone={timezone}
        capabilities={capabilities}
        density={isDesktop ? "desktop" : "mobile"}
        canManage={canManage}
        editingKey={isDesktop ? editingKey : null}
        editForm={isDesktop ? editForm : null}
        onRowClick={
          canManage ? (row) => openEdit(row) : (row) => setInspectRow(row)
        }
        onInspect={(row) => setInspectRow(row)}
        onDownload={onDownload}
        onRemove={canManage ? onRemoveGroup : undefined}
        onApproveGroup={onApproveGroup}
        onDeclineGroup={onDeclineGroup}
        onRevokeGroup={onRevokeGroup}
        onRestoreGroup={onRestoreGroup}
      />

      {/* Mobile edit lives in a bottom sheet. */}
      {!isDesktop ? (
        <ResponsiveModal
          open={editingRow !== null}
          onOpenChange={(next) => {
            if (!next) closeEdit();
          }}
          ariaTitle={editingRow ? editingRow.item.name : ""}
        >
          {editingRow ? (
            <>
              <div className="border-border-1 border-b px-4 py-3">
                <div className="font-medium text-foreground text-sm">
                  {t("attendees.items.editTitle")}
                </div>
                <div className="text-[11.5px] text-text-3">
                  {editingRow.quantity}× {editingRow.item.name}
                  {formatRowDateLabel(editingRow, timezone)
                    ? ` · ${formatRowDateLabel(editingRow, timezone)}`
                    : ""}
                </div>
              </div>
              {editForm}
            </>
          ) : null}
        </ResponsiveModal>
      ) : null}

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
  );
};
