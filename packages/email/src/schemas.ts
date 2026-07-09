import { type Locale, locales } from "@runsheet/i18n";
import { z } from "@runsheet/validation";

const localeSchema = z.enum(locales as readonly [Locale, ...Locale[]]);

const workspaceInvitationInput = z.object({
  templateKey: z.literal("system.workspace_invitation.v1"),
  locale: localeSchema.optional(),
  inviterName: z.string().min(1),
  inviterEmail: z.string().email(),
  workspaceName: z.string().min(1),
  roleName: z.string().min(1),
  roleDescription: z.string().optional(),
  inviteUrl: z.string().url(),
  expiresAt: z.coerce.date(),
});

const workspaceReadyInput = z.object({
  templateKey: z.literal("system.workspace_ready.v1"),
  locale: localeSchema.optional(),
  firstName: z.string().min(1),
  workspaceName: z.string().min(1),
  dashboardUrl: z.string().url(),
});

const workspaceDeactivatedInput = z.object({
  templateKey: z.literal("system.workspace_deactivated.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  deactivatedByName: z.string().min(1),
  deactivatedAt: z.coerce.date(),
});

const forgotPasswordInput = z.object({
  templateKey: z.literal("system.forgot_password.v1"),
  locale: localeSchema.optional(),
  maskedEmail: z.string().min(1),
  resetUrl: z.string().url(),
  expiresAt: z.coerce.date(),
});

const passwordChangedInput = z.object({
  templateKey: z.literal("system.password_changed.v1"),
  locale: localeSchema.optional(),
  accountEmail: z.string().email(),
  changedAt: z.coerce.date(),
  /** Coarse location label, e.g. "city, country". */
  where: z.string().min(1),
  /** Optional sub-note rendered in muted text, e.g. "near previous sign-ins". */
  whereNote: z.string().optional(),
  /** Device + browser summary, e.g. "MacBook · Chrome" — never raw user-agent. */
  device: z.string().min(1),
  /** Request IP address shown in full when available. */
  ipAddress: z.string().min(1),
  /** Destructive CTA: routes to a forced sign-out + reset flow. */
  secureAccountUrl: z.string().url(),
  /** Secondary CTA: account session list. */
  reviewSessionsUrl: z.string().url(),
});

const emailVerificationInput = z.object({
  templateKey: z.literal("system.email_verification.v1"),
  locale: localeSchema.optional(),
  firstName: z.string().min(1),
  verifyUrl: z.string().url(),
  expiresAt: z.coerce.date(),
});

const emailChangeRequestedInput = z.object({
  templateKey: z.literal("system.email_change_requested.v1"),
  locale: localeSchema.optional(),
  oldEmail: z.string().email(),
  newEmail: z.string().email(),
  requestedAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  cancelUrl: z.string().url(),
  ipAddress: z.string().min(1),
});

const emailChangeConfirmedInput = z.object({
  templateKey: z.literal("system.email_change_confirmed.v1"),
  locale: localeSchema.optional(),
  oldEmail: z.string().email(),
  newEmail: z.string().email(),
  changedAt: z.coerce.date(),
  ipAddress: z.string().min(1),
  secureAccountUrl: z.string().url(),
});

const googleIdentityLinkedInput = z.object({
  templateKey: z.literal("system.google_identity_linked.v1"),
  locale: localeSchema.optional(),
  accountEmail: z.string().email(),
  linkedAt: z.coerce.date(),
  ipAddress: z.string().min(1),
  accountGoogleUrl: z.string().url(),
});

const googleIdentityUnlinkedInput = z.object({
  templateKey: z.literal("system.google_identity_unlinked.v1"),
  locale: localeSchema.optional(),
  accountEmail: z.string().email(),
  unlinkedAt: z.coerce.date(),
  ipAddress: z.string().min(1),
  accountGoogleUrl: z.string().url(),
});

const billingIntervalSchema = z.enum(["monthly", "yearly"]);

const billingSubscriptionStartedInput = z.object({
  templateKey: z.literal("system.billing.subscription_started.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  planName: z.string().min(1),
  billingInterval: billingIntervalSchema,
  currentPeriodEnd: z.coerce.date(),
  billingSettingsUrl: z.string().url(),
});

const billingPaymentSucceededInput = z.object({
  templateKey: z.literal("system.billing.payment_succeeded.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  planName: z.string().min(1),
  billingInterval: billingIntervalSchema,
  amountPaid: z.string().min(1),
  billingSettingsUrl: z.string().url(),
});

const billingPaymentFailedInput = z.object({
  templateKey: z.literal("system.billing.payment_failed.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  planName: z.string().min(1),
  billingInterval: billingIntervalSchema,
  amountDue: z.string().min(1),
  billingSettingsUrl: z.string().url(),
});

const billingSubscriptionCanceledInput = z.object({
  templateKey: z.literal("system.billing.subscription_canceled.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  planName: z.string().min(1),
  billingInterval: billingIntervalSchema,
  cancellationEffectiveAt: z.coerce.date(),
  billingSettingsUrl: z.string().url(),
});

const billingSubscriptionReactivatedInput = z.object({
  templateKey: z.literal("system.billing.subscription_reactivated.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  planName: z.string().min(1),
  billingInterval: billingIntervalSchema,
  currentPeriodEnd: z.coerce.date().optional(),
  billingSettingsUrl: z.string().url(),
});

const billingTrialEndingInput = z.object({
  templateKey: z.literal("system.billing.trial_ending.v1"),
  locale: localeSchema.optional(),
  workspaceName: z.string().min(1),
  planName: z.string().min(1),
  trialEndsAt: z.coerce.date(),
  billingSettingsUrl: z.string().url(),
});

const orderInviteInput = z.object({
  templateKey: z.literal("event.order_invite.v1"),
  locale: localeSchema.optional(),
  recipientName: z.string().min(1),
  eventName: z.string().min(1),
  partnerName: z.string().min(1),
  orderCode: z.string().min(1),
  deadlineAt: z.coerce.date().nullable().optional(),
  instructions: z.string().nullable().optional(),
  /** Bearer-key portal URL — the reason this template is containsTokenUrl. */
  portalUrl: z.string().url(),
});

const orderChangesRequestedInput = z.object({
  templateKey: z.literal("event.order_changes_requested.v1"),
  locale: localeSchema.optional(),
  recipientName: z.string().min(1),
  eventName: z.string().min(1),
  partnerName: z.string().min(1),
  orderCode: z.string().min(1),
  /** The reviewer's partner-visible change-request message. */
  message: z.string().min(1),
  /** Count of rows flagged for fixes in this request. */
  fixCount: z.number().int().min(0),
  /** Bearer-key portal URL — the reason this template is containsTokenUrl. */
  portalUrl: z.string().url(),
});

/**
 * Discriminated union of every email input shape. The `templateKey` literal
 * picks the right payload schema. `locale` is optional on every variant and
 * defaults to `DEFAULT_LOCALE` ("en") at render time.
 */
export const emailInputSchema = z.discriminatedUnion("templateKey", [
  workspaceInvitationInput,
  workspaceReadyInput,
  workspaceDeactivatedInput,
  forgotPasswordInput,
  passwordChangedInput,
  emailVerificationInput,
  emailChangeRequestedInput,
  emailChangeConfirmedInput,
  googleIdentityLinkedInput,
  googleIdentityUnlinkedInput,
  billingSubscriptionStartedInput,
  billingPaymentSucceededInput,
  billingPaymentFailedInput,
  billingSubscriptionCanceledInput,
  billingSubscriptionReactivatedInput,
  billingTrialEndingInput,
  orderInviteInput,
  orderChangesRequestedInput,
]);

export type EmailInput = z.infer<typeof emailInputSchema>;

export type EmailInputFor<K extends EmailInput["templateKey"]> = Extract<
  EmailInput,
  { templateKey: K }
>;

/**
 * The payload a component receives. Strips the `templateKey` discriminator and
 * makes `locale` non-optional (the renderer fills the default before invoking
 * the component or subject builder).
 */
export type TemplateInput<K extends EmailInput["templateKey"]> = Omit<
  EmailInputFor<K>,
  "templateKey" | "locale"
> & { locale: Locale };

export const parseEmailInput = (input: unknown): EmailInput =>
  emailInputSchema.parse(input);
