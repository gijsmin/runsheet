import {
  type AnyPgColumn,
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { events } from "./events";
import { orders } from "./orders";
import { partnerContacts } from "./partner-contacts";
import { workspaces } from "./workspaces";

export const orderContacts = pgTable(
  "order_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references((): AnyPgColumn => orders.id, { onDelete: "cascade" }),
    partnerContactId: uuid("partner_contact_id")
      .notNull()
      .references((): AnyPgColumn => partnerContacts.id, {
        onDelete: "restrict",
      }),
    // Point-in-time snapshots, refreshed on each (re)send alongside
    // `invite_sent_at` — the invite that went out is auditable even if the
    // partner contact is later edited.
    recipientName: text("recipient_name").notNull(),
    recipientEmail: text("recipient_email"),
    isPrimary: boolean("is_primary").notNull().default(false),
    inviteSentAt: timestamp("invite_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("order_contacts_order_partner_contact_unique").on(
      t.orderId,
      t.partnerContactId,
    ),
    index("order_contacts_order_idx").on(t.orderId),
  ],
);

export type OrderContact = typeof orderContacts.$inferSelect;
export type NewOrderContact = typeof orderContacts.$inferInsert;
