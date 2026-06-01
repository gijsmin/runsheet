import {
  type BillingInterval,
  PLAN_CATALOG,
  type PlanKey,
} from "@runsheet/billing";
import type { Repositories, Workspace } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import type { EmailConfig } from "@/modules/email/config";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import type { EnqueueEmailResult } from "@/modules/email/outbox/outbox.types";
import {
  type BillingEmailType,
  buildBillingEmailDedupeKey,
} from "./billing-email-formatting";
import {
  type BillingRecipient,
  resolveBillingEmailRecipient,
} from "./billing-email-recipient";
import { buildBillingSettingsUrl } from "./dashboard-urls";

/** Enqueues the subscription-started email to the workspace Owner. */
export const enqueueBillingSubscriptionStartedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    workspaceId: string;
    planKey: PlanKey;
    billingInterval: BillingInterval;
    currentPeriodEnd: Date;
    eventIdHash: string;
  },
): Promise<EnqueueEmailResult | null> =>
  enqueueOwnerBillingEmail(repos, config, {
    workspaceId: args.workspaceId,
    emailType: "subscription_started",
    dedupeKey: buildBillingEmailDedupeKey({
      workspaceId: args.workspaceId,
      emailType: "subscription_started",
      eventIdHash: args.eventIdHash,
    }),
    criticality: "best_effort",
    buildInput: ({ workspace, recipient }) => ({
      templateKey: "system.billing.subscription_started.v1",
      locale: recipient.language,
      workspaceName: workspace.name,
      planName: planName(args.planKey),
      billingInterval: args.billingInterval,
      currentPeriodEnd: args.currentPeriodEnd,
      billingSettingsUrl: billingSettingsUrl(config, workspace),
    }),
  });

/** Enqueues the payment-succeeded receipt email to the workspace Owner. */
export const enqueueBillingPaymentSucceededEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    workspaceId: string;
    planKey: PlanKey;
    billingInterval: BillingInterval;
    amountPaid: string;
    eventIdHash: string;
  },
): Promise<EnqueueEmailResult | null> =>
  enqueueOwnerBillingEmail(repos, config, {
    workspaceId: args.workspaceId,
    emailType: "payment_succeeded",
    dedupeKey: buildBillingEmailDedupeKey({
      workspaceId: args.workspaceId,
      emailType: "payment_succeeded",
      eventIdHash: args.eventIdHash,
    }),
    criticality: "best_effort",
    buildInput: ({ workspace, recipient }) => ({
      templateKey: "system.billing.payment_succeeded.v1",
      locale: recipient.language,
      workspaceName: workspace.name,
      planName: planName(args.planKey),
      billingInterval: args.billingInterval,
      amountPaid: args.amountPaid,
      billingSettingsUrl: billingSettingsUrl(config, workspace),
    }),
  });

/** Enqueues the mandatory payment-failed email to the workspace Owner. */
export const enqueueBillingPaymentFailedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    workspaceId: string;
    planKey: PlanKey;
    billingInterval: BillingInterval;
    amountDue: string;
    eventIdHash: string;
  },
): Promise<EnqueueEmailResult | null> =>
  enqueueOwnerBillingEmail(repos, config, {
    workspaceId: args.workspaceId,
    emailType: "payment_failed",
    dedupeKey: buildBillingEmailDedupeKey({
      workspaceId: args.workspaceId,
      emailType: "payment_failed",
      eventIdHash: args.eventIdHash,
    }),
    criticality: "critical",
    buildInput: ({ workspace, recipient }) => ({
      templateKey: "system.billing.payment_failed.v1",
      locale: recipient.language,
      workspaceName: workspace.name,
      planName: planName(args.planKey),
      billingInterval: args.billingInterval,
      amountDue: args.amountDue,
      billingSettingsUrl: billingSettingsUrl(config, workspace),
    }),
  });

