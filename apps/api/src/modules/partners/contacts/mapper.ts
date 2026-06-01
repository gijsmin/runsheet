import type { PartnerContactStatus } from "@generated/resolvers";
import type { PartnerContact } from "@runsheet/database";
import { toGqlPartnerContactStatus } from "../helpers/graphql-enums";

/**
 * GraphQL parent for the `PartnerContact` type. The schema does not expose
 * workspace, partner, `archivedAt`, or `deletedAt`.
 */
export type PartnerContactParent = {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  notes: string | null;
  isPrimary: boolean;
  status: PartnerContactStatus;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps a `partner_contacts` row (snake_case status) to the GraphQL parent shape. */
export const toPartnerContactParent = (
  row: PartnerContact,
): PartnerContactParent => ({
  id: row.id,
  firstName: row.firstName,
  lastName: row.lastName,
  email: row.email,
  phone: row.phone,
  role: row.role,
  notes: row.notes,
  isPrimary: row.isPrimary,
  status: toGqlPartnerContactStatus(row.status),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
