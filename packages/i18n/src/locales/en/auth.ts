export const auth = {
  login: {
    title: "Sign in",
    subtitle: "Welcome back to Runsheet.",
    emailLabel: "Email",
    emailPlaceholder: "alex@company.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Your password",
    forgotPassword: "Forgot password?",
    submit: "Sign in",
    submitting: "Signing in…",
    invalidCredentialsTitle: "We couldn't sign you in.",
    invalidCredentialsBody: "Check your email and password.",
    invalidEmail: "Enter a valid email address.",
    passwordRequired: "Password is required.",
    newHere: "New here?",
    createAccount: "Create account",
  },
  register: {
    title: "Create account",
    subtitle: "Start managing your events with Runsheet.",
    fullNameLabel: "Full name",
    fullNamePlaceholder: "Alex Carter",
    fullNameRequired: "Enter your full name.",
    workEmailLabel: "Work email",
    workEmailPlaceholder: "alex@company.com",
    invalidEmail: "Enter a valid email address.",
    emailAlreadyInUse: "This email is already in use.",
    passwordLabel: "Password",
    passwordPlaceholder: "Create a password",
    passwordHelper:
      "Use 8-128 characters with at least one letter and one number.",
    passwordMin: "At least 8 characters.",
    passwordStrength:
      "Use 8-128 characters with at least one letter and one number.",
    termsCopy:
      "By continuing, you agree to Runsheet's Terms and Privacy Policy.",
    submit: "Create account",
    submitting: "Creating account…",
    invitationBanner:
      "You're joining a workspace via invitation. Complete sign-up to accept.",
    invitationLock:
      "Joining {workspaceName} as {roleName}. This invitation is tied to this email.",
    haveAccount: "Already have an account?",
    signIn: "Sign in",
  },
  invitations: {
    preview: {
      title: "You've been invited",
      body: "Join {workspaceName} as a {roleName}.",
      invitedBy: "Invited by {inviterName}",
      accept: "Accept invite",
      accepting: "Accepting...",
      signIn: "Sign in to accept",
      noAccount: "No account yet?",
      createAccount: "Create account",
      unknownInviter: "Someone",
    },
    details: {
      workspace: "Workspace",
      inviter: "Inviter",
      role: "Role",
      sentTo: "Sent to",
    },
    unavailable: {
      title: "Invite unavailable",
      body: "This invite may have expired or been revoked. Ask the workspace owner to send you a new one.",
      cta: "Back to sign in",
    },
    mismatch: {
      body: "This invitation was sent to {invitationEmail}. You are signed in as {viewerEmail}. Sign out and sign in with {invitationEmail} to accept.",
      signOut: "Sign out",
    },
    generic: {
      title: "Something went wrong",
      body: "Try refreshing the page.",
      retry: "Try again",
    },
    google: {
      continue: "Continue with Google",
    },
  },
  google: {
    continue: "Continue with Google",
    signUp: "Sign up with Google",
    error: {
      title: "Google sign-in didn't finish",
      body: "The sign-in request could not be completed. Try again, or sign in with your email and password.",
      cta: "Back to sign in",
    },
  },
  forgotPassword: {
    title: "Reset password",
    body: "Enter your email and we'll send reset instructions.",
    emailLabel: "Email",
    emailPlaceholder: "alex@company.com",
    invalidEmail: "Enter a valid email address.",
    submit: "Send reset link",
    submitting: "Sending…",
    backToSignIn: "Back to sign in",
    sent: {
      title: "Check your email",
      body: "If an account exists for {email}, we sent a reset link. Check your inbox.",
      cta: "Back to sign in",
      helper: "Didn't get it? Check spam, or",
      tryDifferentEmail: "try a different email",
      resendCooldown: "You can request another link in {seconds}s.",
    },
    errors: {
      rateLimited: "Too many attempts. Wait a moment and try again.",
      cooldown: "You can request another reset link in {seconds}s.",
    },
  },
  resetPassword: {
    title: "Create new password",
    body: "Choose a strong password you don't use anywhere else.",
    newPasswordLabel: "New password",
    newPasswordPlaceholder: "At least 8 characters",
    passwordMin: "At least 8 characters.",
    passwordHelper:
      "Use 8-128 characters with at least one letter and one number.",
    confirmPasswordLabel: "Confirm password",
    confirmPasswordPlaceholder: "Re-enter password",
    confirmPasswordRequired: "Confirm your password.",
    passwordsMustMatch: "Passwords must match.",
    submit: "Reset password",
    submitting: "Resetting…",
    success: {
      title: "Password updated",
      body: "You can now sign in with your new password.",
      cta: "Back to sign in",
      toast: "Password updated. Sign in to continue.",
    },
    requestNewLink: "Request a new link",
    errors: {
      missingTokenTitle: "Reset link incomplete",
      missingToken: "This reset link is missing a token. Request a new link.",
      invalidLink: "This reset link is invalid or has expired.",
      passwordStrength:
        "Use 8-128 characters with at least one letter and one number.",
    },
  },
  verify: {
    loading: "Verifying...",
    success: {
      title: "Email verified",
      body: "Your email address is now verified.",
      continueCta: "Continue to Runsheet",
    },
    invalid: {
      title: "Verification link no longer works",
      body: "This link may have expired or already been used. Open Runsheet and request a new one.",
      signedInCta: "Resend verification email",
      anonymousCta: "Sign in",
    },
    rateLimited: {
      title: "Try again in a moment",
      body: "Too many verification attempts were made from this connection. Wait a moment, then try again.",
    },
    error: {
      title: "We couldn't verify your email",
      body: "Something interrupted the request. Try again when your connection is stable.",
      retryCta: "Try again",
    },
  },
  emailChange: {
    landing: {
      loading: "Confirming your new email...",
      success: {
        title: "Email changed",
        body: "Your account email is now updated. Please sign in again with your new address.",
        signInCta: "Sign in with new email",
      },
      invalid: {
        title: "This link no longer works",
        body: "It may have expired, already been used, or been cancelled. Request a new change from your account settings.",
        signedInCta: "Back to account",
        anonymousCta: "Sign in",
      },
      rateLimited: {
        title: "Try again in a moment",
        body: "Too many attempts were made from this connection. Wait a moment, then try again.",
      },
      error: {
        title: "We couldn't confirm your new email",
        body: "Something interrupted the request. Try again when your connection is stable.",
        retryCta: "Try again",
      },
    },
    cancelLanding: {
      loading: "Cancelling email change...",
      success: {
        title: "Email change cancelled",
        body: "Your account email is unchanged. You can close this tab or sign in.",
        cta: "Back to sign in",
      },
      invalid: {
        title: "This link no longer works",
        body: "It may have expired, already been used, or been cancelled. Sign in to your account to manage your email.",
        cta: "Sign in",
      },
      rateLimited: {
        title: "Try again in a moment",
        body: "Too many cancellation attempts. Wait a moment and try again.",
      },
      error: {
        title: "We couldn't cancel that request",
        body: "Something interrupted the request. Try again when your connection is stable.",
        retryCta: "Try again",
      },
    },
  },
  or: "OR",
  footer: {
    privacy: "Privacy",
    terms: "Terms",
    security: "Security",
  },
} as const;
