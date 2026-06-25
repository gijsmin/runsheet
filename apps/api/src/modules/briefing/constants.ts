// Transport + rate-limit constants for the public briefing resolve endpoint
// (spec 0037, task 03). Constants (not env vars) match the repo convention
// (see `@/modules/auth/constants`).

export const BRIEFING_RESOLVE_PATH = "/external/briefing/resolve";

/** Per-IP per-minute cap on resolve requests (all requests, pre-lookup). */
export const BRIEFING_IP_RATE_LIMIT_PER_MINUTE = 60;

/**
 * Per-attendee per-minute cap, applied only after a key resolves to a live
 * attendee and keyed on the non-secret attendee id (never the bearer key).
 */
export const BRIEFING_ATTENDEE_RATE_LIMIT_PER_MINUTE = 30;

/** Per-IP per-hour cap on invalid/unknown-key attempts — the enumeration brake. */
export const BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR = 60;

/**
 * Browser origins allowed to call the resolve endpoint (the future `apps/external`
 * app). Kept separate from dashboard CORS — never broadened. The dev/staging
 * origins are wired when `apps/external` lands (task 06); for now the production
 * external host is the single allowlisted origin.
 */
export const BRIEFING_ALLOWED_ORIGINS: readonly string[] = [
  "https://external.runsheet.events",
];
