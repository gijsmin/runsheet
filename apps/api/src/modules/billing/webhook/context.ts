import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { Repositories } from "@runsheet/database";
import type Stripe from "stripe";
import type { DeferredOutboxPublish } from "./deferred-publishes";

export type StripeWebhookDispatchContext = {
  repos: Repositories;
  billingStripe: BillingStripeClient;
  event: Stripe.Event;
  eventIdHash: string;
  // Outbox rows enqueued during dispatch whose Pub/Sub trigger is published
  // after the webhook tx commits (no poller fallback).
  deferredPublishes: DeferredOutboxPublish[];
};
