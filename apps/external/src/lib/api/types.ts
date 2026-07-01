export type ApiErrorKind = "network" | "rate_limited" | "http" | "parse";

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
  ) {
    super(`ApiError: ${kind}${status === undefined ? "" : ` (${status})`}`);
    this.name = "ApiError";
  }
}
