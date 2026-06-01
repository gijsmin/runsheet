import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { workspaces } from "./workspaces";

export type DomainEventPayload = Record<string, unknown>;

export const domainEvents = pgTable(
  "domain_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    // No default: a missing payload would fail relay parse, so fail fast at INSERT.
    payload: jsonb("payload").$type<DomainEventPayload>().notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    // Lease: a relay claims a row, dispatches outside the tx, settles only if it still owns the lease.
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lockedBy: text("locked_by"),
    // Terminal state set when attempts reaches max; excluded from claims.
    deadLetteredAt: timestamp("dead_lettered_at", { withTimezone: true }),
  },
  (t) => [
    // Partial index over claimable rows only (unpublished, not dead-lettered).
    index("domain_events_unpublished_idx")
      .on(t.occurredAt)
      .where(sql`${t.publishedAt} IS NULL AND ${t.deadLetteredAt} IS NULL`),
    index("domain_events_dead_letter_idx")
      .on(t.deadLetteredAt)
      .where(sql`${t.deadLetteredAt} IS NOT NULL`),
    index("domain_events_workspace_timeline_idx").on(
      t.workspaceId,
      sql`${t.occurredAt} DESC`,
    ),
    check(
      "domain_events_payload_object_check",
      sql`jsonb_typeof(${t.payload}) = 'object'`,
    ),
  ],
);

export type DomainEvent = typeof domainEvents.$inferSelect;
export type NewDomainEvent = typeof domainEvents.$inferInsert;
