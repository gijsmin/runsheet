import { useNavigate, useParams } from "@tanstack/react-router";
import { useDeferredValue, useMemo, useState } from "react";
import { useDeferredDirtyAction } from "@/lib/deferred-dirty-action";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import { ItemsView } from "@/modules/items/components/items-view";
import type {
  ItemFilter,
  PendingItemAction,
} from "@/modules/items/components/types";
import { useItemListPageActions } from "@/modules/items/components/use-item-list-page-actions";
import type { ItemListSearch } from "@/modules/items/lib/item-list-search";
import {
  canReorderItemList,
  getItemDetailMode,
  itemActionWouldDiscardDetails,
} from "@/modules/items/lib/item-list-state";
import {
  ITEM_LIST_ROUTE_PATH,
  ITEM_NEW_RESERVED_ID,
  ITEM_RULES_TAB_SEGMENT,
  type ItemEditorTab,
  parseItemEditorRouteState,
} from "@/modules/items/lib/item-route-state";
import { filterItemsForSettings } from "@/modules/items/lib/item-settings-model";
import { sortItemsForDisplay } from "@/modules/items/lib/sort-items";

type ItemListPageProps = {
  /** Validated list search (filter + text) from the owning route. */
  search: ItemListSearch;
  /** Update the current route's search in place (owned by the route file). */
  onSearchChange: (search: ItemListSearch) => void;
};

