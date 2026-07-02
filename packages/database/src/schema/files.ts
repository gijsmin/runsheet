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
import { fileKindValues, fileStatusValues } from "../enums";
import { events } from "./events";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const fileKindEnum = pgEnum("file_kind", fileKindValues);
export const fileStatusEnum = pgEnum("file_status", fileStatusValues);

export const files = pgTable(
  "files",
  {
    // No defaultRandom(): the upload flow supplies the id (it is part of the
    // storage key before the row exists). See files.repo insertPending.
    id: uuid("id").primaryKey(),
    workspaceId: uuid("workspace_id").references(
      (): AnyPgColumn => workspaces.id,
      {
        onDelete: "restrict",
      },
    ),
    eventId: uuid("event_id").references((): AnyPgColumn => events.id, {
      onDelete: "restrict",
    }),
    userId: uuid("user_id").references((): AnyPgColumn => users.id, {
      onDelete: "restrict",
    }),
    kind: fileKindEnum("kind").notNull(),
    status: fileStatusEnum("status").notNull().default("pending"),
    storageProvider: text("storage_provider").notNull(),
    bucket: text("bucket").notNull(),
    storageKey: text("storage_key").notNull(),
    name: text("name").notNull(),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes"),
    uploadedBy: uuid("uploaded_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    uploadExpiresAt: timestamp("upload_expires_at", {
      withTimezone: true,
    }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    storageDeletedAt: timestamp("storage_deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("files_storage_identity_unique").on(
      t.storageProvider,
      t.bucket,
      t.storageKey,
    ),
    index("files_workspace_kind_idx")
      .on(t.workspaceId, t.kind)
      .where(sql`${t.workspaceId} IS NOT NULL`),
    index("files_event_kind_idx")
      .on(t.eventId, t.kind)
      .where(sql`${t.eventId} IS NOT NULL`),
    index("files_user_kind_idx")
      .on(t.userId, t.kind)
      .where(sql`${t.userId} IS NOT NULL`),
    index("files_uploaded_by_idx").on(t.uploadedBy),
    index("files_pending_expiry_idx")
      .on(t.status, t.uploadExpiresAt)
      .where(sql`${t.status} = 'pending'`),
    index("files_storage_cleanup_idx")
      .on(t.deletedAt, t.storageDeletedAt)
      .where(sql`${t.deletedAt} IS NOT NULL AND ${t.storageDeletedAt} IS NULL`),
    // The `template_media` branch compares `kind::text` (not the enum literal)
    // so the constraint can be created in the same transaction the enum value
    // is added — drizzle's migrator runs all migrations in one transaction, and
    // Postgres rejects an uncommitted enum literal there.
    check(
      "files_kind_scope_check",
      sql`(
        ${t.kind} = 'workspace_logo'
        AND ${t.workspaceId} IS NOT NULL
        AND ${t.eventId} IS NULL
        AND ${t.userId} IS NULL
      ) OR (
        ${t.kind} = 'event_image'
        AND ${t.workspaceId} IS NOT NULL
        AND ${t.eventId} IS NOT NULL
        AND ${t.userId} IS NULL
      ) OR (
        ${t.kind} = 'user_avatar'
        AND ${t.userId} IS NOT NULL
        AND ${t.workspaceId} IS NULL
        AND ${t.eventId} IS NULL
      ) OR (
        ${t.kind}::text = 'template_media'
        AND ${t.workspaceId} IS NOT NULL
        AND ${t.eventId} IS NOT NULL
        AND ${t.userId} IS NULL
      )`,
    ),
    check(
      "files_uploaded_metadata_check",
      sql`${t.status} <> 'uploaded' OR (
        ${t.mimeType} IS NOT NULL
        AND ${t.sizeBytes} IS NOT NULL
        AND ${t.sizeBytes} > 0
      )`,
    ),
    check(
      "files_positive_size_check",
      sql`${t.sizeBytes} IS NULL OR ${t.sizeBytes} > 0`,
    ),
    check(
      "files_completed_status_check",
      sql`${t.completedAt} IS NULL OR ${t.status} = 'uploaded'`,
    ),
    check(
      "files_storage_deleted_product_deleted_check",
      sql`${t.storageDeletedAt} IS NULL OR ${t.deletedAt} IS NOT NULL`,
    ),
  ],
);

export type File = typeof files.$inferSelect;
export type NewFile = typeof files.$inferInsert;
