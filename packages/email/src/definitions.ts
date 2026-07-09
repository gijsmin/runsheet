import { translate } from "@runsheet/i18n";
import type { TemplateDefinition, TemplateKey } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export const definitions: {
  [K in TemplateKey]: TemplateDefinition<K>;
} = {
  "system.workspace_invitation.v1": {
    templateKey: "system.workspace_invitation.v1",
    version: 1,
    buildSubject: ({ inviterName, workspaceName, locale }) =>
      translate(
        "email.workspaceInvitation.subject",
        { inviterName, workspaceName },
        locale,
      ),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
    containsTokenUrl: true,
  },
  "system.workspace_ready.v1": {
    templateKey: "system.workspace_ready.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate("email.workspaceReady.subject", { workspaceName }, locale),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.workspace_deactivated.v1": {
    templateKey: "system.workspace_deactivated.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate(
        "email.workspaceDeactivated.subject",
        { workspaceName },
        locale,
      ),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.forgot_password.v1": {
    templateKey: "system.forgot_password.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.forgotPassword.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 5 * MINUTE_MS,
    containsTokenUrl: true,
  },
  "system.password_changed.v1": {
    templateKey: "system.password_changed.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.passwordChanged.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  },
  "system.email_verification.v1": {
    templateKey: "system.email_verification.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.emailVerification.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 1 * HOUR_MS,
    containsTokenUrl: true,
  },
  "system.email_change_requested.v1": {
    templateKey: "system.email_change_requested.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.emailChangeRequested.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 1 * HOUR_MS,
    containsTokenUrl: true,
  },
  "system.email_change_confirmed.v1": {
    templateKey: "system.email_change_confirmed.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.emailChangeConfirmed.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  },
  "system.google_identity_linked.v1": {
    templateKey: "system.google_identity_linked.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.googleIdentityLinked.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  },
  "system.google_identity_unlinked.v1": {
    templateKey: "system.google_identity_unlinked.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.googleIdentityUnlinked.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  },
  "system.billing.subscription_started.v1": {
    templateKey: "system.billing.subscription_started.v1",
    version: 1,
    buildSubject: ({ planName, locale }) =>
      translate(
        "email.billing.subscriptionStarted.subject",
        { planName },
        locale,
      ),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.billing.payment_succeeded.v1": {
    templateKey: "system.billing.payment_succeeded.v1",
    version: 1,
    buildSubject: ({ planName, locale }) =>
      translate("email.billing.paymentSucceeded.subject", { planName }, locale),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.billing.payment_failed.v1": {
    templateKey: "system.billing.payment_failed.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate(
        "email.billing.paymentFailed.subject",
        { workspaceName },
        locale,
      ),
    criticality: "critical",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.billing.subscription_canceled.v1": {
    templateKey: "system.billing.subscription_canceled.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate(
        "email.billing.subscriptionCanceled.subject",
        { workspaceName },
        locale,
      ),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.billing.subscription_reactivated.v1": {
    templateKey: "system.billing.subscription_reactivated.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate(
        "email.billing.subscriptionReactivated.subject",
        { workspaceName },
        locale,
      ),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "system.billing.trial_ending.v1": {
    templateKey: "system.billing.trial_ending.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate("email.billing.trialEnding.subject", { workspaceName }, locale),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  },
  "event.order_invite.v1": {
    templateKey: "event.order_invite.v1",
    version: 1,
    buildSubject: ({ eventName, partnerName, locale }) =>
      translate(
        "email.orderInvite.subject",
        { eventName, partnerName },
        locale,
      ),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
    // The body carries the write-capable portal bearer key (spec 0032 D2/D7):
    // outbox body encryption + purge are load-bearing.
    containsTokenUrl: true,
  },
  "event.order_changes_requested.v1": {
    templateKey: "event.order_changes_requested.v1",
    version: 1,
    buildSubject: ({ eventName, orderCode, locale }) =>
      translate(
        "email.orderChangesRequested.subject",
        { eventName, orderCode },
        locale,
      ),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
    // Same portal bearer-key handling as the invite (spec 0032 D7).
    containsTokenUrl: true,
  },
};