/** Settings → Items container: hooks + URL-driven state; delegates rendering to ItemsView. */
export const ItemListPage = ({
  search: listSearch,
  onSearchChange,
}: ItemListPageProps) => {
  const { event: shellEvent, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = shellEvent.permissions;
  const params = useParams({ strict: false }) as {
    workspaceSlug?: string;
    eventSlug?: string;
    itemId?: string;
    tab?: string;
  };
  const navigate = useNavigate();
  const routeState = parseItemEditorRouteState({
    itemId: params.itemId,
    tab: params.tab,
  });

  const { filter, search } = listSearch;
  // The input stays bound to the immediate `search`; only the heavy in-memory
  // filter (filterItemsForSettings over the full item list) trails via the
  // deferred value so keystrokes never block on re-filtering. Not server-filtered.
  const deferredSearch = useDeferredValue(search);
  const setFilter = (nextFilter: ItemFilter) =>
    onSearchChange({ ...listSearch, filter: nextFilter });
  const setSearch = (nextSearch: string) =>
    onSearchChange({ ...listSearch, search: nextSearch });
  const [detailsDirty, setDetailsDirty] = useState(false);

  const canView = permissions.includes("item.view");
  const canCreatePermission = permissions.includes("item.create");
  const canUpdatePermission = permissions.includes("item.update");
  const canArchivePermission = permissions.includes("item.archive");
  const canRestorePermission = permissions.includes("item.restore");
  const canReorderPermission = permissions.includes("item.reorder");
  const canCreate = canCreatePermission && !isArchived;
  const canUpdate = canUpdatePermission && !isArchived;
  const canArchive = canArchivePermission && !isArchived;
  const canRestore = canRestorePermission && !isArchived;
  const canReorder =
    canReorderItemList({
      filter,
      isArchivedEvent: isArchived,
      canReorder: canReorderPermission,
    }) && search.trim().length === 0;
  const viewOnly =
    !isArchived &&
    !canCreatePermission &&
    !canUpdatePermission &&
    !canArchivePermission &&
    !canRestorePermission &&
    !canReorderPermission;

  const [{ data, error, fetching }] = useEventItemsQuery({
    workspaceSlug,
    eventSlug: shellEvent.slug,
    eventId: shellEvent.id,
    itemsFilter: { includeArchived: true },
    pause: !canView,
  });

  const allItems = useMemo(
    () => sortItemsForDisplay(data?.eventBySlug?.items ?? []),
    [data?.eventBySlug?.items],
  );
  const filteredItems = useMemo(
    () => filterItemsForSettings(allItems, filter, deferredSearch),
    [allItems, filter, deferredSearch],
  );
  const eventDates = useMemo(
    () => data?.eventBySlug?.dates ?? [],
    [data?.eventBySlug?.dates],
  );
  const guestlists = useMemo(
    () =>
      (data?.guestlists ?? [])
        .filter((guestlist) => guestlist.status === "ACTIVE")
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [data?.guestlists],
  );
  const selectedItem =
    routeState.kind === "edit"
      ? (allItems.find((item) => item.id === routeState.itemId) ?? null)
      : null;
  const activeItemId = routeState.kind === "edit" ? routeState.itemId : null;

  const goItems = (itemId?: string, tab?: typeof ITEM_RULES_TAB_SEGMENT) => {
    void navigate({
      to: ITEM_LIST_ROUTE_PATH,
      params: {
        workspaceSlug,
        eventSlug: shellEvent.slug,
        itemId,
        tab,
      },
      // Keep the active list filter/search in the URL across selection changes.
      search: listSearch,
    });
  };

  const actions = useItemListPageActions({
    eventId: shellEvent.id,
    workspaceSlug,
    eventSlug: shellEvent.slug,
    goItems,
  });

  const runItemAction = async (action: PendingItemAction): Promise<void> => {
    switch (action.kind) {
      case "select":
        goItems(action.itemId);
        return;
      case "create":
        goItems(ITEM_NEW_RESERVED_ID);
        return;
      case "close":
        goItems();
        return;
      case "archive":
        await actions.archiveItem(action.itemId);
        return;
      case "restore":
        await actions.restoreItem(action.itemId);
        return;
    }
  };

  const discardAction = useDeferredDirtyAction({
    runAction: runItemAction,
    shouldDefer: (action: PendingItemAction) =>
      itemActionWouldDiscardDetails({
        detailsDirty,
        routeState,
        action,
      }),
    shouldIgnore: (action: PendingItemAction) =>
      action.kind === "select" &&
      routeState.kind === "edit" &&
      action.itemId === routeState.itemId,
  });

  // The "New item" button lives in the main pane topbar (rendered by ItemsView);
  // only shown when there are items — the empty state owns its own create CTA.
  const hasItems = allItems.length > 0;

  const handleChangeTab = (tab: ItemEditorTab) => {
    if (routeState.kind === "list") return;
    const itemId =
      routeState.kind === "edit" ? routeState.itemId : ITEM_NEW_RESERVED_ID;
    goItems(itemId, tab === "rules" ? ITEM_RULES_TAB_SEGMENT : undefined);
  };

  const detailMode = getItemDetailMode({
    routeState,
    selectedItem,
    fetching,
    itemCount: allItems.length,
  });

  const activeTab: ItemEditorTab =
    routeState.kind === "list" ? "details" : routeState.tab;

  return (
    <ItemsView
      canView={canView}
      isArchived={isArchived}
      viewOnly={viewOnly}
      hasItems={hasItems}
      canCreate={canCreate}
      canUpdate={canUpdate}
      canArchive={canArchive}
      canRestore={canRestore}
      canReorder={canReorder}
      allItems={allItems}
      filteredItems={filteredItems}
      activeItemId={activeItemId}
      detailMode={detailMode}
      tab={activeTab}
      filter={filter}
      search={search}
      fetching={fetching}
      hasError={Boolean(error)}
      pendingDiscardOpen={discardAction.pendingActionOpen}
      eventDates={eventDates}
      guestlists={guestlists}
      onSearchChange={setSearch}
      onFilterChange={setFilter}
      onSelectItem={(itemId) =>
        discardAction.requestAction({ kind: "select", itemId })
      }
      onStartCreate={() => discardAction.requestAction({ kind: "create" })}
      onArchiveItem={(itemId) =>
        discardAction.requestAction({ kind: "archive", itemId })
      }
      onRestoreItem={(itemId) =>
        discardAction.requestAction({ kind: "restore", itemId })
      }
      onReorderItems={(itemIds) => actions.reorderItems(itemIds)}
      onCancelCreate={() => discardAction.requestAction({ kind: "close" })}
      onCloseEditor={() => discardAction.requestAction({ kind: "close" })}
      onChangeTab={handleChangeTab}
      onCreateItem={actions.createItem}
      onUpdateItem={actions.updateItem}
      onDirtyChange={setDetailsDirty}
      onDiscardOpenChange={discardAction.handlePendingOpenChange}
      onCancelDiscard={discardAction.cancelPendingAction}
      onConfirmDiscard={discardAction.confirmPendingAction}
    />
  );
};
