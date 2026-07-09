import { definitions } from "./definitions";
import BillingPaymentFailedEmail from "./templates/billing/payment-failed";
import BillingPaymentSucceededEmail from "./templates/billing/payment-succeeded";
import BillingSubscriptionCanceledEmail from "./templates/billing/subscription-canceled";
import BillingSubscriptionReactivatedEmail from "./templates/billing/subscription-reactivated";
import BillingSubscriptionStartedEmail from "./templates/billing/subscription-started";
import BillingTrialEndingEmail from "./templates/billing/trial-ending";
import EmailChangeConfirmedEmail from "./templates/email-change-confirmed";
import OrderChangesRequestedEmail from "./templates/event/order-changes-requested";
import OrderInviteEmail from "./templates/event/order-invite";
import EmailChangeRequestedEmail from "./templates/email-change-requested";
import EmailVerificationEmail from "./templates/email-verification";
import ForgotPasswordEmail from "./templates/forgot-password";
import GoogleIdentityLinkedEmail from "./templates/google-identity-linked";
import GoogleIdentityUnlinkedEmail from "./templates/google-identity-unlinked";
import PasswordChangedEmail from "./templates/password-changed";
import WorkspaceDeactivatedEmail from "./templates/workspace-deactivated";
import WorkspaceInvitationEmail from "./templates/workspace-invitation";
import WorkspaceReadyEmail from "./templates/workspace-ready";
import type { TemplateEntry, TemplateKey } from "./types";

export type TemplateRegistry = {
  [K in TemplateKey]: TemplateEntry<K>;
};

export const registry: TemplateRegistry = {
  "system.workspace_invitation.v1": {
    ...definitions["system.workspace_invitation.v1"],
    component: WorkspaceInvitationEmail,
  },
  "system.workspace_ready.v1": {
    ...definitions["system.workspace_ready.v1"],
    component: WorkspaceReadyEmail,
  },
  "system.workspace_deactivated.v1": {
    ...definitions["system.workspace_deactivated.v1"],
    component: WorkspaceDeactivatedEmail,
  },
  "system.forgot_password.v1": {
    ...definitions["system.forgot_password.v1"],
    component: ForgotPasswordEmail,
  },
  "system.password_changed.v1": {
    ...definitions["system.password_changed.v1"],
    component: PasswordChangedEmail,
  },
  "system.email_verification.v1": {
    ...definitions["system.email_verification.v1"],
    component: EmailVerificationEmail,
  },
  "system.email_change_requested.v1": {
    ...definitions["system.email_change_requested.v1"],
    component: EmailChangeRequestedEmail,
  },
  "system.email_change_confirmed.v1": {
    ...definitions["system.email_change_confirmed.v1"],
    component: EmailChangeConfirmedEmail,
  },
  "system.google_identity_linked.v1": {
    ...definitions["system.google_identity_linked.v1"],
    component: GoogleIdentityLinkedEmail,
  },
  "system.google_identity_unlinked.v1": {
    ...definitions["system.google_identity_unlinked.v1"],
    component: GoogleIdentityUnlinkedEmail,
  },
  "system.billing.subscription_started.v1": {
    ...definitions["system.billing.subscription_started.v1"],
    component: BillingSubscriptionStartedEmail,
  },
  "system.billing.payment_succeeded.v1": {
    ...definitions["system.billing.payment_succeeded.v1"],
    component: BillingPaymentSucceededEmail,
  },
  "system.billing.payment_failed.v1": {
    ...definitions["system.billing.payment_failed.v1"],
    component: BillingPaymentFailedEmail,
  },
  "system.billing.subscription_canceled.v1": {
    ...definitions["system.billing.subscription_canceled.v1"],
    component: BillingSubscriptionCanceledEmail,
  },
  "system.billing.subscription_reactivated.v1": {
    ...definitions["system.billing.subscription_reactivated.v1"],
    component: BillingSubscriptionReactivatedEmail,
  },
  "system.billing.trial_ending.v1": {
    ...definitions["system.billing.trial_ending.v1"],
    component: BillingTrialEndingEmail,
  },
  "event.order_invite.v1": {
    ...definitions["event.order_invite.v1"],
    component: OrderInviteEmail,
  },
  "event.order_changes_requested.v1": {
    ...definitions["event.order_changes_requested.v1"],
    component: OrderChangesRequestedEmail,
  },
};

export const TEMPLATE_KEYS = Object.keys(registry) as TemplateKey[];
