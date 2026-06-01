import {
  type AnyPgColumn,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { guestlists } from "./guestlists";
import { items } from "./items";
import { workspaces } from "./workspaces";

export const itemGuestlists = pgTable(
  "item_guestlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references((): AnyPgColumn => items.id, { onDelete: "cascade" }),
    guestlistId: uuid("guestlist_id")
      .notNull()
      .references((): AnyPgColumn => guestlists.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("item_guestlists_item_guestlist_unique").on(
      t.itemId,
      t.guestlistId,
    ),
    index("item_guestlists_guestlist_idx").on(t.guestlistId),
  ],
);

export type ItemGuestlist = typeof itemGuestlists.$inferSelect;
export type NewItemGuestlist = typeof itemGuestlists.$inferInsert;
