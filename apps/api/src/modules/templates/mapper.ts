import type { TemplateStatus, TemplateType } from "@generated/resolvers";
import type { Template } from "@runsheet/database";
import {
  toGqlTemplateStatus,
  toGqlTemplateType,
} from "./helpers/graphql-enums";

export type TemplateParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  type: TemplateType;
  name: string;
  description: string | null;
  subject: string | null;
  content: Template["content"];
  styleConfiguration: Template["styleConfiguration"];
  status: TemplateStatus;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toTemplateParent = (row: Template): TemplateParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  type: toGqlTemplateType(row.type),
  name: row.name,
  description: row.description,
  subject: row.subject,
  content: row.content,
  styleConfiguration: row.styleConfiguration,
  status: toGqlTemplateStatus(row.status),
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
