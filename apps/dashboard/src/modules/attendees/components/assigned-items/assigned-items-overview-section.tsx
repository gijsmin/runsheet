import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { AssignItemsSheet } from "@/modules/attendees/components/assigned-items/assigned-item-sheets";
import { AssignedItemsList } from "@/modules/attendees/components/assigned-items/assigned-items-list";
import { AssignedItemsSummaryLine } from "@/modules/attendees/components/assigned-items/assigned-items-summary-line";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import { sortOverviewPreviewRows } from "@/modules/attendees/lib/assigned-items-approval";
import { OVERVIEW_PREVIEW_ROW_CAP } from "@/modules/attendees/lib/assigned-items-constants";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import { computeAssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-summary";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Overview-tab assigned-items preview: a capped (max 5) grouped list with the
 * summary line, an Assign action, and a "View all" link to the Items tab. The
 * rows reuse the same `AssignedItemsList` the Items tab renders (expand-to-edit,
 * allocation chips, ⓘ details, ⋯ menu) — only sorted needs-attention first,
 * capped, and wrapped in the preview card. When the viewer can manage items,
 * Assign uses the same sheet as the Items tab.
 */
export const AssignedItemsOverviewSection = ({
  assignedItems,
  eligibleItems,
  timezone,
  capabilities,
  approvalEnabled,
  canManage,
  attendeeName,
  attendeeDisplayId,
  onAssign,
  onViewAll,
  onSaveAllocations,
  onRemoveAll,
  onViewActivity,
}: {
  assignedItems: readonly GroupableAssignedItem[];
  eligibleItems: readonly AssignableItemOption[];
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  approvalEnabled: boolean;
  canManage: boolean;
  attendeeName: string;
  attendeeDisplayId?: string | undefined;
  onAssign: (specs: AssignSpec[]) => void;
  onViewAll: () => void;
  onSaveAllocations: (
    row: AssignedItemGroupRow,
    desired: ReadonlyMap<string, number>,
  ) => Promise<boolean>;
  onRemoveAll: (row: AssignedItemGroupRow) => Promise<boolean>;
  onViewActivity?: ((row: AssignedItemGroupRow) => void) | undefined;
}) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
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

  const assignSheet = (
    <AssignItemsSheet
      open={assignOpen}
      onOpenChange={setAssignOpen}
      attendeeName={attendeeName}
      attendeeDisplayId={attendeeDisplayId}
      eligibleItems={eligibleItems}
      existingGroups={rows}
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
          {assignSheet}
        </>
      ) : (
        <>
          <div className="overflow-hidden rounded-md border border-border-2 bg-surface">
            {/* Same grouped rows as the Items tab; the card supplies the frame so
                the list skips its own top border. */}
            <AssignedItemsList
              className=""
              rows={visibleRows}
              timezone={timezone}
              capabilities={capabilities}
              density={isDesktop ? "desktop" : "mobile"}
              canManage={canManage}
              onSaveAllocations={onSaveAllocations}
              onRemoveAll={onRemoveAll}
              onViewActivity={onViewActivity}
            />
            {/* Divider comes from the last row's border-b; the footer adds none
                (avoids a double border). */}
            <Button
              type="button"
              variant="ghost"
              onClick={onViewAll}
              className="h-auto w-full justify-center gap-1 rounded-none border-t-border py-2 font-medium text-brand text-xs hover:bg-hover hover:text-brand"
            >
              {t("attendees.items.viewAssignedItems")}
              <ChevronRightIcon className="size-3.5" aria-hidden />
            </Button>
          </div>

          {/* Summary count sits below the list (design feedback 2026-06-05). */}
          <div className="mt-2">
            <AssignedItemsSummaryLine summary={summary} />
          </div>

          {assignSheet}
        </>
      )}
    </DrawerSection>
  );
};
