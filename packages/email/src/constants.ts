/** Default mail worker polling interval for package-level manual tooling/tests. */
export const MAIL_WORKER_POLL_INTERVAL_MS = 5_000;

/** Number of rows the package-level mail poller may process in parallel. */
export const MAIL_WORKER_CONCURRENCY = 5;

/** Lease window for picking up abandoned in-flight mail jobs. */
export const MAIL_WORKER_LEASE_SECONDS = 120;

/** Maximum delivery attempts for a queued mail item. */
export const MAIL_MAX_ATTEMPTS = 5;

/** Initial transient-failure retry backoff. */
export const MAIL_BACKOFF_BASE_MS = 30_000;

/** Maximum transient-failure retry backoff. */
export const MAIL_BACKOFF_MAX_MS = 3_600_000;

/** Retention window for sensitive body payloads on failed mail items. */
export const MAIL_FAILED_BODY_RETENTION_MS = 604_800_000;

/** Retention window for sensitive body payloads on cancelled mail items. */
export const MAIL_CANCELLED_BODY_RETENTION_MS = 3_600_000;

/** Age after which never-processed queued mail items are cancelled. */
export const MAIL_STALE_QUEUED_DAYS = 7;

/** Collapse window for forgot-password emails. */
export const MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS = 60;
