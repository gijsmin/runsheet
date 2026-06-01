import { and, eq } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type AuthIdentity,
  authIdentities,
  type NewAuthIdentity,
} from "../schema/auth-identities";
import { type User, users } from "../schema/users";
import type { DbClient } from "../types";

const PASSWORD_PROVIDER = "password";

export interface PasswordIdentityWithUser {
  identity: AuthIdentity;
  user: User;
}

export type AuthIdentitiesRepository = ReturnType<
  typeof createAuthIdentitiesRepository
>;

/** Repository factory for the `auth_identities` table. */
export const createAuthIdentitiesRepository = (db: DbClient) => ({
  /** Creates an auth identity row from the given new-identity input. */
  create: (data: NewAuthIdentity): Promise<AuthIdentity> =>
    db
      .insert(authIdentities)
      .values(data)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "authIdentities",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds an auth identity by its `(provider, providerAccountId)` tuple; returns null when missing. */
  findByProviderAccount: (
    provider: string,
    providerAccountId: string,
  ): Promise<AuthIdentity | null> =>
    db
      .select()
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.provider, provider),
          eq(authIdentities.providerAccountId, providerAccountId),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds an auth identity and its user by provider account tuple; returns null when missing. */
  findProviderAccountWithUser: (args: {
    provider: string;
    providerAccountId: string;
  }): Promise<PasswordIdentityWithUser | null> =>
    db
      .select({ identity: authIdentities, user: users })
      .from(authIdentities)
      .innerJoin(users, eq(authIdentities.userId, users.id))
      .where(
        and(
          eq(authIdentities.provider, args.provider),
          eq(authIdentities.providerAccountId, args.providerAccountId),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists all identities for a user. Password hashes and provider account ids remain server-side. */
  findByUserId: (userId: string): Promise<AuthIdentity[]> =>
    db.select().from(authIdentities).where(eq(authIdentities.userId, userId)),

  /** Finds one identity for a user/provider pair; returns null when missing. */
  findByUserAndProvider: (args: {
    userId: string;
    provider: string;
  }): Promise<AuthIdentity | null> =>
    db
      .select()
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.userId, args.userId),
          eq(authIdentities.provider, args.provider),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Deletes one identity for a user/provider pair; returns the deleted row or null when already absent. */
  deleteByUserAndProvider: (args: {
    userId: string;
    provider: string;
  }): Promise<AuthIdentity | null> =>
    db
      .delete(authIdentities)
      .where(
        and(
          eq(authIdentities.userId, args.userId),
          eq(authIdentities.provider, args.provider),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Finds a password identity and its user by pre-normalized email; the caller must normalize. */
  findPasswordIdentityByEmail: (
    normalizedEmail: string,
  ): Promise<PasswordIdentityWithUser | null> =>
    db
      .select({ identity: authIdentities, user: users })
      .from(authIdentities)
      .innerJoin(users, eq(authIdentities.userId, users.id))
      .where(
        and(
          eq(authIdentities.provider, PASSWORD_PROVIDER),
          eq(authIdentities.providerAccountId, normalizedEmail),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a password identity for a user id; returns null when the account has no password sign-in method. */
  findPasswordIdentityByUserId: (
    userId: string,
  ): Promise<AuthIdentity | null> =>
    db
      .select()
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.provider, PASSWORD_PROVIDER),
          eq(authIdentities.userId, userId),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Locks a password identity row for transactional auth-state changes. */
  lockPasswordIdentityById: (id: string): Promise<AuthIdentity | null> =>
    db
      .select()
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.id, id),
          eq(authIdentities.provider, PASSWORD_PROVIDER),
        ),
      )
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /**
   * Rewrites the `email` and `providerAccountId` on a password identity row.
   * The two must move together because the password-identity invariant is
   * `providerAccountId = normalizedEmail`. Only touches the password row; any
   * other-provider identities for the user (e.g. Google) are left intact.
   */
  updatePasswordEmailAndProviderAccountId: (args: {
    id: string;
    email: string;
    updatedAt: Date;
  }): Promise<AuthIdentity> =>
    db
      .update(authIdentities)
      .set({
        email: args.email,
        providerAccountId: args.email,
        updatedAt: args.updatedAt,
      })
      .where(
        and(
          eq(authIdentities.id, args.id),
          eq(authIdentities.provider, PASSWORD_PROVIDER),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "authIdentities",
            "updatePasswordEmailAndProviderAccountId",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Replaces the password hash for a password identity. */
  updatePasswordHash: (args: {
    id: string;
    passwordHash: string;
    updatedAt: Date;
  }): Promise<AuthIdentity> =>
    db
      .update(authIdentities)
      .set({ passwordHash: args.passwordHash, updatedAt: args.updatedAt })
      .where(
        and(
          eq(authIdentities.id, args.id),
          eq(authIdentities.provider, PASSWORD_PROVIDER),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "authIdentities",
            "updatePasswordHash",
            "update returned no rows",
          );
        }
        return row;
      }),
});
