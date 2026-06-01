import {
  type BillingStripeClient,
  createBillingStripeClient,
} from "@runsheet/billing/stripe-client";
import type { Repositories } from "@runsheet/database";
import { createDbProvider, type DbProvider } from "@runsheet/database";
import type { PubSubPublisher } from "@runsheet/pubsub";
import { createStorageProvider } from "@/core/storage/storage.provider";
import type { StorageProvider } from "@/core/storage/storage.types";
import { pubsub as defaultPubSubPublisher } from "@/lib/pubsub";
import { env } from "./config";

export type AppContext = {
  /** Process-level DB provider — owns the lazy pool, root repos, and `transaction()`. */
  db: DbProvider;
  /** Root-scoped repository bundle, resolved lazily through `db.getRepos()` on first access. */
  readonly repos: Repositories;
  /** Process-level object storage provider used for file upload/read flows. */
  storage: StorageProvider;
  /** Server-side Stripe Billing gateway. Never exposed to the dashboard. */
  billingStripe: BillingStripeClient;
  /** Provider-agnostic message publisher. In-memory in dev/test. */
  pubsub: PubSubPublisher;
};

export type AppContextOverrides = {
  db?: DbProvider;
  /** Test-only override; when provided, bypasses `db.getRepos()`. */
  repos?: Repositories;
  /** Test-only storage override for file integration tests. */
  storage?: StorageProvider;
  /** Test-only Stripe Billing gateway override. */
  billingStripe?: BillingStripeClient;
  /** Test-only publisher override (e.g. an in-memory publisher to inspect). */
  pubsub?: PubSubPublisher;
};

/** Builds the process-level application context. `overrides` is for tests only. */
export const createAppContext = (
  overrides: AppContextOverrides = {},
): AppContext => {
  const db =
    overrides.db ?? createDbProvider(env.DATABASE_URL, env.databasePool);
  const overrideRepos = overrides.repos;
  const storage = overrides.storage ?? createStorageProvider(env.storage);
  const billingStripe =
    overrides.billingStripe ?? createBillingStripeClient(env.stripe);
  const pubsub = overrides.pubsub ?? defaultPubSubPublisher;
  return {
    db,
    storage,
    billingStripe,
    pubsub,
    get repos() {
      return overrideRepos ?? db.getRepos();
    },
  };
};
