import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewOAuthState,
  type OAuthState,
  oauthStates,
} from "../schema/oauth-states";
import type { DbClient } from "../types";

export type CreateOAuthStateInput = Pick<
  NewOAuthState,
  | "provider"
  | "stateHash"
  | "nonceHash"
  | "intent"
  | "expiresAt"
  | "userId"
  | "invitationTokenHash"
  | "redirectPath"
>;

export type OAuthStatesRepository = ReturnType<
  typeof createOAuthStatesRepository
>;

/** Repository factory for single-use OAuth state rows. */
export const createOAuthStatesRepository = (db: DbClient) => ({
  /** Creates a short-lived OAuth state row. Raw state and nonce values must be hashed by the caller. */
  create: (input: CreateOAuthStateInput): Promise<OAuthState> =>
    db
      .insert(oauthStates)
      .values({
        provider: input.provider,
        stateHash: input.stateHash,
        nonceHash: input.nonceHash,
        intent: input.intent,
        userId: input.userId ?? null,
        invitationTokenHash: input.invitationTokenHash ?? null,
        redirectPath: input.redirectPath ?? null,
        expiresAt: input.expiresAt,
      })
      .returning()
      .then(([row]) => {
        if (!row)
          return throwRepoInvariant(
            "oauthStates",
            "create",
            "insert returned no rows",
          );
        return row;
      }),

  /** Atomically consumes one unexpired state row by provider + state hash. Returns null for missing, expired, or replayed state. */
  consumeByStateHash: (args: {
    provider: string;
    stateHash: string;
    consumedAt: Date;
  }): Promise<OAuthState | null> =>
    db
      .update(oauthStates)
      .set({ consumedAt: args.consumedAt, updatedAt: args.consumedAt })
      .where(
        and(
          eq(oauthStates.provider, args.provider),
          eq(oauthStates.stateHash, args.stateHash),
          isNull(oauthStates.consumedAt),
          gt(oauthStates.expiresAt, args.consumedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Deletes expired state rows. Intended for operational cleanup and tests; callback security does not depend on cleanup. */
  deleteExpired: (now: Date): Promise<number> =>
    db
      .delete(oauthStates)
      .where(lt(oauthStates.expiresAt, now))
      .returning({ id: oauthStates.id })
      .then((rows) => rows.length),
});
