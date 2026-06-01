import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { DbProvider, Repositories } from "@runsheet/database";
import type { MailProvider } from "@runsheet/email/provider";
import type { EmailWorkerConfig } from "@runsheet/email/worker";

/**
 * Runtime dependencies the stateful Pub/Sub handlers need. Built once in
 * `server.ts` (where the DB, repos, mail provider, and Stripe client already
 * exist) and threaded into `createPubSubHandlers`.
 */
export type PubSubHandlerDeps = {
  db: DbProvider;
  repos: Repositories;
  emailProvider: MailProvider;
  emailWorkerConfig: EmailWorkerConfig;
  billingStripe: BillingStripeClient;
  billingLeaseSeconds: number;
  billingMaxAttempts: number;
};
