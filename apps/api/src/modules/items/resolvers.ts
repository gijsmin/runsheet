import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { itemDateLimitFieldResolvers, itemFieldResolvers } from "./fields";
import { archiveItemResolver } from "./mutations/archive-item";
import { createItemResolver } from "./mutations/create-item";
import { reorderItemsResolver } from "./mutations/reorder-items";
import { restoreItemResolver } from "./mutations/restore-item";
import { updateItemResolver } from "./mutations/update-item";
import { itemResolver } from "./queries/item";

type ItemQueryKey = "item";

type ItemMutationKey =
  | "createItem"
  | "updateItem"
  | "archiveItem"
  | "restoreItem"
  | "reorderItems";

type ItemTypeKey = "Item" | "ItemDateLimit";

export const itemQueryResolvers = {
  item: itemResolver,
} satisfies Pick<QueryResolvers, ItemQueryKey>;

export const itemMutationResolvers = {
  createItem: createItemResolver,
  updateItem: updateItemResolver,
  archiveItem: archiveItemResolver,
  restoreItem: restoreItemResolver,
  reorderItems: reorderItemsResolver,
} satisfies Pick<MutationResolvers, ItemMutationKey>;

export const itemTypeResolvers = {
  Item: itemFieldResolvers,
  ItemDateLimit: itemDateLimitFieldResolvers,
} satisfies Pick<Resolvers, ItemTypeKey>;
