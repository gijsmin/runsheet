import { logger } from "@runsheet/observability";
import { GraphQLError } from "graphql";
import { type ApiError, isApiError } from "./api-error";

export const toGraphQLError = (err: ApiError, isDev: boolean): GraphQLError => {
  const message =
    err.code === "INTERNAL_SERVER_ERROR" && !isDev
      ? "Unexpected error"
      : err.message;
  const extensions: Record<string, unknown> = { code: err.code };
  if (err.path !== undefined) extensions.path = err.path;
  if (isDev || err.exposeDetails) {
    if (err.details !== undefined) extensions.details = err.details;
  }
  return new GraphQLError(message, { extensions });
};

/**
 * Yoga `maskError` callback. Rules:
 *   1. ApiError (or GraphQLError wrapping ApiError) → expose with extensions.code.
 *   2. Bare GraphQLError (no `originalError`) → pass through (Yoga's parse/validation
 *      messages are intended for clients).
 *   3. Anything else → log server-side and return a masked GraphQLError with
 *      `extensions.code = "INTERNAL_SERVER_ERROR"`.
 */
const isGraphQLErrorLike = (
  err: unknown,
): err is GraphQLError & { originalError?: Error | null } =>
  typeof err === "object" &&
  err !== null &&
  (err instanceof GraphQLError ||
    (err as Error).constructor?.name === "GraphQLError");

export const maskGraphQLError = (
  error: unknown,
  message: string,
  isDev?: boolean,
): Error => {
  const dev = isDev === true;
  const original = isGraphQLErrorLike(error)
    ? ((error as { originalError?: Error | null }).originalError ?? null)
    : null;

  const apiError = isApiError(original)
    ? original
    : isApiError(error)
      ? error
      : null;
  if (apiError) {
    if (apiError.code === "INTERNAL_SERVER_ERROR") {
      logger.error({ err: apiError, msg: "graphql.internal_api_error" });
    }
    return toGraphQLError(apiError, dev);
  }

  if (isGraphQLErrorLike(error) && original === null) return error;

  logger.error({ err: original ?? error, msg: "graphql.unhandled_error" });
  return new GraphQLError(dev ? message : "Unexpected error", {
    extensions: { code: "INTERNAL_SERVER_ERROR" },
  });
};
