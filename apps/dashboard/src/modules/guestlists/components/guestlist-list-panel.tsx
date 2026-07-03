import { closestCenter, DndContext, DragOverlay } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { SparklesIcon } from "lucide-react";
import { useMemo } from "react";
import { WorkspaceListSearchAndTabs } from "@/components/layout/workspace-list-search-and-tabs";
import { useSortableListReorder } from "@/lib/sortable-list-reorder";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import { GuestlistEmptyState } from "@/modules/guestlists/components/guestlist-empty-state";
import {
  GuestlistListRow,
  GuestlistRowDragPreview,
} from "@/modules/guestlists/components/guestlist-list-row";
import { GuestlistsListHeader } from "@/modules/guestlists/components/guestlists-list-header";

export type GuestlistFilter = "active" | "archived" | "all";

const FILTER_VALUES: readonly GuestlistFilter[] = ["active", "archived", "all"];

type GuestlistListPanelProps = {
  guestlists: readonly GuestlistRecord[];
  filteredGuestlists: readonly GuestlistRecord[];
  activeGuestlistId: string | null;
  search: string;
  filter: GuestlistFilter;
  activeCount: number;
  archivedCount: number;
  isArchivedEvent: boolean;
  viewOnly: boolean;
  canCreate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  limitReached: boolean;
  fetching: boolean;
  hasError: boolean;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: GuestlistFilter) => void;
  onSelect: (guestlistId: string) => void;
  onCreate: () => void;
  onArchive: (guestlistId: string) => void;
  onRestore: (guestlistId: string) => void;
  /** May return a promise; the hook awaits it so the optimistic reorder reverts on error. */
  onReorder: (guestlistIds: string[]) => void;
};

/** Main-pane list for selecting, filtering, and reordering guestlists. */
export const GuestlistListPanel = ({
  guestlists,
  filteredGuestlists,
  activeGuestlistId,
  search,
  filter,
  activeCount,
  archivedCount,
  isArchivedEvent,
  viewOnly,
  canCreate,
  canArchive,
  canRestore,
  canReorder,
  limitReached,
  fetching,
  hasError,
  onSearchChange,
  onFilterChange,
  onSelect,
  onCreate,
  onArchive,
  onRestore,
  onReorder,
}: GuestlistListPanelProps) => {
  const t = useTranslation();
  const activeGuestlists = useMemo(
    () => guestlists.filter((guestlist) => guestlist.status === "ACTIVE"),
    [guestlists],
  );
  const {
    sensors,
    activeDragItem: activeDragGuestlist,
    onDragStart,
    onDragCancel,
    onDragEnd,
    move,
    orderItems,
  } = useSortableListReorder({
    allItems: guestlists,
    reorderableItems: activeGuestlists,
    getId: byId,
    onReorder,
  });
  // Render in optimistic order so a reorder lands instantly (reverts on error).
  const displayGuestlists = orderItems(filteredGuestlists);
  const showLoading = fetching && guestlists.length === 0;

  return (
    <>
      <GuestlistsListHeader
        isArchivedEvent={isArchivedEvent}
        viewOnly={viewOnly}
      />

      <div className="flex items-center gap-2 border-border-1 border-b px-4 py-2.5">
        <h2 className="font-semibold text-sm text-foreground">
          {t("guestlists.list.title")}
        </h2>
        <span className="text-text-3 text-xs">
          {t("guestlists.list.activeCount", { count: activeCount })}
          {" · "}
          {t("guestlists.list.archivedCount", { count: archivedCount })}
        </span>
      </div>

      <WorkspaceListSearchAndTabs
        search={search}
        filter={filter}
        filterValues={FILTER_VALUES}
        searchPlaceholder={t("guestlists.list.searchPlaceholder")}
        filterAriaLabel={t("guestlists.filters.label")}
        getFilterLabel={(value) => filterLabel(value, t)}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
      />

      <WorkspacePaneBody>
        {showLoading ? (
          <div className="p-6 text-text-2">{t("guestlists.list.loading")}</div>
        ) : hasError ? (
          <AlertMessage tone="error" className="m-4">
            {t("guestlists.list.error")}
          </AlertMessage>
        ) : filteredGuestlists.length === 0 ? (
          <GuestlistEmptyState
            hasGuestlists={guestlists.length > 0}
            filter={filter}
            search={search}
            canCreate={canCreate}
            limitReached={limitReached}
            onCreate={onCreate}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={onDragStart}
            onDragCancel={onDragCancel}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={displayGuestlists.map(byId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col">
                {displayGuestlists.map((guestlist) => (
                  <GuestlistListRow
                    key={guestlist.id}
                    guestlist={guestlist}
                    selected={guestlist.id === activeGuestlistId}
                    canArchive={canArchive}
                    canRestore={canRestore}
                    canReorder={
                      canReorder && guestlist.status === "ACTIVE" && !search
                    }
                    onSelect={() => onSelect(guestlist.id)}
                    onArchive={() => onArchive(guestlist.id)}
                    onRestore={() => onRestore(guestlist.id)}
                    onMoveUp={() => move(guestlist.id, -1)}
                    onMoveDown={() => move(guestlist.id, 1)}
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay>
              {activeDragGuestlist ? (
                <GuestlistRowDragPreview guestlist={activeDragGuestlist} />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </WorkspacePaneBody>

      {limitReached ? (
        <div className="border-border-1 border-t p-2.5">
          <div className="flex items-center gap-2.5 rounded-lg border border-brand/20 bg-brand-soft p-2.5 text-brand-soft-fg">
            <SparklesIcon className="size-3.5" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-xs">
                {t("guestlists.plan.limitTitle")}
              </p>
              <p>{t("guestlists.plan.limitShortDescription")}</p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

const byId = (guestlist: GuestlistRecord): string => guestlist.id;

type Translate = ReturnType<typeof useTranslation>;

const filterLabel = (filter: GuestlistFilter, t: Translate): string => {
  switch (filter) {
    case "active":
      return t("guestlists.filters.active");
    case "archived":
      return t("guestlists.filters.archived");
    case "all":
      return t("guestlists.filters.all");
  }
};
