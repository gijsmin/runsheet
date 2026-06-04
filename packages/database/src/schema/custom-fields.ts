import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  customFieldActivityAuditVisibilityValues,
  customFieldStatusValues,
  customFieldTypeValues,
} from "../enums";
import { events } from "./events";
import { guestlists } from "./guestlists";
import { users } from "./users";
import { workspaces } from "./workspaces";

export type CustomFieldOption = {
  value: string;
  label: string;
  sortOrder: number;
};

export type CustomFieldDefaultValue =
  | string
  | number
  | boolean
  | string[]
  | null;

export const customFieldTypeEnum = pgEnum(
  "custom_field_type",
  customFieldTypeValues,
);

export const customFieldStatusEnum = pgEnum(
  "custom_field_status",
  customFieldStatusValues,
);

export const customFieldActivityAuditVisibilityEnum = pgEnum(
  "custom_field_activity_audit_visibility",
  customFieldActivityAuditVisibilityValues,
);

export const customFields = pgTable(
  "custom_fields",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    guestlistId: uuid("guestlist_id")
      .notNull()
      .references((): AnyPgColumn => guestlists.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    key: text("key").notNull(),
    type: customFieldTypeEnum("type").notNull(),
    required: boolean("required").notNull().default(false),
    sticky: boolean("sticky").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    description: text("description"),
    options: jsonb("options").$type<CustomFieldOption[]>(),
    defaultValue: jsonb("default_value").$type<CustomFieldDefaultValue>(),
    portalEditable: boolean("portal_editable").notNull().default(false),
    status: customFieldStatusEnum("status").notNull().default("active"),
    // Controls how attendee value changes for this field appear in the activity
    // log; values are redacted on read without `guestlist.custom_fields.view`.
    activityAuditVisibility: customFieldActivityAuditVisibilityEnum(
      "activity_audit_visibility",
    )
      .notNull()
      .default("field_and_values"),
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
    uniqueIndex("custom_fields_guestlist_key_unique").on(t.guestlistId, t.key),
    index("custom_fields_guestlist_status_idx").on(t.guestlistId, t.status),
    index("custom_fields_guestlist_sort_idx").on(t.guestlistId, t.sortOrder),
    index("custom_fields_event_status_idx").on(t.eventId, t.status),
    check(
      "custom_fields_options_array_check",
      sql`${t.options} IS NULL OR jsonb_typeof(${t.options}) = 'array'`,
    ),
  ],
);

export type CustomField = typeof customFields.$inferSelect;
export type NewCustomField = typeof customFields.$inferInsert;
