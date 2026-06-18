/** Canonical error codes shared by API responses and dashboard form handling. */
export const ERROR_CODES = [
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "INVALID_CREDENTIALS",
  "INVALID_INPUT",
  "INVALID_FILTER",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_SERVER_ERROR",
  "INVALID_TIMEZONE",
  "EMAIL_ALREADY_IN_USE",
  "GOOGLE_IDENTITY_ALREADY_LINKED",
  "GOOGLE_EMAIL_MISMATCH",
  "GOOGLE_EMAIL_UNVERIFIED",
  "EMAIL_NOT_VERIFIED",
  "LAST_IDENTITY_PROTECTION",
  "LAST_OWNER_NO_PASSWORD",
  "SLUG_RESERVED",
  "SLUG_TAKEN",
  "INVITATION_NOT_FOUND",
  "INVITATION_REVOKED",
  "INVITATION_EXPIRED",
  "INVITATION_ALREADY_ACCEPTED",
  "INVITATION_EMAIL_MISMATCH",
  "FILE_NOT_UPLOADED",
  "FILE_ALREADY_DELETED",
  "FILE_STILL_LINKED",
  "FILE_UPLOAD_EXPIRED",
  "FILE_UPLOAD_FAILED",
  "WORKSPACE_DEACTIVATED",
  "WORKSPACE_ALREADY_DEACTIVATED",
  "WORKSPACE_NOT_DEACTIVATED",
  "BILLING_INVALID_TARGET_PLAN",
  "BILLING_SUBSCRIPTION_ALREADY_EXISTS",
  "BILLING_NO_CUSTOMER",
  "BILLING_NO_SUBSCRIPTION",
  "BILLING_STRIPE_CHECKOUT_FAILED",
  "BILLING_STRIPE_PORTAL_FAILED",
  "BILLING_STRIPE_UPDATE_FAILED",
  "PLAN_LIMIT_EXCEEDED",
  "FEATURE_NOT_AVAILABLE",
  "ASSIGNED_ITEM_DATE_REQUIRED",
  "ASSIGNED_ITEM_DATE_UNAVAILABLE",
  "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE",
  "ASSIGNED_ITEM_SCOPE_UNAVAILABLE",
  "ASSIGNED_ITEM_INVALID_TRANSITION",
  "ATTENDEE_DATE_HAS_ASSIGNED_ITEMS",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

const ERROR_CODE_SET: ReadonlySet<string> = new Set(ERROR_CODES);

/** Returns true when a value is one of the shared application error codes. */
export const isErrorCode = (value: unknown): value is ErrorCode =>
  typeof value === "string" && ERROR_CODE_SET.has(value);

export type CustomIssue = {
  code: "custom";
  input: unknown;
  path?: string[];
  message?: string;
  params: { code: ErrorCode } & Record<string, unknown>;
};

/** Builds a Zod custom issue that carries a shared application error code. */
export const customZodIssue = (
  errorCode: ErrorCode,
  path?: string[],
  params?: Record<string, unknown>,
): CustomIssue => ({
  code: "custom",
  input: undefined,
  path: path ?? [],
  params: { ...(params ?? {}), code: errorCode },
});

/** Returns true when a Zod issue-like value carries a shared custom error code. */
export const isCustomIssue = (issue: unknown): issue is CustomIssue => {
  if (typeof issue !== "object" || issue === null) return false;
  const candidate = issue as { code?: unknown; params?: unknown };
  if (candidate.code !== "custom") return false;
  if (typeof candidate.params !== "object" || candidate.params === null) {
    return false;
  }
  return isErrorCode((candidate.params as { code?: unknown }).code);
};

/** Extracts the shared application error code from a Zod custom issue. */
export const getCustomIssueCode = (issue: unknown): ErrorCode | undefined =>
  isCustomIssue(issue) ? issue.params.code : undefined;
