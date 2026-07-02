import type { TranslationKey } from "@runsheet/i18n";
import { type ErrorCode, isErrorCode } from "@runsheet/validation";
import type { GraphQLError } from "graphql";
import type { CombinedError } from "urql";

export type AppErrorCode =
  | ErrorCode
  | "CSRF_VALIDATION_FAILED"
  | "NETWORK_ERROR"
  | "UNKNOWN";

type AppErrorInput = {
  code: AppErrorCode;
  message: string;
  path?: string[] | undefined;
  details?: Record<string, unknown> | undefined;
  cause?: unknown;
};

type ExtractAppErrorInput =
  | CombinedError
  | { error?: CombinedError | null }
  | null
  | undefined;

type GraphQLErrorLike = {
  extensions?: { code?: unknown } | null | undefined;
};

type GraphQLErrorCollection = {
  graphQLErrors?: ReadonlyArray<GraphQLErrorLike> | undefined;
};

/**
 * Typed application error keyed by `extensions.code`. Pages and forms read
 * `code` for branching and `path` for inline form error display.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly path: string[] | undefined;
  readonly details: Record<string, unknown> | undefined;
  override readonly cause: unknown;

  constructor(input: AppErrorInput) {
    super(input.message);
    this.name = "AppError";
    this.code = input.code;
    this.path = input.path;
    this.details = input.details;
    this.cause = input.cause;
  }
}

/** Returns true when an unknown thrown value is an application error. */
export const isAppError = (error: unknown): error is AppError =>
  error instanceof AppError;

/**
 * Reads the stable backend sub-code carried in `details.code`. Error mappers
 * key on this instead of `message` text so a backend copy edit can never
 * silently change which branch fires. The backend throw must set
 * `exposeDetails: true` for `details` to survive masking in production.
 */
export const getAppErrorDetailCode = (
  error: { details?: Record<string, unknown> | undefined } | null | undefined,
): string | undefined => {
  const code = error?.details?.code;
  return typeof code === "string" ? code : undefined;
};

export const getSafeAppErrorMessageKey = (
  error: AppError | null | undefined,
): TranslationKey => {
  switch (error?.code) {
    case "UNAUTHENTICATED":
      return "errors.unauthenticated";
    case "FORBIDDEN":
      return "errors.forbidden";
    case "NOT_FOUND":
    case "INVITATION_NOT_FOUND":
    case "INVITATION_REVOKED":
    case "INVITATION_EXPIRED":
      return "errors.notFoundBody";
    case "NETWORK_ERROR":
      return "errors.network";
    case "RATE_LIMITED":
      return "errors.rateLimited";
    case "INVALID_INPUT":
    case "INVALID_FILTER":
      return "errors.invalidRequest";
    default:
      return "errors.generic";
  }
};

export const getAppErrorDescriptionKey = (
  error: unknown,
  fallbackKey: TranslationKey,
): TranslationKey => {
  const appError = coerceAppError(error);
  return appError ? getSafeAppErrorMessageKey(appError) : fallbackKey;
};

/**
 * Converts a urql `CombinedError` (or any operation result with an `error`
 * field) into a typed `AppError`. Returns `null` when there is no error.
 */
export const extractAppError = (
  input: ExtractAppErrorInput,
): AppError | null => {
  const error = resolveCombinedError(input);
  if (!error) return null;

  const graphQLErrors = error.graphQLErrors ?? [];
  if (graphQLErrors.length > 0) {
    const first = graphQLErrors[0];
    if (!first) return null;
    const code = readErrorCodeExtension(first);
    const path = readPathExtension(first);
    const details = readDetailsExtension(first);
    return new AppError({
      code,
      message: first.message,
      path,
      details,
      cause: error,
    });
  }

  if (error.networkError) {
    return new AppError({
      code: "NETWORK_ERROR",
      message: error.networkError.message,
      cause: error.networkError,
    });
  }

  return new AppError({
    code: "UNKNOWN",
    message: error.message,
    cause: error,
  });
};

export const coerceAppError = (error: unknown): AppError | null => {
  if (isAppError(error)) return error;
  return extractAppError(error as ExtractAppErrorInput);
};

/** Returns true when a GraphQL error carries the auth failure code. */
export const isUnauthenticatedGraphQLError = (
  error: GraphQLErrorLike,
): boolean => error.extensions?.code === "UNAUTHENTICATED";

/** Returns true when a GraphQL error carries the CSRF validation code. */
export const isCsrfValidationFailedGraphQLError = (
  error: GraphQLErrorLike,
): boolean => error.extensions?.code === "CSRF_VALIDATION_FAILED";

/** Returns true when any GraphQL error carries the auth failure code. */
export const hasUnauthenticatedGraphQLError = (
  error: GraphQLErrorCollection | null | undefined,
): boolean =>
  error?.graphQLErrors?.some((e) => isUnauthenticatedGraphQLError(e)) ?? false;

const resolveCombinedError = (
  input: ExtractAppErrorInput,
): CombinedError | null => {
  if (!input) return null;
  if (isCombinedError(input)) return input;
  return input.error ?? null;
};

const isCombinedError = (value: unknown): value is CombinedError => {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<CombinedError>;
  return (
    Array.isArray(candidate.graphQLErrors) ||
    candidate.networkError !== undefined ||
    candidate.name === "CombinedError"
  );
};

const readStringExtension = (
  err: GraphQLError,
  key: string,
): string | undefined => {
  const value = err.extensions?.[key];
  return typeof value === "string" ? value : undefined;
};

const readErrorCodeExtension = (err: GraphQLError): AppErrorCode => {
  const value = readStringExtension(err, "code");
  return value === "CSRF_VALIDATION_FAILED" || isErrorCode(value)
    ? value
    : "UNKNOWN";
};

const readPathExtension = (err: GraphQLError): string[] | undefined => {
  const value = err.extensions?.path;
  if (!Array.isArray(value)) return undefined;
  return value.every((item) => typeof item === "string") ? value : undefined;
};

const readDetailsExtension = (
  err: GraphQLError,
): Record<string, unknown> | undefined => {
  const value = err.extensions?.details;
  return isPlainObject(value) ? value : undefined;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
