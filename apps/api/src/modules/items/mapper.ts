import type {
  ItemAppliesToMode,
  ItemAssignmentScope,
  ItemCategory,
  ItemQuantityLimitMode,
  ItemStatus,
} from "@generated/resolvers";
import type { Item } from "@runsheet/database";
import {
  toGqlItemAppliesToMode,
  toGqlItemAssignmentScope,
  toGqlItemCategory,
  toGqlItemQuantityLimitMode,
  toGqlItemStatus,
} from "./helpers/graphql-enums";

export type ItemParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  name: string;
  description: string | null;
  category: ItemCategory;
  appliesToMode: ItemAppliesToMode;
  assignmentScope: ItemAssignmentScope;
  quantityLimitMode: ItemQuantityLimitMode;
  quantityLimit: number | null;
  color: string | null;
  icon: string | null;
  sortOrder: number;
  status: ItemStatus;
  archivedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toItemParent = (row: Item): ItemParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  name: row.name,
  description: row.description,
  category: toGqlItemCategory(row.category),
  appliesToMode: toGqlItemAppliesToMode(row.appliesToMode),
  assignmentScope: toGqlItemAssignmentScope(row.assignmentScope ?? "attendees"),
  quantityLimitMode: toGqlItemQuantityLimitMode(
    row.quantityLimitMode ??
      (row.quantityLimit === null ? "unlimited" : "total"),
  ),
  quantityLimit: row.quantityLimit,
  color: row.color,
  icon: row.icon,
  sortOrder: row.sortOrder,
  status: toGqlItemStatus(row.status),
  archivedAt: row.archivedAt,
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
