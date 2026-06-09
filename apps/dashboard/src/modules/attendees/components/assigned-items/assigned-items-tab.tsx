import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AssignedItemDetailsSheet,
  AssignItemsSheet,
} from "@/modules/attendees/components/assigned-items/assigned-item-sheets";
import { AssignedItemsEmptyState } from "@/modules/attendees/components/assigned-items/assigned-items-empty";
import {
  type AllocationFocus,
  AssignedItemsList,
} from "@/modules/attendees/components/assigned-items/assigned-items-list";
import {
  AssignedItemsToolbar,
  type FilterChipCounts,
} from "@/modules/attendees/components/assigned-items/assigned-items-toolbar";
import { filterAssignedItemGroups } from "@/modules/attendees/lib/assigned-items-filtering";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import { getAssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-summary";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
  AssignedItemsFilter,
  EventDateOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const EMPTY_FILTER: AssignedItemsFilter = {
  search: "",
  status: "all",
  eventDateIds: [],
};

/**
 * Full assigned-items management surface (Items tab): item-first grouped list,
 * collapsed allocation chips, and an inline per-date allocation editor with an
 * explicit save model. Quantity edits / removals reuse the existing
 * `assignItem` / `removeAssignedItem` mutations through the parent callbacks.
 */
export const AssignedItemsTab = ({
  assignedItems,
  eligibleItems,
  eventDates,
  timezone,
  capabilities,
  approvalEnabled,
  canManage,
  attendeeName,
  attendeeDisplayId,
  busy = false,
  onAssign,
  onSaveAllocations,
  onRemoveAll,
  onViewActivity,
}: {
  assignedItems: readonly GroupableAssignedItem[];
  eligibleItems: readonly AssignableItemOption[];
  eventDates: readonly EventDateOption[];
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  approvalEnabled: boolean;
  canManage: boolean;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  busy?: boolean | undefined;
  onAssign: (specs: AssignSpec[]) => void;
  onSaveAllocations: (
    row: AssignedItemGroupRow,
    desired: ReadonlyMap<string, number>,
  ) => Promise<boolean>;
  onRemoveAll: (row: AssignedItemGroupRow) => Promise<boolean>;
  onViewActivity?: ((row: AssignedItemGroupRow) => void) | undefined;
}) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  const density = isDesktop ? "desktop" : "mobile";
  const [filter, setFilter] = useState<AssignedItemsFilter>(EMPTY_FILTER);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<AllocationFocus | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignInitialItemId, setAssignInitialItemId] = useState<string | null>(
    null,
  );
  const [detailsGroup, setDetailsGroup] = useState<AssignedItemGroupRow | null>(
    null,
  );

  const groupedRows = useMemo(
    () => groupAssignedItems(assignedItems),
    [assignedItems],
  );
  const filteredRows = useMemo(
    () => filterAssignedItemGroups(groupedRows, filter),
    [groupedRows, filter],
  );
  const summary = useMemo(
    () => getAssignedItemsSummary(groupedRows, filteredRows, filter),
    [groupedRows, filteredRows, filter],
  );
  const counts = useMemo<FilterChipCounts>(
    () => ({
      pending: groupedRows.filter(
        (group) => group.statusSummary.byStatus.PENDING > 0,
      ).length,
      approved: groupedRows.filter(
        (group) => group.statusSummary.byStatus.APPROVED > 0,
      ).length,
      declined: groupedRows.filter(
        (group) => group.statusSummary.byStatus.DECLINED > 0,
      ).length,
      mixed: groupedRows.filter((group) => group.status === "MIXED").length,
      issued: groupedRows.filter((group) => group.totalIssued > 0).length,
      downloadable: capabilities.downloadEnabled
        ? groupedRows.filter((group) => group.downloadableSummary).length
        : 0,
    }),
    [groupedRows, capabilities.downloadEnabled],
  );

  const toggleGroup = (row: AssignedItemGroupRow) => {
    setExpandedKeys((current) => {
      const next = new Set(current);
      if (next.has(row.key)) next.delete(row.key);
      else next.add(row.key);
      return next;
    });
  };

  const focusChip = (row: AssignedItemGroupRow, contextId: string) => {
    setExpandedKeys((current) => new Set(current).add(row.key));
    setFocus((current) => ({
      rowKey: row.key,
      contextKey: contextId,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  };

  const openAssignSheet = (itemId: string | null = null) => {
    setAssignInitialItemId(itemId);
    setAssignOpen(true);
  };

  const searchActive = filter.search.trim().length > 0;

  const toolbar = (
    <AssignedItemsToolbar
      filter={filter}
      onFilterChange={setFilter}
      counts={counts}
      summary={summary}
      eventDates={eventDates}
      showIssuedChip={groupedRows.some((group) => group.issuedDataAvailable)}
      showDownloadableChip={capabilities.downloadEnabled}
      canAssign={canManage && isDesktop}
      onAssign={() => openAssignSheet()}
    />
  );

  return (
    <>
      {toolbar}

      {groupedRows.length === 0 ? (
        <AssignedItemsEmptyState
          variant="none"
          canManage={canManage}
          onAssign={() => openAssignSheet()}
        />
      ) : filteredRows.length === 0 ? (
        <AssignedItemsEmptyState
          variant={searchActive ? "search" : "filter"}
          query={filter.search}
          onClearSearch={() => setFilter({ ...filter, search: "" })}
          onClearFilters={() => setFilter(EMPTY_FILTER)}
        />
      ) : (
        <AssignedItemsList
          rows={filteredRows}
          timezone={timezone}
          capabilities={capabilities}
          density={density}
          canManage={canManage}
          expandedKeys={expandedKeys}
          focus={focus}
          onToggleGroup={toggleGroup}
          onChipClick={focusChip}
          onOpenDetails={setDetailsGroup}
          onViewActivity={onViewActivity}
          onSaveAllocations={onSaveAllocations}
          onRemoveAll={onRemoveAll}
        />
      )}

      {!isDesktop && canManage ? (
        <div className="sticky bottom-0 z-10 border-border-1 border-t bg-canvas px-4 py-3">
          <Button
            type="button"
            className="w-full"
            onClick={() => openAssignSheet()}
          >
            <PlusIcon data-icon="inline-start" aria-hidden />
            {t("attendees.items.addItem")}
          </Button>
        </div>
      ) : null}

      <AssignItemsSheet
        open={assignOpen}
        onOpenChange={setAssignOpen}
        attendeeName={attendeeName}
        attendeeDisplayId={attendeeDisplayId}
        eligibleItems={eligibleItems}
        existingGroups={groupedRows}
        initialItemId={assignInitialItemId}
        approvalEnabled={approvalEnabled}
        canApprove={capabilities.canApproveAssignments}
        busy={busy}
        onAssign={(specs) => {
          onAssign(specs);
          setAssignOpen(false);
        }}
      />
      <AssignedItemDetailsSheet
        group={detailsGroup}
        open={detailsGroup !== null}
        onOpenChange={(next) => {
          if (!next) setDetailsGroup(null);
        }}
        timezone={timezone}
      />
    </>
  );
};
