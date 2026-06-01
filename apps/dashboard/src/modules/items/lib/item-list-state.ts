import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import type {
  ItemDetailMode,
  ItemFilter,
  PendingItemAction,
} from "@/modules/items/components/types";
import type { ItemEditorRouteState } from "@/modules/items/lib/item-route-state";

export type { ItemFilter };

export const canReorderItemList = (args: {
  filter: ItemFilter;
  isArchivedEvent: boolean;
  canReorder: boolean;
}): boolean =>
  args.canReorder && !args.isArchivedEvent && args.filter === "active";

export const itemActionWouldDiscardDetails = (args: {
  detailsDirty: boolean;
  routeState: ItemEditorRouteState;
  action: PendingItemAction;
}): boolean => {
  if (!args.detailsDirty) return false;
  if (args.action.kind === "select") {
    return (
      args.routeState.kind === "create" ||
      (args.routeState.kind === "edit" &&
        args.action.itemId !== args.routeState.itemId)
    );
  }
  if (args.action.kind === "create") return true;
  if (args.action.kind === "close") return true;
  return (
    args.routeState.kind === "edit" &&
    args.action.itemId === args.routeState.itemId
  );
};

export const getItemDetailMode = (args: {
  routeState: ItemEditorRouteState;
  selectedItem: ItemRecord | null;
  fetching: boolean;
  itemCount: number;
}): ItemDetailMode => {
  if (args.routeState.kind === "create") return { kind: "create" };
  if (args.selectedItem) return { kind: "edit", item: args.selectedItem };
  if (args.routeState.kind === "edit") {
    return args.fetching && args.itemCount === 0
      ? { kind: "empty" }
      : { kind: "not-found" };
  }
  return { kind: "empty" };
};
