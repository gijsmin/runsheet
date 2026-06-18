import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { roleScopeValues } from "../enums";
import { workspaces } from "./workspaces";

export const roleScopeEnum = pgEnum("role_scope", roleScopeValues);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, {
      onDelete: "cascade",
    }),
    scope: roleScopeEnum("scope").notNull(),
    key: text("key"),
    name: text("name").notNull(),
    description: text("description"),
    permissions: jsonb("permissions")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    isSystem: boolean("is_system").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("roles_system_scope_key_unique")
      .on(t.scope, t.key)
      .where(sql`${t.isSystem} = true`),
    uniqueIndex("roles_custom_workspace_scope_name_unique")
      .on(t.workspaceId, t.scope, sql`lower(${t.name})`)
      .where(sql`${t.isSystem} = false AND ${t.deletedAt} IS NULL`),
    index("roles_workspace_scope_idx").on(t.workspaceId, t.scope),
    index("roles_scope_is_system_idx").on(t.scope, t.isSystem),
    check(
      "roles_permissions_array_check",
      sql`jsonb_typeof(${t.permissions}) = 'array'`,
    ),
    check(
      "roles_system_custom_shape_check",
      sql`(
        ${t.isSystem} = true
        AND ${t.workspaceId} IS NULL
        AND ${t.key} IS NOT NULL
      ) OR (
        ${t.isSystem} = false
        AND ${t.workspaceId} IS NOT NULL
        AND ${t.key} IS NULL
      )`,
    ),
  ],
);

export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;