/** Enqueues the cancellation email to the workspace Owner. */
export const enqueueBillingSubscriptionCanceledEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    workspaceId: string;
    planKey: PlanKey;
    billingInterval: BillingInterval;
    cancellationEffectiveAt: Date;
  },
): Promise<EnqueueEmailResult | null> =>
  enqueueOwnerBillingEmail(repos, config, {
    workspaceId: args.workspaceId,
    emailType: "subscription_canceled",
    dedupeKey: buildBillingEmailDedupeKey({
      workspaceId: args.workspaceId,
      emailType: "subscription_canceled",
      effectiveAt: args.cancellationEffectiveAt,
    }),
    criticality: "best_effort",
    buildInput: ({ workspace, recipient }) => ({
      templateKey: "system.billing.subscription_canceled.v1",
      locale: recipient.language,
      workspaceName: workspace.name,
      planName: planName(args.planKey),
      billingInterval: args.billingInterval,
      cancellationEffectiveAt: args.cancellationEffectiveAt,
      billingSettingsUrl: billingSettingsUrl(config, workspace),
    }),
  });

/** Enqueues the subscription-reactivated email to the workspace Owner. */
export const enqueueBillingSubscriptionReactivatedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    workspaceId: string;
    planKey: PlanKey;
    billingInterval: BillingInterval;
    currentPeriodEnd: Date | null;
  },
): Promise<EnqueueEmailResult | null> =>
  enqueueOwnerBillingEmail(repos, config, {
    workspaceId: args.workspaceId,
    emailType: "subscription_reactivated",
    dedupeKey: buildBillingEmailDedupeKey({
      workspaceId: args.workspaceId,
      emailType: "subscription_reactivated",
      effectiveAt: args.currentPeriodEnd,
    }),
    criticality: "best_effort",
    buildInput: ({ workspace, recipient }) => ({
      templateKey: "system.billing.subscription_reactivated.v1",
      locale: recipient.language,
      workspaceName: workspace.name,
      planName: planName(args.planKey),
      billingInterval: args.billingInterval,
      ...(args.currentPeriodEnd
        ? { currentPeriodEnd: args.currentPeriodEnd }
        : {}),
      billingSettingsUrl: billingSettingsUrl(config, workspace),
    }),
  });

type OwnerBillingEmailArgs = {
  workspaceId: string;
  emailType: BillingEmailType;
  dedupeKey: string;
  criticality: "critical" | "best_effort";
  buildInput: (args: {
    workspace: Workspace;
    recipient: BillingRecipient;
  }) => Parameters<typeof enqueueEmail>[2]["input"];
};

const enqueueOwnerBillingEmail = async (
  repos: Repositories,
  config: EmailConfig,
  args: OwnerBillingEmailArgs,
): Promise<EnqueueEmailResult | null> => {
  const workspace = await repos.workspaces.findById(args.workspaceId);
  if (!workspace) {
    logger.warn({
      workspace_id: args.workspaceId,
      email_type: args.emailType,
      reason: "workspace_missing",
      msg: "billing.email_recipient_missing",
    });
    return null;
  }
  if (workspace.deactivatedAt !== null) {
    logger.warn({
      workspace_id: args.workspaceId,
      email_type: args.emailType,
      reason: "workspace_deactivated",
      msg: "billing.email_recipient_missing",
    });
    return null;
  }

  const recipient = await resolveBillingEmailRecipient(repos, args.workspaceId);
  if (!recipient) return null;

  // Returns the outbox row id so the caller can publish the email.send.requested
  // trigger after commit (webhook handlers collect; mutations publish directly).
  return enqueueEmail(repos, config, {
    to: recipient.email,
    recipientUserId: recipient.id,
    dedupeKey: args.dedupeKey,
    input: args.buildInput({ workspace, recipient }),
    metadata: {
      workspaceId: args.workspaceId,
      source: "system",
      criticality: args.criticality,
    },
  });
};

const planName = (planKey: PlanKey): string =>
  PLAN_CATALOG[planKey].displayName;

const billingSettingsUrl = (
  config: EmailConfig,
  workspace: Workspace,
): string => buildBillingSettingsUrl(config.dashboardOrigin, workspace.slug);
