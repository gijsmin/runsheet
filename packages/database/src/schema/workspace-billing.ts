import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  billingIntervalValues,
  billingPlanKeyValues,
  billingSubscriptionStatusValues,
} from "../enums";
import { sqlStringList } from "./sql-literals";
import { workspaces } from "./workspaces";

export const workspaceBilling = pgTable(
  "workspace_billing",
  {
    workspaceId: uuid("workspace_id")
      .primaryKey()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    planKey: text("plan_key").notNull().default("free"),
    billingInterval: text("billing_interval"),
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    subscriptionStatus: text("subscription_status").notNull().default("free"),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    overLimit: boolean("over_limit").notNull().default(false),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    // `event.created` of the last subscription-state webhook applied via
    // `syncStripeSubscription`; gates out-of-order Stripe events from
    // overwriting newer state. NULL until the first such webhook.
    lastStripeEventAt: timestamp("last_stripe_event_at", {
      withTimezone: true,
    }),
    billingEmail: text("billing_email"),
    paymentMethodBrand: text("payment_method_brand"),
    paymentMethodLast4: text("payment_method_last4"),
    paymentMethodExpMonth: integer("payment_method_exp_month"),
    paymentMethodExpYear: integer("payment_method_exp_year"),
    nextPaymentAttemptAt: timestamp("next_payment_attempt_at", {
      withTimezone: true,
    }),
    billingSummarySyncedAt: timestamp("billing_summary_synced_at", {
      withTimezone: true,
    }),
    pendingPlanKey: text("pending_plan_key"),
    pendingInterval: text("pending_interval"),
    pendingEffectiveAt: timestamp("pending_effective_at", {
      withTimezone: true,
    }),
    stripeSubscriptionScheduleId: text("stripe_subscription_schedule_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("workspace_billing_stripe_customer_unique")
      .on(t.stripeCustomerId)
      .where(sql`${t.stripeCustomerId} IS NOT NULL`),
    uniqueIndex("workspace_billing_stripe_subscription_unique")
      .on(t.stripeSubscriptionId)
      .where(sql`${t.stripeSubscriptionId} IS NOT NULL`),
    uniqueIndex("workspace_billing_stripe_schedule_unique")
      .on(t.stripeSubscriptionScheduleId)
      .where(sql`${t.stripeSubscriptionScheduleId} IS NOT NULL`),
    check(
      "workspace_billing_plan_key_check",
      sql.raw(`plan_key IN (${sqlStringList(billingPlanKeyValues)})`),
    ),
    check(
      "workspace_billing_interval_check",
      sql.raw(
        `billing_interval IS NULL OR billing_interval IN (${sqlStringList(billingIntervalValues)})`,
      ),
    ),
    check(
      "workspace_billing_subscription_status_check",
      sql.raw(
        `subscription_status IN (${sqlStringList(billingSubscriptionStatusValues)})`,
      ),
    ),
    check(
      "workspace_billing_pending_plan_key_check",
      sql.raw(
        `pending_plan_key IS NULL OR pending_plan_key IN (${sqlStringList(billingPlanKeyValues)})`,
      ),
    ),
    check(
      "workspace_billing_pending_interval_check",
      sql.raw(
        `pending_interval IS NULL OR pending_interval IN (${sqlStringList(billingIntervalValues)})`,
      ),
    ),
  ],
);

export type WorkspaceBilling = typeof workspaceBilling.$inferSelect;
export type NewWorkspaceBilling = typeof workspaceBilling.$inferInsert;
