import { hashPassword, normalizeEmail } from "@runsheet/auth/hashing";
import type { Repositories, User } from "../../index";
import { APP_SEED_PASSWORD, APP_SEED_USERS } from "./constants";

export type AppSeedUsers = {
  admin: User;
  manager: User;
  viewer: User;
  creator: User;
  capture: User;
};

/** Seeds the app users and their password identities. Safe to rerun. */
export const seedAppUsers = async (
  repos: Repositories,
): Promise<AppSeedUsers> => ({
  admin: await ensureSeedUser(repos, {
    ...APP_SEED_USERS.admin,
    password: APP_SEED_PASSWORD,
  }),
  manager: await ensureSeedUser(repos, {
    ...APP_SEED_USERS.manager,
    password: APP_SEED_PASSWORD,
  }),
  viewer: await ensureSeedUser(repos, {
    ...APP_SEED_USERS.viewer,
    password: APP_SEED_PASSWORD,
  }),
  creator: await ensureSeedUser(repos, {
    ...APP_SEED_USERS.creator,
    password: APP_SEED_PASSWORD,
  }),
  capture: await ensureSeedUser(repos, {
    ...APP_SEED_USERS.capture,
    password: APP_SEED_PASSWORD,
  }),
});

const ensureSeedUser = async (
  repos: Repositories,
  args: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  },
): Promise<User> => {
  const normalizedEmail = normalizeEmail(args.email);
  const existingUser = await repos.users.findByEmail(normalizedEmail);
  const user =
    existingUser ??
    (await repos.users.create({
      email: normalizedEmail,
      firstName: args.firstName,
      lastName: args.lastName,
    }));

  const existingIdentity = await repos.authIdentities.findByProviderAccount(
    "password",
    normalizedEmail,
  );

  if (!existingIdentity) {
    const passwordHash = await hashPassword(args.password);
    await repos.authIdentities.create({
      userId: user.id,
      provider: "password",
      providerAccountId: normalizedEmail,
      email: normalizedEmail,
      passwordHash,
    });
  }

  // Seeded users are always email-verified so dev logins skip the
  // verification gate. Idempotent: a rerun leaves an existing
  // verification time untouched.
  const verifiedUser = await repos.users.markEmailVerifiedIfNull({
    userId: user.id,
    verifiedAt: new Date(),
  });

  // Reruns intentionally do not reset an existing seed password.
  return verifiedUser ?? user;
};
