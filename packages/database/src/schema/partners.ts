import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { partnerStatusValues, partnerTypeValues } from "../enums";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const partnerTypeEnum = pgEnum("partner_type", partnerTypeValues);
export const partnerStatusEnum = pgEnum("partner_status", partnerStatusValues);

export const partners = pgTable(
  "partners",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: partnerTypeEnum("type").notNull(),
    status: partnerStatusEnum("status").notNull().default("active"),
    website: text("website"),
    emailDomain: text("email_domain"),
    phone: text("phone"),
    notes: text("notes"),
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
    uniqueIndex("partners_workspace_name_ci_unique").on(
      t.workspaceId,
      sql`lower(${t.name})`,
    ),
    index("partners_workspace_status_deleted_idx").on(
      t.workspaceId,
      t.status,
      t.deletedAt,
    ),
  ],
);

export type Partner = typeof partners.$inferSelect;
export type NewPartner = typeof partners.$inferInsert;
