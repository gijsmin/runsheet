/**
 * Generic, surface-agnostic API vocabulary for the external app. No briefing (or
 * any surface-specific) types live here — those belong with their query module.
 */

/**
 * The kind of failure an {@link ApiError} represents. `rate_limited` (HTTP 429)
 * is handled distinctly by callers; the rest collapse to a generic failure.
 */
export type ApiErrorKind = "network" | "rate_limited" | "http" | "parse";

/**
 * A typed transport/parse failure thrown by {@link postJson}. Surface code maps
 * its `kind` to local external-app states (rate_limited distinctly; everything
 * else to a generic "unavailable" — no enumeration signal).
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  /** HTTP status — set for `http`/`rate_limited`; undefined for `network`/`parse`. */
  readonly status: number | undefined;

  constructor(kind: ApiErrorKind, status?: number) {
    super(`ApiError: ${kind}${status === undefined ? "" : ` (${status})`}`);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}
