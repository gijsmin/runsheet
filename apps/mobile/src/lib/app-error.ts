import type { ErrorCode } from "@runsheet/validation";
import type { CombinedError } from "urql";
import { z } from "zod";

/** Coarse, screen-facing failure categories. Screens branch on these, never on message strings. */
export type AppErrorCategory =
  | "offline"
  | "poorConnection"
  | "timeout"
  | "unauthenticated"
  | "sessionExpired"
  | "forbidden"
  | "validation"
  | "notFound"
  | "conflict"
  | "rateLimited"
  | "serverFailure"
  | "localDbFailure"
  | "migrationFailure"
  | "unknown";

export class AppError extends Error {
  readonly category: AppErrorCategory;
  /** Stable server error code (`extensions.code` / REST `error.code`) when known. */
  readonly code: string | null;
  /** Server-reported input path for field-level validation errors. */
  readonly path: readonly string[] | null;
  readonly details: Record<string, unknown> | null;

  constructor(args: {
    category: AppErrorCategory;
    message: string;
    code?: string | null;
    path?: readonly string[] | null;
    details?: Record<string, unknown> | null;
    cause?: unknown;
  }) {
    super(args.message, args.cause === undefined ? {} : { cause: args.cause });
    this.name = "AppError";
    this.category = args.category;
    this.code = args.code ?? null;
    this.path = args.path ?? null;
    this.details = args.details ?? null;
  }
}

const CODE_CATEGORIES: Partial<Record<ErrorCode, AppErrorCategory>> = {
  UNAUTHENTICATED: "unauthenticated",
  FORBIDDEN: "forbidden",
  INVALID_CREDENTIALS: "validation",
  INVALID_INPUT: "validation",
  INVALID_FILTER: "validation",
  EMAIL_NOT_VERIFIED: "forbidden",
  NOT_FOUND: "notFound",
  CONFLICT: "conflict",
  RATE_LIMITED: "rateLimited",
  INTERNAL_SERVER_ERROR: "serverFailure",
  // Domain rejections of queued work. Without a mapping they fall into
  // "unknown", which the push runner retries forever.
  ASSIGNED_ITEM_DATE_REQUIRED: "validation",
  ASSIGNED_ITEM_DATE_UNAVAILABLE: "validation",
  ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE: "validation",
  ASSIGNED_ITEM_SCOPE_UNAVAILABLE: "validation",
  ASSIGNED_ITEM_INVALID_TRANSITION: "validation",
  ATTENDEE_DATE_HAS_ASSIGNED_ITEMS: "validation",
};

/**
 * Rejections from the server's persisted-operation allowlist (graphql-yoga
 * plugin). They carry no `extensions.code`, only these exact messages. They
 * mean this build's operation isn't deployed server-side — retrying can never
 * succeed, so they must classify terminal, not "unknown"/retryable.
 */
const PERSISTED_OPERATION_REJECTIONS: ReadonlySet<string> = new Set([
  "PersistedQueryNotFound",
  "PersistedQueryKeyNotFound",
  "PersistedQueryOnly",
]);

const categoryForCode = (code: string): AppErrorCategory =>
  CODE_CATEGORIES[code as ErrorCode] ?? "unknown";

export const isAppError = (value: unknown): value is AppError =>
  value instanceof AppError;

/** Maps a fetch-level failure (no HTTP response) to offline/timeout. */
export const fromFetchFailure = (cause: unknown): AppError => {
  if (cause instanceof Error && cause.name === "AbortError") {
    return new AppError({
      category: "timeout",
      message: "The request timed out",
      cause,
    });
  }
  return new AppError({
    category: "offline",
    message: "No connection to the server",
    cause,
  });
};

const restErrorBodySchema = z.object({
  error: z.union([
    z.string(),
    z.object({
      code: z.string(),
      message: z.string(),
      path: z.array(z.string()).optional(),
    }),
  ]),
});

/** Maps a non-2xx REST response body from the API's error envelope. */
export const fromRestResponse = (status: number, body: unknown): AppError => {
  const result = restErrorBodySchema.safeParse(body);
  if (!result.success) {
    return new AppError({
      category: status >= 500 ? "serverFailure" : "unknown",
      message: "Unexpected server response",
    });
  }
  const parsed = result.data;
  if (typeof parsed.error === "string") {
    // Rate-limit envelope: { error: "rate_limited" }
    return new AppError({
      category: status === 429 ? "rateLimited" : "serverFailure",
      message: "Too many attempts — try again shortly",
      code: parsed.error,
    });
  }
  const code = parsed.error?.code ?? null;
  return new AppError({
    category: code ? categoryForCode(code) : "serverFailure",
    message: parsed.error?.message ?? "Unexpected server response",
    code,
    path: parsed.error?.path ?? null,
  });
};

type GraphQLErrorLike = {
  message: string;
  extensions?: {
    code?: string;
    path?: string[];
    details?: Record<string, unknown>;
  };
};

/** Extracts the primary AppError from a urql CombinedError. */
export const fromCombinedError = (error: CombinedError): AppError => {
  if (error.networkError) {
    return fromFetchFailure(error.networkError);
  }
  const first = error.graphQLErrors[0] as GraphQLErrorLike | undefined;
  const code = first?.extensions?.code ?? null;
  if (!code && first && PERSISTED_OPERATION_REJECTIONS.has(first.message)) {
    return new AppError({
      category: "validation",
      message: "The server doesn't recognize this app version's request",
      code: "PERSISTED_OPERATION_NOT_FOUND",
      cause: error,
    });
  }
  return new AppError({
    category: code ? categoryForCode(code) : "unknown",
    message: first?.message ?? "Unexpected error",
    code,
    path: first?.extensions?.path ?? null,
    details: first?.extensions?.details ?? null,
    cause: error,
  });
};

export const hasUnauthenticatedGraphQLError = (error: CombinedError): boolean =>
  error.graphQLErrors.some(
    (graphQLError) =>
      (graphQLError as GraphQLErrorLike).extensions?.code === "UNAUTHENTICATED",
  );

export const localDbFailure = (message: string, cause?: unknown): AppError =>
  new AppError({ category: "localDbFailure", message, cause });

/** Short, user-readable copy per category. Codes with dedicated copy come first. */
export const userMessage = (error: AppError): string => {
  if (error.code === "INVALID_CREDENTIALS") {
    return "That email or password is incorrect.";
  }
  if (error.code === "EMAIL_NOT_VERIFIED") {
    return "Check your email and verify your address before signing in.";
  }
  switch (error.category) {
    case "offline":
      return "No internet connection. Check your connection and try again.";
    case "poorConnection":
    case "timeout":
      return "This is taking longer than expected. Check your connection and try again.";
    case "unauthenticated":
    case "sessionExpired":
      return "For your security, please sign in again.";
    case "forbidden":
      return "You don't have permission to do this. Ask a workspace manager if you need access.";
    case "validation":
      return "Some information needs your attention. Check what you entered and try again.";
    case "notFound":
      return "This is no longer available. It may have been removed.";
    case "conflict":
      return "This changed somewhere else. Review the latest details and try again.";
    case "rateLimited":
      return "Too many attempts. Wait a moment and try again.";
    case "serverFailure":
      return "Runsheet is having trouble right now. Try again in a moment.";
    case "localDbFailure":
    case "migrationFailure":
      return "Runsheet can't open the information saved on this device. Try again.";
    case "unknown":
      return "Runsheet couldn't complete that. Try again.";
  }
};
