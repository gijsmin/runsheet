import {
  type AnyPgColumn,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { workspaceStartOfWeekValues } from "../enums";
import { files } from "./files";
import { users } from "./users";

export const workspaceStartOfWeekEnum = pgEnum(
  "workspace_start_of_week",
  workspaceStartOfWeekValues,
);

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    logoFileId: uuid("logo_file_id").references((): AnyPgColumn => files.id, {
      onDelete: "set null",
    }),
    defaultTimezone: text("default_timezone"),
    defaultLocale: text("default_locale"),
    startOfWeek: workspaceStartOfWeekEnum("start_of_week"),
    deactivatedAt: timestamp("deactivated_at", { withTimezone: true }),
    deactivatedBy: uuid("deactivated_by").references(
      (): AnyPgColumn => users.id,
      {
        onDelete: "set null",
      },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("workspaces_slug_unique").on(t.slug)],
);

export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
