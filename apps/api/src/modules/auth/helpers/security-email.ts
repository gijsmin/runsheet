import type { Repositories } from "@runsheet/database";
import {
  buildDashboardUrl,
  buildEmailChangeCancelUrl,
  buildEmailChangeConfirmUrl,
  buildEmailVerifyUrl,
  buildPasswordResetUrl,
} from "@runsheet/email/build-url";
import type { EmailConfig } from "@/modules/email/config";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import type { EnqueueEmailInput } from "@/modules/email/outbox/outbox.types";

const maskEmail = (email: string): string => {
  const [local = "", domain = ""] = email.split("@");
  if (!domain) return "••••";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"•".repeat(Math.max(2, local.length - visible.length))}@${domain}`;
};

export type SecurityEmailRequestContext = {
  ip?: string | undefined;
};

/**
 * Shared envelope for account-security emails: they are always `system`-sourced
 * and `critical` (the outbox row must commit with the surrounding auth change,
 * never dropped by preference gating). Each caller supplies only the recipient,
 * the acting user, and its own rendered `input`.
 */
const enqueueSecurityEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: { to: string; userId: string; input: EnqueueEmailInput["input"] },
) =>
  enqueueEmail(repos, config, {
    to: args.to,
    input: args.input,
    metadata: {
      userId: args.userId,
      source: "system",
      criticality: "critical",
    },
  });

/** Enqueues the password-reset email with the raw token URL kept inside the sensitive outbox body path. */
export const enqueuePasswordResetEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    rawToken: string;
    expiresAt: Date;
    dashboardOrigin: string;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.forgot_password.v1",
      maskedEmail: maskEmail(args.to),
      resetUrl: buildPasswordResetUrl(args.dashboardOrigin, args.rawToken),
      expiresAt: args.expiresAt,
    },
  });

/** Enqueues the password-changed notification email. */
export const enqueuePasswordChangedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    dashboardOrigin: string;
    changedAt: Date;
    context?: SecurityEmailRequestContext | undefined;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.password_changed.v1",
      accountEmail: args.to,
      changedAt: args.changedAt,
      where: "Current session",
      device: "Current device",
      ipAddress: args.context?.ip ?? "Unknown",
      secureAccountUrl: buildDashboardUrl(
        args.dashboardOrigin,
        "/workspaces?account=password",
      ),
      reviewSessionsUrl: buildDashboardUrl(
        args.dashboardOrigin,
        "/workspaces?account=sessions",
      ),
    },
  });

/** Enqueues an email-verification email with the raw URL kept in the sensitive outbox body path. */
export const enqueueEmailVerificationEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    firstName: string;
    rawToken: string;
    expiresAt: Date;
    dashboardOrigin: string;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.email_verification.v1",
      firstName: args.firstName,
      verifyUrl: buildEmailVerifyUrl(args.dashboardOrigin, args.rawToken),
      expiresAt: args.expiresAt,
    },
  });

/**
 * Enqueues the email-change confirmation email to the NEW address. Reuses the
 * `system.email_verification.v1` template body but with an
 * `intent=email_change` URL so the dashboard landing route branches to the
 * `confirmEmailChange` mutation instead of `verifyEmail`.
 */
export const enqueueEmailChangeVerificationEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    firstName: string;
    rawToken: string;
    expiresAt: Date;
    dashboardOrigin: string;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.email_verification.v1",
      firstName: args.firstName,
      verifyUrl: buildEmailChangeConfirmUrl(
        args.dashboardOrigin,
        args.rawToken,
      ),
      expiresAt: args.expiresAt,
    },
  });

/**
 * Enqueues the security notification sent to the OLD email when a user
 * requests an email change. Carries a cancel link bound to the request.
 */
export const enqueueEmailChangeRequestedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    oldEmail: string;
    newEmail: string;
    requestedAt: Date;
    expiresAt: Date;
    rawCancelToken: string;
    dashboardOrigin: string;
    context?: SecurityEmailRequestContext | undefined;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.email_change_requested.v1",
      oldEmail: args.oldEmail,
      newEmail: args.newEmail,
      requestedAt: args.requestedAt,
      expiresAt: args.expiresAt,
      cancelUrl: buildEmailChangeCancelUrl(
        args.dashboardOrigin,
        args.rawCancelToken,
      ),
      ipAddress: args.context?.ip ?? "Unknown",
    },
  });

/**
 * Enqueues the mandatory "your email has changed" confirmation email.
 * Sent to BOTH the old and the new address after a successful change.
 */
export const enqueueEmailChangeConfirmedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    oldEmail: string;
    newEmail: string;
    changedAt: Date;
    dashboardOrigin: string;
    context?: SecurityEmailRequestContext | undefined;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.email_change_confirmed.v1",
      oldEmail: args.oldEmail,
      newEmail: args.newEmail,
      changedAt: args.changedAt,
      ipAddress: args.context?.ip ?? "Unknown",
      secureAccountUrl: buildDashboardUrl(
        args.dashboardOrigin,
        "/workspaces?account=password",
      ),
    },
  });

/** Enqueues the mandatory Google sign-in linked notification email. */
export const enqueueGoogleIdentityLinkedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    dashboardOrigin: string;
    linkedAt: Date;
    context?: SecurityEmailRequestContext | undefined;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.google_identity_linked.v1",
      accountEmail: args.to,
      linkedAt: args.linkedAt,
      ipAddress: args.context?.ip ?? "Unknown",
      accountGoogleUrl: buildDashboardUrl(
        args.dashboardOrigin,
        "/workspaces?account=google",
      ),
    },
  });

/** Enqueues the mandatory Google sign-in unlinked notification email. */
export const enqueueGoogleIdentityUnlinkedEmail = (
  repos: Repositories,
  config: EmailConfig,
  args: {
    to: string;
    dashboardOrigin: string;
    unlinkedAt: Date;
    context?: SecurityEmailRequestContext | undefined;
    userId: string;
  },
) =>
  enqueueSecurityEmail(repos, config, {
    to: args.to,
    userId: args.userId,
    input: {
      templateKey: "system.google_identity_unlinked.v1",
      accountEmail: args.to,
      unlinkedAt: args.unlinkedAt,
      ipAddress: args.context?.ip ?? "Unknown",
      accountGoogleUrl: buildDashboardUrl(
        args.dashboardOrigin,
        "/workspaces?account=google",
      ),
    },
  });
