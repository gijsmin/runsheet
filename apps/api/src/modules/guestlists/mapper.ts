import type { GuestlistStatus } from "@generated/resolvers";
import type { Guestlist } from "@runsheet/database";
import { toGqlGuestlistStatus } from "./helpers/graphql-enums";

export type GuestlistParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  name: string;
  slug: string;
  codePrefix: string;
  description: string | null;
  color: string | null;
  sortOrder: number;
  status: GuestlistStatus;
  briefingTemplateId: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toGuestlistParent = (row: Guestlist): GuestlistParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  name: row.name,
  slug: row.slug,
  codePrefix: row.codePrefix,
  description: row.description,
  color: row.color,
  sortOrder: row.sortOrder,
  status: toGqlGuestlistStatus(row.status),
  briefingTemplateId: row.briefingTemplateId,
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
