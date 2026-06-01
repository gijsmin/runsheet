import { and, eq, inArray, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EmailPreference,
  emailPreferences,
  type NewEmailPreference,
} from "../schema/email-preferences";
import type { DbClient } from "../types";

export type UpsertEmailPreferenceInput = {
  userId: string;
  emailType: string;
  enabled: boolean;
  updatedAt?: Date;
};

export type EmailPreferencesRepository = ReturnType<
  typeof createEmailPreferencesRepository
>;

/** Repository factory for the `email_preferences` table. */
export const createEmailPreferencesRepository = (db: DbClient) => ({
  /** Lists all persisted preference rows for a user. */
  listForUser: (userId: string): Promise<EmailPreference[]> =>
    db
      .select()
      .from(emailPreferences)
      .where(eq(emailPreferences.userId, userId)),

  /** Finds one persisted preference row for a user and email type. */
  findByUserAndType: (args: {
    userId: string;
    emailType: string;
  }): Promise<EmailPreference | null> =>
    db
      .select()
      .from(emailPreferences)
      .where(
        and(
          eq(emailPreferences.userId, args.userId),
          eq(emailPreferences.emailType, args.emailType),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Upserts one user preference row and refreshes `updated_at`. */
  upsertOne: (input: UpsertEmailPreferenceInput): Promise<EmailPreference> => {
    const updatedAt = input.updatedAt ?? new Date();
    const values: NewEmailPreference = {
      userId: input.userId,
      emailType: input.emailType,
      enabled: input.enabled,
      updatedAt,
    };
    return db
      .insert(emailPreferences)
      .values(values)
      .onConflictDoUpdate({
        target: [emailPreferences.userId, emailPreferences.emailType],
        set: { enabled: input.enabled, updatedAt },
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "emailPreferences",
            "upsertOne",
            "upsert returned no row",
          );
        }
        return row;
      });
  },

  /** Upserts multiple user preference rows and refreshes `updated_at`. */
  upsertMany: async (
    inputs: readonly UpsertEmailPreferenceInput[],
  ): Promise<EmailPreference[]> => {
    if (inputs.length === 0) return [];
    const values = inputs.map(
      (input): NewEmailPreference => ({
        userId: input.userId,
        emailType: input.emailType,
        enabled: input.enabled,
        updatedAt: input.updatedAt ?? new Date(),
      }),
    );
    return db
      .insert(emailPreferences)
      .values(values)
      .onConflictDoUpdate({
        target: [emailPreferences.userId, emailPreferences.emailType],
        set: {
          enabled: sql`excluded.enabled`,
          updatedAt: sql`excluded.updated_at`,
        },
      })
      .returning();
  },

  /** Returns the persisted enabled value, defaulting missing rows to enabled. */
  isEnabledForUser: async (args: {
    userId: string;
    emailType: string;
  }): Promise<boolean> => {
    const row = await db
      .select({ enabled: emailPreferences.enabled })
      .from(emailPreferences)
      .where(
        and(
          eq(emailPreferences.userId, args.userId),
          eq(emailPreferences.emailType, args.emailType),
        ),
      )
      .limit(1)
      .then(([result]) => result ?? null);
    return row?.enabled ?? true;
  },

  /** Lists persisted preference rows for one user limited to the given email types. */
  listForUserAndTypes: (args: {
    userId: string;
    emailTypes: readonly string[];
  }): Promise<EmailPreference[]> => {
    if (args.emailTypes.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(emailPreferences)
      .where(
        and(
          eq(emailPreferences.userId, args.userId),
          inArray(emailPreferences.emailType, [...args.emailTypes]),
        ),
      );
  },
});
