import { closestCenter, DndContext, DragOverlay } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { useMemo } from "react";
import { WorkspaceListSearchAndTabs } from "@/components/layout/workspace-list-search-and-tabs";
import { useSortableListReorder } from "@/lib/sortable-list-reorder";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemListRow } from "@/modules/items/components/item-list-row";
import { ItemsEmptyState } from "@/modules/items/components/items-empty-state";
import { ItemsListHeader } from "@/modules/items/components/items-list-header";
import { ItemsSkeletonState } from "@/modules/items/components/items-skeleton-state";
import type { ItemFilter } from "@/modules/items/components/types";
import { itemMetadataLine } from "@/modules/items/lib/item-labels";

const FILTER_VALUES: readonly ItemFilter[] = ["active", "archived", "all"];

type ItemsListPanelProps = {
  items: readonly ItemRecord[];
  filteredItems: readonly ItemRecord[];
  activeItemId: string | null;
  search: string;
  filter: ItemFilter;
  canCreate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  isArchivedEvent: boolean;
  viewOnly: boolean;
  fetching: boolean;
  hasError: boolean;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: ItemFilter) => void;
  onSelect: (itemId: string) => void;
  onCreate: () => void;
  onArchive: (itemId: string) => void;
  onRestore: (itemId: string) => void;
  /** May return a promise; the hook awaits it so the optimistic reorder reverts on error. */
  onReorder: (itemIds: string[]) => void;
};

export const ItemsListPanel = ({
  items,
  filteredItems,
  activeItemId,
  search,
  filter,
  canCreate,
  canArchive,
  canRestore,
  canReorder,
  isArchivedEvent,
  viewOnly,
  fetching,
  hasError,
  onSearchChange,
  onFilterChange,
  onSelect,
  onCreate,
  onArchive,
  onRestore,
  onReorder,
}: ItemsListPanelProps) => {
  const t = useTranslation();
  const activeItems = useMemo(
    () => items.filter((item) => item.status === "ACTIVE"),
    [items],
  );
  const {
    sensors,
    activeDragItem,
    onDragStart,
    onDragCancel,
    onDragEnd,
    move,
    orderItems,
  } = useSortableListReorder({
    allItems: items,
    reorderableItems: activeItems,
    getId: byId,
    onReorder,
  });
  // Render in optimistic order so a reorder lands instantly (reverts on error).
  const displayItems = orderItems(filteredItems);
  const showLoading = fetching && items.length === 0;

  return (
    <>
      <ItemsListHeader isArchivedEvent={isArchivedEvent} viewOnly={viewOnly} />

      <WorkspaceListSearchAndTabs
        search={search}
        filter={filter}
        filterValues={FILTER_VALUES}
        searchPlaceholder={t("items.list.searchPlaceholder")}
        filterAriaLabel={t("items.filters.label")}
        getFilterLabel={(value) => filterLabel(value, t)}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
      />

      <WorkspacePaneBody>
        {showLoading ? (
          <ItemsSkeletonState />
        ) : hasError ? (
          <AlertMessage tone="error" className="m-4">
            {t("items.list.error")}
          </AlertMessage>
        ) : filteredItems.length === 0 ? (
          <ItemsEmptyState
            hasItems={items.length > 0}
            canCreate={canCreate}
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
              items={displayItems.map(byId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col">
                {displayItems.map((item) => (
                  <ItemListRow
                    key={item.id}
                    item={item}
                    selected={item.id === activeItemId}
                    metadataLine={itemMetadataLine(item, t)}
                    canArchive={canArchive}
                    canRestore={canRestore}
                    canReorder={
                      canReorder && item.status === "ACTIVE" && !search
                    }
                    onSelect={() => onSelect(item.id)}
                    onArchive={() => onArchive(item.id)}
                    onRestore={() => onRestore(item.id)}
                    onMoveUp={() => move(item.id, -1)}
                    onMoveDown={() => move(item.id, 1)}
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay>
              {activeDragItem ? (
                <ItemListRow
                  item={activeDragItem}
                  selected
                  metadataLine={itemMetadataLine(activeDragItem, t)}
                  canArchive={false}
                  canRestore={false}
                  canReorder={false}
                  onSelect={() => undefined}
                  onArchive={() => undefined}
                  onRestore={() => undefined}
                  onMoveUp={() => undefined}
                  onMoveDown={() => undefined}
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </WorkspacePaneBody>
    </>
  );
};

const byId = (item: ItemRecord): string => item.id;

type Translate = ReturnType<typeof useTranslation>;

const filterLabel = (filter: ItemFilter, t: Translate): string => {
  switch (filter) {
    case "active":
      return t("items.filters.active");
    case "archived":
      return t("items.filters.archived");
    case "all":
      return t("items.filters.all");
  }
};
