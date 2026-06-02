import type { ItemStatus } from "../../enums";
import type { NewItem } from "../../schema";

export type CreateItemInput = Pick<
  NewItem,
  "workspaceId" | "eventId" | "name" | "category" | "appliesToMode"
> &
  Partial<
    Pick<
      NewItem,
      | "description"
      | "assignmentScope"
      | "quantityLimitMode"
      | "quantityLimit"
      | "color"
      | "icon"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdateItemInput = Partial<
  Pick<
    NewItem,
    | "name"
    | "description"
    | "category"
    | "appliesToMode"
    | "assignmentScope"
    | "quantityLimitMode"
    | "quantityLimit"
    | "color"
    | "icon"
    | "updatedByUserId"
  >
>;

export type ListItemsFilter = {
  status?: ItemStatus;
  includeDeleted?: boolean;
  includeArchived?: boolean;
};
