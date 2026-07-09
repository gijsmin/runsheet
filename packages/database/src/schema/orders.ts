import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  itemRequestScopeValues,
  orderApprovalModeValues,
  orderStatusValues,
} from "../enums";
import { events } from "./events";
import { partners } from "./partners";
import { templates } from "./templates";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const orderStatusEnum = pgEnum("order_status", orderStatusValues);
export const orderApprovalModeEnum = pgEnum(
  "order_approval_mode",
  orderApprovalModeValues,
);
export const itemRequestScopeEnum = pgEnum(
  "item_request_scope",
  itemRequestScopeValues,
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    partnerId: uuid("partner_id")
      .notNull()
      .references((): AnyPgColumn => partners.id, { onDelete: "restrict" }),
    // Server-allocated per event under the advisory lock; rendered as
    // `ORD-${display_number}` at read time and never stored.
    displayNumber: integer("display_number").notNull(),
    status: orderStatusEnum("status").notNull().default("draft"),
    approvalMode: orderApprovalModeEnum("approval_mode")
      .notNull()
      .default("manual_review"),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    maxAttendees: integer("max_attendees"),
    allowEditsAfterSubmit: boolean("allow_edits_after_submit")
      .notNull()
      .default(false),
    instructions: text("instructions"),
    portalTemplateId: uuid("portal_template_id").references(
      (): AnyPgColumn => templates.id,
      { onDelete: "restrict" },
    ),
    // Portal credential (spec 0032 D2): a stored, write-capable bearer key
    // generated at send via `generateAccessKey`. No hash, no expiry column —
    // access is gated by `portal_active`, `closed`, and the deadline;
    // regeneration is the invalidation mechanism. Never selected into
    // general-purpose read shapes (see orders.repo.ts).
    accessKey: varchar("access_key", { length: 24 }),
    portalActive: boolean("portal_active").notNull().default(false),
    portalLastOpenedAt: timestamp("portal_last_opened_at", {
      withTimezone: true,
    }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    declinedAt: timestamp("declined_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    changesRequestedMessage: text("changes_requested_message"),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("orders_event_display_number_unique").on(
      t.eventId,
      t.displayNumber,
    ),
    index("orders_event_status_deleted_idx").on(
      t.eventId,
      t.status,
      t.deletedAt,
    ),
    index("orders_partner_idx").on(t.partnerId),
    uniqueIndex("orders_access_key_unique")
      .on(t.accessKey)
      .where(sql`${t.accessKey} IS NOT NULL`),
    check("orders_max_attendees_positive_check", sql`${t.maxAttendees} > 0`),
  ],
);

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
