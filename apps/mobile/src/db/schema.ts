import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/**
 * On-device source of truth. Every operational table is account- and
 * workspace-scoped; queries must always filter by scope so no data can leak
 * across workspaces or accounts. Timestamps are ISO-8601 TEXT (matches the
 * API's DateTime scalar and sorts lexicographically).
 */

/** Durable write-intent kinds; lives here so the column is typed at the source. */
export type OutboxOperationType =
  | "ATTENDEE_CREATE"
  | "ATTENDEE_UPDATE"
  | "ATTENDEE_RESTORE"
  | "ATTENDEE_APPROVE"
  | "ATTENDEE_DECLINE"
  | "CHECK_IN"
  | "CHECK_IN_UNDO"
  | "ITEM_ASSIGN"
  | "ITEM_REMOVE"
  | "ITEM_APPROVE"
  | "ITEM_DECLINE"
  | "ITEM_REVOKE"
  | "ITEM_ISSUE"
  | "ITEM_UNDO_ISSUE"
  | "REMARK_CREATE"
  | "REMARK_UPDATE";

/** What a local assigned-item row is waiting to have applied on the server. */
export type AssignedItemPendingOp =
  | "assign"
  | "remove"
  | "approve"
  | "decline"
  | "revoke"
  | "issue"
  | "undoIssue";

/** App-level bookkeeping (last_user_id guards cross-account data isolation). */
export const appMeta = sqliteTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value"),
});

/** Cached bootstrap payload so an offline launch can render account identity. */
export const accountCache = sqliteTable("account_cache", {
  userId: text("user_id").primaryKey(),
  /** JSON: SessionUser fragment (non-secret identity fields only). */
  userJson: text("user_json").notNull(),
  /** JSON: SessionWorkspaceMembership[] (memberships + workspace summaries). */
  membershipsJson: text("memberships_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Viewer permission keys per workspace (last synchronized authorization state). */
export const workspaceCache = sqliteTable("workspace_cache", {
  workspaceId: text("workspace_id").primaryKey(),
  accountId: text("account_id").notNull(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  permissionsJson: text("permissions_json").notNull().default("[]"),
  updatedAt: text("updated_at").notNull(),
});

/**
 * One row per (workspace, event) sync scope. The workspace-level row uses
 * eventId '' and carries the selected event id for that workspace.
 */
export const workspaceSyncState = sqliteTable(
  "workspace_sync_state",
  {
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull().default(""),
    lastSyncAt: text("last_sync_at"),
    /** Keyset cursor for the incremental change feed (event rows only). */
    changesCursor: text("changes_cursor"),
    syncGeneration: integer("sync_generation").notNull().default(0),
    /** Stable generation for an interrupted full snapshot; cleared on sweep. */
    fullSnapshotGeneration: integer("full_snapshot_generation"),
    lastSyncErrorJson: text("last_sync_error_json"),
    selectedEventId: text("selected_event_id"),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.eventId] })],
);

export const events = sqliteTable(
  "events",
  {
    /** Server id — events are never created on the device. */
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    workspaceId: text("workspace_id").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    timezone: text("timezone").notNull(),
    status: text("status").notNull(),
    scheduleState: text("schedule_state"),
    /** min(dates.startsAt) — drives "nearest upcoming" default selection. */
    firstStartsAt: text("first_starts_at"),
    permissionsJson: text("permissions_json").notNull().default("[]"),
    serverUpdatedAt: text("server_updated_at"),
    syncedAt: text("synced_at"),
  },
  (table) => [
    index("events_workspace_idx").on(
      table.workspaceId,
      table.scheduleState,
      table.firstStartsAt,
    ),
  ],
);

export const eventDates = sqliteTable(
  "event_dates",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    startsAt: text("starts_at").notNull(),
    endsAt: text("ends_at").notNull(),
    name: text("name"),
    isShowDay: integer("is_show_day").notNull().default(0),
  },
  (table) => [index("event_dates_event_idx").on(table.eventId, table.startsAt)],
);

export const guestlists = sqliteTable(
  "guestlists",
  {
    /** Server id — guestlists are never created on the device. */
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    codePrefix: text("code_prefix").notNull(),
    color: text("color"),
    status: text("status").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    /** JSON: CustomField definitions (id/label/key/type/required/options/sortOrder/status). */
    customFieldsJson: text("custom_fields_json").notNull().default("[]"),
    serverUpdatedAt: text("server_updated_at"),
  },
  (table) => [index("guestlists_event_idx").on(table.eventId, table.sortOrder)],
);

