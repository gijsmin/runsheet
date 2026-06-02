import { asc, eq } from "drizzle-orm";
import { type EmailOutbox, emailOutbox } from "../../schema/email-outbox";
import type { DbClient } from "../../types";

export const createEmailOutboxReadRepository = (db: DbClient) => ({
  /** For tests: list rows by recipient hash. */
  listByRecipientHash: async (recipientHash: string): Promise<EmailOutbox[]> =>
    db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.recipientHash, recipientHash))
      .orderBy(asc(emailOutbox.createdAt)),

  /** For tests: list all rows. */
  listAll: async (): Promise<EmailOutbox[]> =>
    db.select().from(emailOutbox).orderBy(asc(emailOutbox.createdAt)),
});
