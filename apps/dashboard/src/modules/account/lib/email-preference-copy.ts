/**
 * Localized copy keys for transactional email-preference families shown in the
 * account Notifications tab. Covers every configurable family in the API email
 * catalog (`apps/api/src/modules/email/preferences/catalog.ts`); an unmapped
 * type falls back to a generic label.
 *
 * NOTE: these keys duplicate the catalog's `labelKey`/`descriptionKey`. The
 * catalog is server-side and not exposed over GraphQL, so the dashboard mirrors
 * it. Driving the copy off the catalog via GraphQL (`labelKey`/`descriptionKey`
 * fields) is the tracked follow-up that would remove this duplication; until
 * then `email-preference-copy.test.ts` guards that every known type resolves to
 * non-fallback copy.
 */
const TYPE_COPY_KEYS = {
  "system.workspace_invitation": {
    label: "account.emailPreferences.types.system.workspaceInvitation.label",
    description:
      "account.emailPreferences.types.system.workspaceInvitation.description",
  },
  "system.workspace_ready": {
    label: "account.emailPreferences.types.system.workspaceReady.label",
    description:
      "account.emailPreferences.types.system.workspaceReady.description",
  },
  "system.workspace_deactivated": {
    label: "account.emailPreferences.types.system.workspaceDeactivated.label",
    description:
      "account.emailPreferences.types.system.workspaceDeactivated.description",
  },
  "system.forgot_password": {
    label: "account.emailPreferences.types.system.forgotPassword.label",
    description:
      "account.emailPreferences.types.system.forgotPassword.description",
  },
  "system.password_changed": {
    label: "account.emailPreferences.types.system.passwordChanged.label",
    description:
      "account.emailPreferences.types.system.passwordChanged.description",
  },
  "system.email_verification": {
    label: "account.emailPreferences.types.system.emailVerification.label",
    description:
      "account.emailPreferences.types.system.emailVerification.description",
  },
  "system.email_change_requested": {
    label: "account.emailPreferences.types.system.emailChangeRequested.label",
    description:
      "account.emailPreferences.types.system.emailChangeRequested.description",
  },
  "system.email_change_confirmed": {
    label: "account.emailPreferences.types.system.emailChangeConfirmed.label",
    description:
      "account.emailPreferences.types.system.emailChangeConfirmed.description",
  },
  "system.google_identity_linked": {
    label: "account.emailPreferences.types.system.googleIdentityLinked.label",
    description:
      "account.emailPreferences.types.system.googleIdentityLinked.description",
  },
  "system.google_identity_unlinked": {
    label: "account.emailPreferences.types.system.googleIdentityUnlinked.label",
    description:
      "account.emailPreferences.types.system.googleIdentityUnlinked.description",
  },
  "system.billing.subscription_started": {
    label:
      "account.emailPreferences.types.system.billingSubscriptionStarted.label",
    description:
      "account.emailPreferences.types.system.billingSubscriptionStarted.description",
  },
  "system.billing.payment_succeeded": {
    label:
      "account.emailPreferences.types.system.billingPaymentSucceeded.label",
    description:
      "account.emailPreferences.types.system.billingPaymentSucceeded.description",
  },
  "system.billing.payment_failed": {
    label: "account.emailPreferences.types.system.billingPaymentFailed.label",
    description:
      "account.emailPreferences.types.system.billingPaymentFailed.description",
  },
  "system.billing.subscription_canceled": {
    label:
      "account.emailPreferences.types.system.billingSubscriptionCanceled.label",
    description:
      "account.emailPreferences.types.system.billingSubscriptionCanceled.description",
  },
  "system.billing.subscription_reactivated": {
    label:
      "account.emailPreferences.types.system.billingSubscriptionReactivated.label",
    description:
      "account.emailPreferences.types.system.billingSubscriptionReactivated.description",
  },
  "system.billing.trial_ending": {
    label: "account.emailPreferences.types.system.billingTrialEnding.label",
    description:
      "account.emailPreferences.types.system.billingTrialEnding.description",
  },
} as const;

/** Generic fallback copy for any email type not in the catalog mapping. */
export const UNKNOWN_EMAIL_PREFERENCE_COPY = {
  label: "account.emailPreferences.types.unknown.label",
  description: "account.emailPreferences.types.unknown.description",
} as const;

/** Resolves the localized label/description keys for an email-preference type. */
export const resolveEmailPreferenceCopyKeys = (emailType: string) =>
  TYPE_COPY_KEYS[emailType as keyof typeof TYPE_COPY_KEYS] ??
  UNKNOWN_EMAIL_PREFERENCE_COPY;
