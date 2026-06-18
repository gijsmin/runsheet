import { sql } from "drizzle-orm";
import {
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { workspaceMembershipStatusValues } from "../enums";
import { roles } from "./roles";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const workspaceMembershipStatusEnum = pgEnum(
  "workspace_membership_status",
  workspaceMembershipStatusValues,
);

export const workspaceMemberships = pgTable(
  "workspace_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id),
    status: workspaceMembershipStatusEnum("status").notNull(),
    /** Optional free-text job title / team for the member (e.g. "Production"). */
    title: varchar("title", { length: 80 }),
    invitedBy: uuid("invited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull(),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("workspace_memberships_active_user_unique")
      .on(t.workspaceId, t.userId)
      .where(sql`${t.status} <> 'removed'`),
    index("workspace_memberships_workspace_status_idx").on(
      t.workspaceId,
      t.status,
    ),
    index("workspace_memberships_user_idx").on(t.userId),
    index("workspace_memberships_role_idx").on(t.roleId),
  ],
);

export type WorkspaceMembership = typeof workspaceMemberships.$inferSelect;
export type NewWorkspaceMembership = typeof workspaceMemberships.$inferInsert;