export const attendees = sqliteTable(
  "attendees",
  {
    /**
     * Local primary key: the server uuid for pulled rows, a client uuid for
     * offline creations. Never rewritten — a create ack fills serverId.
     */
    id: text("id").primaryKey(),
    serverId: text("server_id"),
    accountId: text("account_id").notNull(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    guestlistId: text("guestlist_id").notNull(),
    /** Server-allocated; null until an offline creation is acknowledged. */
    displayNumber: integer("display_number"),
    displayId: text("display_id"),
    name: text("name").notNull(),
    email: text("email"),
    status: text("status").notNull(),
    source: text("source").notNull().default("INTERNAL"),
    /** JSON: string[] of event date ids the attendee attends. */
    eventDateIdsJson: text("event_date_ids_json").notNull().default("[]"),
    /** Maintained by mappers: lower(name + email + displayId + guestlist name). */
    searchText: text("search_text").notNull(),
    syncStatus: text("sync_status").notNull().default("synced"),
    /** Server row vanished from a pull while local pending ops existed. */
    deletedRemotely: integer("deleted_remotely").notNull().default(0),
    syncGeneration: integer("sync_generation").notNull().default(0),
    /** Server concurrency version (attendees.version); null until first sync. */
    serverVersion: integer("server_version"),
    serverUpdatedAt: text("server_updated_at"),
    serverCreatedAt: text("server_created_at"),
    localUpdatedAt: text("local_updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("attendees_server_id_unique").on(table.serverId),
    index("attendees_event_status_idx").on(
      table.eventId,
      table.status,
      table.displayNumber,
    ),
    index("attendees_event_guestlist_idx").on(table.eventId, table.guestlistId),
    index("attendees_event_sync_idx").on(table.eventId, table.syncStatus),
    index("attendees_workspace_idx").on(table.workspaceId),
    index("attendees_scope_order_idx").on(
      table.workspaceId,
      table.eventId,
      table.deletedRemotely,
      table.name,
      table.id,
    ),
  ],
);

export const attendeeCustomFieldValues = sqliteTable(
  "attendee_custom_field_values",
  {
    /** Local attendee id (attendees.id). */
    attendeeId: text("attendee_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    customFieldId: text("custom_field_id").notNull(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    /** JSON-encoded value; SQL NULL means the value was cleared. */
    valueJson: text("value_json"),
  },
  (table) => [primaryKey({ columns: [table.attendeeId, table.customFieldId] })],
);

/**
 * The event's item catalog — what an operator can assign. Pulled only when the
 * viewer holds `item.view`; absent otherwise, and the Add control goes with it.
 * `datesJson` is the item's allowed event dates; `guestlistsJson` is its target
 * guestlists, where an EMPTY list means every guestlist (the server's rule).
 */
export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    color: text("color"),
    icon: text("icon"),
    /** `specific_dates` | `not_date_specific`. */
    appliesToMode: text("applies_to_mode").notNull(),
    assignmentScope: text("assignment_scope").notNull(),
    status: text("status").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    datesJson: text("dates_json").notNull().default("[]"),
    guestlistsJson: text("guestlists_json").notNull().default("[]"),
    /** `UNLIMITED` | `TOTAL` | `PER_DATE` — availability info in the add sheet. */
    quantityLimitMode: text("quantity_limit_mode")
      .notNull()
      .default("UNLIMITED"),
    quantityLimit: integer("quantity_limit"),
    /** JSON: { eventDateId, limit }[] — PER_DATE overrides per date. */
    dateLimitsJson: text("date_limits_json").notNull().default("[]"),
    serverUpdatedAt: text("server_updated_at"),
  },
  (table) => [index("items_event_sort_idx").on(table.eventId, table.sortOrder)],
);

/**
 * One row per assigned UNIT — the server has no quantity column, so a quantity
 * of three is three rows. `issuedAt` (not a status) is what makes a unit issued.
 *
 * `id` doubles as the server id: a pulled row carries the server's uuid, and a
 * unit assigned on the device carries a client uuid until the assign is
 * acknowledged — at which point the pull replaces the row wholesale. So
 * `pendingOp === "assign"` is exactly "this unit has no server id yet", and
 * every other operation (approve / issue / remove) addresses `id` directly.
 *
 * A pull must not overwrite a row carrying a `pendingOp`: the local intent is
 * newer than anything the server can tell us about it.
 */
export const assignedItems = sqliteTable(
  "assigned_items",
  {
    id: text("id").primaryKey(),
    attendeeId: text("attendee_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    itemId: text("item_id").notNull(),
    itemName: text("item_name").notNull(),
    itemCategory: text("item_category").notNull(),
    itemColor: text("item_color"),
    eventDateId: text("event_date_id"),
    status: text("status").notNull(),
    issuedAt: text("issued_at"),
    /**
     * Server createdAt — the stable tiebreak when picking which unit to issue.
     * Defaults to empty for rows written before this column existed; the next
     * pull replaces them wholesale.
     */
    createdAt: text("created_at").notNull().default(""),
    pendingOp: text("pending_op").$type<AssignedItemPendingOp>(),
    /** Optimistically removed; hidden from the UI until the server confirms. */
    deletedLocally: integer("deleted_locally").notNull().default(0),
  },
  (table) => [index("assigned_items_attendee_idx").on(table.attendeeId)],
);

/**
 * Team remarks on an attendee (internal-only text; gated by
 * `attendee.remarks.view`). `id` doubles as the server id, exactly like
 * assigned items: a remark composed on the device carries a client uuid and
 * `pendingOp='create'` until its ack replaces it with the server's row. A pull
 * never touches a row carrying a `pendingOp`.
 */
export const attendeeRemarks = sqliteTable(
  "attendee_remarks",
  {
    id: text("id").primaryKey(),
    attendeeId: text("attendee_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    body: text("body").notNull(),
    createdByName: text("created_by_name"),
    createdByTitle: text("created_by_title"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    pendingOp: text("pending_op").$type<"create" | "update">(),
  },
  (table) => [index("attendee_remarks_attendee_idx").on(table.attendeeId)],
);

/**
 * Related-attendee links, read-only on the device and mirrored one-directional
 * exactly as the server reads them (`Attendee.relatedAttendees`). Presentation
 * joins the locally-synced counterpart attendee row; a counterpart missing
 * locally (removed remotely, other guestlist filter) simply doesn't render.
 */
export const attendeeRelations = sqliteTable(
  "attendee_relations",
  {
    attendeeId: text("attendee_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    /** The counterpart's SERVER id — joined against attendees.serverId. */
    relatedAttendeeServerId: text("related_attendee_server_id").notNull(),
    relationType: text("relation_type"),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.attendeeId, table.relatedAttendeeServerId] }),
  ],
);

/**
 * ACTIVE check-ins only. A local undo deletes the row (the server keeps
 * history). eventDateId uses '' as the date-less sentinel so the unique
 * index holds where SQL NULLs would not.
 */
export const checkIns = sqliteTable(
  "check_ins",
  {
    /** Server id, or a client uuid while the check-in is pending. */
    id: text("id").primaryKey(),
    attendeeId: text("attendee_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    eventDateId: text("event_date_id").notNull().default(""),
    checkedInAt: text("checked_in_at").notNull(),
    checkedInByName: text("checked_in_by_name"),
    pending: integer("pending").notNull().default(0),
  },
  (table) => [
    uniqueIndex("check_ins_attendee_date_unique").on(
      table.attendeeId,
      table.eventDateId,
    ),
    index("check_ins_event_idx").on(table.eventId),
  ],
);

export const outboxOperations = sqliteTable(
  "outbox_operations",
  {
    /** Autoincrement id doubles as strict FIFO dispatch order. */
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: text("type").$type<OutboxOperationType>().notNull(),
    accountId: text("account_id").notNull(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    entityLocalId: text("entity_local_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    entityServerId: text("entity_server_id"),
    payloadJson: text("payload_json").notNull(),
    /** Pre-edit snapshot of touched fields + baseVersion (null for creates). */
    baselineJson: text("baseline_json"),
    /** Sent to the server as clientOperationId — replay-safe dedupe key. */
    idempotencyKey: text("idempotency_key").notNull(),
    /** Logical action key (e.g. CHECK_IN:<localId>:<dateId>) for double-tap dedupe. */
    operationKey: text("operation_key").notNull(),
    status: text("status").notNull().default("pending"),
    attemptCount: integer("attempt_count").notNull().default(0),
    createdAt: text("created_at").notNull(),
    lastAttemptAt: text("last_attempt_at"),
    nextAttemptAt: text("next_attempt_at"),
    lastErrorCategory: text("last_error_category"),
    lastErrorMessage: text("last_error_message"),
  },
  (table) => [
    uniqueIndex("outbox_active_key_unique")
      .on(table.operationKey)
      .where(sql`status IN ('pending', 'inflight')`),
    index("outbox_dispatch_idx").on(
      table.accountId,
      table.workspaceId,
      table.eventId,
      table.status,
      table.nextAttemptAt,
      table.id,
    ),
    index("outbox_entity_idx").on(table.entityLocalId),
  ],
);

export const syncConflicts = sqliteTable(
  "sync_conflicts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountId: text("account_id").notNull(),
    workspaceId: text("workspace_id").notNull(),
    eventId: text("event_id").notNull(),
    entityType: text("entity_type").notNull().default("attendee"),
    entityLocalId: text("entity_local_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    /** JSON: string[] of conflicting field names ("__deleted__" for removals). */
    fieldsJson: text("fields_json").notNull(),
    serverSnapshotJson: text("server_snapshot_json").notNull(),
    localSnapshotJson: text("local_snapshot_json").notNull(),
    outboxOperationIdsJson: text("outbox_operation_ids_json").notNull(),
    createdAt: text("created_at").notNull(),
    resolvedAt: text("resolved_at"),
    resolution: text("resolution"),
  },
  (table) => [
    index("sync_conflicts_entity_idx").on(
      table.entityLocalId,
      table.resolvedAt,
    ),
  ],
);
