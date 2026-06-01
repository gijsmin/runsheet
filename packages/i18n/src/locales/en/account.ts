export const account = {
  shellTitle: "Account",
  close: "Close",
  tabs: {
    profile: { label: "Profile" },
    password: {
      label: "Password",
      subtitle:
        "Change the password you use to sign in. You'll stay signed in on this device.",
    },
    sessions: {
      label: "Sessions",
      subtitle: "Manage devices currently signed in to your Runsheet account.",
    },
    google: {
      label: "Google account",
      subtitle: "Connect or disconnect Google as a sign-in method.",
    },
    notifications: {
      label: "Notifications",
      subtitle:
        "Choose which emails Runsheet sends you about your events and account.",
    },
    comingSoon: "Coming soon",
  },
  profile: {
    subtitle: "Manage your personal account details.",
    unsavedChanges: "You have unsaved changes.",
    cancelChanges: "Cancel",
    saveChanges: "Save changes",
    saving: "Saving…",
    savedToast: "Profile saved.",
    firstName: {
      label: "First name",
      helper: "Your first name can be up to 120 characters long.",
    },
    lastName: {
      label: "Last name",
      helper: "Your last name can be up to 120 characters long.",
    },
    email: {
      label: "Email address",
      pendingChangeNotice:
        "We'll send a verification email before the new address becomes active.",
      change: {
        cancelCta: "Cancel change",
        cancellingCta: "Cancelling...",
        pendingStatus:
          "Pending change to {newEmail}. Check that inbox to confirm.",
        pendingExpiresAt: "Expires {expiresAt}.",
        requestSentToast:
          "Verification email sent to your new address. Click the link to confirm.",
        cancelSuccessToast: "Email change cancelled.",
        errors: {
          invalidEmail: "Enter a valid email address.",
          sameAsCurrent: "Use an address different from your current one.",
          emailTaken: "That email is already in use by another account.",
          rateLimited:
            "Too many email change requests. Wait a moment and try again.",
          unauthenticated: "Sign in again to change your email.",
          generic: "We couldn't start the email change. Please try again.",
          cancelGeneric:
            "We couldn't cancel the email change. Please try again.",
        },
      },
    },
    verified: {
      badgeLabel: "Verified",
      badgeAriaLabel: "Email verified",
    },
    language: {
      label: "Language",
      helper: "Used across the Runsheet dashboard.",
      options: { en: "English" },
    },
    timezone: {
      label: "Timezone",
      helper: "Used to display dates and times across your account.",
      placeholder: "Select a timezone",
      empty: "No timezones match your search.",
      unset: "Not set",
    },
    avatar: {
      uploadButton: "Upload new",
      removeButton: "Remove",
      helper: "PNG, JPG, or WebP. Max 4 MB.",
      removeConfirm: {
        title: "Remove avatar?",
        body: "Remove your photo? You can upload a new one anytime.",
        confirm: "Remove",
      },
    },
  },
  password: {
    current: {
      label: "Current password",
    },
    new: {
      label: "New password",
      helper: "Use 8-128 characters with at least one letter and one number.",
    },
    confirm: {
      label: "Confirm password",
    },
    signOutOtherSessions: {
      label: "Sign out of other devices",
      helper:
        "Other active sessions are signed out after the password changes.",
    },
    submit: "Change password",
    submitting: "Changing password…",
    success: {
      otherDevicesSignedOut: "Password updated. Other devices were signed out.",
    },
    errors: {
      generic: "We couldn't change your password. Please try again.",
      currentRequired: "Enter your current password.",
      currentIncorrect: "Current password is incorrect.",
      passwordStrength:
        "Use 8-128 characters with at least one letter and one number.",
      samePassword: "Use a new password that differs from your current one.",
      confirmMismatch: "Passwords must match.",
      noPasswordIdentity:
        "This account does not have a password sign-in method.",
    },
  },
  sessions: {
    activeCountOne: "{count} active session",
    activeCountOther: "{count} active sessions",
    loading: "Loading sessions",
    empty: {
      title: "No active sessions",
      body: "New sign-ins will appear here after you use another browser or device.",
    },
    thisDevice: "Current",
    thisDeviceA11y: "This is your current device",
    activeNow: "Active now",
    unknownDevice: "Unknown device",
    unknownLocation: "Unknown location",
    signedInPrefix: "Signed in",
    expiresPrefix: "Expires",
    revoke: "Revoke",
    revoking: "Revoking…",
    revokeSuccess: "Signed out of that device.",
    revokeError: "We couldn't sign out of that device. Try again.",
    revokeAllOthers: "Sign out other sessions",
    revokeAllOthersSuccess: "Signed out of all other devices.",
    revokeAllOthersError: "We couldn't sign out of other devices. Try again.",
    success: {
      revoked: "Session revoked.",
    },
    errors: {
      loadFailed: "We couldn't load your active sessions.",
      retry: "Try again",
      generic: "We couldn't update your sessions. Please try again.",
      notFound: "That session is no longer active.",
      unauthenticated: "Sign in again to manage sessions.",
      invalidSession: "That session could not be recognized.",
    },
    confirm: {
      signOutAllOthers: {
        title: "Sign out of all other devices?",
        body: "This signs out every device except this one.",
      },
    },
  },
  google: {
    connectedTitle: "Google sign-in is connected",
    connectedBody: "Connected as {email}. Linked {linkedAt}.",
    disconnectedTitle: "Google sign-in is not connected",
    disconnectedBody:
      "Connect a Google account with the same email address to use it for sign-in.",
    connect: "Connect Google",
    disconnect: "Disconnect Google",
    disconnectSuccess: "Google sign-in disconnected.",
    confirm: {
      title: "Disconnect Google sign-in?",
      body: "You will no longer be able to sign in with Google unless you reconnect it.",
      confirm: "Disconnect",
    },
    emailDivergence: {
      notice:
        "Your Google account email ({googleEmail}) differs from your Runsheet account email ({accountEmail}). You can still sign in with Google, or disconnect it.",
    },
    errors: {
      generic: "We couldn't disconnect Google. Please try again.",
      lastIdentity: "Add another sign-in method before disconnecting Google.",
      lastOwnerNoPassword:
        "Add a password before disconnecting Google as the sole Owner of a workspace.",
    },
  },
  emailPreferences: {
    title: "Email preferences",
    subtitle:
      "Choose which configurable transactional emails Runsheet sends you.",
    loading: "Loading email preferences",
    requiredBadge: "Required",
    requiredDescription: "Required emails are always on.",
    retry: "Try again",
    updateSuccess: "Email preference updated.",
    updateError: "We couldn't update that email preference. Try again.",
    errors: {
      loadFailed: "We couldn't load your email preferences.",
    },
    categories: {
      SECURITY: "Security",
      WORKSPACE: "Workspace",
      BILLING: "Billing",
      PRODUCT: "Product",
    },
    types: {
      system: {
        workspaceInvitation: {
          label: "Workspace invitations",
          description:
            "Invitations that let someone join a workspace. These are required.",
        },
        workspaceReady: {
          label: "Workspace setup tips",
          description:
            "Helpful setup emails after a workspace is ready to use.",
        },
        workspaceDeactivated: {
          label: "Workspace deactivation notices",
          description:
            "Operational notices when a workspace you belong to is deactivated.",
        },
        forgotPassword: {
          label: "Password reset emails",
          description:
            "Account recovery emails requested from the password reset flow. These are required.",
        },
        passwordChanged: {
          label: "Password change alerts",
          description:
            "Security alerts when your account password changes. These are required.",
        },
        emailVerification: {
          label: "Email verification",
          description:
            "Emails that confirm your account email address. These are required.",
        },
        emailChangeRequested: {
          label: "Email change requested alerts",
          description:
            "Security alerts sent to your current email when an email change is requested, including the cancel link. These are required.",
        },
        emailChangeConfirmed: {
          label: "Email change confirmed alerts",
          description:
            "Security alerts sent to both addresses once an email change takes effect. These are required.",
        },
        googleIdentityLinked: {
          label: "Google sign-in connected alerts",
          description:
            "Security alerts when Google sign-in is connected to your account. These are required.",
        },
        googleIdentityUnlinked: {
          label: "Google sign-in disconnected alerts",
          description:
            "Security alerts when Google sign-in is disconnected from your account. These are required.",
        },
        billingSubscriptionStarted: {
          label: "Subscription started",
          description:
            "Billing notices when a workspace subscription becomes active.",
        },
        billingPaymentSucceeded: {
          label: "Payment receipts",
          description:
            "Receipts for successful workspace subscription payments.",
        },
        billingPaymentFailed: {
          label: "Payment failure alerts",
          description:
            "Required alerts when a subscription payment could not be processed.",
        },
        billingSubscriptionCanceled: {
          label: "Subscription cancellation notices",
          description:
            "Billing notices when a workspace subscription cancellation is scheduled or confirmed.",
        },
        billingSubscriptionReactivated: {
          label: "Subscription reactivation notices",
          description:
            "Billing notices when a scheduled cancellation is removed.",
        },
        billingTrialEnding: {
          label: "Trial ending reminders",
          description:
            "Reserved billing reminders for future trial and coupon flows.",
        },
      },
      unknown: {
        label: "{emailType}",
        description: "Transactional email preference.",
      },
    },
  },
  placeholders: {
    comingSoon: {
      title: "Coming soon",
      body: "This part of your account isn't ready yet — it'll land in a future update.",
    },
  },
  errors: {
    generic: "We couldn't update your account. Please try again.",
    nameTooLong: "Use 120 characters or fewer.",
    timezoneInvalid: "Pick a valid timezone.",
    avatarUploadFailed: "We couldn't update your avatar. Please try again.",
    avatarTooLarge: "Pick an image up to 4 MB.",
  },
} as const;
