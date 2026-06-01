import type { TemplateKey } from "@runsheet/email/types";
import { parseStableEmailType } from "./email-type";

type EmailPreferenceCategory = "SECURITY" | "WORKSPACE" | "BILLING" | "PRODUCT";

export type EmailPreferenceCatalogEntry = {
  emailType: string;
  category: EmailPreferenceCategory;
  mandatory: boolean;
  labelKey: string;
  descriptionKey: string;
  sourceTemplateKeys: readonly TemplateKey[];
};

/** Server-authoritative catalog of active registered transactional email preference families. */
export const EMAIL_PREFERENCE_CATALOG = [
  {
    emailType: "system.workspace_invitation",
    category: "WORKSPACE",
    mandatory: true,
    labelKey: "account.emailPreferences.types.system.workspaceInvitation.label",
    descriptionKey:
      "account.emailPreferences.types.system.workspaceInvitation.description",
    sourceTemplateKeys: ["system.workspace_invitation.v1"],
  },
  {
    emailType: "system.workspace_ready",
    category: "WORKSPACE",
    mandatory: false,
    labelKey: "account.emailPreferences.types.system.workspaceReady.label",
    descriptionKey:
      "account.emailPreferences.types.system.workspaceReady.description",
    sourceTemplateKeys: ["system.workspace_ready.v1"],
  },
  {
    emailType: "system.workspace_deactivated",
    category: "WORKSPACE",
    mandatory: false,
    labelKey:
      "account.emailPreferences.types.system.workspaceDeactivated.label",
    descriptionKey:
      "account.emailPreferences.types.system.workspaceDeactivated.description",
    sourceTemplateKeys: ["system.workspace_deactivated.v1"],
  },
  {
    emailType: "system.forgot_password",
    category: "SECURITY",
    mandatory: true,
    labelKey: "account.emailPreferences.types.system.forgotPassword.label",
    descriptionKey:
      "account.emailPreferences.types.system.forgotPassword.description",
    sourceTemplateKeys: ["system.forgot_password.v1"],
  },
  {
    emailType: "system.password_changed",
    category: "SECURITY",
    mandatory: true,
    labelKey: "account.emailPreferences.types.system.passwordChanged.label",
    descriptionKey:
      "account.emailPreferences.types.system.passwordChanged.description",
    sourceTemplateKeys: ["system.password_changed.v1"],
  },
  {
    emailType: "system.email_verification",
    category: "SECURITY",
    mandatory: true,
    labelKey: "account.emailPreferences.types.system.emailVerification.label",
    descriptionKey:
      "account.emailPreferences.types.system.emailVerification.description",
    sourceTemplateKeys: ["system.email_verification.v1"],
  },
  {
    emailType: "system.email_change_requested",
    category: "SECURITY",
    mandatory: true,
    labelKey:
      "account.emailPreferences.types.system.emailChangeRequested.label",
    descriptionKey:
      "account.emailPreferences.types.system.emailChangeRequested.description",
    sourceTemplateKeys: ["system.email_change_requested.v1"],
  },
  {
    emailType: "system.email_change_confirmed",
    category: "SECURITY",
    mandatory: true,
    labelKey:
      "account.emailPreferences.types.system.emailChangeConfirmed.label",
    descriptionKey:
      "account.emailPreferences.types.system.emailChangeConfirmed.description",
    sourceTemplateKeys: ["system.email_change_confirmed.v1"],
  },
  {
    emailType: "system.google_identity_linked",
    category: "SECURITY",
    mandatory: true,
    labelKey:
      "account.emailPreferences.types.system.googleIdentityLinked.label",
    descriptionKey:
      "account.emailPreferences.types.system.googleIdentityLinked.description",
    sourceTemplateKeys: ["system.google_identity_linked.v1"],
  },
  {
    emailType: "system.google_identity_unlinked",
    category: "SECURITY",
    mandatory: true,
    labelKey:
      "account.emailPreferences.types.system.googleIdentityUnlinked.label",
    descriptionKey:
      "account.emailPreferences.types.system.googleIdentityUnlinked.description",
    sourceTemplateKeys: ["system.google_identity_unlinked.v1"],
  },
  {
    emailType: "system.billing.subscription_started",
    category: "BILLING",
    mandatory: false,
    labelKey:
      "account.emailPreferences.types.system.billingSubscriptionStarted.label",
    descriptionKey:
      "account.emailPreferences.types.system.billingSubscriptionStarted.description",
    sourceTemplateKeys: ["system.billing.subscription_started.v1"],
  },
  {
    emailType: "system.billing.payment_succeeded",
    category: "BILLING",
    mandatory: false,
    labelKey:
      "account.emailPreferences.types.system.billingPaymentSucceeded.label",
    descriptionKey:
      "account.emailPreferences.types.system.billingPaymentSucceeded.description",
    sourceTemplateKeys: ["system.billing.payment_succeeded.v1"],
  },
  {
    emailType: "system.billing.payment_failed",
    category: "BILLING",
    mandatory: true,
    labelKey:
      "account.emailPreferences.types.system.billingPaymentFailed.label",
    descriptionKey:
      "account.emailPreferences.types.system.billingPaymentFailed.description",
    sourceTemplateKeys: ["system.billing.payment_failed.v1"],
  },
  {
    emailType: "system.billing.subscription_canceled",
    category: "BILLING",
    mandatory: false,
    labelKey:
      "account.emailPreferences.types.system.billingSubscriptionCanceled.label",
    descriptionKey:
      "account.emailPreferences.types.system.billingSubscriptionCanceled.description",
    sourceTemplateKeys: ["system.billing.subscription_canceled.v1"],
  },
  {
    emailType: "system.billing.subscription_reactivated",
    category: "BILLING",
    mandatory: false,
    labelKey:
      "account.emailPreferences.types.system.billingSubscriptionReactivated.label",
    descriptionKey:
      "account.emailPreferences.types.system.billingSubscriptionReactivated.description",
    sourceTemplateKeys: ["system.billing.subscription_reactivated.v1"],
  },
  {
    emailType: "system.billing.trial_ending",
    category: "BILLING",
    mandatory: false,
    labelKey: "account.emailPreferences.types.system.billingTrialEnding.label",
    descriptionKey:
      "account.emailPreferences.types.system.billingTrialEnding.description",
    sourceTemplateKeys: ["system.billing.trial_ending.v1"],
  },
] as const satisfies readonly EmailPreferenceCatalogEntry[];

const byEmailType: ReadonlyMap<string, EmailPreferenceCatalogEntry> = new Map(
  EMAIL_PREFERENCE_CATALOG.map((entry) => [entry.emailType, entry]),
);

/** Returns a stable ordered list of active email preference catalog entries. */
export const listEmailPreferenceCatalog = (): EmailPreferenceCatalogEntry[] =>
  EMAIL_PREFERENCE_CATALOG.map((entry) => ({ ...entry }));

/** Finds an active catalog entry by stable email type. */
export const getEmailPreferenceByType = (
  emailType: string,
): EmailPreferenceCatalogEntry | null => byEmailType.get(emailType) ?? null;

/** Finds an active catalog entry by registered versioned template key. */
export const getEmailPreferenceByTemplateKey = (
  templateKey: string,
): EmailPreferenceCatalogEntry | null =>
  getEmailPreferenceByType(parseStableEmailType(templateKey));
