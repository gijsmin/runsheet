import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { roles } from "./roles";
import { users } from "./users";
import { workspaces } from "./workspaces";

export type WorkspaceInvitationEventGrant = {
  eventId: string;
  roleId: string;
  grantedBy: string;
  grantedAt: string;
};

export const workspaceInvitations = pgTable(
  "workspace_invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id),
    tokenHash: varchar("token_hash", { length: 24 }).notNull(),
    invitedBy: uuid("invited_by")
      .notNull()
      .references(() => users.id),
    eventGrants: jsonb("event_grants")
      .$type<WorkspaceInvitationEventGrant[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    acceptedBy: uuid("accepted_by").references(() => users.id, {
      onDelete: "set null",
    }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("workspace_invitations_token_hash_unique").on(t.tokenHash),
    index("workspace_invitations_workspace_email_idx").on(
      t.workspaceId,
      t.email,
    ),
    index("workspace_invitations_role_idx").on(t.roleId),
    check(
      "workspace_invitations_event_grants_array_check",
      sql`jsonb_typeof(${t.eventGrants}) = 'array'`,
    ),
  ],
);

export type WorkspaceInvitation = typeof workspaceInvitations.$inferSelect;
export type NewWorkspaceInvitation = typeof workspaceInvitations.$inferInsert;
