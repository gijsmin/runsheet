import type { CustomFieldStatus, CustomFieldType } from "@generated/resolvers";
import type {
  CustomField,
  CustomFieldDefaultValue,
  CustomFieldOption,
} from "@runsheet/database";
import {
  toGqlCustomFieldStatus,
  toGqlCustomFieldType,
} from "../helpers/graphql-enums";

export type CustomFieldParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  guestlistId: string;
  label: string;
  key: string;
  type: CustomFieldType;
  required: boolean;
  sticky: boolean;
  sortOrder: number;
  description: string | null;
  options: CustomFieldOption[] | null;
  defaultValue: CustomFieldDefaultValue | null;
  portalEditable: boolean;
  status: CustomFieldStatus;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toCustomFieldParent = (row: CustomField): CustomFieldParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  guestlistId: row.guestlistId,
  label: row.label,
  key: row.key,
  type: toGqlCustomFieldType(row.type),
  required: row.required,
  sticky: row.sticky,
  sortOrder: row.sortOrder,
  description: row.description,
  options: row.options ?? null,
  defaultValue: row.defaultValue ?? null,
  portalEditable: row.portalEditable,
  status: toGqlCustomFieldStatus(row.status),
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
