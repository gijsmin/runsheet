import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { partnerContactStatusValues } from "../enums";
import { partners } from "./partners";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const partnerContactStatusEnum = pgEnum(
  "partner_contact_status",
  partnerContactStatusValues,
);

export const partnerContacts = pgTable(
  "partner_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Denormalized for query efficiency / access checks; derived from the
    // partner in the repository and must always equal partner.workspace_id.
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    partnerId: uuid("partner_id")
      .notNull()
      .references((): AnyPgColumn => partners.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    role: text("role"),
    notes: text("notes"),
    isPrimary: boolean("is_primary").notNull().default(false),
    status: partnerContactStatusEnum("status").notNull().default("active"),
    createdByUserId: uuid("created_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    updatedByUserId: uuid("updated_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("partner_contacts_partner_status_deleted_idx").on(
      t.partnerId,
      t.status,
      t.deletedAt,
    ),
    // Backstop for the single-primary invariant: at most one active,
    // non-deleted primary contact per partner.
    uniqueIndex("partner_contacts_one_primary_unique")
      .on(t.partnerId)
      .where(
        sql`${t.isPrimary} AND ${t.deletedAt} IS NULL AND ${t.status} = 'active'`,
      ),
  ],
);

export type PartnerContact = typeof partnerContacts.$inferSelect;
export type NewPartnerContact = typeof partnerContacts.$inferInsert;
