/**
 * Dev-only fallback secret for token hashing (TOKEN_SECRET and the
 * email-change-cancel token). Used outside production when the real secret env
 * var is unset. Both the API config and the database seeder read this single
 * value so seeded invitation-token hashes match what the API computes in dev.
 * Never used in production — config validates a real secret there.
 */
export const DEV_DEFAULT_TOKEN_SECRET =
  "dev-only-insecure-secret-change-me-now-32";
