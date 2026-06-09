import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { PlusIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AssignedItemDetailsSheet,
  AssignItemsSheet,
  EditItemAllocationsSheet,
} from "@/modules/attendees/components/assigned-items/assigned-item-sheets";
import { AssignedItemsList } from "@/modules/attendees/components/assigned-items/assigned-items-list";
import {
  AssignedItemsToolbar,
  type FilterChipCounts,
} from "@/modules/attendees/components/assigned-items/assigned-items-toolbar";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import { filterAssignedItemGroups } from "@/modules/attendees/lib/assigned-items-filtering";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import { getAssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-summary";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
  AssignedItemsFilter,
  AssignedItemVariant,
  EventDateOption,
  EventDateRangeOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const EMPTY_FILTER: AssignedItemsFilter = {
  search: "",
  status: "all",
  eventDateIds: [],
};

type VariantEditState = {
  value: number;
  saving: boolean;
  error?: string | null | undefined;
};

/**
 * Full assigned-items management surface (Items tab): item-first grouped list,
 * nested variants, variant-scoped inline quantity edits, and right-side sheets
 * for assignment, allocation editing, and raw current assignment records.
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
  onVariantQuantityChange,
  onApproveVariant,
  onDeclineVariant,
  onRevokeVariant,
  onRevokeGroup,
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
  onVariantQuantityChange: (
    row: AssignedItemGroupRow,
    variant: AssignedItemVariant,
    quantity: number,
  ) => Promise<void>;
  onApproveVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onDeclineVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeVariant?: ((variant: AssignedItemVariant) => void) | undefined;
  onRevokeGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
}) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  const [filter, setFilter] = useState<AssignedItemsFilter>(EMPTY_FILTER);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [variantStates, setVariantStates] = useState<
    Map<string, VariantEditState>
  >(new Map());
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignInitialItemId, setAssignInitialItemId] = useState<string | null>(
    null,
  );
  const [editGroup, setEditGroup] = useState<AssignedItemGroupRow | null>(null);
  const [detailsGroup, setDetailsGroup] = useState<AssignedItemGroupRow | null>(
    null,
  );
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) clearTimeout(timer);
    },
    [],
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
      if (next.has(row.key)) {
        next.delete(row.key);
      } else {
        next.add(row.key);
      }
      return next;
    });
  };

  const openAssignSheet = (itemId: string | null = null) => {
    setAssignInitialItemId(itemId);
    setAssignOpen(true);
  };

  const handleVariantQuantityChange = (
    row: AssignedItemGroupRow,
    variant: AssignedItemVariant,
    quantity: number,
  ) => {
    const timer = timers.current.get(variant.key);
    if (timer) clearTimeout(timer);
    setVariantStates((current) => {
      const next = new Map(current);
      next.set(variant.key, { value: quantity, saving: true, error: null });
      return next;
    });
    timers.current.set(
      variant.key,
      setTimeout(() => {
        void onVariantQuantityChange(row, variant, quantity)
          .then(() => {
            setVariantStates((current) => {
              const next = new Map(current);
              next.delete(variant.key);
              return next;
            });
          })
          .catch((error) => {
            setVariantStates((current) => {
              const next = new Map(current);
              next.set(variant.key, {
                value: variant.quantity,
                saving: false,
                error:
                  error instanceof Error
                    ? error.message
                    : t("attendees.items.updateError"),
              });
              return next;
            });
          });
      }, 450),
    );
  };

  const toolbar = (
    <AssignedItemsToolbar
      filter={filter}
      onFilterChange={setFilter}
      counts={counts}
      summary={summary}
      eventDates={eventDates}
      showIssuedChip={groupedRows.some((group) => group.issuedDataAvailable)}
      showDownloadableChip={capabilities.downloadEnabled}
      canAssign={canManage}
      onAssign={() => openAssignSheet()}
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
                  onClick={() => openAssignSheet()}
                >
                  <PlusIcon className="size-3" aria-hidden />
                  {t("attendees.items.addItem")}
                </Button>
              ) : undefined
            }
          />
        </div>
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
      </>
    );
  }

  return (
    <>
      {toolbar}

      {filteredRows.length === 0 ? (
        <div className="px-4 py-6">
          <AttendeeSectionEmpty label={t("attendees.items.noFilterResults")} />
        </div>
      ) : (
        <AssignedItemsList
          rows={filteredRows}
          timezone={timezone}
          capabilities={capabilities}
          density={isDesktop ? "desktop" : "mobile"}
          canManage={canManage}
          expandedKeys={expandedKeys}
          variantStates={variantStates}
          onToggleGroup={toggleGroup}
          onOpenAssign={(row) => openAssignSheet(row.item.id)}
          onOpenEditGroup={setEditGroup}
          onOpenDetails={setDetailsGroup}
          onVariantQuantityChange={handleVariantQuantityChange}
          onApproveVariant={
            capabilities.canManageApprovals && canManage
              ? onApproveVariant
              : undefined
          }
          onDeclineVariant={
            capabilities.canManageApprovals && canManage
              ? onDeclineVariant
              : undefined
          }
          onRevokeVariant={
            capabilities.canManageApprovals && canManage
              ? onRevokeVariant
              : undefined
          }
          onRevokeGroup={
            capabilities.canManageApprovals && canManage
              ? onRevokeGroup
              : undefined
          }
        />
      )}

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
      <EditItemAllocationsSheet
        group={editGroup}
        open={editGroup !== null}
        onOpenChange={(next) => {
          if (!next) setEditGroup(null);
        }}
        variantStates={variantStates}
        onQuantityChange={(variant, quantity) => {
          if (!editGroup) return;
          handleVariantQuantityChange(editGroup, variant, quantity);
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
