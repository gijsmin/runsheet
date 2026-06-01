import type { ItemFilter } from "@/modules/items/components/types";

export type { ItemFilter };

export const canReorderItemList = (args: {
  filter: ItemFilter;
  isArchivedEvent: boolean;
  canReorder: boolean;
}): boolean =>
  args.canReorder && !args.isArchivedEvent && args.filter === "active";
