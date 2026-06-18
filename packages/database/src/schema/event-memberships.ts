import {
  foreignKey,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { events } from "./events";
import { roles } from "./roles";
import { users } from "./users";
import { workspaceMemberships } from "./workspace-memberships";
import { workspaces } from "./workspaces";

export const eventMemberships = pgTable(
  "event_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    workspaceMembershipId: uuid("workspace_membership_id").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // Named explicitly because Drizzle's auto-generated FK name
    // (`event_memberships_workspace_membership_id_workspace_memberships_id_fk`,
    // 69 chars) exceeds Postgres's 63-byte identifier limit and gets
    // silently truncated.
    foreignKey({
      name: "event_memberships_membership_fk",
      columns: [t.workspaceMembershipId],
      foreignColumns: [workspaceMemberships.id],
    }).onDelete("cascade"),
    uniqueIndex("event_memberships_membership_event_role_unique").on(
      t.workspaceMembershipId,
      t.eventId,
      t.roleId,
    ),
    index("event_memberships_workspace_event_idx").on(t.workspaceId, t.eventId),
    index("event_memberships_workspace_membership_idx").on(
      t.workspaceMembershipId,
    ),
    index("event_memberships_role_idx").on(t.roleId),
  ],
);

export type EventMembership = typeof eventMemberships.$inferSelect;
export type NewEventMembership = typeof eventMemberships.$inferInsert;
