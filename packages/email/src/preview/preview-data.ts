import type { TemplateInput } from "../schemas";
import type { TemplateKey } from "../types";

/** Preview payload without `locale` — the renderer and component supply it. */
type PreviewPayload<K extends TemplateKey> = Omit<TemplateInput<K>, "locale">;

const inOneDay = (): Date => new Date(Date.now() + 24 * 60 * 60 * 1000);
const inThirtyMinutes = (): Date => new Date(Date.now() + 30 * 60 * 1000);
const inSevenDays = (): Date => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const inThirtyDays = (): Date =>
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
const fifteenMinutesFromNow = (): Date => new Date(Date.now() + 15 * 60 * 1000);
const fiveMinutesAgo = (): Date => new Date(Date.now() - 5 * 60 * 1000);

export const previewData: {
  [K in TemplateKey]: PreviewPayload<K>;
} = {
  "system.workspace_invitation.v1": {
    inviterName: "Marcus Hale",
    inviterEmail: "marcus@northpointstudio.com",
    workspaceName: "Northpoint Studio",
    roleName: "Member",
    roleDescription: "can create and edit events",
    inviteUrl:
      "https://app.runsheet.events/invite/n7QH-ax2k-9Wb1?token=preview",
    expiresAt: inSevenDays(),
  },
  "system.workspace_ready.v1": {
    firstName: "Ellen",
    workspaceName: "Northpoint Studio",
    dashboardUrl: "https://app.runsheet.events/dashboard",
  },
  "system.workspace_deactivated.v1": {
    workspaceName: "Northpoint Studio",
    deactivatedByName: "Ellen Maas",
    deactivatedAt: fiveMinutesAgo(),
  },
  "system.forgot_password.v1": {
    maskedEmail: "ellen.m••@runsheet.events",
    resetUrl:
      "https://app.runsheet.events/reset-password?token=4f8e-a91c-2dd7-preview",
    expiresAt: inThirtyMinutes(),
  },
  "system.password_changed.v1": {
    accountEmail: "ellen.maas@runsheet.events",
    changedAt: fiveMinutesAgo(),
    where: "Amsterdam, NL",
    whereNote: "near previous sign-ins",
    device: "MacBook · Chrome",
    ipAddress: "81.61.22.42",
    secureAccountUrl: "https://app.runsheet.events/workspaces?account=password",
    reviewSessionsUrl:
      "https://app.runsheet.events/workspaces?account=sessions",
  },
  "system.email_verification.v1": {
    firstName: "Ellen",
    verifyUrl: "https://app.runsheet.events/verify-email?token=preview",
    expiresAt: fifteenMinutesFromNow(),
  },
  "system.email_change_requested.v1": {
    oldEmail: "ellen.maas@runsheet.events",
    newEmail: "ellen@northpointstudio.com",
    requestedAt: fiveMinutesAgo(),
    expiresAt: inOneDay(),
    cancelUrl:
      "https://app.runsheet.events/cancel-email-change?token=cancel-preview",
    ipAddress: "81.61.22.42",
  },
  "system.email_change_confirmed.v1": {
    oldEmail: "ellen.maas@runsheet.events",
    newEmail: "ellen@northpointstudio.com",
    changedAt: fiveMinutesAgo(),
    ipAddress: "81.61.22.42",
    secureAccountUrl: "https://app.runsheet.events/workspaces?account=password",
  },
  "system.google_identity_linked.v1": {
    accountEmail: "ellen.maas@runsheet.events",
    linkedAt: fiveMinutesAgo(),
    ipAddress: "81.61.22.42",
    accountGoogleUrl: "https://app.runsheet.events/workspaces?account=google",
  },
  "system.google_identity_unlinked.v1": {
    accountEmail: "ellen.maas@runsheet.events",
    unlinkedAt: fiveMinutesAgo(),
    ipAddress: "81.61.22.42",
    accountGoogleUrl: "https://app.runsheet.events/workspaces?account=google",
  },
  "system.billing.subscription_started.v1": {
    workspaceName: "Northpoint Studio",
    planName: "Pro",
    billingInterval: "yearly",
    currentPeriodEnd: inThirtyDays(),
    billingSettingsUrl:
      "https://app.runsheet.events/northpoint-studio/settings/billing",
  },
  "system.billing.payment_succeeded.v1": {
    workspaceName: "Northpoint Studio",
    planName: "Pro",
    billingInterval: "yearly",
    amountPaid: "€588.00",
    billingSettingsUrl:
      "https://app.runsheet.events/northpoint-studio/settings/billing",
  },
  "system.billing.payment_failed.v1": {
    workspaceName: "Northpoint Studio",
    planName: "Pro",
    billingInterval: "monthly",
    amountDue: "€59.00",
    billingSettingsUrl:
      "https://app.runsheet.events/northpoint-studio/settings/billing",
  },
  "system.billing.subscription_canceled.v1": {
    workspaceName: "Northpoint Studio",
    planName: "Pro",
    billingInterval: "monthly",
    cancellationEffectiveAt: inThirtyDays(),
    billingSettingsUrl:
      "https://app.runsheet.events/northpoint-studio/settings/billing",
  },
  "system.billing.subscription_reactivated.v1": {
    workspaceName: "Northpoint Studio",
    planName: "Scale",
    billingInterval: "yearly",
    currentPeriodEnd: inThirtyDays(),
    billingSettingsUrl:
      "https://app.runsheet.events/northpoint-studio/settings/billing",
  },
  "system.billing.trial_ending.v1": {
    workspaceName: "Northpoint Studio",
    planName: "Pro",
    trialEndsAt: inSevenDays(),
    billingSettingsUrl:
      "https://app.runsheet.events/northpoint-studio/settings/billing",
  },
  "event.order_invite.v1": {
    recipientName: "Nadia Kovac",
    eventName: "Harbor Lights Festival",
    partnerName: "Shield Security",
    orderCode: "ORD-7",
    deadlineAt: inSevenDays(),
    instructions: "Submit every guard with shift and entrance. Radios are per person.",
    portalUrl: "https://external.runsheet.events/o/previewpreviewpreview12",
  },
  "event.order_changes_requested.v1": {
    recipientName: "Nadia Kovac",
    eventName: "Harbor Lights Festival",
    partnerName: "Shield Security",
    orderCode: "ORD-7",
    message:
      "Fix the 3 flagged guards — two duplicates and one missing shift.",
    fixCount: 3,
    portalUrl: "https://external.runsheet.events/o/previewpreviewpreview12",
  },
};

// Marker — exhaustive `Record<TemplateKey, ...>` typing makes unused-export checks happy.
