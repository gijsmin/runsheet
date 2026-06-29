import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { Repositories, TransactionRunner } from "@runsheet/database";
import type { PubSubPublisher, RealtimeClient } from "@runsheet/pubsub";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import type { StorageProvider } from "@/core/storage/storage.types";
import { authenticateRequest } from "@/modules/auth/helpers/authenticate-request";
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
  /** Ephemeral realtime fan-out (best-effort; SSE backing). */
  realtime: RealtimeClient;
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
  const auth = await authenticateRequest(appContext.repos, input.req);

  // `appContext.repos` is safe to materialize here because the provider wraps its
  // underlying db client in a lazy Proxy — accessing `repos` does not force the
  // pool to open, so an anonymous request never triggers a connection.
  const repos = appContext.repos;
  return {
    requestId,
    db: { transaction: appContext.db.transaction },
    repos,
    storage: appContext.storage,
    billingStripe: appContext.billingStripe,
    pubsub: appContext.pubsub,
    realtime: appContext.realtime,
    loaders: createDataLoaders({ repos }),
    user: auth?.user ?? null,
    session: auth?.session ?? null,
    request: input.req,
    reply: input.reply,
  };
};
