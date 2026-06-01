import { useTranslation } from "@runsheet/i18n";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import {
  canArchiveItems,
  canCreateItems,
  canReorderItems,
  canRestoreItems,
  canUpdateItems,
  canViewItems,
} from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import {
  type CreateItemInput,
  type UpdateItemInput,
  useItemMutations,
} from "@/modules/items/api/use-item-mutations";
import { ItemsView } from "@/modules/items/components/items-view";
import type {
  ItemDetailMode,
  ItemFilter,
  PendingItemAction,
} from "@/modules/items/components/types";
import { canReorderItemList } from "@/modules/items/lib/item-list-state";
import {
  ITEM_LIST_ROUTE_PATH,
  ITEM_NEW_RESERVED_ID,
  ITEM_RULES_TAB_SEGMENT,
  type ItemEditorTab,
  parseItemEditorRouteState,
} from "@/modules/items/lib/item-route-state";
import { filterItemsForSettings } from "@/modules/items/lib/item-settings-model";
import { sortItemsForDisplay } from "@/modules/items/lib/sort-items";

/** Settings → Items container: hooks + URL-driven state; delegates rendering to ItemsView. */
export const ItemListPage = () => {
  const t = useTranslation();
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

  const [filter, setFilter] = useState<ItemFilter>("active");
  const [search, setSearch] = useState("");
  const [detailsDirty, setDetailsDirty] = useState(false);
  const [pendingDiscardAction, setPendingDiscardAction] =
    useState<PendingItemAction | null>(null);

  const canView = canViewItems(permissions);
  const canCreatePermission = canCreateItems(permissions);
  const canUpdatePermission = canUpdateItems(permissions);
  const canArchivePermission = canArchiveItems(permissions);
  const canRestorePermission = canRestoreItems(permissions);
  const canReorderPermission = canReorderItems(permissions);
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
  const itemMutations = useItemMutations({
    eventId: shellEvent.id,
    workspaceSlug,
    eventSlug: shellEvent.slug,
    itemsFilter: { includeArchived: true },
  });

  const allItems = useMemo(
    () => sortItemsForDisplay(data?.eventBySlug?.items ?? []),
    [data?.eventBySlug?.items],
  );
  const filteredItems = useMemo(
    () => filterItemsForSettings(allItems, filter, search),
    [allItems, filter, search],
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
    navigate({
      to: ITEM_LIST_ROUTE_PATH,
      params: {
        workspaceSlug,
        eventSlug: shellEvent.slug,
        itemId,
        tab,
      },
    });
  };

  const handleMutationError = (error: unknown) => {
    const appError = coerceAppError(error);
    toast.error(appError?.message ?? t("items.errors.unknown"));
  };

  const reorderItems = async (itemIds: string[]) => {
    try {
      await itemMutations.reorderItems(itemIds);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const archiveItem = async (itemId: string) => {
    try {
      await itemMutations.archiveItem(itemId);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const restoreItem = async (itemId: string) => {
    try {
      await itemMutations.restoreItem(itemId);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const createItem = async (input: CreateItemInput) => {
    const created = await itemMutations.createItem(input);
    if (created) {
      goItems(created.id);
    } else {
      goItems();
    }
  };

  const updateItem = async (itemId: string, input: UpdateItemInput) => {
    await itemMutations.updateItem(itemId, input);
  };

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
        await archiveItem(action.itemId);
        return;
      case "restore":
        await restoreItem(action.itemId);
        return;
    }
  };

  const actionWouldDiscardDetails = (action: PendingItemAction): boolean => {
    if (!detailsDirty) return false;
    if (action.kind === "select") {
      return (
        routeState.kind === "create" ||
        (routeState.kind === "edit" && action.itemId !== routeState.itemId)
      );
    }
    if (action.kind === "create") return true;
    if (action.kind === "close") return true;
    return routeState.kind === "edit" && action.itemId === routeState.itemId;
  };

  const requestItemAction = (action: PendingItemAction): void => {
    if (
      action.kind === "select" &&
      routeState.kind === "edit" &&
      action.itemId === routeState.itemId
    ) {
      return;
    }
    if (actionWouldDiscardDetails(action)) {
      setPendingDiscardAction(action);
      return;
    }
    void runItemAction(action);
  };

  // The "New item" button lives in the main pane topbar (rendered by ItemsView);
  // only shown when there are items — the empty state owns its own create CTA.
  const hasItems = allItems.length > 0;

  const confirmDiscardAndRunAction = () => {
    const action = pendingDiscardAction;
    setPendingDiscardAction(null);
    if (action) void runItemAction(action);
  };

  const handleChangeTab = (tab: ItemEditorTab) => {
    if (routeState.kind === "list") return;
    const itemId =
      routeState.kind === "edit" ? routeState.itemId : ITEM_NEW_RESERVED_ID;
    goItems(itemId, tab === "rules" ? ITEM_RULES_TAB_SEGMENT : undefined);
  };

  const detailMode: ItemDetailMode =
    routeState.kind === "create"
      ? { kind: "create" }
      : selectedItem
        ? { kind: "edit", item: selectedItem }
        : routeState.kind === "edit"
          ? // Guard against showing not-found while the initial list is loading.
            fetching && allItems.length === 0
            ? { kind: "empty" }
            : { kind: "not-found" }
          : { kind: "empty" };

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
      pendingDiscardOpen={pendingDiscardAction !== null}
      eventDates={eventDates}
      guestlists={guestlists}
      onSearchChange={setSearch}
      onFilterChange={setFilter}
      onSelectItem={(itemId) => requestItemAction({ kind: "select", itemId })}
      onStartCreate={() => requestItemAction({ kind: "create" })}
      onArchiveItem={(itemId) => requestItemAction({ kind: "archive", itemId })}
      onRestoreItem={(itemId) => requestItemAction({ kind: "restore", itemId })}
      onReorderItems={(itemIds) => void reorderItems(itemIds)}
      onCancelCreate={() => requestItemAction({ kind: "close" })}
      onCloseEditor={() => requestItemAction({ kind: "close" })}
      onChangeTab={handleChangeTab}
      onCreateItem={createItem}
      onUpdateItem={updateItem}
      onDirtyChange={setDetailsDirty}
      onDiscardOpenChange={(open) => {
        if (!open) setPendingDiscardAction(null);
      }}
      onCancelDiscard={() => setPendingDiscardAction(null)}
      onConfirmDiscard={confirmDiscardAndRunAction}
    />
  );
};
