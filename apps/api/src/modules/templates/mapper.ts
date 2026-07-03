import type { TemplateStatus, TemplateType } from "@generated/resolvers";
import type { Template, TemplateListRow } from "@runsheet/database";
import {
  toGqlTemplateStatus,
  toGqlTemplateType,
} from "./helpers/graphql-enums";

/**
 * `content` and `styleConfiguration` are optional here because list reads
 * ({@link TemplateListRow}) omit those heavy jsonb columns. When absent, the
 * `Template.content` / `Template.styleConfiguration` field resolvers lazily
 * hydrate them through the `templateById` DataLoader (see `./fields.ts`).
 */
export type TemplateParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  type: TemplateType;
  name: string;
  description: string | null;
  subject: string | null;
  content?: Template["content"];
  styleConfiguration?: Template["styleConfiguration"];
  status: TemplateStatus;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toTemplateParent = (
  row: Template | TemplateListRow,
): TemplateParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  type: toGqlTemplateType(row.type),
  name: row.name,
  description: row.description,
  subject: row.subject,
  // Present on full rows (editor / mutation paths); omitted on list rows so the
  // field resolvers lazy-load them. Conditional spread keeps the keys off the
  // object under exactOptionalPropertyTypes rather than setting them undefined.
  ...("content" in row ? { content: row.content } : {}),
  ...("styleConfiguration" in row
    ? { styleConfiguration: row.styleConfiguration }
    : {}),
  status: toGqlTemplateStatus(row.status),
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
