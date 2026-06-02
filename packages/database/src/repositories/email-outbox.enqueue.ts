import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EmailOutbox,
  emailOutbox,
  type NewEmailOutbox,
} from "../schema/email-outbox";
import type { DbClient } from "../types";
import type {
  InsertQueuedInput,
  InsertQueuedResult,
} from "./email-outbox.types";

export const createEmailOutboxEnqueueRepository = (db: DbClient) => ({
  /**
   * Inserts a queued row. When `dedupeKey` is non-null and a row with the same
   * key already exists, this is a no-op and returns `{ deduped: true }`.
   */
  insertQueued: async (
    input: InsertQueuedInput,
  ): Promise<InsertQueuedResult> => {
    const values: NewEmailOutbox = {
      templateKey: input.templateKey,
      templateVersion: input.templateVersion,
      recipientEmail: input.recipientEmail,
      recipientHash: input.recipientHash,
      fromAddress: input.fromAddress,
      replyTo: input.replyTo ?? null,
      subject: input.subject,
      html: input.html,
      text: input.text,
      status: "queued",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? 5,
      nextAttemptAt: input.nextAttemptAt ?? new Date(),
      dedupeKey: input.dedupeKey ?? null,
      metadata: input.metadata ?? null,
    };

    if (!values.dedupeKey) {
      const [inserted] = await db
        .insert(emailOutbox)
        .values(values)
        .returning();
      if (!inserted) {
        return throwRepoInvariant(
          "emailOutbox",
          "insertQueued",
          "insert returned no rows",
        );
      }
      return { row: inserted, deduped: false };
    }

    const [inserted] = await db
      .insert(emailOutbox)
      .values(values)
      .onConflictDoNothing()
      .returning();
    if (inserted) {
      return { row: inserted, deduped: false };
    }
    const [existing] = await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.dedupeKey, values.dedupeKey))
      .limit(1);
    if (!existing) {
      return throwRepoInvariant(
        "emailOutbox",
        "insertQueued",
        "dedupe conflict but existing row not found",
      );
    }
    return { row: existing, deduped: true };
  },

  /** Finds one email outbox row by id. */
  findById: async (id: string): Promise<EmailOutbox | null> => {
    const [row] = await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.id, id))
      .limit(1);
    return row ?? null;
  },
});
