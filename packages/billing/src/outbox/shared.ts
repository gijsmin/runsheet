import type { DbProvider, Repositories } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import type { BillingStripeClient } from "../stripe-client";

export type BillingActionOutboxWorkerContext = {
  billingStripe: BillingStripeClient;
  db: DbProvider;
  repos: Repositories;
};

export type BillingOutboxHandlerResult = {
  noOpReason?: string;
};

export type BillingActionOutboxWorkerOptions = {
  workerId?: string;
  batchSize?: number;
  leaseSeconds?: number;
  maxAttempts?: number;
  pollIntervalMs?: number;
  logger?: Logger;
  now?: () => Date;
};

export type BillingActionOutboxRunResult = {
  workerId: string;
  claimed: number;
  processed: number;
  failed: number;
  exhausted: number;
  reclaimed: number;
  durationMs: number;
};

export type BillingActionOutboxWorker = {
  readonly workerId: string;
  start(): void;
  stop(): Promise<void>;
};

export const DEFAULT_BATCH_SIZE = 10;
export const DEFAULT_LEASE_SECONDS = 600;
export const DEFAULT_MAX_ATTEMPTS = 6;
export const DEFAULT_POLL_INTERVAL_MS = 5_000;

export const BACKOFF_MS = [
  30_000, 120_000, 600_000, 3_600_000, 21_600_000, 86_400_000,
];

export type ProcessOutcome = "processed" | "failed" | "exhausted";
