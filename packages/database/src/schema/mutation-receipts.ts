import {
  type AnyPgColumn,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { workspaces } from "./workspaces";

// Replay-dedupe receipts for client-retried mutations (mobile offline sync).
// One row per applied (workspace, client operation id); a retry that finds its
// receipt returns the recorded outcome instead of re-applying. `attendee_id`
// intentionally has no FK so the receipt outlives an attendee hard delete.
// Retention/pruning is a documented follow-up (see `created_at` index).
export const mutationReceipts = pgTable(
  "mutation_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references((): AnyPgColumn => users.id, { onDelete: "cascade" }),
    clientOperationId: text("client_operation_id").notNull(),
    operationType: text("operation_type").notNull(),
    payloadHash: text("payload_hash").notNull(),
    attendeeId: uuid("attendee_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // Operation ids are workspace-scoped: the same client id in two workspaces
    // is two independent operations. This unique index is the replay race guard.
    uniqueIndex("mutation_receipts_workspace_operation_unique").on(
      t.workspaceId,
      t.clientOperationId,
    ),
    index("mutation_receipts_created_at_idx").on(t.createdAt),
  ],
);

export type MutationReceipt = typeof mutationReceipts.$inferSelect;
export type NewMutationReceipt = typeof mutationReceipts.$inferInsert;
