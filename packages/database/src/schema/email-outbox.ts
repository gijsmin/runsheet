import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  emailOutboxStatusValues,
  emailProviderValues,
} from "../enums/email-outbox";

export const emailOutboxStatusEnum = pgEnum(
  "email_outbox_status",
  emailOutboxStatusValues,
);

export const emailProviderEnum = pgEnum("email_provider", emailProviderValues);

export type EmailOutboxMetadata = {
  workspaceId?: string;
  invitationId?: string;
  userId?: string;
  resourceId?: string;
  source?: "system" | "event";
  criticality?: "critical" | "best_effort";
};

export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    templateKey: varchar("template_key", { length: 120 }).notNull(),
    templateVersion: integer("template_version").notNull(),

    recipientEmail: text("recipient_email").notNull(),
    recipientHash: varchar("recipient_hash", { length: 64 }).notNull(),
    fromAddress: text("from_address").notNull(),
    replyTo: text("reply_to"),

    subject: text("subject"),
    html: text("html"),
    text: text("text"),

    provider: emailProviderEnum("provider"),
    providerMessageId: text("provider_message_id"),

    status: emailOutboxStatusEnum("status").notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    lastErrorCode: varchar("last_error_code", { length: 40 }),
    lastErrorMessageRedacted: text("last_error_message_redacted"),

    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lockedBy: varchar("locked_by", { length: 64 }),

    dedupeKey: varchar("dedupe_key", { length: 128 }),

    metadata: jsonb("metadata").$type<EmailOutboxMetadata>(),

    sentAt: timestamp("sent_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    bodyPurgeAt: timestamp("body_purge_at", { withTimezone: true }),
    bodyPurgedAt: timestamp("body_purged_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("email_outbox_due_idx")
      .on(t.nextAttemptAt)
      .where(sql`${t.status} = 'queued'`),
    index("email_outbox_locked_idx")
      .on(t.lockedAt)
      .where(sql`${t.status} = 'processing'`),
    uniqueIndex("email_outbox_dedupe_idx")
      .on(t.dedupeKey)
      .where(sql`${t.dedupeKey} IS NOT NULL`),
    index("email_outbox_body_purge_idx")
      .on(t.bodyPurgeAt)
      .where(sql`${t.bodyPurgedAt} IS NULL`),
    index("email_outbox_recipient_hash_idx").on(t.recipientHash, t.createdAt),
    index("email_outbox_template_idx").on(t.templateKey, t.createdAt),
    index("email_outbox_status_created_idx").on(t.status, t.createdAt),
  ],
);

export type EmailOutbox = typeof emailOutbox.$inferSelect;
export type NewEmailOutbox = typeof emailOutbox.$inferInsert;
