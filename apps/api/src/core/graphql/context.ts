import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { Repositories, TransactionRunner } from "@runsheet/database";
import type { PubSubPublisher } from "@runsheet/pubsub";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import type { StorageProvider } from "@/core/storage/storage.types";
import { readAccessCookie } from "@/modules/auth/helpers/cookies";
import { verifyAccessToken } from "@/modules/auth/helpers/tokens";
import { toAuthUser } from "@/modules/auth/mapper";
import type { AuthSessionContext, AuthUser } from "@/modules/auth/types";
import { createDataLoaders, type DataLoaders } from "./loaders";

export interface GraphQLContext {
  requestId: string;
  /** Transaction-only handle. Resolvers may call `ctx.db.transaction(...)` and nothing else. */
  db: TransactionRunner;
  /** Root-scoped repository bundle for non-transactional reads/writes. */
  repos: Repositories;
  storage: StorageProvider;
  billingStripe: BillingStripeClient;
  pubsub: PubSubPublisher;
  loaders: DataLoaders;
  user: AuthUser | null;
  session: AuthSessionContext | null;
  request: FastifyRequest;
  reply: FastifyReply;
}

export const createGraphQLContext = async (
  input: { req: FastifyRequest; reply: FastifyReply },
  appContext: AppContext,
): Promise<GraphQLContext> => {
  const requestId = String(input.req.id);

  const accessToken = readAccessCookie(input.req);
  const auth = accessToken ? await loadAuth(appContext, accessToken) : null;

  // `appContext.repos` is safe to materialize here because the provider wraps
  // its underlying db client in a lazy Proxy — accessing `repos` does not
  // force the pool to open. Resolvers that never touch DB on a given request
  // (e.g. anonymous `me`) won't trigger a connection.
  const repos = appContext.repos;
  return {
    requestId,
    db: { transaction: appContext.db.transaction },
    repos,
    storage: appContext.storage,
    billingStripe: appContext.billingStripe,
    pubsub: appContext.pubsub,
    loaders: createDataLoaders({ repos }),
    user: auth?.user ?? null,
    session: auth?.session ?? null,
    request: input.req,
    reply: input.reply,
  };
};

const loadAuth = async (
  appContext: AppContext,
  accessToken: string,
): Promise<{ user: AuthUser; session: AuthSessionContext } | null> => {
  const payload = await verifyAccessToken(accessToken, env.TOKEN_SECRET);
  if (!payload) return null;

  const session = await appContext.repos.authSessions.findById(
    payload.sessionId,
  );
  if (!session) return null;
  if (session.userId !== payload.userId) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;

  const user = await appContext.repos.users.findById(session.userId);
  if (!user) return null;

  return {
    user: toAuthUser(user),
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
    },
  };
};
