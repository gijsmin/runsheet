export const AUTH_PROVIDER_PASSWORD = "password" as const;
export const AUTH_PROVIDER_GOOGLE = "google" as const;

/** Access JWT lifetime for browser sessions. */
export const ACCESS_TOKEN_TTL_SECONDS = 600;

/** Refresh-token session lifetime for browser sessions. */
export const REFRESH_TOKEN_TTL_SECONDS = 2_592_000;

/** Shared per-minute limit for auth-related GraphQL mutations and OAuth routes. */
export const AUTH_RATE_LIMIT_PER_MINUTE = 10;

/** Per-minute limit for refresh-token rotation attempts. */
export const AUTH_REFRESH_RATE_LIMIT_PER_MINUTE = 30;

/** Password-reset token lifetime. */
export const PASSWORD_RESET_TTL_MINUTES = 30;

/** Email-verification token lifetime. */
export const EMAIL_VERIFICATION_TTL_HOURS = 24;

/** Per-user hourly resend limit for email verification requests. */
export const EMAIL_VERIFICATION_REQUESTS_PER_USER_PER_HOUR = 5;

/** Per-IP hourly resend limit for email verification requests. */
export const EMAIL_VERIFICATION_REQUESTS_PER_IP_PER_HOUR = 20;

/** Per-IP hourly verification-submit limit. */
export const EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR = 60;

/** Email-change confirmation token lifetime. */
export const EMAIL_CHANGE_TTL_HOURS = 24;

/** Per-user daily limit for email-change requests (counts include
 * superseded/cancelled rows so every attempt costs a slot). */
export const EMAIL_CHANGE_REQUESTS_PER_USER_PER_DAY = 3;

/** Per-IP daily limit for email-change requests. */
export const EMAIL_CHANGE_REQUESTS_PER_IP_PER_DAY = 10;

/** OAuth state and cookie lifetime for Google sign-in. */
export const GOOGLE_OAUTH_STATE_TTL_SECONDS = 600;

/** Network timeout for best-effort Google avatar imports. */
export const GOOGLE_OAUTH_AVATAR_FETCH_TIMEOUT_MS = 5000;
