import { translate } from "@runsheet/i18n";
import type { TemplateDefinition, TemplateKey } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

const workspaceInvitationDefinition: TemplateDefinition<"system.workspace_invitation.v1"> =
  {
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
  };

const workspaceReadyDefinition: TemplateDefinition<"system.workspace_ready.v1"> =
  {
    templateKey: "system.workspace_ready.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate("email.workspaceReady.subject", { workspaceName }, locale),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  };

const workspaceDeactivatedDefinition: TemplateDefinition<"system.workspace_deactivated.v1"> =
  {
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
  };

const forgotPasswordDefinition: TemplateDefinition<"system.forgot_password.v1"> =
  {
    templateKey: "system.forgot_password.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.forgotPassword.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 5 * MINUTE_MS,
    containsTokenUrl: true,
  };

const passwordChangedDefinition: TemplateDefinition<"system.password_changed.v1"> =
  {
    templateKey: "system.password_changed.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.passwordChanged.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  };

const emailVerificationDefinition: TemplateDefinition<"system.email_verification.v1"> =
  {
    templateKey: "system.email_verification.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.emailVerification.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 1 * HOUR_MS,
    containsTokenUrl: true,
  };

const emailChangeRequestedDefinition: TemplateDefinition<"system.email_change_requested.v1"> =
  {
    templateKey: "system.email_change_requested.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.emailChangeRequested.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 1 * HOUR_MS,
    containsTokenUrl: true,
  };

const emailChangeConfirmedDefinition: TemplateDefinition<"system.email_change_confirmed.v1"> =
  {
    templateKey: "system.email_change_confirmed.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.emailChangeConfirmed.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  };

const googleIdentityLinkedDefinition: TemplateDefinition<"system.google_identity_linked.v1"> =
  {
    templateKey: "system.google_identity_linked.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.googleIdentityLinked.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  };

const googleIdentityUnlinkedDefinition: TemplateDefinition<"system.google_identity_unlinked.v1"> =
  {
    templateKey: "system.google_identity_unlinked.v1",
    version: 1,
    buildSubject: ({ locale }) =>
      translate("email.googleIdentityUnlinked.subject", undefined, locale),
    criticality: "critical",
    bodyRetentionMs: 24 * HOUR_MS,
  };

const billingSubscriptionStartedDefinition: TemplateDefinition<"system.billing.subscription_started.v1"> =
  {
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
  };

const billingPaymentSucceededDefinition: TemplateDefinition<"system.billing.payment_succeeded.v1"> =
  {
    templateKey: "system.billing.payment_succeeded.v1",
    version: 1,
    buildSubject: ({ planName, locale }) =>
      translate("email.billing.paymentSucceeded.subject", { planName }, locale),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  };

const billingPaymentFailedDefinition: TemplateDefinition<"system.billing.payment_failed.v1"> =
  {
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
  };

const billingSubscriptionCanceledDefinition: TemplateDefinition<"system.billing.subscription_canceled.v1"> =
  {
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
  };

const billingSubscriptionReactivatedDefinition: TemplateDefinition<"system.billing.subscription_reactivated.v1"> =
  {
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
  };

const billingTrialEndingDefinition: TemplateDefinition<"system.billing.trial_ending.v1"> =
  {
    templateKey: "system.billing.trial_ending.v1",
    version: 1,
    buildSubject: ({ workspaceName, locale }) =>
      translate("email.billing.trialEnding.subject", { workspaceName }, locale),
    criticality: "best_effort",
    bodyRetentionMs: 7 * DAY_MS,
  };

export const definitions: {
  [K in TemplateKey]: TemplateDefinition<K>;
} = {
  "system.workspace_invitation.v1": workspaceInvitationDefinition,
  "system.workspace_ready.v1": workspaceReadyDefinition,
  "system.workspace_deactivated.v1": workspaceDeactivatedDefinition,
  "system.forgot_password.v1": forgotPasswordDefinition,
  "system.password_changed.v1": passwordChangedDefinition,
  "system.email_verification.v1": emailVerificationDefinition,
  "system.email_change_requested.v1": emailChangeRequestedDefinition,
  "system.email_change_confirmed.v1": emailChangeConfirmedDefinition,
  "system.google_identity_linked.v1": googleIdentityLinkedDefinition,
  "system.google_identity_unlinked.v1": googleIdentityUnlinkedDefinition,
  "system.billing.subscription_started.v1":
    billingSubscriptionStartedDefinition,
  "system.billing.payment_succeeded.v1": billingPaymentSucceededDefinition,
  "system.billing.payment_failed.v1": billingPaymentFailedDefinition,
  "system.billing.subscription_canceled.v1":
    billingSubscriptionCanceledDefinition,
  "system.billing.subscription_reactivated.v1":
    billingSubscriptionReactivatedDefinition,
  "system.billing.trial_ending.v1": billingTrialEndingDefinition,
};
