import type {
  AssignmentMode as GqlAssignmentMode,
  TemplateType as GqlTemplateType,
} from "@generated/resolvers";
import type { TemplateAssignment } from "@runsheet/database";
import {
  toGqlAssignmentMode,
  toGqlTemplateType,
} from "../helpers/graphql-enums";

export type TemplateAssignmentParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  templateType: GqlTemplateType;
  mode: GqlAssignmentMode;
  guestlistId: string | null;
  templateId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toTemplateAssignmentParent = (
  row: TemplateAssignment,
): TemplateAssignmentParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  templateType: toGqlTemplateType(row.templateType),
  mode: toGqlAssignmentMode(row.mode),
  guestlistId: row.guestlistId,
  templateId: row.templateId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
