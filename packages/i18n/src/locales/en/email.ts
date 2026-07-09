export const email = {
  common: {
    footerBrand: "Runsheet · Event & guest-list management",
    footerAddress: "Runsheet B.V. · Keizersgracht 271 · 1016 ED Amsterdam",
    helpCenter: "Help center",
    helpCenterUrl: "https://runsheet.events/help",
    notificationSettings: "Notification settings",
    notificationSettingsUrl:
      "https://app.runsheet.events/workspaces?account=notifications",
    managePreferences: "Manage email preferences",
    managePreferencesUrl:
      "https://app.runsheet.events/workspaces?account=notifications",
    unsubscribe: "Unsubscribe",
    privacy: "Privacy",
    privacyUrl: "https://runsheet.events/privacy",
    fallbackLinkLabel:
      "Button not working? Copy and paste this link into your browser:",
  },
  workspaceInvitation: {
    subject: "{inviterName} invited you to {workspaceName} on Runsheet",
    preview: "Accept to start working together. Expires in {expiresIn}.",
    eyebrow: "Workspace invitation",
    title: "You've been invited to {workspaceName}",
    subtitle:
      "{inviterName} invited you to join their workspace on Runsheet, where you'll plan and run events together.",
    metaInvitedBy: "Invited by",
    metaInvitedByValue: "{inviterName} · {inviterEmail}",
    metaWorkspace: "Workspace",
    metaRole: "Role",
    metaRoleValue: "{roleName} · {roleDescription}",
    metaRoleValueNoDescription: "{roleName}",
    metaExpires: "Expires",
    metaExpiresValue: "{date} — {relative}",
    cta: "Accept invitation",
    hint: "Not expecting this invitation? You can safely ignore this email — no account will be created.",
  },
  workspaceReady: {
    subject: "Welcome to Runsheet — your workspace is ready",
    preview: "Three short things to set up before your first event.",
    eyebrow: "Welcome",
    title: "{workspaceName} is ready, {firstName}.",
    subtitle:
      "Your workspace is live. Here's the shortest path to your first published event — most teams get there in under an hour.",
    step1Index: "01",
    step1Title: "Create your first event",
    step1Body:
      "Set the venue, capacity and run-of-show. Drafts stay private until you publish.",
    step2Index: "02",
    step2Title: "Import a guest list",
    step2Body:
      "Paste a CSV or sync from Google Contacts. We de-duplicate by email automatically.",
    step3Index: "03",
    step3Title: "Invite your team",
    step3Body:
      "Members can edit events; viewers can only check guests in at the door.",
    cta: "Open my workspace",
    hint: "Stuck on something? Reply to this email — it goes straight to a person on our team.",
  },
  workspaceDeactivated: {
    subject: "{workspaceName} has been deactivated",
    preview: "{workspaceName} has been deactivated. An Owner can restore it.",
    eyebrow: "Workspace deactivated",
    title: "{workspaceName} has been deactivated",
    subtitle:
      "This workspace is deactivated. Members cannot access workspace data until it is restored.",
    metaWorkspace: "Workspace",
    metaDeactivatedBy: "Deactivated by",
    metaWhen: "When",
    footerBand:
      "No events, members, invitations, or files were deleted by this action.",
    hint: "An Owner can restore the workspace from the Deactivated workspaces section in Runsheet.",
  },
  forgotPassword: {
    subject: "Reset your Runsheet password",
    preview: "This link is valid for {expiresIn}.",
    eyebrow: "Password reset",
    title: "Reset your password",
    subtitle:
      "We received a request to reset the password for the Runsheet account associated with {maskedEmail}. Use the button below to choose a new one.",
    cta: "Reset password",
    fallbackLinkLabel: "Or copy and paste this link into your browser:",
    calloutHeading: "Heads up",
    calloutBody:
      "This link expires {expiresIn} after it was requested, and can only be used once.",
    hint: "Didn't ask for a reset? You can safely ignore this email — your password will not change. If you're seeing repeated reset emails you didn't request, contact support.",
  },
  passwordChanged: {
    subject: "Your Runsheet password was changed",
    preview: "If this wasn't you, secure your account now.",
    eyebrow: "Security update",
    title: "Your password was changed",
    subtitle:
      "The password for your Runsheet account was just updated. If you made this change, no further action is needed.",
    metaAccount: "Account",
    metaWhen: "When",
    metaWhere: "Where",
    metaWhereNote: " · {whereNote}",
    metaDevice: "Device",
    metaIpAddress: "IP address",
    calloutHeading: "Wasn't you?",
    calloutBody:
      "Someone may have access to your account. Sign out of every device and start a new reset right away.",
    ctaPrimary: "Secure my account",
    ctaSecondary: "Review sessions",
  },
  emailVerification: {
    subject: "Confirm your email for Runsheet",
    preview: "Use the button below to confirm your email address.",
    eyebrow: "Confirm email",
    title: "Verify your email address",
    subtitle:
      "Hi {firstName}, please confirm that this email address belongs to you so we can finish setting up your Runsheet account.",
    cta: "Verify email",
    fallbackLinkLabel:
      "Verification link not opening? Paste this URL into your browser:",
    calloutHeading: "Heads up",
    calloutBody: "This link expires {expiresIn} from when this email was sent.",
    hint: "If you didn't create an Runsheet account, you can safely ignore this email.",
  },
  emailChangeRequested: {
    subject: "Confirm an email change for your Runsheet account",
    preview: "An email change was requested. Cancel here if it wasn't you.",
    eyebrow: "Security update",
    title: "An email change was requested",
    subtitle:
      "Someone asked to change the email address for your Runsheet account from {oldEmail} to {newEmail}. Your current address remains active until the new one is confirmed.",
    metaOldEmail: "Current email",
    metaNewEmail: "Requested email",
    metaRequestedAt: "Requested",
    metaExpiresAt: "Expires",
    metaIpAddress: "IP address",
    calloutHeading: "Wasn't you?",
    calloutBody:
      "Use the cancel button below right away. The change will not take effect until the new email is confirmed.",
    cta: "Cancel email change",
    hint: "If you did request this change, no action is needed here — just open the confirmation email sent to {newEmail}.",
  },
  emailChangeConfirmed: {
    subject: "Your Runsheet account email was changed",
    preview: "If this wasn't you, secure your account now.",
    eyebrow: "Security update",
    title: "Your account email was changed",
    subtitle:
      "The email address for your Runsheet account was just updated from {oldEmail} to {newEmail}. You'll need to sign in with the new address from now on.",
    metaOldEmail: "Previous email",
    metaNewEmail: "New email",
    metaWhen: "When",
    metaIpAddress: "IP address",
    calloutHeading: "Wasn't you?",
    calloutBody:
      "Reset your password right away. Active sessions have already been signed out.",
    cta: "Secure my account",
  },
  googleIdentityLinked: {
    subject: "Google sign-in was connected to your Runsheet account",
    preview: "A Google account can now be used to sign in.",
    eyebrow: "Security update",
    title: "Google sign-in connected",
    subtitle:
      "A Google account was just connected to your Runsheet account. You can now use Google to sign in.",
    metaAccount: "Account",
    metaWhen: "When",
    metaIpAddress: "IP address",
    calloutHeading: "Wasn't you?",
    calloutBody:
      "Review your account sign-in methods and sessions right away. Disconnect Google if you don't recognize this change.",
    cta: "Review Google sign-in",
  },
  googleIdentityUnlinked: {
    subject: "Google sign-in was disconnected from your Runsheet account",
    preview: "Google can no longer be used to sign in.",
    eyebrow: "Security update",
    title: "Google sign-in disconnected",
    subtitle:
      "Google sign-in was just disconnected from your Runsheet account.",
    metaAccount: "Account",
    metaWhen: "When",
    metaIpAddress: "IP address",
    calloutHeading: "Wasn't you?",
    calloutBody:
      "Open your account settings and reconnect Google only if you recognize the account.",
    cta: "Review Google sign-in",
  },
  billing: {
    common: {
      metaWorkspace: "Workspace",
      metaPlan: "Plan",
      metaInterval: "Billing interval",
      metaCurrentPeriodEnd: "Current period ends",
      metaAmountPaid: "Amount paid",
      metaAmountDue: "Amount due",
      metaCancellationEffective: "Effective date",
      metaTrialEnds: "Trial ends",
      ctaOpenBilling: "Open billing settings",
      interval: {
        monthly: "Monthly",
        yearly: "Yearly",
      },
    },
    subscriptionStarted: {
      subject: "Welcome to {planName} on Runsheet",
      preview: "Your {planName} subscription is active.",
      eyebrow: "Subscription active",
      title: "Welcome to {planName}",
      subtitle:
        "{workspaceName} is now on a paid Runsheet plan. You can review plan details and invoices from billing settings.",
      hint: "Billing settings opens inside the authenticated Runsheet dashboard.",
    },
    paymentSucceeded: {
      subject: "Receipt for your {planName} plan",
      preview: "Payment received: {amountPaid}.",
      eyebrow: "Payment received",
      title: "Receipt for {planName}",
      subtitle:
        "We received the latest subscription payment for {workspaceName}. Invoice history is available from billing settings.",
      hint: "Need a full invoice? Open billing settings and use Manage billing.",
    },
    paymentFailed: {
      subject: "Payment issue for {workspaceName}",
      preview: "Your payment could not be processed: {amountDue}.",
      eyebrow: "Payment action needed",
      title: "Your payment couldn't be processed",
      subtitle:
        "We could not process the latest subscription payment for {workspaceName}. Open billing settings to update the payment method through the authenticated dashboard.",
      cta: "Resolve payment",
      hint: "This link opens Runsheet billing settings. It is not a Stripe Customer Portal link.",
    },
    subscriptionCanceled: {
      subject: "{workspaceName} subscription cancellation scheduled",
      preview: "{workspaceName} will return to Free at the end of the period.",
      eyebrow: "Cancellation scheduled",
      title: "Your subscription will end",
      subtitle:
        "{workspaceName} is scheduled to return to the Free plan on the effective date below.",
      cta: "Review or reactivate",
      hint: "An Owner can reactivate the subscription from billing settings before the effective date.",
    },
    subscriptionReactivated: {
      subject: "{workspaceName} subscription reactivated",
      preview: "Your subscription is active again.",
      eyebrow: "Subscription reactivated",
      title: "Welcome back",
      subtitle:
        "{workspaceName}'s scheduled cancellation has been removed. The subscription remains active.",
      hint: "You can review the current plan, billing period, and invoices from billing settings.",
    },
    trialEnding: {
      subject: "{workspaceName} trial ending soon",
      preview: "Trial-ending emails are reserved for a future trials spec.",
      eyebrow: "Trial ending",
      title: "Your trial is ending soon",
      subtitle:
        "This placeholder template is reserved for future trial and coupon flows.",
      hint: "No current Billing & Subscription MVP flow sends this email.",
    },
  },
  unsubscribe: {
    confirm: {
      title: "Confirm unsubscribe",
      body: "This will turn off this configurable email type for your Runsheet account.",
      cta: "Unsubscribe",
    },
    success: {
      title: "Email preference updated",
      body: "That email preference has been turned off. You can manage your email preferences from your Runsheet account.",
    },
    failure: {
      title: "We couldn't update that preference",
      body: "This unsubscribe link is no longer valid. Sign in to manage your email preferences.",
    },
  },
  orderInvite: {
    subject: "{partnerName}: order for {eventName} on Runsheet",
    preview: "Submit your crew and requests for {eventName}",
    eyebrow: "Partner order",
    title: "{eventName} — order {orderCode}",
    subtitle:
      "Hi {recipientName}, {partnerName} has an order to complete for {eventName}. Use the secure link below to submit your crew and requests.",
    metaEvent: "Event",
    metaPartner: "Partner",
    metaOrder: "Order",
    metaDeadline: "Deadline",
    instructionsLabel: "Instructions from the organizer",
    cta: "Open order portal",
    fallback: "Or copy this link into your browser:",
    hint: "This link gives access to your order — only share it with people who should submit on your behalf.",
  },
  duration: {
    minute: "{count} minute",
    minutes: "{count} minutes",
    hour: "{count} hour",
    hours: "{count} hours",
    day: "{count} day",
    days: "{count} days",
  },
} as const;
