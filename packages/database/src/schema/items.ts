import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  itemAppliesToModeValues,
  itemAssignmentScopeValues,
  itemCategoryValues,
  itemQuantityLimitModeValues,
  itemStatusValues,
} from "../enums";
import { events } from "./events";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const itemCategoryEnum = pgEnum("item_category", itemCategoryValues);
export const itemAppliesToModeEnum = pgEnum(
  "item_applies_to_mode",
  itemAppliesToModeValues,
);
export const itemAssignmentScopeEnum = pgEnum(
  "item_assignment_scope",
  itemAssignmentScopeValues,
);
export const itemQuantityLimitModeEnum = pgEnum(
  "item_quantity_limit_mode",
  itemQuantityLimitModeValues,
);
export const itemStatusEnum = pgEnum("item_status", itemStatusValues);

export const items = pgTable(
  "items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    category: itemCategoryEnum("category").notNull(),
    appliesToMode: itemAppliesToModeEnum("applies_to_mode").notNull(),
    assignmentScope: itemAssignmentScopeEnum("assignment_scope"),
    quantityLimitMode: itemQuantityLimitModeEnum("quantity_limit_mode"),
    quantityLimit: integer("quantity_limit"),
    color: text("color"),
    icon: text("icon"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: itemStatusEnum("status").notNull().default("active"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdByUserId: uuid("created_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    updatedByUserId: uuid("updated_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("items_event_name_ci_unique").on(
      t.eventId,
      sql`lower(${t.name})`,
    ),
    index("items_event_status_deleted_idx").on(
      t.eventId,
      t.status,
      t.deletedAt,
    ),
    index("items_event_sort_idx").on(t.eventId, t.sortOrder),
    check(
      "items_quantity_limit_positive_check",
      sql`${t.quantityLimit} IS NULL OR ${t.quantityLimit} > 0`,
    ),
  ],
);

export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;
